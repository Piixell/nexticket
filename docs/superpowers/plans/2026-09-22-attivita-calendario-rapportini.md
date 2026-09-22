# Attività, Calendario e Rapportini Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Sostituire le registrazioni ore duplicate con una sola entità Activity che alimenta attività, calendario, report e ore ticket, aggiungendo configurazione commesse, contatti cliente e coda predisposta per i rapportini.

**Architecture:** `Activity` diventa la fonte canonica e viene gestita da un DAL server-only con validazione di dominio condivisa. Le pagine Attività, Calendario, Report e Ticket consumano le stesse API; `ActivityReportRequest` memorizza soltanto la richiesta futura di rapportino, senza generare documenti o inviare email.

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript 5, Prisma 7/PostgreSQL, NextAuth v4, Tailwind CSS v4, shadcn/ui, `node:test` con `tsx`, `date-fns` e `date-fns-tz`.

**Spec:** `docs/superpowers/specs/2026-09-22-attivita-calendario-rapportini-design.md`

## Global Constraints

- Usare Next.js 16 App Router, React 19 e TypeScript 5; i componenti sono server component salvo necessità esplicita di `"use client"`.
- Il DAL in `src/lib/dal/` è server-only; nessun file client importa direttamente il DAL.
- Tutte le chiamate client passano da `src/lib/api.ts`.
- L'autore di un'attività proviene sempre da `auth()`; il payload client non può scegliere `userId`.
- Data e orari sono interpretati in `Europe/Rome`; inizio e fine devono essere sulla stessa data e sui minuti `00`, `15`, `30`, `45`.
- Tutto il testo UI, gli errori e i commenti nuovi sono in italiano.
- La commessa è obbligatoria per le nuove attività; ticket e contatto sono facoltativi ma devono essere coerenti con la commessa e il cliente.
- Tutti gli stati attività concorrono ai report; la fatturabilità deriva dal valore corrente della commessa.
- La trasferta è selezionabile soltanto quando la commessa ha `allowsTravel = true`.
- Non generare rapportini e non inviare email in questa fase; creare soltanto richieste persistenti `to_prepare`.
- Non eliminare le tabelle storiche `ticket_time_entries` e `timesheet_entries` in questa fase.

## Review Focus

- Cambio ora legale in `Europe/Rome`: un orario locale inesistente deve essere rifiutato e un quarto d'ora valido deve mantenere data e ora richieste; coperto nel Task 1.
- Manipolazione di `userId` o del filtro operatore da parte di un dipendente: il server deve usare soltanto l'identità di sessione; coperto nel Task 4.
- Contatto inattivo, di un altro cliente o senza email: rifiutare l'associazione e applicare il fallback esclusivamente all'email master del cliente; coperto nei Task 1 e 3.
- Due conferme concorrenti del rapportino: deve esistere una sola richiesta `to_prepare` per attività e destinatario; coperto nei Task 2 e 4.
- Più righe timesheet compatibili con una registrazione storica autonoma: non scegliere arbitrariamente una commessa e marcare la riga per revisione; coperto nel Task 2.

## File Structure

- `src/lib/activities/domain.ts`: tipi puri, calcolo orari, destinatario rapportino e regole di autorizzazione.
- `src/lib/activities/migration.ts`: trasformazione pura delle registrazioni storiche.
- `src/lib/activities/report.ts`: aggregazioni pure usate dai report.
- `src/lib/dal/activities.ts`: query e mutazioni canoniche Activity, transazioni e richieste rapportino.
- `src/lib/dal/client-contacts.ts`: CRUD contatti cliente.
- `src/components/activities/activity-form-dialog.tsx`: form condiviso tra Attività, Calendario e Ticket.
- `src/components/activities/report-request-dialog.tsx`: conferma della sola richiesta rapportino.
- `src/components/activities/activity-form-model.ts`: stato derivato e opzioni del form, testabili senza React.
- `scripts/migrate-activities.ts`: migrazione idempotente con modalità `--dry-run` e `--apply`.
- `prisma/migrations/20260922113000_activity_restructure/migration.sql`: schema, indici e vincolo parziale anti-duplicazione.

---

### Task 1: Contratto di dominio e test runner

**Files:**
- Create: `src/lib/activities/domain.ts`
- Create: `tests/activity-domain.test.ts`
- Modify: `package.json`
- Modify: `package-lock.json`

**Interfaces:**
- Produces: `buildActivityTiming(input): ActivityTiming`
- Produces: `resolveReportRecipient(contact, client): ReportRecipient | null`
- Produces: `validateActivityRelations(input, context): void`
- Produces: `canReadAllActivities(role): boolean`
- Produces: `canMutateActivity(actorId, creatorId): boolean`
- Produces: `ActivityStatus`, `ActivityInput`, `ActivityTiming`, `ReportRecipient`

- [ ] **Step 1: Scrivere i test fallenti delle regole temporali, del fallback email e dei permessi**

```ts
import assert from 'node:assert/strict';
import test from 'node:test';

import {
    buildActivityTiming,
    canMutateActivity,
    canReadAllActivities,
    resolveReportRecipient,
    validateActivityRelations,
} from '../src/lib/activities/domain';

test('calcola 105 minuti tra due quarti d’ora validi', () => {
    const timing = buildActivityTiming({ date: '2026-09-22', startTime: '09:15', endTime: '11:00' });
    assert.equal(timing.durationMinutes, 105);
    assert.equal(timing.startAt.toISOString(), '2026-09-22T07:15:00.000Z');
    assert.equal(timing.endAt.toISOString(), '2026-09-22T09:00:00.000Z');
});

test('rifiuta minuti diversi da 00 15 30 45', () => {
    assert.throws(
        () => buildActivityTiming({ date: '2026-09-22', startTime: '09:10', endTime: '10:00' }),
        /quarti d'ora/
    );
});

test('rifiuta un orario locale inesistente durante il cambio ora', () => {
    assert.throws(
        () => buildActivityTiming({ date: '2026-03-29', startTime: '02:15', endTime: '03:15' }),
        /orario locale non valido/
    );
});

test('usa prima la mail del contatto e poi quella master', () => {
    assert.deepEqual(
        resolveReportRecipient({ name: 'Anna', email: 'anna@example.it' }, { name: 'ACME', email: 'info@acme.it' }),
        { name: 'Anna', email: 'anna@example.it', source: 'contact' }
    );
    assert.deepEqual(
        resolveReportRecipient({ name: 'Anna', email: null }, { name: 'ACME', email: 'info@acme.it' }),
        { name: 'ACME', email: 'info@acme.it', source: 'client' }
    );
    assert.equal(resolveReportRecipient(null, { name: 'ACME', email: null }), null);
});

test('solo admin e manager leggono tutte le attività, solo il proprietario modifica', () => {
    assert.equal(canReadAllActivities('admin'), true);
    assert.equal(canReadAllActivities('manager'), true);
    assert.equal(canReadAllActivities('employee'), false);
    assert.equal(canMutateActivity('user-1', 'user-1'), true);
    assert.equal(canMutateActivity('admin-1', 'user-1'), false);
});

test('rifiuta contatto incoerente e trasferta non prevista', () => {
    assert.throws(
        () => validateActivityRelations(
            { clientId: 'client-1', commessaId: 'commessa-1', ticketId: null, contactId: 'contact-2', travel: false },
            {
                commessa: { id: 'commessa-1', clientId: 'client-1', allowsTravel: false, needsReview: false },
                ticket: null,
                contact: { id: 'contact-2', clientId: 'client-2', isActive: true },
            }
        ),
        /contatto non appartiene al cliente/i
    );
    assert.throws(
        () => validateActivityRelations(
            { clientId: 'client-1', commessaId: 'commessa-1', ticketId: null, contactId: null, travel: true },
            {
                commessa: { id: 'commessa-1', clientId: 'client-1', allowsTravel: false, needsReview: false },
                ticket: null,
                contact: null,
            }
        ),
        /non prevede trasferte/i
    );
});
```

