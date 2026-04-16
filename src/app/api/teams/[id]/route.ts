import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { updateTeam, deleteTeam } from '@/lib/dal/profiles';

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    const body = await request.json();
    return NextResponse.json(await updateTeam((await params).id, body));
}

export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    await deleteTeam((await params).id);
    return NextResponse.json({ success: true });
}
