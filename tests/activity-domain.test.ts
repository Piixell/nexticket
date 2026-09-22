import assert from 'node:assert/strict';
import test from 'node:test';

import {
    buildActivityTiming,
    canMutateActivity,
    canReadAllActivities,
    normalizeTravelDetails,
    resolveReportRecipient,
    validateActivityRelations,
} from '../src/lib/activities/domain';

test('calcola 105 minuti tra due quarti d’ora validi', () => {
    const timing = buildActivityTiming({ date: '2026-09-22', startTime: '09:15', endTime: '11:00' });
    assert.equal(timing.durationMinutes, 105);
    assert.equal(timing.startAt.toISOString(), '2026-09-22T07:15:00.000Z');
    assert.equal(timing.endAt.toISOString(), '2026-09-22T09:00:00.000Z');
});

test('rifiuta minuti diversi da 00 15 30 45', () => {
    assert.throws(
        () => buildActivityTiming({ date: '2026-09-22', startTime: '09:10', endTime: '10:00' }),
        /quarti d'ora/
    );
});

test('rifiuta un orario locale inesistente durante il cambio ora', () => {
    assert.throws(
        () => buildActivityTiming({ date: '2026-03-29', startTime: '02:15', endTime: '03:15' }),
        /orario locale non valido/
    );
});

test('usa prima la mail del contatto e poi quella master', () => {
    assert.deepEqual(
        resolveReportRecipient({ name: 'Anna', email: 'anna@example.it' }, { name: 'ACME', email: 'info@acme.it' }),
        { name: 'Anna', email: 'anna@example.it', source: 'contact' }
    );
    assert.deepEqual(
        resolveReportRecipient({ name: 'Anna', email: null }, { name: 'ACME', email: 'info@acme.it' }),
        { name: 'ACME', email: 'info@acme.it', source: 'client' }
    );
    assert.equal(resolveReportRecipient(null, { name: 'ACME', email: null }), null);
});

test('solo admin e manager leggono tutte le attività, solo il proprietario modifica', () => {
    assert.equal(canReadAllActivities('admin'), true);
    assert.equal(canReadAllActivities('manager'), true);
    assert.equal(canReadAllActivities('employee'), false);
    assert.equal(canMutateActivity('user-1', 'user-1'), true);
    assert.equal(canMutateActivity('admin-1', 'user-1'), false);
});

test('rifiuta contatto incoerente e trasferta non prevista', () => {
    assert.throws(
        () => validateActivityRelations(
            { clientId: 'client-1', commessaId: 'commessa-1', ticketId: null, contactId: 'contact-2', travel: false },
            {
                commessa: { id: 'commessa-1', clientId: 'client-1', allowsTravel: false, needsReview: false },
                ticket: null,
                contact: { id: 'contact-2', clientId: 'client-2', isActive: true },
            }
        ),
        /contatto non appartiene al cliente/i
    );
    assert.throws(
        () => validateActivityRelations(
            { clientId: 'client-1', commessaId: 'commessa-1', ticketId: null, contactId: null, travel: true },
            {
                commessa: { id: 'commessa-1', clientId: 'client-1', allowsTravel: false, needsReview: false },
                ticket: null,
                contact: null,
            }
        ),
        /non prevede trasferte/i
    );
});

test('normalizza ore viaggio a quarti d’ora e chilometri non negativi', () => {
    assert.deepEqual(
        normalizeTravelDetails({ travel: true, travelMinutes: 75, travelKm: 18.5 }),
        { travelMinutes: 75, travelKm: 18.5 }
    );
    assert.throws(
        () => normalizeTravelDetails({ travel: true, travelMinutes: 70, travelKm: 18.5 }),
        /quarti d'ora/
    );
    assert.throws(
        () => normalizeTravelDetails({ travel: true, travelMinutes: 75, travelKm: -1 }),
        /chilometri/
    );
});

test('azzera ore viaggio e chilometri quando la trasferta non è selezionata', () => {
    assert.deepEqual(
        normalizeTravelDetails({ travel: false, travelMinutes: 75, travelKm: 18.5 }),
        { travelMinutes: 0, travelKm: 0 }
    );
});
