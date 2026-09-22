import assert from 'node:assert/strict';
import test from 'node:test';

import { buildActivityWhere, creatorIdForMutation } from '../src/lib/activities/query';

test('un dipendente forza sempre il filtro sul proprio id', () => {
    assert.deepEqual(
        buildActivityWhere(
            { id: 'employee-1', role: 'employee' },
            { operatorId: 'employee-2', commessaId: 'commessa-1' }
        ),
        { creatorId: 'employee-1', commessaId: 'commessa-1' }
    );
});

test('un manager può filtrare un operatore specifico', () => {
    assert.deepEqual(
        buildActivityWhere(
            { id: 'manager-1', role: 'manager' },
            { operatorId: 'employee-2' }
        ),
        { creatorId: 'employee-2' }
    );
});

test('un manager senza filtro vede tutte le attività', () => {
    assert.deepEqual(buildActivityWhere({ id: 'manager-1', role: 'manager' }, {}), {});
});

test('la creazione ignora il proprietario inviato dal browser', () => {
    assert.equal(
        creatorIdForMutation({ id: 'employee-1' }, { userId: 'employee-2' }),
        'employee-1'
    );
});

test('compone intervallo, cliente, ticket e stato senza perdere la visibilità', () => {
    assert.deepEqual(
        buildActivityWhere(
            { id: 'employee-1', role: 'employee' },
            {
                startDate: '2026-09-01',
                endDate: '2026-09-30',
                clientId: 'client-1',
                ticketId: 'ticket-1',
                status: 'closed',
            }
        ),
        {
            creatorId: 'employee-1',
            startAt: {
                gte: new Date('2026-08-31T22:00:00.000Z'),
                lt: new Date('2026-09-30T22:00:00.000Z'),
            },
            commessa: { clientId: 'client-1' },
            ticketId: 'ticket-1',
            status: 'closed',
        }
    );
});
