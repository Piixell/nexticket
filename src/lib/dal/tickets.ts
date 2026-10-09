import { prisma } from '@/lib/prisma';
import { createNotificationSafe } from '@/lib/dal/notifications';
import { sendTicketCommentEmail, sendTicketReceivedEmail, sendTicketStatusEmail } from '@/lib/email';
import type {
    TicketStatus,
    TicketPriority,
    TicketSource,
    TicketType,
    Prisma,
} from '@prisma/client';

export type AppTicketStatus =
    | 'open'
    | 'in_progress'
    | 'waiting'
    | 'closed'
    | 'backlog'
    | 'ready'
    | 'review'
    | 'testing'
    | 'blocked'
    | 'done'
    | 'cancelled';

export interface AppTicket {
    id: string;
    code: string;
    title: string;
    description: string | null;
    status: AppTicketStatus;
    priority: 'low' | 'medium' | 'high' | 'critical';
    estimatedHours: number | null;
    actualHours: number;
    dueDate: string | null;
    tags: string[];
    commessaId: string | null;
    assigneeId: string | null;
    creatorId: string;
    createdAt: string;
    updatedAt: string;
    commessaName?: string;
    commessaCode?: string;
    assigneeFirstName?: string;
    assigneeLastName?: string;
    creatorFirstName?: string;
    creatorLastName?: string;
    clientId: string | null;
    clientName?: string;
    productId: string | null;
    productName?: string;
    source: 'web' | 'email';
    senderEmail: string | null;
    senderName: string | null;
    type: 'support' | 'development';
    developmentCategoryId: string | null;
    developmentCategoryName?: string;
    developmentCategoryColor?: string;
    productModuleId: string | null;
    productModuleCode?: string;
    productModuleDescription?: string;
    commentCount: number;
    attachmentCount: number;
}

export interface AppTicketComment {
    id: string;
    ticketId: string;
    authorId: string;
    content: string;
    createdAt: string;
    updatedAt: string;
    authorFirstName?: string;
    authorLastName?: string;
}

const ticketInclude = {
    commessa: { select: { code: true, name: true, client: { select: { name: true } } } },
    client: { select: { id: true, name: true } },
    product: { select: { id: true, name: true } },
    productModule: { select: { id: true, code: true, description: true } },
    developmentCategory: { select: { id: true, name: true, color: true } },
    assignee: { select: { id: true, firstName: true, lastName: true } },
    creator: { select: { id: true, firstName: true, lastName: true } },
    _count: { select: { comments: true, attachments: true } },
} as const;

type TicketRow = Prisma.TicketGetPayload<{ include: typeof ticketInclude }>;

function mapTicketRow(r: TicketRow): AppTicket {
    return {
        id: r.id,
        code: r.code,
        title: r.title,
        description: r.description,
        status: r.status as AppTicket['status'],
        priority: r.priority as AppTicket['priority'],
        estimatedHours: r.estimatedHours ? Number(r.estimatedHours) : null,
        actualHours: Number(r.actualHours),
        dueDate: r.dueDate ? (r.dueDate instanceof Date ? r.dueDate.toISOString().split('T')[0] : r.dueDate) : null,
        tags: r.tags ?? [],
        commessaId: r.commessaId,
        assigneeId: r.assigneeId,
        creatorId: r.creatorId,
        createdAt: r.createdAt instanceof Date ? r.createdAt.toISOString() : r.createdAt,
        updatedAt: r.updatedAt instanceof Date ? r.updatedAt.toISOString() : r.updatedAt,
        commessaName: r.commessa?.name,
        commessaCode: r.commessa?.code,
        assigneeFirstName: r.assignee?.firstName,
        assigneeLastName: r.assignee?.lastName,
        creatorFirstName: r.creator?.firstName,
        creatorLastName: r.creator?.lastName,
        clientId: r.clientId,
        clientName: r.client?.name ?? r.commessa?.client?.name,
        productId: r.productId,
        productName: r.product?.name,
        source: (r.source ?? 'web') as AppTicket['source'],
        senderEmail: r.senderEmail ?? null,
        senderName: r.senderName ?? null,
        type: (r.type ?? 'support') as AppTicket['type'],
        developmentCategoryId: r.developmentCategoryId ?? null,
        developmentCategoryName: r.developmentCategory?.name,
        developmentCategoryColor: r.developmentCategory?.color,
        productModuleId: r.productModuleId ?? null,
        productModuleCode: r.productModule?.code,
        productModuleDescription: r.productModule?.description,
        commentCount: r._count?.comments ?? 0,
        attachmentCount: r._count?.attachments ?? 0,
    };
}

