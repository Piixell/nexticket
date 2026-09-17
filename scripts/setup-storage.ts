/**
 * Crea il bucket privato per gli allegati dei ticket su Supabase Storage.
 *
 *   npx tsx scripts/setup-storage.ts
 *
 * Idempotente: se il bucket esiste già non fa nulla.
 */
import { createClient } from '@supabase/supabase-js';

const BUCKET = process.env.SUPABASE_ATTACHMENTS_BUCKET || 'ticket-attachments';
const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20 MB, allineato alla route di upload

async function main() {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!url || !serviceKey) {
        console.error('Mancano NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY nel .env');
        process.exit(1);
    }

    const supabase = createClient(url, serviceKey, {
        auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data: buckets, error: listError } = await supabase.storage.listBuckets();
    if (listError) {
        console.error('Impossibile elencare i bucket:', listError.message);
        process.exit(1);
    }

    if (buckets?.some(bucket => bucket.name === BUCKET)) {
        console.log(`Bucket "${BUCKET}" già presente. Nessuna azione.`);
        return;
    }

    const { error } = await supabase.storage.createBucket(BUCKET, {
        // Privato: i file si leggono solo tramite signed URL generati dal server.
        public: false,
        fileSizeLimit: MAX_FILE_SIZE,
    });

    if (error) {
        console.error(`Creazione bucket "${BUCKET}" fallita:`, error.message);
        process.exit(1);
    }

    console.log(`Bucket privato "${BUCKET}" creato.`);
}

main().catch(error => {
    console.error(error);
    process.exit(1);
});
