/* eslint-disable */
import { prisma } from '@/lib/prisma';
import { Prisma, type CommessaStatus, type UserRole } from '@prisma/client';
import { validateCommessaInput } from '@/lib/commesse/domain';
import { clientCommessaWhere, presentCommessaToClient, type AppClientCommessa } from '@/lib/commesse/client-view';

export interface AppCommessa {
    id: string;
    code: string;
    name: string;
    clientName: string;
    clientId: string | null;
    description: string | null;
    publicDescription: string | null;
    budgetHours: number;
    budgetEuro: number;
    hourlyRate: number;
    marginExpected: number;
    startDate: string;
    endDate: string;
    status: 'active' | 'completed' | 'on_hold' | 'cancelled';
    progress: number;
    teamId: string | null;
    allowsTravel: boolean;
    billable: boolean;
    needsReview: boolean;
    createdAt: string;
    updatedAt: string;
    hoursConsumed?: number;
    costConsumed?: number;
}

function rowToCommessa(row: any): AppCommessa {
    return {
        id: row.id,
        code: row.code,
        name: row.name,
        clientName: row.clientName,
        clientId: row.clientId,
        description: row.description,
        publicDescription: row.publicDescription,
        budgetHours: Number(row.budgetHours),
        budgetEuro: Number(row.budgetEuro),
        hourlyRate: Number(row.hourlyRate),
        marginExpected: Number(row.marginExpected),
        startDate: row.startDate instanceof Date ? row.startDate.toISOString().split('T')[0] : row.startDate,
        endDate: row.endDate instanceof Date ? row.endDate.toISOString().split('T')[0] : row.endDate,
        status: row.status as AppCommessa['status'],
        progress: Number(row.progress),
        teamId: row.teamId,
        allowsTravel: row.allowsTravel,
        billable: row.billable,
        needsReview: row.needsReview,
        createdAt: row.createdAt instanceof Date ? row.createdAt.toISOString() : row.createdAt,
        updatedAt: row.updatedAt instanceof Date ? row.updatedAt.toISOString() : row.updatedAt,
    };
}

const clientCommessaSelect = {
    id: true,
    code: true,
    name: true,
    publicDescription: true,
    startDate: true,
    endDate: true,
    status: true,
    progress: true,
    assignments: {
        where: {
            isPublicContact: true,
            user: { isActive: true, role: { in: ['admin', 'manager', 'employee'] as UserRole[] } },
        },
        select: { user: { select: { firstName: true, lastName: true } } },
    },
} as const;

export async function listClientCommesse(clientId: string): Promise<AppClientCommessa[]> {
    const rows = await prisma.commessa.findMany({
        where: clientCommessaWhere(clientId),
        select: clientCommessaSelect,
        orderBy: { createdAt: 'desc' },
    });
    return rows.map(presentCommessaToClient);
}

export async function getClientCommessaById(id: string, clientId: string): Promise<AppClientCommessa | null> {
    const row = await prisma.commessa.findFirst({
        where: { id, ...clientCommessaWhere(clientId) },
        select: clientCommessaSelect,
    });
    return row ? presentCommessaToClient(row) : null;
}

export async function getCommesse(status?: CommessaStatus): Promise<AppCommessa[]> {
    // Fetch commesse with aggregated hours in a single query
    const commesse = await prisma.commessa.findMany({
        where: status ? { status } : undefined,
        orderBy: { createdAt: 'desc' },
        include: {
            _count: false,
            activities: {
                select: {
                    durationMinutes: true,
                },
            },
        },
    });

    return commesse.map(c => {
        const commessa = rowToCommessa(c);
        const totalHours = c.activities.reduce((sum, activity) => sum + activity.durationMinutes, 0) / 60;
        commessa.hoursConsumed = totalHours;
        commessa.costConsumed = totalHours * commessa.hourlyRate;
        return commessa;
    });
}

export async function getCommessaById(id: string): Promise<AppCommessa | null> {
    const commessa = await prisma.commessa.findUnique({ where: { id } });
    if (!commessa) return null;

    const result = rowToCommessa(commessa);
    const agg = await prisma.activity.aggregate({
        where: { commessaId: id },
        _sum: { durationMinutes: true },
    });
    result.hoursConsumed = Number(agg._sum.durationMinutes ?? 0) / 60;
    result.costConsumed = result.hoursConsumed * result.hourlyRate;
    return result;
}

export interface AppAssignment {
    id: string;
    userId: string;
    commessaId: string;
    role: string;
    isPublicContact: boolean;
    hoursAllocated: number;
    startDate: string;
    endDate: string;
    createdAt: string;
    user?: {
        id: string;
        firstName: string;
        lastName: string;
        avatarUrl: string | null;
    };
}