- [ ] **Step 2: Eseguire il test e verificare il fallimento corretto**

Run: `npx tsx --test tests/activity-domain.test.ts`

Expected: FAIL con `Cannot find module '../src/lib/activities/domain'`.

- [ ] **Step 3: Installare la sola dipendenza necessaria per il fuso orario e aggiungere il comando test**

Run: `npm install date-fns-tz`

Aggiornare `package.json`:

```json
"scripts": {
  "dev": "next dev",
  "build": "next build",
  "start": "next start",
  "lint": "eslint",
  "test": "tsx --test tests/*.test.ts",
  "postinstall": "prisma generate",
  "setup:storage": "tsx --env-file=.env scripts/setup-storage.ts"
}
```

- [ ] **Step 4: Implementare il contratto minimo di dominio**

```ts
import { formatInTimeZone, fromZonedTime } from 'date-fns-tz';

export const ACTIVITY_TIME_ZONE = 'Europe/Rome';
export type ActivityStatus = 'open' | 'planned' | 'in_progress' | 'closed';

export type ActivityInput = {
    clientId: string;
    commessaId: string;
    ticketId?: string | null;
    contactId?: string | null;
    title: string;
    description?: string | null;
    date: string;
    startTime: string;
    endTime: string;
    travel: boolean;
    status: ActivityStatus;
};

export type ActivityTiming = {
    startAt: Date;
    endAt: Date;
    durationMinutes: number;
};

export type ReportRecipient = {
    name: string;
    email: string;
    source: 'contact' | 'client';
};

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const QUARTER_PATTERN = /^([01]\d|2[0-3]):(00|15|30|45)$/;

function localInstant(date: string, time: string): Date {
    const requested = `${date}T${time}`;
    const instant = fromZonedTime(`${requested}:00`, ACTIVITY_TIME_ZONE);
    const roundTrip = formatInTimeZone(instant, ACTIVITY_TIME_ZONE, "yyyy-MM-dd'T'HH:mm");
    if (roundTrip !== requested) throw new Error('Data o orario locale non valido');
    return instant;
}

export function buildActivityTiming(input: { date: string; startTime: string; endTime: string }): ActivityTiming {
    if (!DATE_PATTERN.test(input.date)) throw new Error('Data attività non valida');
    if (!QUARTER_PATTERN.test(input.startTime) || !QUARTER_PATTERN.test(input.endTime)) {
        throw new Error("Gli orari devono essere impostati a quarti d'ora");
    }
    const startAt = localInstant(input.date, input.startTime);
    const endAt = localInstant(input.date, input.endTime);
    const durationMinutes = (endAt.getTime() - startAt.getTime()) / 60_000;
    if (!Number.isInteger(durationMinutes) || durationMinutes <= 0) {
        throw new Error("L'ora di fine deve essere successiva all'ora di inizio");
    }
    return { startAt, endAt, durationMinutes };
}

function cleanEmail(value: string | null | undefined): string | null {
    const email = value?.trim().toLowerCase();
    return email || null;
}

export function resolveReportRecipient(
    contact: { name: string; email: string | null } | null,
    client: { name: string; email: string | null }
): ReportRecipient | null {
    const contactEmail = cleanEmail(contact?.email);
    if (contact && contactEmail) return { name: contact.name, email: contactEmail, source: 'contact' };
    const clientEmail = cleanEmail(client.email);
    return clientEmail ? { name: client.name, email: clientEmail, source: 'client' } : null;
}

export function canReadAllActivities(role: string | null | undefined): boolean {
    return role === 'admin' || role === 'manager';
}

export function canMutateActivity(actorId: string, creatorId: string): boolean {
    return actorId === creatorId;
}

export function validateActivityRelations(
    input: { clientId: string; commessaId: string; ticketId: string | null; contactId: string | null; travel: boolean },
    context: {
        commessa: { id: string; clientId: string | null; allowsTravel: boolean; needsReview: boolean };
        ticket: { id: string; commessaId: string | null } | null;
        contact: { id: string; clientId: string; isActive: boolean } | null;
    }
): void {
    if (context.commessa.id !== input.commessaId || context.commessa.clientId !== input.clientId || context.commessa.needsReview) {
        throw new Error('La commessa non è valida per il cliente selezionato');
    }
    if (input.ticketId && (!context.ticket || context.ticket.commessaId !== input.commessaId)) {
        throw new Error('Il ticket non appartiene alla commessa selezionata');
    }
    if (input.contactId && (!context.contact || !context.contact.isActive || context.contact.clientId !== input.clientId)) {
        throw new Error('Il contatto non appartiene al cliente selezionato o non è attivo');
    }
    if (input.travel && !context.commessa.allowsTravel) {
        throw new Error('La commessa non prevede trasferte');
    }
}
```

- [ ] **Step 5: Eseguire test e suite completa**

Run: `npm test`

Expected: PASS per i nuovi test e per `tests/activity-entries.test.ts`.

- [ ] **Step 6: Commit**

```bash
git add package.json package-lock.json src/lib/activities/domain.ts tests/activity-domain.test.ts
git commit -m "test: define activity domain rules"
```

---

### Task 2: Schema Prisma e trasformazione idempotente dei dati storici

**Files:**
- Modify: `prisma/schema.prisma`
- Create: `prisma/migrations/20260922113000_activity_restructure/migration.sql`
- Create: `src/lib/activities/migration.ts`
- Create: `tests/activity-migration.test.ts`
- Create: `tests/activity-schema.test.ts`

**Interfaces:**
- Consumes: `ActivityStatus`, `buildActivityTiming()` dal Task 1
- Produces: modelli Prisma `Activity`, `ClientContact`, `ActivityReportRequest`
- Produces: `chooseLegacyCommessa(input): LegacyCommessaResolution`
- Produces: `mapLegacyTimeEntry(input): LegacyActivityDraft`

- [ ] **Step 1: Scrivere i test fallenti della risoluzione legacy**

