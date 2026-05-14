import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getProductModules, createProductModule } from '@/lib/dal/product-modules';

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    return NextResponse.json(await getProductModules((await params).id));
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    if (session.user.role !== 'admin') return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
    const body = await request.json();
    return NextResponse.json(await createProductModule((await params).id, body), { status: 201 });
}