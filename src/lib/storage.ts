import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { randomUUID } from 'crypto';
import path from 'path';

/**
 * Storage allegati su Supabase Storage.
 *
 * Il filesystem di Vercel è di sola lettura ed effimero: gli allegati NON
 * possono stare in `public/uploads`. Il bucket è privato, i file si leggono
 * solo tramite signed URL a scadenza.
 */

export const ATTACHMENTS_BUCKET =
    process.env.SUPABASE_ATTACHMENTS_BUCKET || 'ticket-attachments';

const SIGNED_URL_TTL_SECONDS = 60 * 60; // 1 ora

let cached: SupabaseClient | null = null;

function storageClient(): SupabaseClient {
    if (cached) return cached;

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !serviceKey) {
        throw new Error(
            'Storage non configurato: mancano NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY'
        );
    }

    cached = createClient(url, serviceKey, {
        auth: { persistSession: false, autoRefreshToken: false },
    });
    return cached;
}

/** Un path è legacy se punta ancora al vecchio filesystem locale. */
export function isLegacyLocalPath(filePath: string): boolean {
    return filePath.startsWith('/uploads/');
}

/** Genera una chiave di storage univoca preservando l'estensione. */
export function buildStorageKey(ticketId: string, fileName: string): string {
    const ext = path.extname(fileName).toLowerCase().slice(0, 12);
    return `tickets/${ticketId}/${randomUUID()}${ext}`;
}

export async function uploadAttachment(params: {
    key: string;
    body: Buffer;
    contentType: string;
}): Promise<void> {
    const { error } = await storageClient()
        .storage.from(ATTACHMENTS_BUCKET)
        .upload(params.key, params.body, {
            contentType: params.contentType || 'application/octet-stream',
            upsert: false,
        });

    if (error) {
        throw new Error(`Upload allegato fallito: ${error.message}`);
    }
}

/**
 * Signed URL per il download. Ritorna il path invariato per i file legacy
 * ancora serviti da `public/uploads`.
 */
export async function getAttachmentUrl(filePath: string): Promise<string | null> {
    if (!filePath) return null;
    if (isLegacyLocalPath(filePath)) return filePath;

    const { data, error } = await storageClient()
        .storage.from(ATTACHMENTS_BUCKET)
        .createSignedUrl(filePath, SIGNED_URL_TTL_SECONDS);

    if (error || !data?.signedUrl) {
        console.error('[storage] createSignedUrl fallita:', error?.message);
        return null;
    }
    return data.signedUrl;
}

export async function deleteAttachment(filePath: string): Promise<void> {
    if (!filePath || isLegacyLocalPath(filePath)) return;

    const { error } = await storageClient()
        .storage.from(ATTACHMENTS_BUCKET)
        .remove([filePath]);

    if (error) {
        console.error('[storage] remove fallita:', error.message);
    }
}
