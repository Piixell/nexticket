import { NextRequest, NextResponse } from 'next/server';
import { getTicketAttachments, createTicketAttachment } from '@/lib/dal/ticket-attachments';
import { auth } from '@/lib/auth';
import path from 'path';
import fs from 'fs/promises';
import { randomUUID } from 'crypto';

const UPLOAD_DIR = path.join(process.cwd(), 'public', 'uploads', 'tickets');
const MAX_SIZE = 20 * 1024 * 1024; // 20 MB

export async function GET(
    _: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await auth();
        if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });

        const { id: ticketId } = await params;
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

        const formData = await request.formData();
        const file = formData.get('file') as File | null;
        if (!file) return NextResponse.json({ error: 'Nessun file ricevuto' }, { status: 400 });
        if (file.size > MAX_SIZE) return NextResponse.json({ error: 'File troppo grande (max 20 MB)' }, { status: 413 });

        // Ensure upload directory exists
        await fs.mkdir(UPLOAD_DIR, { recursive: true });

        const ext = path.extname(file.name);
        const storedName = `${randomUUID()}${ext}`;
        const absPath = path.join(UPLOAD_DIR, storedName);
        const relativePath = `/uploads/tickets/${storedName}`;

        const buffer = Buffer.from(await file.arrayBuffer());
        await fs.writeFile(absPath, buffer);

        const attachment = await createTicketAttachment({
            ticketId,
            uploadedBy: session.user.id!,
            fileName: file.name,
            filePath: relativePath,
            fileSize: file.size,
            mimeType: file.type || 'application/octet-stream',
        });

        return NextResponse.json(attachment, { status: 201 });
    } catch (err) {
        console.error('POST attachment error:', err);
        return NextResponse.json({ error: 'Errore durante il caricamento' }, { status: 500 });
    }
}
