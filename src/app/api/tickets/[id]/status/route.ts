import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { updateTicketStatus } from '@/lib/dal/tickets';
import { canAccessTicket, isInternalRole } from '@/lib/authz';

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    const id = (await params).id;
    if (!isInternalRole(session.user.role) || !(await canAccessTicket(id, session.user))) {
        return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
    }
    const { status } = await request.json();
    try {
        await updateTicketStatus(id, status, session.user.id);
        return NextResponse.json({ success: true });
    } catch (error) {
        return NextResponse.json({ error: (error as Error).message }, { status: 400 });
    }
}
