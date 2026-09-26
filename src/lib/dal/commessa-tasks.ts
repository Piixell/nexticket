import 'server-only';

import { Prisma } from '@prisma/client';
import { canReadCommessa } from '@/lib/authz';
import { canManageTask } from '@/lib/commesse/permissions';
import {
    averageTaskProgress,
    buildTaskDependencyEdges,
    normalizeTaskInput,
    validateTaskGraph,
    type TaskInput,
} from '@/lib/commesse/task-domain';
import { prisma } from '@/lib/prisma';
import { isClientRole } from '@/lib/authz';
import { createNotificationSafe } from '@/lib/dal/notifications';
import {
    clientAuthorLabel, taskCommentNotice, taskCommentRecipients,
} from '@/lib/commesse/task-notifications';

export type TaskActor = { id: string; role: string; clientId?: string | null };
export type TaskMutationInput = TaskInput & { sortOrder?: number };

export class CommessaTaskError extends Error {
    constructor(message: string, public status: 400 | 403 | 404) {
        super(message);
    }
}

const taskInclude = {
    predecessors: {
        where: { predecessor: { deletedAt: null } },
        select: { predecessorId: true },
    },
} satisfies Prisma.CommessaTaskInclude;

type TaskRow = Prisma.CommessaTaskGetPayload<{ include: typeof taskInclude }>;

export interface AppCommessaTask {
    id: string;
    commessaId: string;
    title: string;
    description: string | null;
    startDate: string;
    endDate: string;
    status: 'todo' | 'in_progress' | 'waiting_client' | 'blocked' | 'done';
    progress: number;
    responsibleParty: 'nexvia' | 'client';
    sortOrder: number;
    predecessorIds: string[];
    createdAt: string;
    updatedAt: string;
}

export interface AppCommessaTaskComment {
    id: string;
    taskId: string;
    content: string;
    authorName: string;
    isOwn: boolean;
    createdAt: string;
}

function toAppTask(row: TaskRow): AppCommessaTask {
    return {
        id: row.id,
        commessaId: row.commessaId,
        title: row.title,
        description: row.description,
        startDate: row.startDate.toISOString().slice(0, 10),
        endDate: row.endDate.toISOString().slice(0, 10),
        status: row.status,
        progress: row.progress,
        responsibleParty: row.responsibleParty,
        sortOrder: row.sortOrder,
        predecessorIds: row.predecessors.map(item => item.predecessorId),
        createdAt: row.createdAt.toISOString(),
        updatedAt: row.updatedAt.toISOString(),
    };
}

async function assertReadable(commessaId: string, actor: TaskActor): Promise<void> {
    if (!(await canReadCommessa(commessaId, actor))) {
        throw new CommessaTaskError('Commessa non trovata', 404);
    }
}

function assertWritable(actor: TaskActor): void {
    if (!canManageTask(actor.role)) throw new CommessaTaskError('Non autorizzato', 403);
}

function dateFromDay(day: string): Date {
    return new Date(`${day}T00:00:00.000Z`);
}

function validSortOrder(value: unknown): number {
    if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
        throw new CommessaTaskError('Ordine Task non valido', 400);
    }
    return value;
}

async function inSerializableTransaction<T>(
    operation: (tx: Prisma.TransactionClient) => Promise<T>
): Promise<T> {
    for (let attempt = 0; attempt < 3; attempt++) {
        try {
            return await prisma.$transaction(operation, {
                isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
            });
        } catch (error) {
            if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2034' && attempt < 2) {
                continue;
            }
            throw error;
        }
    }
    throw new CommessaTaskError('Impossibile aggiornare il piano', 400);
}

async function assertCommessaExists(tx: Prisma.TransactionClient, commessaId: string): Promise<void> {
    const row = await tx.commessa.findUnique({ where: { id: commessaId }, select: { id: true } });
    if (!row) throw new CommessaTaskError('Commessa non trovata', 404);
}

