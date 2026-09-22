'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { addMonths, endOfMonth, format, startOfMonth, subMonths } from 'date-fns';
import { it } from 'date-fns/locale';
import { formatInTimeZone } from 'date-fns-tz';
import {
    ArrowRight,
    BriefcaseBusiness,
    CalendarRange,
    ChevronLeft,
    ChevronRight,
    CircleDollarSign,
    Clock3,
    Download,
    Loader2,
    MapPin,
    Users,
} from 'lucide-react';
import { toast } from 'sonner';

import TopBar from '@/components/layout/topbar';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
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
import { ACTIVITY_TIME_ZONE } from '@/lib/activities/domain';
import {
    getActivityReportTotals,
    groupActivitiesByCommessa,
    groupActivitiesByDay,
    groupActivitiesByOperator,
    groupActivitiesByTicket,
} from '@/lib/activities/report';
import { useApp } from '@/lib/context';
import {
    getActivities,
    getClients,
    getCommesse,
    getProfiles,
    type ActivityStatus,
    type AppActivity,
    type AppClient,
    type AppCommessa,
    type AppUser,
} from '@/lib/api';

const statusLabels: Record<ActivityStatus, string> = {
    open: 'Aperto',
    planned: 'Pianificato',
    in_progress: 'In corso',
    closed: 'Chiuso',
};

const hours = (minutes: number) => (minutes / 60).toLocaleString('it-IT', { maximumFractionDigits: 2 });

