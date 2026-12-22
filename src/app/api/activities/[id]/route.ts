import { isInternalActor } from '@/lib/access-policy';
import { NextRequest, NextResponse } from 'next/server';

import { auth } from '@/lib/auth';
import type { ActivityInput } from '@/lib/activities/domain';
import {
    ActivityForbiddenError,
    ActivityNotFoundError,
    deleteActivity,
    updateActivity,
} from '@/lib/dal/activities';

function activityError(error: unknown) {
    if (error instanceof ActivityNotFoundError) {
        return NextResponse.json({ error: error.message }, { status: 404 });
    }
    if (error instanceof ActivityForbiddenError) {
        return NextResponse.json({ error: error.message }, { status: 403 });
    }
    return NextResponse.json(
        { error: error instanceof Error ? error.message : 'Errore nella gestione dell’attività' },
        { status: 400 }
    );
}

export async function PATCH(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    if (!isInternalActor(session.user)) return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });

    try {
        const { id } = await params;
        const body = await request.json() as ActivityInput;
        return NextResponse.json(await updateActivity(session.user, id, body));
    } catch (error) {
        console.error('Errore nella modifica attività:', error);
        return activityError(error);
    }
}

export async function DELETE(
    _request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    if (!isInternalActor(session.user)) return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });

    try {
        const { id } = await params;
        await deleteActivity(session.user, id);
        return new NextResponse(null, { status: 204 });
    } catch (error) {
        console.error('Errore nella cancellazione attività:', error);
        return activityError(error);
    }
}
