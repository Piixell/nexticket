import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getAssignmentsByCommessa } from '@/lib/dal/commesse';
import { isInternalRole } from '@/lib/authz';

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    if (!isInternalRole(session.user.role)) return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
    return NextResponse.json(await getAssignmentsByCommessa((await params).id));
}
