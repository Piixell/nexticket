import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getTicketTimeEntries, createTicketTimeEntry, getTimeEntrySummaryByOperator } from '@/lib/dal/ticket-time-entries';
import { canAccessTicket, isInternalRole } from '@/lib/authz';

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await auth();
        if (!session?.user) {
            return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
        }

        const { id } = await params;
        if (!(await canAccessTicket(id, session.user))) {
            return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
        }
        const { searchParams } = new URL(request.url);
        const summary = searchParams.get('summary') === 'true';

        if (summary) {
            const data = await getTimeEntrySummaryByOperator(id);
            return NextResponse.json(data);
        }

        const data = await getTicketTimeEntries(id);
        return NextResponse.json(data);
    } catch (error) {
        console.error('Error fetching ticket time entries:', error);
        return NextResponse.json(
            { error: 'Failed to fetch time entries' },
            { status: 500 }
        );
    }
}

export async function POST(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await auth();
        if (!session?.user) {
            return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
        }

        const { id } = await params;
        if (!(await canAccessTicket(id, session.user))) {
            return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
        }
        const body = await request.json();

        const entry = await createTicketTimeEntry({
            ticketId: id,
            userId:
                isInternalRole(session.user.role) && body.userId
                    ? body.userId
                    : session.user.id,
            startTime: body.startTime,
            endTime: body.endTime,
            hours: body.hours,
            description: body.description,
            activityType: body.activityType,
            billable: body.billable,
        });

        return NextResponse.json(entry, { status: 201 });
    } catch (error) {
        console.error('Error creating ticket time entry:', error);
        return NextResponse.json(
            { error: 'Failed to create time entry' },
            { status: 500 }
        );
    }
}
