import { NextRequest, NextResponse } from 'next/server';
import { deleteAllReadNotifications } from '@/lib/dal/notifications';

export async function DELETE(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);
        const userId = searchParams.get('userId');

        if (!userId) {
            return NextResponse.json(
                { error: 'userId is required' },
                { status: 400 }
            );
        }

        await deleteAllReadNotifications(userId);

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('Error deleting read notifications:', error);
        return NextResponse.json(
            { error: 'Failed to delete read notifications' },
            { status: 500 }
        );
    }
}