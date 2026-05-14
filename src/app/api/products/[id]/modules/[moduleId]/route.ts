import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { updateProductModule, deleteProductModule } from '@/lib/dal/product-modules';

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string; moduleId: string }> }) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    if (session.user.role !== 'admin') return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
    const { moduleId } = await params;
    const body = await request.json();
    return NextResponse.json(await updateProductModule(moduleId, body));
}

export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string; moduleId: string }> }) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    if (session.user.role !== 'admin') return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
    const { moduleId } = await params;
    await deleteProductModule(moduleId);
    return NextResponse.json({ success: true });
}