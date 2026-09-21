'use client';

import React, { useState, useEffect, useCallback } from 'react';
import TopBar from '@/components/layout/topbar';
import { useApp } from '@/lib/context';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import {
    Clock,
    Plus,
    Loader2,
    Calendar,
    Briefcase,
    Edit,
    Trash2,
    Search,
} from 'lucide-react';
import {
    getAllTicketTimeEntries,
    getCommesse,
    saveActivity,
    type AppTicketTimeEntry,
    type AppCommessa,
} from '@/lib/api';
import { format, startOfMonth, endOfMonth, parseISO, isWithinInterval } from 'date-fns';
import { it } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { filterActivities, getActivityTotals } from '@/lib/activity-entries';

const ACTIVITY_TYPES = [
    { value: 'development', label: 'Sviluppo' },
    { value: 'design', label: 'Design' },
    { value: 'meeting', label: 'Riunione' },
    { value: 'research', label: 'Ricerca' },
    { value: 'testing', label: 'Testing' },
    { value: 'documentation', label: 'Documentazione' },
    { value: 'support', label: 'Supporto' },
    { value: 'other', label: 'Altro' },
];

export default function AttivitaPage() {
    const { user } = useApp();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [timeEntries, setTimeEntries] = useState<AppTicketTimeEntry[]>([]);
    const [commesse, setCommesse] = useState<AppCommessa[]>([]);
    const [selectedMonth, setSelectedMonth] = useState(new Date());
    const [searchQuery, setSearchQuery] = useState('');
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editEntry, setEditEntry] = useState<AppTicketTimeEntry | null>(null);

    // Form state
    const [formData, setFormData] = useState({
        date: format(new Date(), 'yyyy-MM-dd'),
        startTime: '09:00',
        endTime: '18:00',
        hours: 8,
        description: '',
        activityType: 'development',
        billable: true,
        commessaId: '',
    });

    const monthStart = startOfMonth(selectedMonth);
    const monthEnd = endOfMonth(selectedMonth);

    const loadData = useCallback(async (signal?: AbortSignal) => {
        try {
            setLoading(true);
            const [entriesData, commesseData] = await Promise.all([
                getAllTicketTimeEntries({
                    startDate: format(monthStart, 'yyyy-MM-dd'),
                    endDate: format(monthEnd, 'yyyy-MM-dd'),
                }),
                getCommesse(),
            ]);

            if (signal?.aborted) return;
            setTimeEntries(entriesData);
            setCommesse(commesseData.filter(c => c.status === 'active'));
        } catch (err) {
            console.error('Error loading data:', err);
        } finally {
            setLoading(false);
        }
    }, [selectedMonth]);

    useEffect(() => {
        const controller = new AbortController();
        loadData(controller.signal);
        return () => controller.abort();
    }, [loadData]);

    // Calculate hours from start/end time
    const calculateHours = (start: string, end: string): number => {
        const [startH, startM] = start.split(':').map(Number);
        const [endH, endM] = end.split(':').map(Number);
        const startMinutes = startH * 60 + startM;
        const endMinutes = endH * 60 + endM;
        return Math.max(0, (endMinutes - startMinutes) / 60);
    };

    const handleStartTimeChange = (value: string) => {
        const hours = calculateHours(value, formData.endTime);
        setFormData(prev => ({ ...prev, startTime: value, hours: Math.round(hours * 10) / 10 }));
    };

    const handleEndTimeChange = (value: string) => {
        const hours = calculateHours(formData.startTime, value);
        setFormData(prev => ({ ...prev, endTime: value, hours: Math.round(hours * 10) / 10 }));
    };

    const resetForm = () => {
        setFormData({
            date: format(new Date(), 'yyyy-MM-dd'),
            startTime: '09:00',
            endTime: '18:00',
            hours: 8,
            description: '',
            activityType: 'development',
            billable: true,
            commessaId: '',
        });
        setEditEntry(null);
    };

    const handleOpenDialog = (entry?: AppTicketTimeEntry) => {
        if (entry) {
            const entryDate = parseISO(entry.startTime);
            setFormData({
                date: format(entryDate, 'yyyy-MM-dd'),
                startTime: format(entryDate, 'HH:mm'),
                endTime: entry.endTime ? format(parseISO(entry.endTime), 'HH:mm') : '18:00',
                hours: entry.hours,
                description: entry.description || '',
                activityType: entry.activityType,
                billable: entry.billable,
                commessaId: entry.commessaId || '',
            });
            setEditEntry(entry);
        } else {
            resetForm();
        }
        setDialogOpen(true);
    };

    const handleSave = async () => {
        if (!user) return;

        try {
            setSaving(true);
            const startDateTime = new Date(`${formData.date}T${formData.startTime}`);
            const endDateTime = new Date(`${formData.date}T${formData.endTime}`);

            const payload = {
                userId: user.id,
                startTime: startDateTime.toISOString(),
                endTime: endDateTime.toISOString(),
                hours: formData.hours,
                description: formData.description || null,
                activityType: formData.activityType,
                billable: formData.billable,
                commessaId: formData.commessaId || null,
            };

            await saveActivity(editEntry, payload);

            setDialogOpen(false);
            resetForm();
            loadData();
        } catch (err) {
            console.error('Error saving activity:', err);
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (entryId: string) => {
        if (!confirm('Sei sicuro di voler eliminare questa attività?')) return;

        try {
            const response = await fetch(`/api/activities/${entryId}`, {
                method: 'DELETE',
            });

            if (!response.ok) throw new Error('Failed to delete');
            loadData();
        } catch (err) {
            console.error('Error deleting activity:', err);
        }
    };

    const activities = filterActivities(timeEntries, searchQuery);
    const { totalHours, billableHours } = getActivityTotals(activities);

    if (loading) {
        return (
            <div>
                <TopBar title="Attività" />
                <div className="flex items-center justify-center h-[60vh]">
                    <div className="flex flex-col items-center gap-3">
                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                        <p className="text-sm text-muted-foreground">Caricamento attività...</p>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div>
            <TopBar title="Attività" />

            <div className="p-6 space-y-6 animate-fade-in">
                {/* Header */}
                <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
                    <div className="flex gap-4 items-center">
                        <div className="flex items-center gap-2">
                            <Label className="text-xs">Mese</Label>
                            <Input
                                type="month"
                                value={format(selectedMonth, 'yyyy-MM')}
                                onChange={e => setSelectedMonth(new Date(e.target.value + '-01'))}
                                className="h-9 w-40"
                            />
                        </div>
                        <div className="relative">
                            <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                placeholder="Cerca attività..."
                                value={searchQuery}
                                onChange={e => setSearchQuery(e.target.value)}
                                className="h-9 w-64 pl-9"
                            />
                        </div>
                    </div>
                    <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                        <DialogTrigger asChild>
                            <Button onClick={() => handleOpenDialog()}>
                                <Plus className="h-4 w-4 mr-2" />
                                Nuova Attività
                            </Button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-[500px]">
                            <DialogHeader>
                                <DialogTitle>{editEntry ? 'Modifica Attività' : 'Nuova Attività'}</DialogTitle>
                                <DialogDescription>
                                    {editEntry?.ticketId
                                        ? `Modifica la sessione collegata a ${editEntry.ticketCode ?? 'questo ticket'}.`
                                        : editEntry
                                            ? 'Modifica i dati dell’attività lavorativa.'
                                            : 'Registra un’attività lavorativa non legata a un ticket specifico.'}
                                </DialogDescription>
                            </DialogHeader>
                            <div className="grid gap-4 py-4">
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <Label>Data</Label>
                                        <Input
                                            type="date"
                                            value={formData.date}
                                            onChange={e => setFormData(prev => ({ ...prev, date: e.target.value }))}
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Commessa (opzionale)</Label>
                                        <Select
                                            value={formData.commessaId || 'none'}
                                            onValueChange={v => setFormData(prev => ({ ...prev, commessaId: v === 'none' ? '' : v }))}
                                            disabled={Boolean(editEntry?.ticketId)}
                                        >
                                            <SelectTrigger>
                                                <SelectValue placeholder="Seleziona commessa" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="none">Nessuna commessa</SelectItem>
                                                {commesse.map(c => (
                                                    <SelectItem key={c.id} value={c.id}>
                                                        {c.code} — {c.name}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>
                                <div className="grid grid-cols-3 gap-4">
                                    <div className="space-y-2">
                                        <Label>Inizio</Label>
                                        <Input
                                            type="time"
                                            value={formData.startTime}
                                            onChange={e => handleStartTimeChange(e.target.value)}
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Fine</Label>
                                        <Input
                                            type="time"
                                            value={formData.endTime}
                                            onChange={e => handleEndTimeChange(e.target.value)}
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Ore</Label>
                                        <Input
                                            type="number"
                                            step="0.5"
                                            min="0"
                                            value={formData.hours}
                                            onChange={e => setFormData(prev => ({ ...prev, hours: parseFloat(e.target.value) || 0 }))}
                                        />
                                    </div>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <Label>Tipo Attività</Label>
                                        <Select
                                            value={formData.activityType}
                                            onValueChange={v => setFormData(prev => ({ ...prev, activityType: v }))}
                                        >
                                            <SelectTrigger>
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {ACTIVITY_TYPES.map(t => (
                                                    <SelectItem key={t.value} value={t.value}>
                                                        {t.label}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Fatturabile</Label>
                                        <Select
                                            value={formData.billable ? 'true' : 'false'}
                                            onValueChange={v => setFormData(prev => ({ ...prev, billable: v === 'true' }))}
                                        >
                                            <SelectTrigger>
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="true">Sì</SelectItem>
                                                <SelectItem value="false">No</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <Label>Descrizione</Label>
                                    <Textarea
                                        placeholder="Descrivi l'attività svolta..."
                                        value={formData.description}
                                        onChange={e => setFormData(prev => ({ ...prev, description: e.target.value }))}
                                        rows={3}
                                    />
                                </div>
                            </div>
                            <DialogFooter>
                                <Button variant="outline" onClick={() => setDialogOpen(false)}>
                                    Annulla
                                </Button>
                                <Button onClick={handleSave} disabled={saving}>
                                    {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                                    {editEntry ? 'Salva Modifiche' : 'Crea Attività'}
                                </Button>
                            </DialogFooter>
                        </DialogContent>
                    </Dialog>
                </div>

                {/* Summary Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Card>
                        <CardContent className="p-4">
                            <div className="flex items-center gap-3">
                                <div className="p-2.5 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600">
                                    <Clock className="h-5 w-5 text-white" />
                                </div>
                                <div>
                                    <p className="text-xs text-muted-foreground">Ore Totali</p>
                                    <p className="text-2xl font-bold">{totalHours}h</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardContent className="p-4">
                            <div className="flex items-center gap-3">
                                <div className="p-2.5 rounded-xl bg-gradient-to-br from-emerald-500 to-green-600">
                                    <Briefcase className="h-5 w-5 text-white" />
                                </div>
                                <div>
                                    <p className="text-xs text-muted-foreground">Ore Fatturabili</p>
                                    <p className="text-2xl font-bold">{billableHours}h</p>
                                    <p className="text-[10px] text-muted-foreground">
                                        {totalHours > 0 ? Math.round((billableHours / totalHours) * 100) : 0}%
                                    </p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardContent className="p-4">
                            <div className="flex items-center gap-3">
                                <div className="p-2.5 rounded-xl bg-gradient-to-br from-purple-500 to-purple-600">
                                    <Calendar className="h-5 w-5 text-white" />
                                </div>
                                <div>
                                    <p className="text-xs text-muted-foreground">Attività Registrate</p>
                                    <p className="text-2xl font-bold">{activities.length}</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Activity List */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Attività Registrate</CardTitle>
                        <CardDescription>
                            Elenco delle attività autonome e delle sessioni collegate ai ticket
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        {activities.length === 0 ? (
                            <div className="text-center py-8">
                                <Clock className="h-12 w-12 mx-auto text-muted-foreground/30 mb-3" />
                                <p className="text-sm text-muted-foreground">
                                    Nessuna attività registrata per il periodo selezionato
                                </p>
                                <p className="text-xs text-muted-foreground mt-1">
                                    Clicca su "Nuova Attività" per iniziare
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {activities.map((entry) => (
                                    <div
                                        key={entry.id}
                                        className="flex items-center justify-between p-4 rounded-lg bg-secondary/30 hover:bg-secondary/50 transition-colors"
                                    >
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2 mb-1">
                                                <Badge variant="outline" className="text-[10px]">
                                                    {ACTIVITY_TYPES.find(t => t.value === entry.activityType)?.label || entry.activityType}
                                                </Badge>
                                                {entry.billable && (
                                                    <Badge variant="secondary" className="text-[10px] bg-emerald-100 text-emerald-700">
                                                        Fatturabile
                                                    </Badge>
                                                )}
                                                {entry.ticketId ? (
                                                    <Badge variant="secondary" className="text-[10px]">
                                                        {entry.ticketCode ?? 'Ticket'}{entry.ticketTitle ? ` · ${entry.ticketTitle}` : ''}
                                                    </Badge>
                                                ) : (
                                                    <Badge variant="secondary" className="text-[10px]">Autonoma</Badge>
                                                )}
                                                <span className="text-[10px] text-muted-foreground">
                                                    {format(parseISO(entry.startTime), 'dd MMM yyyy', { locale: it })}
                                                </span>
                                            </div>
                                            <p className="text-sm font-medium truncate">
                                                {entry.description || 'Nessuna descrizione'}
                                            </p>
                                            <p className="text-xs text-muted-foreground">
                                                {entry.userFirstName} {entry.userLastName}
                                                {entry.commessaName && ` · ${entry.commessaName}`}
                                            </p>
                                        </div>
                                        <div className="flex items-center gap-4">
                                            <div className="text-right">
                                                <p className="text-lg font-bold">{entry.hours}h</p>
                                                <p className="text-[10px] text-muted-foreground">
                                                    {format(parseISO(entry.startTime), 'HH:mm')} - {entry.endTime ? format(parseISO(entry.endTime), 'HH:mm') : '—'}
                                                </p>
                                            </div>
                                            <div className="flex gap-1">
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="h-8 w-8"
                                                    onClick={() => handleOpenDialog(entry)}
                                                >
                                                    <Edit className="h-4 w-4" />
                                                </Button>
                                                {!entry.ticketId && (
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-8 w-8 text-destructive hover:text-destructive"
                                                        onClick={() => handleDelete(entry.id)}
                                                    >
                                                        <Trash2 className="h-4 w-4" />
                                                    </Button>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
