import assert from 'node:assert/strict';
import test from 'node:test';

import { summarizeMigration } from '../scripts/migrate-activities';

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
