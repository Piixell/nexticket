import assert from 'node:assert/strict';
import test from 'node:test';

import type { AppTicket } from '../src/lib/dal/tickets';
import { presentTicketToClient } from '../src/lib/tickets/client-access';

test('il cliente non riceve ore metriche tag e scadenza del ticket', () => {
    const ticket = {
        id: 'ticket-1',
        title: 'Richiesta',
        status: 'open',
        estimatedHours: 8,
        actualHours: 3,
        dueDate: '2026-10-01',
        tags: ['interno'],
    } as AppTicket;

    const result = presentTicketToClient(ticket);

    assert.equal(result.title, 'Richiesta');
    assert.equal(result.status, 'open');
    assert.equal(result.estimatedHours, null);
    assert.equal(result.actualHours, 0);
    assert.equal(result.dueDate, null);
    assert.deepEqual(result.tags, []);
    assert.equal(ticket.estimatedHours, 8);
});
