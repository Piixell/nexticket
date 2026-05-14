import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getContactsByClient, createContact } from '@/lib/dal/contacts';

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    const { id: clientId } = await params;
    return NextResponse.json(await getContactsByClient(clientId));
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    if (session.user.role !== 'admin' && session.user.role !== 'manager') {
        return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
    }
    const { id: clientId } = await params;
    const body = await request.json();
    return NextResponse.json(await createContact(clientId, body), { status: 201 });
}
