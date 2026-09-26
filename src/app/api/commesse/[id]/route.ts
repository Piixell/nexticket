import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getCommessaById, getClientCommessaById, updateCommessa, deleteCommessa } from '@/lib/dal/commesse';
import { canManageCommessa, isClientRole, isInternalRole } from '@/lib/authz';

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    const id = (await params).id;
    if (isClientRole(session.user.role)) {
        const commessa = session.user.clientId
            ? await getClientCommessaById(id, session.user.clientId)
            : null;
        return commessa
            ? NextResponse.json(commessa)
            : NextResponse.json({ error: 'Non trovato' }, { status: 404 });
    }
    if (!isInternalRole(session.user.role)) return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
    const commessa = await getCommessaById(id);
    if (!commessa) return NextResponse.json({ error: 'Non trovato' }, { status: 404 });
    return NextResponse.json(commessa);
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    if (!canManageCommessa(session.user.role)) return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
    try {
        const body = await request.json();
        return NextResponse.json(await updateCommessa((await params).id, body));
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Impossibile aggiornare la commessa';
        return NextResponse.json({ error: message }, { status: 400 });
    }
}

export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    if (!canManageCommessa(session.user.role)) return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
    await deleteCommessa((await params).id);
    return NextResponse.json({ success: true });
}
