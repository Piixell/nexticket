import { prisma } from '@/lib/prisma';

export interface AppTicketTimeEntry {
    id: string;
    ticketId: string | null;
    userId: string;
    startTime: string;
    endTime: string | null;
    hours: number;
    description: string | null;
    activityType: string;
    billable: boolean;
    createdAt: string;
    updatedAt: string;
    userFirstName?: string;
    userLastName?: string;
    userEmail?: string;
    commessaId?: string;
    commessaName?: string;
    ticketCode?: string;
    ticketTitle?: string;
}

function dateStr(d: Date | string): string {
    if (d instanceof Date) return d.toISOString();
    return d;
}

function dateOnly(d: Date | string): string {
    if (d instanceof Date) return d.toISOString().split('T')[0];
    return d;
}

export async function getTicketTimeEntries(ticketId: string): Promise<AppTicketTimeEntry[]> {
    const entries = await prisma.ticketTimeEntry.findMany({
        where: { ticketId },
        orderBy: { startTime: 'desc' },
        include: {
            user: { select: { firstName: true, lastName: true, email: true } },
        },
    });

    return entries.map(r => ({
        id: r.id,
        ticketId: r.ticketId,
        userId: r.userId,
        startTime: dateStr(r.startTime),
        endTime: r.endTime ? dateStr(r.endTime) : null,
        hours: Number(r.hours),
        description: r.description,
        activityType: r.activityType,
        billable: r.billable,
        createdAt: r.createdAt.toISOString(),
        updatedAt: r.updatedAt.toISOString(),
        userFirstName: r.user?.firstName,
        userLastName: r.user?.lastName,
        userEmail: r.user?.email,
    }));
}

export async function getTicketTimeEntriesByUser(userId: string, startDate?: string, endDate?: string): Promise<AppTicketTimeEntry[]> {
    const entries = await prisma.ticketTimeEntry.findMany({
        where: {
            userId,
            ...(startDate || endDate ? {
                startTime: {
                    ...(startDate ? { gte: new Date(startDate) } : {}),
                    ...(endDate ? { lte: new Date(endDate) } : {}),
                },
            } : {}),
        },
        orderBy: { startTime: 'desc' },
        include: {
            user: { select: { firstName: true, lastName: true, email: true } },
            ticket: { select: { code: true, title: true, commessaId: true } },
        },
    });

    return entries.map(r => ({
        id: r.id,
        ticketId: r.ticketId,
        userId: r.userId,
        startTime: dateStr(r.startTime),
        endTime: r.endTime ? dateStr(r.endTime) : null,
        hours: Number(r.hours),
        description: r.description,
        activityType: r.activityType,
        billable: r.billable,
        createdAt: r.createdAt.toISOString(),
        updatedAt: r.updatedAt.toISOString(),
        userFirstName: r.user?.firstName,
        userLastName: r.user?.lastName,
        userEmail: r.user?.email,
    }));
}

export async function getTicketTimeEntriesByCommessa(commessaId: string, startDate?: string, endDate?: string): Promise<AppTicketTimeEntry[]> {
    const entries = await prisma.ticketTimeEntry.findMany({
        where: {
            ticket: { commessaId },
            ...(startDate || endDate ? {
                startTime: {
                    ...(startDate ? { gte: new Date(startDate) } : {}),
                    ...(endDate ? { lte: new Date(endDate) } : {}),
                },
            } : {}),
        },
        orderBy: { startTime: 'desc' },
        include: {
            user: { select: { firstName: true, lastName: true, email: true } },
            ticket: { select: { code: true, title: true, commessaId: true } },
        },
    });

    return entries.map(r => ({
        id: r.id,
        ticketId: r.ticketId,
        userId: r.userId,
        startTime: dateStr(r.startTime),
        endTime: r.endTime ? dateStr(r.endTime) : null,
        hours: Number(r.hours),
        description: r.description,
        activityType: r.activityType,
        billable: r.billable,
        createdAt: r.createdAt.toISOString(),
        updatedAt: r.updatedAt.toISOString(),
        userFirstName: r.user?.firstName,
        userLastName: r.user?.lastName,
        userEmail: r.user?.email,
    }));
}

