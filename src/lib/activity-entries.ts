import type { AppTicketTimeEntry } from './dal/ticket-time-entries';

export function filterActivities(entries: AppTicketTimeEntry[], searchQuery: string) {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return entries;

    return entries.filter((entry) => [
        entry.description,
        entry.activityType,
        entry.userFirstName,
        entry.userLastName,
        entry.ticketCode,
        entry.ticketTitle,
    ].some((value) => value?.toLowerCase().includes(query)));
}

export function getActivityTotals(entries: AppTicketTimeEntry[]) {
    return {
        totalHours: entries.reduce((sum, entry) => sum + entry.hours, 0),
        billableHours: entries
            .filter((entry) => entry.billable)
            .reduce((sum, entry) => sum + entry.hours, 0),
    };
}
