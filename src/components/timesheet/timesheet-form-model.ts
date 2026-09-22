export type TimesheetEntryPayloadInput = {
    userId: string;
    commessaId: string;
    ticketId: string;
    date: string;
    hours: number;
    description: string;
    billable: boolean;
};

export type TimesheetEntryPayload = {
    userId: string;
    commessaId: string | null;
    ticketId: string | null;
    date: string;
    hours: number;
    description: string | null;
    billable: boolean;
};

type GroupableTimesheetEntry = {
    id: string;
    commessaId: string | null;
    commessaName?: string;
    date: string;
    hours: number;
    approved: boolean;
};

type NamedCommessa = { id: string; name: string };

export type TimesheetCommessaGroup<T extends GroupableTimesheetEntry> = {
    commessaId: string | null;
    name: string;
    days: Record<string, T[]>;
    total: number;
    approvedTotal: number;
};

export function buildTimesheetEntryPayload(
    input: TimesheetEntryPayloadInput
): TimesheetEntryPayload {
    const commessaId = input.commessaId || null;

    return {
        ...input,
        commessaId,
        ticketId: commessaId && input.ticketId !== 'none' ? input.ticketId : null,
        description: input.description || null,
        billable: commessaId ? input.billable : false,
    };
}

export function groupTimesheetEntriesByCommessa<T extends GroupableTimesheetEntry>(
    entries: T[],
    commesse: NamedCommessa[]
): TimesheetCommessaGroup<T>[] {
    const groups: Record<string, TimesheetCommessaGroup<T>> = {};

    entries.forEach(entry => {
        const key = entry.commessaId ?? 'unassigned';
        if (!groups[key]) {
            const commessa = commesse.find(item => item.id === entry.commessaId);
            groups[key] = {
                commessaId: entry.commessaId,
                name: entry.commessaId
                    ? entry.commessaName || commessa?.name || 'Sconosciuta'
                    : 'Senza commessa',
                days: {},
                total: 0,
                approvedTotal: 0,
            };
        }

        groups[key].days[entry.date] ??= [];
        groups[key].days[entry.date].push(entry);
        groups[key].total += entry.hours;
        if (entry.approved) groups[key].approvedTotal += entry.hours;
    });

    return Object.values(groups);
}
