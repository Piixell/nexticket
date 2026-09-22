# Ristrutturazione attività, calendario e predisposizione rapportini

**Data:** 22 settembre 2026
**Stato:** disegno approvato

## Obiettivo

Introdurre una sola entità `Activity` come fonte dati per attività operative, calendario e report. Ogni nuova attività appartiene all'utente autenticato, è associata obbligatoriamente a una commessa e compare immediatamente nel calendario senza sincronizzazioni duplicate.

La ristrutturazione comprende anche:

- configurazione delle commesse per fatturabilità e trasferte;
- associazione obbligatoria delle nuove commesse a un cliente anagrafico;
- elenco contatti per cliente;
- contatto opzionale sull'attività;
- predisposizione persistente delle richieste di rapportino, senza generazione o invio email in questa fase;
- migrazione conservativa delle registrazioni ore esistenti.

## Decisioni di dominio

- Tutte le attività contribuiscono ai report indipendentemente dallo stato.
- L'attività appartiene sempre all'utente che la crea. L'autore è ricavato dalla sessione e non è selezionabile dal form.
- Il collegamento a un ticket è facoltativo.
- Inizio e fine sono sulla stessa data e possono usare soltanto minuti `00`, `15`, `30` o `45`.
- La durata è il delta esatto tra inizio e fine, espresso in minuti, calcolato dal server e non modificabile dall'utente.
- Il campo Tipo attività viene eliminato.
- La fatturabilità è una proprietà della commessa, non dell'attività. I report classificano anche lo storico usando il valore corrente della commessa.
- Il calendario continua a mostrare ferie, permessi, smart working e malattie insieme alle attività.
- I dipendenti vedono soltanto le proprie attività. Amministratori e manager vedono tutte le attività e possono filtrare per operatore, ma non modificano né cancellano attività altrui.

## Modello dati

### Activity

`Activity` è la fonte canonica per calendario, report, ore consumate delle commesse e ore effettive dei ticket.

Campi logici:

- `id`;
- `creatorId`, relazione obbligatoria con `Profile` per i nuovi record;
- `commessaId`, obbligatorio per i nuovi record;
- `ticketId`, facoltativo;
- `contactId`, facoltativo;
- `title`, obbligatorio;
- `description`, facoltativo;
- `startAt` e `endAt`, memorizzati come istanti e interpretati in `Europe/Rome`;
- `durationMinutes`, intero positivo calcolato dal server;
- `travel`, booleano con valore iniziale `false`;
- `status`, enum `open`, `planned`, `in_progress`, `closed`;
- `needsReview`, riservato alle righe migrate incomplete o incompatibili;
- `createdAt` e `updatedAt`.

Il cliente non viene duplicato in `Activity`: è sempre ricavato dalla commessa. Le risposte API dell'attività espongono comunque `clientId`, nome cliente, codice e nome commessa per semplificare le interfacce.

Durante la transizione `commessaId` può rimanere nullo soltanto per record migrati con `needsReview = true`. Le API impediscono la creazione di nuove attività senza commessa e impediscono modifiche parziali a una riga incompleta finché non viene scelta una commessa valida.

Indici previsti:

- `creatorId, startAt`;
- `commessaId, startAt`;
- `ticketId`;
- `status, startAt`;
- `contactId`.

### Commessa

La commessa acquisisce:

- `allowsTravel`, booleano con valore iniziale `false`;
- `billable`, booleano con valore iniziale `true`;
- `needsReview`, per commesse storiche senza un cliente risolto.

Per tutte le nuove commesse `clientId` è obbligatorio e deve riferirsi a un cliente attivo. Il vecchio `clientName` può restare temporaneamente come dato denormalizzato di compatibilità, ma non è più un input indipendente: viene valorizzato dal cliente selezionato.

Una commessa storica senza cliente risolto resta consultabile, ma non è selezionabile per nuove attività finché non viene completata.

### ClientContact

Ogni cliente può avere più contatti. Il modello contiene:

