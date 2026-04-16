import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { markAllNotificationsRead, deleteAllReadNotifications } from '@/lib/dal/notifications';

export async function PATCH(request: NextRequest) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    const { userId } = await request.json();
    await markAllNotificationsRead(userId ?? session.user.id);
    return NextResponse.json({ success: true });
}

export async function DELETE(request: NextRequest) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId') ?? session.user.id!;
    await deleteAllReadNotifications(userId);
    return NextResponse.json({ success: true });
}
