import assert from 'node:assert/strict';
import test from 'node:test';
import * as policy from '../src/lib/access-policy';
import { loadServerModule } from './helpers/server-module';

type Handler = (request: Request, context?: { params: Promise<{ id: string }> }) => Promise<Response>;
type Route = Record<string, Handler>;
const alice = { id: 'alice', role: 'employee' };
const request = (path: string, method = 'GET', body?: unknown) =>
    new Request('https://example.test/api/' + path, { method, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
const context = { params: Promise.resolve({ id: 'record-1' }) };

function route(path: string, actor: policy.PolicyActor | null, dependencies: Record<string, unknown> = {}) {
    return loadServerModule<Route>('src/app/api/' + path + '/route.ts', {
        'next/server': { NextResponse: Response },
        '@/lib/auth': { auth: async () => actor ? { user: actor } : null },
        '@/lib/access-policy': policy,
        ...dependencies,
    });
}

test('notification list denies unauthenticated and foreign account requests', async () => {
    const calls: string[] = [];
    const deps = { '@/lib/dal/notifications': {
        getNotifications: async (id: string) => { calls.push(id); return []; },
        getUnreadCount: async (id: string) => { calls.push(id); return 0; },
    } };
    assert.equal((await route('notifications', null, deps).GET(request('notifications'))).status, 401);
    const handler = route('notifications', alice, deps);
    assert.equal((await handler.GET(request('notifications?userId=bob'))).status, 403);
    assert.deepEqual(calls, []);
    assert.equal((await handler.GET(request('notifications'))).status, 200);
    assert.deepEqual(calls, ['alice', 'alice']);
});

test('notification read and delete constrain the mutation to the session identity', async () => {
    const calls: string[][] = [];
    const deps = { '@/lib/dal/notifications': {
        markNotificationAsRead: async (...args: string[]) => { calls.push(args); return false; },
        deleteNotification: async (...args: string[]) => { calls.push(args); return false; },
    } };
    assert.equal((await route('notifications/[id]/read', alice, deps).PATCH(request('notifications/record-1/read', 'PATCH'), context)).status, 404);
    assert.equal((await route('notifications/[id]', alice, deps).DELETE(request('notifications/record-1', 'DELETE'), context)).status, 404);
    assert.deepEqual(calls, [['record-1', 'alice'], ['record-1', 'alice']]);
});

test('external clients cannot list or create internal activities', async () => {
    const reject = async () => { throw new Error('DAL must not be called'); };
    const handler = route('activities', { id: 'alice', role: 'client_admin' }, {
        '@/lib/dal/activities': { listActivities: reject, createActivity: reject },
    });
    assert.equal((await handler.GET(request('activities'))).status, 403);
    assert.equal((await handler.POST(request('activities', 'POST', {}))).status, 403);
});

test('timesheet list and creation derive user identity from session', async () => {
    const calls: unknown[] = [];
    const handler = route('timesheet', alice, {
        '@/lib/dal/timesheet': {
            getTimesheetEntries: async (filters: { userId: string }) => { calls.push(filters.userId); return []; },
            createTimesheetEntry: async (entry: { userId: string }) => { calls.push(entry.userId); },
        },
    });
    assert.equal((await handler.GET(request('timesheet?userId=bob'))).status, 200);
    assert.equal((await handler.POST(request('timesheet', 'POST', { userId: 'bob' }))).status, 403);
    assert.equal((await handler.POST(request('timesheet', 'POST', { hours: 2 }))).status, 201);
    assert.deepEqual(calls, ['alice', 'alice']);
});

test('employee cannot read or change a timesheet belonging to another operator', async () => {
    const calls: unknown[] = [];
    const reject = async () => { throw new Error('mutation must not be called'); };
    const handler = route('timesheet/[id]', alice, {
        '@/lib/dal/timesheet': {
            getTimesheetEntryById: async (id: string, owner: string) => { calls.push([id, owner]); return null; },
            updateTimesheetEntry: reject, approveTimesheetEntry: reject, deleteTimesheetEntry: reject,
        },
    });
    assert.equal((await handler.GET(request('timesheet/record-1'), context)).status, 404);
    assert.equal((await handler.PATCH(request('timesheet/record-1', 'PATCH', { hours: 3 }), context)).status, 404);
    assert.equal((await handler.DELETE(request('timesheet/record-1', 'DELETE'), context)).status, 404);
    assert.deepEqual(calls, Array(3).fill(['record-1', 'alice']));
});
