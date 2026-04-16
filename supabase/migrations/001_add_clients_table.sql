-- ============================================================
-- MIGRATION: Aggiunta Anagrafica Clienti
-- ============================================================
-- Questa migration aggiunge:
-- 1. Tabella `clients` per l'anagrafica clienti
-- 2. Campo `client_id` su `commesse` (FK → clients)
-- 3. Campo `client_id` su `profiles` (FK → clients)
-- 4. Index e RLS policies
-- 5. Aggiornamento RLS su tickets e commesse per filtraggio client
-- ============================================================


-- ============================================================
-- 1. TABELLA CLIENTS
-- ============================================================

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


-- ============================================================
-- 2. CAMPO client_id SU COMMESSE
-- ============================================================

ALTER TABLE commesse
  ADD COLUMN IF NOT EXISTS client_id UUID REFERENCES clients(id) ON DELETE SET NULL;

COMMENT ON COLUMN commesse.client_id IS 'Riferimento all''azienda cliente associata alla commessa';


-- ============================================================
-- 3. CAMPO client_id SU PROFILES
-- ============================================================

ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS client_id UUID REFERENCES clients(id) ON DELETE SET NULL;

COMMENT ON COLUMN profiles.client_id IS 'Per utenti con role=client, indica l''azienda di appartenenza';


-- ============================================================
-- 4. INDEXES
-- ============================================================

CREATE INDEX IF NOT EXISTS idx_clients_name ON clients(name);
CREATE INDEX IF NOT EXISTS idx_clients_active ON clients(is_active);
CREATE INDEX IF NOT EXISTS idx_clients_name_trgm ON clients USING GIN (name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_commesse_client ON commesse(client_id);
CREATE INDEX IF NOT EXISTS idx_profiles_client ON profiles(client_id);


-- ============================================================
-- 5. TRIGGER updated_at SU CLIENTS
-- ============================================================

CREATE TRIGGER trg_clients_updated_at
  BEFORE UPDATE ON clients
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


-- ============================================================
-- 6. RLS SU CLIENTS
-- ============================================================

ALTER TABLE clients ENABLE ROW LEVEL SECURITY;

-- Tutti gli utenti autenticati possono leggere i clienti attivi
CREATE POLICY "clients_select_all"
  ON clients FOR SELECT
  USING (is_active = TRUE OR is_admin_or_manager());

-- Solo admin e manager possono inserire clienti
CREATE POLICY "clients_insert_admin_manager"
  ON clients FOR INSERT
  WITH CHECK (is_admin_or_manager());

-- Solo admin e manager possono aggiornare clienti
CREATE POLICY "clients_update_admin_manager"
  ON clients FOR UPDATE
  USING (is_admin_or_manager());

-- Solo admin può eliminare clienti
CREATE POLICY "clients_delete_admin"
  ON clients FOR DELETE
  USING (is_admin());


-- ============================================================
-- 7. HELPER FUNCTION: Ottieni client_id dell'utente corrente
-- ============================================================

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
-- 8. AGGIORNAMENTO RLS SU COMMESSE per filtraggio client
-- ============================================================

-- Rimuoviamo la vecchia policy e ne creiamo una nuova che filtra per client
DROP POLICY IF EXISTS "commesse_select_all" ON commesse;

CREATE POLICY "commesse_select_all"
  ON commesse FOR SELECT
  USING (
    -- Admin, manager, employee vedono tutto
    (SELECT role FROM profiles WHERE id = auth.uid()) IN ('admin', 'manager', 'employee')
    OR
    -- Client vedono solo le commesse della propria azienda
    (
      (SELECT role FROM profiles WHERE id = auth.uid()) = 'client'
      AND client_id = get_user_client_id()
    )
  );


-- ============================================================
-- 9. AGGIORNAMENTO RLS SU TICKETS per filtraggio client
-- ============================================================

-- Rimuoviamo la vecchia policy e ne creiamo una nuova
DROP POLICY IF EXISTS "tickets_select_all" ON tickets;

CREATE POLICY "tickets_select_all"
  ON tickets FOR SELECT
  USING (
    -- Permettiamo prima di tutto all'utente di vedere ciò che ha creato o gli è assegnato
    creator_id = auth.uid() OR assignee_id = auth.uid()
    OR
    -- Admin, manager, employee vedono tutti i ticket
    (SELECT role FROM profiles WHERE id = auth.uid()) IN ('admin', 'manager', 'employee')
    OR
    -- Client vedono solo i ticket delle commesse della propria azienda
    (
      (SELECT role FROM profiles WHERE id = auth.uid()) = 'client'
      AND commessa_id IN (
        SELECT id FROM commesse 
        WHERE client_id = get_user_client_id()
      )
    )
  );


-- ============================================================
-- 10. AGGIORNAMENTO handle_new_user PER client_id
-- ============================================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, first_name, last_name, role, client_id)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'first_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'last_name', ''),
    COALESCE(NULLIF(NEW.raw_user_meta_data->>'role', '')::public.user_role, 'employee'::public.user_role),
    CASE 
      WHEN NEW.raw_user_meta_data->>'client_id' IS NOT NULL 
        AND NEW.raw_user_meta_data->>'client_id' != ''
      THEN (NEW.raw_user_meta_data->>'client_id')::UUID
      ELSE NULL
    END
  );
  RETURN NEW;
END;
$$;


-- ============================================================
-- FINE MIGRATION
-- ============================================================
