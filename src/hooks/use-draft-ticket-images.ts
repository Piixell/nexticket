'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { DRAFT_IMAGE_PREFIX, MAX_INLINE_IMAGE_SIZE, validateInlineImage, type DraftTicketImage } from '@/lib/tickets/inline-images';
import type { ImageUploadResult } from '@/lib/tickets/image-upload';

type DraftImage = DraftTicketImage & { previewSrc: string };

export function useDraftTicketImages() {
    const [images, setImages] = useState<DraftImage[]>([]);
    const imagesRef = useRef<DraftImage[]>([]);
    const reset = useCallback(() => {
        imagesRef.current.forEach(image => URL.revokeObjectURL(image.previewSrc));
        imagesRef.current = [];
        setImages([]);
    }, []);

    useEffect(() => () => {
        imagesRef.current.forEach(image => URL.revokeObjectURL(image.previewSrc));
    }, []);

    const addImage = useCallback(async (file: File): Promise<ImageUploadResult> => {
        validateInlineImage(file);
        if (imagesRef.current.length >= 20) throw new Error('Puoi incollare al massimo 20 immagini nel nuovo ticket.');
        if (imagesRef.current.reduce((total, image) => total + image.file.size, file.size) > MAX_INLINE_IMAGE_SIZE) {
            throw new Error('Le immagini del nuovo ticket superano complessivamente 4 MB.');
        }
        const image = { src: `${DRAFT_IMAGE_PREFIX}${crypto.randomUUID()}`, file, previewSrc: URL.createObjectURL(file) };
        imagesRef.current = [...imagesRef.current, image];
        setImages(imagesRef.current);
        return { src: image.src, previewSrc: image.previewSrc };
    }, []);

    const previews = Object.fromEntries(images.map(image => [image.src, image.previewSrc]));
    return { images, previews, addImage, reset };
}