async function replaceDependencies(
    tx: Prisma.TransactionClient,
    commessaId: string,
    successorId: string,
    predecessorIds: string[]
): Promise<void> {
    const activeTasks = await tx.commessaTask.findMany({
        where: { commessaId, deletedAt: null }, select: { id: true },
    });
    const existing = await tx.commessaTaskDependency.findMany({
        where: {
            predecessor: { commessaId, deletedAt: null },
            successor: { commessaId, deletedAt: null },
        },
        select: { predecessorId: true, successorId: true },
    });
    let edges: Array<[string, string]>;
    try {
        edges = buildTaskDependencyEdges(
            activeTasks.map(task => task.id),
            existing.map(item => [item.predecessorId, item.successorId]),
            successorId,
            predecessorIds
        );
    } catch (error) {
        throw new CommessaTaskError(error instanceof Error ? error.message : 'Dipendenze Task non valide', 400);
    }
    await tx.commessaTaskDependency.deleteMany({ where: { successorId } });
    const incoming = edges.filter(([, to]) => to === successorId);
    if (incoming.length > 0) {
        await tx.commessaTaskDependency.createMany({
            data: incoming.map(([predecessorId]) => ({ predecessorId, successorId })),
        });
    }
}

async function recalculateProgress(tx: Prisma.TransactionClient, commessaId: string): Promise<void> {
    const rows = await tx.commessaTask.findMany({
        where: { commessaId, deletedAt: null }, select: { progress: true },
    });
    await tx.commessa.update({
        where: { id: commessaId },
        data: { progress: averageTaskProgress(rows.map(row => row.progress)) },
    });
}

export async function listCommessaTasks(commessaId: string, actor: TaskActor): Promise<AppCommessaTask[]> {
    await assertReadable(commessaId, actor);
    const rows = await prisma.commessaTask.findMany({
        where: { commessaId, deletedAt: null },
        include: taskInclude,
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });
    return rows.map(toAppTask);
}

export async function createCommessaTask(
    commessaId: string,
    actor: TaskActor,
    input: TaskMutationInput
): Promise<AppCommessaTask> {
    assertWritable(actor);
    const task = normalizeTaskInput(input);
    const sortOrder = input.sortOrder === undefined ? null : validSortOrder(input.sortOrder);
    return inSerializableTransaction(async tx => {
        await assertCommessaExists(tx, commessaId);
        const last = sortOrder === null ? await tx.commessaTask.findFirst({
            where: { commessaId, deletedAt: null }, orderBy: { sortOrder: 'desc' }, select: { sortOrder: true },
        }) : null;
        const created = await tx.commessaTask.create({
            data: {
                commessaId,
                creatorId: actor.id,
                title: task.title,
                description: task.description,
                startDate: dateFromDay(task.startDate),
                endDate: dateFromDay(task.endDate),
                status: task.status,
                progress: task.progress,
                responsibleParty: task.responsibleParty,
                sortOrder: sortOrder ?? ((last?.sortOrder ?? -1) + 1),
            },
        });
        await replaceDependencies(tx, commessaId, created.id, task.predecessorIds);
        await recalculateProgress(tx, commessaId);
        const row = await tx.commessaTask.findUniqueOrThrow({ where: { id: created.id }, include: taskInclude });
        return toAppTask(row);
    });
}

export async function updateCommessaTask(
    commessaId: string,
    taskId: string,
    actor: TaskActor,
    input: Partial<TaskMutationInput>
): Promise<AppCommessaTask> {
    assertWritable(actor);
    return inSerializableTransaction(async tx => {
        const current = await tx.commessaTask.findFirst({
            where: { id: taskId, commessaId, deletedAt: null }, include: taskInclude,
        });
        if (!current) throw new CommessaTaskError('Task non trovata', 404);
        const normalized = normalizeTaskInput({
            title: input.title ?? current.title,
            description: input.description === undefined ? current.description : input.description,
            startDate: input.startDate ?? current.startDate.toISOString().slice(0, 10),
            endDate: input.endDate ?? current.endDate.toISOString().slice(0, 10),
            status: input.status ?? current.status,
            progress: input.progress ?? current.progress,
            responsibleParty: input.responsibleParty ?? current.responsibleParty,
            predecessorIds: input.predecessorIds ?? current.predecessors.map(item => item.predecessorId),
        });
        await tx.commessaTask.update({
            where: { id: taskId },
            data: {
                title: normalized.title,
                description: normalized.description,
                startDate: dateFromDay(normalized.startDate),
                endDate: dateFromDay(normalized.endDate),
                status: normalized.status,
                progress: normalized.progress,
                responsibleParty: normalized.responsibleParty,
                ...(input.sortOrder === undefined ? {} : { sortOrder: validSortOrder(input.sortOrder) }),
            },
        });
        await replaceDependencies(tx, commessaId, taskId, normalized.predecessorIds);
        await recalculateProgress(tx, commessaId);
        const row = await tx.commessaTask.findUniqueOrThrow({ where: { id: taskId }, include: taskInclude });
        return toAppTask(row);
    });
}

