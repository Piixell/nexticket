import { NextRequest, NextResponse } from 'next/server';

import { auth } from '@/lib/auth';
import { isInternalRole } from '@/lib/authz';
import {
    createClientContact,
    getClientContacts,
} from '@/lib/dal/client-contacts';

function canManage(role: string | null | undefined): boolean {
    return role === 'admin' || role === 'manager';
}

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    if (!isInternalRole(session.user.role)) {
        return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
    }

    const { id } = await params;
    const includeInactive = new URL(request.url).searchParams.get('includeInactive') === 'true';
    return NextResponse.json(await getClientContacts(id, includeInactive));
}

export async function POST(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    if (!canManage(session.user.role)) {
        return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
    }

    try {
        const { id } = await params;
        const contact = await createClientContact(id, await request.json());
        return NextResponse.json(contact, { status: 201 });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Impossibile creare il contatto';
        return NextResponse.json({ error: message }, { status: 400 });
    }
}
