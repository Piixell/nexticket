import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { createProfile, deleteProfile } from '@/lib/dal/profiles';

// POST /api/users — Create a new user (admin only)
export async function POST(request: NextRequest) {
    try {
        const session = await auth();
        if (!session?.user) {
            return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
        }

        const sessionUser = session.user as any;
        if (sessionUser.role !== 'admin' && sessionUser.role !== 'client_admin') {
            return NextResponse.json({ error: 'Non autorizzato. Solo gli admin possono creare utenti.' }, { status: 403 });
        }

        const body = await request.json();
        const { email, password, firstName, lastName, role, phone, position, department, teamId, clientId } = body;

        if (!email || !password || !firstName || !lastName) {
            return NextResponse.json({ error: 'Campi obbligatori mancanti: email, password, nome, cognome' }, { status: 400 });
        }

        if (password.length < 6) {
            return NextResponse.json({ error: 'La password deve essere di almeno 6 caratteri' }, { status: 400 });
        }

        // client_admin can only create client users for their own company,
        // without assigning internal teams or departments.
        let actualRole = role ?? 'employee';
        let actualClientId = clientId ?? null;
        let actualDepartment = department ?? null;
        let actualTeamId = teamId ?? null;

        if (sessionUser.role === 'client_admin') {
            actualRole = 'client';
            actualClientId = sessionUser.clientId;
            actualDepartment = null;
            actualTeamId = null;
        }

        const newUser = await createProfile({
            email,
            password,
            firstName,
            lastName,
            role: actualRole,
            phone: phone ?? null,
            position: position ?? null,
            department: actualDepartment,
            teamId: actualTeamId,
            clientId: actualClientId,
        });

        return NextResponse.json({ user: newUser }, { status: 201 });
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Errore sconosciuto';
        // Handle unique constraint violation (email already exists)
        if (message.includes('Unique constraint') || message.includes('unique')) {
            return NextResponse.json({ error: 'Email già registrata. Usa un\'altra email.' }, { status: 400 });
        }
        return NextResponse.json({ error: message }, { status: 500 });
    }
}

// DELETE /api/users?id=xxx — Delete a user (admin only)
export async function DELETE(request: NextRequest) {
    try {
        const session = await auth();
        if (!session?.user) {
            return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
        }

        const sessionUser = session.user as any;
        if (sessionUser.role !== 'admin' && sessionUser.role !== 'client_admin') {
            return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
        }

        const { searchParams } = new URL(request.url);
        const userId = searchParams.get('id');

        if (!userId) {
            return NextResponse.json({ error: 'ID utente mancante' }, { status: 400 });
        }

        if (userId === session.user.id) {
            return NextResponse.json({ error: 'Non puoi eliminare il tuo stesso account' }, { status: 400 });
        }

        if (sessionUser.role === 'client_admin') {
            const { getProfileById } = await import('@/lib/dal/profiles');
            const targetUser = await getProfileById(userId);
            if (!targetUser || targetUser.clientId !== sessionUser.clientId || targetUser.role !== 'client') {
                return NextResponse.json({ error: 'Non autorizzato ad eliminare questo utente' }, { status: 403 });
            }
        }

        await deleteProfile(userId);
        return NextResponse.json({ success: true });
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Errore sconosciuto';
        return NextResponse.json({ error: message }, { status: 500 });
    }
}
