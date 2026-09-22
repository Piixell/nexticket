import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { createLeaveRequest, getLeaveRequests } from '@/lib/dal/leave-requests';
type LeaveStatus = 'pending' | 'approved' | 'rejected';

export async function GET(request: NextRequest) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    const { searchParams } = new URL(request.url);
    const filters = {
        status: (searchParams.get('status') ?? undefined) as LeaveStatus | undefined,
        requestorId: searchParams.get('requestorId') ?? undefined,
    };
    return NextResponse.json(await getLeaveRequests(filters));
}

export async function POST(request: NextRequest) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });

    try {
        const input = await request.json() as Record<string, unknown>;
        const created = await createLeaveRequest(session.user, input);
        return NextResponse.json(created, { status: 201 });
    } catch (error) {
        console.error('Errore nella creazione della richiesta di assenza:', error);
        return NextResponse.json(
            { error: error instanceof Error ? error.message : 'Errore nella creazione della richiesta di assenza' },
            { status: 400 }
        );
    }
}
