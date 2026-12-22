import { isInternalActor } from '@/lib/access-policy';
import { Prisma } from '@prisma/client';

import {
    buildActivityTiming,
    canMutateActivity,
    normalizeTravelDetails,
    resolveReportRecipient,
    validateActivityRelations,
    type ActivityInput,
    type ActivityStatus,
    type ReportRecipient,
} from '@/lib/activities/domain';
import {
    buildActivityWhere,
    type ActivityQueryFilters,
} from '@/lib/activities/query';
import { activityHoursFromMinutes } from '@/lib/activities/report';
import { prisma } from '@/lib/prisma';

export type ActivityActor = { id: string; role?: string | null };
export type ActivityFilters = ActivityQueryFilters;

export interface AppActivity {
    id: string;
    creatorId: string;
    creatorFirstName: string;
    creatorLastName: string;
    clientId: string | null;
    clientName: string | null;
    commessaId: string | null;
    commessaCode: string | null;
    commessaName: string | null;
    commessaBillable: boolean | null;
    ticketId: string | null;
    ticketCode: string | null;
    ticketTitle: string | null;
    contactId: string | null;
    contactName: string | null;
    title: string;
    description: string | null;
    startAt: string;
    endAt: string;
    durationMinutes: number;
    travel: boolean;
    travelMinutes: number;
    travelKm: number;
    status: ActivityStatus;
    needsReview: boolean;
    pendingReportRequest: boolean;
    createdAt: string;
    updatedAt: string;
}

export interface ActivityMutationResult {
    activity: AppActivity;
    reportOffer: ReportRecipient | null;
}

export interface AppActivityReportRequest {
    id: string;
    activityId: string;
    contactId: string | null;
    recipientName: string | null;
    recipientEmail: string;
    status: 'to_prepare' | 'ready' | 'sent' | 'failed' | 'cancelled';
    createdAt: string;
}

export class ActivityNotFoundError extends Error {
    constructor() {
        super('Attività non trovata');
        this.name = 'ActivityNotFoundError';
    }
}

export class ActivityForbiddenError extends Error {
    constructor() {
        super('Non puoi modificare questa attività');
        this.name = 'ActivityForbiddenError';
    }
}

export class ActivityRecipientMissingError extends Error {
    constructor() {
        super('Nessun indirizzo email disponibile per il rapportino');
        this.name = 'ActivityRecipientMissingError';
    }
}

const activityInclude = {
    creator: { select: { firstName: true, lastName: true } },
    commessa: {
        select: {
            code: true,
            name: true,
            billable: true,
            clientId: true,
            client: { select: { name: true, email: true } },
        },
    },
    ticket: { select: { code: true, title: true } },
    contact: { select: { name: true, email: true } },
    reportRequests: {
        where: { status: 'to_prepare' as const },
        select: { id: true },
        take: 1,
    },
} satisfies Prisma.ActivityInclude;

type ActivityRow = Prisma.ActivityGetPayload<{ include: typeof activityInclude }>;

function mapActivity(row: ActivityRow): AppActivity {
    return {
        id: row.id,
        creatorId: row.creatorId,
        creatorFirstName: row.creator.firstName,
        creatorLastName: row.creator.lastName,
        clientId: row.commessa?.clientId ?? null,
        clientName: row.commessa?.client?.name ?? null,
        commessaId: row.commessaId,
        commessaCode: row.commessa?.code ?? null,
        commessaName: row.commessa?.name ?? null,
        commessaBillable: row.commessa?.billable ?? null,
        ticketId: row.ticketId,
        ticketCode: row.ticket?.code ?? null,
        ticketTitle: row.ticket?.title ?? null,
        contactId: row.contactId,
        contactName: row.contact?.name ?? null,
        title: row.title,
        description: row.description,
        startAt: row.startAt.toISOString(),
        endAt: row.endAt.toISOString(),
        durationMinutes: row.durationMinutes,
        travel: row.travel,
        travelMinutes: row.travelMinutes,
        travelKm: Number(row.travelKm),
        status: row.status,
        needsReview: row.needsReview,
        pendingReportRequest: row.reportRequests.length > 0,
        createdAt: row.createdAt.toISOString(),
        updatedAt: row.updatedAt.toISOString(),
    };
}

function mapReportRequest(row: {
    id: string;
    activityId: string;
    contactId: string | null;
    recipientNameSnapshot: string | null;
    recipientEmailSnapshot: string;
    status: 'to_prepare' | 'ready' | 'sent' | 'failed' | 'cancelled';
    createdAt: Date;
}): AppActivityReportRequest {
    return {
        id: row.id,
        activityId: row.activityId,
        contactId: row.contactId,
        recipientName: row.recipientNameSnapshot,
        recipientEmail: row.recipientEmailSnapshot,
        status: row.status,
        createdAt: row.createdAt.toISOString(),
    };
}

