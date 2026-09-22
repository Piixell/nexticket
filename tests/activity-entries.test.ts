import assert from 'node:assert/strict';
import test from 'node:test';

import { filterActivities, getActivityTotals } from '../src/lib/activity-entries';
import type { AppActivity } from '../src/lib/dal/activities';

const base: Omit<AppActivity, 'id' | 'title' | 'description' | 'durationMinutes' | 'commessaBillable'> = {
    creatorId: 'user-1',
    creatorFirstName: 'Mario',
    creatorLastName: 'Rossi',
    clientId: 'client-1',
    clientName: 'ACME',
    commessaId: 'commessa-1',
    commessaCode: 'COM-001',
    commessaName: 'Assistenza',
    ticketId: null,
    ticketCode: null,
    ticketTitle: null,
    contactId: null,
    contactName: null,
    startAt: '2026-09-20T09:00:00.000Z',
    endAt: '2026-09-20T10:00:00.000Z',
    travel: false,
    travelMinutes: 0,
    travelKm: 0,
    status: 'closed',
    needsReview: false,
    pendingReportRequest: false,
    createdAt: '2026-09-20T09:00:00.000Z',
    updatedAt: '2026-09-20T10:00:00.000Z',
};

const activities: AppActivity[] = [
    {
        ...base,
        id: 'activity-1',
        title: 'Correzione login',
        description: 'Intervento sul portale ACME',
        durationMinutes: 120,
        commessaBillable: true,
        ticketId: 'ticket-1',
        ticketCode: 'TKT-42',
        ticketTitle: 'Accesso al portale',
    },
    {
        ...base,
        id: 'activity-2',
        title: 'Formazione interna',
        description: null,
        durationMinutes: 30,
        commessaBillable: false,
        clientId: 'client-2',
        clientName: 'Digisolve',
        commessaId: 'commessa-2',
        commessaCode: 'COM-002',
        commessaName: 'Formazione',
    },
];

test('trova attività per titolo cliente commessa e ticket', () => {
    assert.deepEqual(filterActivities(activities, 'acme').map(item => item.id), ['activity-1']);
    assert.deepEqual(filterActivities(activities, 'tkt-42').map(item => item.id), ['activity-1']);
    assert.deepEqual(filterActivities(activities, 'assistenza').map(item => item.id), ['activity-1']);
});

test('calcola ore totali e fatturabili dalla commessa', () => {
    assert.deepEqual(getActivityTotals(activities), { totalHours: 2.5, billableHours: 2 });
});
