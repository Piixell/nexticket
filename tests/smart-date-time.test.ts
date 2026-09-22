import assert from 'node:assert/strict';
import test from 'node:test';
import {
    assertSmartFieldsValid,
    commitSmartInput,
    dateFromSmartValue,
    smartValueFromDate,
    parseSmartDate,
    parseSmartQuarterTime,
} from '../src/lib/forms/smart-date-time';

const referenceDate = new Date('2026-09-22T10:00:00.000Z');

test('completa giorno mese e anno nei formati data approvati', () => {
    const cases = [
        ['2', '2026-09-02', '02/09/2026'],
        ['22', '2026-09-22', '22/09/2026'],
        ['2209', '2026-09-22', '22/09/2026'],
        ['22092026', '2026-09-22', '22/09/2026'],
        ['2/9', '2026-09-02', '02/09/2026'],
        ['21/09', '2026-09-21', '21/09/2026'],
        ['2/9/2026', '2026-09-02', '02/09/2026'],
    ] as const;

    for (const [text, value, displayValue] of cases) {
        assert.deepEqual(parseSmartDate(text, referenceDate), {
            ok: true,
            value,
            displayValue,
        });
    }
});

test('rifiuta forme compatte ambigue e date impossibili', () => {
    for (const value of ['209', '22092', '220926', '2209202', '31/02/2026']) {
        assert.equal(parseSmartDate(value, referenceDate).ok, false);
    }
});

test('normalizza gli orari abbreviati approvati', () => {
    for (const [text, value] of [['8', '08:00'], ['08', '08:00'], ['815', '08:15'], ['0815', '08:15'], ['8:15', '08:15']]) {
        assert.deepEqual(parseSmartQuarterTime(text), { ok: true, value, displayValue: value });
    }
});

test('rifiuta orari fuori intervallo o fuori dai quarti', () => {
    for (const value of ['0812', '24', '-1', '8:', '1260']) {
        assert.equal(parseSmartQuarterTime(value).ok, false);
    }
});

test('usa il fuso Europe/Rome per mese e anno omessi', () => {
    const nearMidnight = new Date('2026-09-30T22:30:00.000Z');
    assert.deepEqual(parseSmartDate('1', nearMidnight), {
        ok: true,
        value: '2026-10-01',
        displayValue: '01/10/2026',
    });
});

test('valida il 29 febbraio rispetto all’anno di riferimento', () => {
    assert.equal(parseSmartDate('29/02', new Date('2024-01-10T12:00:00Z')).ok, true);
    assert.equal(parseSmartDate('29/02', new Date('2025-01-10T12:00:00Z')).ok, false);
});

test('non riutilizza il vecchio valore canonico dopo testo non valido', () => {
    assert.deepEqual(commitSmartInput('31/02/2026', 'date', referenceDate), {
        valid: false,
        value: null,
        text: '31/02/2026',
        error: 'La data inserita non esiste',
    });
});

test('blocca il salvataggio quando un campo smart non è valido', () => {
    assert.throws(
        () => assertSmartFieldsValid({ 'Data inizio': true, 'Data fine': false }),
        /Controlla il campo Data fine/
    );
});

test('converte la data scelta dal calendario senza slittamenti di fuso orario', () => {
    const selected = new Date(2026, 8, 22, 12, 0, 0);
    assert.equal(smartValueFromDate(selected), '2026-09-22');

    const restored = dateFromSmartValue('2026-09-22');
    assert.ok(restored);
    assert.equal(restored.getFullYear(), 2026);
    assert.equal(restored.getMonth(), 8);
    assert.equal(restored.getDate(), 22);
});

test('non apre il calendario su un valore data non canonico', () => {
    assert.equal(dateFromSmartValue('22/09/2026'), undefined);
    assert.equal(dateFromSmartValue('2026-02-30'), undefined);
});