const SUPPORT_STATUSES = new Set<AppTicketStatus>([
    'open',
    'in_progress',
    'waiting',
    'closed',
]);
const DEVELOPMENT_STATUSES = new Set<AppTicketStatus>([
    'backlog',
    'ready',
    'in_progress',
    'review',
    'testing',
    'blocked',
    'done',
    'cancelled',
]);

function assertValidStatus(type: AppTicket['type'], status: AppTicketStatus): void {
    const allowed = type === 'development' ? DEVELOPMENT_STATUSES : SUPPORT_STATUSES;
    if (!allowed.has(status)) {
        throw new Error('Stato non valido per questa tipologia di ticket');
    }
}

function ticketLink(ticket: { id: string; type?: TicketType }): string {
    return ticket.type === 'development'
        ? `/sviluppo/${ticket.id}`
        : `/tickets/${ticket.id}`;
}

export interface TicketFilters {
    type?: AppTicket['type'];
    clientId?: string;
}

export async function getTickets(filters: TicketFilters = {}): Promise<AppTicket[]> {
    const tickets = await prisma.ticket.findMany({
        where: {
            deletedAt: null,
            ...(filters.type ? { type: filters.type as TicketType } : {}),
            ...(filters.clientId ? { clientId: filters.clientId } : {}),
        },
        orderBy: { updatedAt: 'desc' },
        include: ticketInclude,
    });
    return tickets.map(mapTicketRow);
}

export async function getTicketsForClient(clientId: string): Promise<AppTicket[]> {
    const commesse = await prisma.commessa.findMany({
        where: { clientId },
        select: { id: true },
    });
    const commessaIds = commesse.map(c => c.id);

    const tickets = await prisma.ticket.findMany({
        where: {
            type: 'support',
            deletedAt: null,
            OR: [
                { clientId },
                commessaIds.length > 0 ? { commessaId: { in: commessaIds } } : {}
            ].filter(condition => Object.keys(condition).length > 0)
        },
        orderBy: { updatedAt: 'desc' },
        include: ticketInclude,
    });
    return tickets.map(mapTicketRow);
}

export async function getTicketById(id: string): Promise<AppTicket | null> {
    const ticket = await prisma.ticket.findUnique({
        where: { id },
        include: ticketInclude,
    });
    if (!ticket) return null;
    return mapTicketRow(ticket);
}

export async function getTicketComments(ticketId: string): Promise<AppTicketComment[]> {
    const comments = await prisma.ticketComment.findMany({
        where: { ticketId },
        orderBy: { createdAt: 'asc' },
        include: { author: { select: { id: true, firstName: true, lastName: true } } },
    });
    return comments.map(r => ({
        id: r.id,
        ticketId: r.ticketId,
        authorId: r.authorId,
        content: r.content,
        createdAt: r.createdAt.toISOString(),
        updatedAt: r.updatedAt.toISOString(),
        authorFirstName: r.author?.firstName,
        authorLastName: r.author?.lastName,
    }));
}

