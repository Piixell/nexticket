import { fromZonedTime } from 'date-fns-tz';

import { ACTIVITY_TIME_ZONE, type ActivityStatus } from './domain';

export type ActivityQueryFilters = {
    startDate?: string;
    endDate?: string;
    clientId?: string;
    commessaId?: string;
    ticketId?: string;
    status?: ActivityStatus;
    operatorId?: string;
};

type ActivityActor = { id: string; role?: string | null };

function localDayStart(date: string): Date {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        throw new Error('Intervallo date non valido');
    }
    return fromZonedTime(`${date}T00:00:00`, ACTIVITY_TIME_ZONE);
}

function nextLocalDayStart(date: string): Date {
    const [year, month, day] = date.split('-').map(Number);
    const next = new Date(Date.UTC(year, month - 1, day + 1));
    const nextDate = [
        next.getUTCFullYear(),
        String(next.getUTCMonth() + 1).padStart(2, '0'),
        String(next.getUTCDate()).padStart(2, '0'),
    ].join('-');
    return localDayStart(nextDate);
}

export function buildActivityWhere(
    actor: ActivityActor,
    filters: ActivityQueryFilters
): Record<string, unknown> {
    const where: Record<string, unknown> = {};
    const canReadAll = actor.role === 'admin' || actor.role === 'manager';
    if (!canReadAll) where.creatorId = actor.id;
    if (canReadAll && filters.operatorId) where.creatorId = filters.operatorId;

    if (filters.startDate || filters.endDate) {
        where.startAt = {
            ...(filters.startDate ? { gte: localDayStart(filters.startDate) } : {}),
            ...(filters.endDate ? { lt: nextLocalDayStart(filters.endDate) } : {}),
        };
    }
    if (filters.clientId) where.commessa = { clientId: filters.clientId };
    if (filters.commessaId) where.commessaId = filters.commessaId;
    if (filters.ticketId) where.ticketId = filters.ticketId;
    if (filters.status) where.status = filters.status;

    return where;
}

export function creatorIdForMutation(
    actor: { id: string },
    payload: Record<string, unknown>
): string {
    void payload;
    return actor.id;
}
