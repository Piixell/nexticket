import assert from 'node:assert/strict';
import test from 'node:test';

import { filterActivities, getActivitySaveTarget, getActivityTotals } from '../src/lib/activity-entries';

const entries = [
    {
        id: 'linked', ticketId: 'ticket-1', userId: 'user-1', startTime: '2026-09-20T09:00:00.000Z', endTime: null,
        hours: 2, description: 'Correzione login', activityType: 'bugfix', billable: true,
        createdAt: '2026-09-20T09:00:00.000Z', updatedAt: '2026-09-20T09:00:00.000Z',
        ticketCode: 'TKT-42', ticketTitle: 'Accesso al portale',
    },
    {
        id: 'standalone', ticketId: null, userId: 'user-1', startTime: '2026-09-20T13:00:00.000Z', endTime: null,
        hours: 1.5, description: 'Formazione interna', activityType: 'other', billable: false,
        createdAt: '2026-09-20T13:00:00.000Z', updatedAt: '2026-09-20T13:00:00.000Z',
    },
];

test('include le attività collegate al ticket e le trova per codice', () => {
    const activities = filterActivities(entries, 'tkt-42');

    assert.deepEqual(activities.map((entry) => entry.id), ['linked']);
});

test('calcola i totali includendo attività collegate e autonome', () => {
    assert.deepEqual(getActivityTotals(entries), {
        totalHours: 3.5,
        billableHours: 2,
    });
});

test('modifica un’attività autonoma con PATCH senza crearne una nuova', () => {
    assert.deepEqual(getActivitySaveTarget(entries[1]), {
        method: 'PATCH',
        path: '/activities/standalone',
    });
});

test('modifica la stessa sessione quando l’attività è collegata a un ticket', () => {
    assert.deepEqual(getActivitySaveTarget(entries[0]), {
        method: 'PATCH',
        path: '/tickets/ticket-1/time-entries/linked',
    });
});

test('crea una nuova attività soltanto quando non esiste una voce in modifica', () => {
    assert.deepEqual(getActivitySaveTarget(null), {
        method: 'POST',
        path: '/activities',
    });
});
