# Smart Form Inputs Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Introdurre componenti condivisi per date, orari a quarti d'ora e selezioni anagrafiche ricercabili, quindi applicarli a tutti i form NexTicket approvati.

**Architecture:** Parser puri in `src/lib/forms/` trasformano testo abbreviato in valori canonici senza dipendere da React. Tre componenti UI condivisi gestiscono testo, errori e accessibilità; i form conservano i contratti API esistenti (`YYYY-MM-DD`, `HH:mm`, identificativi). La migrazione procede prima sul form attività e poi sui form restanti, senza modifiche Prisma o API.

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript 5, Tailwind CSS 4, shadcn/ui new-york, Node test runner tramite `tsx`.

**Spec:** `docs/superpowers/specs/2026-09-22-smart-form-inputs-design.md`

## Global Constraints

- Testi UI, errori e commenti devono essere in italiano.
- Le date persistite e inviate alle API restano nel formato `YYYY-MM-DD`.
- Gli orari persistiti restano nel formato `HH:mm` e accettano soltanto minuti `00`, `15`, `30`, `45`.
- La normalizzazione avviene soltanto su Tab, Invio o perdita del focus; durante la digitazione il testo resta invariato.
- Mese e anno omessi si ricavano dalla data corrente nel fuso `Europe/Rome`.
- Nessuna modifica allo schema Prisma o alle API.
- I filtri testuali delle tabelle e i menu con valori chiusi non vengono migrati.
- Prima di usare `SmartDateInput` o `SmartQuarterTimeInput` in futuri campi, chiedere conferma all'utente.
- Il working tree contiene modifiche preesistenti: non scartarle e non includere nei commit hunk estranei al task.

## Review Focus

- Un campo con un vecchio valore canonico, poi modificato con testo non valido, deve bloccare il salvataggio invece di riutilizzare il vecchio valore.
- `29/02` deve essere valido o non valido in base all'anno corrente usato come riferimento.
- Il completamento di mese/anno deve usare `Europe/Rome` anche vicino alla mezzanotte UTC.
- Digitare testo parziale in un autocomplete deve invalidare subito l'identificativo precedentemente selezionato.
- Due opzioni con la stessa etichetta non devono produrre una selezione implicita ambigua.

---

## File Structure

**Nuovi file**

- `src/lib/forms/smart-date-time.ts` — parser e formattatori puri per date e orari.
- `src/lib/forms/entity-autocomplete.ts` — tipo opzione, normalizzazione e filtro condiviso delle entità.
- `src/components/ui/smart-date-input.tsx` — input data con normalizzazione differita ed errore inline.
- `src/components/ui/smart-quarter-time-input.tsx` — input orario con normalizzazione differita ed errore inline.
- `src/components/ui/entity-autocomplete.tsx` — autocomplete controllato e accessibile per tutte le anagrafiche.
- `tests/smart-date-time.test.ts` — casi validi, ambigui e impossibili dei parser.
- `tests/entity-autocomplete.test.ts` — ricerca parziale, accenti e ambiguità.

**File modificati**

- `src/components/activities/activity-form-dialog.tsx` — adozione dei tre componenti condivisi.
- `src/components/activities/activity-form-model.ts` — rimozione delle responsabilità spostate nei moduli condivisi.
- `src/components/activities/activity-autocomplete.tsx` — eliminazione dopo la sostituzione.
- `tests/activity-form-model.test.ts` — mantiene soltanto regole specifiche dell'attività.
- `src/app/(app)/commesse/page.tsx` — date, cliente e team nel form nuova commessa.
- `src/app/(app)/commesse/[id]/page.tsx` — date, cliente, team e assegnatario.
- `src/app/(app)/timesheet/page.tsx` — data e commessa.
- `src/app/(app)/tickets/page.tsx` — scadenza, cliente, prodotto, commessa e assegnatario.
- `src/app/(app)/tickets/[id]/page.tsx` — scadenza, prodotto, categoria, modulo, assegnatario e commessa.
- `src/app/(app)/sviluppo/page.tsx` — scadenza, prodotto, categoria, modulo, assegnatario, cliente e commessa.
- `src/app/(app)/utenti/page.tsx` — azienda, team e manager nei form utente.
- `src/app/(app)/clienti/[id]/page.tsx` — aggiunta prodotto e modulo.
- `AGENTS.md` — convenzione di conferma per futuri campi data/orario.
- `graphify-out/*` — aggiornamento del grafo a implementazione conclusa.

