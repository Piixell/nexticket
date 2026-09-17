import { NextRequest, NextResponse } from 'next/server';
import { readSvixHeaders, verifySvixSignature } from '@/lib/inbound/svix';
import { extractReceivedEmailId, fetchNormalizedEmail, type ResendWebhookEvent } from '@/lib/inbound/resend';
import { processInboundEmail } from '@/lib/inbound/process';

/**
 * Webhook Resend Inbound: email → ticket.
 *
 * Endpoint pubblico (nessuna sessione NextAuth): l'unica autenticazione è la
 * firma Svix del payload. Ogni richiesta non firmata correttamente viene
 * respinta con 401 senza toccare il database.
 */

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
    const secret = process.env.RESEND_WEBHOOK_SECRET;
    if (!secret) {
        console.error('[inbound/resend] RESEND_WEBHOOK_SECRET non configurato');
        return NextResponse.json({ error: 'Webhook non configurato' }, { status: 500 });
    }

    // Il corpo grezzo è indispensabile: riserializzare il JSON invalida la firma.
    const rawBody = await request.text();

    const verification = verifySvixSignature({
        rawBody,
        headers: readSvixHeaders(request.headers),
        secret,
    });

    if (!verification.valid) {
        console.warn(`[inbound/resend] firma rifiutata: ${verification.reason}`);
        return NextResponse.json({ error: 'Firma non valida' }, { status: 401 });
    }

    let event: ResendWebhookEvent;
    try {
        event = JSON.parse(rawBody) as ResendWebhookEvent;
    } catch {
        return NextResponse.json({ error: 'Payload non valido' }, { status: 400 });
    }

    if (event.type !== 'email.received') {
        return NextResponse.json({ ignored: true, type: event.type });
    }

    const emailId = extractReceivedEmailId(event);
    if (!emailId) {
        console.error('[inbound/resend] evento senza id email:', rawBody.slice(0, 500));
        return NextResponse.json({ error: 'Id email mancante' }, { status: 400 });
    }

    try {
        const email = await fetchNormalizedEmail(emailId);
        const outcome = await processInboundEmail(email);

        console.log(
            `[inbound/resend] ${emailId} da ${email.fromEmail} → ${outcome.status}`
        );
        return NextResponse.json(outcome);
    } catch (error) {
        // 500 → Resend ritenta. La riga inbound_emails resta in stato `failed`
        // e viene ripresa al tentativo successivo.
        console.error(`[inbound/resend] elaborazione di ${emailId} fallita:`, error);
        return NextResponse.json({ error: 'Elaborazione fallita' }, { status: 500 });
    }
}
