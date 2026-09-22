import { formatInTimeZone, fromZonedTime } from 'date-fns-tz';

export const ACTIVITY_TIME_ZONE = 'Europe/Rome';

export type ActivityStatus = 'open' | 'planned' | 'in_progress' | 'closed';

export type ActivityInput = {
    clientId: string;
    commessaId: string;
    ticketId?: string | null;
    contactId?: string | null;
    title: string;
    description?: string | null;
    date: string;
    startTime: string;
    endTime: string;
    travel: boolean;
    travelMinutes?: number;
    travelKm?: number;
    status: ActivityStatus;
};

export type ActivityTiming = {
    startAt: Date;
    endAt: Date;
    durationMinutes: number;
};

export type ActivityTravelDetails = {
    travelMinutes: number;
    travelKm: number;
};

export type ReportRecipient = {
    name: string;
    email: string;
    source: 'contact' | 'client';
};

export type ActivityRelationInput = {
    clientId: string;
    commessaId: string;
    ticketId: string | null;
    contactId: string | null;
    travel: boolean;
};

export type ActivityRelationContext = {
    commessa: {
        id: string;
        clientId: string | null;
        allowsTravel: boolean;
        needsReview: boolean;
    };
    ticket: { id: string; commessaId: string | null } | null;
    contact: { id: string; clientId: string; isActive: boolean } | null;
};

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const QUARTER_PATTERN = /^([01]\d|2[0-3]):(00|15|30|45)$/;

function localInstant(date: string, time: string): Date {
    const requested = `${date}T${time}`;
    const instant = fromZonedTime(`${requested}:00`, ACTIVITY_TIME_ZONE);
    const roundTrip = formatInTimeZone(
        instant,
        ACTIVITY_TIME_ZONE,
        "yyyy-MM-dd'T'HH:mm"
    );

    if (roundTrip !== requested) {
        throw new Error('Data o orario locale non valido');
    }

    return instant;
}

export function buildActivityTiming(input: {
    date: string;
    startTime: string;
    endTime: string;
}): ActivityTiming {
    if (!DATE_PATTERN.test(input.date)) {
        throw new Error('Data attività non valida');
    }
    if (!QUARTER_PATTERN.test(input.startTime) || !QUARTER_PATTERN.test(input.endTime)) {
        throw new Error("Gli orari devono essere impostati a quarti d'ora");
    }

    const startAt = localInstant(input.date, input.startTime);
    const endAt = localInstant(input.date, input.endTime);
    const durationMinutes = (endAt.getTime() - startAt.getTime()) / 60_000;

    if (!Number.isInteger(durationMinutes) || durationMinutes <= 0) {
        throw new Error("L'ora di fine deve essere successiva all'ora di inizio");
    }

    return { startAt, endAt, durationMinutes };
}

export function normalizeTravelDetails(input: {
    travel: boolean;
    travelMinutes?: number | null;
    travelKm?: number | null;
}): ActivityTravelDetails {
    if (!input.travel) return { travelMinutes: 0, travelKm: 0 };

    const travelMinutes = Number(input.travelMinutes ?? 0);
    const travelKm = Number(input.travelKm ?? 0);
    if (
        !Number.isInteger(travelMinutes) ||
        travelMinutes < 0 ||
        travelMinutes > 23 * 60 + 45 ||
        travelMinutes % 15 !== 0
    ) {
        throw new Error("Le ore viaggio devono essere impostate a quarti d'ora");
    }
    if (!Number.isFinite(travelKm) || travelKm < 0) {
        throw new Error('I chilometri di viaggio devono essere un numero non negativo');
    }

    return { travelMinutes, travelKm };
}

function cleanEmail(value: string | null | undefined): string | null {
    const email = value?.trim().toLowerCase();
    return email || null;
}

export function resolveReportRecipient(
    contact: { name: string; email: string | null } | null,
    client: { name: string; email: string | null }
): ReportRecipient | null {
    const contactEmail = cleanEmail(contact?.email);
    if (contact && contactEmail) {
        return { name: contact.name, email: contactEmail, source: 'contact' };
    }

    const clientEmail = cleanEmail(client.email);
    return clientEmail
        ? { name: client.name, email: clientEmail, source: 'client' }
        : null;
}

export function canReadAllActivities(role: string | null | undefined): boolean {
    return role === 'admin' || role === 'manager';
}

export function canMutateActivity(actorId: string, creatorId: string): boolean {
    return actorId === creatorId;
}

export function validateActivityRelations(
    input: ActivityRelationInput,
    context: ActivityRelationContext
): void {
    if (
        context.commessa.id !== input.commessaId ||
        context.commessa.clientId !== input.clientId ||
        context.commessa.needsReview
    ) {
        throw new Error('La commessa non è valida per il cliente selezionato');
    }

    if (input.ticketId && (!context.ticket || context.ticket.commessaId !== input.commessaId)) {
        throw new Error('Il ticket non appartiene alla commessa selezionata');
    }

    if (
        input.contactId &&
        (!context.contact ||
            !context.contact.isActive ||
            context.contact.clientId !== input.clientId)
    ) {
        throw new Error('Il contatto non appartiene al cliente selezionato o non è attivo');
    }

    if (input.travel && !context.commessa.allowsTravel) {
        throw new Error('La commessa non prevede trasferte');
    }
}