### Task 1: Parser condivisi per date e orari

**Files:**
- Create: `src/lib/forms/smart-date-time.ts`
- Create: `tests/smart-date-time.test.ts`

**Interfaces:**
- Consumes: `formatInTimeZone` da `date-fns-tz`; fuso fisso `Europe/Rome`.
- Produces: `parseSmartDate(text: string, referenceDate?: Date): SmartInputResult`, `parseSmartQuarterTime(text: string): SmartInputResult`, `formatSmartDateValue(value: string): string`.

- [ ] **Step 1: Scrivere i test fallenti per le date abbreviate**

```ts
import assert from 'node:assert/strict';
import test from 'node:test';
import { parseSmartDate } from '../src/lib/forms/smart-date-time';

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
```

- [ ] **Step 2: Eseguire i test e verificare il RED**

Run: `& '.\node_modules\.bin\tsx.cmd' --test 'tests/smart-date-time.test.ts'`

Expected: FAIL perché `src/lib/forms/smart-date-time.ts` non esiste.

- [ ] **Step 3: Implementare il parser data minimo**

```ts
import { formatInTimeZone } from 'date-fns-tz';

const TIME_ZONE = 'Europe/Rome';

export type SmartInputResult =
    | { ok: true; value: string; displayValue: string }
    | { ok: false; error: string };

export function parseSmartDate(text: string, referenceDate = new Date()): SmartInputResult {
    const input = text.trim();
    const currentMonth = formatInTimeZone(referenceDate, TIME_ZONE, 'MM');
    const currentYear = formatInTimeZone(referenceDate, TIME_ZONE, 'yyyy');
    let dayText: string;
    let monthText: string;
    let yearText: string;

    if (/^\d+$/.test(input)) {
        if (input.length <= 2) [dayText, monthText, yearText] = [input, currentMonth, currentYear];
        else if (input.length === 4) [dayText, monthText, yearText] = [input.slice(0, 2), input.slice(2), currentYear];
        else if (input.length === 8) [dayText, monthText, yearText] = [input.slice(0, 2), input.slice(2, 4), input.slice(4)];
        else return { ok: false, error: 'La data abbreviata è ambigua' };
    } else {
        const parts = input.split('/');
        if (parts.length === 2) [dayText, monthText, yearText] = [parts[0], parts[1], currentYear];
        else if (parts.length === 3) [dayText, monthText, yearText] = parts;
        else return { ok: false, error: 'Usa il formato GG/MM/AAAA' };
        if (!/^\d{1,2}$/.test(dayText) || !/^\d{1,2}$/.test(monthText) || !/^\d{4}$/.test(yearText)) {
            return { ok: false, error: 'Usa il formato GG/MM/AAAA' };
        }
    }

    const day = Number(dayText);
    const month = Number(monthText);
    const year = Number(yearText);
    const candidate = new Date(Date.UTC(year, month - 1, day));
    if (candidate.getUTCFullYear() !== year || candidate.getUTCMonth() !== month - 1 || candidate.getUTCDate() !== day) {
        return { ok: false, error: 'La data inserita non esiste' };
    }

    const dd = String(day).padStart(2, '0');
    const mm = String(month).padStart(2, '0');
    return { ok: true, value: `${yearText}-${mm}-${dd}`, displayValue: `${dd}/${mm}/${yearText}` };
}

export function formatSmartDateValue(value: string): string {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    return match ? `${match[3]}/${match[2]}/${match[1]}` : value;
}
```

- [ ] **Step 4: Aggiungere i test fallenti per orari e casi di revisione**

```ts
import { parseSmartQuarterTime } from '../src/lib/forms/smart-date-time';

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
```

- [ ] **Step 5: Implementare il parser orario e portare tutti i test in GREEN**

