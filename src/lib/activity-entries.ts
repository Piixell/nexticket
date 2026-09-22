import type { AppActivity } from './dal/activities';

export function filterActivities(entries: AppActivity[], searchQuery: string) {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return entries;

    return entries.filter(entry => [
        entry.title,
        entry.description,
        entry.clientName,
        entry.commessaCode,
        entry.commessaName,
        entry.creatorFirstName,
        entry.creatorLastName,
        entry.ticketCode,
        entry.ticketTitle,
    ].some(value => value?.toLowerCase().includes(query)));
}

export function getActivityTotals(entries: AppActivity[]) {
    const totalMinutes = entries.reduce((sum, entry) => sum + entry.durationMinutes, 0);
    const billableMinutes = entries
        .filter(entry => entry.commessaBillable)
        .reduce((sum, entry) => sum + entry.durationMinutes, 0);
    return {
        totalHours: totalMinutes / 60,
        billableHours: billableMinutes / 60,
    };
}
