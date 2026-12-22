import { auth } from '@/lib/auth';
import { isOwnAccount } from '@/lib/access-policy';
import { NextResponse } from 'next/server';
import { getOrCreateNotificationPreferences, updateNotificationPreference, updateAllNotificationPreferences } from '@/lib/dal/notification-preferences';
import type { NotificationType } from '@prisma/client';

export async function GET(request: Request) {
    try {
        const session = await auth();
        if (!session?.user?.id) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
        const { searchParams } = new URL(request.url);
        const requestedId = searchParams.get('userId');
        if (!isOwnAccount(session.user, requestedId)) return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
        const userId = session.user.id;

        const preferences = await getOrCreateNotificationPreferences(userId);
        return NextResponse.json({ preferences });
    } catch (error) {
        console.error('Error fetching notification preferences:', error);
        return NextResponse.json({ error: 'Errore nel recupero delle preferenze' }, { status: 500 });
    }
}

export async function PUT(request: Request) {
    try {
        const session = await auth();
        if (!session?.user?.id) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
        const body = await request.json();
        const { userId: requestedId, type, emailEnabled, all } = body;
        if (!isOwnAccount(session.user, requestedId)) return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
        const userId = session.user.id;

        if (all !== undefined) {
            if (typeof all !== 'boolean') return NextResponse.json({ error: 'Valore non valido' }, { status: 400 });
            await updateAllNotificationPreferences(userId, all);
            const preferences = await getOrCreateNotificationPreferences(userId);
            return NextResponse.json({ preferences });
        }

        if (!type || typeof emailEnabled !== 'boolean') {
            return NextResponse.json({ error: 'type e emailEnabled sono obbligatori' }, { status: 400 });
        }

        await updateNotificationPreference(userId, type as NotificationType, emailEnabled);
        const preferences = await getOrCreateNotificationPreferences(userId);
        return NextResponse.json({ preferences });
    } catch (error) {
        console.error('Error updating notification preferences:', error);
        return NextResponse.json({ error: 'Errore nell\'aggiornamento delle preferenze' }, { status: 500 });
    }
}