```ts
import assert from 'node:assert/strict';
import test from 'node:test';

import { chooseLegacyCommessa, mapLegacyTimeEntry } from '../src/lib/activities/migration';

test('preferisce la commessa del ticket', () => {
    assert.deepEqual(
        chooseLegacyCommessa({ ticketCommessaId: 'commessa-ticket', timesheetCommessaIds: ['commessa-altro'] }),
        { commessaId: 'commessa-ticket', needsReview: false }
    );
});

test('usa una sola commessa timesheet per attività autonoma', () => {
    assert.deepEqual(
        chooseLegacyCommessa({ ticketCommessaId: null, timesheetCommessaIds: ['commessa-1', 'commessa-1'] }),
        { commessaId: 'commessa-1', needsReview: false }
    );
});

test('non sceglie arbitrariamente tra due commesse timesheet', () => {
    assert.deepEqual(
        chooseLegacyCommessa({ ticketCommessaId: null, timesheetCommessaIds: ['commessa-1', 'commessa-2'] }),
        { commessaId: null, needsReview: true }
    );
});

test('ricostruisce la fine dalle ore storiche e marca gli orari non a quarto', () => {
    const result = mapLegacyTimeEntry({
        id: 'legacy-1',
        ticketTitle: null,
        description: 'Analisi tecnica approfondita',
        startAt: new Date('2026-09-22T07:10:00.000Z'),
        endAt: null,
        hours: 1.5,
        commessaId: 'commessa-1',
        commessaNeedsReview: false,
    });
    assert.equal(result.title, 'Analisi tecnica approfondita');
    assert.equal(result.durationMinutes, 90);
    assert.equal(result.needsReview, true);
    assert.equal(result.legacyTimeEntryId, 'legacy-1');
});
```

Creare separatamente `tests/activity-schema.test.ts`:

```ts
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
```

- [ ] **Step 2: Eseguire il test e verificare il fallimento corretto**

Run: `npx tsx --test tests/activity-migration.test.ts`

Expected: FAIL con modulo `src/lib/activities/migration` mancante.

- [ ] **Step 3: Implementare le funzioni pure di trasformazione**

```ts
import { formatInTimeZone } from 'date-fns-tz';
import { ACTIVITY_TIME_ZONE } from './domain';

export type LegacyCommessaResolution = { commessaId: string | null; needsReview: boolean };

export function chooseLegacyCommessa(input: {
    ticketCommessaId: string | null;
    timesheetCommessaIds: string[];
}): LegacyCommessaResolution {
    if (input.ticketCommessaId) return { commessaId: input.ticketCommessaId, needsReview: false };
    const unique = [...new Set(input.timesheetCommessaIds)];
    return unique.length === 1
        ? { commessaId: unique[0], needsReview: false }
        : { commessaId: null, needsReview: true };
}

export type LegacyActivityDraft = {
    legacyTimeEntryId: string;
    title: string;
    startAt: Date;
    endAt: Date;
    durationMinutes: number;
    needsReview: boolean;
};

export function mapLegacyTimeEntry(input: {
    id: string;
    ticketTitle: string | null;
    description: string | null;
    startAt: Date;
    endAt: Date | null;
    hours: number;
    commessaId: string | null;
    commessaNeedsReview: boolean;
}): LegacyActivityDraft {
    const durationMinutes = Math.round(input.hours * 60);
    const endAt = input.endAt ?? new Date(input.startAt.getTime() + durationMinutes * 60_000);
    const localStart = formatInTimeZone(input.startAt, ACTIVITY_TIME_ZONE, 'mm');
    const localEnd = formatInTimeZone(endAt, ACTIVITY_TIME_ZONE, 'mm');
    const quarterValid = ['00', '15', '30', '45'].includes(localStart) && ['00', '15', '30', '45'].includes(localEnd);
    const title = input.ticketTitle?.trim() || input.description?.trim().slice(0, 120) || 'Attività migrata';
    return {
        legacyTimeEntryId: input.id,
        title,
        startAt: input.startAt,
        endAt,
        durationMinutes,
        needsReview: input.commessaNeedsReview || !input.commessaId || !quarterValid || endAt <= input.startAt,
    };
}
```

- [ ] **Step 4: Estendere lo schema Prisma con enum, relazioni e campi commessa**

Inserire nello schema questi modelli e aggiungere le rispettive collection a `Profile`, `Client`, `Commessa` e `Ticket`:

```prisma
enum ActivityStatus {
  open
  planned
  in_progress
  closed
}

enum ActivityReportStatus {
  to_prepare
  ready
  sent
  failed
  cancelled
}

model Activity {
  id                String                 @id @default(uuid())
  creatorId         String                 @map("creator_id")
  commessaId        String?                @map("commessa_id")
  ticketId          String?                @map("ticket_id")
  contactId         String?                @map("contact_id")
  title             String
  description       String?
  startAt           DateTime               @map("start_at")
  endAt             DateTime               @map("end_at")
  durationMinutes   Int                    @map("duration_minutes")
  travel            Boolean                @default(false)
  status            ActivityStatus         @default(open)
  needsReview       Boolean                @default(false) @map("needs_review")
  legacyTimeEntryId String?                @unique @map("legacy_time_entry_id")
  createdAt         DateTime               @default(now()) @map("created_at")
  updatedAt         DateTime               @updatedAt @map("updated_at")
  creator           Profile                @relation("ActivityCreator", fields: [creatorId], references: [id], onDelete: Restrict)
  commessa          Commessa?              @relation(fields: [commessaId], references: [id], onDelete: Restrict)
  ticket            Ticket?                @relation(fields: [ticketId], references: [id], onDelete: SetNull)
  contact           ClientContact?         @relation(fields: [contactId], references: [id], onDelete: SetNull)
  reportRequests    ActivityReportRequest[]

  @@index([creatorId, startAt])
  @@index([commessaId, startAt])
  @@index([ticketId])
  @@index([status, startAt])
  @@index([contactId])
  @@map("activities")
}

model ClientContact {
  id             String                  @id @default(uuid())
  clientId       String                  @map("client_id")
  name           String
  role           String?
  phone          String?
  email          String?
  isActive       Boolean                 @default(true) @map("is_active")
  createdAt      DateTime                @default(now()) @map("created_at")
  updatedAt      DateTime                @updatedAt @map("updated_at")
  client         Client                  @relation(fields: [clientId], references: [id], onDelete: Cascade)
  activities     Activity[]
  reportRequests ActivityReportRequest[]

  @@index([clientId, isActive])
  @@map("client_contacts")
}

model ActivityReportRequest {
  id                     String               @id @default(uuid())
  activityId             String               @map("activity_id")
  contactId              String?              @map("contact_id")
  requestedById          String               @map("requested_by_id")
  recipientNameSnapshot  String?              @map("recipient_name_snapshot")
  recipientEmailSnapshot String               @map("recipient_email_snapshot")
  status                 ActivityReportStatus @default(to_prepare)
  sentAt                 DateTime?            @map("sent_at")
  providerMessageId      String?              @map("provider_message_id")
  errorMessage           String?              @map("error_message")
  createdAt              DateTime             @default(now()) @map("created_at")
  updatedAt              DateTime             @updatedAt @map("updated_at")
  activity               Activity             @relation(fields: [activityId], references: [id], onDelete: Cascade)
  contact                ClientContact?       @relation(fields: [contactId], references: [id], onDelete: SetNull)
  requestedBy            Profile              @relation("ActivityReportRequester", fields: [requestedById], references: [id], onDelete: Restrict)

  @@index([activityId, status])
  @@map("activity_report_requests")
}
```

