import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getCommesse, createCommessa } from '@/lib/dal/commesse';
type CommessaStatus = 'active' | 'completed' | 'on_hold' | 'cancelled';

export async function GET(request: NextRequest) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status') as CommessaStatus | null;
    return NextResponse.json(await getCommesse(status ?? undefined));
}

export async function POST(request: NextRequest) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    try {
        const body = await request.json();
        return NextResponse.json(await createCommessa(body), { status: 201 });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Impossibile creare la commessa';
        return NextResponse.json({ error: message }, { status: 400 });
    }
}
