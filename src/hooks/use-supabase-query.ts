'use client';

import { useState, useEffect, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/lib/supabase/database.types';

type SupabaseClientType = SupabaseClient<Database>;

interface UseSupabaseQueryOptions<T> {
    queryFn: (supabase: SupabaseClientType) => Promise<T>;
    enabled?: boolean;
}

interface UseSupabaseQueryResult<T> {
    data: T | null;
    isLoading: boolean;
    error: string | null;
    refetch: () => Promise<void>;
}

export function useSupabaseQuery<T>({
    queryFn,
    enabled = true,
}: UseSupabaseQueryOptions<T>): UseSupabaseQueryResult<T> {
    const [data, setData] = useState<T | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchData = useCallback(async () => {
        if (!enabled) {
            setIsLoading(false);
            return;
        }
        setIsLoading(true);
        setError(null);
        try {
            const supabase = createClient();
            const result = await queryFn(supabase);
            setData(result);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Errore nel caricamento dei dati');
        } finally {
            setIsLoading(false);
        }
    }, [queryFn, enabled]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    return { data, isLoading, error, refetch: fetchData };
}

// Singleton supabase client for the browser
let browserClient: SupabaseClientType | null = null;
export function getSupabaseBrowserClient(): SupabaseClientType {
    if (!browserClient) {
        browserClient = createClient();
    }
    return browserClient;
}
