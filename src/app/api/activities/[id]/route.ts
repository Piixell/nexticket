import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { updateStandaloneActivity, deleteStandaloneActivity } from '@/lib/dal/ticket-time-entries';

export async function PATCH(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await auth();
        if (!session?.user) {
            return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
        }

        const { id } = await params;
        const body = await request.json();
        const { startTime, endTime, hours, description, activityType, billable, commessaId } = body;

        const entry = await updateStandaloneActivity(id, {
            startTime: startTime || undefined,
            endTime: endTime || undefined,
            hours: hours ? parseFloat(hours) : undefined,
            description: description || undefined,
            activityType: activityType || undefined,
            billable: billable !== undefined ? billable : undefined,
            commessaId: commessaId || undefined,
        });

        return NextResponse.json(entry);
    } catch (error) {
        console.error('Error updating activity:', error);
        return NextResponse.json(
            { error: 'Failed to update activity' },
            { status: 500 }
        );
    }
}

export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await auth();
        if (!session?.user) {
            return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
        }

        const { id } = await params;
        await deleteStandaloneActivity(id);

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('Error deleting activity:', error);
        return NextResponse.json(
            { error: 'Failed to delete activity' },
            { status: 500 }
        );
    }
}