export async function createTicketComment(
    ticketId: string,
    authorId: string,
    content: string,
    options?: { externalSenderEmail?: string; externalSenderName?: string }
): Promise<string> {
    const ticket = await prisma.ticket.findUnique({
        where: { id: ticketId },
        include: {
            client: { select: { email: true } },
            commessa: { select: { clientId: true, client: { select: { email: true } } } },
        },
    });
    const author = await prisma.profile.findUnique({ where: { id: authorId } });
    const reactivateFromStatus = ticket && !ticket.deletedAt && ticket.type === 'support'
        && (author?.role === 'client' || author?.role === 'client_admin')
        && (ticket.status === 'closed' || ticket.status === 'waiting')
        ? ticket.status : null;

    const { comment, reactivated } = reactivateFromStatus
        ? await prisma.$transaction(async tx => {
            const comment = await tx.ticketComment.create({ data: { ticketId, authorId, content } });
            // Il filtro evita di sovrascrivere uno stato modificato nel frattempo.
            const changed = await tx.ticket.updateMany({
                where: { id: ticketId, type: 'support', deletedAt: null, status: reactivateFromStatus },
                data: { status: 'in_progress' },
            });
            const reactivated = changed.count > 0
                ? await tx.ticket.findUnique({ where: { id: ticketId }, include: ticketInclude })
                : null;
            return { comment, reactivated };
        })
        : {
            comment: await prisma.ticketComment.create({ data: { ticketId, authorId, content } }),
            reactivated: null,
        };

    if (reactivated && reactivateFromStatus) {
        await notifyTicketStatusChange(mapTicketRow(reactivated), reactivateFromStatus, authorId, options?.externalSenderEmail);
    }

    // Notifiche (migrato da Trigger Supabase)
    if (ticket && author) {
        let authName = options?.externalSenderName || `${author.firstName || ''} ${author.lastName || ''}`.trim() || 'Un utente';
        if (!options?.externalSenderEmail && (author.role === 'client' || author.role === 'client_admin')) {
            authName = `Il Cliente ${authName}`;
        }

        const message = `${authName} ha risposto: ${content.substring(0, 100)}${content.length > 100 ? '...' : ''}`;
        const metadata = {
            ticket_id: ticket.id,
            ticket_code: ticket.code,
            comment_id: comment.id,
            author_id: authorId,
            skip_email: true,
        };

        if (ticket.assigneeId && ticket.assigneeId !== authorId) {
            await createNotificationSafe({
                userId: ticket.assigneeId,
                type: 'comment_added',
                title: `Nuovo commento su ${ticket.code}`,
                message,
                link: ticketLink(ticket),
                metadata: { ...metadata, ticket_type: ticket.type },
            });
        }

        if (ticket.creatorId && ticket.creatorId !== authorId && ticket.creatorId !== ticket.assigneeId) {
            await createNotificationSafe({
                userId: ticket.creatorId,
                type: 'comment_added',
                title: `Nuovo commento su ${ticket.code}`,
                message,
                link: ticketLink(ticket),
                metadata: { ...metadata, ticket_type: ticket.type },
            });
        }

        try {
            const participantIds = [...new Set([ticket.assigneeId, ticket.creatorId]
                .filter((id): id is string => Boolean(id) && id !== authorId))];
            const participants = await prisma.profile.findMany({
                where: { id: { in: participantIds }, isActive: true, deletedAt: null },
                select: { email: true, role: true },
            });
            const authorEmail = (options?.externalSenderEmail || author.email).trim().toLowerCase();
            const recipients = new Map<string, string>();
            const addRecipient = (email: string | null | undefined) => {
                const address = email?.trim();
                if (address && address.toLowerCase() !== authorEmail) {
                    recipients.set(address.toLowerCase(), address);
                }
            };
            const fromClient = Boolean(options?.externalSenderEmail)
                || author.role === 'client'
                || author.role === 'client_admin';

            participants.forEach(participant => addRecipient(participant.email));
            if (ticket.type === 'support') {
                addRecipient(ticket.senderEmail);
                if (fromClient) {
                    addRecipient('support@nexvia.cloud');
                } else if (!ticket.senderEmail && !participants.some(participant =>
                    participant.role === 'client' || participant.role === 'client_admin'
                )) {
                    const clientEmail = ticket.client?.email ?? ticket.commessa?.client?.email;
                    if (clientEmail) {
                        addRecipient(clientEmail);
                    } else {
                        const clientId = ticket.clientId ?? ticket.commessa?.clientId;
                        if (clientId) {
                            const clientUsers = await prisma.profile.findMany({
                                where: {
                                    clientId,
                                    role: { in: ['client_admin', 'client'] },
                                    isActive: true,
                                    deletedAt: null,
                                },
                                select: { email: true, role: true },
                            });
                            const admins = clientUsers.filter(user => user.role === 'client_admin');
                            (admins.length ? admins : clientUsers).forEach(user => addRecipient(user.email));
                        }
                    }
                }
            }

            await Promise.all([...recipients.values()].map(recipient =>
                sendTicketCommentEmail(ticket, recipient, authName, content)
            ));
        } catch (error) {
            console.error(`[email] Avvisi per il commento su ${ticket.code} non riusciti:`, error);
        }
    }

    return comment.id;
}