Aggiornare `Commessa` con `allowsTravel Boolean @default(false)`, `billable Boolean @default(true)`, `needsReview Boolean @default(false)` e `activities Activity[]`.

Aggiungere inoltre le relazioni esatte:

```prisma
// Profile
activities               Activity[]              @relation("ActivityCreator")
requestedActivityReports ActivityReportRequest[] @relation("ActivityReportRequester")

// Client
contacts ClientContact[]

// Ticket
activities Activity[]
```

- [ ] **Step 5: Creare la migration SQL e aggiungere il vincolo parziale**

La migration deve creare enum, colonne, tabelle, foreign key e indici corrispondenti allo schema. Dopo gli indici Prisma aggiungere esplicitamente:

```sql
CREATE UNIQUE INDEX "activity_report_requests_pending_recipient_key"
ON "activity_report_requests" ("activity_id", lower("recipient_email_snapshot"))
WHERE "status" = 'to_prepare';
```

- [ ] **Step 6: Generare il client e rieseguire i test**

Run: `npx prisma generate`

Expected: exit 0 e client generato con `Activity`, `ClientContact`, `ActivityReportRequest`.

Run: `npm test`

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add prisma/schema.prisma prisma/migrations/20260922113000_activity_restructure/migration.sql src/lib/activities/migration.ts tests/activity-migration.test.ts tests/activity-schema.test.ts
git commit -m "feat: add canonical activity data model"
```

---

### Task 3: Configurazione commesse e contatti cliente

**Files:**
- Create: `src/lib/commesse/domain.ts`
- Create: `tests/commessa-domain.test.ts`
- Create: `src/lib/dal/client-contacts.ts`
- Create: `src/app/api/clients/[id]/contacts/route.ts`
- Create: `src/app/api/clients/[id]/contacts/[contactId]/route.ts`
- Modify: `src/lib/dal/commesse.ts`
- Modify: `src/app/api/commesse/route.ts`
- Modify: `src/app/api/commesse/[id]/route.ts`
- Modify: `src/lib/api.ts`
- Modify: `src/app/(app)/commesse/page.tsx`
- Modify: `src/app/(app)/commesse/[id]/page.tsx`
- Modify: `src/app/(app)/clienti/[id]/page.tsx`

**Interfaces:**
- Produces: `validateCommessaInput(input): ValidCommessaInput`
- Produces: `AppClientContact`, `ClientContactInput`
- Produces: `getClientContacts`, `createClientContact`, `updateClientContact`, `deactivateClientContact`
- Produces: `AppCommessa.allowsTravel`, `billable`, `needsReview`

- [ ] **Step 1: Scrivere il test fallente della configurazione commessa**

```ts
import assert from 'node:assert/strict';
import test from 'node:test';
import { validateCommessaInput } from '../src/lib/commesse/domain';

test('richiede un cliente anagrafico', () => {
    assert.throws(
        () => validateCommessaInput({ clientId: '', name: 'Assistenza', allowsTravel: false, billable: true }),
        /cliente è obbligatorio/i
    );
});

test('normalizza i flag della commessa', () => {
    assert.deepEqual(
        validateCommessaInput({ clientId: 'client-1', name: 'Assistenza', allowsTravel: true, billable: false }),
        { clientId: 'client-1', name: 'Assistenza', allowsTravel: true, billable: false }
    );
});
```

- [ ] **Step 2: Verificare il fallimento e implementare il validatore**

Run: `npx tsx --test tests/commessa-domain.test.ts`

Expected: FAIL per modulo mancante.

```ts
export type CommessaCoreInput = {
    clientId: string;
    name: string;
    allowsTravel: boolean;
    billable: boolean;
};

export function validateCommessaInput(input: CommessaCoreInput): CommessaCoreInput {
    const clientId = input.clientId.trim();
    const name = input.name.trim();
    if (!clientId) throw new Error('Il cliente è obbligatorio');
    if (!name) throw new Error('Il nome della commessa è obbligatorio');
    return { clientId, name, allowsTravel: Boolean(input.allowsTravel), billable: Boolean(input.billable) };
}
```

- [ ] **Step 3: Implementare DAL e route dei contatti con disattivazione storica**

Definire:

```ts
export interface AppClientContact {
    id: string;
    clientId: string;
    name: string;
    role: string | null;
    phone: string | null;
    email: string | null;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
}

export interface ClientContactInput {
    name: string;
    role?: string | null;
    phone?: string | null;
    email?: string | null;
}
```

Le route verificano `auth()`, accettano GET per gli utenti interni e limitano POST/PATCH/DELETE logico a `admin` e `manager`. DELETE esegue `isActive = false`; non elimina la riga.

- [ ] **Step 4: Aggiornare il DAL commesse e le route**

`createCommessa` e `updateCommessa` devono caricare il cliente selezionato, impostare `clientName = client.name`, salvare `allowsTravel` e `billable`, e riportare errori italiani per cliente mancante o inattivo. `CommessaInput.clientId` diventa obbligatorio per create; il PATCH consente di completare una commessa storica.

- [ ] **Step 5: Esporre i wrapper client**

```ts
export const getClientContacts = (clientId: string, includeInactive = false) =>
    get<AppClientContact[]>(`/clients/${clientId}/contacts${includeInactive ? '?includeInactive=true' : ''}`);
export const createClientContact = (clientId: string, data: ClientContactInput) =>
    post<AppClientContact>(`/clients/${clientId}/contacts`, data);
export const updateClientContact = (clientId: string, contactId: string, data: Partial<ClientContactInput>) =>
    patch<AppClientContact>(`/clients/${clientId}/contacts/${contactId}`, data);
export const deactivateClientContact = (clientId: string, contactId: string) =>
    del<void>(`/clients/${clientId}/contacts/${contactId}`);
