import { isInternalActor } from '@/lib/access-policy';
import { NextRequest, NextResponse } from 'next/server';

import { auth } from '@/lib/auth';
import type { ActivityInput } from '@/lib/activities/domain';
import { canAccessTicket } from '@/lib/authz';
import {
    ActivityForbiddenError,
    ActivityNotFoundError,
    deleteActivity,
    updateActivity,
} from '@/lib/dal/activities';
import { prisma } from '@/lib/prisma';

async function activityBelongsToTicket(activityId: string, ticketId: string) {
    return Boolean(await prisma.activity.findFirst({
        where: { id: activityId, ticketId },
        select: { id: true },
    }));
}

function mutationError(error: unknown) {
    if (error instanceof ActivityNotFoundError) return NextResponse.json({ error: error.message }, { status: 404 });
    if (error instanceof ActivityForbiddenError) return NextResponse.json({ error: error.message }, { status: 403 });
    return NextResponse.json(
        { error: error instanceof Error ? error.message : 'Errore nella gestione dell’attività' },
        { status: 400 }
    );
}

export async function PATCH(
    request: NextRequest,
    { params }: { params: Promise<{ id: string; entryId: string }> }
) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    if (!isInternalActor(session.user)) return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });

    try {
        const { id, entryId } = await params;
        if (!(await canAccessTicket(id, session.user))) {
            return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
        }
        if (!(await activityBelongsToTicket(entryId, id))) {
            return NextResponse.json({ error: 'Attività non trovata sul ticket' }, { status: 404 });
        }
        const body = await request.json() as ActivityInput;
        return NextResponse.json(await updateActivity(session.user, entryId, { ...body, ticketId: id }));
    } catch (error) {
        console.error('Errore nella modifica attività ticket:', error);
        return mutationError(error);
    }
}

export async function DELETE(
    _request: NextRequest,
    { params }: { params: Promise<{ id: string; entryId: string }> }
) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    if (!isInternalActor(session.user)) return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });

    try {
        const { id, entryId } = await params;
        if (!(await canAccessTicket(id, session.user))) {
            return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
        }
        if (!(await activityBelongsToTicket(entryId, id))) {
            return NextResponse.json({ error: 'Attività non trovata sul ticket' }, { status: 404 });
        }
        await deleteActivity(session.user, entryId);
        return new NextResponse(null, { status: 204 });
    } catch (error) {
        console.error('Errore nella cancellazione attività ticket:', error);
        return mutationError(error);
    }
}
