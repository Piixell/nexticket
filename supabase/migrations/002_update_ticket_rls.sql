-- ============================================================
-- MIGRATION: Fix RLS Tickets per Clienti
-- ============================================================
-- Se un "Cliente" crea un ticket indipendente senza commessa (commessa_id = null)
-- riceveva un errore di RLS in fase di inserimento perché il client Supabase
-- tenta di effettuare una select() subito dopo l'insert(), ma la policy `tickets_select_all`
-- non gli permetteva di leggere un ticket slegato da una sua commessa.
--
-- Qui estendiamo la policy in modo che chiunque (incluso un cliente)
-- possa *almeno* leggere i ticket di cui è creatore o assegnatario.
-- ============================================================

DROP POLICY IF EXISTS "tickets_select_all" ON tickets;

CREATE POLICY "tickets_select_all"
  ON tickets FOR SELECT
  USING (
    -- 1. Ogni utente può sempre leggere i ticket in cui è creatore o assegnatario.
    -- Questo previene l'errore RLS subito dopo l'insert di un ticket "Senza commessa"
    creator_id = auth.uid()
    OR assignee_id = auth.uid()
    OR
    -- 2. Admin, manager e employee vedono comunque tutti i ticket del sistema
    (SELECT role FROM profiles WHERE id = auth.uid()) IN ('admin', 'manager', 'employee')
    OR
    -- 3. I client vedono inoltre i ticket associati alle commesse della propria azienda
    (
      (SELECT role FROM profiles WHERE id = auth.uid()) = 'client'
      AND commessa_id IN (
        SELECT id FROM commesse 
        WHERE client_id = get_user_client_id()
      )
    )
  );