```

- [ ] **Step 6: Aggiornare le interfacce commessa e cliente**

Nel form nuova commessa e nella pagina dettaglio usare un `Select` cliente obbligatorio e due `Checkbox` per “Fatturabile” e “Prevede trasferte”. Nella pagina cliente aggiungere una card “Contatti” con dialog di creazione/modifica e azione “Disattiva”; visualizzare nome, ruolo, telefono, email e stato.

- [ ] **Step 7: Verificare test e lint dei file modificati**

Run: `npm test`

Expected: PASS.

Run: `npx eslint src/lib/commesse/domain.ts src/lib/dal/client-contacts.ts src/lib/dal/commesse.ts "src/app/api/clients/[id]/contacts/**/*.ts" "src/app/(app)/commesse/**/*.tsx" "src/app/(app)/clienti/[id]/page.tsx"`

Expected: exit 0.

- [ ] **Step 8: Commit**

```bash
git add src/lib/commesse/domain.ts tests/commessa-domain.test.ts src/lib/dal/client-contacts.ts "src/app/api/clients/[id]/contacts/route.ts" "src/app/api/clients/[id]/contacts/[contactId]/route.ts" src/lib/dal/commesse.ts src/app/api/commesse/route.ts "src/app/api/commesse/[id]/route.ts" src/lib/api.ts "src/app/(app)/commesse/page.tsx" "src/app/(app)/commesse/[id]/page.tsx" "src/app/(app)/clienti/[id]/page.tsx"
git commit -m "feat: configure projects and client contacts"
```

---

### Task 4: DAL e API canoniche delle attività e richieste rapportino

**Files:**
- Create: `src/lib/activities/query.ts`
- Create: `tests/activity-query.test.ts`
- Create: `src/lib/dal/activities.ts`
- Replace: `src/app/api/activities/route.ts`
- Replace: `src/app/api/activities/[id]/route.ts`
- Create: `src/app/api/activities/[id]/report-requests/route.ts`
- Modify: `src/lib/dal/index.ts`
- Modify: `src/lib/api.ts`

**Interfaces:**
- Consumes: dominio Activity dal Task 1 e modelli Prisma dal Task 2
- Produces: `AppActivity`, `ActivityFilters`, `ActivityMutationResult`
- Produces: `listActivities(actor, filters)`, `createActivity(actor, input)`, `updateActivity(actor, id, input)`, `deleteActivity(actor, id)`
- Produces: `requestActivityReport(actor, activityId)`

- [ ] **Step 1: Scrivere i test fallenti per visibilità e payload ostile**

```ts
import assert from 'node:assert/strict';
import test from 'node:test';
import { buildActivityWhere, creatorIdForMutation } from '../src/lib/activities/query';

test('un dipendente forza sempre il filtro sul proprio id', () => {
    assert.deepEqual(
        buildActivityWhere({ id: 'employee-1', role: 'employee' }, { operatorId: 'employee-2', commessaId: 'commessa-1' }),
        { creatorId: 'employee-1', commessaId: 'commessa-1' }
    );
});

test('un manager può filtrare un operatore specifico', () => {
    assert.deepEqual(
        buildActivityWhere({ id: 'manager-1', role: 'manager' }, { operatorId: 'employee-2' }),
        { creatorId: 'employee-2' }
    );
});

test('la creazione ignora il proprietario inviato dal browser', () => {
    assert.equal(creatorIdForMutation({ id: 'employee-1' }, { userId: 'employee-2' }), 'employee-1');
});
```

- [ ] **Step 2: Verificare il fallimento e implementare i builder puri**

Run: `npx tsx --test tests/activity-query.test.ts`

Expected: FAIL per modulo mancante.

`buildActivityWhere` deve applicare intervallo `startAt`, `clientId` tramite relazione commessa, commessa, ticket e stato senza mai allargare la visibilità di un dipendente.

- [ ] **Step 3: Implementare il DAL Activity con transazioni**

Definire il contratto di risposta:

```ts
export interface AppActivity {
    id: string;
    creatorId: string;
    creatorFirstName: string;
    creatorLastName: string;
    clientId: string | null;
    clientName: string | null;
    commessaId: string | null;
    commessaCode: string | null;
    commessaName: string | null;
    commessaBillable: boolean | null;
    ticketId: string | null;
    ticketCode: string | null;
    ticketTitle: string | null;
    contactId: string | null;
    contactName: string | null;
    title: string;
    description: string | null;
    startAt: string;
    endAt: string;
    durationMinutes: number;
    travel: boolean;
    status: ActivityStatus;
    needsReview: boolean;
    pendingReportRequest: boolean;
    createdAt: string;
    updatedAt: string;
}

export interface ActivityMutationResult {
    activity: AppActivity;
    reportOffer: ReportRecipient | null;
}

export interface ActivityFilters {
    startDate?: string;
    endDate?: string;
    clientId?: string;
    commessaId?: string;
    ticketId?: string;
    status?: ActivityStatus;
    operatorId?: string;
}

export interface AppActivityReportRequest {
    id: string;
    activityId: string;
    contactId: string | null;
    recipientName: string | null;
    recipientEmail: string;
    status: 'to_prepare' | 'ready' | 'sent' | 'failed' | 'cancelled';
    createdAt: string;
}
```

Prima di scrivere, la transazione carica commessa con cliente, ticket e contatto; verifica tutte le relazioni, calcola gli orari con `buildActivityTiming`, salva `durationMinutes` e ricalcola `Ticket.actualHours` dalla somma delle Activity collegate. L'update e il delete verificano `creatorId === actor.id` prima della mutazione.

`reportOffer` viene restituito alla creazione quando esiste un destinatario e non esiste una richiesta `to_prepare`. In modifica viene restituito soltanto quando il contatto è cambiato e non esiste già una richiesta pendente per l'indirizzo risolto.

- [ ] **Step 4: Implementare la richiesta rapportino idempotente**

`requestActivityReport` verifica proprietà dell'attività, risolve il destinatario dal contatto selezionato e dall'email master, quindi crea `ActivityReportRequest`. In caso Prisma `P2002` sul vincolo parziale, restituisce la richiesta `to_prepare` già esistente invece di propagare un errore.

```ts
try {
    return await tx.activityReportRequest.create({ data: requestData });
} catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        const existing = await tx.activityReportRequest.findFirst({
            where: {
                activityId,
                recipientEmailSnapshot: recipient.email,
                status: 'to_prepare',
            },
        });
        if (existing) return existing;
    }
    throw error;
}
```

- [ ] **Step 5: Sostituire le route attività**

`GET /api/activities` accetta `startDate`, `endDate`, `clientId`, `commessaId`, `ticketId`, `status`, `operatorId`. `POST` usa `session.user.id` e restituisce `201` con `ActivityMutationResult`. `PATCH` e `DELETE` distinguono `404` da `403`. Tutte le route restituiscono messaggi italiani.

- [ ] **Step 6: Aggiornare il client API**

```ts
export const getActivities = (filters: ActivityFilters = {}) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => value && params.set(key, String(value)));
    return get<AppActivity[]>(`/activities${params.size ? `?${params}` : ''}`);
};
export const createActivity = (data: ActivityInput) => post<ActivityMutationResult>('/activities', data);
export const updateActivity = (id: string, data: ActivityInput) => patch<ActivityMutationResult>(`/activities/${id}`, data);
export const deleteActivity = (id: string) => del<void>(`/activities/${id}`);
export const createActivityReportRequest = (activityId: string) =>
    post<AppActivityReportRequest>(`/activities/${activityId}/report-requests`, {});
