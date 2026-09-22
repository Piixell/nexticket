'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { addMonths, endOfMonth, format, startOfMonth, subMonths } from 'date-fns';
import { it } from 'date-fns/locale';
import { AlertTriangle, ArrowLeft, CheckCircle2, ChevronLeft, ChevronRight, Download, Loader2 } from 'lucide-react';
import * as XLSX from 'xlsx';
import { toast } from 'sonner';

import TopBar from '@/components/layout/topbar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { groupActivitiesByDay } from '@/lib/activities/report';
import { useApp } from '@/lib/context';
import {
    getActivities,
    getAppSettings,
    getProfiles,
    type ActivityStatus,
    type AppActivity,
    type AppUser,
} from '@/lib/api';

type DeltaRow = {
    date: string;
    operatorId: string;
    operatorName: string;
    activityCount: number;
    totalMinutes: number;
    targetMinutes: number;
    deltaMinutes: number;
    percentage: number;
    meetsThreshold: boolean;
};

const statusLabels: Record<ActivityStatus, string> = {
    open: 'Aperto',
    planned: 'Pianificato',
    in_progress: 'In corso',
    closed: 'Chiuso',
};

const hourLabel = (minutes: number) => `${(minutes / 60).toLocaleString('it-IT', { maximumFractionDigits: 2 })} h`;