const STATUS_LABELS: Record<AppTicketStatus, string> = {
    open: 'Aperto',
    in_progress: 'In sviluppo',
    waiting: 'In attesa',
    closed: 'Chiuso',
    backlog: 'Backlog',
    ready: 'Preso in carico',
    review: 'Revisione',
    testing: 'Test',
    blocked: 'Bloccato',
    done: 'Completato',
    cancelled: 'Annullato',
};

async function notifyTicketStatusChange(
    ticket: AppTicket,
    oldStatus: AppTicketStatus,
    updaterId?: string,
    externalUpdaterEmail?: string
): Promise<void> {
    try {
        const updater = updaterId
            ? await prisma.profile.findUnique({ where: { id: updaterId }, select: { email: true, firstName: true, lastName: true } })
            : null;
        const updaterName = updater
            ? `${updater.firstName || ''} ${updater.lastName || ''}`.trim() || 'Qualcuno'
            : 'NexTicket';
        const oldLabel = ticket.type === 'support' && oldStatus === 'in_progress' ? 'In corso' : STATUS_LABELS[oldStatus];
        const newLabel = ticket.type === 'support' && ticket.status === 'in_progress' ? 'In corso' : STATUS_LABELS[ticket.status];
        const message = `${updaterName} ha cambiato lo stato del ticket ${ticket.code} da "${oldLabel}" a "${newLabel}"`;
        const metadata = {
            ticket_id: ticket.id,
            ticket_code: ticket.code,
            ticket_type: ticket.type,
            old_status: oldStatus,
            new_status: ticket.status,
            updated_by: updaterId,
        };
        const title = `Stato aggiornato: ${ticket.code}`;

        if (ticket.type === 'support') {
            const details = await prisma.ticket.findUnique({
                where: { id: ticket.id },
                select: {
                    clientId: true,
                    senderEmail: true,
                    client: { select: { email: true } },
                    commessa: { select: { clientId: true, client: { select: { email: true } } } },
                },
            });
            // L'accesso cliente accetta sia il cliente del ticket sia quello della commessa.
            const clientIds = [...new Set([details?.clientId, details?.commessa?.clientId]
                .filter((id): id is string => Boolean(id)))];
            const clientUsers = await prisma.profile.findMany({
                where: {
                    role: { in: ['client', 'client_admin'] },
                    isActive: true,
                    deletedAt: null,
                    clientId: { in: clientIds },
                },
                select: {
                    id: true,
                    email: true,
                    notificationPreferences: {
                        where: { type: 'ticket_updated' },
                        select: { emailEnabled: true },
                    },
                },
            });
            const knownClientEmails = new Set(clientUsers.map(user => user.email.trim().toLowerCase()));
            const excludedEmail = (externalUpdaterEmail || updater?.email || '').trim().toLowerCase();
            const mailRecipients = new Map<string, string>();
            const addMailRecipient = (email: string | null | undefined) => {
                const address = email?.trim();
                if (address && address.toLowerCase() !== excludedEmail) {
                    mailRecipients.set(address.toLowerCase(), address);
                }
            };

            await Promise.all(clientUsers.filter(user => user.id !== updaterId).map(async user => {
                await createNotificationSafe({
                    userId: user.id,
                    type: 'ticket_updated',
                    title,
                    message,
                    link: ticketLink(ticket),
                    metadata: { ...metadata, skip_email: true },
                });
                if (user.notificationPreferences[0]?.emailEnabled !== false) {
                    addMailRecipient(user.email);
                }
            }));

            const addExternalRecipient = (email: string | null | undefined) => {
                if (email && !knownClientEmails.has(email.trim().toLowerCase())) {
                    addMailRecipient(email);
                }
            };
            addExternalRecipient(details?.client?.email);
            addExternalRecipient(details?.commessa?.client?.email);
            if (details?.senderEmail) {
                const senderProfile = await prisma.profile.findFirst({
                    where: { email: { equals: details.senderEmail, mode: 'insensitive' } },
                    select: { role: true, clientId: true },
                });
                if (!senderProfile || (
                    (senderProfile.role === 'client' || senderProfile.role === 'client_admin')
                    && senderProfile.clientId && clientIds.includes(senderProfile.clientId)
                )) {
                    addExternalRecipient(details.senderEmail);
                }
            }
            await Promise.all([...mailRecipients.values()].map(recipient =>
                sendTicketStatusEmail(ticket, recipient, oldLabel, newLabel)
            ));
        }

        if (updaterId) {
            const participantIds = [...new Set([ticket.assigneeId, ticket.creatorId]
                .filter((id): id is string => Boolean(id) && id !== updaterId))];
            const internalRecipients = await prisma.profile.findMany({
                where: {
                    id: { in: participantIds },
                    role: { in: ['employee', 'manager', 'admin'] },
                    isActive: true,
                    deletedAt: null,
                },
                select: { id: true },
            });
            await Promise.all(internalRecipients.map(user => createNotificationSafe({
                userId: user.id,
                type: 'ticket_updated',
                title,
                message,
                link: ticketLink(ticket),
                metadata,
            })));
        }
    } catch (error) {
        console.error(`[notifications] Avvisi per il cambio di stato di ${ticket.code} non riusciti:`, error);
    }
}

