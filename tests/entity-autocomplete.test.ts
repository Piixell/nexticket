import assert from 'node:assert/strict';
import test from 'node:test';
import {
    filterEntityOptions,
    resolveEntityOption,
    updateEntityAutocompleteText,
} from '../src/lib/forms/entity-autocomplete';

const options = [
    { id: '1', label: 'Gamma Trasporti SRL' },
    { id: '2', label: '2026-004 · Assistenza', searchText: 'AG TechS srl' },
    { id: '3', label: '2026-006 · Ràpporti', searchText: 'Gamma Trasporti' },
];

test('filtra per sottostringa ignorando maiuscole e accenti', () => {
    assert.deepEqual(filterEntityOptions('srl', options).map(item => item.id), ['1', '2']);
    assert.deepEqual(filterEntityOptions('RAPPORTI', options).map(item => item.id), ['3']);
});

test('risolve soltanto una etichetta esatta e non ambigua', () => {
    assert.equal(resolveEntityOption(' gamma trasporti srl ', options)?.id, '1');
    assert.equal(resolveEntityOption('Gamma', options), null);
    assert.equal(resolveEntityOption('Duplicato', [
        { id: 'a', label: 'Duplicato' },
        { id: 'b', label: 'Duplicato' },
    ]), null);
});

test('digitare testo parziale invalida l’identificativo selezionato', () => {
    assert.deepEqual(updateEntityAutocompleteText(
        { text: 'Gamma Trasporti SRL', selectedId: '1' },
        'Gamma Trasp'
    ), { text: 'Gamma Trasp', selectedId: null });
});
