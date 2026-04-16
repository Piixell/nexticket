import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getTeams, createTeam } from '@/lib/dal/profiles';

export async function GET() {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    return NextResponse.json(await getTeams());
}

export async function POST(request: NextRequest) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    const body = await request.json();
    return NextResponse.json(await createTeam(body), { status: 201 });
}