- `id`;
- `clientId`;
- `name`, obbligatorio;
- `role`, facoltativo;
- `phone`, facoltativo;
- `email`, facoltativo e normalizzato;
- `isActive`;
- `createdAt` e `updatedAt`.

L'email master già presente su `Client` rimane separata. I contatti già usati dalle attività vengono disattivati invece di essere eliminati fisicamente, così lo storico resta leggibile.

### ActivityReportRequest

La richiesta di rapportino prepara il flusso futuro senza generare documenti o inviare email. Contiene:

- `id`;
- `activityId`;
- `contactId`, facoltativo;
- `requestedById`;
- `recipientNameSnapshot`, facoltativo;
- `recipientEmailSnapshot`, obbligatorio e normalizzato;
- `status`, inizialmente `to_prepare`;
- `sentAt`, facoltativo;
- `providerMessageId`, facoltativo;
- `errorMessage`, facoltativo;
- `createdAt` e `updatedAt`.

Il modello prevede gli stati futuri `to_prepare`, `ready`, `sent`, `failed` e `cancelled`, pur usando in questa fase soltanto `to_prepare`. Un indice univoco parziale su attività e indirizzo destinatario per le richieste `to_prepare` impedisce duplicati concorrenti e consente futuri reinvii dopo la chiusura della richiesta precedente.

## Regole di validazione

Le regole vengono centralizzate in funzioni di dominio riusabili dal form e dalle API. Il server resta l'autorità finale.

- `creatorId` proviene sempre dalla sessione; eventuali valori inviati dal client vengono ignorati.
- La commessa deve esistere, non richiedere revisione ed essere collegata a un cliente valido.
- Il cliente scelto nel form deve corrispondere al cliente della commessa.
- Il ticket facoltativo deve appartenere alla stessa commessa.
- Il contatto facoltativo deve essere attivo e appartenere al cliente della commessa.
- Inizio e fine devono cadere nella stessa data locale `Europe/Rome`.
- Entrambi gli orari devono cadere sui quarti d'ora.
- La fine deve essere successiva all'inizio.
- `durationMinutes` viene sempre ricalcolato da `startAt` ed `endAt`.
- `travel = true` è valido soltanto quando `Commessa.allowsTravel = true`.
- Se una modifica seleziona una commessa che non consente trasferte, `travel` viene azzerato e il server rifiuta payload incoerenti.
- Titolo, commessa, data, ora iniziale, ora finale e stato sono obbligatori.

Tutti gli errori mostrati all'utente sono in italiano.

## API e autorizzazione

### Attività

Le API attività supportano filtri per intervallo date, cliente, commessa, stato, ticket e operatore.

- Un dipendente riceve sempre un filtro server-side sul proprio `creatorId`, anche se prova a inviare un altro operatore nella query.
- Amministratori e manager possono leggere tutte le attività e filtrare per operatore.
- Creazione, modifica e cancellazione sono consentite soltanto al proprietario.
- Creazione e modifica dell'attività, insieme al ricalcolo delle ore del ticket collegato, avvengono in transazione.
- Gli endpoint delle registrazioni ore dei ticket vengono adattati a leggere e scrivere `Activity` con `ticketId`, preservando l'esperienza della pagina ticket.

### Contatti

Le API dei contatti sono annidate sotto il cliente e verificano il permesso gestionale già usato dall'anagrafica clienti. La lettura dei contatti attivi è disponibile al form attività per i clienti visibili all'utente.

### Richieste rapportino

Dopo il salvataggio dell'attività il client risolve il possibile destinatario:

1. email del contatto selezionato, se presente;
2. altrimenti email master del cliente;
3. altrimenti nessun destinatario.

La stessa risoluzione viene ripetuta e verificata dal server. Se esiste un indirizzo, il client propone la creazione del rapportino:

- dopo la creazione dell'attività;
- dopo una modifica che cambia il contatto destinatario, soltanto se non esiste già una richiesta equivalente `to_prepare`.