```ts
export function parseSmartQuarterTime(text: string): SmartInputResult {
    const input = text.trim();
    let hourText: string;
    let minuteText: string;

    if (/^\d{1,2}$/.test(input)) [hourText, minuteText] = [input, '00'];
    else if (/^\d{3}$/.test(input)) [hourText, minuteText] = [input.slice(0, 1), input.slice(1)];
    else if (/^\d{4}$/.test(input)) [hourText, minuteText] = [input.slice(0, 2), input.slice(2)];
    else {
        const match = /^(\d{1,2}):(\d{2})$/.exec(input);
        if (!match) return { ok: false, error: 'Usa il formato HH:mm' };
        [, hourText, minuteText] = match;
    }

    const hour = Number(hourText);
    const minute = Number(minuteText);
    if (hour < 0 || hour > 23 || ![0, 15, 30, 45].includes(minute)) {
        return { ok: false, error: 'L’orario deve usare quarti d’ora: 00, 15, 30 o 45' };
    }
    const value = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
    return { ok: true, value, displayValue: value };
}
```

Run: `& '.\node_modules\.bin\tsx.cmd' --test 'tests/smart-date-time.test.ts'`

Expected: PASS per tutti i casi.

- [ ] **Step 6: Commit del parser**

```powershell
git add -- 'src/lib/forms/smart-date-time.ts' 'tests/smart-date-time.test.ts'
git commit -m "feat: add smart date and time parsers"
```

### Task 2: Modello e componente EntityAutocomplete condiviso

**Files:**
- Create: `src/lib/forms/entity-autocomplete.ts`
- Create: `src/components/ui/entity-autocomplete.tsx`
- Create: `tests/entity-autocomplete.test.ts`
- Delete after migration: `src/components/activities/activity-autocomplete.tsx`

**Interfaces:**
- Consumes: nessuna API; riceve opzioni già autorizzate e filtrate dal chiamante.
- Produces: `EntityAutocompleteOption`, `EntityAutocompleteValue`, `filterEntityOptions(query, options)`, `resolveEntityOption(text, options)`, `updateEntityAutocompleteText(value, text)`, `EntityAutocomplete`.

- [ ] **Step 1: Scrivere i test fallenti per filtro e risoluzione**

```ts
import assert from 'node:assert/strict';
import test from 'node:test';
import { filterEntityOptions, resolveEntityOption } from '../src/lib/forms/entity-autocomplete';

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
```

- [ ] **Step 2: Eseguire il RED**

Run: `& '.\node_modules\.bin\tsx.cmd' --test 'tests/entity-autocomplete.test.ts'`

Expected: FAIL perché il modulo condiviso non esiste.

- [ ] **Step 3: Implementare il modello condiviso**

```ts
export type EntityAutocompleteOption = {
    id: string;
    label: string;
    title?: string;
    description?: string;
    searchText?: string;
};

export type EntityAutocompleteValue = {
    text: string;
    selectedId: string | null;
};

const normalize = (value: string) => value.normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLocaleLowerCase('it-IT')
    .trim();

export function filterEntityOptions<T extends EntityAutocompleteOption>(query: string, options: T[]): T[] {
    const needle = normalize(query);
    if (!needle) return options;
    return options.filter(option => normalize([
        option.label,
        option.title,
        option.description,
        option.searchText,
    ].filter(Boolean).join(' ')).includes(needle));
}

export function resolveEntityOption<T extends EntityAutocompleteOption>(text: string, options: T[]): T | null {
    const matches = options.filter(option => normalize(option.label) === normalize(text));
    return matches.length === 1 ? matches[0] : null;
}

export function updateEntityAutocompleteText(
    _value: EntityAutocompleteValue,
    text: string
): EntityAutocompleteValue {
    return { text, selectedId: null };
}
```

- [ ] **Step 4: Implementare il componente controllato**

Il componente usa un contratto esplicito per impedire che un testo parziale conservi un vecchio ID:

```ts
type EntityAutocompleteProps = {
    id: string;
    value: EntityAutocompleteValue;
    options: EntityAutocompleteOption[];
    placeholder: string;
    disabled?: boolean;
    emptyMessage?: string;
    onChange: (value: EntityAutocompleteValue) => void;
};
```

