import { prisma } from '@/lib/prisma';
import { createTicket, createTicketComment, updateTicketStatus } from '@/lib/dal/tickets';
import { storeTicketAttachment } from '@/lib/dal/ticket-attachments';
import { createNotificationSafe } from '@/lib/dal/notifications';
import { getInboundBotProfileId } from './bot';
import { cleanSubject, extractTicketCode, htmlToText, stripQuotedReply, truncate } from './text';
import type { IngestOutcome, NormalizedInboundEmail } from './types';

type TicketOutcome = Extract<IngestOutcome, { status: 'ticket_created' }>;
type CommentOutcome = Extract<IngestOutcome, { status: 'comment_added' }>;

class SkipInboundError extends Error {}

/**
 * Pipeline di ingest email → ticket.
 *
 * Provider-agnostica: riceve una `NormalizedInboundEmail` prodotta da un
 * adapter (vedi `src/lib/inbound/resend.ts`).
 */

/** Un'email rimasta in `processing` oltre questa soglia è considerata persa. */
const STALE_PROCESSING_MINUTES = 10;

const MAX_TITLE_LENGTH = 200;

/** Domini di posta generici: il match cliente per dominio va disabilitato. */
const FREEMAIL_DOMAINS = new Set([
    'gmail.com', 'googlemail.com', 'hotmail.com', 'hotmail.it', 'outlook.com',
    'outlook.it', 'live.com', 'live.it', 'msn.com', 'yahoo.com', 'yahoo.it',
    'libero.it', 'virgilio.it', 'alice.it', 'tin.it', 'tiscali.it', 'fastwebnet.it',
    'icloud.com', 'me.com', 'aol.com', 'proton.me', 'protonmail.com', 'pec.it',
]);

// ── Filtri anti-loop ──────────────────────────────────────────────────────

/**
 * Scarta risposte automatiche e bounce. Senza questo filtro le notifiche in
 * uscita e gli auto-responder possono innescare un ciclo infinito.
 */
export function detectSkipReason(email: NormalizedInboundEmail): string | null {
    const h = email.headers;

    const autoSubmitted = (h['auto-submitted'] || '').toLowerCase();
    if (autoSubmitted && autoSubmitted !== 'no') return `auto-submitted: ${autoSubmitted}`;

    const precedence = (h.precedence || '').toLowerCase();
    if (['bulk', 'auto_reply', 'list', 'junk'].includes(precedence)) {
        return `precedence: ${precedence}`;
    }

    if (h['x-autoreply'] || h['x-autorespond'] || h['x-auto-response-suppress']) {
        return 'header di auto-risposta';
    }
    if (h['list-unsubscribe'] || h['list-id']) return 'messaggio di mailing list';
    if (h['x-failed-recipients'] || h['x-failure-reason']) return 'notifica di mancata consegna';

    const from = email.fromEmail.toLowerCase();
    const localPart = from.split('@')[0] ?? '';
    if (['mailer-daemon', 'postmaster', 'no-reply', 'noreply', 'bounce', 'bounces'].includes(localPart)) {
        return `mittente di sistema: ${from}`;
    }

    // Loop sulle nostre stesse notifiche in uscita
    const ownAddresses = [
        process.env.INBOUND_BOT_EMAIL,
        extractEmailFromSmtpFrom(process.env.SMTP_FROM),
        process.env.SMTP_USER,
    ]
        .filter(Boolean)
        .map(value => String(value).toLowerCase());

    if (ownAddresses.includes(from)) return 'mittente uguale a un indirizzo di sistema';

    if (!from.includes('@')) return 'mittente non valido';

    return null;
}

function extractEmailFromSmtpFrom(value: string | undefined): string | null {
    if (!value) return null;
    const match = value.match(/<([^>]+)>/);
    return (match ? match[1] : value).trim().toLowerCase();
}

// ── Risoluzione mittente / cliente ────────────────────────────────────────