export async function createTicketTimeEntry(entry: {
    ticketId: string;
    userId: string;
    startTime: string;
    endTime?: string;
    hours: number;
    description?: string;
    activityType?: string;
    billable?: boolean;
}): Promise<AppTicketTimeEntry> {
    // Get ticket info for timesheet sync
    const ticket = await prisma.ticket.findUnique({
        where: { id: entry.ticketId },
        select: { commessaId: true, code: true, title: true },
    });

    const created = await prisma.ticketTimeEntry.create({
        data: {
            ticketId: entry.ticketId,
            userId: entry.userId,
            startTime: new Date(entry.startTime),
            endTime: entry.endTime ? new Date(entry.endTime) : null,
            hours: entry.hours,
            description: entry.description ?? null,
            activityType: entry.activityType ?? 'development',
            billable: entry.billable ?? true,
        },
        include: {
            user: { select: { firstName: true, lastName: true, email: true } },
        },
    });

    // Sync with timesheet: create a timesheet entry for the same day
    if (ticket && ticket.commessaId) {
        const entryDate = new Date(entry.startTime);
        const dateOnly = new Date(entryDate.getFullYear(), entryDate.getMonth(), entryDate.getDate());
        
        await prisma.timesheetEntry.create({
            data: {
                userId: entry.userId,
                commessaId: ticket.commessaId,
                ticketId: entry.ticketId,
                date: dateOnly,
                hours: entry.hours,
                description: entry.description ?? `[Ticket ${ticket.code}] ${entry.activityType || 'development'}`,
                billable: entry.billable ?? true,
            },
        });
    }

    // Update ticket actualHours
    const totalHours = await prisma.ticketTimeEntry.aggregate({
        where: { ticketId: entry.ticketId },
        _sum: { hours: true },
    });

    await prisma.ticket.update({
        where: { id: entry.ticketId },
        data: { actualHours: totalHours._sum.hours || 0 },
    });

    return {
        id: created.id,
        ticketId: created.ticketId,
        userId: created.userId,
        startTime: created.startTime.toISOString(),
        endTime: created.endTime ? created.endTime.toISOString() : null,
        hours: Number(created.hours),
        description: created.description,
        activityType: created.activityType,
        billable: created.billable,
        createdAt: created.createdAt.toISOString(),
        updatedAt: created.updatedAt.toISOString(),
        userFirstName: created.user?.firstName,
        userLastName: created.user?.lastName,
        userEmail: created.user?.email,
        commessaId: ticket?.commessaId ?? undefined,
        ticketCode: ticket?.code,
        ticketTitle: ticket?.title,
    };
}

export async function updateTicketTimeEntry(id: string, entry: {
    startTime?: string;
    endTime?: string;
    hours?: number;
    description?: string;
    activityType?: string;
    billable?: boolean;
}): Promise<AppTicketTimeEntry> {
    const old = await prisma.ticketTimeEntry.findUnique({ where: { id } });
    if (!old) throw new Error('Not found');

    const updated = await prisma.ticketTimeEntry.update({
        where: { id },
        data: {
            ...(entry.startTime !== undefined ? { startTime: new Date(entry.startTime) } : {}),
            ...(entry.endTime !== undefined ? { endTime: entry.endTime ? new Date(entry.endTime) : null } : {}),
            ...(entry.hours !== undefined ? { hours: entry.hours } : {}),
            ...(entry.description !== undefined ? { description: entry.description } : {}),
            ...(entry.activityType !== undefined ? { activityType: entry.activityType } : {}),
            ...(entry.billable !== undefined ? { billable: entry.billable } : {}),
        },
        include: {
            user: { select: { firstName: true, lastName: true, email: true } },
        },
    });

    // Sync with timesheet: find and update the corresponding timesheet entry
    if (old.ticketId) {
        const ticket = await prisma.ticket.findUnique({
            where: { id: old.ticketId },
            select: { commessaId: true, code: true, title: true },
        });

        if (ticket) {
            const entryDate = new Date(updated.startTime);
            const dateOnly = new Date(entryDate.getFullYear(), entryDate.getMonth(), entryDate.getDate());
            
            // Find existing timesheet entry for this ticket and date
            const existingTimesheet = await prisma.timesheetEntry.findFirst({
                where: {
                    ticketId: old.ticketId,
                    userId: updated.userId,
                    date: dateOnly,
                },
            });

            if (existingTimesheet) {
                await prisma.timesheetEntry.update({
                    where: { id: existingTimesheet.id },
                    data: {
                        hours: updated.hours,
                        description: updated.description ?? `[Ticket ${ticket.code}] ${updated.activityType || 'development'}`,
                        billable: updated.billable,
                    },
                });
            }

            // Update ticket actualHours
            const totalHours = await prisma.ticketTimeEntry.aggregate({
                where: { ticketId: old.ticketId },
                _sum: { hours: true },
            });

            await prisma.ticket.update({
                where: { id: old.ticketId },
                data: { actualHours: totalHours._sum.hours || 0 },
            });
        }
    }

    // Get ticket info for response
    const ticket = old.ticketId ? await prisma.ticket.findUnique({
        where: { id: old.ticketId },
        select: { commessaId: true, code: true, title: true },
    }) : null;

    return {
        id: updated.id,
        ticketId: updated.ticketId,
        userId: updated.userId,
        startTime: updated.startTime.toISOString(),
        endTime: updated.endTime ? updated.endTime.toISOString() : null,
        hours: Number(updated.hours),
        description: updated.description,
        activityType: updated.activityType,
        billable: updated.billable,
        createdAt: updated.createdAt.toISOString(),
        updatedAt: updated.updatedAt.toISOString(),
        userFirstName: updated.user?.firstName,
        userLastName: updated.user?.lastName,
        userEmail: updated.user?.email,
        commessaId: ticket?.commessaId ?? undefined,
        ticketCode: ticket?.code ?? undefined,
        ticketTitle: ticket?.title ?? undefined,
    };
}

