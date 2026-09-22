'use client';

import { useEffect, useMemo, useState } from 'react';
import { formatInTimeZone } from 'date-fns-tz';
import { Clock3, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

import { ReportRequestDialog } from '@/components/activities/report-request-dialog';
import {
    deriveActivitySelection,
    quarterHourOptions,
    travelDurationOptions,
} from '@/components/activities/activity-form-model';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import {
    createActivity,
    getClientContacts,
    getClients,
    getCommesse,
    getTickets,
    updateActivity,
    type ActivityInput,
    type AppActivity,
    type AppClient,
    type AppClientContact,
    type AppCommessa,
    type AppTicket,
} from '@/lib/api';
import {
    ACTIVITY_TIME_ZONE,
    buildActivityTiming,
    type ReportRecipient,
} from '@/lib/activities/domain';

type ActivityFormDialogProps = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    activity?: AppActivity | null;
    initialDate?: string;
    initialTicketId?: string | null;
    initialClientId?: string | null;
    initialCommessaId?: string | null;
    onSaved?: (activity: AppActivity) => void | Promise<void>;
};

const emptyForm = (date: string): ActivityInput => ({
    clientId: '',
    commessaId: '',
    ticketId: null,
    contactId: null,
    title: '',
    description: '',
    date,
    startTime: '09:00',
    endTime: '10:00',
    travel: false,
    travelMinutes: 0,
    travelKm: 0,
    status: 'open',
});

const timeOptions = quarterHourOptions();
const travelOptions = travelDurationOptions();

