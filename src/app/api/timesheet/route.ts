import { isInternalActor, workOwnerScope, isOwnAccount } from '@/lib/access-policy';
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getTimesheetEntries, createTimesheetEntry } from '@/lib/dal/timesheet';

export async function GET(request: NextRequest) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    if (!isInternalActor(session.user)) return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
    const { searchParams } = new URL(request.url);
    const filters = {
        userId: workOwnerScope(session.user, searchParams.get('userId')),
        startDate: searchParams.get('startDate') ?? undefined,
        endDate: searchParams.get('endDate') ?? undefined,
        commessaId: searchParams.get('commessaId') ?? undefined,
    };
    return NextResponse.json(await getTimesheetEntries(filters));
}

export async function POST(request: NextRequest) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    if (!isInternalActor(session.user)) return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
    const body = await request.json();
    if (!isOwnAccount(session.user, body.userId)) return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
    await createTimesheetEntry({ ...body, userId: session.user.id });
    return NextResponse.json({ success: true }, { status: 201 });
}
