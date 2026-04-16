-- ============================================================
-- NEXTICKET - Schema Database Completo per Supabase
-- ============================================================
-- Eseguire questo file nell'SQL Editor di Supabase
-- oppure tramite migration: supabase db push
--
-- Ordine di esecuzione:
--   1. Extensions
--   2. Custom Types (Enums)
--   3. Utility Functions
--   4. Tables
--   5. Indexes
--   6. Row Level Security (RLS)
--   7. Triggers
--   8. Database Functions (RPC)
--   9. Storage Buckets
--  10. Seed Data (opzionale)
-- ============================================================


-- ============================================================
-- 1. EXTENSIONS
-- ============================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";      -- UUID v4
CREATE EXTENSION IF NOT EXISTS "pgcrypto";        -- bcrypt per hashing password
CREATE EXTENSION IF NOT EXISTS "pg_trgm";         -- Trigram index per ricerca full-text


-- ============================================================
-- 2. CUSTOM TYPES (ENUMS)
-- ============================================================

DO $$ BEGIN
  CREATE TYPE user_role AS ENUM ('admin', 'manager', 'employee', 'client');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE commessa_status AS ENUM ('active', 'completed', 'on_hold', 'cancelled');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE ticket_status AS ENUM ('open', 'in_progress', 'waiting', 'closed');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE ticket_priority AS ENUM ('low', 'medium', 'high', 'critical');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE leave_type AS ENUM ('ferie', 'permesso', 'smart_working', 'malattia');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE leave_status AS ENUM ('pending', 'approved', 'rejected');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE notification_type AS ENUM (
    'ticket_assigned',
    'ticket_updated',
    'leave_requested',
    'leave_approved',
    'leave_rejected',
    'budget_warning',
    'deadline_approaching',
    'comment_added'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;


-- ============================================================
-- 3. UTILITY FUNCTIONS
-- ============================================================

-- Funzione per aggiornare automaticamente updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Funzione per generare codici commessa auto-incrementali
CREATE OR REPLACE FUNCTION generate_commessa_code()
RETURNS TRIGGER AS $$
DECLARE
  current_year TEXT;
  next_seq INT;
BEGIN
  IF NEW.code IS NULL OR NEW.code = '' THEN
    current_year := TO_CHAR(NOW(), 'YYYY');
    SELECT COALESCE(MAX(
      CAST(SUBSTRING(code FROM 'COM-' || current_year || '-(\d+)') AS INT)
    ), 0) + 1
    INTO next_seq
    FROM commesse
    WHERE code LIKE 'COM-' || current_year || '-%';
    NEW.code := 'COM-' || current_year || '-' || LPAD(next_seq::TEXT, 3, '0');
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Funzione per generare codici ticket auto-incrementali
CREATE OR REPLACE FUNCTION generate_ticket_code()
RETURNS TRIGGER AS $$
DECLARE
  next_seq INT;
BEGIN
  IF NEW.code IS NULL OR NEW.code = '' THEN
    SELECT COALESCE(MAX(
      CAST(SUBSTRING(code FROM 'TKT-(\d+)') AS INT)
    ), 0) + 1
    INTO next_seq
    FROM tickets;
    NEW.code := 'TKT-' || LPAD(next_seq::TEXT, 3, '0');
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Funzione helper: ottenere il ruolo dell'utente corrente
CREATE OR REPLACE FUNCTION get_user_role()
RETURNS user_role AS $$
BEGIN
  RETURN (
    SELECT role FROM profiles
    WHERE id = auth.uid()
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Funzione helper: verificare se l'utente è admin
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN (
    SELECT role = 'admin' FROM profiles
    WHERE id = auth.uid()
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Funzione helper: verificare se l'utente è admin o manager
CREATE OR REPLACE FUNCTION is_admin_or_manager()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN (
    SELECT role IN ('admin', 'manager') FROM profiles
    WHERE id = auth.uid()
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Funzione helper: ottenere il team_id dell'utente corrente
CREATE OR REPLACE FUNCTION get_user_team_id()
RETURNS UUID AS $$
BEGIN
  RETURN (
    SELECT team_id FROM profiles
    WHERE id = auth.uid()
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Funzione helper: ottenere il client_id dell'utente corrente
CREATE OR REPLACE FUNCTION get_user_client_id()
RETURNS UUID AS $$
BEGIN
  RETURN (
    SELECT client_id FROM profiles
    WHERE id = auth.uid()
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- ============================================================
-- 4. TABLES
-- ============================================================

-- ----------------------------------------------------------
-- CLIENTS (Anagrafica Clienti)
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS clients (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name        TEXT NOT NULL,
  vat_number  TEXT,
  email       TEXT,
  phone       TEXT,
  address     TEXT,
  website     TEXT,
  notes       TEXT,
  is_active   BOOLEAN NOT NULL DEFAULT TRUE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE clients IS 'Anagrafica clienti/aziende. Ogni commessa può essere associata a un cliente.';
COMMENT ON COLUMN clients.vat_number IS 'Partita IVA o Codice Fiscale del cliente';


-- ----------------------------------------------------------
-- PROFILES (estende auth.users di Supabase)
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS profiles (
  id          UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email       TEXT UNIQUE NOT NULL,
  first_name  TEXT NOT NULL,
  last_name   TEXT NOT NULL,
  role        user_role NOT NULL DEFAULT 'employee',
  avatar_url  TEXT,
  phone       TEXT,
  position    TEXT,
  department  TEXT,
  is_active   BOOLEAN NOT NULL DEFAULT TRUE,
  team_id     UUID,
  client_id   UUID REFERENCES clients(id) ON DELETE SET NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE profiles IS 'Profili utente estesi. Si collega a auth.users tramite id.';
COMMENT ON COLUMN profiles.role IS 'Ruolo RBAC: admin, manager, employee, client';
COMMENT ON COLUMN profiles.client_id IS 'Per utenti con role=client, indica l\'azienda di appartenenza';


-- ----------------------------------------------------------
-- TEAMS
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS teams (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name        TEXT NOT NULL,
  description TEXT,
  color       TEXT NOT NULL DEFAULT '#3B82F6',
  manager_id  UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE teams IS 'Team di lavoro con manager assegnato';

-- Aggiungiamo la FK di profiles.team_id dopo la creazione di teams
ALTER TABLE profiles
  ADD CONSTRAINT fk_profiles_team
  FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE SET NULL;


-- ----------------------------------------------------------
-- COMMESSE (Progetti / Commesse)
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS commesse (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  code             TEXT UNIQUE NOT NULL,
  name             TEXT NOT NULL,
  client_name      TEXT NOT NULL,
  client_id        UUID REFERENCES clients(id) ON DELETE SET NULL,
  description      TEXT,
  budget_hours     NUMERIC(10,2) NOT NULL DEFAULT 0,
  budget_euro      NUMERIC(12,2) NOT NULL DEFAULT 0,
  hourly_rate      NUMERIC(8,2) NOT NULL DEFAULT 0,
  margin_expected  NUMERIC(5,2) NOT NULL DEFAULT 0,  -- percentuale
  start_date       DATE NOT NULL,
  end_date         DATE NOT NULL,
  status           commessa_status NOT NULL DEFAULT 'active',
  progress         NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
  team_id          UUID REFERENCES teams(id) ON DELETE SET NULL,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT chk_commesse_dates CHECK (end_date >= start_date),
  CONSTRAINT chk_commesse_budget CHECK (budget_hours >= 0 AND budget_euro >= 0)
);

COMMENT ON TABLE commesse IS 'Commesse/Progetti con budget, timeline e assegnamento team';
COMMENT ON COLUMN commesse.client_id IS 'Riferimento all\'azienda cliente associata alla commessa';


-- ----------------------------------------------------------
-- COMMESSA ASSIGNMENTS (assegnamento risorse)
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS commessa_assignments (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id         UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  commessa_id     UUID NOT NULL REFERENCES commesse(id) ON DELETE CASCADE,
  role            TEXT NOT NULL DEFAULT 'developer',
  hours_allocated NUMERIC(8,2) NOT NULL DEFAULT 0,
  start_date      DATE NOT NULL,
  end_date        DATE NOT NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT uq_assignment UNIQUE (user_id, commessa_id),
  CONSTRAINT chk_assignment_dates CHECK (end_date >= start_date)
);

COMMENT ON TABLE commessa_assignments IS 'Assegnamento risorse umane alle commesse con ruolo e ore allocate';


-- ----------------------------------------------------------
-- TICKETS
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS tickets (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  code            TEXT UNIQUE NOT NULL,
  title           TEXT NOT NULL,
  description     TEXT,
  status          ticket_status NOT NULL DEFAULT 'open',
  priority        ticket_priority NOT NULL DEFAULT 'medium',
  estimated_hours NUMERIC(8,2),
  actual_hours    NUMERIC(8,2) NOT NULL DEFAULT 0,
  due_date        DATE,
  tags            TEXT[] DEFAULT '{}',
  commessa_id     UUID REFERENCES commesse(id) ON DELETE CASCADE,
  assignee_id     UUID REFERENCES profiles(id) ON DELETE SET NULL,
  creator_id      UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE tickets IS 'Sistema di ticketing collegato alle commesse per tracciamento costi';


-- ----------------------------------------------------------
-- TICKET COMMENTS
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS ticket_comments (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  ticket_id   UUID NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
  author_id   UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  content     TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE ticket_comments IS 'Commenti sui ticket con threading';


-- ----------------------------------------------------------
-- TICKET ATTACHMENTS
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS ticket_attachments (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  ticket_id   UUID NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
  uploaded_by UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  file_name   TEXT NOT NULL,
  file_path   TEXT NOT NULL,  -- path nello storage Supabase
  file_size   INTEGER NOT NULL,
  mime_type   TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE ticket_attachments IS 'Allegati ai ticket salvati in Supabase Storage';


-- ----------------------------------------------------------
-- TIMESHEET ENTRIES
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS timesheet_entries (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  commessa_id UUID NOT NULL REFERENCES commesse(id) ON DELETE CASCADE,
  ticket_id   UUID REFERENCES tickets(id) ON DELETE SET NULL,
  date        DATE NOT NULL,
  hours       NUMERIC(4,2) NOT NULL CHECK (hours > 0 AND hours <= 24),
  description TEXT,
  billable    BOOLEAN NOT NULL DEFAULT TRUE,
  approved    BOOLEAN NOT NULL DEFAULT FALSE,
  approved_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  approved_at TIMESTAMPTZ,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE timesheet_entries IS 'Registrazione ore lavorate per commessa e task';


-- ----------------------------------------------------------
-- LEAVE REQUESTS (Ferie, Permessi, Smart Working, Malattia)
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS leave_requests (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  requestor_id  UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  approver_id   UUID REFERENCES profiles(id) ON DELETE SET NULL,
  type          leave_type NOT NULL,
  status        leave_status NOT NULL DEFAULT 'pending',
  start_date    DATE NOT NULL,
  end_date      DATE NOT NULL,
  notes         TEXT,
  rejection_reason TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT chk_leave_dates CHECK (end_date >= start_date)
);

COMMENT ON TABLE leave_requests IS 'Richieste ferie, permessi, smart working con workflow di approvazione';


-- ----------------------------------------------------------
-- KANBAN BOARDS
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS kanban_boards (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  commessa_id UUID UNIQUE NOT NULL REFERENCES commesse(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE kanban_boards IS 'Board Kanban collegata 1:1 ad ogni commessa';


-- ----------------------------------------------------------
-- KANBAN COLUMNS
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS kanban_columns (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  board_id    UUID NOT NULL REFERENCES kanban_boards(id) ON DELETE CASCADE,
  title       TEXT NOT NULL,
  "order"     INTEGER NOT NULL DEFAULT 0,
  color       TEXT NOT NULL DEFAULT '#6B7280',
  wip_limit   INTEGER,  -- Work In Progress limit (opzionale)
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE kanban_columns IS 'Colonne della board Kanban (To Do, In Progress, Review, Done)';


-- ----------------------------------------------------------
-- KANBAN CARDS
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS kanban_cards (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  column_id   UUID NOT NULL REFERENCES kanban_columns(id) ON DELETE CASCADE,
  ticket_id   UUID REFERENCES tickets(id) ON DELETE SET NULL,  -- collegamento opzionale a ticket
  assignee_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  title       TEXT NOT NULL,
  description TEXT,
  "order"     INTEGER NOT NULL DEFAULT 0,
  priority    ticket_priority NOT NULL DEFAULT 'medium',
  due_date    DATE,
  tags        TEXT[] DEFAULT '{}',
  checklist   JSONB DEFAULT '[]',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE kanban_cards IS 'Card Kanban con checklist, tag, priorità e collegamento a ticket';
COMMENT ON COLUMN kanban_cards.checklist IS 'Array JSON: [{"id":"..","text":"..","completed":true/false}]';


-- ----------------------------------------------------------
-- NOTIFICATIONS
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS notifications (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  type        notification_type NOT NULL,
  title       TEXT NOT NULL,
  message     TEXT NOT NULL,
  read        BOOLEAN NOT NULL DEFAULT FALSE,
  link        TEXT,
  metadata    JSONB DEFAULT '{}',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE notifications IS 'Notifiche in-app per ticket, scadenze, budget e ferie';


-- ----------------------------------------------------------
-- ACTIVITY LOG (Audit trail)
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS activity_log (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     UUID REFERENCES profiles(id) ON DELETE SET NULL,
  action      TEXT NOT NULL,                    -- 'create', 'update', 'delete', 'approve', 'reject'
  entity_type TEXT NOT NULL,                    -- 'ticket', 'commessa', 'timesheet', 'leave_request'
  entity_id   UUID NOT NULL,
  changes     JSONB DEFAULT '{}',               -- vecchi/nuovi valori
  ip_address  INET,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE activity_log IS 'Log di audit per tutte le operazioni CRUD importanti';


-- ----------------------------------------------------------
-- APP SETTINGS (configurazione globale)
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS app_settings (
  id                    UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_name          TEXT NOT NULL DEFAULT 'NexTicket Srl',
  company_vat           TEXT,
  company_email         TEXT,
  company_phone         TEXT,
  company_address       TEXT,
  daily_hours_target    NUMERIC(4,2) NOT NULL DEFAULT 8,
  weekly_hours_target   NUMERIC(5,2) NOT NULL DEFAULT 40,
  default_hourly_rate   NUMERIC(8,2) NOT NULL DEFAULT 80,
  budget_warning_threshold NUMERIC(5,2) NOT NULL DEFAULT 85,  -- percentuale
  annual_leave_days     INTEGER NOT NULL DEFAULT 26,
  fiscal_year_start     INTEGER NOT NULL DEFAULT 1,  -- mese (1 = Gennaio)
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE app_settings IS 'Configurazione globale applicazione (singleton)';


-- ============================================================
-- 5. INDEXES
-- ============================================================

-- Profiles
CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_team ON profiles(team_id);
CREATE INDEX IF NOT EXISTS idx_profiles_email_trgm ON profiles USING GIN (email gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_profiles_name_trgm ON profiles USING GIN (
  (first_name || ' ' || last_name) gin_trgm_ops
);

-- Commesse
CREATE INDEX IF NOT EXISTS idx_commesse_status ON commesse(status);
CREATE INDEX IF NOT EXISTS idx_commesse_team ON commesse(team_id);
CREATE INDEX IF NOT EXISTS idx_commesse_dates ON commesse(start_date, end_date);
CREATE INDEX IF NOT EXISTS idx_commesse_name_trgm ON commesse USING GIN (name gin_trgm_ops);

-- Tickets
CREATE INDEX IF NOT EXISTS idx_tickets_status ON tickets(status);
CREATE INDEX IF NOT EXISTS idx_tickets_priority ON tickets(priority);
CREATE INDEX IF NOT EXISTS idx_tickets_commessa ON tickets(commessa_id);
CREATE INDEX IF NOT EXISTS idx_tickets_assignee ON tickets(assignee_id);
CREATE INDEX IF NOT EXISTS idx_tickets_creator ON tickets(creator_id);
CREATE INDEX IF NOT EXISTS idx_tickets_due_date ON tickets(due_date);
CREATE INDEX IF NOT EXISTS idx_tickets_title_trgm ON tickets USING GIN (title gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_tickets_tags ON tickets USING GIN (tags);

-- Timesheet
CREATE INDEX IF NOT EXISTS idx_timesheet_user ON timesheet_entries(user_id);
CREATE INDEX IF NOT EXISTS idx_timesheet_commessa ON timesheet_entries(commessa_id);
CREATE INDEX IF NOT EXISTS idx_timesheet_date ON timesheet_entries(date);
CREATE INDEX IF NOT EXISTS idx_timesheet_user_date ON timesheet_entries(user_id, date);
CREATE INDEX IF NOT EXISTS idx_timesheet_approved ON timesheet_entries(approved);

-- Leave Requests
CREATE INDEX IF NOT EXISTS idx_leave_requestor ON leave_requests(requestor_id);
CREATE INDEX IF NOT EXISTS idx_leave_status ON leave_requests(status);
CREATE INDEX IF NOT EXISTS idx_leave_dates ON leave_requests(start_date, end_date);
CREATE INDEX IF NOT EXISTS idx_leave_type ON leave_requests(type);

-- Kanban
CREATE INDEX IF NOT EXISTS idx_kanban_boards_commessa ON kanban_boards(commessa_id);
CREATE INDEX IF NOT EXISTS idx_kanban_columns_board ON kanban_columns(board_id);
CREATE INDEX IF NOT EXISTS idx_kanban_columns_order ON kanban_columns(board_id, "order");
CREATE INDEX IF NOT EXISTS idx_kanban_cards_column ON kanban_cards(column_id);
CREATE INDEX IF NOT EXISTS idx_kanban_cards_order ON kanban_cards(column_id, "order");
CREATE INDEX IF NOT EXISTS idx_kanban_cards_assignee ON kanban_cards(assignee_id);

-- Notifications
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_read ON notifications(user_id, read);
CREATE INDEX IF NOT EXISTS idx_notifications_created ON notifications(created_at DESC);

-- Comments
CREATE INDEX IF NOT EXISTS idx_comments_ticket ON ticket_comments(ticket_id);

-- Attachments
CREATE INDEX IF NOT EXISTS idx_attachments_ticket ON ticket_attachments(ticket_id);

-- Assignments
CREATE INDEX IF NOT EXISTS idx_assignments_user ON commessa_assignments(user_id);
CREATE INDEX IF NOT EXISTS idx_assignments_commessa ON commessa_assignments(commessa_id);

-- Activity Log
CREATE INDEX IF NOT EXISTS idx_activity_user ON activity_log(user_id);
CREATE INDEX IF NOT EXISTS idx_activity_entity ON activity_log(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_activity_created ON activity_log(created_at DESC);


-- ============================================================
-- 6. ROW LEVEL SECURITY (RLS)
-- ============================================================

-- Abilitare RLS su tutte le tabelle
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE commesse ENABLE ROW LEVEL SECURITY;
ALTER TABLE commessa_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE ticket_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE ticket_attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE timesheet_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE leave_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE kanban_boards ENABLE ROW LEVEL SECURITY;
ALTER TABLE kanban_columns ENABLE ROW LEVEL SECURITY;
ALTER TABLE kanban_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_settings ENABLE ROW LEVEL SECURITY;


-- ---- PROFILES ----

-- Tutti possono leggere i profili attivi
CREATE POLICY "profiles_select_all"
  ON profiles FOR SELECT
  USING (is_active = TRUE OR auth.uid() = id OR is_admin());

-- L'utente può aggiornare il proprio profilo
CREATE POLICY "profiles_update_own"
  ON profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Solo admin può aggiornare qualsiasi profilo
CREATE POLICY "profiles_update_admin"
  ON profiles FOR UPDATE
  USING (is_admin());

-- Solo admin può inserire nuovi profili
CREATE POLICY "profiles_insert_admin"
  ON profiles FOR INSERT
  WITH CHECK (is_admin() OR auth.uid() = id);

-- Solo admin può eliminare profili
CREATE POLICY "profiles_delete_admin"
  ON profiles FOR DELETE
  USING (is_admin());


-- ---- TEAMS ----

CREATE POLICY "teams_select_all"
  ON teams FOR SELECT
  USING (TRUE);

CREATE POLICY "teams_modify_admin"
  ON teams FOR ALL
  USING (is_admin_or_manager());


-- ---- COMMESSE ----

-- Tutti vedono tutte le commesse (i client vedranno solo le proprie tramite la app)
CREATE POLICY "commesse_select_all"
  ON commesse FOR SELECT
  USING (TRUE);

-- Solo admin e manager possono creare/modificare/cancellare
CREATE POLICY "commesse_insert_admin_manager"
  ON commesse FOR INSERT
  WITH CHECK (is_admin_or_manager());

CREATE POLICY "commesse_update_admin_manager"
  ON commesse FOR UPDATE
  USING (is_admin_or_manager());

CREATE POLICY "commesse_delete_admin"
  ON commesse FOR DELETE
  USING (is_admin());


-- ---- COMMESSA ASSIGNMENTS ----

CREATE POLICY "assignments_select_all"
  ON commessa_assignments FOR SELECT
  USING (TRUE);

CREATE POLICY "assignments_modify_admin_manager"
  ON commessa_assignments FOR ALL
  USING (is_admin_or_manager());


-- ---- TICKETS ----

-- Tutti possono vedere i ticket, filtrato in base a permessi e cliente
CREATE POLICY "tickets_select_all"
  ON tickets FOR SELECT
  USING (
    -- 1. I creatori e assegnatari possono sempre leggere i propri ticket
    creator_id = auth.uid() OR assignee_id = auth.uid()
    OR
    -- 2. Admin, manager e dipendenti classici hanno accesso a tutti
    (SELECT role FROM profiles WHERE id = auth.uid()) IN ('admin', 'manager', 'employee')
    OR
    -- 3. I clienti visualizzano i ticket delle commesse associate alla loro azienda
    (
      (SELECT role FROM profiles WHERE id = auth.uid()) = 'client'
      AND commessa_id IN (
        SELECT id FROM commesse 
        WHERE client_id = get_user_client_id()
      )
    )
  );

-- Utenti autenticati possono creare ticket
CREATE POLICY "tickets_insert_authenticated"
  ON tickets FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL AND creator_id = auth.uid());

-- L'assignee, il creator, admin e manager possono aggiornare
CREATE POLICY "tickets_update"
  ON tickets FOR UPDATE
  USING (
    auth.uid() = assignee_id
    OR auth.uid() = creator_id
    OR is_admin_or_manager()
  );

-- Solo admin può eliminare ticket
CREATE POLICY "tickets_delete_admin"
  ON tickets FOR DELETE
  USING (is_admin());


-- ---- TICKET COMMENTS ----

CREATE POLICY "comments_select_all"
  ON ticket_comments FOR SELECT
  USING (TRUE);

CREATE POLICY "comments_insert_authenticated"
  ON ticket_comments FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL AND author_id = auth.uid());

CREATE POLICY "comments_update_own"
  ON ticket_comments FOR UPDATE
  USING (auth.uid() = author_id);

CREATE POLICY "comments_delete_own_or_admin"
  ON ticket_comments FOR DELETE
  USING (auth.uid() = author_id OR is_admin());


-- ---- TICKET ATTACHMENTS ----

CREATE POLICY "attachments_select_all"
  ON ticket_attachments FOR SELECT
  USING (TRUE);

CREATE POLICY "attachments_insert_authenticated"
  ON ticket_attachments FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "attachments_delete_own_or_admin"
  ON ticket_attachments FOR DELETE
  USING (auth.uid() = uploaded_by OR is_admin());


-- ---- TIMESHEET ENTRIES ----

-- L'utente vede le proprie, admin e manager vedono tutto
CREATE POLICY "timesheet_select"
  ON timesheet_entries FOR SELECT
  USING (
    auth.uid() = user_id
    OR is_admin_or_manager()
  );

-- L'utente può inserire le proprie ore
CREATE POLICY "timesheet_insert_own"
  ON timesheet_entries FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- L'utente può aggiornare le proprie non approvate, admin/manager possono aggiornare tutto
CREATE POLICY "timesheet_update"
  ON timesheet_entries FOR UPDATE
  USING (
    (auth.uid() = user_id AND approved = FALSE)
    OR is_admin_or_manager()
  );

-- L'utente può eliminare le proprie non approvate
CREATE POLICY "timesheet_delete"
  ON timesheet_entries FOR DELETE
  USING (
    (auth.uid() = user_id AND approved = FALSE)
    OR is_admin()
  );


-- ---- LEAVE REQUESTS ----

-- L'utente vede le proprie, admin e manager vedono le richieste del proprio team
CREATE POLICY "leave_select"
  ON leave_requests FOR SELECT
  USING (
    auth.uid() = requestor_id
    OR is_admin_or_manager()
  );

-- L'utente può creare la propria richiesta
CREATE POLICY "leave_insert_own"
  ON leave_requests FOR INSERT
  WITH CHECK (auth.uid() = requestor_id);

-- Admin e manager possono aggiornare (approvare/rifiutare)
CREATE POLICY "leave_update"
  ON leave_requests FOR UPDATE
  USING (
    (auth.uid() = requestor_id AND status = 'pending')
    OR is_admin_or_manager()
  );

CREATE POLICY "leave_delete_own_pending"
  ON leave_requests FOR DELETE
  USING (auth.uid() = requestor_id AND status = 'pending');


-- ---- KANBAN ----

CREATE POLICY "kanban_boards_select"
  ON kanban_boards FOR SELECT
  USING (TRUE);

CREATE POLICY "kanban_boards_modify"
  ON kanban_boards FOR ALL
  USING (is_admin_or_manager());

CREATE POLICY "kanban_columns_select"
  ON kanban_columns FOR SELECT
  USING (TRUE);

CREATE POLICY "kanban_columns_modify"
  ON kanban_columns FOR ALL
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "kanban_cards_select"
  ON kanban_cards FOR SELECT
  USING (TRUE);

CREATE POLICY "kanban_cards_modify"
  ON kanban_cards FOR ALL
  USING (auth.uid() IS NOT NULL);


-- ---- NOTIFICATIONS ----

-- L'utente vede solo le proprie notifiche
CREATE POLICY "notifications_select_own"
  ON notifications FOR SELECT
  USING (auth.uid() = user_id);

-- Il sistema (o admin) può inserire notifiche
CREATE POLICY "notifications_insert"
  ON notifications FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

-- L'utente può aggiornare (mark as read) le proprie
CREATE POLICY "notifications_update_own"
  ON notifications FOR UPDATE
  USING (auth.uid() = user_id);

-- L'utente può eliminare le proprie notifiche
CREATE POLICY "notifications_delete_own"
  ON notifications FOR DELETE
  USING (auth.uid() = user_id);


-- ---- ACTIVITY LOG ----

CREATE POLICY "activity_log_select"
  ON activity_log FOR SELECT
  USING (is_admin());

CREATE POLICY "activity_log_insert"
  ON activity_log FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);


-- ---- APP SETTINGS ----

CREATE POLICY "settings_select_all"
  ON app_settings FOR SELECT
  USING (TRUE);

CREATE POLICY "settings_modify_admin"
  ON app_settings FOR ALL
  USING (is_admin());


-- ============================================================
-- 7. TRIGGERS
-- ============================================================

-- Updated_at automatico su tutte le tabelle con updated_at
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trg_teams_updated_at
  BEFORE UPDATE ON teams
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trg_commesse_updated_at
  BEFORE UPDATE ON commesse
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trg_tickets_updated_at
  BEFORE UPDATE ON tickets
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trg_comments_updated_at
  BEFORE UPDATE ON ticket_comments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trg_timesheet_updated_at
  BEFORE UPDATE ON timesheet_entries
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trg_leave_updated_at
  BEFORE UPDATE ON leave_requests
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trg_kanban_boards_updated_at
  BEFORE UPDATE ON kanban_boards
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trg_kanban_columns_updated_at
  BEFORE UPDATE ON kanban_columns
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trg_kanban_cards_updated_at
  BEFORE UPDATE ON kanban_cards
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trg_settings_updated_at
  BEFORE UPDATE ON app_settings
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Codice commessa auto-generato
CREATE TRIGGER trg_commessa_code
  BEFORE INSERT ON commesse
  FOR EACH ROW EXECUTE FUNCTION generate_commessa_code();

-- Codice ticket auto-generato
CREATE TRIGGER trg_ticket_code
  BEFORE INSERT ON tickets
  FOR EACH ROW EXECUTE FUNCTION generate_ticket_code();


-- ----------------------------------------------------------
-- Trigger: crea profilo quando si registra un utente
-- ----------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, first_name, last_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'first_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'last_name', ''),
    COALESCE(NULLIF(NEW.raw_user_meta_data->>'role', '')::public.user_role, 'employee'::public.user_role)
  );
  RETURN NEW;
END;
$$;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();


-- ----------------------------------------------------------
-- Trigger: notifica su assegnamento ticket
-- ----------------------------------------------------------
CREATE OR REPLACE FUNCTION notify_ticket_assigned()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.assignee_id IS NOT NULL AND (OLD IS NULL OR OLD.assignee_id IS DISTINCT FROM NEW.assignee_id) THEN
    INSERT INTO notifications (user_id, type, title, message, link)
    VALUES (
      NEW.assignee_id,
      'ticket_assigned',
      'Nuovo ticket assegnato',
      'Ti è stato assegnato il ticket ' || NEW.code || ': ' || NEW.title,
      '/tickets?id=' || NEW.id
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER trg_notify_ticket_assigned
  AFTER INSERT OR UPDATE OF assignee_id ON tickets
  FOR EACH ROW EXECUTE FUNCTION notify_ticket_assigned();


-- ----------------------------------------------------------
-- Trigger: notifica su richiesta ferie
-- ----------------------------------------------------------
CREATE OR REPLACE FUNCTION notify_leave_requested()
RETURNS TRIGGER AS $$
DECLARE
  mgr_id UUID;
  emp_name TEXT;
BEGIN
  -- Trova il manager del team del richiedente
  SELECT t.manager_id INTO mgr_id
  FROM profiles p
  JOIN teams t ON t.id = p.team_id
  WHERE p.id = NEW.requestor_id;

  SELECT first_name || ' ' || last_name INTO emp_name
  FROM profiles WHERE id = NEW.requestor_id;

  IF mgr_id IS NOT NULL AND NEW.status = 'pending' THEN
    INSERT INTO notifications (user_id, type, title, message, link)
    VALUES (
      mgr_id,
      'leave_requested',
      'Nuova richiesta ' || NEW.type,
      emp_name || ' ha richiesto ' || NEW.type || ' dal '
        || TO_CHAR(NEW.start_date, 'DD/MM/YYYY') || ' al '
        || TO_CHAR(NEW.end_date, 'DD/MM/YYYY'),
      '/calendario'
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER trg_notify_leave_requested
  AFTER INSERT ON leave_requests
  FOR EACH ROW EXECUTE FUNCTION notify_leave_requested();


-- ----------------------------------------------------------
-- Trigger: notifica approvazione/rifiuto ferie
-- ----------------------------------------------------------
CREATE OR REPLACE FUNCTION notify_leave_status_change()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.status = 'pending' AND NEW.status IN ('approved', 'rejected') THEN
    INSERT INTO notifications (user_id, type, title, message, link)
    VALUES (
      NEW.requestor_id,
      CASE WHEN NEW.status = 'approved' THEN 'leave_approved' ELSE 'leave_rejected' END,
      CASE WHEN NEW.status = 'approved' THEN 'Richiesta approvata' ELSE 'Richiesta rifiutata' END,
      'La tua richiesta di ' || NEW.type || ' dal '
        || TO_CHAR(NEW.start_date, 'DD/MM/YYYY') || ' al '
        || TO_CHAR(NEW.end_date, 'DD/MM/YYYY')
        || CASE WHEN NEW.status = 'approved' THEN ' è stata approvata' ELSE ' è stata rifiutata' END,
      '/calendario'
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER trg_notify_leave_status
  AFTER UPDATE OF status ON leave_requests
  FOR EACH ROW EXECUTE FUNCTION notify_leave_status_change();


-- ----------------------------------------------------------
-- Trigger: aggiorna ore effettive ticket dal timesheet
-- ----------------------------------------------------------
CREATE OR REPLACE FUNCTION update_ticket_actual_hours()
RETURNS TRIGGER AS $$
BEGIN
  -- Calcola il totale ore per il ticket
  IF NEW.ticket_id IS NOT NULL THEN
    UPDATE tickets
    SET actual_hours = (
      SELECT COALESCE(SUM(hours), 0)
      FROM timesheet_entries
      WHERE ticket_id = NEW.ticket_id
    )
    WHERE id = NEW.ticket_id;
  END IF;

  -- Gestisci anche il caso DELETE dell'entry precedente
  IF TG_OP = 'DELETE' AND OLD.ticket_id IS NOT NULL THEN
    UPDATE tickets
    SET actual_hours = (
      SELECT COALESCE(SUM(hours), 0)
      FROM timesheet_entries
      WHERE ticket_id = OLD.ticket_id
    )
    WHERE id = OLD.ticket_id;
  END IF;

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER trg_update_ticket_hours
  AFTER INSERT OR UPDATE OR DELETE ON timesheet_entries
  FOR EACH ROW EXECUTE FUNCTION update_ticket_actual_hours();


-- ----------------------------------------------------------
-- Trigger: warning budget superato
-- ----------------------------------------------------------
CREATE OR REPLACE FUNCTION check_budget_warning()
RETURNS TRIGGER AS $$
DECLARE
  total_hours NUMERIC;
  budget NUMERIC;
  threshold NUMERIC;
  commessa_name TEXT;
  commessa_code TEXT;
  admin_ids UUID[];
BEGIN
  SELECT c.budget_hours, c.name, c.code
  INTO budget, commessa_name, commessa_code
  FROM commesse c WHERE c.id = NEW.commessa_id;

  SELECT COALESCE(budget_warning_threshold, 85)
  INTO threshold
  FROM app_settings LIMIT 1;

  SELECT COALESCE(SUM(hours), 0)
  INTO total_hours
  FROM timesheet_entries
  WHERE commessa_id = NEW.commessa_id;

  -- Se supera la soglia, notifica admin e manager
  IF budget > 0 AND (total_hours / budget * 100) >= threshold THEN
    SELECT ARRAY_AGG(id) INTO admin_ids
    FROM profiles
    WHERE role IN ('admin', 'manager') AND is_active = TRUE;

    IF admin_ids IS NOT NULL THEN
      INSERT INTO notifications (user_id, type, title, message, link)
      SELECT
        unnest(admin_ids),
        'budget_warning',
        'Attenzione budget commessa',
        'La commessa ' || commessa_code || ' (' || commessa_name || ') ha superato il '
          || threshold || '% del budget ore previsto ('
          || ROUND(total_hours) || '/' || ROUND(budget) || 'h)',
        '/commesse?id=' || NEW.commessa_id
      ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER trg_check_budget
  AFTER INSERT ON timesheet_entries
  FOR EACH ROW EXECUTE FUNCTION check_budget_warning();


-- ============================================================
-- 8. DATABASE FUNCTIONS (chiamabili via supabase.rpc())
-- ============================================================

-- ----------------------------------------------------------
-- RPC: Dashboard KPIs
-- ----------------------------------------------------------
CREATE OR REPLACE FUNCTION get_dashboard_kpis()
RETURNS JSON AS $$
DECLARE
  result JSON;
BEGIN
  SELECT json_build_object(
    'total_commesse', (SELECT COUNT(*) FROM commesse),
    'active_commesse', (SELECT COUNT(*) FROM commesse WHERE status = 'active'),
    'total_tickets', (SELECT COUNT(*) FROM tickets),
    'open_tickets', (SELECT COUNT(*) FROM tickets WHERE status != 'closed'),
    'critical_tickets', (SELECT COUNT(*) FROM tickets WHERE priority = 'critical' AND status != 'closed'),
    'hours_this_week', (
      SELECT COALESCE(SUM(hours), 0) FROM timesheet_entries
      WHERE date >= DATE_TRUNC('week', CURRENT_DATE)
        AND date <= CURRENT_DATE
    ),
    'pending_leaves', (SELECT COUNT(*) FROM leave_requests WHERE status = 'pending'),
    'total_budget', (SELECT COALESCE(SUM(budget_euro), 0) FROM commesse WHERE status = 'active'),
    'total_consumed', (
      SELECT COALESCE(SUM(te.hours * c.hourly_rate), 0)
      FROM timesheet_entries te
      JOIN commesse c ON c.id = te.commessa_id
      WHERE c.status = 'active'
    ),
    'avg_margin', (SELECT COALESCE(AVG(margin_expected), 0) FROM commesse WHERE status = 'active')
  ) INTO result;

  RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- ----------------------------------------------------------
-- RPC: Ore consumate per commessa
-- ----------------------------------------------------------
CREATE OR REPLACE FUNCTION get_commessa_hours_consumed(p_commessa_id UUID)
RETURNS NUMERIC AS $$
BEGIN
  RETURN (
    SELECT COALESCE(SUM(hours), 0)
    FROM timesheet_entries
    WHERE commessa_id = p_commessa_id
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- ----------------------------------------------------------
-- RPC: Costo consumato per commessa
-- ----------------------------------------------------------
CREATE OR REPLACE FUNCTION get_commessa_cost_consumed(p_commessa_id UUID)
RETURNS NUMERIC AS $$
BEGIN
  RETURN (
    SELECT COALESCE(SUM(te.hours * c.hourly_rate), 0)
    FROM timesheet_entries te
    JOIN commesse c ON c.id = te.commessa_id
    WHERE te.commessa_id = p_commessa_id
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- ----------------------------------------------------------
-- RPC: Report marginalità commesse
-- ----------------------------------------------------------
CREATE OR REPLACE FUNCTION get_commesse_margin_report()
RETURNS TABLE (
  commessa_id UUID,
  code TEXT,
  name TEXT,
  client_name TEXT,
  budget_euro NUMERIC,
  cost_consumed NUMERIC,
  budget_hours NUMERIC,
  hours_consumed NUMERIC,
  margin_expected NUMERIC,
  margin_actual NUMERIC,
  progress NUMERIC
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    c.id AS commessa_id,
    c.code,
    c.name,
    c.client_name,
    c.budget_euro,
    COALESCE(SUM(te.hours * c.hourly_rate), 0) AS cost_consumed,
    c.budget_hours,
    COALESCE(SUM(te.hours), 0) AS hours_consumed,
    c.margin_expected,
    CASE WHEN c.budget_euro > 0
      THEN ROUND(((c.budget_euro - COALESCE(SUM(te.hours * c.hourly_rate), 0)) / c.budget_euro * 100)::NUMERIC, 2)
      ELSE 0
    END AS margin_actual,
    c.progress
  FROM commesse c
  LEFT JOIN timesheet_entries te ON te.commessa_id = c.id
  WHERE c.status = 'active'
  GROUP BY c.id
  ORDER BY c.code;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- ----------------------------------------------------------
-- RPC: Timesheet settimanale per utente
-- ----------------------------------------------------------
CREATE OR REPLACE FUNCTION get_weekly_timesheet(
  p_user_id UUID,
  p_week_start DATE
)
RETURNS TABLE (
  commessa_id UUID,
  commessa_name TEXT,
  commessa_code TEXT,
  day_0 NUMERIC, day_1 NUMERIC, day_2 NUMERIC, day_3 NUMERIC, day_4 NUMERIC,
  week_total NUMERIC
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    c.id AS commessa_id,
    c.name AS commessa_name,
    c.code AS commessa_code,
    COALESCE(SUM(CASE WHEN te.date = p_week_start THEN te.hours END), 0) AS day_0,
    COALESCE(SUM(CASE WHEN te.date = p_week_start + 1 THEN te.hours END), 0) AS day_1,
    COALESCE(SUM(CASE WHEN te.date = p_week_start + 2 THEN te.hours END), 0) AS day_2,
    COALESCE(SUM(CASE WHEN te.date = p_week_start + 3 THEN te.hours END), 0) AS day_3,
    COALESCE(SUM(CASE WHEN te.date = p_week_start + 4 THEN te.hours END), 0) AS day_4,
    COALESCE(SUM(te.hours), 0) AS week_total
  FROM timesheet_entries te
  JOIN commesse c ON c.id = te.commessa_id
  WHERE te.user_id = p_user_id
    AND te.date >= p_week_start
    AND te.date < p_week_start + 7
  GROUP BY c.id, c.name, c.code
  ORDER BY c.name;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- ----------------------------------------------------------
-- RPC: Approvazione massiva timesheet
-- ----------------------------------------------------------
CREATE OR REPLACE FUNCTION approve_timesheet_entries(
  p_entry_ids UUID[],
  p_approver_id UUID
)
RETURNS INTEGER AS $$
DECLARE
  updated_count INTEGER;
BEGIN
  UPDATE timesheet_entries
  SET 
    approved = TRUE,
    approved_by = p_approver_id,
    approved_at = NOW()
  WHERE id = ANY(p_entry_ids)
    AND approved = FALSE;

  GET DIAGNOSTICS updated_count = ROW_COUNT;
  RETURN updated_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- ----------------------------------------------------------
-- RPC: Conteggio notifiche non lette
-- ----------------------------------------------------------
CREATE OR REPLACE FUNCTION get_unread_notifications_count()
RETURNS INTEGER AS $$
BEGIN
  RETURN (
    SELECT COUNT(*)::INTEGER
    FROM notifications
    WHERE user_id = auth.uid() AND read = FALSE
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- ----------------------------------------------------------
-- RPC: Segna tutte le notifiche come lette
-- ----------------------------------------------------------
CREATE OR REPLACE FUNCTION mark_all_notifications_read()
RETURNS INTEGER AS $$
DECLARE
  updated_count INTEGER;
BEGIN
  UPDATE notifications
  SET read = TRUE
  WHERE user_id = auth.uid() AND read = FALSE;

  GET DIAGNOSTICS updated_count = ROW_COUNT;
  RETURN updated_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- ----------------------------------------------------------
-- RPC: Report payroll export
-- ----------------------------------------------------------
CREATE OR REPLACE FUNCTION get_payroll_report(
  p_start_date DATE,
  p_end_date DATE
)
RETURNS TABLE (
  user_id UUID,
  email TEXT,
  first_name TEXT,
  last_name TEXT,
  total_hours NUMERIC,
  billable_hours NUMERIC,
  non_billable_hours NUMERIC,
  approved_hours NUMERIC,
  pending_hours NUMERIC,
  leave_days_ferie BIGINT,
  leave_days_permesso BIGINT,
  leave_days_malattia BIGINT,
  leave_days_smart_working BIGINT
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    p.id AS user_id,
    p.email,
    p.first_name,
    p.last_name,
    COALESCE(SUM(te.hours), 0) AS total_hours,
    COALESCE(SUM(CASE WHEN te.billable THEN te.hours ELSE 0 END), 0) AS billable_hours,
    COALESCE(SUM(CASE WHEN NOT te.billable THEN te.hours ELSE 0 END), 0) AS non_billable_hours,
    COALESCE(SUM(CASE WHEN te.approved THEN te.hours ELSE 0 END), 0) AS approved_hours,
    COALESCE(SUM(CASE WHEN NOT te.approved THEN te.hours ELSE 0 END), 0) AS pending_hours,
    (SELECT COUNT(*) FROM leave_requests lr
     WHERE lr.requestor_id = p.id AND lr.type = 'ferie' AND lr.status = 'approved'
       AND lr.start_date <= p_end_date AND lr.end_date >= p_start_date) AS leave_days_ferie,
    (SELECT COUNT(*) FROM leave_requests lr
     WHERE lr.requestor_id = p.id AND lr.type = 'permesso' AND lr.status = 'approved'
       AND lr.start_date <= p_end_date AND lr.end_date >= p_start_date) AS leave_days_permesso,
    (SELECT COUNT(*) FROM leave_requests lr
     WHERE lr.requestor_id = p.id AND lr.type = 'malattia' AND lr.status = 'approved'
       AND lr.start_date <= p_end_date AND lr.end_date >= p_start_date) AS leave_days_malattia,
    (SELECT COUNT(*) FROM leave_requests lr
     WHERE lr.requestor_id = p.id AND lr.type = 'smart_working' AND lr.status = 'approved'
       AND lr.start_date <= p_end_date AND lr.end_date >= p_start_date) AS leave_days_smart_working
  FROM profiles p
  LEFT JOIN timesheet_entries te ON te.user_id = p.id
    AND te.date >= p_start_date AND te.date <= p_end_date
  WHERE p.role != 'client' AND p.is_active = TRUE
  GROUP BY p.id, p.email, p.first_name, p.last_name
  ORDER BY p.last_name, p.first_name;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- ----------------------------------------------------------
-- RPC: Crea board Kanban con colonne default
-- ----------------------------------------------------------
CREATE OR REPLACE FUNCTION create_kanban_board_with_defaults(
  p_commessa_id UUID,
  p_name TEXT
)
RETURNS UUID AS $$
DECLARE
  new_board_id UUID;
BEGIN
  INSERT INTO kanban_boards (commessa_id, name)
  VALUES (p_commessa_id, p_name)
  RETURNING id INTO new_board_id;

  INSERT INTO kanban_columns (board_id, title, "order", color) VALUES
    (new_board_id, 'To Do',       0, '#6B7280'),
    (new_board_id, 'In Progress', 1, '#3B82F6'),
    (new_board_id, 'Review',      2, '#F59E0B'),
    (new_board_id, 'Done',        3, '#10B981');

  RETURN new_board_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- ============================================================
-- 9. SUPABASE STORAGE BUCKETS
-- ============================================================

-- Bucket per allegati dei ticket
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'ticket-attachments',
  'ticket-attachments',
  FALSE,
  10485760,  -- 10 MB max
  ARRAY['image/png', 'image/jpeg', 'image/gif', 'image/webp',
        'application/pdf',
        'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'text/plain', 'text/csv',
        'application/zip']
)
ON CONFLICT (id) DO NOTHING;

-- Bucket per avatar utenti
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'avatars',
  'avatars',
  TRUE,
  2097152,  -- 2 MB max
  ARRAY['image/png', 'image/jpeg', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;


-- ---- Storage RLS Policies ----

-- Ticket attachments: utenti autenticati possono leggere
CREATE POLICY "ticket_attachments_select"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'ticket-attachments' AND auth.uid() IS NOT NULL);

-- Ticket attachments: utenti autenticati possono caricare
CREATE POLICY "ticket_attachments_insert"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'ticket-attachments' AND auth.uid() IS NOT NULL);

-- Ticket attachments: solo chi ha caricato o admin può eliminare
CREATE POLICY "ticket_attachments_delete"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'ticket-attachments' AND (auth.uid()::TEXT = (storage.foldername(name))[1] OR is_admin()));

-- Avatars: pubblici in lettura
CREATE POLICY "avatars_select_public"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'avatars');

-- Avatars: l'utente può caricare il proprio avatar
CREATE POLICY "avatars_insert_own"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'avatars' AND auth.uid()::TEXT = (storage.foldername(name))[1]);

-- Avatars: l'utente può aggiornare il proprio avatar
CREATE POLICY "avatars_update_own"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'avatars' AND auth.uid()::TEXT = (storage.foldername(name))[1]);


-- ============================================================
-- 10. SEED DATA (dati iniziali)
-- ============================================================

-- Inserire le impostazioni di default
INSERT INTO app_settings (
  company_name, company_email, company_phone, company_address,
  daily_hours_target, weekly_hours_target, default_hourly_rate,
  budget_warning_threshold, annual_leave_days
)
VALUES (
  'NexTicket Srl',
  'info@nexticket.it',
  '+39 02 1234567',
  'Via Roma 1, 20100 Milano (MI)',
  8, 40, 80, 85, 26
)
ON CONFLICT DO NOTHING;


-- ============================================================
-- FINE SCHEMA
-- ============================================================
-- 
-- Note per il deployment:
--
-- 1. Eseguire questo SQL nel Supabase SQL Editor o tramite
--    `supabase db push` se si usa la CLI locale.
--
-- 2. Configurare le variabili ambiente nel progetto Next.js:
--    NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
--    NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIs...
--    SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIs...
--
-- 3. Per creare il primo utente admin:
--    - Registrarsi via Supabase Auth
--    - Poi aggiornare il profilo con:
--      UPDATE profiles SET role = 'admin' WHERE email = 'admin@nexticket.it';
--
-- 4. Gli utenti successivi possono essere creati da admin tramite
--    supabase.auth.admin.createUser() con i metadati role, first_name, last_name
-- ============================================================
