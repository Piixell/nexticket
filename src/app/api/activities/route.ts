import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { createStandaloneActivity, getAllTicketTimeEntries } from '@/lib/dal/ticket-time-entries';

export async function GET(request: NextRequest) {
    try {
        const session = await auth();
        if (!session?.user) {
            return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
        }

        const { searchParams } = new URL(request.url);
        const startDate = searchParams.get('startDate') || undefined;
        const endDate = searchParams.get('endDate') || undefined;

        const entries = await getAllTicketTimeEntries({
            startDate,
            endDate,
        });

        // Filter to only return standalone activities (no ticket)
        const standaloneActivities = entries.filter(e => e.ticketId === null);

        return NextResponse.json(standaloneActivities);
    } catch (error) {
        console.error('Error fetching activities:', error);
        return NextResponse.json(
            { error: 'Failed to fetch activities' },
            { status: 500 }
        );
    }
}

export async function POST(request: NextRequest) {
    try {
        const session = await auth();
        if (!session?.user) {
            return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
        }

        const body = await request.json();
        const { userId, commessaId, startTime, endTime, hours, description, activityType, billable } = body;

        if (!userId || !startTime || !hours) {
            return NextResponse.json(
                { error: 'Missing required fields: userId, startTime, hours' },
                { status: 400 }
            );
        }

        const entry = await createStandaloneActivity({
            userId,
            commessaId: commessaId || undefined,
            startTime,
            endTime: endTime || undefined,
            hours: parseFloat(hours),
            description: description || undefined,
            activityType: activityType || 'other',
            billable: billable !== undefined ? billable : true,
        });

        return NextResponse.json(entry);
    } catch (error) {
        console.error('Error creating activity:', error);
        return NextResponse.json(
            { error: 'Failed to create activity' },
            { status: 500 }
        );
    }
}