import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getProfileById, updateProfile } from '@/lib/dal/profiles';

// POST /api/users/reset-password — Reset a user's password (admin or client_admin)
export async function POST(request: NextRequest) {
    try {
        const session = await auth();
        if (!session?.user) {
            return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
        }

        const sessionUser = session.user as any;
        if (sessionUser.role !== 'admin' && sessionUser.role !== 'client_admin') {
            return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
        }

        const body = await request.json();
        const { userId, newPassword } = body;

        if (!userId || !newPassword) {
            return NextResponse.json({ error: 'ID utente e nuova password sono obbligatori' }, { status: 400 });
        }

        if (newPassword.length < 6) {
            return NextResponse.json({ error: 'La password deve essere di almeno 6 caratteri' }, { status: 400 });
        }

        // Get the target user
        const targetUser = await getProfileById(userId);
        if (!targetUser) {
            return NextResponse.json({ error: 'Utente non trovato' }, { status: 404 });
        }

        // client_admin can only reset passwords for users from their own clientId
        if (sessionUser.role === 'client_admin') {
            if (targetUser.clientId !== sessionUser.clientId || targetUser.role !== 'client') {
                return NextResponse.json({ error: 'Non autorizzato a resettare la password di questo utente' }, { status: 403 });
            }
        }

        // Update the password
        await updateProfile(userId, { password: newPassword });

        return NextResponse.json({ success: true, message: 'Password resettata con successo' });
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Errore sconosciuto';
        return NextResponse.json({ error: message }, { status: 500 });
    }
}