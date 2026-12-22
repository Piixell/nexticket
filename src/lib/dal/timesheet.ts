import { prisma } from '@/lib/prisma';

export interface AppTimesheetEntry {
    id: string;
    userId: string;
    commessaId: string | null;
    ticketId: string | null;
    date: string;
    hours: number;
    description: string | null;
    billable: boolean;
    approved: boolean;
    approvedBy: string | null;
    approvedAt: string | null;
    createdAt: string;
    updatedAt: string;
    commessaName?: string;
    commessaCode?: string;
    ticketCode?: string;
    ticketTitle?: string;
    userFirstName?: string;
    userLastName?: string;
}

function dateStr(d: Date | string): string {
    if (d instanceof Date) return d.toISOString().split('T')[0];
    return d;
}

export async function getTimesheetEntries(filters?: {
    userId?: string;
    startDate?: string;
    endDate?: string;
    commessaId?: string;
}): Promise<AppTimesheetEntry[]> {
    const entries = await prisma.timesheetEntry.findMany({
        where: {
            ...(filters?.userId ? { userId: filters.userId } : {}),
            ...(filters?.commessaId ? { commessaId: filters.commessaId } : {}),
            ...(filters?.startDate || filters?.endDate ? {
                date: {
                    ...(filters.startDate ? { gte: new Date(filters.startDate) } : {}),
                    ...(filters.endDate ? { lte: new Date(filters.endDate) } : {}),
                },
            } : {}),
        },
        orderBy: { date: 'desc' },
        include: {
            commessa: { select: { code: true, name: true } },
            ticket: { select: { code: true, title: true } },
            user: { select: { firstName: true, lastName: true } },
        },
    });

    return entries.map(r => ({
        id: r.id,
        userId: r.userId,
        commessaId: r.commessaId,
        ticketId: r.ticketId,
        date: dateStr(r.date),
        hours: Number(r.hours),
        description: r.description,
        billable: r.billable,
        approved: r.approved,
        approvedBy: r.approvedBy,
        approvedAt: r.approvedAt ? r.approvedAt.toISOString() : null,
        createdAt: r.createdAt.toISOString(),
        updatedAt: r.updatedAt.toISOString(),
        commessaName: r.commessa?.name,
        commessaCode: r.commessa?.code,
        ticketCode: r.ticket?.code,
        ticketTitle: r.ticket?.title,
        userFirstName: r.user?.firstName,
        userLastName: r.user?.lastName,
    }));
}

export async function getTimesheetEntryById(id: string, ownerId?: string): Promise<AppTimesheetEntry | null> {
    const r = await prisma.timesheetEntry.findUnique({
        where: { id, ...(ownerId ? { userId: ownerId } : {}) },
        include: {
            commessa: { select: { code: true, name: true } },
            ticket: { select: { code: true, title: true } },
            user: { select: { firstName: true, lastName: true } },
        },
    });

    if (!r) return null;

    return {
        id: r.id,
        userId: r.userId,
        commessaId: r.commessaId,
        ticketId: r.ticketId,
        date: dateStr(r.date),
        hours: Number(r.hours),
        description: r.description,
        billable: r.billable,
        approved: r.approved,
        approvedBy: r.approvedBy,
        approvedAt: r.approvedAt ? r.approvedAt.toISOString() : null,
        createdAt: r.createdAt.toISOString(),
        updatedAt: r.updatedAt.toISOString(),
        commessaName: r.commessa?.name,
        commessaCode: r.commessa?.code,
        ticketCode: r.ticket?.code,
        ticketTitle: r.ticket?.title,
        userFirstName: r.user?.firstName,
        userLastName: r.user?.lastName,
    };
}

export async function createTimesheetEntry(entry: {
    userId: string;
    commessaId?: string | null;
    ticketId?: string | null;
    date: string;
    hours: number;
    description?: string | null;
    billable?: boolean;
}): Promise<AppTimesheetEntry> {
    const r = await prisma.timesheetEntry.create({
        data: {
            userId: entry.userId,
            commessaId: entry.commessaId ?? null,
            ticketId: entry.commessaId ? entry.ticketId ?? null : null,
            date: new Date(entry.date),
            hours: entry.hours,
            description: entry.description ?? null,
            billable: entry.commessaId ? entry.billable ?? true : false,
        },
        include: {
            commessa: { select: { code: true, name: true } },
            ticket: { select: { code: true, title: true } },
            user: { select: { firstName: true, lastName: true } },
        },
    });

    return {
        id: r.id,
        userId: r.userId,
        commessaId: r.commessaId,
        ticketId: r.ticketId,
        date: dateStr(r.date),
        hours: Number(r.hours),
        description: r.description,
        billable: r.billable,
        approved: r.approved,
        approvedBy: r.approvedBy,
        approvedAt: r.approvedAt ? r.approvedAt.toISOString() : null,
        createdAt: r.createdAt.toISOString(),
        updatedAt: r.updatedAt.toISOString(),
        commessaName: r.commessa?.name,
        commessaCode: r.commessa?.code,
        ticketCode: r.ticket?.code,
        ticketTitle: r.ticket?.title,
        userFirstName: r.user?.firstName,
        userLastName: r.user?.lastName,
    };
}

