import assert from 'node:assert/strict';
import test from 'node:test';

import { matchesLegacyTimesheet, summarizeMigration } from '../scripts/migrate-activities';

test('separa migrate saltate e da completare', () => {
    assert.deepEqual(
        summarizeMigration([
            { outcome: 'created', needsReview: false },
            { outcome: 'created', needsReview: true },
            { outcome: 'skipped', needsReview: false },
        ]),
        { created: 2, skipped: 1, needsReview: 1, failed: 0, errors: [] }
    );
});

test('una voce timesheet autonoma corrisponde anche per durata', () => {
    const legacy = {
        ticketId: null,
        userId: 'user-1',
        startTime: new Date('2026-09-22T07:00:00.000Z'),
        hours: 1.5,
    };
    assert.equal(matchesLegacyTimesheet(legacy, {
        ticketId: null,
        userId: 'user-1',
        date: new Date('2026-09-22T00:00:00.000Z'),
        hours: 1.5,
    }), true);
    assert.equal(matchesLegacyTimesheet(legacy, {
        ticketId: null,
        userId: 'user-1',
        date: new Date('2026-09-22T00:00:00.000Z'),
        hours: 2,
    }), false);
});
