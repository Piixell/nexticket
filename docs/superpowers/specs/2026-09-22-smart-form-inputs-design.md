# Smart form inputs — Design

## Obiettivo

Uniformare l'inserimento rapido di date e orari e la ricerca delle entità nei form di NexTicket. L'utente deve poter digitare valori abbreviati senza perdere la validazione esistente, mentre le API e il database devono continuare a ricevere i formati canonici attuali.

## Componenti condivisi

### `SmartDateInput`

Il componente mostra una data nel formato italiano `GG/MM/AAAA` e comunica al form il valore canonico `AAAA-MM-GG`. La normalizzazione avviene quando l'utente preme Tab o Invio oppure quando il campo perde il focus; durante la digitazione il testo non viene modificato.

Formati accettati, usando mese e anno correnti per le parti omesse:

| Testo inserito | Risultato con data corrente 22/09/2026 |
| --- | --- |
| `2` | `02/09/2026` |
| `22` | `22/09/2026` |
| `2209` | `22/09/2026` |
| `22092026` | `22/09/2026` |
| `2/9` | `02/09/2026` |
| `21/09` | `21/09/2026` |
| `2/9/2026` | `02/09/2026` |
| `02/09/2026` | `02/09/2026` |

Le forme compatte di tre, cinque, sei o sette cifre sono ambigue e vengono rifiutate. Il parser rifiuta inoltre date inesistenti, inclusi giorni non validi per il mese e anni bisestili non coerenti.

### `SmartQuarterTimeInput`

Il componente mostra e comunica al form un orario canonico `HH:mm`. La normalizzazione usa gli stessi eventi di `SmartDateInput` e mantiene il vincolo dei quarti d'ora.

| Testo inserito | Risultato |
| --- | --- |
| `8` | `08:00` |
| `08` | `08:00` |
| `815` | `08:15` |
| `0815` | `08:15` |
| `8:15` | `08:15` |

Sono validi soltanto minuti `00`, `15`, `30` e `45`. Valori come `0812`, ore maggiori di 23, valori negativi o forme incomplete non interpretabili vengono rifiutati senza arrotondamento.

### `EntityAutocomplete`

L'autocomplete creato per Cliente e Commessa viene generalizzato in un componente configurabile. Il componente:

- apre l'elenco al focus e durante la digitazione;
- filtra per corrispondenza parziale senza distinzione tra maiuscole, minuscole o accenti;
- può cercare in etichetta, descrizione e metadati aggiuntivi;
- supporta mouse, frecce, Invio ed Esc;
- restituisce un identificativo soltanto per una voce realmente selezionabile;
- consente ai form di azzerare le dipendenze quando cambia l'entità principale.

## Contratti e gestione degli errori

Le funzioni di parsing e ricerca sono pure e indipendenti dai componenti React. I componenti mantengono separati il testo visibile e il valore canonico.

Se la normalizzazione riesce, il testo viene sostituito con il formato completo e il valore canonico viene comunicato al form. Se fallisce, il testo digitato resta visibile, compare un errore specifico sotto il campo e il salvataggio viene impedito. Nessun valore non valido viene inviato alle API.

Non sono previste modifiche allo schema Prisma, alle API o ai formati persistiti.

## Perimetro di migrazione

Saranno migrati a `SmartDateInput`:

- data dell'attività;
- date di inizio e fine commessa nei form di creazione e modifica;
- data del timesheet;
- scadenza di sviluppo;
- scadenza ticket nei form di creazione e modifica.

Saranno migrati a `SmartQuarterTimeInput`:

- ora di inizio attività;
- ora di fine attività;
- ore viaggio.

Saranno migrati a `EntityAutocomplete` i campi di creazione e modifica che selezionano:

- cliente;
- commessa;
- prodotto;
- modulo;
- utente o persona assegnata;
- team;
- categoria.

Restano invariati i normali filtri testuali delle tabelle e i menu con insiemi chiusi di valori, come stato, priorità, ruolo e tipologia.

## Sequenza di implementazione

1. Estrarre parser, normalizzatori e filtro delle entità in moduli condivisi con test unitari.
2. Creare i tre componenti UI condivisi e relativi stati di errore/accessibilità.
3. Migrare il form attività, sostituendo l'autocomplete specifico esistente.
4. Migrare tutti gli altri campi data censiti.
5. Migrare le selezioni anagrafiche nei form restanti.
6. Aggiornare le istruzioni permanenti del progetto e il grafo Graphify.
7. Eseguire lint, TypeScript, suite completa e build di produzione.

## Strategia di test

I test dei parser copriranno:

- tutte le abbreviazioni data e ora approvate;
- uso deterministico di mese e anno forniti come data di riferimento;
- date impossibili e casi bisestili;
- forme compatte ambigue;
- orari fuori intervallo e minuti diversi dai quarti;
- normalizzazione soltanto su conferma o uscita dal campo.

I test dell'autocomplete copriranno ricerca parziale, maiuscole/minuscole, accenti, metadati e assenza di risultati. Le verifiche finali comprenderanno ESLint, TypeScript, tutti i test e la build di produzione.

## Convenzione per sviluppi futuri

Le istruzioni permanenti del repository specificheranno che, quando viene richiesto un nuovo campo data o orario, prima dell'implementazione occorre chiedere conferma all'utente sull'uso rispettivamente di `SmartDateInput` o `SmartQuarterTimeInput`. I componenti non devono essere applicati implicitamente a nuovi campi senza questa conferma.
