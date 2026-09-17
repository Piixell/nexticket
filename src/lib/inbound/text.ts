/** Utility di pulizia del testo delle email in arrivo. */

/** Conversione HTML → testo, sufficiente per il corpo di una email. */
export function htmlToText(html: string): string {
    return html
        .replace(/<head[\s\S]*?<\/head>/gi, '')
        .replace(/<style[\s\S]*?<\/style>/gi, '')
        .replace(/<script[\s\S]*?<\/script>/gi, '')
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<\/(p|div|tr|li|h[1-6])>/gi, '\n')
        .replace(/<li[^>]*>/gi, '- ')
        .replace(/<[^>]+>/g, '')
        .replace(/&nbsp;/gi, ' ')
        .replace(/&amp;/gi, '&')
        .replace(/&lt;/gi, '<')
        .replace(/&gt;/gi, '>')
        .replace(/&quot;/gi, '"')
        .replace(/&#39;/gi, "'")
        .replace(/\r\n/g, '\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
}

/**
 * Marcatori che aprono la parte citata di una risposta.
 * Coprono i client italiani e inglesi più diffusi.
 */
const QUOTE_MARKERS: RegExp[] = [
    /^-{2,}\s*Messaggio originale\s*-{2,}/im,
    /^-{2,}\s*Original Message\s*-{2,}/im,
    /^_{5,}$/m,
    /^Il giorno .+ ha scritto:\s*$/im,
    /^Il .+ ha scritto:\s*$/im,
    /^On .+ wrote:\s*$/im,
    /^Da:\s.+$/im,
    /^From:\s.+$/im,
    /^Inviato da .+$/im,
    /^Sent from .+$/im,
];

/**
 * Rimuove la parte citata dalla risposta, tenendo solo il testo nuovo.
 * Se il taglio svuoterebbe il messaggio, si restituisce il testo originale.
 */
export function stripQuotedReply(text: string): string {
    let cutIndex = text.length;

    for (const marker of QUOTE_MARKERS) {
        const match = marker.exec(text);
        if (match && match.index < cutIndex) cutIndex = match.index;
    }

    // Blocco continuo di righe citate con ">" in fondo al messaggio
    const lines = text.split('\n');
    let quotedFrom = lines.length;
    for (let i = lines.length - 1; i >= 0; i--) {
        const line = lines[i].trim();
        if (line === '' || line.startsWith('>')) {
            quotedFrom = i;
        } else {
            break;
        }
    }
    if (quotedFrom < lines.length) {
        const quotedOffset = lines.slice(0, quotedFrom).join('\n').length;
        if (quotedOffset < cutIndex) cutIndex = quotedOffset;
    }

    const stripped = text.slice(0, cutIndex).trim();
    return stripped.length > 0 ? stripped : text.trim();
}

/** Estrae un codice ticket (`TKT-042` o `DEV-0042`) da un oggetto email. */
export function extractTicketCode(subject: string): string | null {
    const match = subject.match(/\b(TKT|DEV)-(\d{1,10})\b/i);
    if (!match) return null;
    const prefix = match[1].toUpperCase();
    const width = prefix === 'DEV' ? 4 : 3;
    return `${prefix}-${match[2].padStart(width, '0')}`;
}

/** Rimuove i prefissi di risposta/inoltro dall'oggetto. */
export function cleanSubject(subject: string): string {
    return subject
        .replace(/^(\s*(re|r|rif|fwd|fw|i)\s*(\[\d+\])?\s*:\s*)+/i, '')
        .replace(/\[(?:TKT|DEV)-\d+\]/gi, '')
        .replace(/\s{2,}/g, ' ')
        .trim();
}

/** Tronca preservando le parole. */
export function truncate(value: string, max: number): string {
    if (value.length <= max) return value;
    const cut = value.slice(0, max);
    const lastSpace = cut.lastIndexOf(' ');
    return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`;
}
