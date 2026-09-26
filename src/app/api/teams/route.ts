import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getTeams, createTeam } from '@/lib/dal/profiles';
import { isInternalRole, canManageCommessa } from '@/lib/authz';

export async function GET() {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    if (!isInternalRole(session.user.role)) return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
    return NextResponse.json(await getTeams());
}

export async function POST(request: NextRequest) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    if (!canManageCommessa(session.user.role)) return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
    const body = await request.json();
    return NextResponse.json(await createTeam(body), { status: 201 });
}
