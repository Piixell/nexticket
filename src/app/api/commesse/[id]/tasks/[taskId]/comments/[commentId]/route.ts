import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { CommessaTaskError, hideTaskComment } from '@/lib/dal/commessa-tasks';

export async function DELETE(_: NextRequest, {
    params,
}: { params: Promise<{ id: string; taskId: string; commentId: string }> }) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    try {
        const { id, taskId, commentId } = await params;
        await hideTaskComment(id, taskId, commentId, session.user);
        return new NextResponse(null, { status: 204 });
    } catch (error) {
        if (error instanceof CommessaTaskError) {
            return NextResponse.json({ error: error.message }, { status: error.status });
        }
        console.error('Errore nella rimozione del commento Task', error);
        return NextResponse.json({ error: 'Impossibile rimuovere il commento' }, { status: 500 });
    }
}
