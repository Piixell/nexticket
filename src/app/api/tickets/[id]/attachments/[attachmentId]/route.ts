import { NextRequest, NextResponse } from 'next/server';
import { deleteTicketAttachment } from '@/lib/dal/ticket-attachments';
import { auth } from '@/lib/auth';
import { canAccessTicket, isInternalRole } from '@/lib/authz';

export async function DELETE(
    _: NextRequest,
    { params }: { params: Promise<{ id: string; attachmentId: string }> }
) {
    try {
        const session = await auth();
        if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });

        const { id, attachmentId } = await params;
        if (!isInternalRole(session.user.role) || !(await canAccessTicket(id, session.user))) {
            return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
        }
        await deleteTicketAttachment(attachmentId, id);
        return NextResponse.json({ ok: true });
    } catch (err) {
        console.error('DELETE attachment error:', err);
        return NextResponse.json({ error: 'Errore durante l\'eliminazione' }, { status: 500 });
    }
}
