'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { addMonths, endOfMonth, format, startOfMonth, subMonths } from 'date-fns';
import { it } from 'date-fns/locale';
import { formatInTimeZone } from 'date-fns-tz';
import {
    AlertTriangle,
    BriefcaseBusiness,
    CalendarDays,
    ChevronLeft,
    ChevronRight,
    CircleDollarSign,
    Clock3,
    FileClock,
    Loader2,
    MapPin,
    Pencil,
    Plus,
    Search,
    Trash2,
} from 'lucide-react';
import { toast } from 'sonner';

import { ActivityFormDialog } from '@/components/activities/activity-form-dialog';
import TopBar from '@/components/layout/topbar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { useApp } from '@/lib/context';
import { filterActivities, getActivityTotals } from '@/lib/activity-entries';
import {
    deleteActivity,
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
import { ACTIVITY_TIME_ZONE } from '@/lib/activities/domain';
import { cn } from '@/lib/utils';

const statusStyle: Record<ActivityStatus, { label: string; className: string; dot: string }> = {
    open: { label: 'Aperto', className: 'border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-900 dark:bg-sky-950/40 dark:text-sky-300', dot: 'bg-sky-500' },
    planned: { label: 'Pianificato', className: 'border-violet-200 bg-violet-50 text-violet-700 dark:border-violet-900 dark:bg-violet-950/40 dark:text-violet-300', dot: 'bg-violet-500' },
    in_progress: { label: 'In corso', className: 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300', dot: 'bg-amber-500' },
    closed: { label: 'Chiuso', className: 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300', dot: 'bg-emerald-500' },
};

function durationLabel(minutes: number) {
    const hours = Math.floor(minutes / 60);
    const remainder = minutes % 60;
    if (!hours) return `${remainder} min`;
    return remainder ? `${hours} h ${remainder} min` : `${hours} h`;
}

function travelLabel(activity: AppActivity) {
    const duration = activity.travelMinutes
        ? `${String(Math.floor(activity.travelMinutes / 60)).padStart(2, '0')}:${String(activity.travelMinutes % 60).padStart(2, '0')}`
        : '00:00';
    return `Trasferta · ${duration} · ${activity.travelKm.toLocaleString('it-IT')} km`;
}

export default function ActivitiesPage() {
    const { user } = useApp();
    const canReadAll = user?.role === 'admin' || user?.role === 'manager';
    const [month, setMonth] = useState(() => startOfMonth(new Date()));
    const [activities, setActivities] = useState<AppActivity[]>([]);
    const [clients, setClients] = useState<AppClient[]>([]);
    const [commesse, setCommesse] = useState<AppCommessa[]>([]);
    const [operators, setOperators] = useState<AppUser[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [clientId, setClientId] = useState('all');
    const [commessaId, setCommessaId] = useState('all');
    const [status, setStatus] = useState<'all' | ActivityStatus>('all');
    const [operatorId, setOperatorId] = useState('all');
    const [formOpen, setFormOpen] = useState(false);
    const [editing, setEditing] = useState<AppActivity | null>(null);

    const loadActivities = useCallback(async () => {
        try {
            setLoading(true);
            const rows = await getActivities({
                startDate: format(startOfMonth(month), 'yyyy-MM-dd'),
                endDate: format(endOfMonth(month), 'yyyy-MM-dd'),
                clientId: clientId === 'all' ? undefined : clientId,
                commessaId: commessaId === 'all' ? undefined : commessaId,
                status: status === 'all' ? undefined : status,
                operatorId: canReadAll && operatorId !== 'all' ? operatorId : undefined,
            });
            setActivities(rows);
        } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Errore nel caricamento delle attività');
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

    const visible = useMemo(() => filterActivities(activities, search), [activities, search]);
    const totals = useMemo(() => getActivityTotals(visible), [visible]);
    const availableCommesse = commesse.filter(item => clientId === 'all' || item.clientId === clientId);
    const grouped = useMemo(() => {
        const groups = new Map<string, AppActivity[]>();
        visible.forEach(activity => {
            const key = formatInTimeZone(activity.startAt, ACTIVITY_TIME_ZONE, 'yyyy-MM-dd');
            groups.set(key, [...(groups.get(key) || []), activity]);
        });
        return [...groups.entries()].sort(([a], [b]) => b.localeCompare(a));
    }, [visible]);

    const openCreate = () => {
        setEditing(null);
        setFormOpen(true);
    };

    const remove = async (activity: AppActivity) => {
        if (!window.confirm(`Eliminare l’attività “${activity.title}”?`)) return;
        try {
            await deleteActivity(activity.id);
            toast.success('Attività eliminata');
            await loadActivities();
        } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Errore nella cancellazione dell’attività');
        }
    };

    return (
        <div>
            <TopBar title="Attività" />
            <main className="space-y-4 p-3 animate-fade-in sm:p-4">
                <section className="relative overflow-hidden rounded-xl border bg-card p-4 shadow-sm">
                    <div className="absolute inset-y-0 left-0 w-1.5 bg-gradient-to-b from-sky-500 via-blue-600 to-indigo-700" />
                    <div className="flex flex-col justify-between gap-4 pl-2 lg:flex-row lg:items-center">
                        <div>
                            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">Registro operativo</p>
                            <h1 className="mt-1 text-xl font-semibold tracking-tight">Interventi di {format(month, 'MMMM yyyy', { locale: it })}</h1>
                            <p className="mt-1 text-sm text-muted-foreground">Ogni attività è una sola registrazione condivisa da calendario, ticket e report.</p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                            <div className="flex items-center rounded-lg border bg-background p-0.5">
                                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setMonth(value => subMonths(value, 1))} aria-label="Mese precedente">
                                    <ChevronLeft className="h-4 w-4" />
                                </Button>
                                <span className="min-w-32 px-2 text-center text-sm font-medium capitalize">{format(month, 'MMMM yyyy', { locale: it })}</span>
                                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setMonth(value => addMonths(value, 1))} aria-label="Mese successivo">
                                    <ChevronRight className="h-4 w-4" />
                                </Button>
                            </div>
                            <Button onClick={openCreate} className="gap-2">
                                <Plus className="h-4 w-4" />Nuova attività
                            </Button>
                        </div>
                    </div>
                </section>

                <section className="grid gap-3 sm:grid-cols-3">
                    <Card><CardContent className="flex items-center gap-3 p-3"><div className="rounded-lg bg-blue-500/10 p-2 text-blue-600"><FileClock className="h-5 w-5" /></div><div><p className="text-xs text-muted-foreground">Attività</p><p className="text-lg font-semibold">{visible.length}</p></div></CardContent></Card>
                    <Card><CardContent className="flex items-center gap-3 p-3"><div className="rounded-lg bg-violet-500/10 p-2 text-violet-600"><Clock3 className="h-5 w-5" /></div><div><p className="text-xs text-muted-foreground">Ore registrate</p><p className="text-lg font-semibold">{totals.totalHours.toLocaleString('it-IT', { maximumFractionDigits: 2 })}</p></div></CardContent></Card>
                    <Card><CardContent className="flex items-center gap-3 p-3"><div className="rounded-lg bg-emerald-500/10 p-2 text-emerald-600"><CircleDollarSign className="h-5 w-5" /></div><div><p className="text-xs text-muted-foreground">Ore fatturabili</p><p className="text-lg font-semibold">{totals.billableHours.toLocaleString('it-IT', { maximumFractionDigits: 2 })}</p></div></CardContent></Card>
                </section>

                <section className="grid gap-2 rounded-xl border bg-card p-3 md:grid-cols-2 xl:grid-cols-5">
                    <div className="relative xl:col-span-1">
                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input value={search} onChange={event => setSearch(event.target.value)} placeholder="Cerca nel registro…" className="pl-8" />
                    </div>
                    <Select value={clientId} onValueChange={value => { setClientId(value); setCommessaId('all'); }}>
                        <SelectTrigger><SelectValue placeholder="Tutti i clienti" /></SelectTrigger>
                        <SelectContent><SelectItem value="all">Tutti i clienti</SelectItem>{clients.map(client => <SelectItem key={client.id} value={client.id}>{client.name}</SelectItem>)}</SelectContent>
                    </Select>
                    <Select value={commessaId} onValueChange={setCommessaId}>
                        <SelectTrigger><SelectValue placeholder="Tutte le commesse" /></SelectTrigger>
                        <SelectContent><SelectItem value="all">Tutte le commesse</SelectItem>{availableCommesse.map(commessa => <SelectItem key={commessa.id} value={commessa.id}>{commessa.code} · {commessa.name}</SelectItem>)}</SelectContent>
                    </Select>
                    <Select value={status} onValueChange={value => setStatus(value as typeof status)}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent><SelectItem value="all">Tutti gli stati</SelectItem>{Object.entries(statusStyle).map(([value, config]) => <SelectItem key={value} value={value}>{config.label}</SelectItem>)}</SelectContent>
                    </Select>
                    {canReadAll && (
                        <Select value={operatorId} onValueChange={setOperatorId}>
                            <SelectTrigger><SelectValue placeholder="Tutti gli operatori" /></SelectTrigger>
                            <SelectContent><SelectItem value="all">Tutti gli operatori</SelectItem>{operators.filter(item => item.isActive).map(operator => <SelectItem key={operator.id} value={operator.id}>{operator.firstName} {operator.lastName}</SelectItem>)}</SelectContent>
                        </Select>
                    )}
                </section>

                {loading ? (
                    <div className="flex min-h-64 items-center justify-center"><Loader2 className="h-7 w-7 animate-spin text-primary" /></div>
                ) : grouped.length === 0 ? (
                    <Card><CardContent className="flex min-h-64 flex-col items-center justify-center text-center"><CalendarDays className="mb-3 h-10 w-10 text-muted-foreground/30" /><p className="font-medium">Nessuna attività nel periodo</p><p className="mt-1 text-sm text-muted-foreground">Crea il primo intervento o modifica i filtri del registro.</p><Button className="mt-4 gap-2" onClick={openCreate}><Plus className="h-4 w-4" />Nuova attività</Button></CardContent></Card>
                ) : (
                    <section className="space-y-3">
                        {grouped.map(([date, rows]) => (
                            <Card key={date} className="overflow-hidden py-0">
                                <div className="grid md:grid-cols-[9rem_1fr]">
                                    <div className="border-b bg-slate-100 px-4 py-3 text-slate-900 dark:bg-slate-800 dark:text-slate-100 md:border-b-0 md:border-r">
                                        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">Giornata</p>
                                        <p className="mt-1 text-2xl font-semibold leading-none">{format(new Date(`${date}T12:00:00`), 'dd', { locale: it })}</p>
                                        <p className="mt-1 text-sm capitalize text-slate-600 dark:text-slate-300">{format(new Date(`${date}T12:00:00`), 'EEEE MMMM', { locale: it })}</p>
                                        <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">{durationLabel(rows.reduce((sum, row) => sum + row.durationMinutes, 0))}</p>
                                    </div>
                                    <div className="divide-y">
                                        {rows.map(activity => {
                                            const style = statusStyle[activity.status];
                                            const owned = activity.creatorId === user?.id;
                                            return (
                                                <article key={activity.id} className="group grid gap-3 p-3 transition-colors hover:bg-muted/30 lg:grid-cols-[8rem_1fr_auto] lg:items-center">
                                                    <div>
                                                        <p className="font-mono text-sm font-semibold">{formatInTimeZone(activity.startAt, ACTIVITY_TIME_ZONE, 'HH:mm')}–{formatInTimeZone(activity.endAt, ACTIVITY_TIME_ZONE, 'HH:mm')}</p>
                                                        <p className="mt-0.5 text-xs text-muted-foreground">{durationLabel(activity.durationMinutes)}</p>
                                                    </div>
                                                    <div className="min-w-0">
                                                        <div className="flex flex-wrap items-center gap-1.5">
                                                            <span className={cn('h-2 w-2 rounded-full', style.dot)} />
                                                            <h2 className="truncate text-sm font-semibold">{activity.title}</h2>
                                                            <Badge variant="outline" className={cn('h-5 text-[10px]', style.className)}>{style.label}</Badge>
                                                            {activity.travel && <Badge variant="outline" className="h-5 gap-1 text-[10px]"><MapPin className="h-2.5 w-2.5" />{travelLabel(activity)}</Badge>}
                                                            {activity.pendingReportRequest && <Badge variant="outline" className="h-5 gap-1 text-[10px]"><FileClock className="h-2.5 w-2.5" />Rapportino da preparare</Badge>}
                                                            {activity.needsReview && <Badge variant="destructive" className="h-5 gap-1 text-[10px]"><AlertTriangle className="h-2.5 w-2.5" />Da verificare</Badge>}
                                                        </div>
                                                        <p className="mt-1 truncate text-xs text-muted-foreground"><BriefcaseBusiness className="mr-1 inline h-3 w-3" />{activity.clientName} · {activity.commessaCode} {activity.commessaName}{activity.ticketCode ? ` · ${activity.ticketCode}` : ''}</p>
                                                        <p className="mt-1 text-xs text-muted-foreground">{activity.creatorFirstName} {activity.creatorLastName}{activity.contactName ? ` · Contatto: ${activity.contactName}` : ''}</p>
                                                    </div>
                                                    {owned && (
                                                        <div className="flex justify-end gap-1">
                                                            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => { setEditing(activity); setFormOpen(true); }} aria-label="Modifica attività"><Pencil className="h-3.5 w-3.5" /></Button>
                                                            <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => void remove(activity)} aria-label="Elimina attività"><Trash2 className="h-3.5 w-3.5" /></Button>
                                                        </div>
                                                    )}
                                                </article>
                                            );
                                        })}
                                    </div>
                                </div>
                            </Card>
                        ))}
                    </section>
                )}
            </main>

            <ActivityFormDialog
                open={formOpen}
                onOpenChange={setFormOpen}
                activity={editing}
                onSaved={loadActivities}
            />
        </div>
    );
}