export async function deleteTicketTimeEntry(id: string): Promise<void> {
    const old = await prisma.ticketTimeEntry.findUnique({ where: { id } });
    if (!old) throw new Error('Not found');

    await prisma.ticketTimeEntry.delete({ where: { id } });

    // If this was linked to a ticket, sync with timesheet and update ticket hours
    if (old.ticketId) {
        // Get ticket info for timesheet sync
        const ticket = await prisma.ticket.findUnique({
            where: { id: old.ticketId },
            select: { commessaId: true, code: true, title: true },
        });

        // Sync with timesheet: find and delete the corresponding timesheet entry
        if (ticket) {
            const entryDate = new Date(old.startTime);
            const dateOnly = new Date(entryDate.getFullYear(), entryDate.getMonth(), entryDate.getDate());
            
            const existingTimesheet = await prisma.timesheetEntry.findFirst({
                where: {
                    ticketId: old.ticketId,
                    userId: old.userId,
                    date: dateOnly,
                },
            });

            if (existingTimesheet) {
                await prisma.timesheetEntry.delete({ where: { id: existingTimesheet.id } });
            }
        }

        // Update ticket actualHours
        const totalHours = await prisma.ticketTimeEntry.aggregate({
            where: { ticketId: old.ticketId },
            _sum: { hours: true },
        });

        await prisma.ticket.update({
            where: { id: old.ticketId },
            data: { actualHours: totalHours._sum.hours || 0 },
        });
    }
}

export async function getAllTicketTimeEntries(filters?: {
    startDate?: string;
    endDate?: string;
    commessaId?: string;
}): Promise<AppTicketTimeEntry[]> {
    const entries = await prisma.ticketTimeEntry.findMany({
        where: {
            ...(filters?.startDate || filters?.endDate ? {
                startTime: {
                    ...(filters.startDate ? { gte: new Date(filters.startDate) } : {}),
                    ...(filters.endDate ? { lte: new Date(filters.endDate) } : {}),
                },
            } : {}),
            ...(filters?.commessaId ? {
                ticket: { commessaId: filters.commessaId },
            } : {}),
        },
        orderBy: { startTime: 'desc' },
        include: {
            user: { select: { firstName: true, lastName: true, email: true } },
            ticket: { select: { code: true, title: true, commessaId: true } },
        },
    });

    return entries.map(r => ({
        id: r.id,
        ticketId: r.ticketId,
        userId: r.userId,
        startTime: dateStr(r.startTime),
        endTime: r.endTime ? dateStr(r.endTime) : null,
        hours: Number(r.hours),
        description: r.description,
        activityType: r.activityType,
        billable: r.billable,
        createdAt: r.createdAt.toISOString(),
        updatedAt: r.updatedAt.toISOString(),
        userFirstName: r.user?.firstName,
        userLastName: r.user?.lastName,
        userEmail: r.user?.email,
        commessaId: r.ticket?.commessaId ?? undefined,
        ticketCode: r.ticket?.code,
        ticketTitle: r.ticket?.title,
    }));
}

// Create a standalone activity (not linked to a ticket)
export async function createStandaloneActivity(entry: {
    userId: string;
    commessaId?: string;
    startTime: string;
    endTime?: string;
    hours: number;
    description?: string;
    activityType?: string;
    billable?: boolean;
}): Promise<AppTicketTimeEntry> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const createData: any = {
        userId: entry.userId,
        startTime: new Date(entry.startTime),
        endTime: entry.endTime ? new Date(entry.endTime) : null,
        hours: entry.hours,
        description: entry.description ?? null,
        activityType: entry.activityType ?? 'other',
        billable: entry.billable ?? true,
    };
    // ticketId is omitted to make it null (standalone activity)

    const created = await prisma.ticketTimeEntry.create({
        data: createData,
        include: {
            user: { select: { firstName: true, lastName: true, email: true } },
        },
    });

    // If commessaId is provided, sync with timesheet
    if (entry.commessaId) {
        const entryDate = new Date(entry.startTime);
        const dateOnly = new Date(entryDate.getFullYear(), entryDate.getMonth(), entryDate.getDate());
        
        await prisma.timesheetEntry.create({
            data: {
                userId: entry.userId,
                commessaId: entry.commessaId,
                ticketId: null,
                date: dateOnly,
                hours: entry.hours,
                description: entry.description ?? `[Attività] ${entry.activityType || 'other'}`,
                billable: entry.billable ?? true,
            },
        });
    }

    return {
        id: created.id,
        ticketId: created.ticketId,
        userId: created.userId,
        startTime: created.startTime.toISOString(),
        endTime: created.endTime ? created.endTime.toISOString() : null,
        hours: Number(created.hours),
        description: created.description,
        activityType: created.activityType,
        billable: created.billable,
        createdAt: created.createdAt.toISOString(),
        updatedAt: created.updatedAt.toISOString(),
        userFirstName: created.user?.firstName,
        userLastName: created.user?.lastName,
        userEmail: created.user?.email,
        commessaId: entry.commessaId,
    };
}

