import assert from 'node:assert/strict';
import test from 'node:test';
import { MarkdownManager } from '@tiptap/markdown';
import StarterKit from '@tiptap/starter-kit';
import { TicketImage, TicketImageParagraph } from '../src/lib/tickets/image-extension';
import { attachmentImageUrl, imageWidthFromTitle, validateInlineImage, replaceDraftImageSources } from '../src/lib/tickets/inline-images';
import { createTicket } from '../src/lib/api';

const draftSrc = '/__ticket-images__/550e8400-e29b-41d4-a716-446655440000';
const extensions = [StarterKit.configure({ paragraph: false }), TicketImageParagraph, TicketImage];

test('il markdown conserva immagine, testo e dimensione dopo il salvataggio', () => {
    const manager = new MarkdownManager({ extensions });
    const markdown = 'Prima ![Schermata](/api/tickets/t1/attachments/a1 "width=320") dopo';
    const parsed = manager.parse(markdown);
    const image = parsed.content?.[0].content?.find(node => node.type === 'image');
    assert.equal(image?.attrs?.src, '/api/tickets/t1/attachments/a1');
    assert.equal(image?.attrs?.width, 320);
    assert.equal(manager.serialize(parsed), markdown);
});

test('immagini senza dimensione mantengono il normale formato Markdown', () => {
    const manager = new MarkdownManager({ extensions });
    assert.equal(manager.serialize(manager.parse('![Screenshot](/api/tickets/t1/attachments/a1)')), '![Screenshot](/api/tickets/t1/attachments/a1)');
});

test('nome immagine e titolo vengono preservati anche con parentesi e virgolette', () => {
    const manager = new MarkdownManager({ extensions });
    const doc = { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'image', attrs: { src: '/api/tickets/t1/attachments/a1', alt: 'Errore [1]', title: 'Dettaglio "A"', width: 250 } }] }] };
    const parsed = manager.parse(manager.serialize(doc));
    const image = parsed.content?.[0].content?.[0];
    assert.equal(image?.attrs?.alt, 'Errore [1]');
    assert.equal(image?.attrs?.title, 'Dettaglio "A"');
    assert.equal(image?.attrs?.width, 250);
});

test('la larghezza rifiuta valori non numerici e dimensioni eccessive', () => {
    assert.equal(imageWidthFromTitle('width=320'), 320);
    assert.equal(imageWidthFromTitle('width=-4'), null);
    assert.equal(imageWidthFromTitle('width=999999'), null);
    assert.equal(imageWidthFromTitle('normale titolo'), null);
});

test('le immagini usano un riferimento stabile senza URL firmati', () => {
    assert.equal(attachmentImageUrl('ticket-1', 'attachment-1'), '/api/tickets/ticket-1/attachments/attachment-1');
});

test('accetta screenshot e rifiuta immagini vuote, SVG e file troppo grandi', () => {
    assert.doesNotThrow(() => validateInlineImage(new File(['png'], 'schermata.png', { type: 'image/png' })));
    assert.throws(() => validateInlineImage(new File([], 'vuota.png', { type: 'image/png' })));
    assert.throws(() => validateInlineImage(new File(['svg'], 'vettore.svg', { type: 'image/svg+xml' })));
    assert.throws(() => validateInlineImage({ type: 'image/png', size: 21 * 1024 * 1024 }));
    assert.doesNotThrow(() => validateInlineImage({ type: 'image/png', size: 4 * 1024 * 1024 }));
    assert.throws(() => validateInlineImage({ type: 'image/png', size: 4 * 1024 * 1024 + 1 }));
});

test('la bozza diventa un riferimento allegato preservando posizione e dimensione', () => {
    assert.equal(replaceDraftImageSources(`Prima ![Schermata](${draftSrc} "width=320") dopo`, new Map([[draftSrc, '/api/tickets/t1/attachments/a1']])), 'Prima ![Schermata](/api/tickets/t1/attachments/a1 "width=320") dopo');
    assert.throws(() => replaceDraftImageSources(`![Schermata](${draftSrc})`, new Map()));
});

test('la creazione con immagini invia testo e file in una sola richiesta', async t => {
    const requests: RequestInit[] = [];
    t.mock.method(globalThis, 'fetch', async (_url: string, options: RequestInit) => {
        requests.push(options);
        return Response.json({ id: 't1' });
    });
    const file = new File(['png'], 'schermata.png', { type: 'image/png' });
    await createTicket({ title: 'Problema', creatorId: 'cliente', description: `![Schermata](${draftSrc})` }, [{ src: draftSrc, file }]);
    assert.equal(requests.length, 1);
    assert.ok(requests[0].body instanceof FormData);
    const body = requests[0].body as FormData;
    assert.equal(JSON.parse(body.get('ticket') as string).title, 'Problema');
    assert.equal((body.get('image:0') as File).name, 'schermata.png');
    assert.deepEqual(JSON.parse(body.get('inlineImages') as string), [draftSrc]);
});

test('la creazione senza immagini mantiene il contratto JSON', async t => {
    let body: unknown;
    t.mock.method(globalThis, 'fetch', async (_url: string, options: RequestInit) => {
        body = options.body;
        return Response.json({ id: 't1' });
    });
    await createTicket({ title: 'Solo testo', creatorId: 'cliente' });
    assert.equal(typeof body, 'string');
    assert.equal(JSON.parse(body as string).title, 'Solo testo');
});
