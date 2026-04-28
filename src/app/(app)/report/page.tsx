'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import TopBar from '@/components/layout/topbar';
import { useApp } from '@/lib/context';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { Progress } from '@/components/ui/progress';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    Clock,
    Users,
    TrendingUp,
    Calendar,
    Loader2,
    CheckCircle2,
    XCircle,
    Briefcase,
    Ticket,
    ArrowRight,
} from 'lucide-react';
import {
    getAllTicketTimeEntries,
    getCommesse,
    getTickets,
    type AppTicketTimeEntry,
    type AppCommessa,
    type AppTicket,
} from '@/lib/api';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay } from 'date-fns';
import { it } from 'date-fns/locale';
import { cn } from '@/lib/utils';

interface AppSettingsData {
    id: string;
    dailyHoursTarget: number;
    dailyActivityThreshold: number;
}

async function getAppSettings(): Promise<AppSettingsData | null> {
    try {
        const response = await fetch('/api/settings');
        if (!response.ok) return null;
        return await response.json();
    } catch {
        return null;
    }
}

export default function ReportPage() {
    const { user } = useApp();
    const [loading, setLoading] = useState(true);
    const [selectedMonth, setSelectedMonth] = useState(new Date());
    const [selectedCommessa, setSelectedCommessa] = useState<string>('all');
    const [timeEntries, setTimeEntries] = useState<AppTicketTimeEntry[]>([]);
    const [commesse, setCommesse] = useState<AppCommessa[]>([]);
    const [tickets, setTickets] = useState<AppTicket[]>([]);
    const [settings, setSettings] = useState<AppSettingsData | null>(null);

    const monthStart = startOfMonth(selectedMonth);
    const monthEnd = endOfMonth(selectedMonth);
    const monthDays = eachDayOfInterval({ start: monthStart, end: monthEnd });

    const loadData = useCallback(async (signal?: AbortSignal) => {
        try {
            setLoading(true);
            const [entriesData, commesseData, ticketsData, settingsData] = await Promise.all([
                getAllTicketTimeEntries({
                    startDate: format(monthStart, 'yyyy-MM-dd'),
                    endDate: format(monthEnd, 'yyyy-MM-dd'),
                    commessaId: selectedCommessa !== 'all' ? selectedCommessa : undefined,
                }),
                getCommesse(),
                getTickets(),
                getAppSettings(),
            ]);

            if (signal?.aborted) return;
            setTimeEntries(entriesData);
            setCommesse(commesseData);
            setTickets(ticketsData);
            setSettings(settingsData);
        } catch (err) {
            console.error('Error loading report data:', err);
        } finally {
            setLoading(false);
        }
    }, [selectedMonth, selectedCommessa]);

    useEffect(() => {
        const controller = new AbortController();
        loadData(controller.signal);
        return () => controller.abort();
    }, [loadData]);

    // Calculate statistics
    const totalHours = timeEntries.reduce((sum, e) => sum + e.hours, 0);
    const billableHours = timeEntries.filter(e => e.billable).reduce((sum, e) => sum + e.hours, 0);
    const nonBillableHours = totalHours - billableHours;

    // Get settings values
    const dailyHoursTarget = settings?.dailyHoursTarget || 8;
    const dailyActivityThreshold = settings?.dailyActivityThreshold || 80;

    // Group by operator
    const operatorStats = timeEntries.reduce((acc, entry) => {
        const key = entry.userId;
        if (!acc[key]) {
            acc[key] = {
                userId: entry.userId,
                firstName: entry.userFirstName || '',
                lastName: entry.userLastName || '',
                totalHours: 0,
                billableHours: 0,
                nonBillableHours: 0,
                ticketCount: new Set(),
            };
        }
        acc[key].totalHours += entry.hours;
        if (entry.billable) {
            acc[key].billableHours += entry.hours;
        } else {
            acc[key].nonBillableHours += entry.hours;
        }
        if (entry.ticketId) {
            acc[key].ticketCount.add(entry.ticketId);
        }
        return acc;
    }, {} as Record<string, {
        userId: string;
        firstName: string;
        lastName: string;
        totalHours: number;
        billableHours: number;
        nonBillableHours: number;
        ticketCount: Set<string>;
    }>);

    const operatorList = Object.values(operatorStats).map(o => ({
        ...o,
        ticketCount: o.ticketCount.size,
    })).sort((a, b) => b.totalHours - a.totalHours);

    // Group by ticket (include entries without ticket as "Attività generiche")
    const ticketStats = timeEntries.reduce((acc, entry) => {
        const key = entry.ticketId || 'no-ticket';
        if (!acc[key]) {
            acc[key] = {
                ticketId: entry.ticketId,
                ticket: entry.ticketId ? tickets.find(t => t.id === entry.ticketId) : undefined,
                totalHours: 0,
                billableHours: 0,
                operatorCount: new Set(),
            };
        }
        acc[key].totalHours += entry.hours;
        if (entry.billable) {
            acc[key].billableHours += entry.hours;
        }
        acc[key].operatorCount.add(entry.userId);
        return acc;
    }, {} as Record<string, {
        ticketId: string | null;
        ticket?: AppTicket;
        totalHours: number;
        billableHours: number;
        operatorCount: Set<string>;
    }>);

    const ticketList = Object.values(ticketStats).map(t => ({
        ...t,
        operatorCount: t.operatorCount.size,
    })).sort((a, b) => b.totalHours - a.totalHours);

    // Daily breakdown per operator with daily target verification
    const dailyOperatorStats = monthDays.map(day => {
        const dayEntries = timeEntries.filter(e => isSameDay(new Date(e.startTime), day));
        
        // Group by operator for this day
        const operatorDayStats = dayEntries.reduce((acc, entry) => {
            const key = entry.userId;
            if (!acc[key]) {
                acc[key] = {
                    userId: entry.userId,
                    firstName: entry.userFirstName || '',
                    lastName: entry.userLastName || '',
                    totalHours: 0,
                    activityCount: 0,
                };
            }
            acc[key].totalHours += entry.hours;
            acc[key].activityCount += 1;
            return acc;
        }, {} as Record<string, {
            userId: string;
            firstName: string;
            lastName: string;
            totalHours: number;
            activityCount: number;
        }>);

        return {
            date: day,
            operators: Object.values(operatorDayStats).map(op => {
                const delta = op.totalHours - dailyHoursTarget;
                const percentageOfTarget = dailyHoursTarget > 0 ? (op.totalHours / dailyHoursTarget) * 100 : 0;
                const meetsThreshold = percentageOfTarget >= dailyActivityThreshold;
                
                return {
                    ...op,
                    delta,
                    percentageOfTarget,
                    meetsThreshold,
                };
            }),
        };
    });

    // Filter to show only days with entries
    const dailyOperatorStatsWithEntries = dailyOperatorStats.filter(d => d.operators.length > 0);

    const handleExport = () => {
        const csvContent = [
            ['Data', 'Operatore', 'Ticket', 'Commessa', 'Ore', 'Fatturabile', 'Tipo Attività', 'Descrizione'].join(','),
            ...timeEntries.map(e => [
                format(new Date(e.startTime), 'yyyy-MM-dd'),
                `${e.userFirstName} ${e.userLastName}`,
                tickets.find(t => t.id === e.ticketId)?.code || '',
                commesse.find(c => c.id === tickets.find(t => t.id === e.ticketId)?.commessaId)?.code || '',
                e.hours,
                e.billable ? 'Sì' : 'No',
                e.activityType,
                e.description || '',
            ].join(','))
        ].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `report-time-tracking-${format(selectedMonth, 'yyyy-MM')}.csv`;
        a.click();
        window.URL.revokeObjectURL(url);
    };

    if (loading) {
        return (
            <div>
                <TopBar title="Report Time Tracking" />
                <div className="flex items-center justify-center h-[60vh]">
                    <div className="flex flex-col items-center gap-3">
                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                        <p className="text-sm text-muted-foreground">Caricamento report...</p>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div>
            <TopBar title="Report Time Tracking" />

            <div className="p-6 space-y-6 animate-fade-in">
                {/* Header Filters */}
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
                        <div className="flex items-center gap-2">
                            <Label className="text-xs">Commessa</Label>
                            <Select value={selectedCommessa} onValueChange={setSelectedCommessa}>
                                <SelectTrigger className="h-9 w-48">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Tutte le Commesse</SelectItem>
                                    {commesse.map(c => (
                                        <SelectItem key={c.id} value={c.id}>
                                            {c.code} — {c.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                    <Link href={`/report/delta?month=${format(selectedMonth, 'yyyy-MM')}`}>
                        <Button variant="outline" className="gap-2">
                            <TrendingUp className="h-4 w-4" />
                            Visualizza Griglia Delta
                            <ArrowRight className="h-4 w-4" />
                        </Button>
                    </Link>
                </div>

                {/* Summary Cards */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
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
                                    <CheckCircle2 className="h-5 w-5 text-white" />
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
                                <div className="p-2.5 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500">
                                    <XCircle className="h-5 w-5 text-white" />
                                </div>
                                <div>
                                    <p className="text-xs text-muted-foreground">Ore Non Fatturabili</p>
                                    <p className="text-2xl font-bold">{nonBillableHours}h</p>
                                    <p className="text-[10px] text-muted-foreground">
                                        {totalHours > 0 ? Math.round((nonBillableHours / totalHours) * 100) : 0}%
                                    </p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardContent className="p-4">
                            <div className="flex items-center gap-3">
                                <div className="p-2.5 rounded-xl bg-gradient-to-br from-purple-500 to-purple-600">
                                    <Users className="h-5 w-5 text-white" />
                                </div>
                                <div>
                                    <p className="text-xs text-muted-foreground">Operatori Attivi</p>
                                    <p className="text-2xl font-bold">{operatorList.length}</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Main Content */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Operator Summary */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base flex items-center gap-2">
                                <Users className="h-4 w-4" />
                                Riepilogo per Operatore
                            </CardTitle>
                            <CardDescription>
                                Ore lavorate da ciascun operatore nel periodo selezionato
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            {operatorList.length === 0 ? (
                                <p className="text-sm text-muted-foreground text-center py-4">
                                    Nessun dato disponibile per il periodo selezionato
                                </p>
                            ) : (
                                operatorList.map((operator) => (
                                    <div key={operator.userId} className="space-y-2">
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-2">
                                                <Avatar className="h-8 w-8">
                                                    <AvatarFallback className="text-[10px] bg-primary/10 text-primary">
                                                        {operator.firstName?.[0]}{operator.lastName?.[0]}
                                                    </AvatarFallback>
                                                </Avatar>
                                                <div>
                                                    <p className="text-sm font-medium">{operator.firstName} {operator.lastName}</p>
                                                    <p className="text-[10px] text-muted-foreground">{operator.ticketCount} ticket</p>
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <p className="text-sm font-bold">{operator.totalHours}h</p>
                                                <div className="flex gap-2 text-[10px]">
                                                    <span className="text-emerald-600">{operator.billableHours}h fatt.</span>
                                                    <span className="text-muted-foreground">{operator.nonBillableHours}h non fatt.</span>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="w-full bg-secondary rounded-full h-1.5">
                                            <div
                                                className="h-1.5 rounded-full bg-primary transition-all"
                                                style={{
                                                    width: `${operator.totalHours > 0 ? (operator.billableHours / operator.totalHours) * 100 : 0}%`
                                                }}
                                            />
                                        </div>
                                    </div>
                                ))
                            )}
                        </CardContent>
                    </Card>

                    {/* Ticket Summary */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base flex items-center gap-2">
                                <Ticket className="h-4 w-4" />
                                Riepilogo per Ticket
                            </CardTitle>
                            <CardDescription>
                                Ticket con più ore lavorate nel periodo selezionato
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            {ticketList.length === 0 ? (
                                <p className="text-sm text-muted-foreground text-center py-4">
                                    Nessun dato disponibile per il periodo selezionato
                                </p>
                            ) : (
                                ticketList.slice(0, 10).map((ticketStat) => (
                                    <div key={ticketStat.ticketId} className="flex items-center justify-between p-3 rounded-lg bg-secondary/30">
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2 mb-1">
                                                <span className="text-xs font-mono text-muted-foreground">
                                                    {ticketStat.ticket?.code || 'N/A'}
                                                </span>
                                                <Badge variant="outline" className="text-[10px]">
                                                    {ticketStat.operatorCount} operatori
                                                </Badge>
                                            </div>
                                            <p className="text-sm font-medium truncate">
                                                {ticketStat.ticket?.title || 'Ticket sconosciuto'}
                                            </p>
                                        </div>
                                        <div className="text-right flex-shrink-0 ml-4">
                                            <p className="text-sm font-bold">{ticketStat.totalHours}h</p>
                                            <p className="text-[10px] text-emerald-600">{ticketStat.billableHours}h fatt.</p>
                                        </div>
                                    </div>
                                ))
                            )}
                        </CardContent>
                    </Card>
                </div>

                {/* Daily Breakdown (original) */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base flex items-center gap-2">
                            <Calendar className="h-4 w-4" />
                            Dettaglio Giornaliero
                        </CardTitle>
                        <CardDescription>
                            Ore lavorate per ogni giorno del mese selezionato
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead>
                                    <tr className="border-b border-border">
                                        <th className="text-left text-xs font-semibold text-muted-foreground p-2">Giorno</th>
                                        <th className="text-right text-xs font-semibold text-muted-foreground p-2">Ore Totali</th>
                                        <th className="text-right text-xs font-semibold text-muted-foreground p-2">Ore Fatturabili</th>
                                        <th className="text-right text-xs font-semibold text-muted-foreground p-2">Sessioni</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {monthDays.map((day) => {
                                        const dayEntries = timeEntries.filter(e => isSameDay(new Date(e.startTime), day));
                                        const dayTotal = dayEntries.reduce((sum, e) => sum + e.hours, 0);
                                        const dayBillable = dayEntries.filter(e => e.billable).reduce((sum, e) => sum + e.hours, 0);
                                        return (
                                            <tr
                                                key={day.toISOString()}
                                                className={cn(
                                                    'border-b border-border/50',
                                                    dayTotal > 0 && 'bg-secondary/20'
                                                )}
                                            >
                                                <td className="p-2 text-sm">
                                                    {format(day, 'EEE dd MMM', { locale: it })}
                                                </td>
                                                <td className="p-2 text-sm text-right font-medium">
                                                    {dayTotal > 0 ? `${dayTotal}h` : '—'}
                                                </td>
                                                <td className="p-2 text-sm text-right text-emerald-600">
                                                    {dayBillable > 0 ? `${dayBillable}h` : '—'}
                                                </td>
                                                <td className="p-2 text-sm text-right text-muted-foreground">
                                                    {dayEntries.length > 0 ? dayEntries.length : '—'}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}