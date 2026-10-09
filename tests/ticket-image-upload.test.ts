import assert from 'node:assert/strict';
import test from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { getSchema } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { EditorState, TextSelection } from '@tiptap/pm/state';
import { history, undo, redo } from '@tiptap/pm/history';
import { TicketImage, TicketImageParagraph } from '../src/lib/tickets/image-extension';
import { clipboardImages, createImageUploadPlugin, insertPastedImages, type ImageUploadResult } from '../src/lib/tickets/image-upload';

const schema = getSchema([StarterKit.configure({ paragraph: false }), TicketImageParagraph, TicketImage]);
const file = new File(['png'], 'schermata.png', { type: 'image/png' });

function editorView() {
    let state = EditorState.create({ schema, plugins: [history(), createImageUploadPlugin()], doc: schema.node('doc', null, [schema.node('paragraph', null, schema.text('Prima dopo'))]) });
    state = state.apply(state.tr.setSelection(TextSelection.create(state.doc, 7)));
    return { get state() { return state; }, dispatch(tr: Parameters<EditorState['apply']>[0]) { state = state.applyTransaction(tr).state; }, isDestroyed: false };
}
function images(view: ReturnType<typeof editorView>) {
    const result: { pos: number; attrs: Record<string, unknown> }[] = [];
    view.state.doc.descendants((node, pos) => { if (node.type.name === 'image') result.push({ pos, attrs: node.attrs }); });
    return result;
}

test('inserisce nel cursore e completa lo stesso nodo dopo scrittura, spostamento e resize', async () => {
    const view = editorView();
    let resolve!: (result: ImageUploadResult) => void;
    const pending: number[] = [];
    insertPastedImages(view, [file], () => new Promise(done => { resolve = done; }), delta => pending.push(delta), error => { throw error; });
    assert.equal(images(view)[0].pos, 7);
    await setImmediate();
    view.dispatch(view.state.tr.insertText('Testo ', 1));
    const image = images(view)[0];
    const node = view.state.doc.nodeAt(image.pos)!;
    const tr = view.state.tr.delete(image.pos, image.pos + 1);
    tr.insert(tr.doc.content.size - 1, node);
    view.dispatch(tr);
    const moved = images(view)[0];
    view.dispatch(view.state.tr.setNodeMarkup(moved.pos, undefined, { ...moved.attrs, width: 128 }));
    resolve({ src: '/api/tickets/t1/attachments/a1' });
    await setImmediate();
    assert.equal(images(view).length, 1);
    assert.equal(images(view)[0].attrs.src, '/api/tickets/t1/attachments/a1');
    assert.equal(images(view)[0].attrs.width, 128);
    assert.equal(images(view)[0].attrs.uploadId, null);
    assert.equal(view.state.doc.textContent, 'Testo Prima dopo');
    assert.deepEqual(pending, [1, -1]);
});

test('un caricamento fallito rimuove soltanto il segnaposto e segnala l’errore', async () => {
    const view = editorView();
    const errors: unknown[] = [];
    const pending: number[] = [];
    insertPastedImages(view, [file], async () => { throw new Error('Storage non disponibile'); }, delta => pending.push(delta), error => errors.push(error));
    view.dispatch(view.state.tr.insertText('Nuovo ', 1));
    await setImmediate();
    assert.equal(images(view).length, 0);
    assert.equal(view.state.doc.textContent, 'Nuovo Prima dopo');
    assert.equal((errors[0] as Error).message, 'Storage non disponibile');
    assert.deepEqual(pending, [1, -1]);
});

test('un’immagine eliminata durante il caricamento non ricompare', async () => {
    const view = editorView();
    let resolve!: (result: ImageUploadResult) => void;
    insertPastedImages(view, [file], () => new Promise(done => { resolve = done; }), () => {}, error => { throw error; });
    await setImmediate();
    const image = images(view)[0];
    view.dispatch(view.state.tr.delete(image.pos, image.pos + 1));
    resolve({ src: '/api/tickets/t1/attachments/a1' });
    await setImmediate();
    assert.equal(images(view).length, 0);
});

test('la clipboard seleziona solo file immagine lasciando il testo al normale incolla', () => {
    const data = { items: [
        { kind: 'string', type: 'text/plain', getAsFile: () => null },
        { kind: 'file', type: 'application/pdf', getAsFile: () => new File(['pdf'], 'file.pdf') },
        { kind: 'file', type: 'image/png', getAsFile: () => file },
    ] } as unknown as Pick<DataTransfer, 'items'>;
    assert.deepEqual(clipboardImages(data), [file]);
});

test('annulla e ripete l’incolla dopo un upload lento mantenendo il riferimento definitivo', async t => {
    let now = Date.now();
    t.mock.method(Date, 'now', () => now);
    const view = editorView();
    let resolve!: (result: ImageUploadResult) => void;
    insertPastedImages(view, [file], () => new Promise(done => { resolve = done; }), () => {}, error => { throw error; });
    await setImmediate();
    now += 1000;
    resolve({ src: '/api/tickets/t1/attachments/a1' });
    await setImmediate();
    assert.ok(undo(view.state, view.dispatch));
    assert.equal(images(view).length, 0);
    assert.ok(redo(view.state, view.dispatch));
    assert.equal(images(view)[0].attrs.src, '/api/tickets/t1/attachments/a1');
    assert.equal(images(view)[0].attrs.uploadId, null);
});

test('ripetere un incolla annullato durante l’upload ripristina l’immagine definitiva', async () => {
    const view = editorView();
    let resolve!: (result: ImageUploadResult) => void;
    insertPastedImages(view, [file], () => new Promise(done => { resolve = done; }), () => {}, error => { throw error; });
    await setImmediate();
    assert.ok(undo(view.state, view.dispatch));
    resolve({ src: '/api/tickets/t1/attachments/a1' });
    await setImmediate();
    assert.ok(redo(view.state, view.dispatch));
    assert.equal(images(view)[0].attrs.src, '/api/tickets/t1/attachments/a1');
    assert.equal(images(view)[0].attrs.uploadId, null);
    assert.equal(images(view)[0].attrs.previewSrc, null);
});
