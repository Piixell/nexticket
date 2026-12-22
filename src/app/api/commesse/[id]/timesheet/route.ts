import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getTimesheetByCommessa } from '@/lib/dal/commesse';
import { isInternalActor, workOwnerScope } from '@/lib/access-policy';

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    if (!isInternalActor(session.user)) return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
    return NextResponse.json(await getTimesheetByCommessa((await params).id, workOwnerScope(session.user)));
}
