import { Node, mergeAttributes } from '@tiptap/react';
import Paragraph from '@tiptap/extension-paragraph';
import { imageTitleWithoutWidth, imageWidthFromTitle, isAllowedImageSource } from './inline-images';
import { createImageUploadPlugin } from './image-upload';

// Tiptap normalmente promuove l'immagine isolata a blocco; qui resta nel paragrafo.
export const TicketImageParagraph = Paragraph.extend({
    parseMarkdown(token, helpers) {
        if (token.tokens?.length === 1 && token.tokens[0].type === 'image') {
            return helpers.createNode('paragraph', undefined, helpers.parseInline(token.tokens));
        }
        return Paragraph.config.parseMarkdown!.call(this, token, helpers);
    },
});

export const TicketImage = Node.create({
    name: 'image',
    inline: true,
    group: 'inline',
    atom: true,
    draggable: true,
    addProseMirrorPlugins() { return [createImageUploadPlugin()]; },
    addAttributes() {
        return {
            src: { default: '', parseHTML: element => element.getAttribute('src') ?? '' },
            alt: { default: '', parseHTML: element => element.getAttribute('alt') ?? '' },
            title: { default: null },
            width: {
                default: null,
                parseHTML: element => imageWidthFromTitle(`width=${element.getAttribute('width')}`),
            },
            uploadId: { default: null, rendered: false },
            previewSrc: { default: null, rendered: false },
        };
    },
    parseHTML() {
        return [{ tag: 'img[src]', getAttrs: element => isAllowedImageSource(element.getAttribute('src') ?? '') ? {} : false }];
    },
    renderHTML({ HTMLAttributes }) {
        return ['img', mergeAttributes(HTMLAttributes, { style: 'max-width:100%;height:auto' })];
    },
    parseMarkdown(token, helpers) {
        return helpers.createNode('image', {
            src: token.href ?? '', alt: token.text ?? '',
            title: imageTitleWithoutWidth(token.title), width: imageWidthFromTitle(token.title),
        });
    },
    renderMarkdown(node) {
        const src = String(node.attrs?.src ?? '');
        const alt = String(node.attrs?.alt ?? '').replace(/[\\[\]]/g, '\\$&');
        if (!isAllowedImageSource(src)) return alt;
        const width = imageWidthFromTitle(`width=${node.attrs?.width}`);
        const title = [width ? `width=${width}` : '', node.attrs?.title ?? ''].filter(Boolean).join('; ');
        const escapedTitle = title.replace(/[\\"]/g, '\\$&').replace(/[\r\n]/g, ' ');
        const href = src.replace(/[\s()<>]/g, character => encodeURIComponent(character).replace('(', '%28').replace(')', '%29'));
        return `![${alt}](${href}${title ? ` "${escapedTitle}"` : ''})`;
    },
});
