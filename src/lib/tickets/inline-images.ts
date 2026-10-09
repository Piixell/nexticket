// Lascia spazio al testo e al multipart entro il limite di richiesta di Vercel (4,5 MB).
export const MAX_INLINE_IMAGE_SIZE = 4 * 1024 * 1024;
export const DRAFT_IMAGE_PREFIX = '/__ticket-images__/';

export interface DraftTicketImage {
    src: string;
    file: File;
}

const IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'image/avif']);

export function validateInlineImage(file: Pick<File, 'type' | 'size'>): void {
    if (!IMAGE_TYPES.has(file.type)) throw new Error('Formato immagine non supportato. Usa PNG, JPEG, GIF, WebP o AVIF.');
    if (!file.size) throw new Error('L’immagine è vuota.');
    if (file.size > MAX_INLINE_IMAGE_SIZE) throw new Error('Immagine troppo grande (max 4 MB).');
}

export function attachmentImageUrl(ticketId: string, attachmentId: string): string {
    return `/api/tickets/${encodeURIComponent(ticketId)}/attachments/${encodeURIComponent(attachmentId)}`;
}

export function imageWidthFromTitle(title?: string | null): number | null {
    const match = title?.match(/^width=(\d+)(?:; |$)/);
    const width = match ? Number(match[1]) : NaN;
    return Number.isInteger(width) && width >= 48 && width <= 2400 ? width : null;
}

export function imageTitleWithoutWidth(title?: string | null): string | null {
    return title?.replace(/^width=\d+(?:; |$)/, '') || null;
}

export function isAllowedImageSource(src: string): boolean {
    return /^https?:\/\//i.test(src) || (src.startsWith('/') && !src.startsWith('//'));
}

export function replaceDraftImageSources(markdown: string, sources: ReadonlyMap<string, string>): string {
    let result = markdown;
    for (const [src, destination] of sources) result = result.split(src).join(destination);
    if (result.includes(DRAFT_IMAGE_PREFIX)) throw new Error('Una delle immagini incollate non è disponibile. Incollala nuovamente.');
    return result;
}

export function parseDraftTicketImages(form: FormData): DraftTicketImage[] {
    const sources: unknown = JSON.parse(String(form.get('inlineImages') ?? '[]'));
    if (!Array.isArray(sources) || sources.length > 20) throw new Error('Elenco immagini non valido (max 20 immagini).');
    const seen = new Set<string>();
    let total = 0;
    return sources.map((src, index) => {
        if (typeof src !== 'string' || !/^\/__ticket-images__\/[a-f0-9-]{36}$/.test(src) || seen.has(src)) {
            throw new Error('Riferimento immagine non valido.');
        }
        seen.add(src);
        const file = form.get(`image:${index}`);
        if (!(file instanceof File)) throw new Error('File immagine mancante.');
        validateInlineImage(file);
        total += file.size;
        if (total > MAX_INLINE_IMAGE_SIZE) throw new Error('Le immagini superano complessivamente 4 MB.');
        return { src, file };
    });
}