interface SenderResolution {
    /** Profilo dell'autore reale, se il mittente è già censito. */
    profileId: string | null;
    clientId: string | null;
}

export async function resolveSender(email: NormalizedInboundEmail): Promise<SenderResolution> {
    const address = email.fromEmail.toLowerCase();

    const profile = await prisma.profile.findFirst({
        where: { email: { equals: address, mode: 'insensitive' }, isActive: true },
        select: { id: true, clientId: true },
    });
    if (profile) {
        return { profileId: profile.id, clientId: profile.clientId };
    }

    // Corrispondenza esatta sull'email aziendale del cliente
    const byExactEmail = await prisma.client.findFirst({
        where: { email: { equals: address, mode: 'insensitive' }, deletedAt: null },
        select: { id: true },
    });
    if (byExactEmail) return { profileId: null, clientId: byExactEmail.id };

    // Corrispondenza per dominio, solo se non è un dominio di posta generico
    const domain = address.split('@')[1];
    if (domain && !FREEMAIL_DOMAINS.has(domain)) {
        const byDomain = await prisma.client.findFirst({
            where: { email: { endsWith: `@${domain}`, mode: 'insensitive' }, deletedAt: null },
            select: { id: true },
        });
        if (byDomain) return { profileId: null, clientId: byDomain.id };
    }

    return { profileId: null, clientId: null };
}

// ── Corpo del messaggio ───────────────────────────────────────────────────

function extractBody(email: NormalizedInboundEmail): string {
    if (email.text.trim()) return email.text.trim();
    if (email.html) return htmlToText(email.html);
    return '';
}

function senderLabel(email: NormalizedInboundEmail): string {
    return email.fromName ? `${email.fromName} <${email.fromEmail}>` : email.fromEmail;
}

// ── Threading ─────────────────────────────────────────────────────────────

async function findThreadTicketId(email: NormalizedInboundEmail): Promise<string | null> {
    const code = extractTicketCode(email.subject);
    if (code) {
        const ticket = await prisma.ticket.findUnique({
            where: { code },
            select: { id: true, deletedAt: true },
        });
        if (ticket && !ticket.deletedAt) return ticket.id;
    }

    if (email.referenceMessageIds.length > 0) {
        const previous = await prisma.inboundEmail.findFirst({
            where: { messageId: { in: email.referenceMessageIds }, ticketId: { not: null } },
            orderBy: { receivedAt: 'desc' },
            select: { ticketId: true },
        });
        if (previous?.ticketId) return previous.ticketId;
    }

    return null;
}

// ── Allegati ──────────────────────────────────────────────────────────────

async function saveAttachments(
    email: NormalizedInboundEmail,
    ticketId: string,
    uploaderId: string
): Promise<void> {
    for (const attachment of email.attachments) {
        try {
            await storeTicketAttachment({
                ticketId,
                uploadedBy: uploaderId,
                fileName: attachment.fileName,
                mimeType: attachment.mimeType,
                body: attachment.body,
            });
        } catch (error) {
            // Un allegato perso non deve invalidare il ticket già creato.
            console.error(
                `[inbound] salvataggio allegato "${attachment.fileName}" fallito:`,
                error
            );
        }
    }
}

// ── Notifica agli operatori ───────────────────────────────────────────────

async function notifyOperators(params: {
    ticketId: string;
    ticketCode: string;
    title: string;
    sender: string;
}): Promise<void> {
    const roles = (process.env.INBOUND_NOTIFY_ROLES || 'admin,manager')
        .split(',')
        .map(role => role.trim())
        .filter(Boolean) as ('admin' | 'manager' | 'employee' | 'client' | 'client_admin')[];

    if (roles.length === 0) return;

    const recipients = await prisma.profile.findMany({
        where: { role: { in: roles }, isActive: true, deletedAt: null },
        select: { id: true },
    });

    for (const recipient of recipients) {
        await createNotificationSafe({
            userId: recipient.id,
            // L'enum NotificationType non prevede un tipo "ticket creato":
            // si riusa ticket_updated per non alterare l'enum a database.
            type: 'ticket_updated',
            title: `Nuovo ticket da email: ${params.ticketCode}`,
            message: `${params.sender} ha aperto ${params.ticketCode} — ${params.title}`,
            link: `/tickets/${params.ticketId}`,
            metadata: {
                ticket_id: params.ticketId,
                ticket_code: params.ticketCode,
                source: 'email',
                sender: params.sender,
            },
        });
    }
}