// Update a standalone activity
export async function updateStandaloneActivity(id: string, entry: {
    startTime?: string;
    endTime?: string;
    hours?: number;
    description?: string;
    activityType?: string;
    billable?: boolean;
    commessaId?: string;
}): Promise<AppTicketTimeEntry> {
    const old = await prisma.ticketTimeEntry.findUnique({
        where: { id },
        include: { user: { select: { firstName: true, lastName: true, email: true } } }
    });
    if (!old) throw new Error('Not found');

    const updated = await prisma.ticketTimeEntry.update({
        where: { id },
        data: {
            startTime: entry.startTime ? new Date(entry.startTime) : undefined,
            endTime: entry.endTime ? new Date(entry.endTime) : null,
            hours: entry.hours,
            description: entry.description,
            activityType: entry.activityType,
            billable: entry.billable,
        },
        include: {
            user: { select: { firstName: true, lastName: true, email: true } },
        },
    });

    return {
        id: updated.id,
        ticketId: updated.ticketId,
        userId: updated.userId,
        startTime: updated.startTime.toISOString(),
        endTime: updated.endTime ? updated.endTime.toISOString() : null,
        hours: Number(updated.hours),
        description: updated.description,
        activityType: updated.activityType,
        billable: updated.billable,
        createdAt: updated.createdAt.toISOString(),
        updatedAt: updated.updatedAt.toISOString(),
        userFirstName: updated.user?.firstName,
        userLastName: updated.user?.lastName,
        userEmail: updated.user?.email,
    };
}

// Delete a standalone activity
export async function deleteStandaloneActivity(id: string): Promise<void> {
    const entry = await prisma.ticketTimeEntry.findUnique({ where: { id } });
    if (!entry) throw new Error('Not found');

    // Delete related timesheet entry
    if (entry.ticketId === null) {
        const entryDate = new Date(entry.startTime);
        const dateOnly = new Date(entryDate.getFullYear(), entryDate.getMonth(), entryDate.getDate());
        
        await prisma.timesheetEntry.deleteMany({
            where: {
                userId: entry.userId,
                date: dateOnly,
                hours: entry.hours,
            },
        });
    }

    await prisma.ticketTimeEntry.delete({ where: { id } });
}

export async function getTimeEntrySummaryByOperator(ticketId: string): Promise<{
    userId: string;
    firstName: string;
    lastName: string;
    totalHours: number;
    billableHours: number;
    nonBillableHours: number;
    entryCount: number;
}[]> {
    // Single optimized query that groups by userId and billable, then aggregates in memory
    const entries = await prisma.ticketTimeEntry.findMany({
        where: { ticketId },
        select: {
            userId: true,
            hours: true,
            billable: true,
            user: {
                select: {
                    firstName: true,
                    lastName: true,
                },
            },
        },
    });

    // Aggregate in memory instead of multiple DB queries
    const summaryMap = new Map<string, {
        firstName: string;
        lastName: string;
        totalHours: number;
        billableHours: number;
        nonBillableHours: number;
        entryCount: number;
    }>();

    for (const entry of entries) {
        const existing = summaryMap.get(entry.userId) || {
            firstName: entry.user?.firstName || '',
            lastName: entry.user?.lastName || '',
            totalHours: 0,
            billableHours: 0,
            nonBillableHours: 0,
            entryCount: 0,
        };

        const hours = Number(entry.hours);
        existing.totalHours += hours;
        existing.entryCount += 1;

        if (entry.billable) {
            existing.billableHours += hours;
        } else {
            existing.nonBillableHours += hours;
        }

        summaryMap.set(entry.userId, existing);
    }

    return Array.from(summaryMap.entries()).map(([userId, data]) => ({
        userId,
        ...data,
    }));
}
