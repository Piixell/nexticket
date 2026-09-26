# Commesse clienti, Task condivise e Gantt Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Consentire ai clienti di consultare le proprie commesse e collaborare sulle Task tramite commenti, con piano Gantt navigabile e dati interni protetti.

**Architecture:** Le API commesse producono DTO diversi per personale Nexvia e clienti, con filtro tenant deciso dalla sessione. Un nuovo modello `CommessaTask` governa piano, dipendenze, commenti e avanzamento; DAL e Route Handler applicano permessi e transazioni. Le pagine cliente usano componenti dedicati, mentre elenco Task e Gantt sono condivisi con la vista interna.

**Tech Stack:** Next.js 16, React 19, TypeScript 5, Prisma 7 con Accelerate/PostgreSQL, Tailwind 4, `tsx --test`, notifiche esistenti.

**Spec:** `docs/superpowers/specs/2026-09-26-commesse-clienti-task-gantt-design.md`

## Global Constraints

- Interfaccia, errori e commenti del codice in italiano.
- DAL server-only; pagine client chiamano soltanto `src/lib/api.ts`.
- `client` e `client_admin` leggono solo commesse con `clientId` della sessione e `needsReview = false`.
- Il DTO cliente non espone budget, tariffe, margini, costi, ore, assegnazioni o tecnici non designati.
- Tutti gli operatori Nexvia gestiscono Task e date; clienti leggono e commentano.
- Date Task con `SmartDateInput`; nessun nuovo campo orario.
- Gantt con zoom settimana/mese e apertura dettaglio, senza trascinamento né ricalcolo automatico.
- Nessuna libreria Gantt aggiuntiva nella prima versione: usare `date-fns`, componenti UI e CSS esistenti.

## Review Focus

1. `clientId` assente, manipolato o commessa `needsReview`: il cliente ottiene zero risultati o `404`; coperto nei Task 2 e 5.
2. Risposta apparentemente filtrata ma con proprietà interne residue, anche annidate: il DTO usa una lista esplicita di campi; coperto nel Task 2.
3. Due modifiche concorrenti alle Task: la media della commessa resta coerente; coperto nel Task 4.
4. Dipendenza ciclica o verso una Task cancellata/di altra commessa: mutazione rifiutata senza scritture parziali; coperto nei Task 3 e 4.
5. Notifica Task con risposta email: non crea un ticket tramite `support@ticket.nexvia.cloud`; coperto nel Task 5.

---

## Mappa dei file

- `prisma/schema.prisma` e nuova migration: descrizione pubblica, referenti, Task, dipendenze e commenti.
- `src/lib/commesse/client-view.ts`: DTO pubblico e regole pure di visibilità.
- `src/lib/commesse/task-domain.ts`: validazione, media, grafo delle dipendenze, rilevazione dei conflitti di date.
- `src/lib/dal/commesse.ts`: query commesse separate per pubblico/interno; gestione referenti.
- `src/lib/dal/commessa-tasks.ts`: lettura e mutazioni del piano, commenti, ricalcolo transazionale.
- `src/lib/authz.ts`: accesso a una commessa e permessi di modifica Task.
- `src/app/api/commesse/**`, `src/app/api/assignments/**`, `src/app/api/profiles/**`, `src/app/api/teams/**`, `src/app/api/clients/**`: autorizzazione, piano, commenti e proiezioni.
- `src/lib/api.ts`: wrapper tipizzati per le nuove Route Handler.
- `src/components/commesse/client-commesse-page.tsx`, `client-commessa-detail.tsx`: viste cliente.
- `src/components/commesse/task-panel.tsx`, `task-form.tsx`, `task-gantt.tsx`, `task-comments.tsx`: interfaccia condivisa.
- `src/app/(app)/commesse/page.tsx`, `src/app/(app)/commesse/[id]/page.tsx`, `src/components/layout/sidebar.tsx`: ingresso basato sul ruolo.
- `tests/commessa-client-access.test.ts`, `tests/commessa-task-domain.test.ts`, `tests/commessa-task-schema.test.ts`, `tests/commessa-task-notifications.test.ts`: verifiche mirate.

