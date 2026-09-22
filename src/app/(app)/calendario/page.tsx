'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
    addMonths,
    eachDayOfInterval,
    endOfMonth,
    format,
    getDay,
    isSameDay,
    isSameMonth,
    isWeekend,
    startOfMonth,
    subMonths,
} from 'date-fns';
import { it } from 'date-fns/locale';
import { formatInTimeZone } from 'date-fns-tz';
import {
    CalendarDays,
    Check,
    ChevronLeft,
    ChevronRight,
    ClipboardList,
    Clock3,
    Heart,
    Home,
    Loader2,
    Pencil,
    Plane,
    Plus,
    UserRound,
    X,
} from 'lucide-react';
import { toast } from 'sonner';

import { ActivityFormDialog } from '@/components/activities/activity-form-dialog';
import { LeaveRequestDialog } from '@/components/calendar/leave-request-dialog';
import TopBar from '@/components/layout/topbar';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { ACTIVITY_TIME_ZONE } from '@/lib/activities/domain';
import { activityOccursOnCalendarDay, buildCalendarEvents, type CalendarEvent } from '@/lib/calendar-events';
import { useApp } from '@/lib/context';
import {
    getActivities,
    getLeaveRequests,
    getProfiles,
    updateLeaveRequestStatus,
    type ActivityStatus,
    type AppActivity,
    type AppLeaveRequest,
    type AppUser,
} from '@/lib/api';
import { cn } from '@/lib/utils';

