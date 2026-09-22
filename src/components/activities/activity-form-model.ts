type SelectableCommessa = {
    id: string;
    clientId: string | null;
    allowsTravel: boolean;
    needsReview: boolean;
};

type SelectableTicket = { id: string; commessaId: string | null };
type SelectableContact = { id: string; clientId: string; isActive: boolean };

export type ActivitySelectionState = {
    commesse: SelectableCommessa[];
    tickets: SelectableTicket[];
    contacts: SelectableContact[];
    travelEnabled: boolean;
};

export function quarterHourOptions(): string[] {
    return Array.from({ length: 24 * 4 }, (_, index) => {
        const hour = Math.floor(index / 4);
        const minute = (index % 4) * 15;
        return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
    });
}

export function travelDurationOptions(): Array<{ minutes: number; label: string }> {
    return quarterHourOptions().map(value => {
        const [hours, minutes] = value.split(':').map(Number);
        return { minutes: hours * 60 + minutes, label: value };
    });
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