### Task 1: Schema Prisma e migration additiva

**Files:** `prisma/schema.prisma`, `prisma/migrations/`, `tests/commessa-task-schema.test.ts`.

**Interfaces:** produce `CommessaTask`, `CommessaTaskDependency`, `CommessaTaskComment`, `Commessa.publicDescription`, `CommessaAssignment.isPublicContact` e gli enum `CommessaTaskStatus`, `TaskResponsibleParty`.

- [ ] **Step 1: Scrivere il test di contratto dello schema.** In `tests/commessa-task-schema.test.ts`, leggere `prisma/schema.prisma` e verificare la presenza dei tre modelli, dei due campi pubblici, di `deletedAt` su Task/commenti e della chiave composta sulle dipendenze. Usare il modello dei test in `tests/activity-schema.test.ts`:

  ```ts
  import assert from 'node:assert/strict';
  import { readFileSync } from 'node:fs';
  import test from 'node:test';
  const schema = readFileSync('prisma/schema.prisma', 'utf8');
  test('schema del piano condiviso', () => {
      assert.match(schema, /model CommessaTask \{/);
      assert.match(schema, /model CommessaTaskDependency \{/);
      assert.match(schema, /model CommessaTaskComment \{/);
      assert.match(schema, /publicDescription\s+String\?/);
      assert.match(schema, /isPublicContact\s+Boolean/);
      assert.match(schema, /@@id\(\[predecessorId, successorId\]\)/);
  });
  ```

- [ ] **Step 2: Eseguire `npm test` e osservare il fallimento del nuovo test.**
- [ ] **Step 3: Aggiungere i modelli e le relazioni.** Usare date `@db.Date`, `progress Int @default(0)`, `sortOrder Int`, `deletedAt DateTime?`, FK verso `Commessa` e `Profile`, indici `(commessaId, sortOrder)` e `(commessaId, deletedAt)`. Le due relazioni della dipendenza puntano a `CommessaTask`; la coppia predecessore/successore è la PK. Gli enum hanno valori `todo`, `in_progress`, `waiting_client`, `blocked`, `done` e `nexvia`, `client`. L'assegnazione pubblica è `Boolean @default(false)`; `publicDescription` è facoltativa e parte `NULL`.

  ```prisma
  model CommessaTaskDependency {
    predecessorId String @map("predecessor_id")
    successorId   String @map("successor_id")
    predecessor   CommessaTask @relation("TaskPredecessors", fields: [predecessorId], references: [id], onDelete: Cascade)
    successor     CommessaTask @relation("TaskSuccessors", fields: [successorId], references: [id], onDelete: Cascade)
    @@id([predecessorId, successorId])
    @@map("commessa_task_dependencies")
  }
  ```
- [ ] **Step 4: Generare e applicare la migration in ambiente di sviluppo.** Eseguire `npx prisma migrate dev --name commessa_shared_tasks`, poi `npx prisma generate`, `npx prisma validate` e `npm test`. Controllare che la migration sia additiva e che i dati storici restino intatti.
- [ ] **Step 5: Committare schema, migration e test** con `feat: add shared commessa task schema`.

### Task 2: Autorizzazione e DTO pubblico delle commesse

**Files:** `src/lib/commesse/client-view.ts`, `src/lib/authz.ts`, `src/lib/dal/commesse.ts`, `src/app/api/commesse/route.ts`, `src/app/api/commesse/[id]/route.ts`, `src/app/api/commesse/[id]/assignments/route.ts`, `src/app/api/commesse/[id]/timesheet/route.ts`, `src/app/api/assignments/route.ts`, `src/app/api/assignments/[id]/route.ts`, `src/app/api/profiles/route.ts`, `src/app/api/profiles/[id]/route.ts`, `src/app/api/teams/route.ts`, `src/app/api/teams/[id]/route.ts`, `src/app/api/clients/route.ts`, `src/app/api/clients/[id]/route.ts`, `src/app/(app)/utenti/page.tsx`, `tests/commessa-client-access.test.ts`.

