import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getCommessaById, updateCommessa, deleteCommessa, getAssignmentsByCommessa, getTicketsByCommessa, getTimesheetByCommessa } from '@/lib/dal/commesse';

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    const commessa = await getCommessaById((await params).id);
    if (!commessa) return NextResponse.json({ error: 'Non trovato' }, { status: 404 });
    return NextResponse.json(commessa);
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    const body = await request.json();
    return NextResponse.json(await updateCommessa((await params).id, body));
}

export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    await deleteCommessa((await params).id);
    return NextResponse.json({ success: true });
}