export default function ReportPage() {
    const { user } = useApp();
    const canReadAll = user?.role === 'admin' || user?.role === 'manager';
    const [month, setMonth] = useState(() => startOfMonth(new Date()));
    const [activities, setActivities] = useState<AppActivity[]>([]);
    const [clients, setClients] = useState<AppClient[]>([]);
    const [commesse, setCommesse] = useState<AppCommessa[]>([]);
    const [operators, setOperators] = useState<AppUser[]>([]);
    const [clientId, setClientId] = useState('all');
    const [commessaId, setCommessaId] = useState('all');
    const [status, setStatus] = useState<'all' | ActivityStatus>('all');
    const [operatorId, setOperatorId] = useState('all');
    const [loading, setLoading] = useState(true);

    const loadActivities = useCallback(async () => {
        try {
            setLoading(true);
            setActivities(await getActivities({
                startDate: format(startOfMonth(month), 'yyyy-MM-dd'),
                endDate: format(endOfMonth(month), 'yyyy-MM-dd'),
                clientId: clientId === 'all' ? undefined : clientId,
                commessaId: commessaId === 'all' ? undefined : commessaId,
                status: status === 'all' ? undefined : status,
                operatorId: canReadAll && operatorId !== 'all' ? operatorId : undefined,
            }));
        } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Errore nel caricamento del report');
        } finally {
            setLoading(false);
        }
    }, [canReadAll, clientId, commessaId, month, operatorId, status]);

    useEffect(() => {
        void Promise.all([
            getClients(),
            getCommesse(),
            canReadAll ? getProfiles() : Promise.resolve([] as AppUser[]),
        ]).then(([clientRows, commessaRows, operatorRows]) => {
            setClients(clientRows);
            setCommesse(commessaRows);
            setOperators(operatorRows);
        }).catch(error => toast.error(error instanceof Error ? error.message : 'Errore nel caricamento dei filtri'));
    }, [canReadAll]);
    useEffect(() => { void loadActivities(); }, [loadActivities]);

    const totals = useMemo(() => getActivityReportTotals(activities), [activities]);
    const operatorGroups = useMemo(() => groupActivitiesByOperator(activities), [activities]);
    const commessaGroups = useMemo(() => groupActivitiesByCommessa(activities), [activities]);
    const ticketGroups = useMemo(() => groupActivitiesByTicket(activities), [activities]);
    const dayGroups = useMemo(() => groupActivitiesByDay(activities), [activities]);
    const availableCommesse = commesse.filter(item => clientId === 'all' || item.clientId === clientId);

    const exportCsv = () => {
        const columns = ['Data', 'Ora inizio', 'Ora fine', 'Durata minuti', 'Cliente', 'Commessa', 'Ticket', 'Operatore', 'Stato', 'Trasferta', 'Ore viaggio', 'KM', 'Fatturabile', 'Titolo', 'Descrizione'];
        const escape = (value: unknown) => `"${String(value ?? '').replaceAll('"', '""')}"`;
        const rows = activities.map(activity => [
            formatInTimeZone(activity.startAt, ACTIVITY_TIME_ZONE, 'dd/MM/yyyy'),
            formatInTimeZone(activity.startAt, ACTIVITY_TIME_ZONE, 'HH:mm'),
            formatInTimeZone(activity.endAt, ACTIVITY_TIME_ZONE, 'HH:mm'),
            activity.durationMinutes,
            activity.clientName,
            `${activity.commessaCode || ''} ${activity.commessaName || ''}`.trim(),
            activity.ticketCode,
            `${activity.creatorFirstName} ${activity.creatorLastName}`,
            statusLabels[activity.status],
            activity.travel ? 'Sì' : 'No',
            activity.travel ? `${String(Math.floor(activity.travelMinutes / 60)).padStart(2, '0')}:${String(activity.travelMinutes % 60).padStart(2, '0')}` : '',
            activity.travel ? activity.travelKm : '',
            activity.commessaBillable ? 'Sì' : 'No',
            activity.title,
            activity.description,
        ]);
        const csv = [columns, ...rows].map(row => row.map(escape).join(';')).join('\n');
        const url = URL.createObjectURL(new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' }));
        const link = document.createElement('a');
        link.href = url;
        link.download = `report-attivita-${format(month, 'yyyy-MM')}.csv`;
        link.click();
        URL.revokeObjectURL(url);
    };

    return (
        <div>
            <TopBar title="Report attività" />
            <main className="space-y-4 p-3 animate-fade-in sm:p-4">
                <section className="flex flex-col justify-between gap-3 rounded-xl border bg-card p-4 shadow-sm lg:flex-row lg:items-center">
                    <div><p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">Consuntivo operativo</p><h1 className="mt-1 text-xl font-semibold">Tutte le attività contano, in ogni stato</h1><p className="mt-1 text-sm text-muted-foreground">La fatturabilità segue sempre la configurazione corrente della commessa.</p></div>
                    <div className="flex flex-wrap items-center gap-2"><div className="flex items-center rounded-lg border p-0.5"><Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setMonth(value => subMonths(value, 1))}><ChevronLeft className="h-4 w-4" /></Button><span className="min-w-32 text-center text-sm font-medium capitalize">{format(month, 'MMMM yyyy', { locale: it })}</span><Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setMonth(value => addMonths(value, 1))}><ChevronRight className="h-4 w-4" /></Button></div><Button variant="outline" className="gap-2" onClick={exportCsv} disabled={!activities.length}><Download className="h-4 w-4" />Esporta CSV</Button><Button asChild className="gap-2"><Link href="/report/delta">Analisi delta<ArrowRight className="h-4 w-4" /></Link></Button></div>
                </section>

                <section className="grid gap-2 rounded-xl border bg-card p-3 md:grid-cols-2 xl:grid-cols-4">
                    <Select value={clientId} onValueChange={value => { setClientId(value); setCommessaId('all'); }}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Tutti i clienti</SelectItem>{clients.map(item => <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>)}</SelectContent></Select>
                    <Select value={commessaId} onValueChange={setCommessaId}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Tutte le commesse</SelectItem>{availableCommesse.map(item => <SelectItem key={item.id} value={item.id}>{item.code} · {item.name}</SelectItem>)}</SelectContent></Select>
                    <Select value={status} onValueChange={value => setStatus(value as typeof status)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Tutti gli stati</SelectItem>{Object.entries(statusLabels).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}</SelectContent></Select>
                    {canReadAll && <Select value={operatorId} onValueChange={setOperatorId}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Tutti gli operatori</SelectItem>{operators.filter(item => item.isActive).map(item => <SelectItem key={item.id} value={item.id}>{item.firstName} {item.lastName}</SelectItem>)}</SelectContent></Select>}
                </section>

                {loading ? <div className="flex min-h-64 items-center justify-center"><Loader2 className="h-7 w-7 animate-spin text-primary" /></div> : (
                    <>
                        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
                            {[
                                { label: 'Attività', value: totals.activityCount, icon: CalendarRange, color: 'text-blue-600 bg-blue-500/10' },
                                { label: 'Ore totali', value: hours(totals.totalMinutes), icon: Clock3, color: 'text-violet-600 bg-violet-500/10' },
                                { label: 'Ore fatturabili', value: hours(totals.billableMinutes), icon: CircleDollarSign, color: 'text-emerald-600 bg-emerald-500/10' },
                                { label: 'Ore non fatturabili', value: hours(totals.nonBillableMinutes), icon: BriefcaseBusiness, color: 'text-slate-600 bg-slate-500/10' },
                                { label: 'Trasferte', value: totals.travelCount, icon: MapPin, color: 'text-amber-600 bg-amber-500/10' },
                            ].map(item => <Card key={item.label}><CardContent className="flex items-center gap-3 p-3"><div className={`rounded-lg p-2 ${item.color}`}><item.icon className="h-5 w-5" /></div><div><p className="text-xs text-muted-foreground">{item.label}</p><p className="text-lg font-semibold">{item.value}</p></div></CardContent></Card>)}
                        </section>

                        <section className="grid gap-4 xl:grid-cols-3">
                            <Card><CardHeader className="p-3"><CardTitle className="flex items-center gap-2 text-sm"><Users className="h-4 w-4" />Per operatore</CardTitle></CardHeader><CardContent className="space-y-2 p-3 pt-0">{operatorGroups.length ? operatorGroups.map(group => <div key={group.operatorId} className="flex items-center gap-3 rounded-lg border p-2.5"><Avatar className="h-8 w-8"><AvatarFallback className="text-xs">{group.firstName[0]}{group.lastName[0]}</AvatarFallback></Avatar><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{group.firstName} {group.lastName}</p><p className="text-xs text-muted-foreground">{group.activityCount} attività · {group.ticketCount} ticket</p></div><div className="text-right"><p className="text-sm font-semibold">{hours(group.totalMinutes)} h</p><p className="text-xs text-emerald-600">{hours(group.billableMinutes)} h fatt.</p></div></div>) : <p className="py-8 text-center text-sm text-muted-foreground">Nessun dato nel periodo</p>}</CardContent></Card>
                            <Card><CardHeader className="p-3"><CardTitle className="flex items-center gap-2 text-sm"><BriefcaseBusiness className="h-4 w-4" />Per commessa</CardTitle></CardHeader><CardContent className="space-y-2 p-3 pt-0">{commessaGroups.length ? commessaGroups.slice(0, 8).map(group => <div key={group.commessaId} className="flex items-center justify-between gap-3 rounded-lg border p-2.5"><div className="min-w-0"><p className="truncate text-sm font-medium">{group.commessaCode ? `${group.commessaCode} · ` : ''}{group.commessaName || 'Commessa'}</p><p className="text-xs text-muted-foreground">{group.activityCount} attività · {group.operatorCount} operatori</p></div><div className="text-right"><p className="text-sm font-semibold">{hours(group.totalMinutes)} h</p><p className="text-xs text-emerald-600">{hours(group.billableMinutes)} h fatt.</p></div></div>) : <p className="py-8 text-center text-sm text-muted-foreground">Nessun dato nel periodo</p>}</CardContent></Card>
                            <Card><CardHeader className="p-3"><CardTitle className="flex items-center gap-2 text-sm"><BriefcaseBusiness className="h-4 w-4" />Per ticket</CardTitle></CardHeader><CardContent className="space-y-2 p-3 pt-0">{ticketGroups.length ? ticketGroups.slice(0, 8).map(group => <div key={group.ticketId || 'none'} className="flex items-center justify-between gap-3 rounded-lg border p-2.5"><div className="min-w-0"><p className="truncate text-sm font-medium">{group.ticketCode ? `${group.ticketCode} · ${group.ticketTitle}` : 'Attività senza ticket'}</p><p className="text-xs text-muted-foreground">{group.activityCount} attività · {group.operatorCount} operatori</p></div><div className="text-right"><p className="text-sm font-semibold">{hours(group.totalMinutes)} h</p><p className="text-xs text-emerald-600">{hours(group.billableMinutes)} h fatt.</p></div></div>) : <p className="py-8 text-center text-sm text-muted-foreground">Nessun dato nel periodo</p>}</CardContent></Card>
                        </section>

                        <Card><CardHeader className="p-3"><CardTitle className="text-sm">Dettaglio attività</CardTitle></CardHeader><CardContent className="overflow-x-auto p-0"><Table><TableHeader><TableRow><TableHead>Data e ora</TableHead><TableHead>Attività</TableHead><TableHead>Cliente / commessa</TableHead><TableHead>Operatore</TableHead><TableHead>Stato</TableHead><TableHead className="text-right">Durata</TableHead></TableRow></TableHeader><TableBody>{activities.map(activity => <TableRow key={activity.id}><TableCell className="whitespace-nowrap text-xs">{formatInTimeZone(activity.startAt, ACTIVITY_TIME_ZONE, 'dd/MM/yyyy HH:mm')}</TableCell><TableCell><p className="font-medium">{activity.title}</p><p className="text-xs text-muted-foreground">{activity.ticketCode || 'Senza ticket'}{activity.travel ? ' · Trasferta' : ''}</p></TableCell><TableCell className="text-xs">{activity.clientName}<br /><span className="text-muted-foreground">{activity.commessaCode} · {activity.commessaName}</span></TableCell><TableCell className="text-xs">{activity.creatorFirstName} {activity.creatorLastName}</TableCell><TableCell><Badge variant="outline">{statusLabels[activity.status]}</Badge></TableCell><TableCell className="text-right font-medium">{hours(activity.durationMinutes)} h</TableCell></TableRow>)}</TableBody></Table></CardContent></Card>

                        {dayGroups.length > 0 && <p className="text-right text-xs text-muted-foreground">{dayGroups.length} giornate con attività nel periodo</p>}
                    </>
                )}
            </main>
        </div>
    );
}
