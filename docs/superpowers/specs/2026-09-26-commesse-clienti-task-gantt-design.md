# Commesse clienti, Task condivise e Gantt — specifica

## Obiettivo e confini

Gli utenti `client` e `client_admin` vedono tutte e sole le commesse intestate alla propria azienda. La vista cliente mostra lo stato del progetto e le Task condivise con Nexvia, senza dati economici o operativi dei tecnici. Cliente e Nexvia discutono le Task tramite commenti; Nexvia mantiene la pianificazione. La prima versione offre un piano essenziale con Gantt navigabile, non le funzioni complete di Microsoft Project.

La funzionalità riguarda due parti consecutive: mettere in sicurezza la lettura delle commesse per il cliente, poi aggiungere Task, commenti, dipendenze e Gantt. Ogni parte deve essere verificabile prima della successiva.

## Accesso alle commesse e dati pubblici

- `client` e `client_admin` vedono nel menu `Commesse` e ricevono dall'API soltanto record con `commessa.clientId === session.user.clientId` e `needsReview === false`. Le commesse senza `clientId` non sono visibili al cliente.
- La ricerca di una commessa altrui tramite ID restituisce `404`. Una sessione assente riceve `401`. I filtri inviati dal browser non possono sostituire il `clientId` della sessione.
- La risposta pubblica è un tipo distinto da `AppCommessa`: codice, nome, descrizione pubblica, date di inizio e fine, stato, percentuale di avanzamento e nomi dei referenti Nexvia designati. Non contiene budget, tariffe, margini, costi, ore consumate, team, assegnazioni o identificativi dei tecnici non designati.
- Si introduce una `publicDescription` separata dalla descrizione interna esistente. Per le commesse pregresse parte vuota; admin e manager possono compilarla. Questo evita di pubblicare accidentalmente note interne già presenti in `description`.
- I referenti pubblici sono operatori Nexvia assegnati alla commessa e marcati esplicitamente come tali; la marcatura è gestita da admin e manager. Il cliente vede solo il loro nome, non ruolo operativo, ore assegnate o altri dati del profilo.
- La pagina cliente è dedicata e carica solo gli endpoint pubblici della commessa, delle Task e dei commenti. La pagina interna mantiene gli indicatori e le sezioni operative attuali.
- `POST`, `PATCH` e `DELETE` delle commesse richiedono admin o manager. Gli endpoint di assegnazioni e timesheet della commessa, e l'elenco globale delle assegnazioni, sono riservati ai ruoli interni; le relative scritture sono autorizzate sul server. L'audit degli endpoint di profili, team e clienti impedisce ai ruoli cliente di leggere dati di altri clienti o tecnici, preservando la gestione dei propri utenti per `client_admin` tramite risposte limitate alla propria azienda.

## Modello Task

`CommessaTask` è distinta da `Activity` (lavoro e ore consuntivate), dai ticket e dalle schede Kanban. Ogni Task ha `id`, `commessaId`, titolo, descrizione condivisa, data di inizio, data di fine, stato, percentuale da 0 a 100, ordine, parte responsabile (`Nexvia` o `Cliente`), autore, data di creazione e aggiornamento. Le date sono obbligatorie e l'inizio non supera la fine. Gli stati iniziali sono `Da fare`, `In corso`, `In attesa del cliente`, `Bloccata`, `Completata`. Lo stato `Completata` corrisponde sempre al 100%; impostare 100% porta la Task a `Completata`.

Tutte le Task del modulo sono condivise con il cliente: non esistono Task private nello stesso elenco. Il lavoro interno resta nelle Attività, nei ticket di sviluppo o nel Kanban. Ogni Task ha una conversazione composta da `CommessaTaskComment`, con autore e data; i commenti sono leggibili da tutti gli utenti autorizzati alla commessa. L'autore o admin/manager possono nascondere un commento tramite cancellazione logica. Nei commenti visibili al cliente, un autore Nexvia non designato come referente è mostrato come `Nexvia`; i referenti designati conservano il proprio nome.

Le dipendenze sono relazioni `fine → inizio` tra Task della stessa commessa. Il server rifiuta auto-dipendenze, duplicati e cicli. Una sovrapposizione delle date rispetto alla dipendenza viene segnalata nel form e nel Gantt; non sposta automaticamente le altre Task.

