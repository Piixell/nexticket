import assert from 'node:assert/strict';
import test from 'node:test';

import {
    buildTimesheetEntryPayload,
    groupTimesheetEntriesByCommessa,
} from '../src/components/timesheet/timesheet-form-model';

test('crea una registrazione giornaliera senza commessa e descrizione', () => {
    assert.deepEqual(buildTimesheetEntryPayload({
        userId: 'user-1',
        commessaId: '',
        ticketId: 'ticket-1',
        date: '2026-09-22',
        hours: 8,
        description: '',
        billable: true,
    }), {
        userId: 'user-1',
        commessaId: null,
        ticketId: null,
        date: '2026-09-22',
        hours: 8,
        description: null,
        billable: false,
    });
});

test('raggruppa le registrazioni non collegate nella riga senza commessa', () => {
    const groups = groupTimesheetEntriesByCommessa([
        {
            id: 'entry-1',
            commessaId: null,
            commessaName: undefined,
            date: '2026-09-22',
            hours: 8,
            approved: false,
        },
    ], []);

    assert.equal(groups.length, 1);
    assert.equal(groups[0].commessaId, null);
    assert.equal(groups[0].name, 'Senza commessa');
    assert.equal(groups[0].total, 8);
    assert.deepEqual(groups[0].days['2026-09-22'].map(entry => entry.id), ['entry-1']);
});
