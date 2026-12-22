import { isInternalActor } from '@/lib/access-policy';
import { NextRequest, NextResponse } from 'next/server';

import { auth } from '@/lib/auth';
import {
    ActivityForbiddenError,
    ActivityNotFoundError,
    ActivityRecipientMissingError,
    requestActivityReport,
} from '@/lib/dal/activities';

export async function POST(
    _request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    if (!isInternalActor(session.user)) return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });

    try {
        const { id } = await params;
        return NextResponse.json(await requestActivityReport(session.user, id), { status: 201 });
    } catch (error) {
        console.error('Errore nella richiesta rapportino:', error);
        if (error instanceof ActivityNotFoundError) {
            return NextResponse.json({ error: error.message }, { status: 404 });
        }
        if (error instanceof ActivityForbiddenError) {
            return NextResponse.json({ error: error.message }, { status: 403 });
        }
        if (error instanceof ActivityRecipientMissingError) {
            return NextResponse.json({ error: error.message }, { status: 400 });
        }
        return NextResponse.json(
            { error: error instanceof Error ? error.message : 'Errore nella richiesta del rapportino' },
            { status: 400 }
        );
    }
}
