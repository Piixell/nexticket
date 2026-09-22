import assert from 'node:assert/strict';
import test from 'node:test';

import {
    changeActivityClientSelection,
    changeActivityCommessaSelection,
    deriveActivitySelection,
    formatActivityCommessaLabel,
    formatTravelKmText,
    formatTravelTimeText,
    parseActivityTravelValues,
} from '../src/components/activities/activity-form-model';

const existingState = {
    clientId: 'client-1',
    clientText: 'Vecchio cliente',
    commessaId: 'commessa-1',
    commessaText: 'C-001 · Assistenza',
    ticketId: 'ticket-1',
    contactId: 'contact-1',
    travel: true,
    travelTime: '01:00',
    travelKmText: '25',
    title: 'Intervento',
};

test('cambiando cliente azzera commessa ticket contatto e trasferta', () => {
    const next = changeActivityClientSelection(existingState, {
        text: 'Nuovo cliente',
        selectedId: 'client-2',
    });

    assert.equal(next.clientId, 'client-2');
    assert.equal(next.commessaId, '');
    assert.equal(next.ticketId, null);
    assert.equal(next.contactId, null);
    assert.equal(next.travel, false);
    assert.equal(next.title, 'Intervento');
});

test('cambiando commessa azzera ticket e trasferta ma mantiene il cliente', () => {
    const next = changeActivityCommessaSelection(existingState, {
        text: 'C-002 · Sviluppo',
        selectedId: 'commessa-2',
    });

    assert.equal(next.clientId, 'client-1');
    assert.equal(next.commessaId, 'commessa-2');
    assert.equal(next.ticketId, null);
    assert.equal(next.travel, false);
});

test('converte ore viaggio e chilometri nel payload attività', () => {
    assert.deepEqual(parseActivityTravelValues({
        travelTime: '01:30',
        travelKm: '18,5',
    }), {
        travelMinutes: 90,
        travelKm: 18.5,
    });
});

test('rifiuta durata viaggio e chilometri non validi', () => {
    assert.throws(() => parseActivityTravelValues({
        travelTime: '01:10',
        travelKm: '18',
    }), /ore viaggio/i);
    assert.throws(() => parseActivityTravelValues({
        travelTime: '01:30',
        travelKm: '-2',
    }), /chilometri/i);
});

test('formatta i valori viaggio salvati', () => {
    assert.equal(formatTravelTimeText(90), '01:30');
    assert.equal(formatTravelKmText(18.5), '18,5');
    assert.equal(formatActivityCommessaLabel({ code: 'C-104', name: 'Assistenza' }), 'C-104 · Assistenza');
});

test('filtra commesse ticket e contatti e disabilita la trasferta', () => {
    const state = deriveActivitySelection({
        clientId: 'client-1',
        commessaId: 'commessa-1',
        commesse: [
            { id: 'commessa-1', clientId: 'client-1', allowsTravel: false, needsReview: false },
            { id: 'commessa-2', clientId: 'client-2', allowsTravel: true, needsReview: false },
            { id: 'commessa-review', clientId: 'client-1', allowsTravel: true, needsReview: true },
        ],
        tickets: [
            { id: 'ticket-1', commessaId: 'commessa-1' },
            { id: 'ticket-2', commessaId: 'commessa-2' },
        ],
        contacts: [
            { id: 'contact-1', clientId: 'client-1', isActive: true },
            { id: 'contact-2', clientId: 'client-2', isActive: true },
            { id: 'contact-inactive', clientId: 'client-1', isActive: false },
        ],
    });
    assert.deepEqual(state.commesse.map(item => item.id), ['commessa-1']);
    assert.deepEqual(state.tickets.map(item => item.id), ['ticket-1']);
    assert.deepEqual(state.contacts.map(item => item.id), ['contact-1']);
    assert.equal(state.travelEnabled, false);
});
