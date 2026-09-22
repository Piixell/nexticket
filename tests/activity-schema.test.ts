import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

test('la migration impedisce due richieste rapportino pendenti equivalenti', () => {
    const sql = readFileSync(
        'prisma/migrations/20260922113000_activity_restructure/migration.sql',
        'utf8'
    );

    assert.match(sql, /activity_report_requests_pending_recipient_key/);
    assert.match(sql, /WHERE "status" = 'to_prepare'/);
});