In `onChange` dell'input chiamare `updateEntityAutocompleteText(value, event.target.value)`. Al clic o Invio su un'opzione emettere `{ text: option.label, selectedId: option.id }`. Riutilizzare markup, tastiera e attributi ARIA dell'attuale `ActivityAutocomplete`, sostituendo il filtro specifico con `filterEntityOptions`.

- [ ] **Step 5: Verificare modello, tipi e lint**

Run: `& '.\node_modules\.bin\tsx.cmd' --test 'tests/entity-autocomplete.test.ts'`

Expected: PASS.

Run: `& '.\node_modules\.bin\tsc.cmd' --noEmit`

Expected: exit code 0.

Run: `& '.\node_modules\.bin\eslint.cmd' 'src/components/ui/entity-autocomplete.tsx' 'src/lib/forms/entity-autocomplete.ts'`

Expected: exit code 0.

- [ ] **Step 6: Commit del componente condiviso**

```powershell
git add -- 'src/lib/forms/entity-autocomplete.ts' 'src/components/ui/entity-autocomplete.tsx' 'tests/entity-autocomplete.test.ts'
git commit -m "feat: add shared entity autocomplete"
```

### Task 3: SmartDateInput e SmartQuarterTimeInput

**Files:**
- Create: `src/components/ui/smart-date-input.tsx`
- Create: `src/components/ui/smart-quarter-time-input.tsx`
- Modify: `tests/smart-date-time.test.ts`

**Interfaces:**
- Consumes: parser e formattatore del Task 1.
- Produces: componenti con `value`, `onValueChange`, `onValidityChange`, `required` e proprietà standard di `Input`.

- [ ] **Step 1: Aggiungere il test fallente per lo stato di commit**

Estrarre nel modulo puro una funzione usata dai componenti:

```ts
import { commitSmartInput } from '../src/lib/forms/smart-date-time';

test('non riutilizza il vecchio valore canonico dopo testo non valido', () => {
    assert.deepEqual(commitSmartInput('31/02/2026', 'date', referenceDate), {
        valid: false,
        value: null,
        text: '31/02/2026',
        error: 'La data inserita non esiste',
    });
});
```

- [ ] **Step 2: Verificare il RED e implementare `commitSmartInput`**

Run: `& '.\node_modules\.bin\tsx.cmd' --test 'tests/smart-date-time.test.ts'`

Expected: FAIL perché `commitSmartInput` non è esportata.

```ts
export function commitSmartInput(
    text: string,
    kind: 'date' | 'quarter-time',
    referenceDate = new Date()
) {
    const result = kind === 'date'
        ? parseSmartDate(text, referenceDate)
        : parseSmartQuarterTime(text);
    return result.ok
        ? { valid: true as const, value: result.value, text: result.displayValue, error: null }
        : { valid: false as const, value: null, text, error: result.error };
}
```

- [ ] **Step 3: Implementare `SmartDateInput`**

```ts
type SmartDateInputProps = Omit<React.ComponentProps<typeof Input>, 'type' | 'value' | 'onChange' | 'onBlur' | 'onKeyDown'> & {
    value: string;
    onValueChange: (value: string) => void;
    onValidityChange: (valid: boolean) => void;
    referenceDate?: Date;
};
```

Il componente mantiene `text` ed `error` locali. `onChange` aggiorna solo `text` e chiama `onValidityChange(false)` quando il testo non vuoto differisce dal valore formattato; per un campo opzionale vuoto emette `onValueChange('')` e validità `true`. La funzione `commit()` usa `commitSmartInput`, aggiorna testo/errore, emette il valore canonico soltanto se valido e chiama `onValidityChange(result.valid)`. Collegare `commit()` a blur, Tab e Invio; su Invio chiamare `preventDefault()`.

Renderizzare l'errore con:

```tsx
<Input aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined} />
{error && <p id={`${id}-error`} className="text-xs text-destructive">{error}</p>}
```

- [ ] **Step 4: Implementare `SmartQuarterTimeInput` con lo stesso contratto**

Usare `commitSmartInput(text, 'quarter-time')`, `inputMode="numeric"`, `maxLength={5}` e placeholder predefinito `HH:mm`. Il comportamento di blur, Tab, Invio ed errore deve essere identico al componente data.

