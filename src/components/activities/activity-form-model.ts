import type { EntityAutocompleteValue } from '@/lib/forms/entity-autocomplete';
import { parseSmartQuarterTime } from '@/lib/forms/smart-date-time';

type SelectableCommessa = {
    id: string;
    clientId: string | null;
    allowsTravel: boolean;
    needsReview: boolean;
};

type SelectableTicket = { id: string; commessaId: string | null };
type SelectableContact = { id: string; clientId: string; isActive: boolean };
type NamedCommessa = { code: string; name: string };

export type ActivitySelectionState = {
    commesse: SelectableCommessa[];
    tickets: SelectableTicket[];
    contacts: SelectableContact[];
    travelEnabled: boolean;
};

type ActivityClientDependentState = {
    clientId: string;
    clientText: string;
    commessaId: string;
    commessaText: string;
    ticketId: string | null;
    contactId: string | null;
    travel: boolean;
    travelTime: string;
    travelKmText: string;
};

type ActivityCommessaDependentState = {
    commessaId: string;
    commessaText: string;
    ticketId: string | null;
    travel: boolean;
    travelTime: string;
    travelKmText: string;
};

export function changeActivityClientSelection<T extends ActivityClientDependentState>(
    state: T,
    selection: EntityAutocompleteValue
): T {
    const clientId = selection.selectedId || '';
    if (clientId === state.clientId) {
        return { ...state, clientId, clientText: selection.text };
    }

    return {
        ...state,
        clientId,
        clientText: selection.text,
        commessaId: '',
        commessaText: '',
        ticketId: null,
        contactId: null,
        travel: false,
        travelTime: '00:00',
        travelKmText: '0',
    };
}

export function changeActivityCommessaSelection<T extends ActivityCommessaDependentState>(
    state: T,
    selection: EntityAutocompleteValue
): T {
    const commessaId = selection.selectedId || '';
    if (commessaId === state.commessaId) {
        return { ...state, commessaId, commessaText: selection.text };
    }

    return {
        ...state,
        commessaId,
        commessaText: selection.text,
        ticketId: null,
        travel: false,
        travelTime: '00:00',
        travelKmText: '0',
    };
}

export function formatActivityCommessaLabel(commessa: Pick<NamedCommessa, 'code' | 'name'>): string {
    return `${commessa.code} · ${commessa.name}`;
}

export function formatTravelTimeText(minutes: number): string {
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    return `${String(hours).padStart(2, '0')}:${String(remainingMinutes).padStart(2, '0')}`;
}

export function formatTravelKmText(km: number): string {
    return String(km).replace('.', ',');
}

export function parseActivityTravelValues(input: {
    travelTime: string;
    travelKm: string;
}): { travelMinutes: number; travelKm: number } {
    const parsedTime = parseSmartQuarterTime(input.travelTime);
    if (!parsedTime.ok) {
        throw new Error('Le ore viaggio devono usare il formato HH:mm a quarti d’ora');
    }

    const normalizedKm = input.travelKm.trim().replace(',', '.');
    if (!/^\d+(?:\.\d+)?$/.test(normalizedKm)) {
        throw new Error('I chilometri devono essere un numero maggiore o uguale a zero');
    }

    const [travelHours, travelMinutes] = parsedTime.value.split(':').map(Number);
    return {
        travelMinutes: travelHours * 60 + travelMinutes,
        travelKm: Number(normalizedKm),
    };
}

export function deriveActivitySelection(input: {
    clientId: string;
    commessaId: string;
    commesse: SelectableCommessa[];
    tickets: SelectableTicket[];
    contacts: SelectableContact[];
}): ActivitySelectionState {
    const commesse = input.commesse.filter(
        item => item.clientId === input.clientId && !item.needsReview
    );
    const tickets = input.tickets.filter(item => item.commessaId === input.commessaId);
    const contacts = input.contacts.filter(
        item => item.clientId === input.clientId && item.isActive
    );
    const selectedCommessa = commesse.find(item => item.id === input.commessaId);

    return {
        commesse,
        tickets,
        contacts,
        travelEnabled: selectedCommessa?.allowsTravel === true,
    };
}
