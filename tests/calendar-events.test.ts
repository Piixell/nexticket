import assert from 'node:assert/strict';
import test from 'node:test';

import { activityOccursOnCalendarDay, buildCalendarEvents } from '../src/lib/calendar-events';

test('mantiene insieme attività e assenze con tipi distinti', () => {
    const events = buildCalendarEvents(
        [{
            id: 'activity-1',
            title: 'Intervento',
            startAt: '2026-09-22T07:00:00.000Z',
            endAt: '2026-09-22T08:00:00.000Z',
            status: 'planned',
            clientName: 'ACME',
            commessaName: 'Assistenza',
        }],
        [{
            id: 'leave-1',
            type: 'ferie',
            status: 'approved',
            startDate: '2026-09-22',
            endDate: '2026-09-22',
            requestorFirstName: 'Mario',
            requestorLastName: 'Rossi',
        }]
    );
    assert.deepEqual(events.map(event => event.kind), ['activity', 'leave']);
});

test('assegna le attività al giorno nel fuso Europe/Rome', () => {
    const event = buildCalendarEvents([{
        id: 'activity-midnight',
        title: 'Intervento serale',
        startAt: '2026-09-21T22:15:00.000Z',
        endAt: '2026-09-21T23:00:00.000Z',
        status: 'planned',
        clientName: 'ACME',
        commessaName: 'Assistenza',
    }], [])[0];

    assert.equal(event.kind, 'activity');
    if (event.kind === 'activity') {
        assert.equal(activityOccursOnCalendarDay(event, new Date('2026-09-22T12:00:00.000+02:00')), true);
        assert.equal(activityOccursOnCalendarDay(event, new Date('2026-09-21T12:00:00.000+02:00')), false);
    }
});
