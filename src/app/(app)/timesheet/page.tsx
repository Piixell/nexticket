'use client';

import React, { useState, useMemo, useEffect, useCallback } from 'react';
import TopBar from '@/components/layout/topbar';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { EntityAutocomplete } from '@/components/ui/entity-autocomplete';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { SmartDateInput } from '@/components/ui/smart-date-input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from '@/components/ui/dialog';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    Plus,
    Clock,
    ChevronLeft,
    ChevronRight,
    Download,
    CheckCircle2,
    XCircle,
    FileSpreadsheet,
    Loader2,
    Edit3,
    Trash2,
    CheckSquare,
    AlertCircle,
} from 'lucide-react';
import {
    getTimesheetEntries,
    createTimesheetEntry,
    updateTimesheetEntry,
    deleteTimesheetEntry,
    approveTimesheetEntry,
    getCommesse,
    getTickets,
    getAppSettings,
    type AppTimesheetEntry,
    type AppCommessa,
    type AppTicket,
    type AppSettingsData,
} from '@/lib/api';
import { useApp } from '@/lib/context';
import { format, startOfWeek, endOfWeek, addWeeks, subWeeks, eachDayOfInterval, isSameDay } from 'date-fns';
import { it } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { assertSmartFieldsValid } from '@/lib/forms/smart-date-time';

