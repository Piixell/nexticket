import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getTicketById, updateTicket, deleteTicket } from '@/lib/dal/tickets';
import { canAccessTicket, canDeleteTicket, isInternalRole } from '@/lib/authz';

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    const id = (await params).id;
    if (!(await canAccessTicket(id, session.user))) {
        return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
    }
    const ticket = await getTicketById(id);
    if (!ticket) return NextResponse.json({ error: 'Non trovato' }, { status: 404 });
    return NextResponse.json(ticket);
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    const id = (await params).id;
    if (!(await canAccessTicket(id, session.user))) {
        return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
    }
    const body = await request.json();
    delete body.creatorId;
    delete body.type;
    if (!isInternalRole(session.user.role)) {
        delete body.assigneeId;
        delete body.clientId;
        delete body.productId;
        delete body.productModuleId;
        delete body.developmentCategoryId;
    }
    try {
        return NextResponse.json(await updateTicket(id, body, session.user.id));
    } catch (error) {
        return NextResponse.json({ error: (error as Error).message }, { status: 400 });
    }
}

export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    const id = (await params).id;
    if (!(await canDeleteTicket(id, session.user))) {
        return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
    }
    await deleteTicket(id);
    return NextResponse.json({ success: true });
}
