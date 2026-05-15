import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getClientModules } from '@/lib/dal/product-modules';

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    const { id: clientId } = await params;
    return NextResponse.json(await getClientModules(clientId));
}