type NormalizedActivityInput = {
    clientId: string;
    commessaId: string;
    ticketId: string | null;
    contactId: string | null;
    title: string;
    description: string | null;
    date: string;
    startTime: string;
    endTime: string;
    travel: boolean;
    travelMinutes: number;
    travelKm: number;
    status: ActivityStatus;
};

function normalizeActivityInput(input: ActivityInput): NormalizedActivityInput {
    const clientId = typeof input.clientId === 'string' ? input.clientId.trim() : '';
    const commessaId = typeof input.commessaId === 'string' ? input.commessaId.trim() : '';
    const title = typeof input.title === 'string' ? input.title.trim() : '';
    const statuses: ActivityStatus[] = ['open', 'planned', 'in_progress', 'closed'];

    if (!clientId) throw new Error('Il cliente è obbligatorio');
    if (!commessaId) throw new Error('La commessa è obbligatoria');
    if (!title) throw new Error('Il titolo è obbligatorio');
    if (!statuses.includes(input.status)) throw new Error('Stato attività non valido');
    const travelDetails = normalizeTravelDetails(input);

    return {
        clientId,
        commessaId,
        ticketId: typeof input.ticketId === 'string' && input.ticketId.trim() ? input.ticketId.trim() : null,
        contactId: typeof input.contactId === 'string' && input.contactId.trim() ? input.contactId.trim() : null,
        title,
        description: typeof input.description === 'string' && input.description.trim() ? input.description.trim() : null,
        date: input.date,
        startTime: input.startTime,
        endTime: input.endTime,
        travel: input.travel === true,
        travelMinutes: travelDetails.travelMinutes,
        travelKm: travelDetails.travelKm,
        status: input.status,
    };
}

async function loadRelations(tx: Prisma.TransactionClient, input: NormalizedActivityInput) {
    const [commessa, ticket, contact] = await Promise.all([
        tx.commessa.findFirst({
            where: { id: input.commessaId },
            select: {
                id: true,
                clientId: true,
                allowsTravel: true,
                needsReview: true,
                client: { select: { name: true, email: true } },
            },
        }),
        input.ticketId
            ? tx.ticket.findFirst({
                where: { id: input.ticketId, deletedAt: null },
                select: { id: true, commessaId: true },
            })
            : Promise.resolve(null),
        input.contactId
            ? tx.clientContact.findUnique({
                where: { id: input.contactId },
                select: { id: true, clientId: true, isActive: true, name: true, email: true },
            })
            : Promise.resolve(null),
    ]);

    if (!commessa || !commessa.client) {
        throw new Error('Commessa non trovata o priva di cliente');
    }
    validateActivityRelations(input, { commessa, ticket, contact });
    return { commessa, ticket, contact, client: commessa.client };
}

async function recalculateTicketHours(tx: Prisma.TransactionClient, ticketId: string | null) {
    if (!ticketId) return;
    const aggregate = await tx.activity.aggregate({
        where: { ticketId },
        _sum: { durationMinutes: true },
    });
    await tx.ticket.updateMany({
        where: { id: ticketId, deletedAt: null },
        data: { actualHours: activityHoursFromMinutes(aggregate._sum.durationMinutes ?? 0) },
    });
}

async function hasPendingRequest(
    tx: Prisma.TransactionClient,
    activityId: string,
    email: string
): Promise<boolean> {
    const request = await tx.activityReportRequest.findFirst({
        where: {
            activityId,
            recipientEmailSnapshot: { equals: email, mode: 'insensitive' },
            status: 'to_prepare',
        },
        select: { id: true },
    });
    return Boolean(request);
}

export async function listActivities(
    actor: ActivityActor,
    filters: ActivityFilters = {}
): Promise<AppActivity[]> {
    if (!isInternalActor(actor)) throw new ActivityForbiddenError();
    const rows = await prisma.activity.findMany({
        where: buildActivityWhere(actor, filters) as Prisma.ActivityWhereInput,
        include: activityInclude,
        orderBy: [{ startAt: 'desc' }, { createdAt: 'desc' }],
    });
    return rows.map(mapActivity);
}

export async function createActivity(
    actor: ActivityActor,
    rawInput: ActivityInput
): Promise<ActivityMutationResult> {
    if (!isInternalActor(actor)) throw new ActivityForbiddenError();
    const input = normalizeActivityInput(rawInput);
    const timing = buildActivityTiming(input);

    return prisma.$transaction(async tx => {
        const relations = await loadRelations(tx, input);
        const row = await tx.activity.create({
            data: {
                creatorId: actor.id,
                commessaId: input.commessaId,
                ticketId: input.ticketId,
                contactId: input.contactId,
                title: input.title,
                description: input.description,
                startAt: timing.startAt,
                endAt: timing.endAt,
                durationMinutes: timing.durationMinutes,
                travel: input.travel,
                travelMinutes: input.travelMinutes,
                travelKm: input.travelKm,
                status: input.status,
            },
            include: activityInclude,
        });
        await recalculateTicketHours(tx, input.ticketId);

        const reportOffer = resolveReportRecipient(
            relations.contact,
            relations.client
        );
        return { activity: mapActivity(row), reportOffer };
    });
}

