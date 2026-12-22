import assert from 'node:assert/strict';
import test from 'node:test';
import { isInternalActor, canManageWork, workOwnerScope, isOwnAccount, canReadClientAccount } from '../src/lib/access-policy';

test('employee scope cannot be widened by an operator filter', () => {
    const actor = { id: 'alice', role: 'employee' };
    assert.equal(workOwnerScope(actor), 'alice');
    assert.equal(workOwnerScope(actor, 'bob'), 'alice');
    assert.equal(canManageWork(actor), false);
});

test('managers and admins may select an operator or read all', () => {
    for (const role of ['manager', 'admin']) {
        const actor = { id: 'alice', role };
        assert.equal(workOwnerScope(actor), undefined);
        assert.equal(workOwnerScope(actor, 'bob'), 'bob');
        assert.equal(canManageWork(actor), true);
    }
});

test('clients, unknown roles and missing identities cannot obtain internal scope', () => {
    for (const actor of [
        { id: 'alice', role: 'client' },
        { id: 'alice', role: 'client_admin' },
        { id: 'alice', role: 'unknown' },
        { id: '', role: 'admin' },
        { role: 'employee' },
    ]) {
        assert.equal(isInternalActor(actor), false);
        assert.equal(canManageWork(actor), false);
        assert.throws(() => workOwnerScope(actor));
    }
});

test('notification ownership is personal regardless of role', () => {
    for (const role of ['employee', 'manager', 'admin', 'client', 'client_admin']) {
        const actor = { id: 'alice', role };
        assert.equal(isOwnAccount(actor), true);
        assert.equal(isOwnAccount(actor, 'alice'), true);
        assert.equal(isOwnAccount(actor, 'bob'), false);
        assert.equal(isOwnAccount(actor, ''), false);
    }
    assert.equal(isOwnAccount({ role: 'admin' }), false);
});

test('client catalog reads are scoped to the current customer', () => {
    for (const role of ['client', 'client_admin']) {
        const actor = { id: 'alice', role, clientId: 'company-a' };
        assert.equal(canReadClientAccount(actor, 'company-a'), true);
        assert.equal(canReadClientAccount(actor, 'company-b'), false);
    }
    assert.equal(canReadClientAccount({ id: 'alice', role: 'client' }, 'company-a'), false);
    assert.equal(canReadClientAccount({ id: 'alice', role: 'unknown', clientId: 'company-a' }, 'company-a'), false);
    assert.equal(canReadClientAccount({ id: 'alice', role: 'employee' }, 'company-a'), true);
});