export async function deleteCommessaTask(commessaId: string, taskId: string, actor: TaskActor): Promise<void> {
    assertWritable(actor);
    await inSerializableTransaction(async tx => {
        const result = await tx.commessaTask.updateMany({
            where: { id: taskId, commessaId, deletedAt: null }, data: { deletedAt: new Date() },
        });
        if (!result.count) throw new CommessaTaskError('Task non trovata', 404);
        await recalculateProgress(tx, commessaId);
    });
}

export async function restoreCommessaTask(commessaId: string, taskId: string, actor: TaskActor): Promise<AppCommessaTask> {
    assertWritable(actor);
    return inSerializableTransaction(async tx => {
        const task = await tx.commessaTask.findFirst({ where: { id: taskId, commessaId, deletedAt: { not: null } } });
        if (!task) throw new CommessaTaskError('Task non trovata', 404);
        const links = await tx.commessaTaskDependency.findMany({
            where: { OR: [{ predecessorId: taskId }, { successorId: taskId }] },
            select: { predecessorId: true, successorId: true },
        });
        const active = await tx.commessaTask.findMany({
            where: { commessaId, OR: [{ deletedAt: null }, { id: taskId }] }, select: { id: true },
        });
        const activeIds = new Set(active.map(item => item.id));
        if (links.some(link => !activeIds.has(link.predecessorId) || !activeIds.has(link.successorId))) {
            throw new CommessaTaskError('Ripristinare prima le Task collegate', 400);
        }
        const allLinks = await tx.commessaTaskDependency.findMany({
            where: { predecessorId: { in: [...activeIds] }, successorId: { in: [...activeIds] } },
            select: { predecessorId: true, successorId: true },
        });
        try {
            validateTaskGraph([...activeIds], allLinks.map(link => [link.predecessorId, link.successorId]));
        } catch (error) {
            throw new CommessaTaskError(error instanceof Error ? error.message : 'Dipendenze Task non valide', 400);
        }
        await tx.commessaTask.update({ where: { id: taskId }, data: { deletedAt: null } });
        await recalculateProgress(tx, commessaId);
        const row = await tx.commessaTask.findUniqueOrThrow({ where: { id: taskId }, include: taskInclude });
        return toAppTask(row);
    });
}

async function assertActiveTask(commessaId: string, taskId: string, actor: TaskActor) {
    await assertReadable(commessaId, actor);
    const task = await prisma.commessaTask.findFirst({
        where: { id: taskId, commessaId, deletedAt: null },
        select: { id: true, title: true },
    });
    if (!task) throw new CommessaTaskError('Task non trovata', 404);
    return task;
}

function toCommentDto(
    row: { id: string; taskId: string; content: string; authorId: string; createdAt: Date;
        author: { firstName: string; lastName: string; role: string } },
    actor: TaskActor,
    publicIds: Set<string>
): AppCommessaTaskComment {
    const fullName = `${row.author.firstName} ${row.author.lastName}`.trim();
    return {
        id: row.id,
        taskId: row.taskId,
        content: row.content,
        authorName: isClientRole(actor.role) && !isClientRole(row.author.role)
            ? clientAuthorLabel({
                firstName: row.author.firstName,
                lastName: row.author.lastName,
                isPublicContact: publicIds.has(row.authorId),
            })
            : fullName,
        isOwn: row.authorId === actor.id,
        createdAt: row.createdAt.toISOString(),
    };
}

