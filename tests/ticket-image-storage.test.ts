import assert from 'node:assert/strict';
import test from 'node:test';
import * as crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import * as inline from '../src/lib/tickets/inline-images';
import { loadServerModule } from './helpers/server-module';

const src = '/__ticket-images__/550e8400-e29b-41d4-a716-446655440000';
const file = new File(['png'], 'immagine.png', { type: 'image/png' });

test('crea testo definitivo e allegati prima delle notifiche, senza link di bozza', async () => {
    const operations: string[] = [];
    const service = loadServerModule<typeof import('../src/lib/tickets/create-with-images')>('src/lib/tickets/create-with-images.ts', {
        'node:crypto': crypto, './inline-images': inline,
        '@/lib/storage': {
            buildStorageKey: (id: string, name: string) => `tickets/${id}/${name}`,
            uploadAttachment: async () => { operations.push('upload'); }, deleteAttachment: async () => { operations.push('delete'); },
        },
        '@/lib/dal/tickets': { createTicket: async (input: { description: string; creatorId: string }, prepared: { id: string; attachments: { id: string; uploadedBy: string }[] }) => {
            operations.push('create');
            assert.equal(input.description, `![Immagine](/api/tickets/${prepared.id}/attachments/${prepared.attachments[0].id} "width=320")`);
            assert.equal(prepared.attachments[0].uploadedBy, 'cliente-1');
            return { id: prepared.id, ...input };
        } },
    });
    await service.createTicketWithInlineImages({ title: 'Ticket', creatorId: 'cliente-1', description: `![Immagine](${src} "width=320")` }, [{ src, file }]);
    assert.deepEqual(operations, ['upload', 'create']);
});

for (const failure of ['upload', 'database']) {
    test(`ripulisce le immagini caricate se fallisce ${failure}`, async () => {
        const uploaded: string[] = [];
        const deleted: string[] = [];
        let createCount = 0;
        const service = loadServerModule<typeof import('../src/lib/tickets/create-with-images')>('src/lib/tickets/create-with-images.ts', {
            'node:crypto': crypto, './inline-images': inline,
            '@/lib/storage': {
                buildStorageKey: (_id: string, name: string) => name,
                uploadAttachment: async ({ key }: { key: string }) => {
                    if (failure === 'upload' && uploaded.length === 1) throw new Error('Upload fallito');
                    uploaded.push(key);
                },
                deleteAttachment: async (key: string) => { deleted.push(key); },
            },
            '@/lib/dal/tickets': { createTicket: async () => { createCount++; throw new Error('Database non disponibile'); } },
        });
        await assert.rejects(service.createTicketWithInlineImages({ title: 'Ticket', creatorId: 'u1', description: '' }, [
            { src, file },
            { src: '/__ticket-images__/650e8400-e29b-41d4-a716-446655440000', file: new File(['png'], 'seconda.png', { type: 'image/png' }) },
        ]));
        assert.deepEqual(deleted, uploaded);
        assert.equal(createCount, failure === 'upload' ? 0 : 1);
    });
}

test('il cliente può creare il ticket con immagini senza ottenere nuovi permessi di modifica', async () => {
    const form = new FormData();
    form.append('ticket', JSON.stringify({ title: 'Richiesta', creatorId: 'intruso', clientId: 'altro-cliente', assigneeId: 'admin', description: `![Immagine](${src})` }));
    form.append('inlineImages', JSON.stringify([src]));
    form.append('image:0', file);
    let called = false;
    const route = loadServerModule<typeof import('../src/app/api/tickets/route')>('src/app/api/tickets/route.ts', {
        'next/server': { NextResponse }, '@/lib/auth': { auth: async () => ({ user: { id: 'cliente-1', role: 'client', clientId: 'azienda-1' } }) },
        '@/lib/dal/tickets': {}, '@/lib/authz': { isClientRole: (role: string) => role === 'client', isInternalRole: () => false },
        '@/lib/tickets/client-access': { presentTicketToClient: (ticket: unknown) => ticket }, '@/lib/tickets/inline-images': inline,
        '@/lib/tickets/create-with-images': { createTicketWithInlineImages: async (input: { creatorId: string; clientId: string; assigneeId: string | null; type: string }, images: inline.DraftTicketImage[]) => {
            called = true;
            assert.equal(input.creatorId, 'cliente-1'); assert.equal(input.clientId, 'azienda-1');
            assert.equal(input.assigneeId, null); assert.equal(input.type, 'support');
            assert.equal(images[0].file.name, 'immagine.png');
            return { id: 'ticket-1' };
        } },
    });
    const response = await route.POST(new NextRequest('http://localhost/api/tickets', { method: 'POST', body: form }));
    assert.equal(response.status, 201);
    assert.ok(called);
});

