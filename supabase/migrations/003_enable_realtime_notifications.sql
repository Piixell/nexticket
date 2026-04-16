-- ============================================================
-- Migration: Enable Realtime + Add Missing Notification Triggers
-- ============================================================
-- Questa migration:
--   1. Abilita Supabase Realtime sulla tabella notifications
--   2. Aggiunge trigger per notifiche 'comment_added'
--   3. Aggiunge trigger per notifiche 'ticket_updated' (cambio stato)
-- ============================================================


-- ============================================================
-- 1. ABILITA REALTIME sulla tabella notifications
-- ============================================================
-- Supabase Realtime richiede che la tabella sia aggiunta alla
-- publication "supabase_realtime". Senza questo passaggio,
-- le sottoscrizioni postgres_changes NON ricevono eventi.
-- ============================================================

ALTER PUBLICATION supabase_realtime ADD TABLE notifications;


-- ============================================================
-- 2. TRIGGER: Notifica quando viene aggiunto un commento
-- ============================================================
-- Quando un utente commenta un ticket, notifica:
--   - L'assignee del ticket (se diverso dall'autore del commento)
--   - Il creator del ticket (se diverso dall'autore e dall'assignee)
-- ============================================================

CREATE OR REPLACE FUNCTION notify_comment_added()
RETURNS TRIGGER AS $$
DECLARE
  v_ticket RECORD;
  v_author_name TEXT;
  v_author_role TEXT;
  v_message TEXT;
BEGIN
  -- Recupera le info del ticket
  SELECT id, code, title, assignee_id, creator_id
  INTO v_ticket
  FROM tickets
  WHERE id = NEW.ticket_id;

  -- Recupera il nome e il ruolo dell'autore del commento
  SELECT COALESCE(first_name, '') || CASE WHEN first_name IS NOT NULL AND last_name IS NOT NULL THEN ' ' ELSE '' END || COALESCE(last_name, ''), role 
  INTO v_author_name, v_author_role
  FROM profiles WHERE id = NEW.author_id;

  v_author_name := TRIM(v_author_name);
  IF v_author_name = '' THEN 
    v_author_name := 'Un utente'; 
  END IF;

  IF v_author_role = 'client' THEN
    v_author_name := 'Il Cliente ' || v_author_name;
  END IF;

  -- Costruisci il messaggio
  v_message := v_author_name || ' ha risposto: ' || LEFT(NEW.content, 100) 
        || CASE WHEN LENGTH(NEW.content) > 100 THEN '...' ELSE '' END;

  -- Notifica l'assignee (se esiste e non è l'autore del commento)
  IF v_ticket.assignee_id IS NOT NULL 
     AND v_ticket.assignee_id != NEW.author_id THEN
    INSERT INTO notifications (user_id, type, title, message, link, metadata)
    VALUES (
      v_ticket.assignee_id,
      'comment_added',
      'Nuovo commento su ' || v_ticket.code,
      v_message,
      '/tickets/' || v_ticket.id,
      jsonb_build_object(
        'ticket_id', v_ticket.id,
        'ticket_code', v_ticket.code,
        'comment_id', NEW.id,
        'author_id', NEW.author_id
      )
    );
  END IF;

  -- Notifica il creator (se diverso dall'autore E dall'assignee)
  IF v_ticket.creator_id IS NOT NULL 
     AND v_ticket.creator_id != NEW.author_id 
     AND v_ticket.creator_id IS DISTINCT FROM v_ticket.assignee_id THEN
    INSERT INTO notifications (user_id, type, title, message, link, metadata)
    VALUES (
      v_ticket.creator_id,
      'comment_added',
      'Nuovo commento su ' || v_ticket.code,
      v_message,
      '/tickets/' || v_ticket.id,
      jsonb_build_object(
        'ticket_id', v_ticket.id,
        'ticket_code', v_ticket.code,
        'comment_id', NEW.id,
        'author_id', NEW.author_id
      )
    );
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER trg_notify_comment_added
  AFTER INSERT ON ticket_comments
  FOR EACH ROW EXECUTE FUNCTION notify_comment_added();


