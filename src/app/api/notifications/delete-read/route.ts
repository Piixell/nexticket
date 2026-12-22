import { auth } from '@/lib/auth';
import { isOwnAccount } from '@/lib/access-policy';
import { NextRequest, NextResponse } from 'next/server';
import { deleteAllReadNotifications } from '@/lib/dal/notifications';

export async function DELETE(request: NextRequest) {
    try {
        const session = await auth();
        if (!session?.user?.id) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
        const { searchParams } = new URL(request.url);
        const requestedId = searchParams.get('userId');
        if (!isOwnAccount(session.user, requestedId)) return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
        const userId = session.user.id;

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
