import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { updateLeaveRequestStatus } from '@/lib/dal/leave-requests';
import { normalizeLeaveStatusUpdate } from '@/lib/leave-requests/domain';

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });

    try {
        const input = await request.json() as Record<string, unknown>;
        const update = normalizeLeaveStatusUpdate(session.user.role, input);
        await updateLeaveRequestStatus(
            (await params).id,
            update.status,
            session.user.id,
            update.rejectionReason ?? undefined
        );
        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('Errore nell’aggiornamento della richiesta di assenza:', error);
        const message = error instanceof Error ? error.message : 'Errore nell’aggiornamento della richiesta di assenza';
        const status = message === 'Non puoi gestire le richieste di assenza' ? 403 : 400;
        return NextResponse.json({ error: message }, { status });
    }
}
