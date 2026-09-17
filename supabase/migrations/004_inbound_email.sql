-- 004_inbound_email.sql
-- Supporto ingestione email → ticket (Resend Inbound)
--
-- Allineata alle convenzioni reali del database:
--   • le chiavi primarie sono TEXT (gli uuid li genera Prisma lato client)
--   • i timestamp sono TIMESTAMP(3) senza fuso, default CURRENT_TIMESTAMP
--   • i tipi enum sono in PascalCase e vanno quotati
--   • RLS resta disattivata come sulle altre tabelle (Prisma si connette come
--     `prisma_application`, che non è owner: abilitarla bloccherebbe l'app).
--     L'accesso via PostgREST viene revocato esplicitamente.
--
-- Idempotente: può essere rieseguita senza errori.

-- ── Enum ──────────────────────────────────────────────────────────────────

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'TicketSource') THEN
        CREATE TYPE "TicketSource" AS ENUM ('web', 'email');
    END IF;
END$$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'InboundEmailStatus') THEN
        CREATE TYPE "InboundEmailStatus" AS ENUM (
            'processing',
            'ticket_created',
            'comment_added',
            'skipped',
            'failed'
        );
    END IF;
END$$;

-- ── Colonne su tickets ────────────────────────────────────────────────────

ALTER TABLE tickets
    ADD COLUMN IF NOT EXISTS source       "TicketSource" NOT NULL DEFAULT 'web',
    ADD COLUMN IF NOT EXISTS sender_email TEXT,
    ADD COLUMN IF NOT EXISTS sender_name  TEXT;

-- ── Tabella inbound_emails ────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS inbound_emails (
    id                TEXT PRIMARY KEY,
    provider          TEXT NOT NULL DEFAULT 'resend',
    provider_event_id TEXT,
    message_id        TEXT NOT NULL,
    from_email        TEXT NOT NULL,
    from_name         TEXT,
    to_email          TEXT,
    subject           TEXT,
    status            "InboundEmailStatus" NOT NULL DEFAULT 'processing',
    reason            TEXT,
    ticket_id         TEXT,
    comment_id        TEXT,
    received_at       TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    processed_at      TIMESTAMP(3)
);

-- L'unicità di message_id è la barriera di idempotenza dell'ingest.
CREATE UNIQUE INDEX IF NOT EXISTS inbound_emails_message_id_key
    ON inbound_emails (message_id);

CREATE UNIQUE INDEX IF NOT EXISTS inbound_emails_provider_event_id_key
    ON inbound_emails (provider_event_id);

CREATE INDEX IF NOT EXISTS inbound_emails_ticket_id_idx
    ON inbound_emails (ticket_id);

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'inbound_emails_ticket_id_fkey'
    ) THEN
        ALTER TABLE inbound_emails
            ADD CONSTRAINT inbound_emails_ticket_id_fkey
            FOREIGN KEY (ticket_id) REFERENCES tickets (id)
            ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END$$;

-- ── Permessi ──────────────────────────────────────────────────────────────

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'prisma_application') THEN
        GRANT SELECT, INSERT, UPDATE, DELETE ON inbound_emails TO prisma_application;
    END IF;

    -- Nessun accesso da PostgREST con le chiavi anon/authenticated.
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
        REVOKE ALL ON inbound_emails FROM anon;
    END IF;
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
        REVOKE ALL ON inbound_emails FROM authenticated;
    END IF;
END$$;