**Interfaces:** `canReadCommessa(commessaId, actor): Promise<boolean>`, `canManageCommessa(role): boolean`, `clientCommessaWhere(clientId): Prisma.CommessaWhereInput`, `presentCommessaToClient(row): AppClientCommessa`, `AppClientCommessa` con `id`, `code`, `name`, `description`, `startDate`, `endDate`, `status`, `progress`, `referents: string[]`, `listClientCommesse(clientId)`, `getClientCommessaById(id, clientId)`.

- [ ] **Step 1: Testare scoping e proiezione.** Nel test puro verificare che `clientCommessaWhere('cliente-a')` imponga esattamente `clientId` e `needsReview: false`; `presentCommessaToClient()` restituisca solo i campi pubblici anche se l'input contiene `hourlyRate`, `marginExpected`, `assignments` e `teamId`.

  ```ts
  assert.deepEqual(clientCommessaWhere('cliente-a'), {
      clientId: 'cliente-a', needsReview: false,
  });
  const output = presentCommessaToClient({
      id: 'commessa-a', code: 'COM-2026-001', name: 'Portale',
      publicDescription: 'Nuovo portale', startDate: '2026-10-01',
      endDate: '2026-11-01', status: 'active', progress: 25,
      referents: ['Mario Rossi'], hourlyRate: 90, marginExpected: 30,
      assignments: [{ userId: 'tecnico-segreto' }], teamId: 'team-interno',
  });
  assert.deepEqual(Object.keys(output).sort(), [
      'code', 'description', 'endDate', 'id', 'name', 'progress',
      'referents', 'startDate', 'status',
  ]);
  ```

- [ ] **Step 2: Eseguire il test e verificarne il fallimento.**
- [ ] **Step 3: Implementare query e DTO con `select` Prisma esplicito.** La query cliente seleziona solo `id`, `code`, `name`, `publicDescription`, `startDate`, `endDate`, `status`, `progress` e `assignments` filtrate da `isPublicContact = true` con `user` interno attivo. Non chiamare `getCommesse()` interno per poi togliere proprietà. `canReadCommessa` usa `findFirst` con `id`, `clientId`, `needsReview: false` per i ruoli cliente e consente i ruoli interni. Estendere `CommessaInput` e il DAL interno per salvare `publicDescription` solo da admin/manager.

  ```ts
  const rows = await prisma.commessa.findMany({
      where: clientCommessaWhere(clientId),
      select: {
          id: true, code: true, name: true, publicDescription: true,
          startDate: true, endDate: true, status: true, progress: true,
          assignments: {
              where: { isPublicContact: true, user: { isActive: true, role: { in: ['admin', 'manager', 'employee'] } } },
              select: { user: { select: { firstName: true, lastName: true } } },
          },
      },
  });
  ```
- [ ] **Step 4: Chiudere le Route Handler.** GET elenco/dettaglio sceglie la query in base al ruolo; POST/PATCH/DELETE commessa richiedono admin/manager. Le risposte per ID altrui sono `404`. Endpoint timesheet e assegnazioni richiedono ruolo interno, comprese le scritture globali. `GET /api/profiles` per `client_admin` restituisce solo profili del proprio cliente con campi necessari alla pagina Utenti; `client` non riceve l'elenco. `GET /api/teams` è interno; `GET /api/clients` per `client_admin` restituisce solo l'azienda della sessione. Le Route Handler di dettaglio applicano gli stessi filtri per ID. Nella pagina Utenti, `client_admin` non chiama `/api/teams` e usa la risposta limitata di profili/clienti, così la gestione dei propri utenti continua a funzionare al termine di questo Task.

  ```ts
  if (isClientRole(session.user.role)) {
      if (!session.user.clientId) return NextResponse.json([]);
      return NextResponse.json(await listClientCommesse(session.user.clientId));
  }
  if (!isInternalRole(session.user.role)) {
      return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
  }
  return NextResponse.json(await getCommesse(status));
  ```