- [ ] **Step 5: Verificare componenti**

Run: `& '.\node_modules\.bin\tsx.cmd' --test 'tests/smart-date-time.test.ts'`

Expected: PASS.

Run: `& '.\node_modules\.bin\tsc.cmd' --noEmit`

Expected: exit code 0.

Run: `& '.\node_modules\.bin\eslint.cmd' 'src/components/ui/smart-date-input.tsx' 'src/components/ui/smart-quarter-time-input.tsx'`

Expected: exit code 0.

- [ ] **Step 6: Commit dei componenti data/orario**

```powershell
git add -- 'src/lib/forms/smart-date-time.ts' 'src/components/ui/smart-date-input.tsx' 'src/components/ui/smart-quarter-time-input.tsx' 'tests/smart-date-time.test.ts'
git commit -m "feat: add shared smart date and time inputs"
```

### Task 4: Migrare il form attività

**Files:**
- Modify: `src/components/activities/activity-form-dialog.tsx`
- Modify: `src/components/activities/activity-form-model.ts`
- Delete: `src/components/activities/activity-autocomplete.tsx`
- Modify: `tests/activity-form-model.test.ts`

**Interfaces:**
- Consumes: i tre componenti condivisi dei Task 2 e 3.
- Produces: form attività con valori canonici, validità esplicita e dipendenze Cliente → Commessa → Ticket/Trasferta.

- [ ] **Step 1: Scrivere il test fallente per il reset delle dipendenze**

Spostare la transizione in una funzione pura `changeActivityClientSelection`:

```ts
test('cambiando cliente azzera commessa ticket contatto e trasferta', () => {
    const next = changeActivityClientSelection(existingState, {
        text: 'Nuovo cliente',
        selectedId: 'client-2',
    });
    assert.equal(next.clientId, 'client-2');
    assert.equal(next.commessaId, '');
    assert.equal(next.ticketId, null);
    assert.equal(next.contactId, null);
    assert.equal(next.travel, false);
});
```

- [ ] **Step 2: Eseguire il RED e implementare la transizione minima**

Run: `& '.\node_modules\.bin\tsx.cmd' --test 'tests/activity-form-model.test.ts'`

Expected: FAIL perché `changeActivityClientSelection` non esiste.

Implementare la funzione nel model e usarla nel dialog invece di duplicare il reset.

- [ ] **Step 3: Sostituire gli input specifici**

- Cliente e Commessa: `EntityAutocomplete` con `{ text, selectedId }`; Commessa riceve soltanto opzioni del cliente selezionato.
- Data: `SmartDateInput` con valore ISO in `form.date` e `dateValid` nello stato del dialog.
- Ora inizio, ora fine e ore viaggio: `SmartQuarterTimeInput` con `startValid`, `endValid`, `travelTimeValid`.
- KM resta il campo testuale validato già esistente.
- Il salvataggio deve fermarsi se una validità è `false` o se Cliente/Commessa non hanno `selectedId`.
- Eliminare parser data/orario e filtro entità ora duplicati da `activity-form-model.ts`.
- Eliminare `activity-autocomplete.tsx` dopo che non ha più importatori.

- [ ] **Step 4: Verificare il form attività**

Run: `& '.\node_modules\.bin\tsx.cmd' --test 'tests/activity-form-model.test.ts' 'tests/smart-date-time.test.ts' 'tests/entity-autocomplete.test.ts'`

Expected: PASS.

Run: `& '.\node_modules\.bin\tsc.cmd' --noEmit`

Expected: exit code 0.

Run: `& '.\node_modules\.bin\eslint.cmd' 'src/components/activities/activity-form-dialog.tsx' 'src/components/activities/activity-form-model.ts'`

Expected: exit code 0.

- [ ] **Step 5: Commit della migrazione attività**

```powershell
git add -- 'src/components/activities/activity-form-dialog.tsx' 'src/components/activities/activity-form-model.ts' 'src/components/activities/activity-autocomplete.tsx' 'tests/activity-form-model.test.ts'
git commit -m "refactor: use shared smart inputs in activities"
```

### Task 5: Migrare tutti gli altri campi data