export async function updateTicketStatus(
    ticketId: string,
    status: AppTicket['status'],
    updaterId?: string,
    externalUpdaterEmail?: string
): Promise<void> {
    const old = await prisma.ticket.findUnique({ where: { id: ticketId } });
    if (!old || old.status === status) return;
    // Il processore email può ancora chiedere "open" usando lo stato precedente al commento.
    if (externalUpdaterEmail && updaterId && old.type === 'support' && old.status === 'in_progress' && status === 'open') {
        const updater = await prisma.profile.findUnique({ where: { id: updaterId }, select: { role: true } });
        if (updater?.role === 'client' || updater?.role === 'client_admin') return;
    }
    assertValidStatus(old.type, status);

    const updated = await prisma.ticket.update({
        where: { id: ticketId },
        data: { status: status as TicketStatus },
        include: ticketInclude,
    });
    await notifyTicketStatusChange(mapTicketRow(updated), old.status as AppTicketStatus, updaterId, externalUpdaterEmail);
}

// ── CRUD ──

export interface TicketInput {
    title: string;
    description?: string;
    status?: AppTicket['status'];
    priority?: AppTicket['priority'];
    estimatedHours?: number | null;
    dueDate?: string | null;
    tags?: string[];
    commessaId?: string | null;
    assigneeId?: string | null;
    creatorId: string;
    clientId?: string | null;
    productId?: string | null;
    source?: AppTicket['source'];
    senderEmail?: string | null;
    senderName?: string | null;
    type?: AppTicket['type'];
    developmentCategoryId?: string | null;
    productModuleId?: string | null;
}

/**
 * Progressivo numerico del codice ticket.
 *
 * L'ordinamento va fatto sul valore numerico, non sulla stringa: in ordine
 * lessicografico 'TKT-999' risulta maggiore di 'TKT-1000' e il progressivo
 * resterebbe bloccato oltre il 999esimo ticket.
 */
async function getNextTicketSeq(type: AppTicket['type']): Promise<number> {
    const prefix = type === 'development' ? 'DEV-' : 'TKT-';
    const rows = await prisma.$queryRaw<{ max_seq: bigint | number | null }[]>`
        SELECT MAX(CAST(SUBSTRING(code FROM 5) AS INTEGER)) AS max_seq
        FROM tickets
        WHERE code LIKE ${`${prefix}%`}
          AND SUBSTRING(code FROM 5) ~ '^[0-9]+$'
    `;
    const max = rows[0]?.max_seq;
    return (max === null || max === undefined ? 0 : Number(max)) + 1;
}

