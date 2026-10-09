import { NextRequest, NextResponse } from 'next/server';
import { deleteTicketAttachment, getTicketAttachmentById } from '@/lib/dal/ticket-attachments';
import { auth } from '@/lib/auth';
import { canAccessTicket, isInternalRole } from '@/lib/authz';

export async function GET(
    _: NextRequest,
    { params }: { params: Promise<{ id: string; attachmentId: string }> }
) {
    try {
        const session = await auth();
        if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
        const { id, attachmentId } = await params;
        if (!(await canAccessTicket(id, session.user))) return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
        const attachment = await getTicketAttachmentById(id, attachmentId);
        if (!attachment) return NextResponse.json({ error: 'Allegato non trovato' }, { status: 404 });
        if (!attachment.url) return NextResponse.json({ error: 'Immagine non disponibile' }, { status: 503 });
        // Non memorizzare il redirect: l'URL firmato deve essere rigenerato a ogni lettura.
        return NextResponse.redirect(new URL(attachment.url, _.url), { status: 302, headers: { 'Cache-Control': 'private, no-store' } });
    } catch (error) {
        console.error('GET allegato error:', error);
        return NextResponse.json({ error: 'Errore durante la lettura dell’allegato' }, { status: 500 });
    }
}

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
