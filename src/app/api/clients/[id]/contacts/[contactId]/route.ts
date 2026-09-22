import { NextRequest, NextResponse } from 'next/server';

import { auth } from '@/lib/auth';
import {
    deactivateClientContact,
    updateClientContact,
} from '@/lib/dal/client-contacts';

function canManage(role: string | null | undefined): boolean {
    return role === 'admin' || role === 'manager';
}

export async function PATCH(
    request: NextRequest,
    { params }: { params: Promise<{ id: string; contactId: string }> }
) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    if (!canManage(session.user.role)) {
        return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
    }

    try {
        const { id, contactId } = await params;
        const contact = await updateClientContact(id, contactId, await request.json());
        return NextResponse.json(contact);
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Impossibile aggiornare il contatto';
        return NextResponse.json({ error: message }, { status: 400 });
    }
}

export async function DELETE(
    _request: NextRequest,
    { params }: { params: Promise<{ id: string; contactId: string }> }
) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    if (!canManage(session.user.role)) {
        return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
    }

    try {
        const { id, contactId } = await params;
        await deactivateClientContact(id, contactId);
        return NextResponse.json({ success: true });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Impossibile disattivare il contatto';
        return NextResponse.json({ error: message }, { status: 400 });
    }
}
