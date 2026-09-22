import assert from 'node:assert/strict';
import test from 'node:test';

import { validateCommessaInput } from '../src/lib/commesse/domain';

test('richiede un cliente anagrafico', () => {
    assert.throws(
        () => validateCommessaInput({
            clientId: '',
            name: 'Assistenza',
            allowsTravel: false,
            billable: true,
        }),
        /cliente è obbligatorio/i
    );
});

test('normalizza i flag della commessa', () => {
    assert.deepEqual(
        validateCommessaInput({
            clientId: ' client-1 ',
            name: ' Assistenza ',
            allowsTravel: true,
            billable: false,
        }),
        {
            clientId: 'client-1',
            name: 'Assistenza',
            allowsTravel: true,
            billable: false,
        }
    );
});
