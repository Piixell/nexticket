'use client';

import { useEffect, useRef, useCallback } from 'react';
import type { RealtimeChannel, RealtimePostgresChangesPayload } from '@supabase/supabase-js';

type ChangeEvent = 'INSERT' | 'UPDATE' | 'DELETE' | '*';

interface UseRealtimeOptions<T extends Record<string, unknown>> {
    table: string;
    schema?: string;
    event?: ChangeEvent;
    filter?: string;
    onInsert?: (payload: T) => void;
    onUpdate?: (payload: { old: T; new: T }) => void;
    onDelete?: (payload: T) => void;
    onChange?: (payload: RealtimePostgresChangesPayload<T>) => void;
    enabled?: boolean;
}

/**
 * Hook per sottoscrivere le modifiche in tempo reale di una tabella Supabase.
 * 
 * Esempio:
 * ```tsx
 * useRealtime({
 *   table: 'notifications',
 *   filter: `user_id=eq.${userId}`,
 *   onInsert: (notification) => {
 *     addNotification(notification);
 *     playSound();
 *   },
 * });
 * ```
 */
export function useRealtime<T extends Record<string, unknown>>({
    table,
    schema = 'public',
    event = '*',
    filter,
    onInsert,
    onUpdate,
    onDelete,
    onChange,
    enabled = true,
}: UseRealtimeOptions<T>) {
    const channelRef = useRef<RealtimeChannel | null>(null);

    // Ref per i callback per evitare re-subscribe ad ogni render
    const onInsertRef = useRef(onInsert);
    const onUpdateRef = useRef(onUpdate);
    const onDeleteRef = useRef(onDelete);
    const onChangeRef = useRef(onChange);

    useEffect(() => {
        onInsertRef.current = onInsert;
        onUpdateRef.current = onUpdate;
        onDeleteRef.current = onDelete;
        onChangeRef.current = onChange;
    }, [onInsert, onUpdate, onDelete, onChange]);

    useEffect(() => {
        // Skip se non abilitato o Supabase non configurato
        const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
        const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

        if (!enabled) return;

        if (!url || !key) {
            console.error(
                '[useRealtime] Supabase Realtime non configurato: variabili d\'ambiente NEXT_PUBLIC_SUPABASE_URL e/o NEXT_PUBLIC_SUPABASE_ANON_KEY mancanti. ' +
                'Assicurati di averle impostate nel dashboard Vercel (Settings > Environment Variables).'
            );
            return;
        }

        if (url === 'https://your-project.supabase.co' || key === 'your-anon-key-here') {
            console.error(
                '[useRealtime] Supabase Realtime non configurato: NEXT_PUBLIC_SUPABASE_URL o NEXT_PUBLIC_SUPABASE_ANON_KEY contengono valori placeholder. ' +
                'Imposta i valori reali nel dashboard Vercel.'
            );
            return;
        }

        let channel: RealtimeChannel;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        let supabaseInstance: any;

        async function subscribe() {
            const { createClient } = await import('@/lib/supabase/client');
            supabaseInstance = createClient();

            // Nome fisso per il canale (basato su tabella, schema e filtro)
            const channelName = `realtime:${schema}:${table}:${filter || 'all'}`;

            // Rimuovi tutti i canali esistenti per evitare conflitti
            const existingChannels = supabaseInstance.getChannels();
            for (const existingChannel of existingChannels) {
                await supabaseInstance.removeChannel(existingChannel);
            }

            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const channelConfig: any = {
                event,
                schema,
                table,
            };

            if (filter) {
                channelConfig.filter = filter;
            }

            channel = supabaseInstance
                .channel(channelName)
                .on('postgres_changes', channelConfig, (payload: RealtimePostgresChangesPayload<T>) => {
                    onChangeRef.current?.(payload);

                    switch (payload.eventType) {
                        case 'INSERT':
                            onInsertRef.current?.(payload.new as T);
                            break;
                        case 'UPDATE':
                            onUpdateRef.current?.({ old: payload.old as T, new: payload.new as T });
                            break;
                        case 'DELETE':
                            onDeleteRef.current?.(payload.old as T);
                            break;
                    }
                })
                .subscribe();

            channelRef.current = channel;
        }

        subscribe();

        return () => {
            if (channelRef.current && supabaseInstance) {
                supabaseInstance.removeChannel(channelRef.current);
                channelRef.current = null;
            }
        };
    }, [table, schema, event, filter, enabled]);

    const unsubscribe = useCallback(() => {
        if (channelRef.current) {
            channelRef.current.unsubscribe();
            channelRef.current = null;
        }
    }, []);

    return { unsubscribe };
}