// ── Rami principali ───────────────────────────────────────────────────────

async function appendComment(
    email: NormalizedInboundEmail,
    ticketId: string,
    sender: SenderResolution,
    botId: string
): Promise<CommentOutcome> {
    const ticket = await prisma.ticket.findUnique({
        where: { id: ticketId },
        select: { id: true, code: true, status: true, type: true },
    });
    if (!ticket) throw new Error(`Ticket ${ticketId} non trovato`);

    if (ticket.type === 'development') {
        if (!sender.profileId) {
            throw new SkipInboundError('Risposta a issue di sviluppo da mittente non censito');
        }
        const profile = await prisma.profile.findUnique({
            where: { id: sender.profileId },
            select: { role: true, isActive: true, deletedAt: true },
        });
        if (
            !profile?.isActive ||
            profile.deletedAt ||
            profile.role === 'client' ||
            profile.role === 'client_admin'
        ) {
            throw new SkipInboundError('Risposta a issue di sviluppo da utente non interno');
        }
    }

    const body = stripQuotedReply(extractBody(email));
    const authorId = sender.profileId ?? botId;

    // Se il mittente non è censito, il commento è firmato dal bot: l'indirizzo
    // reale va scritto nel testo per non perderlo.
    const content = sender.profileId
        ? body || '(messaggio senza testo)'
        : `**Email da ${senderLabel(email)}**\n\n${body || '(messaggio senza testo)'}`;

    const commentId = await createTicketComment(ticket.id, authorId, content,
        sender.profileId ? undefined : {
            externalSenderEmail: email.fromEmail,
            externalSenderName: senderLabel(email),
        }
    );

    await saveAttachments(email, ticket.id, authorId);

    // Una risposta su un ticket chiuso lo riapre.
    if (ticket.status === 'closed') {
        await updateTicketStatus(ticket.id, 'open', authorId);
    } else if (
        ticket.type === 'development' &&
        (ticket.status === 'done' || ticket.status === 'cancelled')
    ) {
        await updateTicketStatus(ticket.id, 'in_progress', authorId);
    }

    return {
        status: 'comment_added',
        ticketId: ticket.id,
        ticketCode: ticket.code,
        commentId,
    };
}

async function openTicket(
    email: NormalizedInboundEmail,
    sender: SenderResolution,
    botId: string
): Promise<TicketOutcome> {
    const body = extractBody(email);
    const subject = cleanSubject(email.subject);

    const title = truncate(
        subject || body.split('\n').find(line => line.trim())?.trim() || 'Richiesta via email',
        MAX_TITLE_LENGTH
    );

    const description = [
        `Ticket generato automaticamente da email.`,
        `Mittente: ${senderLabel(email)}`,
        email.toEmails.length > 0 ? `Destinatario: ${email.toEmails.join(', ')}` : null,
        `Ricevuta il: ${email.receivedAt.toLocaleString('it-IT')}`,
        '',
        '---',
        '',
        body || '(messaggio senza testo)',
    ]
        .filter(line => line !== null)
        .join('\n');

    const creatorId = sender.profileId ?? botId;

    const ticket = await createTicket({
        title,
        description,
        status: 'open',
        priority: 'medium',
        creatorId,
        clientId: sender.clientId,
        source: 'email',
        senderEmail: email.fromEmail,
        senderName: email.fromName,
        tags: ['email'],
    });

    await saveAttachments(email, ticket.id, creatorId);

    await notifyOperators({
        ticketId: ticket.id,
        ticketCode: ticket.code,
        title,
        sender: senderLabel(email),
    });

    return { status: 'ticket_created', ticketId: ticket.id, ticketCode: ticket.code };
}