export async function updateTimesheetEntry(
    id: string,
    data: {
        commessaId?: string | null;
        ticketId?: string | null;
        date?: string;
        hours?: number;
        description?: string | null;
        billable?: boolean;
    },
    ownerId?: string
): Promise<AppTimesheetEntry> {
    const r = await prisma.timesheetEntry.update({
        where: { id, ...(ownerId ? { userId: ownerId } : {}) },
        data: {
            ...(data.commessaId !== undefined ? { commessaId: data.commessaId } : {}),
            ...(data.commessaId === null
                ? { ticketId: null, billable: false }
                : data.ticketId !== undefined ? { ticketId: data.ticketId } : {}),
            ...(data.date !== undefined ? { date: new Date(data.date) } : {}),
            ...(data.hours !== undefined ? { hours: data.hours } : {}),
            ...(data.description !== undefined ? { description: data.description } : {}),
            ...(data.commessaId !== null && data.billable !== undefined ? { billable: data.billable } : {}),
        },
        include: {
            commessa: { select: { code: true, name: true } },
            ticket: { select: { code: true, title: true } },
            user: { select: { firstName: true, lastName: true } },
        },
    });

    return {
        id: r.id,
        userId: r.userId,
        commessaId: r.commessaId,
        ticketId: r.ticketId,
        date: dateStr(r.date),
        hours: Number(r.hours),
        description: r.description,
        billable: r.billable,
        approved: r.approved,
        approvedBy: r.approvedBy,
        approvedAt: r.approvedAt ? r.approvedAt.toISOString() : null,
        createdAt: r.createdAt.toISOString(),
        updatedAt: r.updatedAt.toISOString(),
        commessaName: r.commessa?.name,
        commessaCode: r.commessa?.code,
        ticketCode: r.ticket?.code,
        ticketTitle: r.ticket?.title,
        userFirstName: r.user?.firstName,
        userLastName: r.user?.lastName,
    };
}

export async function approveTimesheetEntry(
    id: string,
    approverId: string
): Promise<AppTimesheetEntry> {
    const r = await prisma.timesheetEntry.update({
        where: { id },
        data: {
            approved: true,
            approvedBy: approverId,
            approvedAt: new Date(),
        },
        include: {
            commessa: { select: { code: true, name: true } },
            ticket: { select: { code: true, title: true } },
            user: { select: { firstName: true, lastName: true } },
        },
    });

    return {
        id: r.id,
        userId: r.userId,
        commessaId: r.commessaId,
        ticketId: r.ticketId,
        date: dateStr(r.date),
        hours: Number(r.hours),
        description: r.description,
        billable: r.billable,
        approved: r.approved,
        approvedBy: r.approvedBy,
        approvedAt: r.approvedAt ? r.approvedAt.toISOString() : null,
        createdAt: r.createdAt.toISOString(),
        updatedAt: r.updatedAt.toISOString(),
        commessaName: r.commessa?.name,
        commessaCode: r.commessa?.code,
        ticketCode: r.ticket?.code,
        ticketTitle: r.ticket?.title,
        userFirstName: r.user?.firstName,
        userLastName: r.user?.lastName,
    };
}

export async function bulkApproveTimesheetEntries(
    ids: string[],
    approverId: string
): Promise<number> {
    const result = await prisma.timesheetEntry.updateMany({
        where: { id: { in: ids } },
        data: {
            approved: true,
            approvedBy: approverId,
            approvedAt: new Date(),
        },
    });
    return result.count;
}

export async function deleteTimesheetEntry(id: string, ownerId?: string): Promise<void> {
    await prisma.timesheetEntry.delete({ where: { id, ...(ownerId ? { userId: ownerId } : {}) } });
}
