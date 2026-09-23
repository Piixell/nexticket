import 'server-only';

import { prisma } from '@/lib/prisma';
import type { UserRole } from '@prisma/client';

export type SessionActor = {
    id?: string | null;
    role?: string | null;
    clientId?: string | null;
};

const INTERNAL_ROLES = new Set<UserRole>(['admin', 'manager', 'employee']);

export function isInternalRole(role: string | null | undefined): boolean {
    return INTERNAL_ROLES.has(role as UserRole);
}

export function isClientRole(role: string | null | undefined): boolean {
    return role === 'client' || role === 'client_admin';
}

export async function canAccessTicket(
    ticketId: string,
    actor: SessionActor
): Promise<boolean> {
    if (!actor.id || !actor.role) return false;
    if (isInternalRole(actor.role)) return true;
    if (!isClientRole(actor.role) || !actor.clientId) return false;

    const ticket = await prisma.ticket.findFirst({
        where: {
            id: ticketId,
            deletedAt: null,
            type: 'support',
            OR: [
                { clientId: actor.clientId },
                { commessa: { clientId: actor.clientId } },
            ],
        },
        select: { id: true },
    });

    return Boolean(ticket);
}

export async function canDeleteTicket(
    ticketId: string,
    actor: SessionActor
): Promise<boolean> {
    if (!actor.id || !actor.role) return false;

    const ticket = await prisma.ticket.findUnique({
        where: { id: ticketId },
        select: { type: true },
    });
    if (!ticket) return false;

    if (ticket.type === 'development') {
        return actor.role === 'admin' || actor.role === 'manager';
    }

    return isInternalRole(actor.role) && canAccessTicket(ticketId, actor);
}
