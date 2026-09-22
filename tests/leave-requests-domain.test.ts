import assert from 'node:assert/strict';
import test from 'node:test';

import {
    canManageLeaveRequests,
    normalizeLeaveRequestInput,
    normalizeLeaveStatusUpdate,
} from '../src/lib/leave-requests/domain';

test('un dipendente può richiedere un’assenza soltanto per se stesso', () => {
    assert.deepEqual(
        normalizeLeaveRequestInput(
            { id: 'employee-1', role: 'employee' },
            {
                requestorId: 'employee-1',
                type: 'ferie',
                startDate: '2026-09-22',
                endDate: '2026-09-24',
                notes: '  Viaggio di famiglia  ',
            }
        ),
        {
            requestorId: 'employee-1',
            type: 'ferie',
            startDate: '2026-09-22',
            endDate: '2026-09-24',
            notes: 'Viaggio di famiglia',
        }
    );

    assert.throws(
        () => normalizeLeaveRequestInput(
            { id: 'employee-1', role: 'employee' },
            {
                requestorId: 'employee-2',
                type: 'ferie',
                startDate: '2026-09-22',
                endDate: '2026-09-22',
            }
        ),
        /Puoi inserire assenze soltanto per te stesso/
    );
});

test('manager e amministratori possono inserire una richiesta per un altro utente', () => {
    for (const role of ['manager', 'admin'] as const) {
        assert.equal(
            normalizeLeaveRequestInput(
                { id: `${role}-1`, role },
                {
                    requestorId: 'employee-2',
                    type: 'permesso',
                    startDate: '2026-09-22',
                    endDate: '2026-09-22',
                    notes: '   ',
                }
            ).requestorId,
            'employee-2'
        );
    }
});

test('rifiuta tipi, date e intervalli di assenza non validi', () => {
    const actor = { id: 'employee-1', role: 'employee' };
    const valid = {
        requestorId: 'employee-1',
        type: 'ferie',
        startDate: '2026-09-22',
        endDate: '2026-09-22',
    };

    assert.throws(
        () => normalizeLeaveRequestInput(actor, { ...valid, type: 'altro' }),
        /Tipo di assenza non valido/
    );
    assert.throws(
        () => normalizeLeaveRequestInput(actor, { ...valid, startDate: '2026-02-30' }),
        /Data inizio non valida/
    );
    assert.throws(
        () => normalizeLeaveRequestInput(actor, { ...valid, startDate: '2026-09-24', endDate: '2026-09-22' }),
        /La data fine non può precedere la data inizio/
    );
});

test('impedisce ai profili cliente di creare richieste di assenza', () => {
    assert.throws(
        () => normalizeLeaveRequestInput(
            { id: 'client-1', role: 'client' },
            {
                requestorId: 'client-1',
                type: 'ferie',
                startDate: '2026-09-22',
                endDate: '2026-09-22',
            }
        ),
        /Non puoi inserire richieste di assenza/
    );
});

test('solo manager e amministratori possono approvare o rifiutare richieste', () => {
    assert.equal(canManageLeaveRequests('admin'), true);
    assert.equal(canManageLeaveRequests('manager'), true);
    assert.equal(canManageLeaveRequests('employee'), false);

    assert.deepEqual(
        normalizeLeaveStatusUpdate('manager', { status: 'approved' }),
        { status: 'approved', rejectionReason: null }
    );
    assert.deepEqual(
        normalizeLeaveStatusUpdate('admin', { status: 'rejected', rejectionReason: '  Turno scoperto  ' }),
        { status: 'rejected', rejectionReason: 'Turno scoperto' }
    );
    assert.throws(
        () => normalizeLeaveStatusUpdate('employee', { status: 'approved' }),
        /Non puoi gestire le richieste di assenza/
    );
    assert.throws(
        () => normalizeLeaveStatusUpdate('manager', { status: 'pending' }),
        /Stato della richiesta non valido/
    );
});
