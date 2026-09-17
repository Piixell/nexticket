import { NextRequest, NextResponse } from 'next/server';
import { getTicketAttachments, storeTicketAttachment } from '@/lib/dal/ticket-attachments';
import { auth } from '@/lib/auth';
import { canAccessTicket } from '@/lib/authz';

const MAX_SIZE = 20 * 1024 * 1024; // 20 MB

export async function GET(
    _: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await auth();
        if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });

        const { id: ticketId } = await params;
        if (!(await canAccessTicket(ticketId, session.user))) {
            return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
        }
        const attachments = await getTicketAttachments(ticketId);
        return NextResponse.json(attachments);
    } catch (err) {
        console.error('GET attachments error:', err);
        return NextResponse.json({ error: 'Errore interno' }, { status: 500 });
    }
}

export async function POST(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await auth();
        if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });

        const { id: ticketId } = await params;
        if (!(await canAccessTicket(ticketId, session.user))) {
            return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
        }

        const formData = await request.formData();
        const file = formData.get('file') as File | null;
        if (!file) return NextResponse.json({ error: 'Nessun file ricevuto' }, { status: 400 });
        if (file.size > MAX_SIZE) return NextResponse.json({ error: 'File troppo grande (max 20 MB)' }, { status: 413 });

        const attachment = await storeTicketAttachment({
            ticketId,
            uploadedBy: session.user.id!,
            fileName: file.name,
            mimeType: file.type || 'application/octet-stream',
            body: Buffer.from(await file.arrayBuffer()),
        });

        return NextResponse.json(attachment, { status: 201 });
    } catch (err) {
        console.error('POST attachment error:', err);
        return NextResponse.json({ error: 'Errore durante il caricamento' }, { status: 500 });
    }
}
