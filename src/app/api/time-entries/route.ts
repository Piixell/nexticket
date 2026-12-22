import { isInternalActor } from '@/lib/access-policy';
import { NextRequest, NextResponse } from 'next/server';

import { auth } from '@/lib/auth';
import { listActivities, type ActivityFilters } from '@/lib/dal/activities';

export async function GET(request: NextRequest) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    if (!isInternalActor(session.user)) return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });

    try {
        const params = request.nextUrl.searchParams;
        const filters: ActivityFilters = {
            startDate: params.get('startDate') || undefined,
            endDate: params.get('endDate') || undefined,
            commessaId: params.get('commessaId') || undefined,
            ticketId: params.get('ticketId') || undefined,
            operatorId: params.get('operatorId') || undefined,
        };
        return NextResponse.json(await listActivities(session.user, filters));
    } catch (error) {
        console.error('Errore nel caricamento delle attività:', error);
        return NextResponse.json(
            { error: error instanceof Error ? error.message : 'Errore nel caricamento delle attività' },
            { status: 400 }
        );
    }
}
