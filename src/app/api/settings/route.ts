import { isInternalActor } from '@/lib/access-policy';
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getAppSettings, updateAppSettings, createDefaultAppSettings } from '@/lib/dal/settings';

export async function GET() {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    if (!isInternalActor(session.user)) return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
    const settings = await getAppSettings();
    return NextResponse.json(settings);
}

export async function POST() {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    if (session.user.role !== 'admin') return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
    return NextResponse.json(await createDefaultAppSettings(), { status: 201 });
}
