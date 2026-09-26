'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import TopBar from '@/components/layout/topbar';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { getClientCommessaById, type AppClientCommessa } from '@/lib/api';
import { TaskPanel } from './task-panel';

export function ClientCommessaDetail({ id }: { id: string }) {
    const [commessa, setCommessa] = useState<AppClientCommessa | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const refresh = useCallback(async () => {
        try {
            setCommessa(await getClientCommessaById(id));
            setError('');
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Commessa non trovata');
        } finally {
            setLoading(false);
        }
    }, [id]);
    useEffect(() => { void refresh(); }, [refresh]);

    return <div className="space-y-6">
        <TopBar title="Dettaglio commessa" />
        <main className="space-y-6 px-4 pb-8 sm:px-6 lg:px-8">
            <Link href="/commesse" className="text-sm text-primary hover:underline">← Tutte le commesse</Link>
            {loading && <p role="status">Caricamento commessa…</p>}
            {error && <p role="alert" className="text-destructive">{error}</p>}
            {commessa && <>
                <div className="flex flex-wrap items-start justify-between gap-3">
                    <div><p className="text-sm text-muted-foreground">{commessa.code}</p>
                        <h1 className="text-2xl font-semibold tracking-tight">{commessa.name}</h1></div>
                    <Badge variant="outline">{commessa.status === 'active' ? 'Attiva' :
                        commessa.status === 'completed' ? 'Completata' :
                        commessa.status === 'on_hold' ? 'In pausa' : 'Annullata'}</Badge>
                </div>
                <div className="grid gap-4 md:grid-cols-3">
                    <Card className="md:col-span-2"><CardHeader><CardTitle className="text-base">Progetto</CardTitle></CardHeader>
                        <CardContent className="space-y-3 text-sm">
                            <p className="whitespace-pre-wrap text-muted-foreground">{commessa.description || 'Nessuna descrizione condivisa.'}</p>
                            <p>Periodo: {commessa.startDate} → {commessa.endDate}</p>
                            {commessa.referents.length > 0 && <p>Referenti Nexvia: {commessa.referents.join(', ')}</p>}
                        </CardContent></Card>
                    <Card><CardHeader><CardTitle className="text-base">Avanzamento</CardTitle></CardHeader>
                        <CardContent className="space-y-3"><strong className="text-3xl">{commessa.progress}%</strong>
                            <Progress value={commessa.progress} /></CardContent></Card>
                </div>
                <TaskPanel commessaId={id} canManage={false} />
            </>}
        </main>
    </div>;
}
