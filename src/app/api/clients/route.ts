import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getClients, createClientCompany } from '@/lib/dal/clients';

export async function GET(request: NextRequest) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    const { searchParams } = new URL(request.url);
    const includeInactive = searchParams.get('includeInactive') === 'true';
    return NextResponse.json(await getClients(includeInactive));
}

export async function POST(request: NextRequest) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    const body = await request.json();
    return NextResponse.json(await createClientCompany(body), { status: 201 });
}
