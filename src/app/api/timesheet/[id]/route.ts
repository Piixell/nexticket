import { isInternalActor, workOwnerScope, canManageWork } from '@/lib/access-policy';
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { deleteTimesheetEntry, updateTimesheetEntry, approveTimesheetEntry, getTimesheetEntryById } from '@/lib/dal/timesheet';

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const session = await auth();
        if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
        if (!isInternalActor(session.user)) return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
        const entry = await getTimesheetEntryById((await params).id, workOwnerScope(session.user));
        if (!entry) return NextResponse.json({ error: 'Entry non trovata' }, { status: 404 });
        return NextResponse.json(entry);
    } catch (error) {
        console.error('Error fetching timesheet entry:', error);
        return NextResponse.json({ error: 'Errore interno' }, { status: 500 });
    }
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const session = await auth();
        if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
        if (!isInternalActor(session.user)) return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });

        const id = (await params).id;
        const body = await request.json();

        const ownerId = workOwnerScope(session.user);
        if (!(await getTimesheetEntryById(id, ownerId))) {
            return NextResponse.json({ error: 'Entry non trovata' }, { status: 404 });
        }

        // Handle approve action
        if (body.action === 'approve') {
            if (!canManageWork(session.user)) {
                return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
            }
            const entry = await approveTimesheetEntry(id, session.user.id!);
            return NextResponse.json(entry);
        }

        // Handle update action
        const { commessaId, ticketId, date, hours, description, billable } = body;
        const entry = await updateTimesheetEntry(id, {
            ...(commessaId !== undefined ? { commessaId } : {}),
            ...(ticketId !== undefined ? { ticketId } : {}),
            ...(date !== undefined ? { date } : {}),
            ...(hours !== undefined ? { hours } : {}),
            ...(description !== undefined ? { description } : {}),
            ...(billable !== undefined ? { billable } : {}),
        }, ownerId);

        return NextResponse.json(entry);
    } catch (error) {
        console.error('Error updating timesheet entry:', error);
        return NextResponse.json({ error: 'Errore interno' }, { status: 500 });
    }
}

export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const session = await auth();
        if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
        if (!isInternalActor(session.user)) return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
        const id = (await params).id;
        const ownerId = workOwnerScope(session.user);
        if (!(await getTimesheetEntryById(id, ownerId))) {
            return NextResponse.json({ error: 'Entry non trovata' }, { status: 404 });
        }
        await deleteTimesheetEntry(id, ownerId);
        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('Error deleting timesheet entry:', error);
        return NextResponse.json({ error: 'Errore interno' }, { status: 500 });
    }
}
