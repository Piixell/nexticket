import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const schema = readFileSync('prisma/schema.prisma', 'utf8');

test('lo schema contiene il piano condiviso e la proiezione pubblica', () => {
    assert.match(schema, /model CommessaTask \{/);
    assert.match(schema, /model CommessaTaskDependency \{/);
    assert.match(schema, /model CommessaTaskComment \{/);
    assert.match(schema, /publicDescription\s+String\?/);
    assert.match(schema, /isPublicContact\s+Boolean/);
    assert.match(schema, /@@id\(\[predecessorId, successorId\]\)/);
});