export async function updateActivity(
    actor: ActivityActor,
    id: string,
    rawInput: ActivityInput
): Promise<ActivityMutationResult> {
    if (!isInternalActor(actor)) throw new ActivityForbiddenError();
    const input = normalizeActivityInput(rawInput);
    const timing = buildActivityTiming(input);

    return prisma.$transaction(async tx => {
        const current = await tx.activity.findUnique({
            where: { id },
            select: { creatorId: true, ticketId: true, contactId: true },
        });
        if (!current) throw new ActivityNotFoundError();
        if (!canMutateActivity(actor.id, current.creatorId)) throw new ActivityForbiddenError();

        const relations = await loadRelations(tx, input);
        const row = await tx.activity.update({
            where: { id },
            data: {
                commessaId: input.commessaId,
                ticketId: input.ticketId,
                contactId: input.contactId,
                title: input.title,
                description: input.description,
                startAt: timing.startAt,
                endAt: timing.endAt,
                durationMinutes: timing.durationMinutes,
                travel: input.travel,
                travelMinutes: input.travelMinutes,
                travelKm: input.travelKm,
                status: input.status,
                needsReview: false,
            },
            include: activityInclude,
        });

        await recalculateTicketHours(tx, current.ticketId);
        if (input.ticketId !== current.ticketId) await recalculateTicketHours(tx, input.ticketId);

        let reportOffer: ReportRecipient | null = null;
        if (input.contactId !== current.contactId) {
            const recipient = resolveReportRecipient(relations.contact, relations.client);
            if (recipient && !(await hasPendingRequest(tx, id, recipient.email))) {
                reportOffer = recipient;
            }
        }
        return { activity: mapActivity(row), reportOffer };
    });
}

export async function deleteActivity(actor: ActivityActor, id: string): Promise<void> {
    if (!isInternalActor(actor)) throw new ActivityForbiddenError();
    await prisma.$transaction(async tx => {
        const current = await tx.activity.findUnique({
            where: { id },
            select: { creatorId: true, ticketId: true },
        });
        if (!current) throw new ActivityNotFoundError();
        if (!canMutateActivity(actor.id, current.creatorId)) throw new ActivityForbiddenError();

        await tx.activity.delete({ where: { id } });
        await recalculateTicketHours(tx, current.ticketId);
    });
}

export async function requestActivityReport(
    actor: ActivityActor,
    activityId: string
): Promise<AppActivityReportRequest> {
    if (!isInternalActor(actor)) throw new ActivityForbiddenError();
    try {
        return await prisma.$transaction(async tx => {
            const activity = await tx.activity.findUnique({
                where: { id: activityId },
                select: {
                    creatorId: true,
                    contactId: true,
                    contact: { select: { name: true, email: true } },
                    commessa: { select: { client: { select: { name: true, email: true } } } },
                },
            });
            if (!activity) throw new ActivityNotFoundError();
            if (!canMutateActivity(actor.id, activity.creatorId)) throw new ActivityForbiddenError();
            if (!activity.commessa?.client) throw new ActivityRecipientMissingError();

            const recipient = resolveReportRecipient(activity.contact, activity.commessa.client);
            if (!recipient) throw new ActivityRecipientMissingError();
            const existing = await tx.activityReportRequest.findFirst({
                where: {
                    activityId,
                    recipientEmailSnapshot: { equals: recipient.email, mode: 'insensitive' },
                    status: 'to_prepare',
                },
            });
            if (existing) return mapReportRequest(existing);

            const requestData = {
                activityId,
                contactId: activity.contactId,
                requestedById: actor.id,
                recipientNameSnapshot: recipient.name,
                recipientEmailSnapshot: recipient.email,
            };
            const created = await tx.activityReportRequest.create({ data: requestData });
            return mapReportRequest(created);
        });
    } catch (error) {
        if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== 'P2002') {
            throw error;
        }

        // La violazione può abortire la transazione PostgreSQL: la rilettura va fatta fuori.
        const activity = await prisma.activity.findUnique({
            where: { id: activityId },
            select: {
                creatorId: true,
                contact: { select: { name: true, email: true } },
                commessa: { select: { client: { select: { name: true, email: true } } } },
            },
        });
        if (!activity) throw new ActivityNotFoundError();
        if (!canMutateActivity(actor.id, activity.creatorId)) throw new ActivityForbiddenError();
        if (!activity.commessa?.client) throw new ActivityRecipientMissingError();
        const recipient = resolveReportRecipient(activity.contact, activity.commessa.client);
        if (!recipient) throw new ActivityRecipientMissingError();

        const existing = await prisma.activityReportRequest.findFirst({
            where: {
                activityId,
                recipientEmailSnapshot: { equals: recipient.email, mode: 'insensitive' },
                status: 'to_prepare',
            },
        });
        if (existing) return mapReportRequest(existing);
        throw error;
    }
}