export default function DeltaReportPage() {
    const { user } = useApp();
    const canReadAll = user?.role === 'admin' || user?.role === 'manager';
    const [month, setMonth] = useState(() => startOfMonth(new Date()));
    const [activities, setActivities] = useState<AppActivity[]>([]);
    const [operators, setOperators] = useState<AppUser[]>([]);
    const [dailyHoursTarget, setDailyHoursTarget] = useState(8);
    const [threshold, setThreshold] = useState(80);
    const [operatorId, setOperatorId] = useState('all');
    const [dateFilter, setDateFilter] = useState('all');
    const [status, setStatus] = useState<'all' | ActivityStatus>('all');
    const [loading, setLoading] = useState(true);

    const loadData = useCallback(async () => {
        try {
            setLoading(true);
            const [activityRows, settings, operatorRows] = await Promise.all([
                getActivities({
                    startDate: format(startOfMonth(month), 'yyyy-MM-dd'),
                    endDate: format(endOfMonth(month), 'yyyy-MM-dd'),
                    status: status === 'all' ? undefined : status,
                    operatorId: canReadAll && operatorId !== 'all' ? operatorId : undefined,
                }),
                getAppSettings(),
                canReadAll ? getProfiles() : Promise.resolve([] as AppUser[]),
            ]);
            setActivities(activityRows);
            setOperators(operatorRows);
            setDailyHoursTarget(settings?.dailyHoursTarget || 8);
            setThreshold(settings?.dailyActivityThreshold || 80);
        } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Errore nel caricamento dell’analisi delta');
        } finally {
            setLoading(false);
        }
    }, [canReadAll, month, operatorId, status]);

    useEffect(() => { void loadData(); }, [loadData]);

    const rows = useMemo<DeltaRow[]>(() => groupActivitiesByDay(activities).flatMap(day =>
        day.operators.map(operator => {
            const targetMinutes = dailyHoursTarget * 60;
            const percentage = targetMinutes ? (operator.totalMinutes / targetMinutes) * 100 : 0;
            return {
                date: day.date,
                operatorId: operator.operatorId,
                operatorName: `${operator.firstName} ${operator.lastName}`.trim(),
                activityCount: operator.activityCount,
                totalMinutes: operator.totalMinutes,
                targetMinutes,
                deltaMinutes: operator.totalMinutes - targetMinutes,
                percentage,
                meetsThreshold: percentage >= threshold,
            };
        })
    ).filter(row => dateFilter === 'all' || row.date === dateFilter), [activities, dailyHoursTarget, dateFilter, threshold]);

    const dates = [...new Set(groupActivitiesByDay(activities).map(day => day.date))];
    const covered = rows.filter(row => row.meetsThreshold).length;
    const totalMinutes = rows.reduce((sum, row) => sum + row.totalMinutes, 0);
    const totalTarget = rows.reduce((sum, row) => sum + row.targetMinutes, 0);

    const exportExcel = () => {
        const worksheet = XLSX.utils.json_to_sheet(rows.map(row => ({
            Data: format(new Date(`${row.date}T12:00:00`), 'dd/MM/yyyy'),
            Operatore: row.operatorName,
            Attività: row.activityCount,
            'Ore registrate': row.totalMinutes / 60,
            'Obiettivo ore': row.targetMinutes / 60,
            'Delta ore': row.deltaMinutes / 60,
            Copertura: `${row.percentage.toFixed(1)}%`,
            Esito: row.meetsThreshold ? 'Soglia raggiunta' : 'Sotto soglia',
        })));
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, 'Delta attività');
        XLSX.writeFile(workbook, `delta-attivita-${format(month, 'yyyy-MM')}.xlsx`);
    };

    return (
        <div>
            <TopBar title="Analisi delta" />
            <main className="space-y-4 p-3 animate-fade-in sm:p-4">
                <section className="flex flex-col justify-between gap-3 rounded-xl border bg-card p-4 shadow-sm lg:flex-row lg:items-center">
                    <div className="flex items-start gap-3"><Button variant="outline" size="icon" className="h-8 w-8" asChild><Link href="/report"><ArrowLeft className="h-4 w-4" /></Link></Button><div><p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">Copertura giornaliera</p><h1 className="mt-1 text-xl font-semibold">Delta tra attività registrate e obiettivo</h1><p className="mt-1 text-sm text-muted-foreground">Tutti gli stati concorrono al calcolo; soglia minima configurata: {threshold}%.</p></div></div>
                    <div className="flex flex-wrap gap-2"><div className="flex items-center rounded-lg border p-0.5"><Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setMonth(value => subMonths(value, 1))}><ChevronLeft className="h-4 w-4" /></Button><span className="min-w-32 text-center text-sm font-medium capitalize">{format(month, 'MMMM yyyy', { locale: it })}</span><Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setMonth(value => addMonths(value, 1))}><ChevronRight className="h-4 w-4" /></Button></div><Button variant="outline" className="gap-2" onClick={exportExcel} disabled={!rows.length}><Download className="h-4 w-4" />Esporta Excel</Button></div>
                </section>

                <section className="grid gap-2 rounded-xl border bg-card p-3 md:grid-cols-3">
                    {canReadAll && <Select value={operatorId} onValueChange={setOperatorId}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Tutti gli operatori</SelectItem>{operators.filter(item => item.isActive).map(item => <SelectItem key={item.id} value={item.id}>{item.firstName} {item.lastName}</SelectItem>)}</SelectContent></Select>}
                    <Select value={dateFilter} onValueChange={setDateFilter}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Tutte le date</SelectItem>{dates.map(date => <SelectItem key={date} value={date}>{format(new Date(`${date}T12:00:00`), 'dd MMMM', { locale: it })}</SelectItem>)}</SelectContent></Select>
                    <Select value={status} onValueChange={value => setStatus(value as typeof status)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Tutti gli stati</SelectItem>{Object.entries(statusLabels).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}</SelectContent></Select>
                </section>

                {loading ? <div className="flex min-h-64 items-center justify-center"><Loader2 className="h-7 w-7 animate-spin text-primary" /></div> : (
                    <>
                        <section className="grid gap-3 sm:grid-cols-3"><Card><CardContent className="p-3"><p className="text-xs text-muted-foreground">Ore registrate</p><p className="mt-1 text-xl font-semibold">{hourLabel(totalMinutes)}</p></CardContent></Card><Card><CardContent className="p-3"><p className="text-xs text-muted-foreground">Obiettivo sulle righe</p><p className="mt-1 text-xl font-semibold">{hourLabel(totalTarget)}</p></CardContent></Card><Card><CardContent className="p-3"><p className="text-xs text-muted-foreground">Giornate/operatori in soglia</p><p className="mt-1 text-xl font-semibold">{covered} / {rows.length}</p></CardContent></Card></section>
                        <Card><CardHeader className="p-3"><CardTitle className="text-sm">Dettaglio giornaliero</CardTitle></CardHeader><CardContent className="overflow-x-auto p-0"><Table><TableHeader><TableRow><TableHead>Data</TableHead><TableHead>Operatore</TableHead><TableHead>Attività</TableHead><TableHead className="text-right">Registrate</TableHead><TableHead className="text-right">Obiettivo</TableHead><TableHead className="text-right">Delta</TableHead><TableHead>Copertura</TableHead></TableRow></TableHeader><TableBody>{rows.map(row => <TableRow key={`${row.date}-${row.operatorId}`}><TableCell className="whitespace-nowrap">{format(new Date(`${row.date}T12:00:00`), 'dd/MM/yyyy')}</TableCell><TableCell className="font-medium">{row.operatorName}</TableCell><TableCell>{row.activityCount}</TableCell><TableCell className="text-right">{hourLabel(row.totalMinutes)}</TableCell><TableCell className="text-right">{hourLabel(row.targetMinutes)}</TableCell><TableCell className={`text-right font-medium ${row.deltaMinutes < 0 ? 'text-red-600' : 'text-emerald-600'}`}>{row.deltaMinutes > 0 ? '+' : ''}{hourLabel(row.deltaMinutes)}</TableCell><TableCell><Badge variant="outline" className={row.meetsThreshold ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-amber-200 bg-amber-50 text-amber-700'}>{row.meetsThreshold ? <CheckCircle2 className="mr-1 h-3 w-3" /> : <AlertTriangle className="mr-1 h-3 w-3" />}{row.percentage.toFixed(0)}%</Badge></TableCell></TableRow>)}</TableBody></Table>{!rows.length && <p className="py-12 text-center text-sm text-muted-foreground">Nessuna attività per i filtri selezionati</p>}</CardContent></Card>
                    </>
                )}
            </main>
        </div>
    );
}