export default function TimesheetPage() {
    const { user } = useApp();
    const [currentWeek, setCurrentWeek] = useState(new Date());
    const [loading, setLoading] = useState(true);
    const [entries, setEntries] = useState<AppTimesheetEntry[]>([]);
    const [commesse, setCommesse] = useState<AppCommessa[]>([]);
    const [tickets, setTickets] = useState<AppTicket[]>([]);
    const [settings, setSettings] = useState<AppSettingsData | null>(null);

    // Dialog state
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editingEntry, setEditingEntry] = useState<AppTimesheetEntry | null>(null);
    const [selectedDate, setSelectedDate] = useState<string>('');
    const [dateValid, setDateValid] = useState(true);
    const [selectedCommessaId, setSelectedCommessaId] = useState('');
    const [commessaSelection, setCommessaSelection] = useState({ text: '', selectedId: null as string | null });
    const [selectedTicketId, setSelectedTicketId] = useState<string>('none');
    const [hours, setHours] = useState('');
    const [description, setDescription] = useState('');
    const [billable, setBillable] = useState(true);
    const [saving, setSaving] = useState(false);

    // Delete confirmation
    const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
    const [entryToDelete, setEntryToDelete] = useState<AppTimesheetEntry | null>(null);

    const weekStart = startOfWeek(currentWeek, { weekStartsOn: 1 });
    const weekEnd = endOfWeek(currentWeek, { weekStartsOn: 1 });
    const weekDays = eachDayOfInterval({ start: weekStart, end: weekEnd }).filter(d => d.getDay() !== 0 && d.getDay() !== 6);

    const canApprove = user?.role === 'admin' || user?.role === 'manager';

    const loadData = useCallback(async (signal?: AbortSignal) => {
        try {
            setLoading(true);
            const ws = startOfWeek(currentWeek, { weekStartsOn: 1 });
            const we = endOfWeek(currentWeek, { weekStartsOn: 1 });
            const startDate = format(ws, 'yyyy-MM-dd');
            const endDate = format(we, 'yyyy-MM-dd');

            const [tsData, commData, tickData, settData] = await Promise.all([
                getTimesheetEntries({ startDate, endDate, userId: user?.role === 'employee' ? user.id : undefined }),
                getCommesse('active'),
                getTickets(),
                getAppSettings(),
            ]);

            if (signal?.aborted) return;
            setEntries(tsData);
            setCommesse(commData);
            setTickets(tickData);
            setSettings(settData);
        } catch (err) {
            console.error('Error loading timesheet:', err);
        } finally {
            setLoading(false);
        }
    }, [currentWeek, user?.id, user?.role]);

    useEffect(() => {
        if (!user) return;
        const controller = new AbortController();
        loadData(controller.signal);
        return () => controller.abort();
    }, [user, loadData]);

    const weekEntries = useMemo(() => {
        return entries.filter(e => {
            const d = new Date(e.date);
            return d >= weekStart && d <= weekEnd;
        });
    }, [entries, weekStart, weekEnd]);

    const commessaGroups = useMemo(() => {
        const groups: Record<string, { commessaId: string; name: string; days: Record<string, AppTimesheetEntry[]>; total: number; approvedTotal: number }> = {};

        weekEntries.forEach(entry => {
            if (!groups[entry.commessaId]) {
                const c = commesse.find(c => c.id === entry.commessaId);
                groups[entry.commessaId] = {
                    commessaId: entry.commessaId,
                    name: entry.commessaName || c?.name || 'Sconosciuta',
                    days: {},
                    total: 0,
                    approvedTotal: 0,
                };
            }
            const dayKey = entry.date;
            if (!groups[entry.commessaId].days[dayKey]) {
                groups[entry.commessaId].days[dayKey] = [];
            }
            groups[entry.commessaId].days[dayKey].push(entry);
            groups[entry.commessaId].total += entry.hours;
            if (entry.approved) {
                groups[entry.commessaId].approvedTotal += entry.hours;
            }
        });

        return Object.values(groups);
    }, [weekEntries, commesse]);

    const dailyTotals: Record<string, number> = {};
    const dailyApprovedTotals: Record<string, number> = {};
    weekDays.forEach(day => {
        const dayStr = format(day, 'yyyy-MM-dd');
        dailyTotals[dayStr] = weekEntries
            .filter(e => e.date === dayStr)
            .reduce((sum, e) => sum + e.hours, 0);
        dailyApprovedTotals[dayStr] = weekEntries
            .filter(e => e.date === dayStr && e.approved)
            .reduce((sum, e) => sum + e.hours, 0);
    });

    const weekTotal = weekEntries.reduce((sum, e) => sum + e.hours, 0);
    const weekApprovedTotal = weekEntries.filter(e => e.approved).reduce((sum, e) => sum + e.hours, 0);
    const targetHours = settings ? Number(settings.weeklyHoursTarget) : 40;
    const weekProgress = Math.round((weekTotal / targetHours) * 100);

    // Filter tickets for selected commessa
    const filteredTickets = useMemo(() => {
        if (!selectedCommessaId) return [];
        return tickets.filter(t => t.commessaId === selectedCommessaId);
    }, [tickets, selectedCommessaId]);

    // Open dialog for adding new entry
    const openAddDialog = (date: string, commessaId?: string) => {
        setEditingEntry(null);
        setSelectedDate(date);
        setDateValid(true);
        // Find Presenza commessa and set as default
        const presenzaCommessa = commesse.find(c => c.name.toLowerCase().includes('presenza'));
        const selectedCommessa = commesse.find(item => item.id === (commessaId || presenzaCommessa?.id));
        setSelectedCommessaId(selectedCommessa?.id || '');
        setCommessaSelection({
            text: selectedCommessa ? `${selectedCommessa.code} · ${selectedCommessa.name}` : '',
            selectedId: selectedCommessa?.id || null,
        });
        setSelectedTicketId('none');
        setHours('');
        setDescription('');
        setBillable(false);
        setDialogOpen(true);
    };

    // Open dialog for editing existing entry
    const openEditDialog = (entry: AppTimesheetEntry) => {
        setEditingEntry(entry);
        setSelectedDate(entry.date);
        setDateValid(true);
        setSelectedCommessaId(entry.commessaId);
        const selectedCommessa = commesse.find(item => item.id === entry.commessaId);
        setCommessaSelection({
            text: selectedCommessa ? `${selectedCommessa.code} · ${selectedCommessa.name}` : '',
            selectedId: selectedCommessa?.id || null,
        });
        setSelectedTicketId(entry.ticketId || 'none');
        setHours(String(entry.hours));
        setDescription(entry.description || '');
        setBillable(entry.billable);
        setDialogOpen(true);
    };

    // Save entry (create or update)
    const handleSave = async () => {
        if (!selectedDate || !selectedCommessaId || !hours || Number(hours) <= 0 || !user) return;

        try {
            assertSmartFieldsValid({ Data: dateValid });
            setSaving(true);
            const entryData = {
                userId: user.id,
                commessaId: selectedCommessaId,
                ticketId: selectedTicketId === 'none' ? undefined : selectedTicketId,
                date: selectedDate,
                hours: Number(hours),
                description: description || undefined,
                billable: editingEntry ? billable : false, // Always false for new entries
            };

            if (editingEntry) {
                await updateTimesheetEntry(editingEntry.id, {
                    commessaId: entryData.commessaId,
                    ticketId: entryData.ticketId || null,
                    date: entryData.date,
                    hours: entryData.hours,
                    description: entryData.description || null,
                    billable: entryData.billable,
                });
            } else {
                await createTimesheetEntry(entryData);
            }

            setDialogOpen(false);
            await loadData();
        } catch (err) {
            console.error('Error saving entry:', err);
        } finally {
            setSaving(false);
        }
    };

    // Delete entry
    const handleDelete = async () => {
        if (!entryToDelete) return;
        try {
            await deleteTimesheetEntry(entryToDelete.id);
            setDeleteConfirmOpen(false);
            setEntryToDelete(null);
            await loadData();
        } catch (err) {
            console.error('Error deleting entry:', err);
        }
    };

    // Approve entry
    const handleApprove = async (entry: AppTimesheetEntry) => {
        try {
            await approveTimesheetEntry(entry.id);
            await loadData();
        } catch (err) {
            console.error('Error approving entry:', err);
        }
    };

    // Export CSV
    const exportCSV = () => {
        const header = 'Data,Commessa,Ticket,Ore,Descrizione,Fatturabile,Approvato\n';
        const rows = weekEntries.map(e => {
            return [
                e.date,
                `"${e.commessaName || ''}"`,
                e.ticketCode ? `"${e.ticketCode}"` : '',
                e.hours,
                `"${(e.description || '').replace(/"/g, '""')}"`,
                e.billable ? 'Si' : 'No',
                e.approved ? 'Si' : 'No',
            ].join(',');
        }).join('\n');

        const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `timesheet_${format(weekStart, 'yyyy-MM-dd')}_${format(weekEnd, 'yyyy-MM-dd')}.csv`;
        link.click();
        URL.revokeObjectURL(url);
    };

    if (loading) {
        return (
            <div>
                <TopBar title="Timesheet" />
                <div className="flex items-center justify-center h-[60vh]">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                </div>
            </div>
        );
    }

    return (
        <div>
            <TopBar title="Timesheet" />

            <div className="p-6 space-y-6 animate-fade-in">
                {/* Header Stats */}
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                    <Card>
                        <CardContent className="p-4 flex items-center gap-3">
                            <div className="p-2.5 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600">
                                <Clock className="h-5 w-5 text-white" />
                            </div>
                            <div>
                                <p className="text-xs text-muted-foreground">Ore Settimana</p>
                                <p className="text-xl font-bold">{weekTotal}h</p>
                            </div>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardContent className="p-4 flex items-center gap-3">
                            <div className="p-2.5 rounded-xl bg-gradient-to-br from-emerald-500 to-green-600">
                                <CheckCircle2 className="h-5 w-5 text-white" />
                            </div>
                            <div>
                                <p className="text-xs text-muted-foreground">Approvate</p>
                                <p className="text-xl font-bold">{weekApprovedTotal}h</p>
                            </div>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardContent className="p-4 flex items-center gap-3">
                            <div className="p-2.5 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500">
                                <XCircle className="h-5 w-5 text-white" />
                            </div>
                            <div>
                                <p className="text-xs text-muted-foreground">In Attesa</p>
                                <p className="text-xl font-bold">{weekTotal - weekApprovedTotal}h</p>
                            </div>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardContent className="p-4">
                            <p className="text-xs text-muted-foreground mb-2">Progresso Settimanale</p>
                            <div className="flex items-center gap-3">
                                <div className="flex-1">
                                    <div className="w-full bg-secondary rounded-full h-2">
                                        <div
                                            className={cn(
                                                'h-2 rounded-full transition-all',
                                                weekProgress > 100
                                                    ? 'bg-gradient-to-r from-amber-500 to-orange-500'
                                                    : 'bg-gradient-to-r from-primary to-accent'
                                            )}
                                            style={{ width: `${Math.min(weekProgress, 100)}%` }}
                                        />
                                    </div>
                                </div>
                                <span className="text-sm font-semibold">{weekTotal}/{targetHours}h</span>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Week Navigation */}
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setCurrentWeek(subWeeks(currentWeek, 1))}>
                            <ChevronLeft className="h-4 w-4" />
                        </Button>
                        <h3 className="text-sm font-semibold">
                            {format(weekStart, 'dd MMM', { locale: it })} - {format(weekEnd, 'dd MMM yyyy', { locale: it })}
                        </h3>
                        <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setCurrentWeek(addWeeks(currentWeek, 1))}>
                            <ChevronRight className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="sm" className="text-xs ml-2" onClick={() => setCurrentWeek(new Date())}>
                            Oggi
                        </Button>
                    </div>
                    <div className="flex gap-2">
                        <Button variant="outline" size="sm" className="gap-2 text-xs" onClick={exportCSV}>
                            <Download className="h-3.5 w-3.5" />
                            Esporta CSV
                        </Button>
                        <Button size="sm" className="gap-2 text-xs" onClick={() => openAddDialog(format(new Date(), 'yyyy-MM-dd'))}>
                            <Plus className="h-3.5 w-3.5" />
                            Aggiungi Ore
                        </Button>
                    </div>
                </div>

                {/* Weekly Grid */}
                <Card>
                    <CardContent className="p-0 overflow-x-auto">
                        <table className="w-full min-w-[700px]">
                            <thead>
                                <tr className="border-b border-border">
                                    <th className="text-left text-xs font-semibold text-muted-foreground p-3 w-56">
                                        Commessa
                                    </th>
                                    {weekDays.map(day => {
                                        const isToday = isSameDay(day, new Date());
                                        return (
                                            <th
                                                key={day.toISOString()}
                                                className={cn(
                                                    'text-center text-xs font-semibold p-3 min-w-20',
                                                    isToday ? 'text-primary bg-primary/5' : 'text-muted-foreground'
                                                )}
                                            >
                                                <div>{format(day, 'EEE', { locale: it })}</div>
                                                <div className={cn('text-xs', isToday ? 'font-bold' : 'font-normal')}>
                                                    {format(day, 'dd', { locale: it })}
                                                </div>
                                            </th>
                                        );
                                    })}
                                    <th className="text-center text-xs font-semibold text-muted-foreground p-3 w-20">
                                        Totale
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {commessaGroups.length === 0 ? (
                                    <tr>
                                        <td colSpan={weekDays.length + 2} className="text-center p-8 text-sm text-muted-foreground">
                                            Nessuna registrazione per questa settimana
                                        </td>
                                    </tr>
                                ) : commessaGroups.map(group => (
                                    <tr key={group.commessaId} className="border-b border-border/50 hover:bg-secondary/20 transition-colors">
                                        <td className="p-3">
                                            <p className="text-sm font-medium truncate">{group.name}</p>
                                            {group.approvedTotal > 0 && group.approvedTotal < group.total && (
                                                <p className="text-[10px] text-emerald-600">{group.approvedTotal}h approvate</p>
                                            )}
                                        </td>
                                        {weekDays.map(day => {
                                            const dayStr = format(day, 'yyyy-MM-dd');
                                            const dayEntries = group.days[dayStr] || [];
                                            const dayTotal = dayEntries.reduce((sum, e) => sum + e.hours, 0);
                                            const isToday = isSameDay(day, new Date());
                                            const hasApproved = dayEntries.some(e => e.approved);
                                            const hasPending = dayEntries.some(e => !e.approved);

                                            return (
                                                <td
                                                    key={day.toISOString()}
                                                    className={cn('text-center p-2', isToday && 'bg-primary/5')}
                                                >
                                                    {dayEntries.length > 0 ? (
                                                        <div className="space-y-1">
                                                            {dayEntries.map(entry => (
                                                                <div
                                                                    key={entry.id}
                                                                    className={cn(
                                                                        'inline-flex items-center justify-center w-10 h-8 rounded-md text-sm font-semibold cursor-pointer transition-colors group relative',
                                                                        entry.approved
                                                                            ? 'bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20'
                                                                            : 'bg-primary/10 text-primary hover:bg-primary/20'
                                                                    )}
                                                                    onClick={() => openEditDialog(entry)}
                                                                >
                                                                    {entry.hours}
                                                                    {entry.approved && (
                                                                        <CheckCircle2 className="h-2.5 w-2.5 absolute -top-0.5 -right-0.5 text-emerald-500" />
                                                                    )}
                                                                </div>
                                                            ))}
                                                        </div>
                                                    ) : (
                                                        <div
                                                            className="inline-flex items-center justify-center w-10 h-8 rounded-md text-muted-foreground/30 text-sm cursor-pointer hover:bg-secondary/50 transition-colors"
                                                            onClick={() => openAddDialog(dayStr, group.commessaId)}
                                                        >
                                                            —
                                                        </div>
                                                    )}
                                                </td>
                                            );
                                        })}
                                        <td className="text-center p-3">
                                            <span className="text-sm font-bold">{group.total}h</span>
                                        </td>
                                    </tr>
                                ))}

                                <tr className="bg-secondary/30 font-semibold">
                                    <td className="p-3 text-xs uppercase tracking-wider text-muted-foreground">Totale Giorno</td>
                                    {weekDays.map(day => {
                                        const dayStr = format(day, 'yyyy-MM-dd');
                                        const total = dailyTotals[dayStr] || 0;
                                        const approved = dailyApprovedTotals[dayStr] || 0;
                                        const isToday = isSameDay(day, new Date());
                                        return (
                                            <td key={day.toISOString()} className={cn('text-center p-3 text-sm', isToday && 'text-primary bg-primary/5')}>
                                                <div>{total}h</div>
                                                {approved > 0 && approved < total && (
                                                    <div className="text-[10px] text-emerald-600">{approved}h ✓</div>
                                                )}
                                            </td>
                                        );
                                    })}
                                    <td className="text-center p-3 text-sm font-bold text-primary">{weekTotal}h</td>
                                </tr>
                            </tbody>
                        </table>
                    </CardContent>
                </Card>

                {/* Payroll Export Section */}
                <Card>
                    <CardHeader className="pb-3">
                        <div className="flex items-center justify-between">
                            <div>
                                <CardTitle className="text-base flex items-center gap-2">
                                    <FileSpreadsheet className="h-4 w-4" />
                                    Esportazione Payroll
                                </CardTitle>
                                <CardDescription>Esporta i dati per la contabilità e le buste paga</CardDescription>
                            </div>
                            <div className="flex gap-2">
                                <Button variant="outline" size="sm" className="text-xs gap-2" onClick={exportCSV}>
                                    <Download className="h-3.5 w-3.5" />
                                    CSV
                                </Button>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="grid grid-cols-3 gap-4">
                            <div className="p-4 rounded-lg bg-secondary/50 text-center">
                                <p className="text-2xl font-bold">{weekEntries.filter(e => e.billable).reduce((s, e) => s + e.hours, 0)}h</p>
                                <p className="text-xs text-muted-foreground mt-1">Ore Fatturabili</p>
                            </div>
                            <div className="p-4 rounded-lg bg-secondary/50 text-center">
                                <p className="text-2xl font-bold">{weekEntries.filter(e => !e.billable).reduce((s, e) => s + e.hours, 0)}h</p>
                                <p className="text-xs text-muted-foreground mt-1">Ore Non Fatturabili</p>
                            </div>
                            <div className="p-4 rounded-lg bg-secondary/50 text-center">
                                <p className="text-2xl font-bold">{weekApprovedTotal}h</p>
                                <p className="text-xs text-muted-foreground mt-1">Ore Approvate</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Entries Detail List */}
                <Card>
                    <CardHeader className="pb-3">
                        <CardTitle className="text-base">Dettaglio Registrazioni</CardTitle>
                        <CardDescription>Elenco delle ore registrate questa settimana</CardDescription>
                    </CardHeader>
                    <CardContent>
                        {weekEntries.length === 0 ? (
                            <p className="text-sm text-muted-foreground text-center py-4">Nessuna registrazione</p>
                        ) : (
                            <div className="space-y-2">
                                {weekEntries.sort((a, b) => b.date.localeCompare(a.date)).map(entry => (
                                    <div
                                        key={entry.id}
                                        className="flex items-center justify-between p-3 rounded-lg bg-secondary/30 hover:bg-secondary/50 transition-colors group"
                                    >
                                        <div className="flex items-center gap-3">
                                            <div className={cn(
                                                'w-2 h-2 rounded-full',
                                                entry.approved ? 'bg-emerald-500' : 'bg-amber-500'
                                            )} />
                                            <div>
                                                <p className="text-sm font-medium">
                                                    {entry.commessaName}
                                                    {entry.ticketCode && <span className="text-muted-foreground ml-2">#{entry.ticketCode}</span>}
                                                </p>
                                                <p className="text-xs text-muted-foreground">
                                                    {format(new Date(entry.date), 'EEEE dd MMM', { locale: it })}
                                                    {entry.description && ` · ${entry.description}`}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <div className="text-right">
                                                <p className="text-sm font-bold">{entry.hours}h</p>
                                                <div className="flex gap-1">
                                                    {entry.billable && <Badge variant="outline" className="text-[10px] px-1 py-0">Fatt.</Badge>}
                                                    {entry.approved ? (
                                                        <Badge variant="outline" className="text-[10px] px-1 py-0 bg-emerald-500/10 text-emerald-600 border-emerald-200">
                                                            <CheckCircle2 className="h-2 w-2 mr-0.5" /> Approvato
                                                        </Badge>
                                                    ) : (
                                                        <Badge variant="outline" className="text-[10px] px-1 py-0 bg-amber-500/10 text-amber-600 border-amber-200">
                                                            In attesa
                                                        </Badge>
                                                    )}
                                                </div>
                                            </div>
                                            <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                                {canApprove && !entry.approved && (
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-7 w-7"
                                                        onClick={() => handleApprove(entry)}
                                                    >
                                                        <CheckSquare className="h-3.5 w-3.5 text-emerald-600" />
                                                    </Button>
                                                )}
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="h-7 w-7"
                                                    onClick={() => openEditDialog(entry)}
                                                >
                                                    <Edit3 className="h-3.5 w-3.5" />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="h-7 w-7"
                                                    onClick={() => {
                                                        setEntryToDelete(entry);
                                                        setDeleteConfirmOpen(true);
                                                    }}
                                                >
                                                    <Trash2 className="h-3.5 w-3.5 text-destructive" />
                                                </Button>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>

            {/* Add/Edit Entry Dialog */}
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <Clock className="h-5 w-5" />
                            {editingEntry ? 'Modifica Ore' : 'Aggiungi Ore'}
                        </DialogTitle>
                        <DialogDescription>
                            {editingEntry ? 'Modifica la registrazione ore.' : 'Registra il tempo lavorato.'}
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-4 pt-2">
                        <div className="space-y-2">
                            <Label className="text-xs">Data</Label>
                            <SmartDateInput
                                value={selectedDate}
                                onValueChange={setSelectedDate}
                                onValidityChange={setDateValid}
                                required
                                className="h-9"
                            />
                        </div>

                        <div className="space-y-2">
                            <Label className="text-xs">Commessa *</Label>
                            <EntityAutocomplete
                                id="timesheet-commessa"
                                inputClassName="h-9"
                                value={commessaSelection}
                                options={commesse.map(commessa => ({
                                    id: commessa.id,
                                    label: `${commessa.code} · ${commessa.name}`,
                                    title: commessa.code,
                                    description: commessa.name,
                                    searchText: `${commessa.code} ${commessa.name} ${commessa.clientName}`,
                                }))}
                                placeholder="Scrivi o seleziona la commessa"
                                required
                                disabled={!editingEntry}
                                invalid={Boolean(commessaSelection.text && !commessaSelection.selectedId)}
                                onChange={selection => {
                                    setCommessaSelection(selection);
                                    setSelectedCommessaId(selection.selectedId || '');
                                    setSelectedTicketId('none');
                                }}
                            />
                        </div>

                        {selectedCommessaId && filteredTickets.length > 0 && (
                            <div className="space-y-2">
                                <Label className="text-xs">Ticket (opzionale)</Label>
                                <Select value={selectedTicketId} onValueChange={setSelectedTicketId}>
                                    <SelectTrigger className="h-9">
                                        <SelectValue placeholder="Nessun ticket" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="none">Nessun ticket</SelectItem>
                                        {filteredTickets.map(t => (
                                            <SelectItem key={t.id} value={t.id}>
                                                {t.code} — {t.title}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        )}

                        <div className="space-y-2">
                            <Label className="text-xs">Ore *</Label>
                            <Input
                                type="number"
                                min={0}
                                max={24}
                                step={0.25}
                                value={hours}
                                onChange={e => setHours(e.target.value)}
                                className="h-9"
                                placeholder="es. 2.5"
                            />
                        </div>

                        <div className="space-y-2">
                            <Label className="text-xs">Descrizione</Label>
                            <Textarea
                                value={description}
                                onChange={e => setDescription(e.target.value)}
                                rows={3}
                                placeholder="Cosa hai fatto..."
                            />
                        </div>
                    </div>

                    <DialogFooter>
                        <Button variant="outline" onClick={() => setDialogOpen(false)}>
                            Annulla
                        </Button>
                        <Button
                            onClick={handleSave}
                            disabled={!selectedCommessaId || !hours || Number(hours) <= 0 || saving}
                            className="gap-2"
                        >
                            {saving ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                                <Clock className="h-4 w-4" />
                            )}
                            {editingEntry ? 'Salva Modifiche' : 'Registra Ore'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Delete Confirmation Dialog */}
            <Dialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle className="text-red-600 flex items-center gap-2">
                            <Trash2 className="h-5 w-5" />
                            Elimina Registrazione
                        </DialogTitle>
                        <DialogDescription>
                            Sei sicuro di voler eliminare questa registrazione di {entryToDelete?.hours}h
                            {entryToDelete?.commessaName ? ` su ${entryToDelete.commessaName}` : ''}?
                            Questa azione è irreversibile.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setDeleteConfirmOpen(false)}>
                            Annulla
                        </Button>
                        <Button variant="destructive" className="gap-2" onClick={handleDelete}>
                            <Trash2 className="h-4 w-4" />
                            Elimina
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
