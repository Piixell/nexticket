import assert from 'node:assert/strict';
import test from 'node:test';

import {
    chooseLegacyCommessa,
    mapLegacyTimeEntry,
} from '../src/lib/activities/migration';

test('preferisce la commessa del ticket', () => {
    assert.deepEqual(
        chooseLegacyCommessa({
            ticketCommessaId: 'commessa-ticket',
            timesheetCommessaIds: ['commessa-altro'],
        }),
        { commessaId: 'commessa-ticket', needsReview: false }
    );
});

test('usa una sola commessa timesheet per attività autonoma', () => {
    assert.deepEqual(
        chooseLegacyCommessa({
            ticketCommessaId: null,
            timesheetCommessaIds: ['commessa-1', 'commessa-1'],
        }),
        { commessaId: 'commessa-1', needsReview: false }
    );
});

test('non sceglie arbitrariamente tra due commesse timesheet', () => {
    assert.deepEqual(
        chooseLegacyCommessa({
            ticketCommessaId: null,
            timesheetCommessaIds: ['commessa-1', 'commessa-2'],
        }),
        { commessaId: null, needsReview: true }
    );
});

test('ricostruisce la fine dalle ore storiche e marca gli orari non a quarto', () => {
    const result = mapLegacyTimeEntry({
        id: 'legacy-1',
        ticketTitle: null,
        description: 'Analisi tecnica approfondita',
        startAt: new Date('2026-09-22T07:10:00.000Z'),
        endAt: null,
        hours: 1.5,
        commessaId: 'commessa-1',
        commessaNeedsReview: false,
    });

    assert.equal(result.title, 'Analisi tecnica approfondita');
    assert.equal(result.durationMinutes, 90);
    assert.equal(result.needsReview, true);
    assert.equal(result.legacyTimeEntryId, 'legacy-1');
});

test('marca per revisione una durata storica che non equivale a minuti interi', () => {
    const result = mapLegacyTimeEntry({
        id: 'legacy-decimal',
        ticketTitle: null,
        description: null,
        startAt: new Date('2026-09-22T07:00:00.000Z'),
        endAt: new Date('2026-09-22T08:30:00.000Z'),
        hours: 1.333,
        commessaId: 'commessa-1',
        commessaNeedsReview: false,
    });

    assert.equal(result.needsReview, true);
});