Tutti gli utenti Nexvia (`admin`, `manager`, `employee`) possono creare, modificare, riordinare e cancellare logicamente Task, gestire date, dipendenze, stato e avanzamento, e commentare. `client` e `client_admin` possono leggere e commentare solo le Task delle proprie commesse; non possono modificare il piano, nemmeno con chiamate API dirette. L'identità dell'autore deriva esclusivamente dalla sessione.

## Avanzamento della commessa

Per una commessa che contiene Task attive, `Commessa.progress` è la media aritmetica delle percentuali delle Task, arrotondata all'intero più vicino. Creazione, modifica, ripristino e cancellazione logica di una Task ricalcolano il valore nella stessa transazione della modifica. I record storici senza Task mantengono l'avanzamento corrente finché non viene creata la prima Task; se l'ultima Task viene rimossa, l'avanzamento diventa 0. Con Task presenti, l'API delle commesse non accetta un aggiornamento manuale di `progress`.

## Interfaccia

Nel dettaglio commessa compaiono elenco Task, filtri per stato, form Task e conversazione. Il form usa `SmartDateInput` per inizio e fine, come confermato dall'utente; non sono previsti nuovi campi orario. L'elenco resta fruibile da tastiera e su schermi stretti.

Il Gantt mostra barre temporali, percentuale di completamento, dipendenze e incongruenze tra date. Consente scorrimento orizzontale, zoom settimana/mese e apertura del dettaglio con clic o tastiera. Non prevede trascinamento o ridimensionamento delle barre: le date si modificano nel form Task. Non sono previsti ricalcolo automatico delle date, carichi risorsa, baseline o percorso critico.

## Commenti e notifiche

Dopo un nuovo commento, il sistema crea notifiche nell'app e invia email secondo le preferenze esistenti. Il messaggio contiene commessa, Task e link diretto, ma non il testo del commento. L'autore non riceve la propria notifica e i destinatari sono deduplicati.

- Commento cliente: notificare i referenti Nexvia designati; se non ce ne sono, admin e manager attivi.
- Commento Nexvia: notificare tutti gli utenti attivi `client` e `client_admin` dell'azienda intestataria.
- Il salvataggio del commento non viene annullato se il canale di notifica fallisce; l'errore viene registrato.

## Flusso tecnico e regole di errore

Schema Prisma e migrazione aggiungono la descrizione pubblica, la marcatura dei referenti, Task, commenti e dipendenze con indici su `commessaId` e ordinamento. Il DAL server-only esegue query con scoping e proiezioni separate per personale interno e cliente. Le Route Handler applicano autenticazione, autorizzazione e validazione, poi delegano al DAL. Le pagine client chiamano solo `src/lib/api.ts`.

Le operazioni su Task e commenti riusano una funzione di autorizzazione della commessa. `401` indica sessione assente, `403` operazione vietata al ruolo, `404` commessa o Task inesistente o di un altro cliente, `400` dati invalidi. Le mutazioni delle dipendenze verificano che entrambi gli estremi appartengano alla stessa commessa e che il grafo resti aciclico. Gli errori mostrati all'utente sono in italiano.

## Accettazione e verifica

1. Due aziende diverse non possono ottenere reciprocamente elenco, dettaglio, Task o commenti, anche conoscendo gli ID e chiamando le API direttamente.
2. Le risposte cliente e il traffico della pagina non includono budget, costi, ore, assegnazioni o profili dei tecnici non designati. `client_admin` conserva la gestione dei soli utenti della propria azienda.
3. Un cliente commenta una propria Task ma non può crearla, cambiarne date o avanzamento, né alterare autore e cliente nel payload.
4. Nexvia modifica Task e date con il form; il Gantt riflette la modifica dopo il salvataggio e segnala date in conflitto con una dipendenza.
5. Auto-dipendenze, cicli e collegamenti fra commesse sono rifiutati; gli aggiornamenti concorrenti non lasciano avanzamenti incoerenti.
6. La percentuale della commessa segue la media delle Task; le commesse pregresse senza Task conservano il dato precedente fino all'attivazione del piano.
7. Un commento produce notifiche ai destinatari previsti, rispetta le preferenze email e non include testo sensibile nel messaggio.
8. `npm test`, `npm run lint` e `npm run build` passano. Dopo modifiche al codice si esegue `graphify update .`.

## Fuori dalla prima versione

Importazione o esportazione Microsoft Project, sottoattività, milestone dedicate, trascinamento nel Gantt, pianificazione automatica, baseline, percorso critico, allocazione individuale delle risorse, allegati alle Task e commenti privati.
