import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getProfileById, updateProfile, deleteProfile } from '@/lib/dal/profiles';
import { isInternalRole } from '@/lib/authz';

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    const profile = await getProfileById((await params).id);
    if (!profile) return NextResponse.json({ error: 'Non trovato' }, { status: 404 });
    if (!isInternalRole(session.user.role)) {
        const own = profile.id === session.user.id;
        const sameClient = session.user.role === 'client_admin' && !!session.user.clientId &&
            profile.clientId === session.user.clientId && ['client', 'client_admin'].includes(profile.role);
        if (!own && !sameClient) return NextResponse.json({ error: 'Non trovato' }, { status: 404 });
    }
    return NextResponse.json(profile);
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    const sessionUser = session.user;
    const { id } = await params;
    const body = await request.json();

    // 1. User editing their own profile
    if (session.user.id === id) {
        if (sessionUser.role !== 'admin' && sessionUser.role !== 'manager') {
            delete body.role;
            delete body.clientId;
        }
    }
    // 2. client_admin editing a 'client' user in their own client
    else if (sessionUser.role === 'client_admin') {
        const targetUser = await getProfileById(id);
        if (!targetUser || targetUser.clientId !== sessionUser.clientId || targetUser.role !== 'client') {
            return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
        }
        body.role = 'client';
        body.clientId = sessionUser.clientId;
    }
    // 3. Admin/manager can edit anyone; everyone else denied
    else if (sessionUser.role !== 'admin' && sessionUser.role !== 'manager') {
        return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
    }

    const profile = await updateProfile(id, body);
    return NextResponse.json(profile);
}

export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    const sessionUser = session.user;
    const { id } = await params;

    if (sessionUser.role === 'client_admin') {
        const targetUser = await getProfileById(id);
        if (!targetUser || targetUser.clientId !== sessionUser.clientId || targetUser.role !== 'client') {
            return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
        }
    } else if (sessionUser.role !== 'admin') {
        return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
    }
    
    await deleteProfile(id);
    return NextResponse.json({ success: true });
}
