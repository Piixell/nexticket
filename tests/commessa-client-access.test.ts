import assert from 'node:assert/strict';
import test from 'node:test';

import { clientCommessaWhere, presentCommessaToClient } from '../src/lib/commesse/client-view';
import { canManageCommessa, canManageTask } from '../src/lib/commesse/permissions';

test('il filtro cliente richiede un identificativo e nasconde le commesse in revisione', () => {
    assert.deepEqual(clientCommessaWhere('cliente-a'), {
        clientId: 'cliente-a', needsReview: false,
    });
    assert.throws(() => clientCommessaWhere(''), /cliente/i);
});

test('solo Nexvia modifica le Task e solo admin e manager modificano la commessa', () => {
    assert.equal(canManageCommessa('admin'), true);
    assert.equal(canManageCommessa('employee'), false);
    assert.equal(canManageCommessa('client_admin'), false);
    assert.equal(canManageTask('employee'), true);
    assert.equal(canManageTask('client'), false);
    assert.equal(canManageTask('client_admin'), false);
});

test('la vista cliente usa solo i campi pubblici', () => {
    const row = {
        id: 'commessa-a', code: 'COM-2026-001', name: 'Portale',
        publicDescription: 'Nuovo portale', startDate: new Date('2026-10-01T00:00:00Z'),
        endDate: new Date('2026-11-01T00:00:00Z'), status: 'active', progress: 25,
        assignments: [{ user: { firstName: 'Mario', lastName: 'Rossi' } }],
        hourlyRate: 90, marginExpected: 30, teamId: 'team-interno',
    };
    const output = presentCommessaToClient(row);
    assert.deepEqual(output, {
        id: 'commessa-a', code: 'COM-2026-001', name: 'Portale',
        description: 'Nuovo portale', startDate: '2026-10-01',
        endDate: '2026-11-01', status: 'active', progress: 25,
        referents: ['Mario Rossi'],
    });
    assert.equal(JSON.stringify(output).includes('hourlyRate'), false);
});
