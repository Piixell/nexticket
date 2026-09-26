import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getClients, getClientById, createClientCompany } from '@/lib/dal/clients';
import { isInternalRole, canManageCommessa } from '@/lib/authz';

export async function GET(request: NextRequest) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    if (session.user.role === 'client_admin') {
        if (!session.user.clientId) return NextResponse.json([]);
        const client = await getClientById(session.user.clientId);
        return NextResponse.json(client ? [client] : []);
    }
    if (!isInternalRole(session.user.role)) return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
    const { searchParams } = new URL(request.url);
    const includeInactive = searchParams.get('includeInactive') === 'true';
    return NextResponse.json(await getClients(includeInactive));
}

export async function POST(request: NextRequest) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    if (!canManageCommessa(session.user.role)) return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
    const body = await request.json();
    return NextResponse.json(await createClientCompany(body), { status: 201 });
}
