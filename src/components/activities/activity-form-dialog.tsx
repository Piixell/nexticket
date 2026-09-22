'use client';

import { useEffect, useMemo, useState } from 'react';
import { formatInTimeZone } from 'date-fns-tz';
import { Clock3, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

import { ReportRequestDialog } from '@/components/activities/report-request-dialog';
import {
    changeActivityClientSelection,
    changeActivityCommessaSelection,
    deriveActivitySelection,
    formatActivityCommessaLabel,
    formatTravelKmText,
    formatTravelTimeText,
    parseActivityTravelValues,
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
import { EntityAutocomplete } from '@/components/ui/entity-autocomplete';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { SmartDateInput } from '@/components/ui/smart-date-input';
import { SmartQuarterTimeInput } from '@/components/ui/smart-quarter-time-input';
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

type ActivityFormState = Omit<
    ActivityInput,
    'ticketId' | 'contactId' | 'description' | 'travelMinutes' | 'travelKm'
> & {
    ticketId: string | null;
    contactId: string | null;
    description: string;
    clientText: string;
    commessaText: string;
    travelTime: string;
    travelKmText: string;
};

type ActivityFieldValidity = {
    date: boolean;
    startTime: boolean;
    endTime: boolean;
    travelTime: boolean;
};

const validActivityFields = (): ActivityFieldValidity => ({
    date: true,
    startTime: true,
    endTime: true,
    travelTime: true,
});

const emptyForm = (date: string): ActivityFormState => ({
    clientId: '',
    commessaId: '',
    clientText: '',
    commessaText: '',
    ticketId: null,
    contactId: null,
    title: '',
    description: '',
    date,
    startTime: '09:00',
    endTime: '10:00',
    travel: false,
    travelTime: '00:00',
    travelKmText: '0',
    status: 'open',
});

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
    const [form, setForm] = useState<ActivityFormState>(() => emptyForm(initialDate || today));
    const [clients, setClients] = useState<AppClient[]>([]);
    const [commesse, setCommesse] = useState<AppCommessa[]>([]);
    const [tickets, setTickets] = useState<AppTicket[]>([]);
    const [contacts, setContacts] = useState<AppClientContact[]>([]);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [reportActivity, setReportActivity] = useState<AppActivity | null>(null);
    const [reportRecipient, setReportRecipient] = useState<ReportRecipient | null>(null);
    const [reportOpen, setReportOpen] = useState(false);
    const [fieldValidity, setFieldValidity] = useState<ActivityFieldValidity>(validActivityFields);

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
                setFieldValidity(validActivityFields());

                if (activity) {
                    setForm({
                        clientId: activity.clientId || '',
                        commessaId: activity.commessaId || '',
                        clientText: activity.clientName || '',
                        commessaText: activity.commessaCode && activity.commessaName
                            ? formatActivityCommessaLabel({ code: activity.commessaCode, name: activity.commessaName })
                            : '',
                        ticketId: activity.ticketId,
                        contactId: activity.contactId,
                        title: activity.title,
                        description: activity.description || '',
                        date: formatInTimeZone(activity.startAt, ACTIVITY_TIME_ZONE, 'yyyy-MM-dd'),
                        startTime: formatInTimeZone(activity.startAt, ACTIVITY_TIME_ZONE, 'HH:mm'),
                        endTime: formatInTimeZone(activity.endAt, ACTIVITY_TIME_ZONE, 'HH:mm'),
                        travel: activity.travel,
                        travelTime: formatTravelTimeText(activity.travelMinutes),
                        travelKmText: formatTravelKmText(activity.travelKm),
                        status: activity.status,
                    });
                    return;
                }

                const initialTicket = initialTicketId
                    ? ticketRows.find(item => item.id === initialTicketId)
                    : null;
                const commessaId = initialCommessaId || initialTicket?.commessaId || '';
                const initialCommessa = commessaRows.find(item => item.id === commessaId);
                const clientId = initialClientId || initialCommessa?.clientId || initialTicket?.clientId || '';
                const initialClient = clientRows.find(item => item.id === clientId);
                setForm({
                    ...emptyForm(initialDate || today),
                    clientId,
                    commessaId,
                    clientText: initialClient?.name || '',
                    commessaText: initialCommessa ? formatActivityCommessaLabel(initialCommessa) : '',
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
        if (!fieldValidity.date || !fieldValidity.startTime || !fieldValidity.endTime) return null;
        try {
            return buildActivityTiming({
                date: form.date,
                startTime: form.startTime,
                endTime: form.endTime,
            });
        } catch {
            return null;
        }
    }, [fieldValidity.date, fieldValidity.endTime, fieldValidity.startTime, form.date, form.endTime, form.startTime]);
    const durationLabel = timing
        ? timing.durationMinutes >= 60
            ? `${Math.floor(timing.durationMinutes / 60)} h ${timing.durationMinutes % 60} min`
            : `${timing.durationMinutes} min`
        : '—';

    const clientOptions = useMemo(() => clients
        .filter(item => item.isActive)
        .map(item => ({
            id: item.id,
            label: item.name,
            title: item.name,
            searchText: item.name,
        })), [clients]);
    const commessaOptions = useMemo(() => selection.commesse.map(item => {
        const full = commesse.find(row => row.id === item.id);
        return full ? {
            id: full.id,
            label: formatActivityCommessaLabel(full),
            title: full.code,
            description: full.name,
            searchText: `${full.code} ${full.name} ${full.clientName}`,
        } : null;
    }).filter((item): item is NonNullable<typeof item> => item !== null), [commesse, selection.commesse]);

    const save = async () => {
        if (!form.title.trim()) {
            toast.error('Il titolo è obbligatorio');
            return;
        }
        if (!form.clientId) {
            toast.error('Seleziona un cliente valido dall’elenco');
            return;
        }
        if (!form.commessaId) {
            toast.error('Seleziona una commessa valida dall’elenco del cliente');
            return;
        }
        if (!fieldValidity.date || !fieldValidity.startTime || !fieldValidity.endTime || (form.travel && !fieldValidity.travelTime)) {
            toast.error('Correggi i campi data e orario prima di salvare');
            return;
        }
        try {
            const travelValues = parseActivityTravelValues({
                travelTime: form.travelTime,
                travelKm: form.travelKmText,
            });
            const payload: ActivityInput = {
                clientId: form.clientId,
                commessaId: form.commessaId,
                ticketId: form.ticketId,
                contactId: form.contactId,
                title: form.title,
                description: form.description,
                date: form.date,
                startTime: form.startTime,
                endTime: form.endTime,
                travel: form.travel,
                travelMinutes: form.travel ? travelValues.travelMinutes : 0,
                travelKm: form.travel ? travelValues.travelKm : 0,
                status: form.status,
            };
            buildActivityTiming(payload);
            setSaving(true);
            const result = activity
                ? await updateActivity(activity.id, payload)
                : await createActivity(payload);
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
                            <div className="grid min-w-0 gap-1.5">
                                <Label htmlFor="activity-client">Cliente *</Label>
                                <EntityAutocomplete
                                    id="activity-client"
                                    placeholder="Scrivi o seleziona il cliente"
                                    value={{ text: form.clientText, selectedId: form.clientId || null }}
                                    options={clientOptions}
                                    required
                                    invalid={Boolean(form.clientText && !form.clientId)}
                                    onChange={value => {
                                        setForm(previous => changeActivityClientSelection(previous, value));
                                        setFieldValidity(previous => ({ ...previous, travelTime: true }));
                                    }}
                                />
                            </div>
                            <div className="grid min-w-0 gap-1.5">
                                <Label htmlFor="activity-commessa">Commessa *</Label>
                                <EntityAutocomplete
                                    id="activity-commessa"
                                    placeholder="Scrivi o seleziona la commessa"
                                    value={{ text: form.commessaText, selectedId: form.commessaId || null }}
                                    options={commessaOptions}
                                    required
                                    invalid={Boolean(form.commessaText && !form.commessaId)}
                                    onChange={value => {
                                        setForm(previous => changeActivityCommessaSelection(previous, value));
                                        setFieldValidity(previous => ({ ...previous, travelTime: true }));
                                    }}
                                    disabled={!form.clientId}
                                />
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
                            <div className="grid min-w-0 gap-1.5">
                                <Label htmlFor="activity-date">Data attività *</Label>
                                <SmartDateInput
                                    id="activity-date"
                                    className="w-full"
                                    value={form.date}
                                    required
                                    onValueChange={date => setForm(previous => ({ ...previous, date }))}
                                    onValidityChange={date => setFieldValidity(previous => ({ ...previous, date }))}
                                />
                            </div>
                            <div className="grid gap-1.5">
                                <Label>Contatto cliente</Label>
                                <Select
                                    value={form.contactId || '__none__'}
                                    onValueChange={value => setForm(previous => ({ ...previous, contactId: value === '__none__' ? null : value }))}
                                    disabled={!form.clientId}
                                >
                                    <SelectTrigger className="w-full"><SelectValue placeholder="Nessun contatto" /></SelectTrigger>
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
                                <Label htmlFor="activity-start-time">Ora inizio *</Label>
                                <SmartQuarterTimeInput
                                    id="activity-start-time"
                                    value={form.startTime}
                                    required
                                    onValueChange={startTime => setForm(previous => ({ ...previous, startTime }))}
                                    onValidityChange={startTime => setFieldValidity(previous => ({ ...previous, startTime }))}
                                />
                            </div>
                            <div className="grid gap-1.5">
                                <Label htmlFor="activity-end-time">Ora fine *</Label>
                                <SmartQuarterTimeInput
                                    id="activity-end-time"
                                    value={form.endTime}
                                    required
                                    onValueChange={endTime => setForm(previous => ({ ...previous, endTime }))}
                                    onValidityChange={endTime => setFieldValidity(previous => ({ ...previous, endTime }))}
                                />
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
                                        onCheckedChange={checked => {
                                            const travel = checked === true;
                                            setForm(previous => ({
                                                ...previous,
                                                travel,
                                                travelTime: travel ? previous.travelTime : '00:00',
                                                travelKmText: travel ? previous.travelKmText : '0',
                                            }));
                                            if (!travel) {
                                                setFieldValidity(previous => ({ ...previous, travelTime: true }));
                                            }
                                        }}
                                    />
                                    Trasferta
                                    {!selection.travelEnabled && form.commessaId && (
                                        <span className="text-xs text-muted-foreground">non prevista dalla commessa</span>
                                    )}
                                </label>
                                {form.travel && (
                                    <div className="mt-3 grid gap-4 border-t pt-3 sm:grid-cols-2">
                                        <div className="grid gap-1.5">
                                            <Label htmlFor="activity-travel-time">Ore viaggio</Label>
                                            <SmartQuarterTimeInput
                                                id="activity-travel-time"
                                                value={form.travelTime}
                                                onValueChange={travelTime => setForm(previous => ({ ...previous, travelTime }))}
                                                onValidityChange={travelTime => setFieldValidity(previous => ({ ...previous, travelTime }))}
                                            />
                                        </div>
                                        <div className="grid gap-1.5">
                                            <Label htmlFor="activity-travel-km">KM</Label>
                                            <Input
                                                id="activity-travel-km"
                                                type="text"
                                                inputMode="decimal"
                                                placeholder="0"
                                                value={form.travelKmText}
                                                onChange={event => setForm(previous => ({ ...previous, travelKmText: event.target.value }))}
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