for (const condition of ['senza-sessione', 'non-autorizzato', 'mancante', 'disponibile'] as const) {
    test(`il riferimento stabile all’immagine gestisce ${condition}`, async () => {
        let lookedUp = false;
        const route = loadServerModule<typeof import('../src/app/api/tickets/[id]/attachments/[attachmentId]/route')>('src/app/api/tickets/[id]/attachments/[attachmentId]/route.ts', {
            'next/server': { NextResponse }, '@/lib/auth': { auth: async () => condition === 'senza-sessione' ? null : { user: { id: 'u1', role: 'client' } } },
            '@/lib/authz': { canAccessTicket: async () => condition !== 'non-autorizzato' },
            '@/lib/dal/ticket-attachments': { getTicketAttachmentById: async (ticketId: string, attachmentId: string) => {
                lookedUp = true;
                assert.equal(ticketId, 'ticket-1'); assert.equal(attachmentId, 'image-1');
                return condition === 'mancante' ? null : { url: 'https://storage.example.test/immagine?token=nuovo' };
            } },
        });
        const response = await route.GET(new NextRequest('http://localhost/api/tickets/ticket-1/attachments/image-1'), { params: Promise.resolve({ id: 'ticket-1', attachmentId: 'image-1' }) });
        assert.equal(response.status, { 'senza-sessione': 401, 'non-autorizzato': 403, mancante: 404, disponibile: 302 }[condition]);
        if (condition === 'disponibile') {
            assert.equal(response.headers.get('location'), 'https://storage.example.test/immagine?token=nuovo');
            assert.equal(response.headers.get('cache-control'), 'private, no-store');
        }
        if (condition === 'senza-sessione' || condition === 'non-autorizzato') assert.equal(lookedUp, false);
    });
}

test('un allegato di un altro ticket o eliminato non può essere letto', async () => {
    let where: Record<string, unknown> = {};
    const dal = loadServerModule<typeof import('../src/lib/dal/ticket-attachments')>('src/lib/dal/ticket-attachments.ts', {
        '@/lib/prisma': { prisma: { ticketAttachment: { findFirst: async (query: { where: Record<string, unknown> }) => { where = query.where; return null; } } } },
        '@/lib/storage': {},
    });
    assert.equal(await dal.getTicketAttachmentById('ticket-1', 'allegato-2'), null);
    assert.deepEqual(where, { id: 'allegato-2', ticketId: 'ticket-1', deletedAt: null });
});

test('rifiuta riferimenti duplicati, file mancanti e tipi non supportati prima del caricamento', () => {
    const form = new FormData();
    form.append('inlineImages', JSON.stringify([src, src]));
    form.append('image:0', file);
    assert.throws(() => inline.parseDraftTicketImages(form));
    const missing = new FormData(); missing.append('inlineImages', JSON.stringify([src]));
    assert.throws(() => inline.parseDraftTicketImages(missing));
    const svg = new FormData(); svg.append('inlineImages', JSON.stringify([src])); svg.append('image:0', new File(['svg'], 'x.svg', { type: 'image/svg+xml' }));
    assert.throws(() => inline.parseDraftTicketImages(svg));
});

test('le immagini nella bozza rispettano il limite complessivo della richiesta', () => {
    const form = new FormData();
    form.append('inlineImages', JSON.stringify([src, '/__ticket-images__/650e8400-e29b-41d4-a716-446655440000']));
    form.append('image:0', new File([new Uint8Array(3 * 1024 * 1024)], 'prima.png', { type: 'image/png' }));
    form.append('image:1', new File([new Uint8Array(2 * 1024 * 1024)], 'seconda.png', { type: 'image/png' }));
    assert.throws(() => inline.parseDraftTicketImages(form), /complessivamente 4 MB/);
});
