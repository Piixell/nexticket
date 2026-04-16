import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { updateAppSettings } from '@/lib/dal/settings';

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    const sessionUser = session.user as any;
    if (sessionUser.role !== 'admin') return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
    const body = await request.json();
    return NextResponse.json(await updateAppSettings((await params).id, body));
}
