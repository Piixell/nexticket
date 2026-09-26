import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import {
    CommessaTaskError, createCommessaTask, listCommessaTasks,
} from '@/lib/dal/commessa-tasks';
import { canManageTask } from '@/lib/commesse/permissions';

type Context = { params: Promise<{ id: string }> };

function errorResponse(error: unknown) {
    if (error instanceof CommessaTaskError) {
        return NextResponse.json({ error: error.message }, { status: error.status });
    }
    if (error instanceof Error && /Task|Dipendenze/.test(error.message)) {
        return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error('Errore nel piano Task', error);
    return NextResponse.json({ error: 'Impossibile caricare il piano Task' }, { status: 500 });
}

export async function GET(_: NextRequest, { params }: Context) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    try {
        return NextResponse.json(await listCommessaTasks((await params).id, session.user));
    } catch (error) {
        return errorResponse(error);
    }
}

export async function POST(request: NextRequest, { params }: Context) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    if (!canManageTask(session.user.role)) {
        return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
    }
    try {
        const body = await request.json();
        const task = await createCommessaTask((await params).id, session.user, body);
        return NextResponse.json(task, { status: 201 });
    } catch (error) {
        return errorResponse(error);
    }
}
