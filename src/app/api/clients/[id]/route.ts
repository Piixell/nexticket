import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getClientById, updateClientCompany, deleteClientCompany } from '@/lib/dal/clients';
import { isInternalRole, canManageCommessa } from '@/lib/authz';

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    const id = (await params).id;
    if (!isInternalRole(session.user.role) &&
        !(session.user.role === 'client_admin' && session.user.clientId === id)) {
        return NextResponse.json({ error: 'Non trovato' }, { status: 404 });
    }
    const client = await getClientById(id);
    if (!client) return NextResponse.json({ error: 'Non trovato' }, { status: 404 });
    return NextResponse.json(client);
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    if (!canManageCommessa(session.user.role)) return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
    const body = await request.json();
    return NextResponse.json(await updateClientCompany((await params).id, body));
}

export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    if (!canManageCommessa(session.user.role)) return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
    await deleteClientCompany((await params).id);
    return NextResponse.json({ success: true });
}
