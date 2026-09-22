import assert from 'node:assert/strict';
import test from 'node:test';

import { buildCalendarEvents } from '../src/lib/calendar-events';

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
