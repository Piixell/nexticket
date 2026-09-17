import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getTicketComments, createTicketComment } from '@/lib/dal/tickets';
import { canAccessTicket } from '@/lib/authz';

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    const id = (await params).id;
    if (!(await canAccessTicket(id, session.user))) {
        return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
    }
    return NextResponse.json(await getTicketComments(id));
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    const id = (await params).id;
    if (!(await canAccessTicket(id, session.user))) {
        return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
    }
    const { content } = await request.json();
    if (!content?.trim()) {
        return NextResponse.json({ error: 'Il commento è obbligatorio' }, { status: 400 });
    }
    await createTicketComment(id, session.user.id!, content.trim());
    return NextResponse.json({ success: true }, { status: 201 });
}
