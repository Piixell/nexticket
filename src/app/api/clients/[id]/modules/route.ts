import { canReadClientAccount } from '@/lib/access-policy';
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getClientModules, addClientModule, removeClientModule } from '@/lib/dal/client-modules';

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    const { id: clientId } = await params;
    if (!canReadClientAccount(session.user, clientId)) return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
    return NextResponse.json(await getClientModules(clientId));
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    if (session.user.role !== 'admin' && session.user.role !== 'manager') {
        return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
    }
    const { id: clientId } = await params;
    const body = await request.json();
    if (!body.moduleId) return NextResponse.json({ error: 'moduleId obbligatorio' }, { status: 400 });
    await addClientModule(clientId, body.moduleId);
    return NextResponse.json({ success: true }, { status: 201 });
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    if (session.user.role !== 'admin' && session.user.role !== 'manager') {
        return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
    }
    const { id: clientId } = await params;
    const { searchParams } = new URL(request.url);
    const moduleId = searchParams.get('moduleId');
    if (!moduleId) return NextResponse.json({ error: 'moduleId obbligatorio' }, { status: 400 });
    await removeClientModule(clientId, moduleId);
    return NextResponse.json({ success: true });
}
