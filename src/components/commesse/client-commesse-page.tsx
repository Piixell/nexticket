'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import TopBar from '@/components/layout/topbar';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { getClientCommesse, type AppClientCommessa } from '@/lib/api';

const labels: Record<AppClientCommessa['status'], string> = {
    active: 'Attiva', completed: 'Completata', on_hold: 'In pausa', cancelled: 'Annullata',
};

export function ClientCommessePage() {
    const [commesse, setCommesse] = useState<AppClientCommessa[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [search, setSearch] = useState('');
    const [status, setStatus] = useState('all');

    useEffect(() => {
        let active = true;
        getClientCommesse().then(rows => {
            if (active) setCommesse(rows);
        }).catch(err => {
            if (active) setError(err instanceof Error ? err.message : 'Impossibile caricare le commesse');
        }).finally(() => {
            if (active) setLoading(false);
        });
        return () => { active = false; };
    }, []);

    const visible = useMemo(() => commesse.filter(commessa =>
        (status === 'all' || commessa.status === status) &&
        `${commessa.code} ${commessa.name}`.toLocaleLowerCase('it').includes(search.toLocaleLowerCase('it'))
    ), [commesse, search, status]);

    return <div className="space-y-6">
        <TopBar title="Commesse" />
        <div className="px-4 pb-8 sm:px-6 lg:px-8 space-y-6">
            <div>
                <h1 className="text-2xl font-semibold tracking-tight">Le tue commesse</h1>
                <p className="text-sm text-muted-foreground">Segui il piano condiviso e l’avanzamento dei progetti.</p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
                <Input aria-label="Cerca commesse" placeholder="Cerca per nome o codice" value={search}
                    onChange={event => setSearch(event.target.value)} className="sm:max-w-sm" />
                <select aria-label="Filtra per stato" value={status} onChange={event => setStatus(event.target.value)}
                    className="h-9 rounded-md border bg-background px-3 text-sm sm:w-48">
                    <option value="all">Tutti gli stati</option>
                    {Object.entries(labels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
            </div>
            {loading && <p role="status" className="text-sm text-muted-foreground">Caricamento commesse…</p>}
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            {!loading && !error && visible.length === 0 &&
                <p className="rounded-lg border p-8 text-center text-sm text-muted-foreground">Nessuna commessa trovata.</p>}
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {visible.map(commessa => <Link key={commessa.id} href={`/commesse/${commessa.id}`}
                    className="rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
                    <Card className="h-full transition-shadow hover:shadow-md">
                        <CardHeader className="space-y-2">
                            <div className="flex items-start justify-between gap-3">
                                <span className="text-xs font-medium text-muted-foreground">{commessa.code}</span>
                                <Badge variant="outline">{labels[commessa.status]}</Badge>
                            </div>
                            <CardTitle className="text-lg">{commessa.name}</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4 text-sm">
                            {commessa.description && <p className="line-clamp-2 text-muted-foreground">{commessa.description}</p>}
                            <p className="text-muted-foreground">{commessa.startDate} → {commessa.endDate}</p>
                            <div className="space-y-1"><div className="flex justify-between"><span>Avanzamento</span>
                                <strong>{commessa.progress}%</strong></div><Progress value={commessa.progress} /></div>
                            {commessa.referents.length > 0 && <p className="text-muted-foreground">
                                Referenti Nexvia: {commessa.referents.join(', ')}</p>}
                        </CardContent>
                    </Card>
                </Link>)}
            </div>
        </div>
    </div>;
}
