import { auth } from '@/lib/auth';
import { isOwnAccount } from '@/lib/access-policy';
import { NextRequest, NextResponse } from 'next/server';
import { getNotifications, getUnreadCount } from '@/lib/dal/notifications';

export async function GET(request: NextRequest) {
    try {
        const session = await auth();
        if (!session?.user?.id) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
        const { searchParams } = new URL(request.url);
        const requestedId = searchParams.get('userId');
        if (!isOwnAccount(session.user, requestedId)) return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
        const userId = session.user.id;
        const requestedLimit = Number(searchParams.get('limit') ?? 50);
        const limit = Number.isInteger(requestedLimit) ? Math.min(100, Math.max(1, requestedLimit)) : 50;

        const [notifications, unreadCount] = await Promise.all([
            getNotifications(userId, { limit }),
            getUnreadCount(userId)
        ]);

        return NextResponse.json({
            notifications,
            unreadCount
        });
    } catch (error) {
        console.error('Error fetching notifications:', error);
        return NextResponse.json(
            { error: 'Failed to fetch notifications' },
            { status: 500 }
        );
    }
}