**Files:**
- Modify: `src/app/(app)/commesse/page.tsx`
- Modify: `src/app/(app)/commesse/[id]/page.tsx`
- Modify: `src/app/(app)/timesheet/page.tsx`
- Modify: `src/app/(app)/sviluppo/page.tsx`
- Modify: `src/app/(app)/tickets/page.tsx`
- Modify: `src/app/(app)/tickets/[id]/page.tsx`

**Interfaces:**
- Consumes: `SmartDateInput` e callback di validità.
- Produces: gli stessi valori ISO precedentemente generati dagli input nativi.

- [ ] **Step 1: Aggiungere un helper puro per bloccare payload con campi smart non validi**

Creare in `src/lib/forms/smart-date-time.ts`:

```ts
export function assertSmartFieldsValid(fields: Record<string, boolean>): void {
    const invalidLabel = Object.entries(fields).find(([, valid]) => !valid)?.[0];
    if (invalidLabel) throw new Error(`Controlla il campo ${invalidLabel}`);
}
```

Aggiungere test con `{ 'Data inizio': true, 'Data fine': false }` e aspettarsi l'errore `Controlla il campo Data fine`. Eseguire prima il RED e poi il GREEN con `tests/smart-date-time.test.ts`.

- [ ] **Step 2: Migrare le date commessa**

In `commesse/page.tsx` sostituire i due input alle linee attuali 598 e 607 con `SmartDateInput`; aggiungere validità per `startDate` e `endDate` e chiamare `assertSmartFieldsValid` all'inizio di `handleSubmit`.

In `commesse/[id]/page.tsx` applicare lo stesso contratto ai campi alle linee attuali 596 e 604 e bloccare `saveEdit` se una data è invalida.

- [ ] **Step 3: Migrare timesheet, sviluppo e ticket**

- `timesheet/page.tsx`: sostituire la data alla linea attuale 656; è obbligatoria e `handleSave` deve verificarla.
- `sviluppo/page.tsx`: sostituire `dueDate` alla linea attuale 408; è opzionale, vuoto resta `null`, testo non vuoto invalido blocca `submit`.
- `tickets/page.tsx`: sostituire la scadenza alla linea attuale 617 e verificare in `handleSubmit`.
- `tickets/[id]/page.tsx`: sostituire la scadenza alla linea attuale 1193 e verificare in `saveEdit`.

- [ ] **Step 4: Verificare migrazione date**

Run: `& '.\node_modules\.bin\tsx.cmd' --test 'tests/smart-date-time.test.ts'`

Expected: PASS.

Run: `& '.\node_modules\.bin\tsc.cmd' --noEmit`

Expected: exit code 0.

Run: `& '.\node_modules\.bin\eslint.cmd' 'src/app/(app)/commesse/page.tsx' 'src/app/(app)/commesse/[id]/page.tsx' 'src/app/(app)/timesheet/page.tsx' 'src/app/(app)/sviluppo/page.tsx' 'src/app/(app)/tickets/page.tsx' 'src/app/(app)/tickets/[id]/page.tsx'`

Expected: nessun nuovo errore; eventuali warning preesistenti devono essere elencati nel report.

- [ ] **Step 5: Commit della migrazione date**

Prima dello staging eseguire `git diff -- 'src/app/(app)/commesse/page.tsx'` e non includere hunk concorrenti estranei. Usare staging interattivo per quel file.

```powershell
git add -p -- 'src/app/(app)/commesse/page.tsx'
git add -- 'src/app/(app)/commesse/[id]/page.tsx' 'src/app/(app)/timesheet/page.tsx' 'src/app/(app)/sviluppo/page.tsx' 'src/app/(app)/tickets/page.tsx' 'src/app/(app)/tickets/[id]/page.tsx' 'src/lib/forms/smart-date-time.ts' 'tests/smart-date-time.test.ts'
git commit -m "refactor: use smart dates across forms"
```

### Task 6: Migrare le selezioni anagrafiche operative

**Files:**
- Modify: `src/app/(app)/commesse/page.tsx`
- Modify: `src/app/(app)/commesse/[id]/page.tsx`
- Modify: `src/app/(app)/timesheet/page.tsx`
- Modify: `src/app/(app)/utenti/page.tsx`

