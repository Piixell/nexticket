import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getProfiles, getProfilesForClient, createProfile } from '@/lib/dal/profiles';
import { isInternalRole } from '@/lib/authz';

export async function GET() {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    if (session.user.role === 'client_admin') {
        if (!session.user.clientId) return NextResponse.json([]);
        return NextResponse.json(await getProfilesForClient(session.user.clientId));
    }
    if (!isInternalRole(session.user.role)) return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
    const profiles = await getProfiles();
    return NextResponse.json(profiles);
}

export async function POST(request: NextRequest) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    const sessionUser = session.user;
    if (sessionUser.role !== 'admin') return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });

    const body = await request.json();
    try {
        const profile = await createProfile(body);
        return NextResponse.json(profile, { status: 201 });
    } catch (error) {
        return NextResponse.json({ error: error instanceof Error ? error.message : 'Profilo non creato' }, { status: 400 });
    }
}