```

- [ ] **Step 7: Eseguire suite, lint e generazione Prisma**

Run: `npm test`

Expected: PASS.

Run: `npx prisma generate`

Expected: exit 0.

Run: `npx eslint src/lib/activities src/lib/dal/activities.ts src/app/api/activities src/lib/api.ts`

Expected: exit 0.

- [ ] **Step 8: Commit**

```bash
git add src/lib/activities/query.ts tests/activity-query.test.ts src/lib/dal/activities.ts src/app/api/activities/route.ts "src/app/api/activities/[id]/route.ts" "src/app/api/activities/[id]/report-requests/route.ts" src/lib/dal/index.ts src/lib/api.ts
git commit -m "feat: add canonical activity API"
```

---

### Task 5: Form attività condiviso e prompt rapportino

**Files:**
- Create: `src/components/activities/activity-form-model.ts`
- Create: `tests/activity-form-model.test.ts`
- Create: `src/components/activities/activity-form-dialog.tsx`
- Create: `src/components/activities/report-request-dialog.tsx`

**Interfaces:**
- Consumes: wrapper Activity, Client, Commessa, Ticket e ClientContact da `src/lib/api.ts`
- Produces: `quarterHourOptions(): string[]`
- Produces: `deriveActivitySelection(input): ActivitySelectionState`
- Produces: `<ActivityFormDialog open onOpenChange activity initialDate initialTicketId onSaved />`
- Produces: `<ReportRequestDialog activity recipient open onOpenChange />`

- [ ] **Step 1: Scrivere il test fallente del modello form**

```ts
import assert from 'node:assert/strict';
import test from 'node:test';
import { deriveActivitySelection, quarterHourOptions } from '../src/components/activities/activity-form-model';

test('genera 96 orari giornalieri a quarti d’ora', () => {
    const options = quarterHourOptions();
    assert.equal(options.length, 96);
    assert.equal(options[0], '00:00');
    assert.equal(options[95], '23:45');
});

test('filtra commesse ticket e contatti e disabilita la trasferta', () => {
    const state = deriveActivitySelection({
        clientId: 'client-1',
        commessaId: 'commessa-1',
        commesse: [
            { id: 'commessa-1', clientId: 'client-1', allowsTravel: false, needsReview: false },
            { id: 'commessa-2', clientId: 'client-2', allowsTravel: true, needsReview: false },
        ],
        tickets: [{ id: 'ticket-1', commessaId: 'commessa-1' }, { id: 'ticket-2', commessaId: 'commessa-2' }],
        contacts: [{ id: 'contact-1', clientId: 'client-1', isActive: true }, { id: 'contact-2', clientId: 'client-2', isActive: true }],
    });
    assert.deepEqual(state.commesse.map(item => item.id), ['commessa-1']);
    assert.deepEqual(state.tickets.map(item => item.id), ['ticket-1']);
    assert.deepEqual(state.contacts.map(item => item.id), ['contact-1']);
    assert.equal(state.travelEnabled, false);
});
```

- [ ] **Step 2: Verificare il fallimento e implementare il modello puro**

Run: `npx tsx --test tests/activity-form-model.test.ts`

Expected: FAIL per modulo mancante.

`deriveActivitySelection` esclude commesse `needsReview`, filtra per cliente, filtra ticket per commessa, filtra contatti attivi per cliente e restituisce `travelEnabled` dalla commessa selezionata.

Il tipo restituito è:

```ts
export type ActivitySelectionState = {
    commesse: Array<{ id: string; clientId: string | null; allowsTravel: boolean; needsReview: boolean }>;
    tickets: Array<{ id: string; commessaId: string | null }>;
    contacts: Array<{ id: string; clientId: string; isActive: boolean }>;
    travelEnabled: boolean;
};
```

- [ ] **Step 3: Implementare il form condiviso**

Il dialog carica clienti, commesse, ticket e contatti tramite `src/lib/api.ts`; azzera commessa, ticket, contatto e trasferta quando cambia cliente; azzera ticket e trasferta quando cambia commessa. La durata viene mostrata con:

```ts
const durationLabel = timing.durationMinutes >= 60
    ? `${Math.floor(timing.durationMinutes / 60)} h ${timing.durationMinutes % 60} min`
    : `${timing.durationMinutes} min`;
```

Il payload non contiene `userId`, `durationMinutes` o `billable`. Dopo un salvataggio valido, se `result.reportOffer` è valorizzato, chiude il form e apre `ReportRequestDialog`.

- [ ] **Step 4: Implementare il prompt rapportino**

Il dialog mostra nome e indirizzo destinatario, usa i pulsanti “Non ora” e “Crea richiesta rapportino”, chiama `createActivityReportRequest(activity.id)` soltanto dopo conferma e visualizza “Richiesta rapportino creata” senza affermare che una mail sia stata inviata.

- [ ] **Step 5: Verificare test e lint**

Run: `npm test`

Expected: PASS.

Run: `npx eslint src/components/activities tests/activity-form-model.test.ts`

Expected: exit 0.

- [ ] **Step 6: Commit**

```bash
git add src/components/activities tests/activity-form-model.test.ts
git commit -m "feat: add shared activity form"
```

---

### Task 6: Pagina Attività e integrazione Ticket sulla fonte canonica

**Files:**
- Modify: `src/lib/activity-entries.ts`
- Modify: `tests/activity-entries.test.ts`
- Replace: `src/app/(app)/attivita/page.tsx`
- Modify: `src/app/(app)/tickets/[id]/page.tsx`
- Replace: `src/app/api/tickets/[id]/time-entries/route.ts`
- Replace: `src/app/api/tickets/[id]/time-entries/[entryId]/route.ts`
- Modify: `src/app/api/time-entries/route.ts`
- Retire: `src/lib/dal/ticket-time-entries.ts`

**Interfaces:**
- Consumes: `AppActivity`, `getActivities`, `ActivityFormDialog`
- Produces: filtri e totali su `AppActivity`
- Produces: compatibilità temporanea degli URL ticket-time-entries delegata al DAL Activity

- [ ] **Step 1: Riscrivere i test della lista per il nuovo contratto**

```ts
test('trova attività per titolo cliente commessa e ticket', () => {
    assert.deepEqual(filterActivities(activities, 'acme').map(item => item.id), ['activity-1']);
    assert.deepEqual(filterActivities(activities, 'tkt-42').map(item => item.id), ['activity-1']);
});

