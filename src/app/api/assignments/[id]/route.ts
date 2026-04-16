import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { deleteAssignment } from '@/lib/dal/commesse';

export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    await deleteAssignment((await params).id);
    return NextResponse.json({ success: true });
}
