import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getAllAssignments, createAssignment } from '@/lib/dal/commesse';

export async function GET() {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    return NextResponse.json(await getAllAssignments());
}

export async function POST(request: NextRequest) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    const body = await request.json();
    return NextResponse.json(await createAssignment(body), { status: 201 });
}