test('calcola ore totali e fatturabili dalla commessa', () => {
    assert.deepEqual(getActivityTotals(activities), { totalHours: 2.5, billableHours: 2 });
});
```

I fixture `activities` usano `durationMinutes` e `commessaBillable`; non contengono `hours`, `activityType` o `billable` sull'attività.

- [ ] **Step 2: Verificare che i test falliscano con il vecchio contratto**

Run: `npx tsx --test tests/activity-entries.test.ts`

Expected: FAIL perché le funzioni leggono ancora `AppTicketTimeEntry.hours` e `billable`.

- [ ] **Step 3: Adattare ricerca e totali**

```ts
export function getActivityTotals(entries: AppActivity[]) {
    const totalMinutes = entries.reduce((sum, entry) => sum + entry.durationMinutes, 0);
    const billableMinutes = entries
        .filter(entry => entry.commessaBillable)
        .reduce((sum, entry) => sum + entry.durationMinutes, 0);
    return { totalHours: totalMinutes / 60, billableHours: billableMinutes / 60 };
}
```

La ricerca include titolo, descrizione, cliente, commessa, operatore, codice e titolo ticket.

- [ ] **Step 4: Ricostruire la pagina Attività**

Usare `getActivities` con intervallo mensile e filtri cliente, commessa, stato e operatore. Rimuovere Tipo attività e Fatturabile dal form. Mostrare badge stato, trasferta, ticket, contatto, `needsReview` e richiesta rapportino pendente. Creazione e modifica usano `ActivityFormDialog`; cancellazione usa `deleteActivity` ed è visibile soltanto al proprietario.

- [ ] **Step 5: Adattare la pagina Ticket**

Sostituire il dialog locale di registrazione ore con `ActivityFormDialog` preconfigurato con `initialTicketId`, cliente e commessa del ticket. La lista ore del ticket usa `AppActivity`; titolo, durata e stato sostituiscono tipo attività e fatturabilità per riga.

- [ ] **Step 6: Delegare gli endpoint di compatibilità alla fonte Activity**

Le route `/api/tickets/[id]/time-entries` leggono Activity con `ticketId = id`; POST traduce il payload nuovo in `createActivity` e non accetta un `userId` diverso dalla sessione. PATCH/DELETE verificano che `Activity.ticketId` coincida con il ticket e chiamano le mutazioni Activity. `/api/time-entries` diventa un alias read-only di `GET /api/activities` finché i consumer sono migrati.

Rimuovere `src/lib/dal/ticket-time-entries.ts` soltanto dopo che `rg "ticket-time-entries" src` non restituisce import attivi.

- [ ] **Step 7: Eseguire test e lint**

Run: `npm test`

Expected: PASS.

Run: `npx eslint "src/app/(app)/attivita/page.tsx" "src/app/(app)/tickets/[id]/page.tsx" "src/app/api/tickets/[id]/time-entries/**/*.ts" src/lib/activity-entries.ts`

Expected: exit 0.

- [ ] **Step 8: Commit**

```bash
git add src/lib/activity-entries.ts tests/activity-entries.test.ts "src/app/(app)/attivita/page.tsx" "src/app/(app)/tickets/[id]/page.tsx" "src/app/api/tickets/[id]/time-entries/route.ts" "src/app/api/tickets/[id]/time-entries/[entryId]/route.ts" src/app/api/time-entries/route.ts src/lib/dal/ticket-time-entries.ts
git commit -m "refactor: use activities for ticket work logs"
```

---

### Task 7: Calendario unificato attività e assenze

**Files:**
- Create: `src/lib/calendar-events.ts`
- Create: `tests/calendar-events.test.ts`
- Replace: `src/app/(app)/calendario/page.tsx`

**Interfaces:**
- Consumes: `AppActivity`, `AppLeaveRequest`, `getActivities`, `getLeaveRequests`, `ActivityFormDialog`
- Produces: `buildCalendarEvents(activities, leaves): CalendarEvent[]`

- [ ] **Step 1: Scrivere il test fallente della fusione eventi**

```ts
import assert from 'node:assert/strict';
import test from 'node:test';
import { buildCalendarEvents } from '../src/lib/calendar-events';

test('mantiene insieme attività e assenze con tipi distinti', () => {
    const events = buildCalendarEvents(
        [{ id: 'activity-1', title: 'Intervento', startAt: '2026-09-22T07:00:00.000Z', endAt: '2026-09-22T08:00:00.000Z', status: 'planned', clientName: 'ACME', commessaName: 'Assistenza' }],
        [{ id: 'leave-1', type: 'ferie', status: 'approved', startDate: '2026-09-22', endDate: '2026-09-22', requestorFirstName: 'Mario', requestorLastName: 'Rossi' }]
    );
    assert.deepEqual(events.map(event => event.kind), ['activity', 'leave']);
});
```

- [ ] **Step 2: Verificare il fallimento e implementare l'adapter eventi**

Run: `npx tsx --test tests/calendar-events.test.ts`

Expected: FAIL per modulo mancante.

`CalendarEvent` è una discriminated union con `kind: 'activity' | 'leave'`; l'attività conserva `activityId`, orari, stato e testo cliente/commessa, l'assenza conserva il proprio intervallo giornaliero e tipo.

```ts
export type CalendarEvent =
    | {
        kind: 'activity';
        id: string;
        activityId: string;
        title: string;
        start: Date;
        end: Date;
        status: ActivityStatus;
        subtitle: string;
    }
    | {
        kind: 'leave';
        id: string;
        leaveId: string;
        title: string;
        start: Date;
        end: Date;
        leaveType: string;
    };
```

- [ ] **Step 3: Ricostruire la pagina Calendario**

Caricare in parallelo attività dell'intervallo visualizzato e assenze. Visualizzare gli eventi attività nelle celle del mese con colore per stato, ora, titolo e cliente/commessa; lasciare colori distinti alle assenze. Il filtro operatore compare soltanto per admin/manager. Il clic sul giorno apre `ActivityFormDialog` con data iniziale; il clic sull'attività apre dettagli e abilita la modifica soltanto se `activity.creatorId === user.id`.

- [ ] **Step 4: Verificare test e lint**

Run: `npm test`

Expected: PASS.

Run: `npx eslint src/lib/calendar-events.ts "src/app/(app)/calendario/page.tsx"`

Expected: exit 0.

- [ ] **Step 5: Commit**

```bash
git add src/lib/calendar-events.ts tests/calendar-events.test.ts "src/app/(app)/calendario/page.tsx"
git commit -m "feat: show activities in shared calendar"
```

---

### Task 8: Report e indicatori commessa derivati da Activity

**Files:**
- Create: `src/lib/activities/report.ts`
- Create: `tests/activity-report.test.ts`
- Replace: `src/app/(app)/report/page.tsx`
- Modify: `src/app/(app)/report/delta/page.tsx`
- Modify: `src/lib/dal/commesse.ts`
- Modify: `src/lib/dal/tickets.ts`

**Interfaces:**
- Consumes: `AppActivity[]`
- Produces: `getActivityReportTotals(entries): ActivityReportTotals`
- Produces: `groupActivitiesByOperator`, `groupActivitiesByTicket`, `groupActivitiesByDay`

- [ ] **Step 1: Scrivere i test fallenti dei conteggi**

```ts
import assert from 'node:assert/strict';
import test from 'node:test';
import { getActivityReportTotals } from '../src/lib/activities/report';

