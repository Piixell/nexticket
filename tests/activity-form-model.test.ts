import assert from 'node:assert/strict';
import test from 'node:test';

import {
    deriveActivitySelection,
    quarterHourOptions,
} from '../src/components/activities/activity-form-model';

test('genera 96 orari giornalieri a quarti d’ora', () => {
    const options = quarterHourOptions();
    assert.equal(options.length, 96);
    assert.equal(options[0], '00:00');
    assert.equal(options[95], '23:45');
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
