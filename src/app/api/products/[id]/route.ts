import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getProductById, updateProduct, deleteProduct } from '@/lib/dal/products';

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    const product = await getProductById((await params).id);
    if (!product) return NextResponse.json({ error: 'Non trovato' }, { status: 404 });
    return NextResponse.json(product);
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    if (session.user.role !== 'admin') return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
    const body = await request.json();
    return NextResponse.json(await updateProduct((await params).id, body));
}

export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    if (session.user.role !== 'admin') return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
    await deleteProduct((await params).id);
    return NextResponse.json({ success: true });
}