function formatTicketCode(seq: number, type: AppTicket['type']): string {
    const prefix = type === 'development' ? 'DEV' : 'TKT';
    return `${prefix}-${String(seq).padStart(type === 'development' ? 4 : 3, '0')}`;
}

const CODE_MAX_ATTEMPTS = 5;

async function notifyInternalUsersOfNewTicket(ticket: AppTicket): Promise<void> {
    try {
        const users = await prisma.profile.findMany({
            where: {
                role: { in: ['employee', 'manager', 'admin'] },
                isActive: true,
                deletedAt: null,
                id: { not: ticket.creatorId },
            },
            select: { id: true },
        });
        const sender = ticket.senderEmail
            ? ticket.senderName || ticket.senderEmail
            : `${ticket.creatorFirstName || ''} ${ticket.creatorLastName || ''}`.trim() || 'Un utente';

        await Promise.all(users.map(user => createNotificationSafe({
            userId: user.id,
            type: 'ticket_updated',
            title: `Nuovo ticket: ${ticket.code}`,
            message: `${sender} ha aperto ${ticket.code} — ${ticket.title}`,
            link: ticketLink(ticket),
            metadata: {
                ticket_id: ticket.id,
                ticket_code: ticket.code,
                ticket_type: ticket.type,
                source: ticket.source,
                creator_id: ticket.creatorId,
                skip_email: true,
            },
        })));
    } catch (error) {
        console.error(`[notifications] Avvisi per il nuovo ticket ${ticket.code} non riusciti:`, error);
    }
}

export interface TicketCreationAttachments {
    id: string;
    attachments: {
        id: string;
        fileName: string;
        filePath: string;
        fileSize: number;
        mimeType: string;
        uploadedBy: string;
    }[];
}

export async function createTicket(input: TicketInput, prepared?: TicketCreationAttachments): Promise<AppTicket> {
    const type = input.type ?? 'support';
    if (!input.title.trim()) throw new Error('Il titolo è obbligatorio');
    if (type === 'development') {
        if (!input.productId) throw new Error('Il prodotto è obbligatorio');
        if (!input.developmentCategoryId) {
            throw new Error('La categoria di sviluppo è obbligatoria');
        }
        if (input.productModuleId) {
            const productModule = await prisma.productModule.findFirst({
                where: { id: input.productModuleId, productId: input.productId },
                select: { id: true },
            });
            if (!productModule) throw new Error('Il modulo non appartiene al prodotto selezionato');
        }
    }
    const status = input.status ?? (type === 'development' ? 'backlog' : 'open');
    assertValidStatus(type, status);

    const data = {
        title: input.title.trim(),
        description: input.description ?? null,
        status: status as TicketStatus,
        priority: (input.priority ?? 'medium') as TicketPriority,
        estimatedHours: input.estimatedHours ?? null,
        actualHours: 0,
        dueDate: input.dueDate ? new Date(input.dueDate) : null,
        tags: input.tags ?? [],
        commessaId: input.commessaId || null,
        assigneeId: input.assigneeId || null,
        creatorId: input.creatorId,
        clientId: input.clientId || null,
        productId: input.productId || null,
        source: (input.source ?? 'web') as TicketSource,
        senderEmail: input.senderEmail ?? null,
        senderName: input.senderName ?? null,
        type: type as TicketType,
        developmentCategoryId: input.developmentCategoryId || null,
        productModuleId: input.productModuleId || null,
    };

    // `code` ha un vincolo unique: due creazioni concorrenti (es. due email in
    // arrivo insieme) calcolano lo stesso progressivo. Si ritenta rileggendo
    // il massimo dal database a ogni tentativo.
    for (let attempt = 0; attempt < CODE_MAX_ATTEMPTS; attempt++) {
        const seq = await getNextTicketSeq(type);
        try {
            const ticket = await prisma.ticket.create({
                data: {
                    ...data, code: formatTicketCode(seq, type),
                    ...(prepared ? { id: prepared.id, attachments: { create: prepared.attachments } } : {}),
                },
                include: ticketInclude,
            });
            const created = mapTicketRow(ticket);
            if (created.type === 'support') {
                // L'invio è atteso qui: una funzione serverless potrebbe terminare subito dopo la risposta.
                await sendTicketReceivedEmail(created);
            }
            await notifyInternalUsersOfNewTicket(created);
            return created;
        } catch (error) {
            const errCode = (error as { code?: string })?.code;
            const target = (error as { meta?: { target?: unknown } })?.meta?.target;
            const isCodeConflict =
                errCode === 'P2002' &&
                (Array.isArray(target)
                    ? target.includes('code')
                    : String(target ?? '').includes('code'));

            if (!isCodeConflict) throw error;
        }
    }

    throw new Error('Impossibile generare un codice ticket univoco dopo più tentativi');
}

