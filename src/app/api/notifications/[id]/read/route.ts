import { auth } from '@/lib/auth';
import { NextRequest, NextResponse } from 'next/server';
import { markNotificationAsRead } from '@/lib/dal/notifications';

export async function PATCH(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await auth();
        if (!session?.user?.id) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
        const { id: notificationId } = await params;

        if (!notificationId) {
            return NextResponse.json(
                { error: 'Notification ID is required' },
                { status: 400 }
            );
        }

        if (!(await markNotificationAsRead(notificationId, session.user.id))) {
            return NextResponse.json({ error: 'Notifica non trovata' }, { status: 404 });
        }

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('Error marking notification as read:', error);
        return NextResponse.json(
            { error: 'Failed to mark notification as read' },
            { status: 500 }
        );
    }
}
