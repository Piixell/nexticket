const DAY_MS = 86_400_000;

function dayIndex(date: string): number {
    return Date.parse(`${date}T00:00:00.000Z`) / DAY_MS;
}

export function ganttWindow(
    firstDate: string,
    lastDate: string,
    zoom: 'week' | 'month',
    requestedOffset: number
) {
    const base = dayIndex(firstDate) - 3;
    const final = dayIndex(lastDate) + 7;
    const size = zoom === 'week' ? 180 : 730;
    const span = final - base + 1;
    const maxOffset = Math.max(0, span - size);
    const offset = Math.min(maxOffset, Math.max(0, Math.floor(requestedOffset)));
    const first = base + offset;
    const days = Math.min(size, span);
    return { first, last: first + days - 1, days, offset, maxOffset };
}
