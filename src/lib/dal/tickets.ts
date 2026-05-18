import { prisma } from '@/lib/prisma';
import { createNotificationSafe } from '@/lib/dal/notifications';
import type { TicketStatus, TicketPriority } from '@prisma/client';

export interface AppTicket {
    id: string;
    code: string;
    title: string;
    description: string | null;
    status: 'open' | 'in_progress' | 'waiting' | 'closed';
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
    commessa: { select: { code: true, name: true } },
    client: { select: { id: true, name: true } },
    product: { select: { id: true, name: true } },
    assignee: { select: { id: true, firstName: true, lastName: true } },
    creator: { select: { id: true, firstName: true, lastName: true } },
} as const;

function mapTicketRow(r: any): AppTicket {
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
        clientName: r.client?.name,
        productId: r.productId,
        productName: r.product?.name,
    };
}

export async function getTickets(): Promise<AppTicket[]> {
    const tickets = await prisma.ticket.findMany({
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
    content: string
): Promise<void> {
    const comment = await prisma.ticketComment.create({
        data: { ticketId, authorId, content },
    });

    // Notifiche (migrato da Trigger Supabase)
    const ticket = await prisma.ticket.findUnique({
        where: { id: ticketId },
    });
    const author = await prisma.profile.findUnique({ where: { id: authorId } });

    if (ticket && author) {
        let authName = `${author.firstName || ''} ${author.lastName || ''}`.trim() || 'Un utente';
        if (author.role === 'client') authName = `Il Cliente ${authName}`;

        const message = `${authName} ha risposto: ${content.substring(0, 100)}${content.length > 100 ? '...' : ''}`;
        const metadata = { ticket_id: ticket.id, ticket_code: ticket.code, comment_id: comment.id, author_id: authorId };

        if (ticket.assigneeId && ticket.assigneeId !== authorId) {
            await createNotificationSafe({
                userId: ticket.assigneeId,
                type: 'comment_added',
                title: `Nuovo commento su ${ticket.code}`,
                message,
                link: `/tickets/${ticket.id}`,
                metadata,
            });
        }

        if (ticket.creatorId && ticket.creatorId !== authorId && ticket.creatorId !== ticket.assigneeId) {
            await createNotificationSafe({
                userId: ticket.creatorId,
                type: 'comment_added',
                title: `Nuovo commento su ${ticket.code}`,
                message,
                link: `/tickets/${ticket.id}`,
                metadata,
            });
        }
    }
}

export async function updateTicketStatus(
    ticketId: string,
    status: AppTicket['status'],
    updaterId?: string
): Promise<void> {
    const old = await prisma.ticket.findUnique({ where: { id: ticketId } });
    if (!old || old.status === status) return;

    await prisma.ticket.update({
        where: { id: ticketId },
        data: { status: status as TicketStatus },
    });

    // Notifiche (migrato da Trigger Supabase)
    if (updaterId) {
        const updater = await prisma.profile.findUnique({ where: { id: updaterId } });
        const updaterName = updater ? `${updater.firstName || ''} ${updater.lastName || ''}`.trim() || 'Qualcuno' : 'Qualcuno';
        
        const lbl: Record<string, string> = { open: 'Aperto', in_progress: 'In Lavorazione', waiting: 'In Attesa', closed: 'Chiuso' };
        const oldLbl = lbl[old.status] || old.status;
        const newLbl = lbl[status] || status;
        
        const message = `${updaterName} ha cambiato lo stato del ticket ${old.code} da "${oldLbl}" a "${newLbl}"`;
        const metadata = { ticket_id: old.id, ticket_code: old.code, old_status: old.status, new_status: status, updated_by: updaterId };

        if (old.assigneeId && old.assigneeId !== updaterId) {
            await createNotificationSafe({
                userId: old.assigneeId, type: 'ticket_updated', title: `Stato aggiornato: ${old.code}`, message, link: `/tickets/${old.id}`, metadata
            });
        }
        if (old.creatorId && old.creatorId !== updaterId && old.creatorId !== old.assigneeId) {
            await createNotificationSafe({
                userId: old.creatorId, type: 'ticket_updated', title: `Stato aggiornato: ${old.code}`, message, link: `/tickets/${old.id}`, metadata
            });
        }
    }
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
}

async function getNextTicketCode(): Promise<string> {
    const last = await prisma.ticket.findFirst({
        where: { code: { startsWith: 'TKT-' } },
        orderBy: { code: 'desc' },
        select: { code: true },
    });
    let seq = 1;
    if (last) {
        const parts = last.code.split('-');
        seq = parseInt(parts[1] ?? '0', 10) + 1;
    }
    return `TKT-${String(seq).padStart(3, '0')}`;
}

export async function createTicket(input: TicketInput): Promise<AppTicket> {
    const code = await getNextTicketCode();
    const ticket = await prisma.ticket.create({
        data: {
            code,
            title: input.title,
            description: input.description ?? null,
            status: (input.status ?? 'open') as TicketStatus,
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
        },
        include: ticketInclude,
    });
    return mapTicketRow(ticket);
}

export async function updateTicket(id: string, input: Partial<TicketInput>, updaterId?: string): Promise<AppTicket> {
    const old = await prisma.ticket.findUnique({ where: { id } });
    if (!old) throw new Error('Not found');

    const data: Record<string, unknown> = {};
    if (input.title !== undefined) data.title = input.title;
    if (input.description !== undefined) data.description = input.description;
    if (input.status !== undefined) data.status = input.status as TicketStatus;
    if (input.priority !== undefined) data.priority = input.priority as TicketPriority;
    if (input.estimatedHours !== undefined) data.estimatedHours = input.estimatedHours;
    if (input.dueDate !== undefined) data.dueDate = input.dueDate ? new Date(input.dueDate) : null;
    if (input.tags !== undefined) data.tags = input.tags;
    if (input.commessaId !== undefined) data.commessaId = input.commessaId || null;
    if (input.assigneeId !== undefined) data.assigneeId = input.assigneeId || null;
    if (input.clientId !== undefined) data.clientId = input.clientId || null;
    if (input.productId !== undefined) data.productId = input.productId || null;

    const ticket = await prisma.ticket.update({
        where: { id },
        data,
        include: ticketInclude,
    });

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
                link: `/tickets/${old.id}`,
                metadata: { ticket_id: old.id, ticket_code: old.code, assigned_by: updaterId }
            });
        }
    }

    return mapTicketRow(ticket);
}

export async function deleteTicket(id: string): Promise<void> {
    await prisma.ticket.delete({ where: { id } });
}