// ── Entry point ───────────────────────────────────────────────────────────

/**
 * Registra l'email e la lavora una sola volta.
 *
 * L'unicità di `messageId` è la barriera di idempotenza: i webhook vengono
 * ritentati dal provider e la stessa email può arrivare più volte.
 */
export async function processInboundEmail(
    email: NormalizedInboundEmail
): Promise<IngestOutcome> {
    const claim = await claimInboundEmail(email);
    if (!claim) {
        return { status: 'duplicate', messageId: email.messageId };
    }

    try {
        const skipReason = detectSkipReason(email);
        if (skipReason) {
            await prisma.inboundEmail.update({
                where: { id: claim },
                data: { status: 'skipped', reason: skipReason, processedAt: new Date() },
            });
            return { status: 'skipped', reason: skipReason };
        }

        const [sender, botId, threadTicketId] = await Promise.all([
            resolveSender(email),
            getInboundBotProfileId(),
            findThreadTicketId(email),
        ]);

        const outcome = threadTicketId
            ? await appendComment(email, threadTicketId, sender, botId)
            : await openTicket(email, sender, botId);

        await prisma.inboundEmail.update({
            where: { id: claim },
            data: {
                status: outcome.status,
                ticketId: outcome.ticketId,
                commentId: outcome.status === 'comment_added' ? outcome.commentId : null,
                processedAt: new Date(),
            },
        });

        return outcome;
    } catch (error) {
        if (error instanceof SkipInboundError) {
            const reason = truncate(error.message, 500);
            await prisma.inboundEmail.update({
                where: { id: claim },
                data: { status: 'skipped', reason, processedAt: new Date() },
            });
            return { status: 'skipped', reason };
        }
        // Lo stato `failed` mantiene la traccia e consente il riprocessamento
        // al successivo tentativo del provider.
        await prisma.inboundEmail
            .update({
                where: { id: claim },
                data: {
                    status: 'failed',
                    reason: truncate(String((error as Error)?.message ?? error), 500),
                    processedAt: new Date(),
                },
            })
            .catch(() => undefined);
        throw error;
    }
}

/**
 * Prende in carico l'email. Ritorna l'id della riga da lavorare, oppure
 * `null` se il messaggio è già stato processato.
 */
async function claimInboundEmail(email: NormalizedInboundEmail): Promise<string | null> {
    const data = {
        provider: email.provider,
        providerEventId: email.providerEventId,
        messageId: email.messageId,
        fromEmail: email.fromEmail,
        fromName: email.fromName,
        toEmail: email.toEmails[0] ?? null,
        subject: truncate(email.subject, 500),
        receivedAt: email.receivedAt,
    };

    try {
        const created = await prisma.inboundEmail.create({
            data: { ...data, status: 'processing' },
            select: { id: true },
        });
        return created.id;
    } catch (error) {
        if ((error as { code?: string })?.code !== 'P2002') throw error;
    }

    const existing = await prisma.inboundEmail.findUnique({
        where: { messageId: email.messageId },
        select: { id: true, status: true, receivedAt: true },
    });
    if (!existing) return null;

    const staleThreshold = new Date(Date.now() - STALE_PROCESSING_MINUTES * 60 * 1000);
    const retryable =
        existing.status === 'failed' ||
        (existing.status === 'processing' && existing.receivedAt < staleThreshold);

    if (!retryable) return null;

    await prisma.inboundEmail.update({
        where: { id: existing.id },
        data: { ...data, status: 'processing', reason: null, processedAt: null },
    });
    return existing.id;
}
