import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getTimesheetEntries, createTimesheetEntry } from '@/lib/dal/timesheet';

export async function GET(request: NextRequest) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    const { searchParams } = new URL(request.url);
    const filters = {
        userId: searchParams.get('userId') ?? undefined,
        startDate: searchParams.get('startDate') ?? undefined,
        endDate: searchParams.get('endDate') ?? undefined,
        commessaId: searchParams.get('commessaId') ?? undefined,
    };
    return NextResponse.json(await getTimesheetEntries(filters));
}

export async function POST(request: NextRequest) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    const body = await request.json();
    await createTimesheetEntry(body);
    return NextResponse.json({ success: true }, { status: 201 });
}
