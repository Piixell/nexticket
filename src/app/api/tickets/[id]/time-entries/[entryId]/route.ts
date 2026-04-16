import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { updateTicketTimeEntry, deleteTicketTimeEntry } from '@/lib/dal/ticket-time-entries';

export async function PATCH(
    request: NextRequest,
    { params }: { params: Promise<{ id: string; entryId: string }> }
) {
    try {
        const session = await auth();
        if (!session?.user) {
            return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
        }

        const { entryId } = await params;
        const body = await request.json();

        const entry = await updateTicketTimeEntry(entryId, {
            startTime: body.startTime,
            endTime: body.endTime,
            hours: body.hours,
            description: body.description,
            activityType: body.activityType,
            billable: body.billable,
        });

        return NextResponse.json(entry);
    } catch (error) {
        console.error('Error updating ticket time entry:', error);
        return NextResponse.json(
            { error: 'Failed to update time entry' },
            { status: 500 }
        );
    }
}

export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ id: string; entryId: string }> }
) {
    try {
        const session = await auth();
        if (!session?.user) {
            return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
        }

        const { entryId } = await params;
        await deleteTicketTimeEntry(entryId);

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('Error deleting ticket time entry:', error);
        return NextResponse.json(
            { error: 'Failed to delete time entry' },
            { status: 500 }
        );
    }
}