const statusStyle: Record<ActivityStatus, { label: string; event: string; dot: string }> = {
    open: { label: 'Aperto', event: 'border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-900 dark:bg-sky-950/60 dark:text-sky-200', dot: 'bg-sky-500' },
    planned: { label: 'Pianificato', event: 'border-violet-200 bg-violet-50 text-violet-800 dark:border-violet-900 dark:bg-violet-950/60 dark:text-violet-200', dot: 'bg-violet-500' },
    in_progress: { label: 'In corso', event: 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950/60 dark:text-amber-200', dot: 'bg-amber-500' },
    closed: { label: 'Chiuso', event: 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200', dot: 'bg-emerald-500' },
};

const leaveStyle: Record<string, { label: string; className: string; icon: React.ElementType }> = {
    ferie: { label: 'Ferie', className: 'bg-blue-500/12 text-blue-700 dark:text-blue-300', icon: Plane },
    permesso: { label: 'Permesso', className: 'bg-orange-500/12 text-orange-700 dark:text-orange-300', icon: ClipboardList },
    smart_working: { label: 'Smart working', className: 'bg-teal-500/12 text-teal-700 dark:text-teal-300', icon: Home },
    malattia: { label: 'Malattia', className: 'bg-rose-500/12 text-rose-700 dark:text-rose-300', icon: Heart },
};

function calendarInterval(month: Date) {
    const first = startOfMonth(month);
    const last = endOfMonth(month);
    const start = new Date(first);
    const mondayOffset = getDay(first) === 0 ? 6 : getDay(first) - 1;
    start.setDate(start.getDate() - mondayOffset);
    const end = new Date(last);
    const sundayOffset = getDay(last) === 0 ? 0 : 7 - getDay(last);
    end.setDate(end.getDate() + sundayOffset);
    return { start, end };
}

function ActivityEventChip({ event, onClick }: { event: Extract<CalendarEvent, { kind: 'activity' }>; onClick: () => void }) {
    const style = statusStyle[event.status];
    return (
        <button type="button" onClick={onClick} className={cn('w-full rounded-md border px-1.5 py-1 text-left text-[10px] transition-transform hover:-translate-y-px hover:shadow-sm', style.event)}>
            <span className="flex items-center gap-1 font-semibold">
                <span className={cn('h-1.5 w-1.5 rounded-full', style.dot)} />
                {formatInTimeZone(event.start, ACTIVITY_TIME_ZONE, 'HH:mm')}
                <span className="truncate">{event.title}</span>
            </span>
            {event.subtitle && <span className="mt-0.5 block truncate opacity-70">{event.subtitle}</span>}
        </button>
    );
}

export default function CalendarioPage() {
    const { user } = useApp();
    const canReadAll = user?.role === 'admin' || user?.role === 'manager';
    const [month, setMonth] = useState(() => startOfMonth(new Date()));
    const [activities, setActivities] = useState<AppActivity[]>([]);
    const [leaves, setLeaves] = useState<AppLeaveRequest[]>([]);
    const [operators, setOperators] = useState<AppUser[]>([]);
    const [operatorId, setOperatorId] = useState('all');
    const [loading, setLoading] = useState(true);
    const [formOpen, setFormOpen] = useState(false);
    const [leaveFormOpen, setLeaveFormOpen] = useState(false);
    const [leaveInitialDate, setLeaveInitialDate] = useState<string>();
    const [updatingLeaveId, setUpdatingLeaveId] = useState<string | null>(null);
    const [initialDate, setInitialDate] = useState<string>();
    const [editing, setEditing] = useState<AppActivity | null>(null);
    const [selected, setSelected] = useState<AppActivity | null>(null);
    const interval = useMemo(() => calendarInterval(month), [month]);

    const loadData = useCallback(async () => {
        try {
            setLoading(true);
            const [activityRows, leaveRows] = await Promise.all([
                getActivities({
                    startDate: format(interval.start, 'yyyy-MM-dd'),
                    endDate: format(interval.end, 'yyyy-MM-dd'),
                    operatorId: canReadAll && operatorId !== 'all' ? operatorId : undefined,
                }),
                getLeaveRequests(),
            ]);
            setActivities(activityRows);
            setLeaves(leaveRows);
        } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Errore nel caricamento del calendario');
        } finally {
            setLoading(false);
        }
    }, [canReadAll, interval.end, interval.start, operatorId]);

    useEffect(() => { void loadData(); }, [loadData]);
    useEffect(() => {
        if (!canReadAll) return;
        void getProfiles()
            .then(setOperators)
            .catch(error => toast.error(error instanceof Error ? error.message : 'Errore nel caricamento operatori'));
    }, [canReadAll]);

    const events = useMemo(() => buildCalendarEvents(activities, leaves), [activities, leaves]);
    const days = useMemo(() => eachDayOfInterval(interval), [interval]);
    const pendingLeaves = leaves.filter(item => item.status === 'pending');

    const createOnDay = (day: Date) => {
        setEditing(null);
        setInitialDate(format(day, 'yyyy-MM-dd'));
        setFormOpen(true);
    };

    const openActivity = (activityId: string) => {
        const activity = activities.find(item => item.id === activityId) || null;
        setSelected(activity);
    };

    const createLeave = (day = new Date()) => {
        setLeaveInitialDate(format(day, 'yyyy-MM-dd'));
        setLeaveFormOpen(true);
    };

    const manageLeave = async (leaveId: string, status: 'approved' | 'rejected') => {
        try {
            setUpdatingLeaveId(leaveId);
            await updateLeaveRequestStatus(leaveId, status);
            toast.success(status === 'approved' ? 'Assenza approvata' : 'Richiesta rifiutata');
            await loadData();
        } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Errore nell’aggiornamento della richiesta');
        } finally {
            setUpdatingLeaveId(null);
        }
    };

    return (
        <div>
            <TopBar title="Calendario" />
            <main className="space-y-4 p-3 animate-fade-in sm:p-4">
                <section className="flex flex-col justify-between gap-3 rounded-xl border bg-card p-4 shadow-sm lg:flex-row lg:items-center">
                    <div>
                        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">Agenda condivisa</p>
                        <h1 className="mt-1 text-xl font-semibold tracking-tight">Attività e presenze, nello stesso calendario</h1>
                        <p className="mt-1 text-sm text-muted-foreground">Gli interventi seguono l’orario; le assenze rimangono eventi giornalieri distinti.</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        {canReadAll && (
                            <Select value={operatorId} onValueChange={setOperatorId}>
                                <SelectTrigger className="w-48"><UserRound className="mr-2 h-4 w-4" /><SelectValue placeholder="Tutti gli operatori" /></SelectTrigger>
                                <SelectContent><SelectItem value="all">Tutti gli operatori</SelectItem>{operators.filter(item => item.isActive).map(item => <SelectItem key={item.id} value={item.id}>{item.firstName} {item.lastName}</SelectItem>)}</SelectContent>
                            </Select>
                        )}
                        <Button variant="outline" onClick={() => createLeave()} className="gap-2"><Plane className="h-4 w-4" />Nuova assenza</Button>
                        <Button onClick={() => createOnDay(new Date())} className="gap-2"><Plus className="h-4 w-4" />Nuova attività</Button>
                    </div>
                </section>

                <div className="grid gap-4 xl:grid-cols-[1fr_17rem]">
                    <Card className="overflow-hidden">
                        <CardHeader className="border-b bg-muted/20 p-3">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <div className="flex items-center gap-1">
                                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setMonth(value => subMonths(value, 1))} aria-label="Mese precedente"><ChevronLeft className="h-4 w-4" /></Button>
                                    <h2 className="min-w-40 text-center text-base font-semibold capitalize">{format(month, 'MMMM yyyy', { locale: it })}</h2>
                                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setMonth(value => addMonths(value, 1))} aria-label="Mese successivo"><ChevronRight className="h-4 w-4" /></Button>
                                    <Button variant="outline" size="sm" className="ml-2 h-8 text-xs" onClick={() => setMonth(startOfMonth(new Date()))}>Oggi</Button>
                                </div>
                                <div className="flex flex-wrap gap-3 text-[10px] text-muted-foreground">
                                    {Object.entries(statusStyle).map(([key, value]) => <span key={key} className="flex items-center gap-1"><span className={cn('h-2 w-2 rounded-full', value.dot)} />{value.label}</span>)}
                                    <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-slate-400" />Assenza</span>
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent className="overflow-x-auto p-0">
                            <div className="min-w-[760px]">
                                <div className="grid grid-cols-7 border-b bg-slate-950 text-white">
                                    {['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'].map(day => <div key={day} className="border-r border-white/10 px-2 py-2 text-center text-[10px] font-semibold uppercase tracking-[0.15em] last:border-r-0">{day}</div>)}
                                </div>
                                {loading ? (
                                    <div className="flex min-h-[32rem] items-center justify-center"><Loader2 className="h-7 w-7 animate-spin text-primary" /></div>
                                ) : (
                                    <div className="grid grid-cols-7">
                                        {days.map(day => {
                                            const dayEvents = events.filter(event => event.kind === 'activity'
                                                ? activityOccursOnCalendarDay(event, day)
                                                : day >= event.start && day <= event.end);
                                            const today = isSameDay(day, new Date());
                                            return (
                                                <div key={day.toISOString()} onDoubleClick={() => createOnDay(day)} className={cn('group min-h-32 border-b border-r p-1.5 last:border-r-0', !isSameMonth(day, month) && 'bg-muted/30 text-muted-foreground', isWeekend(day) && 'bg-secondary/20')}>
                                                    <div className="mb-1 flex items-center justify-between">
                                                        <button type="button" onClick={() => createOnDay(day)} className={cn('flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium hover:bg-primary/10', today && 'bg-primary text-primary-foreground hover:bg-primary')}>{format(day, 'd')}</button>
                                                        <Plus className="h-3 w-3 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                                                    </div>
                                                    <div className="space-y-1">
                                                        {dayEvents.slice(0, 4).map(event => event.kind === 'activity' ? (
                                                            <ActivityEventChip key={event.id} event={event} onClick={() => openActivity(event.activityId)} />
                                                        ) : (() => {
                                                            const config = leaveStyle[event.leaveType] || leaveStyle.ferie;
                                                            const Icon = config.icon;
                                                            return <div key={event.id} className={cn('flex items-center gap-1 rounded px-1.5 py-1 text-[10px]', config.className)}><Icon className="h-3 w-3 shrink-0" /><span className="truncate">{event.title}</span></div>;
                                                        })())}
                                                        {dayEvents.length > 4 && <p className="px-1 text-[10px] text-muted-foreground">+{dayEvents.length - 4} altri</p>}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        </CardContent>
                    </Card>

                    <aside className="space-y-3">
                        <Card>
                            <CardHeader className="p-3 pb-2"><CardTitle className="flex items-center gap-2 text-sm"><Clock3 className="h-4 w-4" />Richieste pendenti<Badge variant="outline" className="ml-auto">{pendingLeaves.length}</Badge></CardTitle></CardHeader>
                            <CardContent className="space-y-2 p-3 pt-0">
                                {pendingLeaves.length === 0 ? <p className="py-5 text-center text-xs text-muted-foreground">Nessuna richiesta in attesa</p> : pendingLeaves.slice(0, 6).map(leave => {
                                    const config = leaveStyle[leave.type] || leaveStyle.ferie;
                                    const Icon = config.icon;
                                    const updating = updatingLeaveId === leave.id;
                                    return <div key={leave.id} className="rounded-lg border p-2.5"><div className="flex items-center gap-2"><Avatar className="h-7 w-7"><AvatarFallback className="text-[9px]">{leave.requestorFirstName?.[0]}{leave.requestorLastName?.[0]}</AvatarFallback></Avatar><div className="min-w-0"><p className="truncate text-xs font-medium">{leave.requestorFirstName} {leave.requestorLastName}</p><p className={cn('mt-0.5 flex items-center gap-1 text-[10px]', config.className.split(' ').find(value => value.startsWith('text-')))}><Icon className="h-3 w-3" />{config.label}</p></div></div><p className="mt-2 text-[10px] text-muted-foreground">{format(new Date(`${leave.startDate}T12:00:00`), 'dd MMM', { locale: it })}{leave.endDate !== leave.startDate ? ` – ${format(new Date(`${leave.endDate}T12:00:00`), 'dd MMM', { locale: it })}` : ''}</p>{leave.notes && <p className="mt-1 line-clamp-2 text-[10px] text-muted-foreground">{leave.notes}</p>}{canReadAll && <div className="mt-2 grid grid-cols-2 gap-1"><Button type="button" variant="outline" size="sm" className="h-7 gap-1 px-2 text-[10px] text-destructive hover:text-destructive" disabled={updating} onClick={() => void manageLeave(leave.id, 'rejected')}>{updating ? <Loader2 className="h-3 w-3 animate-spin" /> : <X className="h-3 w-3" />}Rifiuta</Button><Button type="button" size="sm" className="h-7 gap-1 px-2 text-[10px]" disabled={updating} onClick={() => void manageLeave(leave.id, 'approved')}>{updating ? <Loader2 className="h-3 w-3 animate-spin" /> : <Check className="h-3 w-3" />}Approva</Button></div>}</div>;
                                })}
                            </CardContent>
                        </Card>
                        <Card><CardContent className="p-3 text-xs text-muted-foreground"><CalendarDays className="mb-2 h-5 w-5 text-primary" /><p><strong className="text-foreground">Suggerimento:</strong> fai doppio clic su un giorno per pianificare rapidamente un’attività.</p></CardContent></Card>
                    </aside>
                </div>
            </main>

            <ActivityFormDialog open={formOpen} onOpenChange={setFormOpen} activity={editing} initialDate={initialDate} onSaved={loadData} />
            {user && (
                <LeaveRequestDialog
                    open={leaveFormOpen}
                    onOpenChange={setLeaveFormOpen}
                    currentUser={user}
                    operators={operators}
                    canSelectUser={canReadAll}
                    initialDate={leaveInitialDate}
                    onSaved={loadData}
                />
            )}

            <Dialog open={Boolean(selected)} onOpenChange={open => { if (!open) setSelected(null); }}>
                <DialogContent className="sm:max-w-lg">
                    {selected && (
                        <>
                            <DialogHeader>
                                <DialogTitle>{selected.title}</DialogTitle>
                                <DialogDescription>{selected.clientName} · {selected.commessaCode} {selected.commessaName}</DialogDescription>
                            </DialogHeader>
                            <div className="grid gap-3 text-sm sm:grid-cols-2">
                                <div className="rounded-lg border p-3"><p className="text-xs text-muted-foreground">Quando</p><p className="mt-1 font-medium">{formatInTimeZone(selected.startAt, ACTIVITY_TIME_ZONE, 'dd/MM/yyyy HH:mm')}–{formatInTimeZone(selected.endAt, ACTIVITY_TIME_ZONE, 'HH:mm')}</p></div>
                                <div className="rounded-lg border p-3"><p className="text-xs text-muted-foreground">Operatore</p><p className="mt-1 font-medium">{selected.creatorFirstName} {selected.creatorLastName}</p></div>
                                {selected.ticketCode && <div className="rounded-lg border p-3"><p className="text-xs text-muted-foreground">Ticket</p><p className="mt-1 font-medium">{selected.ticketCode} · {selected.ticketTitle}</p></div>}
                                <div className="rounded-lg border p-3"><p className="text-xs text-muted-foreground">Stato</p><p className="mt-1 font-medium">{statusStyle[selected.status].label}</p></div>
                                {selected.travel && <div className="rounded-lg border p-3"><p className="text-xs text-muted-foreground">Trasferta</p><p className="mt-1 font-medium">{String(Math.floor(selected.travelMinutes / 60)).padStart(2, '0')}:{String(selected.travelMinutes % 60).padStart(2, '0')} · {selected.travelKm.toLocaleString('it-IT')} km</p></div>}
                            </div>
                            {selected.description && <div className="rounded-lg bg-muted/40 p-3 text-sm">{selected.description}</div>}
                            <DialogFooter>
                                <Button variant="outline" onClick={() => setSelected(null)}>Chiudi</Button>
                                {selected.creatorId === user?.id && <Button className="gap-2" onClick={() => { setEditing(selected); setInitialDate(undefined); setSelected(null); setFormOpen(true); }}><Pencil className="h-4 w-4" />Modifica attività</Button>}
                            </DialogFooter>
                        </>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
}