async function publicReferentIds(commessaId: string): Promise<Set<string>> {
    const rows = await prisma.commessaAssignment.findMany({
        where: { commessaId, isPublicContact: true, user: { isActive: true } },
        select: { userId: true },
    });
    return new Set(rows.map(row => row.userId));
}

export async function listTaskComments(
    commessaId: string, taskId: string, actor: TaskActor
): Promise<AppCommessaTaskComment[]> {
    await assertActiveTask(commessaId, taskId, actor);
    const rows = await prisma.commessaTaskComment.findMany({
        where: { taskId, deletedAt: null },
        include: { author: { select: { firstName: true, lastName: true, role: true } } },
        orderBy: { createdAt: 'asc' },
    });
    const publicIds = isClientRole(actor.role) ? await publicReferentIds(commessaId) : new Set<string>();
    return rows.map(row => toCommentDto(row, actor, publicIds));
}

export async function addTaskComment(
    commessaId: string, taskId: string, actor: TaskActor, rawContent: unknown
): Promise<AppCommessaTaskComment> {
    const task = await assertActiveTask(commessaId, taskId, actor);
    const content = typeof rawContent === 'string' ? rawContent.trim() : '';
    if (!content || content.length > 5000) throw new CommessaTaskError('Commento non valido', 400);
    const row = await prisma.commessaTaskComment.create({
        data: { taskId, authorId: actor.id, content },
        include: { author: { select: { firstName: true, lastName: true, role: true } } },
    });
    try {
        await notifyTaskComment(commessaId, task.id, task.title, actor);
    } catch (error) {
        console.error('Notifica commento Task non riuscita', error);
    }
    const publicIds = isClientRole(actor.role) ? await publicReferentIds(commessaId) : new Set<string>();
    return toCommentDto(row, actor, publicIds);
}

export async function hideTaskComment(
    commessaId: string, taskId: string, commentId: string, actor: TaskActor
): Promise<void> {
    await assertActiveTask(commessaId, taskId, actor);
    const comment = await prisma.commessaTaskComment.findFirst({
        where: { id: commentId, taskId, deletedAt: null }, select: { authorId: true },
    });
    if (!comment) throw new CommessaTaskError('Commento non trovato', 404);
    if (comment.authorId !== actor.id && !canManageCommessaComment(actor.role)) {
        throw new CommessaTaskError('Non autorizzato', 403);
    }
    await prisma.commessaTaskComment.update({ where: { id: commentId }, data: { deletedAt: new Date() } });
}

function canManageCommessaComment(role: string): boolean {
    return role === 'admin' || role === 'manager';
}

async function notifyTaskComment(commessaId: string, taskId: string, title: string, actor: TaskActor) {
    const commessa = await prisma.commessa.findUnique({
        where: { id: commessaId }, select: { id: true, code: true, clientId: true, needsReview: true },
    });
    if (!commessa) return;
    const [referents, clientUsers, managers] = await Promise.all([
        prisma.commessaAssignment.findMany({
            where: { commessaId, isPublicContact: true,
                user: { isActive: true, role: { in: ['admin', 'manager', 'employee'] } } },
            select: { userId: true },
        }),
        commessa.clientId && !commessa.needsReview
            ? prisma.profile.findMany({
                where: { clientId: commessa.clientId, isActive: true,
                    role: { in: ['client', 'client_admin'] } },
                select: { id: true },
            })
            : Promise.resolve([]),
        prisma.profile.findMany({
            where: { isActive: true, role: { in: ['admin', 'manager'] } }, select: { id: true },
        }),
    ]);
    const recipients = taskCommentRecipients(
        actor.role, actor.id, referents.map(row => row.userId),
        clientUsers.map(row => row.id), managers.map(row => row.id)
    );
    const notice = taskCommentNotice(commessa.id, commessa.code, taskId, title);
    await Promise.all(recipients.map(userId => createNotificationSafe({ userId, ...notice })));
}
