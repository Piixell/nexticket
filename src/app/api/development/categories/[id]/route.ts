import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { updateDevelopmentCategory } from '@/lib/dal/development-categories';

export async function PATCH(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const session = await auth();
    if (!session?.user) {
        return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    }
    if (session.user.role !== 'admin') {
        return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
    }

    const body = await request.json();
    const { id } = await params;
    return NextResponse.json(await updateDevelopmentCategory(id, body));
}
