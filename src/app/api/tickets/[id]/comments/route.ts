import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getTicketComments, createTicketComment } from '@/lib/dal/tickets';

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    return NextResponse.json(await getTicketComments((await params).id));
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    const { content, authorId } = await request.json();
    const finalAuthorId = authorId ?? session.user.id!;
    await createTicketComment((await params).id, finalAuthorId, content);
    return NextResponse.json({ success: true }, { status: 201 });
}
