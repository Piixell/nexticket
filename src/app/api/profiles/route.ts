import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getProfiles, createProfile, updateProfile, deleteProfile } from '@/lib/dal/profiles';

export async function GET() {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    const profiles = await getProfiles();
    return NextResponse.json(profiles);
}

export async function POST(request: NextRequest) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    const sessionUser = session.user as any;
    if (sessionUser.role !== 'admin') return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });

    const body = await request.json();
    try {
        const profile = await createProfile(body);
        return NextResponse.json(profile, { status: 201 });
    } catch (e: any) {
        return NextResponse.json({ error: e.message }, { status: 400 });
    }
}
