import { formatInTimeZone } from 'date-fns-tz';

import { ACTIVITY_TIME_ZONE } from './domain';

export type LegacyCommessaResolution = {
    commessaId: string | null;
    needsReview: boolean;
};

export type LegacyActivityDraft = {
    legacyTimeEntryId: string;
    title: string;
    startAt: Date;
    endAt: Date;
    durationMinutes: number;
    needsReview: boolean;
};

export function chooseLegacyCommessa(input: {
    ticketCommessaId: string | null;
    timesheetCommessaIds: string[];
}): LegacyCommessaResolution {
    if (input.ticketCommessaId) {
        return { commessaId: input.ticketCommessaId, needsReview: false };
    }

    const unique = [...new Set(input.timesheetCommessaIds)];
    return unique.length === 1
        ? { commessaId: unique[0], needsReview: false }
        : { commessaId: null, needsReview: true };
}

export function mapLegacyTimeEntry(input: {
    id: string;
    ticketTitle: string | null;
    description: string | null;
    startAt: Date;
    endAt: Date | null;
    hours: number;
    commessaId: string | null;
    commessaNeedsReview: boolean;
}): LegacyActivityDraft {
    const rawDurationMinutes = input.hours * 60;
    const durationMinutes = Math.round(rawDurationMinutes);
    const endAt = input.endAt ?? new Date(input.startAt.getTime() + durationMinutes * 60_000);
    const intervalMinutes = (endAt.getTime() - input.startAt.getTime()) / 60_000;
    const localStartMinutes = formatInTimeZone(input.startAt, ACTIVITY_TIME_ZONE, 'mm');
    const localEndMinutes = formatInTimeZone(endAt, ACTIVITY_TIME_ZONE, 'mm');
    const validQuarterMinutes = new Set(['00', '15', '30', '45']);
    const quarterValid = validQuarterMinutes.has(localStartMinutes) &&
        validQuarterMinutes.has(localEndMinutes);
    const title = input.ticketTitle?.trim() ||
        input.description?.trim().slice(0, 120) ||
        'Attività migrata';

    return {
        legacyTimeEntryId: input.id,
        title,
        startAt: input.startAt,
        endAt,
        durationMinutes,
        needsReview: input.commessaNeedsReview ||
            !input.commessaId ||
            !quarterValid ||
            !Number.isInteger(rawDurationMinutes) ||
            intervalMinutes !== durationMinutes ||
            durationMinutes <= 0 ||
            endAt <= input.startAt,
    };
}
