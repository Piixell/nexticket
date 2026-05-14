import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { updateContact, deleteContact } from '@/lib/dal/contacts';

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string; contactId: string }> }) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    if (session.user.role !== 'admin' && session.user.role !== 'manager') {
        return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
    }
    const { contactId } = await params;
    const body = await request.json();
    return NextResponse.json(await updateContact(contactId, body));
}

export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string; contactId: string }> }) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    if (session.user.role !== 'admin' && session.user.role !== 'manager') {
        return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
    }
    const { contactId } = await params;
    await deleteContact(contactId);
    return NextResponse.json({ success: true });
}
