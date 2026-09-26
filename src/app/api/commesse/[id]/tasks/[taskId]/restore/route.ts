import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { canManageTask } from '@/lib/commesse/permissions';
import { CommessaTaskError, restoreCommessaTask } from '@/lib/dal/commessa-tasks';

export async function POST(_: NextRequest, { params }: { params: Promise<{ id: string; taskId: string }> }) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    if (!canManageTask(session.user.role)) {
        return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
    }
    try {
        const { id, taskId } = await params;
        return NextResponse.json(await restoreCommessaTask(id, taskId, session.user));
    } catch (error) {
        if (error instanceof CommessaTaskError) {
            return NextResponse.json({ error: error.message }, { status: error.status });
        }
        console.error('Errore nel ripristino della Task', error);
        return NextResponse.json({ error: 'Impossibile ripristinare la Task' }, { status: 500 });
    }
}