**Interfaces:**
- Consumes: `EntityAutocomplete` con valore `{ text, selectedId }`.
- Produces: gli stessi ID prima prodotti da `Select`, con reset esplicito delle dipendenze.

- [ ] **Step 1: Preparare opzioni e stato controllato**

Per ogni campo creare opzioni con etichetta univoca e testo di ricerca:

```ts
const clientOptions = clients.map(client => ({
    id: client.id,
    label: client.name,
    title: client.name,
    searchText: `${client.name} ${client.vatNumber ?? ''}`,
}));

const commessaOptions = commesse.map(commessa => ({
    id: commessa.id,
    label: `${commessa.code} · ${commessa.name}`,
    title: commessa.code,
    description: commessa.name,
    searchText: `${commessa.code} ${commessa.name} ${commessa.clientName}`,
}));
```

Lo stato di ciascun campo deve contenere sia `text` sia `selectedId`; nel payload usare soltanto `selectedId`.

- [ ] **Step 2: Migrare commesse e timesheet**

- Nuova commessa: Cliente e Team.
- Modifica commessa: Cliente e Team.
- Assegnazioni commessa: Persona.
- Timesheet: Commessa; il Ticket resta il menu filtrato dalla commessa perché è un elenco secondario contestuale e può restare `Select` in questa iterazione.

Quando cambia Cliente azzerare le selezioni dipendenti. Quando cambia Commessa nel timesheet azzerare Ticket.

- [ ] **Step 3: Migrare i form utenti**

Nei dialog nuova/modifica utente sostituire Azienda, Team e Manager con autocomplete. Le opzioni utente devono usare etichetta `${firstName} ${lastName}` e `searchText` comprendente anche email. I valori opzionali vuoti restano `null`.

- [ ] **Step 4: Verificare selezioni operative**

Run: `& '.\node_modules\.bin\tsx.cmd' --test 'tests/entity-autocomplete.test.ts'`

Expected: PASS.

Run: `& '.\node_modules\.bin\tsc.cmd' --noEmit`

Expected: exit code 0.

Run: `& '.\node_modules\.bin\eslint.cmd' 'src/app/(app)/commesse/page.tsx' 'src/app/(app)/commesse/[id]/page.tsx' 'src/app/(app)/timesheet/page.tsx' 'src/app/(app)/utenti/page.tsx'`

Expected: nessun nuovo errore.

- [ ] **Step 5: Commit delle selezioni operative**

Usare `git add -p` su `commesse/page.tsx` per escludere gli hunk concorrenti.

```powershell
git add -p -- 'src/app/(app)/commesse/page.tsx'
git add -- 'src/app/(app)/commesse/[id]/page.tsx' 'src/app/(app)/timesheet/page.tsx' 'src/app/(app)/utenti/page.tsx'
git commit -m "refactor: add autocomplete to operational forms"
```

### Task 7: Migrare ticket, sviluppo e anagrafica cliente

**Files:**
- Modify: `src/app/(app)/tickets/page.tsx`
- Modify: `src/app/(app)/tickets/[id]/page.tsx`
- Modify: `src/app/(app)/sviluppo/page.tsx`
- Modify: `src/app/(app)/clienti/[id]/page.tsx`

**Interfaces:**
- Consumes: `EntityAutocomplete` e opzioni filtrate dal contesto.
- Produces: payload ticket/sviluppo/clienti invariati.

- [ ] **Step 1: Migrare nuova/modifica ticket**

Nuovo ticket:

- Cliente: clienti attivi; la selezione azzera Commessa.
- Prodotto: prodotti attivi; la selezione azzera Modulo/Categoria quando dipendenti.
- Commessa: filtrata per Cliente quando disponibile.
- Assegnatario: profili operativi attivi.

Dettaglio ticket:

- Prodotto, Categoria, Modulo, Assegnatario e Commessa.
- Le opzioni Modulo restano filtrate per Prodotto.
- Le opzioni Commessa rispettano Cliente e vincoli esistenti.

- [ ] **Step 2: Migrare sviluppo**

Nel dialog sviluppo sostituire Prodotto, Categoria, Modulo, Assegnatario, Cliente e Commessa. Prodotto azzera Modulo; Cliente azzera una Commessa non appartenente al nuovo cliente. Stato e Priorità restano `Select`.