-- ============================================================
-- 3. TRIGGER: Notifica quando lo stato di un ticket cambia
-- ============================================================
-- Quando lo stato di un ticket viene aggiornato, notifica:
--   - L'assignee (se diverso da chi ha fatto l'update)
--   - Il creator (se diverso da chi ha fatto l'update e dall'assignee)
-- ============================================================

CREATE OR REPLACE FUNCTION notify_ticket_status_changed()
RETURNS TRIGGER AS $$
DECLARE
  v_updater_name TEXT;
  v_old_status TEXT;
  v_new_status TEXT;
  v_status_label_old TEXT;
  v_status_label_new TEXT;
  v_current_user_id UUID;
BEGIN
  -- Determina chi sta facendo l'aggiornamento
  v_current_user_id := auth.uid();

  -- Non notificare se non riusciamo a determinare l'utente
  IF v_current_user_id IS NULL THEN
    RETURN NEW;
  END IF;

  -- Etichette italiane per gli stati
  v_old_status := OLD.status::TEXT;
  v_new_status := NEW.status::TEXT;
  
  v_status_label_old := CASE v_old_status
    WHEN 'open' THEN 'Aperto'
    WHEN 'in_progress' THEN 'In Lavorazione'
    WHEN 'waiting' THEN 'In Attesa'
    WHEN 'closed' THEN 'Chiuso'
    ELSE v_old_status
  END;
  
  v_status_label_new := CASE v_new_status
    WHEN 'open' THEN 'Aperto'
    WHEN 'in_progress' THEN 'In Lavorazione'
    WHEN 'waiting' THEN 'In Attesa'
    WHEN 'closed' THEN 'Chiuso'
    ELSE v_new_status
  END;

  -- Recupera il nome di chi aggiorna
  SELECT first_name || ' ' || last_name INTO v_updater_name
  FROM profiles WHERE id = v_current_user_id;

  -- Notifica l'assignee (se esiste e non è chi aggiorna)
  IF NEW.assignee_id IS NOT NULL AND NEW.assignee_id != v_current_user_id THEN
    INSERT INTO notifications (user_id, type, title, message, link, metadata)
    VALUES (
      NEW.assignee_id,
      'ticket_updated',
      'Stato aggiornato: ' || NEW.code,
      COALESCE(v_updater_name, 'Qualcuno') || ' ha cambiato lo stato del ticket ' 
        || NEW.code || ' da "' || v_status_label_old || '" a "' || v_status_label_new || '"',
      '/tickets/' || NEW.id,
      jsonb_build_object(
        'ticket_id', NEW.id,
        'ticket_code', NEW.code,
        'old_status', v_old_status,
        'new_status', v_new_status,
        'updated_by', v_current_user_id
      )
    );
  END IF;

  -- Notifica il creator (se diverso da chi aggiorna e dall'assignee)
  IF NEW.creator_id IS NOT NULL 
     AND NEW.creator_id != v_current_user_id 
     AND NEW.creator_id IS DISTINCT FROM NEW.assignee_id THEN
    INSERT INTO notifications (user_id, type, title, message, link, metadata)
    VALUES (
      NEW.creator_id,
      'ticket_updated',
      'Stato aggiornato: ' || NEW.code,
      COALESCE(v_updater_name, 'Qualcuno') || ' ha cambiato lo stato del ticket ' 
        || NEW.code || ' da "' || v_status_label_old || '" a "' || v_status_label_new || '"',
      '/tickets/' || NEW.id,
      jsonb_build_object(
        'ticket_id', NEW.id,
        'ticket_code', NEW.code,
        'old_status', v_old_status,
        'new_status', v_new_status,
        'updated_by', v_current_user_id
      )
    );
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER trg_notify_ticket_status_changed
  AFTER UPDATE OF status ON tickets
  FOR EACH ROW
  WHEN (OLD.status IS DISTINCT FROM NEW.status)
  EXECUTE FUNCTION notify_ticket_status_changed();
