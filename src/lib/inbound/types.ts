/**
 * Formato normalizzato di una email in arrivo.
 *
 * Questo è l'unico contratto che il processore di ingest conosce: cambiare
 * provider (Resend, Cloudflare Email Workers, Postmark, ...) significa
 * scrivere un nuovo adapter che produce questa struttura, senza toccare
 * la logica di creazione ticket.
 */
export interface InboundAttachment {
    fileName: string;
    mimeType: string;
    body: Buffer;
    /** `true` per le immagini inline referenziate via cid nel corpo HTML. */
    inline: boolean;
}

export interface NormalizedInboundEmail {
    /** Nome del provider di provenienza, per tracciabilità. */
    provider: string;
    /** Id dell'evento webhook, usato come chiave di idempotenza secondaria. */
    providerEventId: string | null;
    /** `Message-ID` RFC 5322. Chiave di deduplicazione primaria. */
    messageId: string;
    fromEmail: string;
    fromName: string | null;
    toEmails: string[];
    subject: string;
    text: string;
    html: string | null;
    /** `In-Reply-To` + `References`, normalizzati. */
    referenceMessageIds: string[];
    headers: Record<string, string>;
    attachments: InboundAttachment[];
    receivedAt: Date;
}

export type IngestOutcome =
    | { status: 'duplicate'; messageId: string }
    | { status: 'skipped'; reason: string }
    | { status: 'ticket_created'; ticketId: string; ticketCode: string }
    | { status: 'comment_added'; ticketId: string; ticketCode: string; commentId: string };
