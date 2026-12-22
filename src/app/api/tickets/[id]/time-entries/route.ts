import { isInternalActor } from '@/lib/access-policy';
import { NextRequest, NextResponse } from 'next/server';

import { auth } from '@/lib/auth';
import type { ActivityInput } from '@/lib/activities/domain';
import { canAccessTicket } from '@/lib/authz';
import { createActivity, listActivities } from '@/lib/dal/activities';

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    if (!isInternalActor(session.user)) return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });

    try {
        const { id } = await params;
        if (!(await canAccessTicket(id, session.user))) {
            return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
        }
        const activities = await listActivities(session.user, { ticketId: id });
        if (request.nextUrl.searchParams.get('summary') !== 'true') {
            return NextResponse.json(activities);
        }

        const grouped = new Map<string, {
            userId: string;
            firstName: string;
            lastName: string;
            entryCount: number;
            totalHours: number;
            billableHours: number;
            nonBillableHours: number;
        }>();
        activities.forEach(activity => {
            const row = grouped.get(activity.creatorId) || {
                userId: activity.creatorId,
                firstName: activity.creatorFirstName,
                lastName: activity.creatorLastName,
                entryCount: 0,
                totalHours: 0,
                billableHours: 0,
                nonBillableHours: 0,
            };
            const hours = activity.durationMinutes / 60;
            row.entryCount += 1;
            row.totalHours += hours;
            if (activity.commessaBillable) row.billableHours += hours;
            else row.nonBillableHours += hours;
            grouped.set(activity.creatorId, row);
        });
        return NextResponse.json([...grouped.values()]);
    } catch (error) {
        console.error('Errore nel caricamento attività ticket:', error);
        return NextResponse.json({ error: 'Errore nel caricamento delle attività' }, { status: 500 });
    }
}

export async function POST(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    if (!isInternalActor(session.user)) return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });

    try {
        const { id } = await params;
        if (!(await canAccessTicket(id, session.user))) {
            return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
        }
        const body = await request.json() as ActivityInput;
        return NextResponse.json(
            await createActivity(session.user, { ...body, ticketId: id }),
            { status: 201 }
        );
    } catch (error) {
        console.error('Errore nella creazione attività ticket:', error);
        return NextResponse.json(
            { error: error instanceof Error ? error.message : 'Errore nella creazione dell’attività' },
            { status: 400 }
        );
    }
}