function rowToAssignment(r: any): AppAssignment {
    return {
        id: r.id,
        userId: r.userId,
        commessaId: r.commessaId,
        role: r.role,
        isPublicContact: r.isPublicContact,
        hoursAllocated: Number(r.hoursAllocated),
        startDate: r.startDate instanceof Date ? r.startDate.toISOString().split('T')[0] : r.startDate,
        endDate: r.endDate instanceof Date ? r.endDate.toISOString().split('T')[0] : r.endDate,
        createdAt: r.createdAt instanceof Date ? r.createdAt.toISOString() : r.createdAt,
        user: r.user ? {
            id: r.user.id,
            firstName: r.user.firstName,
            lastName: r.user.lastName,
            avatarUrl: r.user.avatarUrl,
        } : undefined,
    };
}

export async function getAssignmentsByCommessa(commessaId: string): Promise<AppAssignment[]> {
    const assignments = await prisma.commessaAssignment.findMany({
        where: { commessaId },
        include: { user: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } } },
    });
    return assignments.map(rowToAssignment);
}

export async function getAllAssignments(): Promise<AppAssignment[]> {
    const assignments = await prisma.commessaAssignment.findMany({
        include: { user: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } } },
    });
    return assignments.map(rowToAssignment);
}

// ── CRUD ──

export interface CommessaInput {
    name: string;
    clientName?: string;
    clientId: string;
    description?: string;
    publicDescription?: string | null;
    budgetHours: number;
    budgetEuro: number;
    hourlyRate: number;
    marginExpected: number;
    startDate: string;
    endDate: string;
    status?: 'active' | 'completed' | 'on_hold' | 'cancelled';
    progress?: number;
    teamId?: string | null;
    allowsTravel: boolean;
    billable: boolean;
}

async function getNextCommessaCode(): Promise<string> {
    const year = new Date().getFullYear().toString();
    const last = await prisma.commessa.findFirst({
        where: { code: { startsWith: `COM-${year}-` } },
        orderBy: { code: 'desc' },
        select: { code: true },
    });
    let seq = 1;
    if (last) {
        const parts = last.code.split('-');
        seq = parseInt(parts[2] ?? '0', 10) + 1;
    }
    return `COM-${year}-${String(seq).padStart(3, '0')}`;
}

// getNextTicketCode is imported from tickets.ts

export async function createCommessa(input: CommessaInput): Promise<AppCommessa> {
    const core = validateCommessaInput(input);
    const client = await prisma.client.findFirst({
        where: { id: core.clientId, isActive: true, deletedAt: null },
        select: { id: true, name: true },
    });
    if (!client) throw new Error('Cliente non trovato o non attivo');

    const code = await getNextCommessaCode();
    const commessa = await prisma.commessa.create({
        data: {
            code,
            name: core.name,
            clientName: client.name,
            clientId: client.id,
            description: input.description ?? null,
            publicDescription: input.publicDescription ?? null,
            budgetHours: input.budgetHours,
            budgetEuro: input.budgetEuro,
            hourlyRate: input.hourlyRate,
            marginExpected: input.marginExpected,
            startDate: new Date(input.startDate),
            endDate: new Date(input.endDate),
            status: (input.status ?? 'active') as CommessaStatus,
            progress: input.progress ?? 0,
            teamId: input.teamId || null,
            allowsTravel: core.allowsTravel,
            billable: core.billable,
            needsReview: false,
        },
    });
    return rowToCommessa(commessa);
}

export async function updateCommessa(id: string, input: Partial<CommessaInput>): Promise<AppCommessa> {
    const data: Record<string, unknown> = {};
    if (input.name !== undefined) data.name = input.name;
    if (input.clientId !== undefined) {
        const clientId = input.clientId.trim();
        if (!clientId) throw new Error('Il cliente è obbligatorio');
        const client = await prisma.client.findFirst({
            where: { id: clientId, isActive: true, deletedAt: null },
            select: { id: true, name: true },
        });
        if (!client) throw new Error('Cliente non trovato o non attivo');
        data.clientId = client.id;
        data.clientName = client.name;
        data.needsReview = false;
    }
    if (input.description !== undefined) data.description = input.description;
    if (input.publicDescription !== undefined) data.publicDescription = input.publicDescription;
    if (input.budgetHours !== undefined) data.budgetHours = input.budgetHours;
    if (input.budgetEuro !== undefined) data.budgetEuro = input.budgetEuro;
    if (input.hourlyRate !== undefined) data.hourlyRate = input.hourlyRate;
    if (input.marginExpected !== undefined) data.marginExpected = input.marginExpected;
    if (input.startDate !== undefined) data.startDate = new Date(input.startDate);
    if (input.endDate !== undefined) data.endDate = new Date(input.endDate);
    if (input.status !== undefined) data.status = input.status as CommessaStatus;
    if (input.progress !== undefined) data.progress = input.progress;
    if (input.teamId !== undefined) data.teamId = input.teamId || null;
    if (input.allowsTravel !== undefined) data.allowsTravel = input.allowsTravel;
    if (input.billable !== undefined) data.billable = input.billable;

    for (let attempt = 0; attempt < 3; attempt++) {
        try {
            const commessa = await prisma.$transaction(async tx => {
                if (input.progress !== undefined) {
                    const activeTasks = await tx.commessaTask.count({ where: { commessaId: id, deletedAt: null } });
                    if (activeTasks > 0) throw new Error('L’avanzamento è calcolato dalle Task attive');
                }
                return tx.commessa.update({ where: { id }, data });
            }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
            return rowToCommessa(commessa);
        } catch (error) {
            if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2034' && attempt < 2) {
                continue;
            }
            throw error;
        }
    }
    throw new Error('Impossibile aggiornare la commessa');
}