La conferma crea esclusivamente una `ActivityReportRequest`. Nessun template, PDF, allegato o invio email fa parte di questa fase.

## Interfacce

### Configurazione commesse

Il form commessa:

- rende obbligatorio il cliente dell'anagrafica;
- rimuove l'inserimento manuale indipendente del nome cliente;
- aggiunge i flag `Fatturabile` e `Prevede trasferte`;
- evidenzia le commesse storiche da completare.

### Anagrafica cliente

La scheda cliente aggiunge una sezione Contatti con elenco, creazione, modifica e disattivazione. Nome ed eventuale email sono visibili nel selettore dell'attività.

### Modulo attività

Il form, riutilizzato dalla pagina Attività e dal Calendario, segue questo ordine:

1. cliente obbligatorio;
2. commessa obbligatoria, filtrata per cliente;
3. ticket facoltativo, filtrato per commessa;
4. contatto facoltativo, filtrato per cliente;
5. data;
6. ora iniziale e finale con opzioni `00`, `15`, `30`, `45`;
7. durata calcolata e non modificabile;
8. flag trasferta, abilitato soltanto dalla commessa;
9. titolo;
10. descrizione;
11. stato.

La pagina Attività offre ricerca e filtri mensili per cliente, commessa e stato. Amministratori e manager hanno anche il filtro operatore. Le righe mostrano cliente, commessa, ticket, contatto, stato, trasferta, durata e stato dell'eventuale richiesta rapportino.

Le attività migrate con `needsReview` sono evidenziate e aprono direttamente il percorso di completamento. Nessun altro campo può essere salvato finché non viene scelta una commessa valida.

### Calendario

Il calendario usa gli stessi record `Activity`, senza copie o sincronizzazioni. Continua a caricare anche le assenze esistenti.

- Le attività sono colorate per stato e mostrano ora, titolo e cliente/commessa.
- Le assenze mantengono una rappresentazione distinta.
- Il clic su un giorno può aprire il form con la data precompilata.
- Il clic su un'attività apre il dettaglio; la modifica è disponibile soltanto al proprietario.
- I dipendenti vedono le proprie attività.
- Amministratori e manager vedono tutte le attività e hanno il filtro operatore.

### Report

Il report legge esclusivamente `Activity`.

- Tutti gli stati sono inclusi nei conteggi.
- La durata deriva da `durationMinutes`.
- La fatturabilità deriva dal valore corrente di `Commessa.billable`.
- Il Tipo attività scompare da schermate ed esportazioni.
- Restano le analisi per operatore, commessa, ticket e giorno.
- Si aggiungono filtri per cliente, commessa, stato e operatore.
- Le ore consumate e i costi della commessa vengono aggregati dalle attività, non dalle copie timesheet.
- Le ore effettive del ticket vengono aggregate dalle attività con lo stesso `ticketId`.

## Migrazione

La migrazione è conservativa e non elimina subito `ticket_time_entries` o `timesheet_entries`.

### Commesse

Per ogni commessa esistente:

1. usare il `clientId` già presente, se valido;
2. altrimenti cercare una corrispondenza univoca e normalizzata tra `clientName` e il nome del cliente;
3. se non esiste una sola corrispondenza, lasciare la commessa in stato `needsReview` e non renderla selezionabile per nuove attività;
4. inizializzare `allowsTravel = false`;
5. impostare `billable` dal valore storico quando tutte le registrazioni collegate concordano;
6. in presenza di valori misti o assenti, impostare `billable = true`.

### Attività

Ogni `TicketTimeEntry` produce al massimo una `Activity`.

