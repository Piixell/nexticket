import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getProfileById, updateProfile } from '@/lib/dal/profiles';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { profileToAppUser } from '@/lib/dal/auth';

// PATCH /api/profiles/[id]/email — Change own email with password verification
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const session = await auth();
        if (!session?.user) {
            return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
        }

        const sessionUser = session.user as any;
        const { id } = await params;

        // Users can only change their own email; admins can change anyone's
        if (sessionUser.role !== 'admin' && session.user.id !== id) {
            return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
        }

        const body = await request.json();
        const { email, password } = body;

        if (!email || !password) {
            return NextResponse.json({ error: 'Email e password sono obbligatori' }, { status: 400 });
        }

        // Verify current password
        const targetUser = await getProfileById(id);
        if (!targetUser) {
            return NextResponse.json({ error: 'Utente non trovato' }, { status: 404 });
        }

        // Verify password (admins bypass this)
        if (sessionUser.role !== 'admin') {
            const profile = await prisma.profile.findUnique({ where: { id } });
            if (!profile) {
                return NextResponse.json({ error: 'Utente non trovato' }, { status: 404 });
            }
            const passwordMatch = await bcrypt.compare(password, profile.passwordHash);
            if (!passwordMatch) {
                return NextResponse.json({ error: 'Password non corretta' }, { status: 403 });
            }
        }

        // Check email uniqueness
        const existingProfile = await prisma.profile.findUnique({ where: { email } });
        if (existingProfile && existingProfile.id !== id) {
            return NextResponse.json({ error: 'Email già in uso da un altro utente' }, { status: 409 });
        }

        // Update email
        const updatedProfile = await prisma.profile.update({
            where: { id },
            data: { email },
        });

        return NextResponse.json(profileToAppUser(updatedProfile));
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Errore sconosciuto';
        return NextResponse.json({ error: message }, { status: 500 });
    }
}