- [ ] **Step 5: Verificare `npm test`, `npm run lint` e il comportamento con due sessioni cliente diverse.** Richiedere GET lista/dettaglio/assegnazioni/timesheet e tentare POST/PATCH/DELETE; attesi `404` sugli ID altrui e `403` sulle scritture. Verificare il caso `clientId = null`.
- [ ] **Step 6: Committare** con `fix: scope commesse and internal data by role`.

### Task 3: Regole Task e dipendenze

**Files:** `src/lib/commesse/task-domain.ts`, `tests/commessa-task-domain.test.ts`.

**Interfaces:** `TaskInput` con `title`, `description?`, `startDate`, `endDate`, `status`, `progress`, `responsibleParty`, `predecessorIds`; `normalizeTaskInput(input)`, `averageTaskProgress(progresses)`, `wouldCreateCycle(edges, predecessorId, successorId)`, `findDateConflicts(tasks, edges)`.

- [ ] **Step 1: Scrivere test di dominio** per titolo vuoto, date invertite, percentuale fuori 0–100, `done` con meno del 100%, 100% che imposta `done`, media di `[0, 50, 100]` pari a `50`, media vuota pari a `0`, auto-dipendenza, ciclo A→B→C→A e conflitto fra data finale del predecessore e data iniziale del successore.

  ```ts
  assert.equal(averageTaskProgress([0, 50, 100]), 50);
  assert.equal(wouldCreateCycle([['a', 'b'], ['b', 'c']], 'c', 'a'), true);
  assert.throws(() => normalizeTaskInput({
      title: 'Analisi', startDate: '2026-10-04', endDate: '2026-10-03',
      progress: 20, status: 'in_progress', responsibleParty: 'nexvia',
  }), /data/i);
  ```

- [ ] **Step 2: Eseguire `npm test` e osservare i fallimenti.**
- [ ] **Step 3: Implementare le funzioni pure.** Validare date calendario reali in formato `YYYY-MM-DD`, titolo non vuoto e massimo 200 caratteri, descrizione massimo 5000, percentuale intera 0–100 e parte responsabile ammessa. Normalizzare `progress = 100` a `done`; se lo stato è `done`, imporre 100. Il grafo usa una visita DFS/BFS dal successore per rilevare il ritorno al predecessore; `findDateConflicts` restituisce le coppie sovrapposte, senza modificare le date.

  ```ts
  export function averageTaskProgress(values: number[]): number {
      if (values.length === 0) return 0;
      return Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);
  }
  export function wouldCreateCycle(edges: Array<[string, string]>, from: string, to: string): boolean {
      if (from === to) return true;
      const outgoing = new Map<string, string[]>();
      for (const [a, b] of edges) outgoing.set(a, [...(outgoing.get(a) ?? []), b]);
      const pending = [to];
      const seen = new Set<string>();
      while (pending.length) {
          const current = pending.pop()!;
          if (current === from) return true;
          if (seen.has(current)) continue;
          seen.add(current);
          pending.push(...(outgoing.get(current) ?? []));
      }
      return false;
  }
  ```
- [ ] **Step 4: Rieseguire `npm test`, `npm run lint` e committare** con `feat: validate shared task plans`.

### Task 4: DAL e API del piano, avanzamento transazionale

**Files:** `src/lib/dal/commessa-tasks.ts`, `src/lib/authz.ts`, `src/app/api/commesse/[id]/tasks/route.ts`, `src/app/api/commesse/[id]/tasks/[taskId]/route.ts`, `src/app/api/commesse/[id]/tasks/[taskId]/restore/route.ts`, `src/lib/dal/commesse.ts`, `src/app/api/commesse/[id]/route.ts`, `src/lib/api.ts`, `tests/commessa-task-domain.test.ts`.

**Interfaces:** `AppCommessaTask` con `id`, `commessaId`, `title`, `description`, `startDate`, `endDate`, `status`, `progress`, `responsibleParty`, `sortOrder`, `predecessorIds: string[]`; `listCommessaTasks(commessaId, actor): Promise<AppCommessaTask[]>`, `createCommessaTask(commessaId, actor, input)`, `updateCommessaTask(commessaId, taskId, actor, input)`, `deleteCommessaTask(commessaId, taskId, actor)`, `restoreCommessaTask(commessaId, taskId, actor)`. Client wrapper: `getCommessaTasks`, `createCommessaTask`, `updateCommessaTask`, `deleteCommessaTask`, `restoreCommessaTask`.

