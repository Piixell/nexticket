import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { updateLeaveRequestStatus } from '@/lib/dal/leave-requests';

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    const { status, approverId, rejectionReason } = await request.json();
    const finalApproverId = approverId ?? session.user.id!;
    await updateLeaveRequestStatus((await params).id, status, finalApproverId, rejectionReason);
    return NextResponse.json({ success: true });
}
