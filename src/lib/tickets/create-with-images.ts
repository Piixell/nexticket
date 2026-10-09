import { randomUUID } from 'node:crypto';
import { createTicket, type TicketInput, type TicketCreationAttachments } from '@/lib/dal/tickets';
import { buildStorageKey, deleteAttachment, uploadAttachment } from '@/lib/storage';
import { attachmentImageUrl, replaceDraftImageSources, validateInlineImage, type DraftTicketImage } from './inline-images';

/** Le immagini vengono preparate prima della scrittura atomica del ticket e dei suoi allegati. */
export async function createTicketWithInlineImages(input: TicketInput, images: DraftTicketImage[]) {
    if (!images.length) {
        replaceDraftImageSources(input.description ?? '', new Map());
        return createTicket(input);
    }
    images.forEach(image => validateInlineImage(image.file));
    const ticketId = randomUUID();
    const attachments: TicketCreationAttachments['attachments'] = images.map(image => ({
        id: randomUUID(), fileName: image.file.name, filePath: buildStorageKey(ticketId, image.file.name),
        fileSize: image.file.size, mimeType: image.file.type, uploadedBy: input.creatorId,
    }));
    const sources = new Map(images.map((image, index) => [image.src, attachmentImageUrl(ticketId, attachments[index].id)]));
    const description = replaceDraftImageSources(input.description ?? '', sources);
    const uploaded: string[] = [];
    try {
        for (let index = 0; index < images.length; index++) {
            await uploadAttachment({ key: attachments[index].filePath, body: Buffer.from(await images[index].file.arrayBuffer()), contentType: images[index].file.type });
            uploaded.push(attachments[index].filePath);
        }
        return await createTicket({ ...input, description }, { id: ticketId, attachments });
    } catch (error) {
        await Promise.all(uploaded.map(key => deleteAttachment(key).catch(() => undefined)));
        throw error;
    }
}
