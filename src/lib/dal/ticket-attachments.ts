import { prisma } from '@/lib/prisma';
import path from 'path';
import fs from 'fs/promises';

export interface AppTicketAttachment {
    id: string;
    ticketId: string;
    uploadedBy: string;
    fileName: string;
    filePath: string;
    fileSize: number;
    mimeType: string;
    createdAt: string;
    uploaderFirstName?: string;
    uploaderLastName?: string;
}

export async function getTicketAttachments(ticketId: string): Promise<AppTicketAttachment[]> {
    const rows = await prisma.ticketAttachment.findMany({
        where: { ticketId, deletedAt: null },
        orderBy: { createdAt: 'desc' },
        include: { uploader: { select: { firstName: true, lastName: true } } },
    });
    return rows.map(r => ({
        id: r.id,
        ticketId: r.ticketId,
        uploadedBy: r.uploadedBy,
        fileName: r.fileName,
        filePath: r.filePath,
        fileSize: r.fileSize,
        mimeType: r.mimeType,
        createdAt: r.createdAt.toISOString(),
        uploaderFirstName: r.uploader?.firstName,
        uploaderLastName: r.uploader?.lastName,
    }));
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
    return {
        id: row.id,
        ticketId: row.ticketId,
        uploadedBy: row.uploadedBy,
        fileName: row.fileName,
        filePath: row.filePath,
        fileSize: row.fileSize,
        mimeType: row.mimeType,
        createdAt: row.createdAt.toISOString(),
        uploaderFirstName: row.uploader?.firstName,
        uploaderLastName: row.uploader?.lastName,
    };
}

export async function deleteTicketAttachment(id: string): Promise<void> {
    const row = await prisma.ticketAttachment.findUnique({ where: { id } });
    if (!row) return;

    // Soft-delete in DB
    await prisma.ticketAttachment.update({
        where: { id },
        data: { deletedAt: new Date() },
    });

    // Remove physical file
    try {
        const absPath = path.join(process.cwd(), 'public', row.filePath);
        await fs.unlink(absPath);
    } catch {
        // File may already be gone — ignore
    }
}