test('conteggia tutti gli stati e usa la fatturabilità corrente della commessa', () => {
    const totals = getActivityReportTotals([
        { durationMinutes: 60, status: 'open', commessaBillable: true, travel: false },
        { durationMinutes: 90, status: 'planned', commessaBillable: false, travel: true },
        { durationMinutes: 30, status: 'closed', commessaBillable: true, travel: false },
    ]);
    assert.deepEqual(totals, {
        totalMinutes: 180,
        billableMinutes: 90,
        nonBillableMinutes: 90,
        travelCount: 1,
        activityCount: 3,
    });
});
```

- [ ] **Step 2: Verificare il fallimento e implementare le aggregazioni pure**

Run: `npx tsx --test tests/activity-report.test.ts`

Expected: FAIL per modulo mancante.

Le funzioni non filtrano per stato; convertono in ore soltanto al livello di presentazione e aggregano sempre `durationMinutes` per evitare errori decimali.

```ts
export interface ActivityReportTotals {
    totalMinutes: number;
    billableMinutes: number;
    nonBillableMinutes: number;
    travelCount: number;
    activityCount: number;
}
```

- [ ] **Step 3: Migrare Report e Delta Report**

Sostituire `getAllTicketTimeEntries` con `getActivities`, rimuovere Tipo attività da tabella e CSV, aggiungere filtri cliente, commessa, stato e operatore. La colonna fatturabile usa `commessaBillable`; le analisi per operatore, ticket e giorno usano le funzioni pure del report.

- [ ] **Step 4: Migrare le metriche commessa e ticket**

`getCommesse` e `getCommessaById` sommano `Activity.durationMinutes / 60` invece di `TimesheetEntry.hours`. Le risposte ticket ricavano `actualHours` dall'aggregazione Activity oppure mantengono il campo materializzato aggiornato dalle transazioni del Task 4; un test di coerenza deve verificare che la somma usata sia la stessa.

- [ ] **Step 5: Verificare test e lint**

Run: `npm test`

Expected: PASS.

Run: `npx eslint src/lib/activities/report.ts "src/app/(app)/report/**/*.tsx" src/lib/dal/commesse.ts src/lib/dal/tickets.ts`

Expected: exit 0.

- [ ] **Step 6: Commit**

```bash
git add src/lib/activities/report.ts tests/activity-report.test.ts "src/app/(app)/report/page.tsx" "src/app/(app)/report/delta/page.tsx" src/lib/dal/commesse.ts src/lib/dal/tickets.ts
git commit -m "refactor: report from canonical activities"
```

---

### Task 9: Runner di migrazione, dry-run e transizione controllata

**Files:**
- Create: `scripts/migrate-activities.ts`
- Create: `tests/activity-migration-runner.test.ts`
- Modify: `package.json`
- Modify: `README.md`

**Interfaces:**
- Consumes: `chooseLegacyCommessa`, `mapLegacyTimeEntry`, Prisma models
- Produces: `migrateActivities({ apply }): Promise<MigrationSummary>`
- Produces: comandi `npm run migrate:activities:dry` e `npm run migrate:activities:apply`

- [ ] **Step 1: Scrivere il test fallente del riepilogo idempotente**

Il contratto del riepilogo è:

```ts
export interface MigrationSummary {
    created: number;
    skipped: number;
    needsReview: number;
    failed: number;
    errors: Array<{ legacyId: string; message: string }>;
}
```

```ts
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
```

- [ ] **Step 2: Verificare il fallimento e implementare il runner**

Run: `npx tsx --test tests/activity-migration-runner.test.ts`

Expected: FAIL perché lo script non esiste.

Il runner:

1. legge tutte le commesse e risolve `clientId` tramite corrispondenza normalizzata univoca;
2. calcola `billable` soltanto quando i valori storici collegati sono uniformi, altrimenti usa `true`;
3. legge `TicketTimeEntry` con ticket e possibili candidati timesheet;
4. usa `legacyTimeEntryId` univoco per saltare record già migrati;
5. in `--dry-run` non esegue create/update;
6. in `--apply` usa transazioni a batch e non elimina dati storici;
7. stampa JSON con `created`, `skipped`, `needsReview`, `failed` e dettaglio degli errori.

Lo script esporta `summarizeMigration` senza avviare la migrazione durante i test; il punto di ingresso usa:

```ts
import { pathToFileURL } from 'node:url';

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    const apply = process.argv.includes('--apply');
    migrateActivities({ apply })
        .then(summary => console.log(JSON.stringify(summary, null, 2)))
        .catch(error => {
            console.error(error);
            process.exitCode = 1;
        });
}
```

- [ ] **Step 3: Aggiungere gli script npm**

```json
"migrate:activities:dry": "tsx --env-file=.env scripts/migrate-activities.ts --dry-run",
"migrate:activities:apply": "tsx --env-file=.env scripts/migrate-activities.ts --apply"
```

- [ ] **Step 4: Documentare la procedura operativa**

Nel README inserire l'ordine esatto:

```text
1. Eseguire la migration Prisma nell'ambiente target.
2. Eseguire npm run migrate:activities:dry e conservare il riepilogo.
3. Correggere configurazioni o dati segnalati come falliti.
4. Eseguire npm run migrate:activities:apply una sola volta.
5. Ripetere il dry-run: tutte le righe già migrate devono risultare skipped.
6. Confrontare totali mensili legacy e Activity prima di abilitare le nuove pagine.
```

- [ ] **Step 5: Eseguire test e dry-run se il database è disponibile**

Run: `npm test`

Expected: PASS.

Run: `npm run migrate:activities:dry`

Expected: exit 0 con riepilogo JSON e nessuna scrittura. Se `DATABASE_URL` non è disponibile, registrare esplicitamente questa sola verifica come non eseguita senza sostituirla con dati inventati.

- [ ] **Step 6: Commit**

```bash
git add scripts/migrate-activities.ts tests/activity-migration-runner.test.ts package.json README.md
git commit -m "feat: add activity migration runner"
```

---

### Task 10: Verifica completa, knowledge graph e controllo requisiti

**Files:**
- Modify: `graphify-out/GRAPH_REPORT.md`
- Modify: altri file generati in `graphify-out/`

**Interfaces:**
- Consumes: tutti i task precedenti
- Produces: evidenza ripetibile di test, lint, build, schema e grafo aggiornato

- [ ] **Step 1: Verificare che non restino consumer della vecchia fonte nei moduli migrati**

Run: `rg -n "AppTicketTimeEntry|getAllTicketTimeEntries|activityType|createStandaloneActivity" "src/app/(app)/attivita" "src/app/(app)/calendario" "src/app/(app)/report" "src/app/(app)/tickets" src/lib/api.ts src/lib/dal`

Expected: nessuna occorrenza nei moduli migrati; le sole occorrenze ammesse sono documentazione o codice legacy esplicitamente isolato dal runtime.

- [ ] **Step 2: Eseguire la suite completa**

Run: `npm test`

Expected: tutti i test PASS, zero failure.

- [ ] **Step 3: Eseguire lint completo**

Run: `npm run lint`

Expected: exit 0, zero errori.

- [ ] **Step 4: Rigenerare Prisma e verificare il formato schema**

Run: `npx prisma format`

Expected: exit 0.

Run: `npx prisma generate`

Expected: exit 0.

- [ ] **Step 5: Eseguire build di produzione**

Run: `npm run build`

Expected: exit 0 e build Next.js completata.

- [ ] **Step 6: Aggiornare e verificare il knowledge graph**

Run: `graphify update .`

Expected: exit 0 e report aggiornato al commit corrente.

- [ ] **Step 7: Controllare i criteri di accettazione della specifica**

Rileggere i 14 criteri in `docs/superpowers/specs/2026-09-22-attivita-calendario-rapportini-design.md` e associare a ciascuno un test automatico o una verifica UI/API eseguita. Qualunque criterio privo di evidenza impedisce la dichiarazione di completamento.

- [ ] **Step 8: Commit finale del grafo e delle sole correzioni di verifica**

```bash
git add graphify-out
git commit -m "docs: refresh activity architecture graph"
```