export async function updateTicket(id: string, input: Partial<TicketInput>, updaterId?: string): Promise<AppTicket> {
    const old = await prisma.ticket.findUnique({ where: { id } });
    if (!old) throw new Error('Not found');

    const data: Record<string, unknown> = {};
    if (input.title !== undefined) data.title = input.title;
    if (input.description !== undefined) data.description = input.description;
    if (input.status !== undefined) {
        assertValidStatus(old.type, input.status);
        data.status = input.status as TicketStatus;
    }
    if (input.priority !== undefined) data.priority = input.priority as TicketPriority;
    if (input.estimatedHours !== undefined) data.estimatedHours = input.estimatedHours;
    if (input.dueDate !== undefined) data.dueDate = input.dueDate ? new Date(input.dueDate) : null;
    if (input.tags !== undefined) data.tags = input.tags;
    if (input.commessaId !== undefined) data.commessaId = input.commessaId || null;
    if (input.assigneeId !== undefined) data.assigneeId = input.assigneeId || null;
    if (input.clientId !== undefined) data.clientId = input.clientId || null;
    if (input.productId !== undefined) data.productId = input.productId || null;
    if (input.developmentCategoryId !== undefined) {
        data.developmentCategoryId = input.developmentCategoryId || null;
    }
    if (input.productModuleId !== undefined) {
        if (input.productModuleId) {
            const productId = input.productId ?? old.productId;
            const productModule = await prisma.productModule.findFirst({
                where: { id: input.productModuleId, productId: productId ?? undefined },
                select: { id: true },
            });
            if (!productModule || !productId) {
                throw new Error('Il modulo non appartiene al prodotto selezionato');
            }
        }
        data.productModuleId = input.productModuleId || null;
    }

    const ticket = await prisma.ticket.update({
        where: { id },
        data,
        include: ticketInclude,
    });

    if (input.status !== undefined && input.status !== old.status) {
        await notifyTicketStatusChange(mapTicketRow(ticket), old.status as AppTicketStatus, updaterId);
    }

    // Notifica assegnazione (se cambiata)
    if (updaterId && data.assigneeId !== undefined && data.assigneeId !== old.assigneeId && data.assigneeId !== null) {
        if (data.assigneeId !== updaterId && typeof data.assigneeId === 'string') {
            const updater = await prisma.profile.findUnique({ where: { id: updaterId } });
            const updaterName = updater ? `${updater.firstName || ''} ${updater.lastName || ''}`.trim() || 'Qualcuno' : 'Qualcuno';
            await createNotificationSafe({
                userId: data.assigneeId,
                type: 'ticket_updated',
                title: `Ticket assegnato: ${old.code}`,
                message: `${updaterName} ti ha assegnato il ticket ${old.code}`,
                link: ticketLink(old),
                metadata: {
                    ticket_id: old.id,
                    ticket_code: old.code,
                    ticket_type: old.type,
                    assigned_by: updaterId,
                }
            });
        }
    }

    return mapTicketRow(ticket);
}

export async function deleteTicket(id: string): Promise<void> {
    await prisma.ticket.delete({ where: { id } });
}