- [ ] **Step 1: Aggiungere test dei permessi e del ricalcolo**: `client` può leggere solo con `clientId` coincidente, nessun cliente può mutare; employee può mutare; Task cancellate non contribuiscono alla media; la prima Task sostituisce il progress storico. Testare che un ID Task di altra commessa produca `404` e che una dipendenza verso Task cancellata sia rifiutata.
- [ ] **Step 2: Eseguire il test e osservarne il fallimento.**
- [ ] **Step 3: Implementare il DAL.** Filtrare Task e dipendenze per `commessaId` e `deletedAt: null`. Le scritture usano transazione `Serializable` con retry limitato su errore Prisma `P2034`; dentro la transazione verificare commessa e dipendenze, scrivere la Task, leggere le percentuali delle Task attive e aggiornare `Commessa.progress`. Non fare chiamate di rete dentro la transazione. La modifica delle dipendenze sostituisce in modo atomico le relazioni della Task, poi verifica il grafo completo. La cancellazione è logica e porta la media a `0` quando non restano Task. Il ripristino verifica nuovamente il grafo e ricalcola la media prima del commit.

  ```ts
  await prisma.$transaction(async tx => {
      const task = await tx.commessaTask.update({
          where: { id: taskId, commessaId, deletedAt: null }, data,
      });
      const rows = await tx.commessaTask.findMany({
          where: { commessaId, deletedAt: null }, select: { progress: true },
      });
      await tx.commessa.update({
          where: { id: commessaId },
          data: { progress: averageTaskProgress(rows.map(row => row.progress)) },
      });
      return task;
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  ```

- [ ] **Step 4: Aggiungere le Route Handler** per GET/POST lista, PATCH/DELETE dettaglio e POST ripristino. Risposte `401`, `403`, `404`, `400` coerenti con la specifica; la sessione determina l'attore e il body non può decidere `commessaId`, `creatorId` o ruolo. Un PATCH commessa che contiene `progress` fallisce se esistono Task attive. `src/lib/api.ts` espone wrapper tipizzati.

  ```ts
  const actor = session.user;
  const { id: commessaId } = await params;
  if (!(await canReadCommessa(commessaId, actor))) {
      return NextResponse.json({ error: 'Commessa non trovata' }, { status: 404 });
  }
  if (!isInternalRole(actor.role)) {
      return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
  }
  return NextResponse.json(await createCommessaTask(commessaId, actor, await request.json()), { status: 201 });
  ```
