import { NextResponse } from 'next/server';
import { getOrCreateNotificationPreferences, updateNotificationPreference, updateAllNotificationPreferences } from '@/lib/dal/notification-preferences';
import type { NotificationType } from '@prisma/client';

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const userId = searchParams.get('userId');

        if (!userId) {
            return NextResponse.json({ error: 'userId mancante' }, { status: 400 });
        }

        const preferences = await getOrCreateNotificationPreferences(userId);
        return NextResponse.json({ preferences });
    } catch (error) {
        console.error('Error fetching notification preferences:', error);
        return NextResponse.json({ error: 'Errore nel recupero delle preferenze' }, { status: 500 });
    }
}

export async function PUT(request: Request) {
    try {
        const body = await request.json();
        const { userId, type, emailEnabled, all } = body;

        if (!userId) {
            return NextResponse.json({ error: 'userId mancante' }, { status: 400 });
        }

        if (all !== undefined) {
            await updateAllNotificationPreferences(userId, all);
            const preferences = await getOrCreateNotificationPreferences(userId);
            return NextResponse.json({ preferences });
        }

        if (!type || emailEnabled === undefined) {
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
