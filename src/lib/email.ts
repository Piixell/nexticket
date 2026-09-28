import nodemailer from 'nodemailer';
import { prisma } from '@/lib/prisma';
import type { NotificationType } from '@prisma/client';
import { notificationEmailHeaders } from '@/lib/commesse/task-notifications';
import type { AppTicket } from '@/lib/dal/tickets';

const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT || '587'),
    secure: process.env.SMTP_PORT === '465',
    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
    },
});

const APP_URL = process.env.EMAIL_APP_URL || process.env.NEXT_PUBLIC_APP_URL || 'https://ticket.nexvia.cloud';
const SMTP_FROM = process.env.SMTP_FROM || 'NexTicket <noreply@nexvia.cloud>';
const RATE_LIMIT_MINUTES = 5;
/** Indirizzo di assistenza su cui vengono raccolte le risposte. */
const INBOUND_ADDRESS = process.env.INBOUND_SUPPORT_ADDRESS || '';

interface EmailTemplateData {
    title: string;
    message: string;
    link?: string;
    type: NotificationType;
    /** Se valorizzato, viene messo in oggetto per agganciare le risposte al ticket. */
    ticketCode?: string;
    origin?: 'commessa_task';
}

function escapeHtml(value: string): string {
    return value.replace(/[&<>"']/g, character => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    })[character] ?? character);
}

/** Avvisa la casella di assistenza per ogni nuovo ticket di supporto. */
export async function sendTicketReceivedEmail(ticket: AppTicket): Promise<boolean> {
    const recipient = 'support@nexvia.cloud';
    const sender = ticket.senderEmail
        ? `${ticket.senderName || ticket.senderEmail} <${ticket.senderEmail}>`
        : `${ticket.creatorFirstName || ''} ${ticket.creatorLastName || ''}`.trim() || 'Utente NexTicket';
    const url = `${APP_URL.replace(/\/$/, '')}/tickets/${encodeURIComponent(ticket.id)}`;
    const subject = `[NexTicket] [${ticket.code}] Nuovo ticket ricevuto: ${ticket.title}`;
    const text = `Nuovo ticket di assistenza ${ticket.code}\n\nTitolo: ${ticket.title}\nDa: ${sender}\nCanale: ${ticket.source === 'email' ? 'Email' : 'Portale'}\n\nApri il ticket: ${url}`;

    try {
        console.info(`[email] Avvio invio avviso per ${ticket.code}`);
        const result = await transporter.sendMail({
            from: 'NexTicket <noreply@nexvia.cloud>',
            to: recipient,
            subject,
            text,
            html: `<p>Nuovo ticket di assistenza <strong>${escapeHtml(ticket.code)}</strong></p>
<p><strong>Titolo:</strong> ${escapeHtml(ticket.title)}<br>
<strong>Da:</strong> ${escapeHtml(sender)}<br>
<strong>Canale:</strong> ${ticket.source === 'email' ? 'Email' : 'Portale'}</p>
<p><a href="${escapeHtml(url)}">Apri il ticket</a></p>`,
            headers: { 'Auto-Submitted': 'auto-generated', 'X-Auto-Response-Suppress': 'All' },
        });
        console.info(`[email] Avviso per ${ticket.code} elaborato dal server SMTP`, {
            messageId: result.messageId,
            accepted: result.accepted.length,
            rejected: result.rejected.length,
        });
        if (result.rejected.length > 0) return false;
        return true;
    } catch (error) {
        console.error(`[email] Invio avviso per ${ticket.code} fallito:`, error);
        return false;
    }
}

/** Avvisa un partecipante quando viene aggiunto un commento a un ticket. */
export async function sendTicketCommentEmail(
    ticket: Pick<AppTicket, 'id' | 'code' | 'title' | 'type'>,
    recipient: string,
    authorName: string,
    content: string
): Promise<boolean> {
    const path = ticket.type === 'development' ? 'sviluppo' : 'tickets';
    const url = `${APP_URL.replace(/\/$/, '')}/${path}/${encodeURIComponent(ticket.id)}`;
    const subject = `[NexTicket] [${ticket.code}] Nuova risposta: ${ticket.title}`;
    const text = `Nuova risposta al ticket ${ticket.code}\n\nTitolo: ${ticket.title}\nDa: ${authorName}\n\n${content}\n\nApri il ticket: ${url}`;

    try {
        const result = await transporter.sendMail({
            from: 'NexTicket <noreply@nexvia.cloud>',
            to: recipient,
            subject,
            text,
            html: `<p>Nuova risposta al ticket <strong>${escapeHtml(ticket.code)}</strong></p>
<p><strong>Titolo:</strong> ${escapeHtml(ticket.title)}<br>
<strong>Da:</strong> ${escapeHtml(authorName)}</p>
<p>${escapeHtml(content).replace(/\r?\n/g, '<br>')}</p>
<p><a href="${escapeHtml(url)}">Apri il ticket</a></p>`,
            headers: { 'Auto-Submitted': 'auto-generated', 'X-Auto-Response-Suppress': 'All' },
        });
        console.info(`[email] Risposta a ${ticket.code} elaborata dal server SMTP`, {
            messageId: result.messageId,
            accepted: result.accepted.length,
            rejected: result.rejected.length,
        });
        return result.accepted.length > 0 && result.rejected.length === 0;
    } catch (error) {
        console.error(`[email] Invio risposta a ${ticket.code} fallito:`, error);
        return false;
    }
}

/** Avvisa un cliente del cambio di stato di un ticket di assistenza. */
export async function sendTicketStatusEmail(
    ticket: Pick<AppTicket, 'id' | 'code' | 'title'>,
    recipient: string,
    oldStatus: string,
    newStatus: string
): Promise<boolean> {
    const url = `${APP_URL.replace(/\/$/, '')}/tickets/${encodeURIComponent(ticket.id)}`;
    const subject = `[NexTicket] [${ticket.code}] Stato aggiornato: ${ticket.title}`;
    const text = `Lo stato del ticket ${ticket.code} è cambiato da "${oldStatus}" a "${newStatus}".\n\nTitolo: ${ticket.title}\n\nApri il ticket: ${url}`;

    try {
        const result = await transporter.sendMail({
            from: 'NexTicket <noreply@nexvia.cloud>',
            to: recipient,
            subject,
            text,
            html: `<p>Lo stato del ticket <strong>${escapeHtml(ticket.code)}</strong> è cambiato da <strong>${escapeHtml(oldStatus)}</strong> a <strong>${escapeHtml(newStatus)}</strong>.</p>
<p><strong>Titolo:</strong> ${escapeHtml(ticket.title)}</p>
<p><a href="${escapeHtml(url)}">Apri il ticket</a></p>`,
            headers: { 'Auto-Submitted': 'auto-generated', 'X-Auto-Response-Suppress': 'All' },
        });
        console.info(`[email] Cambio di stato di ${ticket.code} elaborato dal server SMTP`, {
            messageId: result.messageId,
            accepted: result.accepted.length,
            rejected: result.rejected.length,
        });
        return result.accepted.length > 0 && result.rejected.length === 0;
    } catch (error) {
        console.error(`[email] Invio cambio di stato di ${ticket.code} fallito:`, error);
        return false;
    }
}

const notificationTypeLabels: Record<NotificationType, string> = {
    ticket_assigned: 'Ticket Assegnato',
    ticket_updated: 'Ticket Aggiornato',
    leave_requested: 'Richiesta Ferie',
    leave_approved: 'Ferie Approvate',
    leave_rejected: 'Ferie Rifiutate',
    budget_warning: 'Avviso Budget',
    deadline_approaching: 'Scadenza in Avvicinamento',
    comment_added: 'Nuovo Commento',
};

function getEmailTemplate(data: EmailTemplateData): string {
    const fullLink = escapeHtml(data.link ? `${APP_URL}${data.link}` : APP_URL);
    const typeLabel = notificationTypeLabels[data.type] || 'Notifica';

    return `
<!DOCTYPE html>
<html lang="it">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${escapeHtml(data.title)}</title>
    <style>
        body {
            margin: 0;
            padding: 0;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
            background-color: #f4f4f5;
            color: #18181b;
        }
        .container {
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
        }
        .card {
            background-color: #ffffff;
            border-radius: 12px;
            overflow: hidden;
            box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
        }
        .header {
            background: linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%);
            padding: 24px 32px;
            text-align: center;
        }
        .header h1 {
            color: #ffffff;
            margin: 0;
            font-size: 20px;
            font-weight: 600;
            letter-spacing: -0.025em;
        }
        .badge {
            display: inline-block;
            background-color: rgba(255, 255, 255, 0.2);
            color: #ffffff;
            padding: 4px 12px;
            border-radius: 9999px;
            font-size: 12px;
            font-weight: 500;
            margin-top: 8px;
        }
        .content {
            padding: 32px;
        }
        .title {
            font-size: 18px;
            font-weight: 600;
            color: #18181b;
            margin: 0 0 12px 0;
        }
        .message {
            font-size: 15px;
            line-height: 1.6;
            color: #52525b;
            margin: 0 0 24px 0;
        }
        .button-container {
            text-align: center;
            margin: 28px 0;
        }
        .button {
            display: inline-block;
            background-color: #2563eb;
            color: #ffffff !important;
            text-decoration: none;
            padding: 12px 32px;
            border-radius: 8px;
            font-size: 15px;
            font-weight: 600;
            letter-spacing: -0.01em;
        }
        .button:hover {
            background-color: #1d4ed8;
        }
        .divider {
            height: 1px;
            background-color: #e4e4e7;
            margin: 0;
        }
        .footer {
            padding: 24px 32px;
            text-align: center;
        }
        .footer p {
            font-size: 13px;
            color: #a1a1aa;
            margin: 0 0 8px 0;
        }
        .footer a {
            color: #2563eb;
            text-decoration: none;
        }
        .footer a:hover {
            text-decoration: underline;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="card">
            <div class="header">
                <h1>NexTicket</h1>
                <div class="badge">${typeLabel}</div>
            </div>
            <div class="content">
                <h2 class="title">${escapeHtml(data.title)}</h2>
                <p class="message">${escapeHtml(data.message)}</p>
                ${data.link ? `
                <div class="button-container">
                    <a href="${fullLink}" class="button">Visualizza Risorsa</a>
                </div>
                ` : ''}
            </div>
            <div class="divider"></div>
            <div class="footer">
                <p>Ricevi questa email perché hai abilitato le notifiche email per "${typeLabel}".</p>
                <p><a href="${APP_URL}/impostazioni">Gestisci le preferenze notifiche</a></p>
            </div>
        </div>
    </div>
</body>
</html>
    `.trim();
}

export async function checkRateLimit(userId: string, type: NotificationType): Promise<boolean> {
    const threshold = new Date();
    threshold.setMinutes(threshold.getMinutes() - RATE_LIMIT_MINUTES);

    const recentEmail = await prisma.emailLog.findFirst({
        where: {
            userId,
            type,
            sentAt: { gte: threshold },
        },
    });

    return !recentEmail;
}

export async function logEmailSent(userId: string, type: NotificationType): Promise<void> {
    await prisma.emailLog.create({
        data: { userId, type },
    });
}

export async function sendNotificationEmail(
    to: string,
    data: EmailTemplateData
): Promise<boolean> {
    try {
        const html = getEmailTemplate(data);

        // Il codice ticket in oggetto permette all'ingest di riconoscere le
        // risposte e trasformarle in commenti invece che in nuovi ticket.
        const subject = data.ticketCode
            ? `[NexTicket] [${data.ticketCode}] ${data.title}`
            : `[NexTicket] ${data.title}`;

        await transporter.sendMail({
            ...notificationEmailHeaders(data.origin, SMTP_FROM, INBOUND_ADDRESS),
            to,
            subject,
            html,
        });

        console.log(`Email sent to ${to} for notification type: ${data.type}`);
        return true;
    } catch (error) {
        console.error('Failed to send email:', error);
        return false;
    }
}

export async function shouldSendEmail(userId: string, type: NotificationType): Promise<boolean> {
    const preference = await prisma.notificationPreference.findUnique({
        where: { userId_type: { userId, type } },
    });

    if (preference && !preference.emailEnabled) {
        return false;
    }

    return checkRateLimit(userId, type);
}
