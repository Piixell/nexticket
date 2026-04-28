import { NextRequest, NextResponse } from 'next/server';
import { getNotifications, getUnreadCount } from '@/lib/dal/notifications';

export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);
        const userId = searchParams.get('userId');
        const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : 50;

        if (!userId) {
            return NextResponse.json(
                { error: 'userId is required' },
                { status: 400 }
            );
        }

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