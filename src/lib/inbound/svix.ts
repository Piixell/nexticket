import crypto from 'crypto';

/**
 * Verifica della firma dei webhook Resend (protocollo Svix).
 *
 * Implementata a mano per non aggiungere dipendenze: il contenuto firmato è
 * `${svix-id}.${svix-timestamp}.${rawBody}`, con HMAC-SHA256 sulla chiave
 * segreta decodificata da base64 (la parte dopo il prefisso `whsec_`).
 *
 * IMPORTANTE: `rawBody` deve essere il corpo grezzo della richiesta. Fare
 * `JSON.parse` e poi `JSON.stringify` invalida la firma.
 */

const TOLERANCE_SECONDS = 5 * 60;

export interface SvixHeaders {
    id: string | null;
    timestamp: string | null;
    signature: string | null;
}

export type SvixVerifyResult =
    | { valid: true }
    | { valid: false; reason: string };

export function readSvixHeaders(headers: Headers): SvixHeaders {
    return {
        id: headers.get('svix-id') ?? headers.get('webhook-id'),
        timestamp: headers.get('svix-timestamp') ?? headers.get('webhook-timestamp'),
        signature: headers.get('svix-signature') ?? headers.get('webhook-signature'),
    };
}

function decodeSecret(secret: string): Buffer {
    const raw = secret.startsWith('whsec_') ? secret.slice('whsec_'.length) : secret;
    return Buffer.from(raw, 'base64');
}

function safeEqual(a: string, b: string): boolean {
    const bufA = Buffer.from(a);
    const bufB = Buffer.from(b);
    if (bufA.length !== bufB.length) return false;
    return crypto.timingSafeEqual(bufA, bufB);
}

export function verifySvixSignature(params: {
    rawBody: string;
    headers: SvixHeaders;
    secret: string;
    now?: Date;
}): SvixVerifyResult {
    const { rawBody, headers, secret } = params;

    if (!headers.id || !headers.timestamp || !headers.signature) {
        return { valid: false, reason: 'Header di firma mancanti' };
    }
    if (!secret) {
        return { valid: false, reason: 'Secret del webhook non configurato' };
    }

    const timestamp = Number(headers.timestamp);
    if (!Number.isFinite(timestamp)) {
        return { valid: false, reason: 'Timestamp non valido' };
    }

    const nowSeconds = Math.floor((params.now ?? new Date()).getTime() / 1000);
    if (Math.abs(nowSeconds - timestamp) > TOLERANCE_SECONDS) {
        return { valid: false, reason: 'Timestamp fuori tolleranza (replay)' };
    }

    const signedContent = `${headers.id}.${headers.timestamp}.${rawBody}`;
    const expected = crypto
        .createHmac('sha256', decodeSecret(secret))
        .update(signedContent)
        .digest('base64');

    // L'header può contenere più firme separate da spazio, es. "v1,xxx v1,yyy"
    const provided = headers.signature
        .split(' ')
        .map(part => part.trim())
        .filter(Boolean)
        .map(part => (part.includes(',') ? part.slice(part.indexOf(',') + 1) : part));

    const matches = provided.some(sig => safeEqual(sig, expected));
    return matches ? { valid: true } : { valid: false, reason: 'Firma non corrispondente' };
}
