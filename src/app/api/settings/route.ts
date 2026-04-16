import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getAppSettings, updateAppSettings, createDefaultAppSettings } from '@/lib/dal/settings';

export async function GET() {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    const settings = await getAppSettings();
    return NextResponse.json(settings);
}

export async function POST() {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    return NextResponse.json(await createDefaultAppSettings(), { status: 201 });
}
