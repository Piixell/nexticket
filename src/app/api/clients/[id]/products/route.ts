import { canReadClientAccount } from '@/lib/access-policy';
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getClientProducts, addClientProduct, removeClientProduct } from '@/lib/dal/client-products';

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    const { id: clientId } = await params;
    if (!canReadClientAccount(session.user, clientId)) return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
    return NextResponse.json(await getClientProducts(clientId));
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    if (session.user.role !== 'admin') return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
    const { id: clientId } = await params;
    const body = await request.json();
    if (!body.productId) return NextResponse.json({ error: 'productId obbligatorio' }, { status: 400 });
    await addClientProduct(clientId, body.productId);
    return NextResponse.json({ success: true }, { status: 201 });
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    if (session.user.role !== 'admin') return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
    const { id: clientId } = await params;
    const { searchParams } = new URL(request.url);
    const productId = searchParams.get('productId');
    if (!productId) return NextResponse.json({ error: 'productId obbligatorio' }, { status: 400 });
    await removeClientProduct(clientId, productId);
    return NextResponse.json({ success: true });
}
