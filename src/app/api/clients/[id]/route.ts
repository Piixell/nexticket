import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getClientById, updateClientCompany, deleteClientCompany } from '@/lib/dal/clients';

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    const client = await getClientById((await params).id);
    if (!client) return NextResponse.json({ error: 'Non trovato' }, { status: 404 });
    return NextResponse.json(client);
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    const body = await request.json();
    return NextResponse.json(await updateClientCompany((await params).id, body));
}

export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    await deleteClientCompany((await params).id);
    return NextResponse.json({ success: true });
}
