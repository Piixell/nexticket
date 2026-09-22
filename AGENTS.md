# AGENTS.md — NexTicket

## Stack & Version Gotchas

- **Next.js 16** (App Router), **React 19**, **TypeScript 5**
- **Turbopack** is the default dev server (`npm run dev`)
- **NextAuth v4** (`next-auth@4`), NOT Auth.js v5 (`@auth/nextjs`). JWT strategy, Credentials provider only.
- **Tailwind CSS v4** — no `tailwind.config.ts`. Config is CSS-first via `@import "tailwindcss"` in `src/app/globals.css`.
- **shadcn/ui "new-york" style**, NOT default. Components are at `@/components/ui`.
- **Prisma 7** with **Prisma Accelerate** — `DATABASE_URL` must be a `prisma+postgres://...` Accelerate string, not a raw PostgreSQL URL. See `src/lib/prisma.ts:6`.
- **Path alias**: `@/*` → `./src/*`

## Commands

```bash
npm run dev        # Turbopack dev server
npm run build      # Production build
npm run lint       # ESLint (eslint-config-next v16)
npm run start      # Production server

# Prisma (postinstall auto-runs `prisma generate`)
npx prisma generate     # Re-generate client (needed after schema changes)
npx prisma migrate dev   # Run migrations
npx prisma db seed      # Seed demo data (tsx prisma/seed.ts)
npx prisma studio       # DB GUI
```

## Architecture — The Three-Layer Data Flow

1. **DAL** (`src/lib/dal/`) — Server-only Prisma queries. 17 files, barrel-exported via `src/lib/dal/index.ts`. Each file defines its own `App*` interfaces (e.g., `AppTicket`, `AppCommessa`).
2. **API Routes** (`src/app/api/`) — Next.js Route Handlers. Thin wrappers: auth check via `auth()` from `@/lib/auth`, then delegate to DAL. Pattern: `src/app/api/tickets/route.ts:1`.
3. **Client API wrapper** (`src/lib/api.ts`) — Client-side fetch wrapper with GET deduplication (inflight cache). All hooks/components must use this layer to call the API, never DAL directly.

**DAL is server-only.** Do NOT import `src/lib/dal/*` in `"use client"` files.

## Auth

- `src/lib/auth.ts` exports `auth()` for **server-side** session access (Route Handlers, Server Components).
- Client components use `useSession()` from `next-auth/react`, wrapped by `AuthProvider` in root layout.
- Server `auth()` returns `session.user` with custom fields: `id`, `role`, `firstName`, `lastName`, `avatarUrl`, `teamId`, `clientId`. See `src/types/next-auth.d.ts`.
- **Middleware** (`src/middleware.ts`) guards all paths in `protectedPaths` array. Sends unauthenticated users to `/login?redirect=<originalPath>`.

## Roles

- `ADMIN`, `MANAGER`, `EMPLOYEE`, `CLIENT` — defined in `src/lib/types.ts:3` and Prisma enum `ProfileRole`.
- Most API routes do NOT enforce role checks; they should be added in the route handler as needed. DAL functions are role-agnostic.

## App Provider & Client State

- The `(app)/` route group uses `AppProvider` (`src/lib/context.tsx`) which provides `useApp()` with: `user`, `notifications`, `unreadCount`, `sidebarOpen`, notification CRUD, `signOut`.
- `AppProvider` requires `SessionProvider` (from `AuthProvider` in root layout) as ancestor.
- Notifications use Supabase Realtime via `useNotifications` hook with polling fallback.

## UI & Styling

- **Geist** fonts from `next/font/google` (`--font-geist-sans`, `--font-geist-mono`).
- CSS theme is navy-blue professional (`oklch` tokens) with `--radius: 0.625rem`. Dark mode supported via `.dark` class.
- `cn()` from `@/lib/utils` for class merging (clsx + tailwind-merge).
- `components.json` declares `rsc: true` — server components by default.
- Custom CSS utilities: `.glass`, `.animate-fade-in`, `.animate-slide-in`, `.shimmer`, `.animate-wiggle`, `.kanban-card-dragging`.

### Smart date and time inputs

- Prima di implementare un nuovo campo data, chiedere conferma all'utente sull'uso di `SmartDateInput`.
- Prima di implementare un nuovo campo orario, chiedere conferma all'utente sull'uso di `SmartQuarterTimeInput`.
- Non applicare automaticamente questi componenti a nuovi campi senza conferma esplicita.

## Ingestione email → ticket

- Indirizzo pubblico: `support@nexvia.cloud` (casella Arsys) che **inoltra** a `support@ticket.nexvia.cloud`, il cui MX punta a Resend. Il MX di root resta su Arsys: non va toccato.
- Webhook: `src/app/api/inbound/resend/route.ts`. **Rotta pubblica**, esclusa dal matcher del middleware. L'unica autenticazione è la firma Svix verificata in `src/lib/inbound/svix.ts`.
- Pipeline in `src/lib/inbound/`:
  - `types.ts` — `NormalizedInboundEmail`, il contratto provider-agnostico.
  - `resend.ts` — adapter: il webhook porta solo metadati, corpo e allegati si scaricano da `/emails/receiving/{id}`.
  - `process.ts` — logica: idempotenza, filtri anti-loop, risoluzione mittente, threading, creazione ticket/commento.
  - `text.ts` — pulizia HTML, taglio delle citazioni, estrazione `TKT-###`.
  - `bot.ts` — profilo di sistema (`isActive: false`) usato come `creatorId` per i mittenti non censiti.
- **Idempotenza**: tabella `inbound_emails`, unique su `message_id`. Righe `failed` o `processing` stantie vengono riprocessate.
- **Threading**: `[TKT-###]` in oggetto oppure `In-Reply-To`/`References` → commento invece di nuovo ticket. Le notifiche in uscita mettono il codice in oggetto proprio per questo.
- Cambiare provider = scrivere un nuovo adapter che produce `NormalizedInboundEmail`. `process.ts` non va toccato.

## Storage allegati

- **Supabase Storage**, bucket privato `ticket-attachments` (`src/lib/storage.ts`). Creazione: `npm run setup:storage`.
- Il download passa da signed URL a 1 ora esposte come `AppTicketAttachment.url`. Il campo `filePath` è la chiave di storage.
- I file storici con `filePath` che inizia per `/uploads/` sono legacy su filesystem: `url` li restituisce invariati.
- **Non scrivere allegati su `public/`**: il filesystem di Vercel è di sola lettura ed effimero.

## Supabase

- Used **only for Realtime** (WebSocket notifications). The database is NOT Supabase — it's Prisma + PostgreSQL.
- Supabase client in `src/lib/supabase/`.

## No Test Framework

- There is no test runner or test files in the project.

## Language

- All UI text, comments, error messages, and data are in **Italian**. Write new content in Italian.

## graphify Knowledge Graph

- `graphify-out/` contains a knowledge graph of the codebase.
- Before answering architecture questions, check `graphify-out/GRAPH_REPORT.md` or run `graphify query "<question>"`.
- After modifying code, run `graphify update .` to keep the graph current.
- See `.agents/rules/graphify.md` for full rules.
