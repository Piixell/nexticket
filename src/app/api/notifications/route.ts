import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getNotifications, createNotification } from '@/lib/dal/notifications';

export async function GET(request: NextRequest) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId') ?? session.user.id!;
    const unreadOnly = searchParams.get('unreadOnly') === 'true';
    const limit = parseInt(searchParams.get('limit') ?? '100', 10);
    return NextResponse.json(await getNotifications(userId, { unreadOnly, limit }));
}

export async function POST(request: NextRequest) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    const body = await request.json();
    return NextResponse.json(await createNotification(body), { status: 201 });
}
