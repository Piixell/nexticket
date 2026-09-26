import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { canManageTask } from '@/lib/commesse/permissions';
import {
    CommessaTaskError, deleteCommessaTask, updateCommessaTask,
} from '@/lib/dal/commessa-tasks';

type Context = { params: Promise<{ id: string; taskId: string }> };

function errorResponse(error: unknown) {
    if (error instanceof CommessaTaskError) {
        return NextResponse.json({ error: error.message }, { status: error.status });
    }
    if (error instanceof Error && /Task|Dipendenze/.test(error.message)) {
        return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error('Errore nella modifica della Task', error);
    return NextResponse.json({ error: 'Impossibile modificare la Task' }, { status: 500 });
}

export async function PATCH(request: NextRequest, { params }: Context) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    if (!canManageTask(session.user.role)) {
        return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
    }
    try {
        const { id, taskId } = await params;
        return NextResponse.json(await updateCommessaTask(id, taskId, session.user, await request.json()));
    } catch (error) {
        return errorResponse(error);
    }
}

export async function DELETE(_: NextRequest, { params }: Context) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    if (!canManageTask(session.user.role)) {
        return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
    }
    try {
        const { id, taskId } = await params;
        await deleteCommessaTask(id, taskId, session.user);
        return new NextResponse(null, { status: 204 });
    } catch (error) {
        return errorResponse(error);
    }
}
