import { isInternalActor } from '@/lib/access-policy';
import { NextRequest, NextResponse } from 'next/server';

import { auth } from '@/lib/auth';
import type { ActivityInput, ActivityStatus } from '@/lib/activities/domain';
import { createActivity, listActivities, type ActivityFilters } from '@/lib/dal/activities';

const statuses: ActivityStatus[] = ['open', 'planned', 'in_progress', 'closed'];

export async function GET(request: NextRequest) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    if (!isInternalActor(session.user)) return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });

    try {
        const params = request.nextUrl.searchParams;
        const statusValue = params.get('status');
        if (statusValue && !statuses.includes(statusValue as ActivityStatus)) {
            return NextResponse.json({ error: 'Stato attività non valido' }, { status: 400 });
        }
        const filters: ActivityFilters = {
            startDate: params.get('startDate') || undefined,
            endDate: params.get('endDate') || undefined,
            clientId: params.get('clientId') || undefined,
            commessaId: params.get('commessaId') || undefined,
            ticketId: params.get('ticketId') || undefined,
            status: statusValue as ActivityStatus | undefined,
            operatorId: params.get('operatorId') || undefined,
        };
        return NextResponse.json(await listActivities(session.user, filters));
    } catch (error) {
        console.error('Errore nel caricamento attività:', error);
        return NextResponse.json(
            { error: error instanceof Error ? error.message : 'Errore nel caricamento delle attività' },
            { status: 400 }
        );
    }
}

export async function POST(request: NextRequest) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    if (!isInternalActor(session.user)) return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });

    try {
        const body = await request.json() as ActivityInput;
        return NextResponse.json(await createActivity(session.user, body), { status: 201 });
    } catch (error) {
        console.error('Errore nella creazione attività:', error);
        return NextResponse.json(
            { error: error instanceof Error ? error.message : 'Errore nella creazione dell’attività' },
            { status: 400 }
        );
    }
}
