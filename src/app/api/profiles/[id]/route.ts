import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getProfileById, updateProfile, deleteProfile } from '@/lib/dal/profiles';

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    const profile = await getProfileById((await params).id);
    if (!profile) return NextResponse.json({ error: 'Non trovato' }, { status: 404 });
    return NextResponse.json(profile);
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    const sessionUser = session.user as any;
    const { id } = await params;
    const body = await request.json();

    if (sessionUser.role === 'client_admin') {
        const targetUser = await getProfileById(id);
        if (!targetUser || targetUser.clientId !== sessionUser.clientId || targetUser.role !== 'client') {
             return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
        }
        // Force safety
        body.role = 'client';
        body.clientId = sessionUser.clientId;
    } else if (sessionUser.role !== 'admin' && sessionUser.role !== 'manager' && session.user.id !== id) {
        return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
    }

    const profile = await updateProfile(id, body);
    return NextResponse.json(profile);
}

export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    const sessionUser = session.user as any;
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