- Se esiste un ticket, la commessa viene ricavata dal ticket.
- Per una registrazione autonoma, la commessa viene ricavata da una voce timesheet corrispondente in modo univoco per utente, data e durata.
- Le righe timesheet usate dall'attuale sincronizzazione non producono una seconda attività.
- Il titolo deriva prima dal titolo del ticket, poi da una sintesi della descrizione, infine da `Attività migrata`.
- Lo stato iniziale è `closed`.
- Trasferta è `false` e contatto è nullo.
- Se `endTime` manca, viene ricostruito da `startTime` e durata storica.
- La durata storica viene conservata in minuti senza arrotondamenti silenziosi.
- Orari non compatibili con i quarti d'ora, intervalli non validi o commesse irrisolte producono `needsReview = true`.

La migrazione registra un identificativo di origine o una chiave univoca equivalente per poter essere rieseguita senza duplicare attività. Produce inoltre un riepilogo con conteggio di righe migrate, saltate e da completare.

### Transizione e rollback

Dopo la migrazione:

- i nuovi flussi attività e ticket scrivono soltanto `Activity`;
- calendario, report, ore commessa e ore ticket leggono soltanto `Activity`;
- le vecchie tabelle restano disponibili temporaneamente per confronto e rollback;
- la loro rimozione è fuori dallo scopo di questa fase e richiederà una decisione separata dopo la verifica dei dati.

Il modulo timesheet storico resta disponibile, ma non è la fonte canonica per attività, calendario o report.

## Affidabilità e test

Il repository adotta `node:test` eseguito tramite `tsx` per le nuove funzioni di dominio. Viene aggiunto un comando `npm test` ripetibile.

I test automatici coprono almeno:

- calcolo durata e rifiuto di orari fuori dai quarti d'ora;
- rifiuto di intervalli invertiti, nulli, su date diverse o non validi in `Europe/Rome`;
- filtro server-side delle attività per ruolo;
- modifica e cancellazione consentite soltanto al proprietario;
- coerenza cliente/commessa/ticket/contatto;
- trasferta permessa o rifiutata in base alla commessa;
- risoluzione destinatario contatto, fallback email master e assenza destinatario;
- deduplicazione delle richieste `to_prepare`;
- conteggi report indipendenti dallo stato e fatturabilità derivata dalla commessa;
- trasformazione idempotente delle registrazioni storiche, inclusi i casi incompleti.

La verifica di consegna comprende:

- `npm test`;
- `npm run lint`;
- `npx prisma generate`;
- `npm run build`;
- controllo del riepilogo di migrazione su dati disponibili;
- `graphify update .`.

## Fuori ambito

- progettazione grafica o contenutistica del rapportino;
- generazione PDF o altri allegati;
- anteprima del rapportino;
- invio email effettivo;
- retry, monitoraggio operativo e controllo di consegna del provider email;
- eliminazione definitiva delle tabelle storiche;
- modifica completa del modulo timesheet.

## Criteri di accettazione

1. Una nuova attività non può essere salvata senza cliente coerente, commessa, titolo, stato, data e intervallo valido a quarti d'ora.
2. La durata mostrata e conteggiata coincide con il delta tra inizio e fine e non può essere alterata dal browser.
3. La trasferta può essere selezionata soltanto per una commessa abilitata.
4. Un'attività salvata compare nella pagina Attività, nel Calendario e nei Report leggendo lo stesso record.
5. Tutti gli stati contribuiscono ai conteggi del report.
6. La fatturabilità dell'attività segue il valore corrente della commessa.
7. Un ticket selezionato appartiene alla commessa dell'attività.
8. Un contatto selezionato appartiene al cliente della commessa.
9. Il prompt rapportino usa prima l'email del contatto e poi l'email master del cliente; non compare senza destinatario.
10. La conferma del prompt crea una sola richiesta `to_prepare` e non invia email.
11. I dipendenti non possono leggere attività altrui; admin e manager possono leggerle ma non modificarle.
12. Le assenze continuano a essere mostrate insieme alle attività nel calendario.
13. Ogni vecchia registrazione ore viene migrata una sola volta oppure compare esplicitamente nel riepilogo delle anomalie.
14. Nessun dato storico incompatibile viene eliminato o corretto silenziosamente.
