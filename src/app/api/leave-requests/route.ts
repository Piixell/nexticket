import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getLeaveRequests } from '@/lib/dal/leave-requests';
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
