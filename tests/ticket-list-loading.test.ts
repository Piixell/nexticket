import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test, { type TestContext } from 'node:test';
import ts from 'typescript';
import * as api from '../src/lib/api';

// Esegue il vero callback della pagina senza richiedere un browser o simulare React.
const page = ts.createSourceFile('page.tsx', readFileSync('src/app/(app)/tickets/page.tsx', 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
let callback: ts.Expression | undefined;
function findLoader(node: ts.Node): void {
    if (ts.isVariableDeclaration(node) && node.name.getText(page) === 'loadData' && node.initializer && ts.isCallExpression(node.initializer)) {
        callback = node.initializer.arguments[0];
    }
    ts.forEachChild(node, findLoader);
}
findLoader(page);
assert.ok(callback, 'Il callback di caricamento deve essere presente');
const compiled = ts.transpileModule(`const loader = ${callback.getText(page)};`, { compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS } }).outputText;
const makeLoader = new Function('dependencies', `with (dependencies) { ${compiled}; return loader; }`);

const ownTicket: api.AppTicket = {
    id: 'ticket-1', code: 'TKT-001', title: 'Richiesta del cliente', description: null,
    status: 'open', priority: 'medium', estimatedHours: null, actualHours: 0,
    dueDate: null, tags: [], commessaId: null, assigneeId: null, creatorId: 'user-1',
    createdAt: '2026-10-09T08:00:00Z', updatedAt: '2026-10-09T08:00:00Z',
    clientId: 'client-1', productId: null, source: 'web', senderEmail: null, senderName: null,
    type: 'support', developmentCategoryId: null, productModuleId: null,
    commentCount: 0, attachmentCount: 0,
};

async function loadForRole(t: TestContext, role: string | null) {
    const requests: string[] = [];
    t.mock.method(globalThis, 'fetch', async (input: string) => {
        requests.push(input);
        if (role === 'client' && (input === '/api/profiles' || input === '/api/clients')) {
            return Response.json({ error: 'Non autorizzato' }, { status: 403 });
        }
        return Response.json(input.startsWith('/api/tickets') ? [ownTicket] : []);
    });
    t.mock.method(console, 'error', () => {});
    let tickets: api.AppTicket[] = [];
    const loader = makeLoader({
        ...api,
        currentUser: role ? { id: 'user-1', role, clientId: 'client-1' } : null,
        setLoading: () => {}, setTickets: (data: api.AppTicket[]) => { tickets = data; },
        setCommesse: () => {}, setAllUsers: () => {}, setClients: () => {},
    });
    await loader();
    return { tickets, requests };
}

test('il cliente normale vede il proprio ticket senza chiamare elenchi non autorizzati', async t => {
    const result = await loadForRole(t, 'client');
    assert.deepEqual(result.tickets, [ownTicket]);
    assert.ok(!result.requests.includes('/api/profiles'));
    assert.ok(!result.requests.includes('/api/clients'));
});

test('il cliente amministratore mantiene il caricamento dei dati consentiti', async t => {
    const result = await loadForRole(t, 'client_admin');
    assert.deepEqual(result.tickets, [ownTicket]);
    assert.ok(result.requests.includes('/api/profiles'));
    assert.ok(result.requests.includes('/api/clients'));
});

for (const role of ['admin', 'manager', 'employee']) {
    test(`il ruolo ${role} mantiene il caricamento interno`, async t => {
        const result = await loadForRole(t, role);
        assert.deepEqual(result.tickets, [ownTicket]);
        assert.ok(result.requests.includes('/api/tickets?type=support'));
        assert.ok(result.requests.includes('/api/profiles'));
        assert.ok(result.requests.includes('/api/clients'));
    });
}

test('la pagina attende la sessione prima di caricare i dati', async t => {
    const result = await loadForRole(t, null);
    assert.deepEqual(result.requests, []);
});
