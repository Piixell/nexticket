import { isOwnAccount } from '@/lib/access-policy';
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { markAllNotificationsRead, deleteAllReadNotifications } from '@/lib/dal/notifications';

export async function PATCH(request: NextRequest) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    const body = await request.json().catch(() => ({}));
    const requestedId = body?.userId;
    if (!isOwnAccount(session.user, requestedId)) return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
    await markAllNotificationsRead(session.user.id);
    return NextResponse.json({ success: true });
}

export async function DELETE(request: NextRequest) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    const { searchParams } = new URL(request.url);
    const requestedId = searchParams.get('userId');
    if (!isOwnAccount(session.user, requestedId)) return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
    await deleteAllReadNotifications(session.user.id);
    return NextResponse.json({ success: true });
}
