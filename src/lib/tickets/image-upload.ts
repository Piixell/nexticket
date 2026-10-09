import type { EditorView } from '@tiptap/pm/view';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { DRAFT_IMAGE_PREFIX, validateInlineImage } from './inline-images';

export interface ImageUploadResult {
    src: string;
    previewSrc?: string;
}

const uploadResultsKey = new PluginKey<Map<string, ImageUploadResult | null>>('ticketImageUploadResults');

/** Gli esiti restano disponibili anche quando Annulla nasconde temporaneamente il nodo. */
export function createImageUploadPlugin() {
    return new Plugin({
        key: uploadResultsKey,
        state: {
            init: () => new Map<string, ImageUploadResult | null>(),
            apply(tr, previous) {
                const outcome = tr.getMeta(uploadResultsKey) as { uploadId: string; result: ImageUploadResult | null } | undefined;
                if (!outcome) return previous;
                return new Map(previous).set(outcome.uploadId, outcome.result);
            },
        },
        appendTransaction(transactions, _previous, state) {
            if (!transactions.some(tr => tr.docChanged || tr.getMeta(uploadResultsKey))) return null;
            const outcomes = uploadResultsKey.getState(state);
            if (!outcomes?.size) return null;
            const tr = state.tr;
            state.doc.descendants((node, pos) => {
                if (node.type.name !== 'image' || !outcomes.has(node.attrs.uploadId)) return;
                const result = outcomes.get(node.attrs.uploadId);
                const position = tr.mapping.map(pos);
                if (result) {
                    tr.setNodeMarkup(position, undefined, { ...node.attrs, ...result, previewSrc: result.previewSrc ?? null, uploadId: null });
                } else {
                    tr.delete(position, position + node.nodeSize);
                }
            });
            return tr.docChanged ? tr.setMeta('addToHistory', false) : null;
        },
    });
}

export function clipboardImages(data: Pick<DataTransfer, 'items'>): File[] {
    return Array.from(data.items)
        .filter(item => item.kind === 'file' && item.type.startsWith('image/'))
        .map(item => item.getAsFile())
        .filter((file): file is File => file !== null);
}

/** Il riferimento temporaneo segue il nodo anche quando si scrive o lo si trascina. */
export function insertPastedImages(
    view: Pick<EditorView, 'state' | 'dispatch' | 'isDestroyed'>,
    files: File[],
    upload: (file: File) => Promise<ImageUploadResult>,
    onPending: (delta: number) => void,
    onError: (error: unknown) => void,
): void {
    files.forEach(validateInlineImage);
    for (const file of files) {
        const uploadId = crypto.randomUUID();
        const previewSrc = URL.createObjectURL(file);
        const image = view.state.schema.nodes.image.create({
            src: `${DRAFT_IMAGE_PREFIX}${uploadId}`, previewSrc, uploadId, alt: file.name || 'Immagine incollata',
        });
        view.dispatch(view.state.tr.replaceSelectionWith(image));
        onPending(1);

        const updateImage = (result: ImageUploadResult | null) => {
            if (view.isDestroyed) return;
            view.dispatch(view.state.tr.setMeta(uploadResultsKey, { uploadId, result }).setMeta('addToHistory', false));
        };

        void Promise.resolve().then(() => upload(file)).then(result => updateImage(result)).catch(error => {
            updateImage(null);
            onError(error);
        }).finally(() => {
            URL.revokeObjectURL(previewSrc);
            onPending(-1);
        });
    }
}