export function ActivityFormDialog({
    open,
    onOpenChange,
    activity = null,
    initialDate,
    initialTicketId,
    initialClientId,
    initialCommessaId,
    onSaved,
}: ActivityFormDialogProps) {
    const today = formatInTimeZone(new Date(), ACTIVITY_TIME_ZONE, 'yyyy-MM-dd');
    const [form, setForm] = useState<ActivityInput>(() => emptyForm(initialDate || today));
    const [clients, setClients] = useState<AppClient[]>([]);
    const [commesse, setCommesse] = useState<AppCommessa[]>([]);
    const [tickets, setTickets] = useState<AppTicket[]>([]);
    const [contacts, setContacts] = useState<AppClientContact[]>([]);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [reportActivity, setReportActivity] = useState<AppActivity | null>(null);
    const [reportRecipient, setReportRecipient] = useState<ReportRecipient | null>(null);
    const [reportOpen, setReportOpen] = useState(false);

    useEffect(() => {
        if (!open) return;
        let cancelled = false;

        const load = async () => {
            setLoading(true);
            try {
                const [clientRows, commessaRows, ticketRows] = await Promise.all([
                    getClients(),
                    getCommesse(),
                    getTickets(),
                ]);
                if (cancelled) return;
                setClients(clientRows);
                setCommesse(commessaRows);
                setTickets(ticketRows);

                if (activity) {
                    setForm({
                        clientId: activity.clientId || '',
                        commessaId: activity.commessaId || '',
                        ticketId: activity.ticketId,
                        contactId: activity.contactId,
                        title: activity.title,
                        description: activity.description || '',
                        date: formatInTimeZone(activity.startAt, ACTIVITY_TIME_ZONE, 'yyyy-MM-dd'),
                        startTime: formatInTimeZone(activity.startAt, ACTIVITY_TIME_ZONE, 'HH:mm'),
                        endTime: formatInTimeZone(activity.endAt, ACTIVITY_TIME_ZONE, 'HH:mm'),
                        travel: activity.travel,
                        travelMinutes: activity.travelMinutes,
                        travelKm: activity.travelKm,
                        status: activity.status,
                    });
                    return;
                }

                const initialTicket = initialTicketId
                    ? ticketRows.find(item => item.id === initialTicketId)
                    : null;
                const commessaId = initialCommessaId || initialTicket?.commessaId || '';
                const initialCommessa = commessaRows.find(item => item.id === commessaId);
                setForm({
                    ...emptyForm(initialDate || today),
                    clientId: initialClientId || initialCommessa?.clientId || initialTicket?.clientId || '',
                    commessaId,
                    ticketId: initialTicket?.id || null,
                });
            } catch (error) {
                toast.error(error instanceof Error ? error.message : 'Errore nel caricamento del form attività');
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        void load();
        return () => { cancelled = true; };
    }, [activity, initialClientId, initialCommessaId, initialDate, initialTicketId, open, today]);

    useEffect(() => {
        if (!open || !form.clientId) {
            setContacts([]);
            return;
        }
        let cancelled = false;
        void getClientContacts(form.clientId)
            .then(rows => { if (!cancelled) setContacts(rows); })
            .catch(error => {
                if (!cancelled) toast.error(error instanceof Error ? error.message : 'Errore nel caricamento contatti');
            });
        return () => { cancelled = true; };
    }, [form.clientId, open]);

    const selection = useMemo(() => deriveActivitySelection({
        clientId: form.clientId,
        commessaId: form.commessaId,
        commesse,
        tickets,
        contacts,
    }), [commesse, contacts, form.clientId, form.commessaId, tickets]);

    const timing = useMemo(() => {
        try {
            return buildActivityTiming(form);
        } catch {
            return null;
        }
    }, [form]);
    const durationLabel = timing
        ? timing.durationMinutes >= 60
            ? `${Math.floor(timing.durationMinutes / 60)} h ${timing.durationMinutes % 60} min`
            : `${timing.durationMinutes} min`
        : '—';

    const changeClient = (clientId: string) => {
        setForm(previous => ({
            ...previous,
            clientId,
            commessaId: '',
            ticketId: null,
            contactId: null,
            travel: false,
            travelMinutes: 0,
            travelKm: 0,
        }));
    };

    const changeCommessa = (commessaId: string) => {
        setForm(previous => ({
            ...previous,
            commessaId,
            ticketId: null,
            travel: false,
            travelMinutes: 0,
            travelKm: 0,
        }));
    };

    const save = async () => {
        if (!form.clientId || !form.commessaId || !form.title.trim()) {
            toast.error('Cliente, commessa e titolo sono obbligatori');
            return;
        }
        if (!timing) {
            toast.error('Controlla data e orari dell’attività');
            return;
        }
        try {
            setSaving(true);
            const result = activity
                ? await updateActivity(activity.id, form)
                : await createActivity(form);
            toast.success(activity ? 'Attività aggiornata' : 'Attività creata');
            await onSaved?.(result.activity);
            onOpenChange(false);
            if (result.reportOffer) {
                setReportActivity(result.activity);
                setReportRecipient(result.reportOffer);
                setReportOpen(true);
            }
        } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Errore nel salvataggio dell’attività');
        } finally {
            setSaving(false);
        }
    };

    return (
        <>
            <Dialog open={open} onOpenChange={onOpenChange}>
                <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-4xl">
                    <DialogHeader>
                        <DialogTitle>{activity ? 'Modifica attività' : 'Nuova attività'}</DialogTitle>
                        <DialogDescription>
                            L’attività alimenta automaticamente calendario, ticket e report.
                        </DialogDescription>
                    </DialogHeader>

                    {loading ? (
                        <div className="flex items-center justify-center py-14">
                            <Loader2 className="h-7 w-7 animate-spin text-primary" />
                        </div>
                    ) : (
                        <div className="grid gap-4 py-2 md:grid-cols-2 lg:grid-cols-3">
                            <div className="grid gap-1.5">
                                <Label>Cliente *</Label>
                                <Select value={form.clientId} onValueChange={changeClient}>
                                    <SelectTrigger><SelectValue placeholder="Seleziona cliente" /></SelectTrigger>
                                    <SelectContent>
                                        {clients.filter(item => item.isActive).map(item => (
                                            <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="grid gap-1.5">
                                <Label>Commessa *</Label>
                                <Select value={form.commessaId} onValueChange={changeCommessa} disabled={!form.clientId}>
                                    <SelectTrigger><SelectValue placeholder="Seleziona commessa" /></SelectTrigger>
                                    <SelectContent>
                                        {selection.commesse.map(item => {
                                            const full = commesse.find(row => row.id === item.id);
                                            return <SelectItem key={item.id} value={item.id}>{full?.code} · {full?.name}</SelectItem>;
                                        })}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="grid gap-1.5">
                                <Label>Ticket</Label>
                                <Select
                                    value={form.ticketId || '__none__'}
                                    onValueChange={value => setForm(previous => ({ ...previous, ticketId: value === '__none__' ? null : value }))}
                                    disabled={!form.commessaId}
                                >
                                    <SelectTrigger><SelectValue placeholder="Nessun ticket" /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="__none__">Nessun ticket</SelectItem>
                                        {selection.tickets.map(item => {
                                            const full = tickets.find(row => row.id === item.id);
                                            return <SelectItem key={item.id} value={item.id}>{full?.code} · {full?.title}</SelectItem>;
                                        })}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="grid gap-1.5">
                                <Label>Contatto cliente</Label>
                                <Select
                                    value={form.contactId || '__none__'}
                                    onValueChange={value => setForm(previous => ({ ...previous, contactId: value === '__none__' ? null : value }))}
                                    disabled={!form.clientId}
                                >
                                    <SelectTrigger><SelectValue placeholder="Nessun contatto" /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="__none__">Nessun contatto</SelectItem>
                                        {selection.contacts.map(item => {
                                            const full = contacts.find(row => row.id === item.id);
                                            return (
                                                <SelectItem key={item.id} value={item.id}>
                                                    {full?.name}{full?.email ? ` · ${full.email}` : ''}
                                                </SelectItem>
                                            );
                                        })}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="grid gap-1.5">
                                <Label htmlFor="activity-date">Data attività *</Label>
                                <Input id="activity-date" type="date" value={form.date} onChange={event => setForm(previous => ({ ...previous, date: event.target.value }))} />
                            </div>
                            <div className="grid gap-1.5">
                                <Label>Stato *</Label>
                                <Select value={form.status} onValueChange={value => setForm(previous => ({ ...previous, status: value as ActivityInput['status'] }))}>
                                    <SelectTrigger><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="open">Aperto</SelectItem>
                                        <SelectItem value="planned">Pianificato</SelectItem>
                                        <SelectItem value="in_progress">In corso</SelectItem>
                                        <SelectItem value="closed">Chiuso</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="grid gap-1.5">
                                <Label>Ora inizio *</Label>
                                <Select value={form.startTime} onValueChange={value => setForm(previous => ({ ...previous, startTime: value }))}>
                                    <SelectTrigger><SelectValue /></SelectTrigger>
                                    <SelectContent>{timeOptions.map(value => <SelectItem key={value} value={value}>{value}</SelectItem>)}</SelectContent>
                                </Select>
                            </div>
                            <div className="grid gap-1.5">
                                <Label>Ora fine *</Label>
                                <Select value={form.endTime} onValueChange={value => setForm(previous => ({ ...previous, endTime: value }))}>
                                    <SelectTrigger><SelectValue /></SelectTrigger>
                                    <SelectContent>{timeOptions.map(value => <SelectItem key={value} value={value}>{value}</SelectItem>)}</SelectContent>
                                </Select>
                            </div>
                            <div className="grid gap-1.5">
                                <Label>Durata intervento</Label>
                                <div className="flex h-9 items-center gap-2 rounded-md border bg-muted/40 px-3 text-sm">
                                    <Clock3 className="h-4 w-4 text-muted-foreground" />
                                    {durationLabel}
                                </div>
                            </div>
                            <div className="rounded-lg border bg-muted/20 p-3 md:col-span-2 lg:col-span-3">
                                <label className="flex items-center gap-2 text-sm font-medium">
                                    <Checkbox
                                        checked={form.travel}
                                        disabled={!selection.travelEnabled}
                                        onCheckedChange={checked => setForm(previous => ({
                                            ...previous,
                                            travel: checked === true,
                                            travelMinutes: checked === true ? previous.travelMinutes : 0,
                                            travelKm: checked === true ? previous.travelKm : 0,
                                        }))}
                                    />
                                    Trasferta
                                    {!selection.travelEnabled && form.commessaId && (
                                        <span className="text-xs text-muted-foreground">non prevista dalla commessa</span>
                                    )}
                                </label>
                                {form.travel && (
                                    <div className="mt-3 grid gap-4 border-t pt-3 sm:grid-cols-2">
                                        <div className="grid gap-1.5">
                                            <Label>Ore viaggio</Label>
                                            <Select
                                                value={String(form.travelMinutes ?? 0)}
                                                onValueChange={value => setForm(previous => ({ ...previous, travelMinutes: Number(value) }))}
                                            >
                                                <SelectTrigger><SelectValue /></SelectTrigger>
                                                <SelectContent>
                                                    {travelOptions.map(option => (
                                                        <SelectItem key={option.minutes} value={String(option.minutes)}>{option.label}</SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <div className="grid gap-1.5">
                                            <Label htmlFor="activity-travel-km">KM</Label>
                                            <Input
                                                id="activity-travel-km"
                                                type="number"
                                                min="0"
                                                step="0.1"
                                                inputMode="decimal"
                                                value={form.travelKm ?? 0}
                                                onChange={event => setForm(previous => ({ ...previous, travelKm: Number(event.target.value) }))}
                                            />
                                        </div>
                                    </div>
                                )}
                            </div>
                            <div className="grid gap-1.5 md:col-span-2 lg:col-span-3">
                                <Label htmlFor="activity-title">Titolo *</Label>
                                <Input id="activity-title" value={form.title} onChange={event => setForm(previous => ({ ...previous, title: event.target.value }))} />
                            </div>
                            <div className="grid gap-1.5 md:col-span-2 lg:col-span-3">
                                <Label htmlFor="activity-description">Descrizione</Label>
                                <Textarea id="activity-description" rows={4} value={form.description || ''} onChange={event => setForm(previous => ({ ...previous, description: event.target.value }))} />
                            </div>
                        </div>
                    )}

                    <DialogFooter>
                        <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>Annulla</Button>
                        <Button onClick={save} disabled={loading || saving}>
                            {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Salva attività
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <ReportRequestDialog
                activity={reportActivity}
                recipient={reportRecipient}
                open={reportOpen}
                onOpenChange={setReportOpen}
            />
        </>
    );
}
