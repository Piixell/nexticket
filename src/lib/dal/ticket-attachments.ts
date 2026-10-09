import { prisma } from '@/lib/prisma';
import type { Prisma } from '@prisma/client';
import {
    buildStorageKey,
    deleteAttachment,
    getAttachmentUrl,
    uploadAttachment,
} from '@/lib/storage';

export interface AppTicketAttachment {
    id: string;
    ticketId: string;
    uploadedBy: string;
    fileName: string;
    /** Chiave di storage (o path legacy `/uploads/...` per i file storici). */
    filePath: string;
    /** URL firmato temporaneo per il download. `null` se non generabile. */
    url: string | null;
    fileSize: number;
    mimeType: string;
    createdAt: string;
    uploaderFirstName?: string;
    uploaderLastName?: string;
}

type AttachmentRow = Prisma.TicketAttachmentGetPayload<{
    include: { uploader: { select: { firstName: true; lastName: true } } };
}>;

function mapRow(row: AttachmentRow, url: string | null): AppTicketAttachment {
    return {
        id: row.id,
        ticketId: row.ticketId,
        uploadedBy: row.uploadedBy,
        fileName: row.fileName,
        filePath: row.filePath,
        url,
        fileSize: row.fileSize,
        mimeType: row.mimeType,
        createdAt: row.createdAt.toISOString(),
        uploaderFirstName: row.uploader?.firstName,
        uploaderLastName: row.uploader?.lastName,
    };
}

export async function getTicketAttachments(ticketId: string): Promise<AppTicketAttachment[]> {
    const rows = await prisma.ticketAttachment.findMany({
        where: { ticketId, deletedAt: null },
        orderBy: { createdAt: 'desc' },
        include: { uploader: { select: { firstName: true, lastName: true } } },
    });

    const urls = await Promise.all(rows.map(r => getAttachmentUrl(r.filePath).catch(() => null)));
    return rows.map((r, i) => mapRow(r, urls[i]));
}

export async function getTicketAttachmentById(ticketId: string, attachmentId: string): Promise<AppTicketAttachment | null> {
    const row = await prisma.ticketAttachment.findFirst({
        where: { id: attachmentId, ticketId, deletedAt: null },
        include: { uploader: { select: { firstName: true, lastName: true } } },
    });
    if (!row) return null;
    return mapRow(row, await getAttachmentUrl(row.filePath).catch(() => null));
}

export async function createTicketAttachment(data: {
    ticketId: string;
    uploadedBy: string;
    fileName: string;
    filePath: string;
    fileSize: number;
    mimeType: string;
}): Promise<AppTicketAttachment> {
    const row = await prisma.ticketAttachment.create({
        data,
        include: { uploader: { select: { firstName: true, lastName: true } } },
    });
    const url = await getAttachmentUrl(row.filePath).catch(() => null);
    return mapRow(row, url);
}

/**
 * Carica il contenuto su Supabase Storage e registra l'allegato.
 * Se la scrittura su database fallisce, l'oggetto caricato viene rimosso.
 */
export async function storeTicketAttachment(data: {
    ticketId: string;
    uploadedBy: string;
    fileName: string;
    mimeType: string;
    body: Buffer;
}): Promise<AppTicketAttachment> {
    const key = buildStorageKey(data.ticketId, data.fileName);

    await uploadAttachment({
        key,
        body: data.body,
        contentType: data.mimeType,
    });

    try {
        return await createTicketAttachment({
            ticketId: data.ticketId,
            uploadedBy: data.uploadedBy,
            fileName: data.fileName,
            filePath: key,
            fileSize: data.body.length,
            mimeType: data.mimeType,
        });
    } catch (error) {
        await deleteAttachment(key).catch(() => undefined);
        throw error;
    }
}

export async function deleteTicketAttachment(id: string, ticketId?: string): Promise<void> {
    const row = await prisma.ticketAttachment.findFirst({
        where: { id, ...(ticketId ? { ticketId } : {}) },
    });
    if (!row) return;

    // Soft-delete in database
    await prisma.ticketAttachment.update({
        where: { id },
        data: { deletedAt: new Date() },
    });

    // Rimozione dell'oggetto su storage (no-op per i path legacy locali)
    await deleteAttachment(row.filePath);
}
