import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { addTaskComment, CommessaTaskError, listTaskComments } from '@/lib/dal/commessa-tasks';

type Context = { params: Promise<{ id: string; taskId: string }> };

function errorResponse(error: unknown) {
    if (error instanceof CommessaTaskError) {
        return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error('Errore nei commenti Task', error);
    return NextResponse.json({ error: 'Impossibile caricare i commenti' }, { status: 500 });
}

export async function GET(_: NextRequest, { params }: Context) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    try {
        const { id, taskId } = await params;
        return NextResponse.json(await listTaskComments(id, taskId, session.user));
    } catch (error) {
        return errorResponse(error);
    }
}

export async function POST(request: NextRequest, { params }: Context) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    try {
        const { id, taskId } = await params;
        const { content } = await request.json();
        const comment = await addTaskComment(id, taskId, session.user, content);
        return NextResponse.json(comment, { status: 201 });
    } catch (error) {
        return errorResponse(error);
    }
}