- [ ] **Step 3: Migrare prodotti e moduli del cliente**

In `clienti/[id]/page.tsx` sostituire i campi “Seleziona prodotto da aggiungere” e “Seleziona modulo da aggiungere”. Escludere dalle opzioni gli elementi già collegati, come avviene oggi, e mantenere il pulsante di conferma separato.

- [ ] **Step 4: Verificare l'intero perimetro autocomplete**

Run: `& '.\node_modules\.bin\tsx.cmd' --test 'tests/entity-autocomplete.test.ts'`

Expected: PASS.

Run: `& '.\node_modules\.bin\tsc.cmd' --noEmit`

Expected: exit code 0.

Run: `& '.\node_modules\.bin\eslint.cmd' 'src/app/(app)/tickets/page.tsx' 'src/app/(app)/tickets/[id]/page.tsx' 'src/app/(app)/sviluppo/page.tsx' 'src/app/(app)/clienti/[id]/page.tsx'`

Expected: nessun nuovo errore.

- [ ] **Step 5: Commit delle selezioni ticket e clienti**

```powershell
git add -- 'src/app/(app)/tickets/page.tsx' 'src/app/(app)/tickets/[id]/page.tsx' 'src/app/(app)/sviluppo/page.tsx' 'src/app/(app)/clienti/[id]/page.tsx'
git commit -m "refactor: add autocomplete to service forms"
```

### Task 8: Convenzione permanente e verifica finale

**Files:**
- Modify: `AGENTS.md`
- Modify: `graphify-out/GRAPH_REPORT.md`
- Modify: `graphify-out/graph.html`
- Modify: `graphify-out/graph.json`
- Modify: `graphify-out/manifest.json`
- Create/modify: file cache AST prodotti da Graphify.

**Interfaces:**
- Consumes: implementazione completa dei Task 1-7.
- Produces: istruzione permanente e grafo aggiornato.

- [ ] **Step 1: Aggiungere la convenzione ad AGENTS.md**

Inserire nella sezione UI:

```md
### Smart date and time inputs

- Prima di implementare un nuovo campo data, chiedere conferma all'utente sull'uso di `SmartDateInput`.
- Prima di implementare un nuovo campo orario, chiedere conferma all'utente sull'uso di `SmartQuarterTimeInput`.
- Non applicare automaticamente questi componenti a nuovi campi senza conferma esplicita.
```

- [ ] **Step 2: Eseguire la suite completa**

Run: `& '.\node_modules\.bin\tsx.cmd' --test 'tests/*.test.ts'`

Expected: tutti i test PASS, zero failure.

- [ ] **Step 3: Eseguire controlli statici e build**

Run: `& '.\node_modules\.bin\eslint.cmd' 'src/app' 'src/components' 'src/lib/forms' 'tests'`

Expected: exit code 0 oppure soltanto warning preesistenti documentati.

Run: `& '.\node_modules\.bin\tsc.cmd' --noEmit`

Expected: exit code 0.

Run: `& '.\node_modules\.bin\next.cmd' build`

Expected: exit code 0; la build può richiedere rete per i font Geist.

- [ ] **Step 4: Aggiornare Graphify**

Run: `graphify update .`

Expected: 193 o più file estratti e aggiornamento completato. Se `.graphify_root` perde il newline finale, ripristinarlo con `apply_patch` senza cambiare il contenuto.

- [ ] **Step 5: Controllare diff e requisiti**

Run: `git diff --check`

Expected: nessun errore di whitespace.

Verificare manualmente nel diff:

- nessun `type="date"` residuo nei form censiti;
- nessun import di `activity-autocomplete.tsx`;
- Stato, Priorità, Ruolo e filtri tabellari restano `Select`;
- nessuna modifica Prisma o API;
- gli hunk concorrenti di `commesse/page.tsx` sono preservati ma non attribuiti ai commit di questa implementazione.

- [ ] **Step 6: Commit finale documentazione e grafo**

```powershell
git add -- 'AGENTS.md' 'graphify-out'
git commit -m "docs: document shared smart input conventions"
```