- [ ] **Step 5: Verificare `npm test`, `npm run lint`, `npm run build` e una prova con due aggiornamenti simultanei.** Al termine, la percentuale persistita deve coincidere con la media delle Task attive. Consultare la [documentazione ufficiale Prisma sulle transazioni v7](https://docs.prisma.io/docs/orm/v7/prisma-client/queries/transactions) per l'API disponibile nella versione installata.
- [ ] **Step 6: Committare** con `feat: add shared task planning API`.

### Task 5: Commenti, referenti e notifiche

**Files:** `src/lib/dal/commessa-tasks.ts`, `src/lib/dal/commesse.ts`, `src/lib/dal/notifications.ts`, `src/lib/commesse/client-view.ts`, `src/app/api/commesse/[id]/tasks/[taskId]/comments/route.ts`, `src/app/api/commesse/[id]/tasks/[taskId]/comments/[commentId]/route.ts`, `src/app/api/commesse/[id]/assignments/route.ts`, `src/app/api/assignments/[id]/public-contact/route.ts`, `src/lib/commesse/task-notifications.ts`, `src/lib/api.ts`, `src/lib/email.ts`, `tests/commessa-task-notifications.test.ts`.

**Interfaces:** `listTaskComments`, `addTaskComment`, `hideTaskComment`, `setPublicReferent(assignmentId, enabled, actor)`, `clientAuthorLabel(author: { firstName: string; lastName: string; isPublicContact: boolean }): string`, `taskCommentRecipients(authorRole: string, authorId: string, referentIds: string[], clientUserIds: string[], fallbackManagerIds: string[]): string[]`.

- [ ] **Step 1: Testare i destinatari e la privacy.** Cliente autore → referenti attivi, fallback admin/manager; autore Nexvia → utenti cliente attivi; deduplicare ed escludere autore. Verificare che il payload notifica non contenga il corpo del commento, che il link punti alla Task e che `Reply-To` non sia `support@ticket.nexvia.cloud`. Testare visibilità dei nomi: tecnico non designato → `Nexvia` nel DTO cliente.

  ```ts
  assert.deepEqual(taskCommentRecipients('client', 'u1', ['u2', 'u2'], ['u3'], ['u4']), ['u2']);
  assert.equal(clientAuthorLabel({ firstName: 'Mario', lastName: 'Rossi', isPublicContact: false }), 'Nexvia');
  ```

- [ ] **Step 2: Eseguire i test e verificarne il fallimento.**
- [ ] **Step 3: Implementare commenti e referenti.** Commenti limitati a Task attive di commesse visibili, autore dalla sessione, contenuto non vuoto e massimo 5000 caratteri, cancellazione logica solo da autore o admin/manager. La marcatura del referente è possibile solo per assegnazioni a profili interni della stessa commessa, da admin/manager. Il DTO cliente espone solo nome dei referenti, senza dati assegnazione.
- [ ] **Step 4: Notificare dopo il commit del commento.** Usare `createNotificationSafe` con `comment_added`, messaggio generico, link costruito come `/commesse/${commessa.id}?task=${task.id}` e `metadata` non sensibili. Conservare le preferenze email esistenti. In `src/lib/dal/notifications.ts`, passare `notification_origin` a `sendNotificationEmail`; in `src/lib/email.ts`, per origine `commessa_task` impostare `Reply-To: noreply@nexvia.cloud` e un mittente che non inoltri alla casella di ingestione ticket. La notifica fallita non annulla il commento.

  ```ts
  const recipients = taskCommentRecipients(
      author.role, author.id, referentIds, clientUserIds, fallbackManagerIds
  );
  await Promise.all(recipients.map(userId => createNotificationSafe({
      userId, type: 'comment_added', title: `Nuovo commento sulla Task ${task.title}`,
      message: `C'è un nuovo commento nella commessa ${commessa.code}.`,
      link: `/commesse/${commessa.id}?task=${task.id}`,
      metadata: { commessa_id: commessa.id, task_id: task.id, notification_origin: 'commessa_task' },
  })));
  ```
- [ ] **Step 5: Esporre GET/POST commenti, DELETE logico e gestione referenti; aggiungere wrapper in `src/lib/api.ts`.** Verificare `npm test`, `npm run lint` e il caso commento su Task di altro cliente.
- [ ] **Step 6: Committare** con `feat: add shared task comments and notifications`.

### Task 6: Viste cliente, Task e Gantt

**Files:** `src/components/commesse/client-commesse-page.tsx`, `src/components/commesse/client-commessa-detail.tsx`, `src/components/commesse/task-panel.tsx`, `src/components/commesse/task-form.tsx`, `src/components/commesse/task-gantt.tsx`, `src/components/commesse/task-comments.tsx`, `src/app/(app)/commesse/page.tsx`, `src/app/(app)/commesse/[id]/page.tsx`, `src/components/layout/sidebar.tsx`, `src/lib/api.ts`.

**Interfaces:** `<TaskPanel commessaId={id} canManage={['admin', 'manager', 'employee'].includes(user.role)} />`, `<TaskGantt tasks={tasks} dependencies={dependencies} onOpenTask={openTask} />`, `getClientCommesse()`, `getClientCommessaById(id)`.

- [ ] **Step 1: Introdurre wrapper API tipizzati e viste cliente.** La lista cliente usa solo `getClientCommesse`, ricerca/stato e riepilogo date/avanzamento; il dettaglio usa solo `getClientCommessaById` e `TaskPanel`. Il componente di pagina esistente diventa la vista interna e viene montato solo per ruoli Nexvia, evitando le attuali chiamate parallele a profili, team, assegnazioni e timesheet dal browser cliente. Rendere visibile `Commesse` nel menu a `client` e `client_admin`.

  ```tsx
  export default function CommessePage() {
      const { user } = useApp();
      if (!user) return null;
      return user.role === 'client' || user.role === 'client_admin'
          ? <ClientCommessePage />
          : <InternalCommessePage />;
  }
  ```
- [ ] **Step 2: Aggiungere `TaskPanel` e form.** Elenco ordinato, filtro per stato, apertura dettaglio, commenti, pulsanti di modifica solo per Nexvia e azione di ripristino dopo cancellazione. Leggere il parametro `task` nel dettaglio commessa e aprire la Task indicata solo se appartiene alla commessa visibile. La mutazione aggiorna elenco e Gantt dopo risposta positiva dell'API. Il form usa `SmartDateInput` per entrambe le date, `assertSmartFieldsValid`, stato, parte responsabile, percentuale e selezione dipendenze. Nella vista interna aggiungere campo `publicDescription` e selettore dei referenti sulla tab Risorse. Mostrare gli errori server in italiano.
- [ ] **Step 3: Implementare il Gantt senza libreria esterna.** Calcolare una scala giorno/settimana dal minimo inizio al massimo fine, barre percentuali e marcatori di progresso; zoom settimana/mese cambia la larghezza dei giorni, non i dati. Disegnare linee di dipendenza e indicatore dei conflitti calcolati da `findDateConflicts`; scrolling orizzontale, pulsanti precedente/successivo, focus da tastiera e clic su barra per aprire la Task. Su schermo stretto mantenere l'elenco Task come vista alternativa leggibile.

  ```tsx
  <button
      type="button"
      aria-label={`Apri Task ${task.title}`}
      onClick={() => onOpenTask(task.id)}
      className="absolute rounded bg-primary text-primary-foreground"
      style={{ left: `${offsetPercent}%`, width: `${durationPercent}%` }}
  >
      <span>{task.title}</span>
      <span>{task.progress}%</span>
  </button>
  ```
- [ ] **Step 4: Verificare i flussi condivisi fra ruoli.** Controllare che la pagina interna mantenga ticket, Risorse e Timesheet, che quella cliente non li richieda e che entrambe leggano le stesse Task e gli stessi commenti. Il link della notifica deve aprire la Task corretta anche dopo un refresh.
- [ ] **Step 5: Eseguire `npm run lint`, `npm run build` e prove manuali per admin, employee, client e client_admin.** Aprire una commessa, commentare, cambiare date nel form, fare zoom, verificare accessibilità da tastiera e assenza di richieste a endpoint interni nel pannello Network del cliente.
- [ ] **Step 6: Committare** con `feat: add shared task and gantt views`.

### Task 7: Verifica integrata e aggiornamento del grafo

**Files:** test dei Task 1–6 e `graphify-out/` se il comando aggiorna file tracciati.

**Interfaces:** nessuna nuova API; chiude i criteri di accettazione della specifica.

- [ ] **Step 1: Eseguire `npm test`, `npm run lint`, `npm run build` e `npx prisma validate`.** Registrare risultati e correggere solo difetti emersi.
- [ ] **Step 2: Provare con due aziende e quattro ruoli.** Matrice: GET elenco/dettaglio/Task/commenti, PATCH Task, POST commento, GET assegnazioni/timesheet/profili/team/clienti. Ispezionare JSON e traffico client per campi finanziari, ore e nomi tecnici non pubblici. Verificare referenti assenti, commessa senza `clientId`, `needsReview`, Task cancellata e URL diretto di altra azienda.
- [ ] **Step 3: Eseguire `graphify update .`** dopo le modifiche al codice e controllare `git status --short`; non includere output generati non pertinenti.
- [ ] **Step 4: Committare eventuali correzioni e documentare l'esito della verifica** nel riepilogo di consegna.