export async function deleteCommessa(id: string): Promise<void> {
    await prisma.commessa.delete({ where: { id } });
}

export interface AssignmentInput {
    userId: string;
    commessaId: string;
    role?: string;
    hoursAllocated?: number;
    startDate: string;
    endDate: string;
}

export async function createAssignment(input: AssignmentInput): Promise<AppAssignment> {
    const assignment = await prisma.commessaAssignment.create({
        data: {
            userId: input.userId,
            commessaId: input.commessaId,
            role: input.role ?? 'developer',
            hoursAllocated: input.hoursAllocated ?? 0,
            startDate: new Date(input.startDate),
            endDate: new Date(input.endDate),
        },
        include: { user: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } } },
    });
    return rowToAssignment(assignment);
}

export async function deleteAssignment(id: string): Promise<void> {
    await prisma.commessaAssignment.delete({ where: { id } });
}

export async function setPublicReferent(id: string, enabled: boolean): Promise<AppAssignment> {
    const assignment = await prisma.commessaAssignment.findUnique({
        where: { id },
        include: { user: { select: { id: true, firstName: true, lastName: true,
            avatarUrl: true, isActive: true, role: true } } },
    });
    if (!assignment || !assignment.user.isActive || !['admin', 'manager', 'employee'].includes(assignment.user.role)) {
        throw new Error('Assegnazione Nexvia non trovata');
    }
    const updated = await prisma.commessaAssignment.update({
        where: { id }, data: { isPublicContact: enabled },
        include: { user: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } } },
    });
    return rowToAssignment(updated);
}

export async function getTicketsByCommessa(commessaId: string) {
    const tickets = await prisma.ticket.findMany({
        where: { commessaId },
        orderBy: { updatedAt: 'desc' },
        include: {
            assignee: { select: { id: true, firstName: true, lastName: true } },
            creator: { select: { id: true, firstName: true, lastName: true } },
        },
    });
    return tickets.map(r => ({
        id: r.id,
        code: r.code,
        title: r.title,
        description: r.description,
        status: r.status as 'open' | 'in_progress' | 'waiting' | 'closed',
        priority: r.priority as 'low' | 'medium' | 'high' | 'critical',
        estimatedHours: r.estimatedHours ? Number(r.estimatedHours) : null,
        actualHours: Number(r.actualHours),
        dueDate: r.dueDate ? r.dueDate.toISOString().split('T')[0] : null,
        tags: r.tags,
        commessaId: r.commessaId,
        assigneeId: r.assigneeId,
        creatorId: r.creatorId,
        createdAt: r.createdAt.toISOString(),
        updatedAt: r.updatedAt.toISOString(),
        assigneeFirstName: r.assignee?.firstName,
        assigneeLastName: r.assignee?.lastName,
        creatorFirstName: r.creator?.firstName,
        creatorLastName: r.creator?.lastName,
    }));
}

export async function getTimesheetByCommessa(commessaId: string, ownerId?: string) {
    const entries = await prisma.activity.findMany({
        where: { commessaId, ...(ownerId ? { creatorId: ownerId } : {}) },
        orderBy: { startAt: 'desc' },
        include: {
            creator: { select: { id: true, firstName: true, lastName: true } },
            commessa: { select: { billable: true } },
        },
    });
    return entries.map(r => ({
        id: r.id,
        userId: r.creatorId,
        commessaId: r.commessaId!,
        ticketId: r.ticketId,
        date: r.startAt.toISOString().split('T')[0],
        hours: r.durationMinutes / 60,
        description: r.description || r.title,
        billable: r.commessa?.billable ?? false,
        approved: r.status === 'closed',
        createdAt: r.createdAt.toISOString(),
        userFirstName: r.creator.firstName,
        userLastName: r.creator.lastName,
    }));
}

// getNextTicketCode is exported from tickets.ts
