import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { updateTicketStatus } from '@/lib/dal/tickets';

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    const { status } = await request.json();
    await updateTicketStatus((await params).id, status, session.user.id);
    return NextResponse.json({ success: true });
}
