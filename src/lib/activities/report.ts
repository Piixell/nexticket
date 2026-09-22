import { formatInTimeZone } from 'date-fns-tz';

import { ACTIVITY_TIME_ZONE } from './domain';

export type ReportActivity = {
    durationMinutes: number;
    commessaBillable: boolean | null;
    commessaId?: string | null;
    commessaCode?: string | null;
    commessaName?: string | null;
    travel: boolean;
    status: string;
    creatorId?: string;
    creatorFirstName?: string;
    creatorLastName?: string;
    ticketId?: string | null;
    ticketCode?: string | null;
    ticketTitle?: string | null;
    startAt?: string;
};

export interface ActivityReportTotals {
    totalMinutes: number;
    billableMinutes: number;
    nonBillableMinutes: number;
    travelCount: number;
    activityCount: number;
}

export function activityHoursFromMinutes(minutes: number): number {
    return minutes / 60;
}

export type ActivityOperatorGroup = {
    operatorId: string;
    firstName: string;
    lastName: string;
    totalMinutes: number;
    billableMinutes: number;
    activityCount: number;
    ticketCount: number;
};

export type ActivityTicketGroup = {
    ticketId: string | null;
    ticketCode: string | null;
    ticketTitle: string | null;
    totalMinutes: number;
    billableMinutes: number;
    activityCount: number;
    operatorCount: number;
};

export type ActivityCommessaGroup = {
    commessaId: string;
    commessaCode: string | null;
    commessaName: string | null;
    totalMinutes: number;
    billableMinutes: number;
    activityCount: number;
    operatorCount: number;
};

export type ActivityDayGroup = {
    date: string;
    totalMinutes: number;
    billableMinutes: number;
    activityCount: number;
    operators: ActivityOperatorGroup[];
};

export function getActivityReportTotals(entries: ReportActivity[]): ActivityReportTotals {
    const totalMinutes = entries.reduce((sum, entry) => sum + entry.durationMinutes, 0);
    const billableMinutes = entries
        .filter(entry => entry.commessaBillable)
        .reduce((sum, entry) => sum + entry.durationMinutes, 0);
    return {
        totalMinutes,
        billableMinutes,
        nonBillableMinutes: totalMinutes - billableMinutes,
        travelCount: entries.filter(entry => entry.travel).length,
        activityCount: entries.length,
    };
}

export function groupActivitiesByOperator(entries: ReportActivity[]): ActivityOperatorGroup[] {
    const groups = new Map<string, {
        operatorId: string;
        firstName: string;
        lastName: string;
        entries: ReportActivity[];
        ticketIds: Set<string>;
    }>();
    entries.forEach(entry => {
        const operatorId = entry.creatorId || 'unknown';
        const group = groups.get(operatorId) || {
            operatorId,
            firstName: entry.creatorFirstName || '',
            lastName: entry.creatorLastName || '',
            entries: [],
            ticketIds: new Set<string>(),
        };
        group.entries.push(entry);
        if (entry.ticketId) group.ticketIds.add(entry.ticketId);
        groups.set(operatorId, group);
    });
    return [...groups.values()].map(group => {
        const totals = getActivityReportTotals(group.entries);
        return {
            operatorId: group.operatorId,
            firstName: group.firstName,
            lastName: group.lastName,
            totalMinutes: totals.totalMinutes,
            billableMinutes: totals.billableMinutes,
            activityCount: totals.activityCount,
            ticketCount: group.ticketIds.size,
        };
    }).sort((a, b) => b.totalMinutes - a.totalMinutes);
}

export function groupActivitiesByTicket(entries: ReportActivity[]): ActivityTicketGroup[] {
    const groups = new Map<string, { entries: ReportActivity[]; operatorIds: Set<string> }>();
    entries.forEach(entry => {
        const key = entry.ticketId || 'no-ticket';
        const group = groups.get(key) || { entries: [], operatorIds: new Set<string>() };
        group.entries.push(entry);
        if (entry.creatorId) group.operatorIds.add(entry.creatorId);
        groups.set(key, group);
    });
    return [...groups.values()].map(group => {
        const first = group.entries[0];
        const totals = getActivityReportTotals(group.entries);
        return {
            ticketId: first.ticketId || null,
            ticketCode: first.ticketCode || null,
            ticketTitle: first.ticketTitle || null,
            totalMinutes: totals.totalMinutes,
            billableMinutes: totals.billableMinutes,
            activityCount: totals.activityCount,
            operatorCount: group.operatorIds.size,
        };
    }).sort((a, b) => b.totalMinutes - a.totalMinutes);
}

export function groupActivitiesByCommessa(entries: ReportActivity[]): ActivityCommessaGroup[] {
    const groups = new Map<string, { entries: ReportActivity[]; operatorIds: Set<string> }>();
    entries.forEach(entry => {
        if (!entry.commessaId) return;
        const group = groups.get(entry.commessaId) || { entries: [], operatorIds: new Set<string>() };
        group.entries.push(entry);
        if (entry.creatorId) group.operatorIds.add(entry.creatorId);
        groups.set(entry.commessaId, group);
    });
    return [...groups.entries()].map(([commessaId, group]) => {
        const first = group.entries[0];
        const totals = getActivityReportTotals(group.entries);
        return {
            commessaId,
            commessaCode: first.commessaCode || null,
            commessaName: first.commessaName || null,
            totalMinutes: totals.totalMinutes,
            billableMinutes: totals.billableMinutes,
            activityCount: totals.activityCount,
            operatorCount: group.operatorIds.size,
        };
    }).sort((a, b) => b.totalMinutes - a.totalMinutes);
}

export function groupActivitiesByDay(entries: ReportActivity[]): ActivityDayGroup[] {
    const groups = new Map<string, ReportActivity[]>();
    entries.forEach(entry => {
        if (!entry.startAt) return;
        const date = formatInTimeZone(entry.startAt, ACTIVITY_TIME_ZONE, 'yyyy-MM-dd');
        groups.set(date, [...(groups.get(date) || []), entry]);
    });
    return [...groups.entries()].map(([date, rows]) => {
        const totals = getActivityReportTotals(rows);
        return {
            date,
            totalMinutes: totals.totalMinutes,
            billableMinutes: totals.billableMinutes,
            activityCount: totals.activityCount,
            operators: groupActivitiesByOperator(rows),
        };
    }).sort((a, b) => a.date.localeCompare(b.date));
}
