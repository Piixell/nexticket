import type { InboundAttachment, NormalizedInboundEmail } from './types';

/**
 * Adapter Resend Inbound.
 *
 * Il webhook `email.received` porta solo metadati: corpo e allegati vanno
 * recuperati con la Received Emails API e la Attachments API.
 * Docs: GET /emails/receiving/{id} e /emails/receiving/{id}/attachments
 */

const RESEND_API = 'https://api.resend.com';

/** Tetto prudenziale: il timeout della function Vercel è 30s. */
const MAX_ATTACHMENTS = 10;
const MAX_ATTACHMENT_BYTES = 20 * 1024 * 1024; // 20 MB per file
const MAX_TOTAL_ATTACHMENT_BYTES = 40 * 1024 * 1024; // 40 MB complessivi

export class ResendApiError extends Error {}

export interface ResendWebhookEvent {
    type: string;
    created_at?: string;
    data?: Record<string, unknown>;
}

/** Estrae l'id dell'email ricevuta dall'evento webhook. */
export function extractReceivedEmailId(event: ResendWebhookEvent): string | null {
    const data = event.data ?? {};
    const candidate = data.email_id ?? data.id;
    return typeof candidate === 'string' && candidate.length > 0 ? candidate : null;
}

function apiKey(): string {
    const key = process.env.RESEND_API_KEY;
    if (!key) throw new ResendApiError('RESEND_API_KEY non configurata');
    return key;
}

async function resendGet<T>(path: string): Promise<T> {
    const response = await fetch(`${RESEND_API}${path}`, {
        headers: { Authorization: `Bearer ${apiKey()}` },
        cache: 'no-store',
    });

    if (!response.ok) {
        const body = await response.text().catch(() => '');
        throw new ResendApiError(
            `Resend API ${path} ha risposto ${response.status}: ${body.slice(0, 300)}`
        );
    }
    return (await response.json()) as T;
}

// ── Parsing helper ────────────────────────────────────────────────────────

