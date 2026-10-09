'use client';

import { createContext, useContext, useRef, useState } from 'react';
import { NodeViewWrapper, type NodeViewProps } from '@tiptap/react';
import { GripVertical, Loader2 } from 'lucide-react';

export const ImagePreviewContext = createContext<Record<string, string>>({});

export function EditorImage({ node, selected, editor, updateAttributes }: NodeViewProps) {
    const previews = useContext(ImagePreviewContext);
    const imageRef = useRef<HTMLImageElement>(null);
    const resize = useRef<{ x: number; width: number } | null>(null);
    const [previewWidth, setPreviewWidth] = useState<number | null>(null);
    const [failed, setFailed] = useState(false);
    const width = previewWidth ?? node.attrs.width ?? undefined;

    return (
        <NodeViewWrapper as="span" className="relative my-2 inline-block max-w-full align-middle" contentEditable={false}>
            <span className={`relative inline-block max-w-full rounded-md ${selected ? 'outline-2 outline-primary' : ''}`} style={{ width }}>
                {/* L'URL richiede la sessione dell'utente, quindi si usa direttamente il browser. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img ref={imageRef} src={previews[node.attrs.src] || node.attrs.previewSrc || node.attrs.src} alt={node.attrs.alt || 'Immagine'}
                    title={node.attrs.title || undefined} draggable={false}
                    className="block max-h-[36rem] max-w-full rounded-md object-contain" style={{ width, height: 'auto' }}
                    onLoad={() => setFailed(false)} onError={() => setFailed(true)} />
                {failed && <span className="block rounded-md bg-muted p-3 text-xs text-muted-foreground">Immagine non disponibile</span>}
                {node.attrs.uploadId && <span role="status" className="absolute inset-0 flex items-center justify-center gap-2 rounded-md bg-background/65 text-xs"><Loader2 className="h-4 w-4 animate-spin" />Caricamento immagine…</span>}
                {editor.isEditable && !node.attrs.uploadId && (
                    <>
                        <span data-drag-handle draggable="true" title="Trascina l’immagine nel testo" aria-label="Trascina l’immagine" className="absolute left-1 top-1 cursor-grab rounded bg-background/85 p-1 text-foreground shadow-sm"><GripVertical className="h-4 w-4" /></span>
                        <button type="button" aria-label="Ridimensiona immagine" title="Trascina per ridimensionare"
                            className="absolute -bottom-1 -right-1 h-3 w-3 cursor-nwse-resize touch-none rounded-sm border-2 border-background bg-primary"
                            onPointerDown={event => {
                                event.preventDefault();
                                event.stopPropagation();
                                resize.current = { x: event.clientX, width: imageRef.current?.getBoundingClientRect().width || 320 };
                                event.currentTarget.setPointerCapture(event.pointerId);
                            }}
                            onPointerMove={event => {
                                if (!resize.current) return;
                                const max = editor.view.dom.clientWidth - 24;
                                setPreviewWidth(Math.round(Math.max(48, Math.min(2400, max, resize.current.width + event.clientX - resize.current.x))));
                            }}
                            onPointerUp={event => {
                                if (!resize.current) return;
                                const max = editor.view.dom.clientWidth - 24;
                                updateAttributes({ width: Math.round(Math.max(48, Math.min(2400, max, resize.current.width + event.clientX - resize.current.x))) });
                                resize.current = null;
                                setPreviewWidth(null);
                                event.currentTarget.releasePointerCapture(event.pointerId);
                            }}
                            onPointerCancel={() => { resize.current = null; setPreviewWidth(null); }} />
                    </>
                )}
            </span>
        </NodeViewWrapper>
    );
}
