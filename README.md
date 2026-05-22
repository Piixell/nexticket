# NexTicket

Piattaforma enterprise per la gestione di commesse, ticketing, timesheet e risorse.

## Panoramica

NexTicket è un'applicazione web full-stack progettata per team moderni che necessitano di gestire in un unico ambiente:

- **Anagrafica clienti** — gestione completa dei clienti con partita IVA, contatti e moduli associati
- **Commesse (progetti)** — monitoraggio budget (ore/euro), margini, tariffa oraria, stato avanzamento
- **Ticketing** — sistema di ticket con priorità, tag, ore stimate/effettive, allegati e commenti
- **Kanban Board** — board drag-and-drop con colonne configurabili, limiti WIP e checklist
- **Timesheet** — registrazione ore giornaliere con flusso di approvazione
- **Gestione ferie e permessi** — richieste di ferie, permessi, smart working e malattia
- **Dashboard KPI** — grafici interattivi con metriche di efficienza e top solvers
- **Notifiche real-time** — aggiornamenti istantanei via WebSocket (Supabase Realtime) ed email
- **Controllo accessi** — 5 ruoli: Admin, Manager, Employee, Client, Client Admin
- **Calendario, Report e Impostazioni** — vista calendario, reportistica e configurazione aziendale

## Stack Tecnologico

| Layer | Tecnologia |
|---|---|
| **Framework** | Next.js 16 (App Router) + React 19 |
| **Linguaggio** | TypeScript 5 |
| **Stile** | Tailwind CSS 4 + shadcn/ui (New York style) |
| **Database** | PostgreSQL via Prisma Accelerate |
| **ORM** | Prisma 7 |
| **Autenticazione** | NextAuth.js v4 (Credentials + JWT) |
| **Real-time** | Supabase Realtime (WebSocket) |
| **Email** | Nodemailer (SMTP) |
| **State management** | Zustand + TanStack React Query |
| **Grafici** | Recharts |
| **Calendario** | React Big Calendar |
| **Drag & Drop** | @hello-pangea/dnd |
| **Deployment** | Vercel |

## Prerequisiti

- Node.js 20+
- PostgreSQL (o Prisma Accelerate)
- Account Supabase (per le notifiche real-time)
- Account SMTP (es. Gmail) per l'invio email

## Installazione

```bash
# Clona il repository
git clone https://github.com/tuo-username/nexticket.git
cd nexticket

# Installa le dipendenze
npm install

# Configura le variabili d'ambiente
cp .env.example .env
# Modifica .env con le tue credenziali

# Genera il client Prisma
npx prisma generate

# Esegui le migrazioni del database
npx prisma migrate dev

# Popola il database con dati di esempio (opzionale)
npx prisma db seed

# Avvia il server di sviluppo
npm run dev
```

## Variabili d'Ambiente

Crea un file `.env` nella root del progetto:

```env
# Database (Prisma Accelerate)
DATABASE_URL=prisma+postgres://accelerate.prisma-data.net/?api_key=...

# NextAuth
AUTH_SECRET=your-secret-key

# Supabase (per real-time notifications)
NEXT_PUBLIC_SUPABASE_URL=https://tuoprogetto.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# SMTP (invio email)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
SMTP_FROM="NexTicket <noreply@tuodominio.it>"

# URL pubblica
NEXT_PUBLIC_APP_URL=https://tuo-dominio.it
```

## Script Disponibili

| Comando | Descrizione |
|---|---|
| `npm run dev` | Avvia il server di sviluppo con Turbopack |
| `npm run build` | Build di produzione |
| `npm run start` | Avvia il server di produzione |
| `npm run lint` | Esegui ESLint |
| `npx prisma generate` | Genera il client Prisma |
| `npx prisma migrate dev` | Esegui migrazioni database |
| `npx prisma db seed` | Popola il database con dati demo |
| `npx prisma studio` | Apri Prisma Studio (GUI database) |

## Struttura del Progetto

```
src/
├── app/
│   ├── (app)/                  # Rotte protette (dashboard, commesse, ticket, ...)
│   ├── api/                    # 47 endpoint REST (clients, tickets, timesheet, ...)
│   └── login/                  # Pagina di login
├── components/
│   ├── layout/                 # Sidebar, Topbar con notifiche
│   └── ui/                     # Componenti shadcn/ui
├── hooks/                      # Custom hooks (auth, notifiche, realtime)
├── lib/
│   ├── dal/                    # Data Access Layer (17 file, logica database)
│   ├── api.ts                  # Wrapper client-side per le API
│   ├── auth.ts                 # Configurazione NextAuth
│   ├── email.ts                # Servizio invio email (Nodemailer)
│   ├── context.tsx             # AppContext (utente, notifiche, sidebar)
│   └── supabase/               # Client Supabase browser/server
├── middleware.ts               # Guard autenticazione sulle rotte protette
└── types/                      # Tipi TypeScript estesi
prisma/
├── schema.prisma               # Schema database (23 modelli)
└── seed.ts                     # Seeder dati demo
```

## Ruoli e Permessi

| Ruolo | Descrizione | Accesso |
|---|---|---|
| **Admin** | Amministratore di sistema | Completo: utenti, impostazioni, prodotti, report |
| **Manager** | Responsabile di commessa | Dashboard, commesse, ticket, timesheet, clienti, report |
| **Employee** | Dipendente / consulente | Commesse assegnate, ticket, timesheet, ferie, calendario |
| **Client** | Cliente finale | Solo ticket propri e commesse associate |
| **Client Admin** | Amministratore cliente | Gestione utenti del proprio cliente + ticket |

## Modelli Database Principali

| Modello | Descrizione |
|---|---|
| `Profile` | Utenti con ruolo, team, dati anagrafici |
| `Client` | Clienti (ragione sociale, P.IVA, contatti) |
| `Commessa` | Progetti (codice, budget, tariffa, stato, avanzamento) |
| `Ticket` | Ticket (codice, priorità, stato, ore, tag, scadenza) |
| `TimesheetEntry` | Registrazioni ore con approvazione |
| `TicketTimeEntry` | Dettaglio ore per singolo ticket |
| `LeaveRequest` | Richieste ferie/permessi/smart working/malattia |
| `KanbanBoard/Column/Card` | Board Kanban con limiti WIP e checklist |
| `Notification` | Notifiche utente (8 tipologie) |
| `ActivityLog` | Log audit delle attività |
| `Team` | Team con manager e membri |
| `Product/Module` | Catalogo prodotti e moduli |
| `AppSettings` | Configurazione aziendale (ore target, tariffe, soglie) |
| `EmailLog` | Rate limiting invio email |
| `NotificationPreference` | Preferenze notifiche per utente e tipologia |

## Deployment

Il progetto è configurato per il deployment su **Vercel**:

```bash
# Installa Vercel CLI
npm i -g vercel

# Deploy
vercel
```

Configurazione in `vercel.json`:
- Funzioni API: 1024 MB di memoria, timeout 30 secondi
- Build automatica da branch principale

## Licenza

Proprietario — tutti i diritti riservati.