/** "Mario Rossi <mario@acme.it>" → { name, email } */
export function parseAddress(value: unknown): { name: string | null; email: string } {
    const raw = Array.isArray(value) ? String(value[0] ?? '') : String(value ?? '');
    const match = raw.match(/^\s*(.*?)\s*<([^>]+)>\s*$/);

    if (match) {
        const name = match[1].replace(/^["']|["']$/g, '').trim();
        return { name: name || null, email: match[2].trim().toLowerCase() };
    }
    return { name: null, email: raw.trim().toLowerCase() };
}

function toAddressList(value: unknown): string[] {
    if (!value) return [];
    const items = Array.isArray(value) ? value : [value];
    return items.map(item => parseAddress(item).email).filter(Boolean);
}

/**
 * Gli header possono arrivare come oggetto `{ name: value }` oppure come
 * array `[{ name, value }]`. Normalizzati a chiavi minuscole.
 */
export function normalizeHeaders(value: unknown): Record<string, string> {
    const out: Record<string, string> = {};
    if (!value) return out;

    if (Array.isArray(value)) {
        for (const entry of value) {
            const name = (entry as { name?: unknown })?.name;
            const val = (entry as { value?: unknown })?.value;
            if (typeof name === 'string') out[name.toLowerCase()] = String(val ?? '');
        }
        return out;
    }

    if (typeof value === 'object') {
        for (const [name, val] of Object.entries(value as Record<string, unknown>)) {
            out[name.toLowerCase()] = String(val ?? '');
        }
    }
    return out;
}

/** Estrae tutti i `<message-id>` da In-Reply-To / References. */
export function parseMessageIdList(...values: (string | undefined)[]): string[] {
    const ids = new Set<string>();
    for (const value of values) {
        if (!value) continue;
        for (const match of value.matchAll(/<([^>]+)>/g)) {
            ids.add(`<${match[1].trim()}>`);
        }
    }
    return [...ids];
}

function normalizeMessageId(value: unknown, fallback: string): string {
    const raw = typeof value === 'string' ? value.trim() : '';
    if (!raw) return fallback;
    return raw.startsWith('<') ? raw : `<${raw}>`;
}

// ── Allegati ──────────────────────────────────────────────────────────────

interface ResendAttachmentMeta {
    id?: string;
    filename?: string;
    size?: number;
    content_type?: string;
    content_disposition?: string;
    content_id?: string;
    download_url?: string;
}

async function downloadAttachments(emailId: string): Promise<InboundAttachment[]> {
    let metas: ResendAttachmentMeta[] = [];

    try {
        const payload = await resendGet<{ data?: ResendAttachmentMeta[] } | ResendAttachmentMeta[]>(
            `/emails/receiving/${emailId}/attachments`
        );
        metas = Array.isArray(payload) ? payload : (payload.data ?? []);
    } catch (error) {
        // Un allegato non recuperabile non deve far perdere il ticket.
        console.error('[inbound/resend] lista allegati fallita:', error);
        return [];
    }

    const attachments: InboundAttachment[] = [];
    let totalBytes = 0;

    for (const meta of metas.slice(0, MAX_ATTACHMENTS)) {
        if (!meta.download_url) continue;
        if (typeof meta.size === 'number' && meta.size > MAX_ATTACHMENT_BYTES) {
            console.warn(`[inbound/resend] allegato "${meta.filename}" oltre 20 MB, saltato`);
            continue;
        }

        try {
            const response = await fetch(meta.download_url, { cache: 'no-store' });
            if (!response.ok) {
                console.error(`[inbound/resend] download allegato ${meta.id}: ${response.status}`);
                continue;
            }

            const body = Buffer.from(await response.arrayBuffer());
            if (body.length > MAX_ATTACHMENT_BYTES) continue;

            totalBytes += body.length;
            if (totalBytes > MAX_TOTAL_ATTACHMENT_BYTES) {
                console.warn('[inbound/resend] limite complessivo allegati raggiunto');
                break;
            }

            attachments.push({
                fileName: meta.filename || `allegato-${attachments.length + 1}`,
                mimeType: meta.content_type || 'application/octet-stream',
                body,
                inline:
                    meta.content_disposition === 'inline' ||
                    Boolean(meta.content_id),
            });
        } catch (error) {
            console.error(`[inbound/resend] download allegato ${meta.id} fallito:`, error);
        }
    }

    return attachments;
}

// ── Normalizzazione ───────────────────────────────────────────────────────

interface ResendReceivedEmail {
    id: string;
    from?: unknown;
    to?: unknown;
    cc?: unknown;
    subject?: string;
    html?: string | null;
    text?: string | null;
    headers?: unknown;
    message_id?: string;
    created_at?: string;
}

export async function fetchNormalizedEmail(emailId: string): Promise<NormalizedInboundEmail> {
    const payload = await resendGet<{ data?: ResendReceivedEmail } | ResendReceivedEmail>(
        `/emails/receiving/${emailId}`
    );
    const email = ((payload as { data?: ResendReceivedEmail }).data ??
        payload) as ResendReceivedEmail;

    const headers = normalizeHeaders(email.headers);
    const from = parseAddress(email.from ?? headers.from);

    const messageId = normalizeMessageId(
        email.message_id ?? headers['message-id'],
        `<resend-${emailId}@inbound.local>`
    );

    const attachments = await downloadAttachments(emailId);

    return {
        provider: 'resend',
        providerEventId: emailId,
        messageId,
        fromEmail: from.email,
        fromName: from.name,
        toEmails: [...toAddressList(email.to), ...toAddressList(email.cc)],
        subject: (email.subject ?? headers.subject ?? '').trim(),
        text: (email.text ?? '').trim(),
        html: email.html ?? null,
        referenceMessageIds: parseMessageIdList(
            headers['in-reply-to'],
            headers.references
        ),
        headers,
        attachments,
        receivedAt: email.created_at ? new Date(email.created_at) : new Date(),
    };
}
