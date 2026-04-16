'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import TopBar from '@/components/layout/topbar';
import { useApp } from '@/lib/context';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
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
import {
    ArrowLeft,
    Calendar,
    Users,
    Loader2,
    CheckCircle2,
    AlertTriangle,
    Filter,
    X,
    Download,
    FileSpreadsheet,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import {
    getAllTicketTimeEntries,
    type AppTicketTimeEntry,
} from '@/lib/api';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, parseISO } from 'date-fns';
import { it } from 'date-fns/locale';
import { cn } from '@/lib/utils';

interface AppSettingsData {
    id: string;
    dailyActivityThreshold: number;
}

interface AppTimesheetEntry {
    id: string;
    userId: string;
    commessaId: string;
    ticketId: string | null;
    date: string;
    hours: number;
    description: string | null;
    billable: boolean;
    approved: boolean;
    approvedBy: string | null;
    approvedAt: string | null;
    createdAt: string;
    updatedAt: string;
    commessaName?: string;
    commessaCode?: string;
    ticketCode?: string;
    ticketTitle?: string;
    userFirstName?: string;
    userLastName?: string;
}

interface DeltaRow {
    date: Date;
    dateStr: string;
    userId: string;
    userName: string;
    firstName: string;
    lastName: string;
    totalHours: number;
    activityCount: number;
    target: number;
    delta: number;
    percentageOfTarget: number;
    meetsThreshold: boolean;
}

export default function DeltaReportPage() {
    const { user } = useApp();
    const [loading, setLoading] = useState(true);
    const [selectedMonth, setSelectedMonth] = useState(new Date());
    const [timeEntries, setTimeEntries] = useState<AppTicketTimeEntry[]>([]);
    const [timesheetEntries, setTimesheetEntries] = useState<AppTimesheetEntry[]>([]);
    const [settings, setSettings] = useState<AppSettingsData | null>(null);
    
    // Filters
    const [filterOperator, setFilterOperator] = useState<string>('all');
    const [filterDate, setFilterDate] = useState<string>('all');
    const [filterStatus, setFilterStatus] = useState<string>('all');

    const monthStart = startOfMonth(selectedMonth);
    const monthEnd = endOfMonth(selectedMonth);
    const monthDays = eachDayOfInterval({ start: monthStart, end: monthEnd });

    const loadData = useCallback(async () => {
        try {
            setLoading(true);
            const startDate = format(monthStart, 'yyyy-MM-dd');
            const endDate = format(monthEnd, 'yyyy-MM-dd');
            
            const [entriesData, timesheetResponse, settingsResponse] = await Promise.all([
                getAllTicketTimeEntries({ startDate, endDate }),
                fetch(`/api/timesheet?startDate=${startDate}&endDate=${endDate}`),
                fetch('/api/settings'),
            ]);
            
            setTimeEntries(entriesData);
            if (timesheetResponse.ok) {
                const timesheetData = await timesheetResponse.json();
                setTimesheetEntries(timesheetData);
            }
            if (settingsResponse.ok) {
                const settingsData = await settingsResponse.json();
                setSettings(settingsData);
            }
        } catch (err) {
            console.error('Error loading delta report data:', err);
        } finally {
            setLoading(false);
        }
    }, [selectedMonth]);

    useEffect(() => {
        loadData();
    }, [loadData]);

    const dailyActivityThreshold = settings?.dailyActivityThreshold || 80;

    // Build all delta rows using timesheet hours as target
    const allDeltaRows = useMemo((): DeltaRow[] => {
        const rows: DeltaRow[] = [];
        
        monthDays.forEach(day => {
            const dayEntries = timeEntries.filter(e => isSameDay(new Date(e.startTime), day));
            const dayTimesheetEntries = timesheetEntries.filter(e => isSameDay(new Date(e.date), day));
            
            // Group timesheet entries by user to get target hours
            const timesheetByUser = dayTimesheetEntries.reduce((acc, entry) => {
                if (!acc[entry.userId]) {
                    acc[entry.userId] = {
                        hours: 0,
                        firstName: entry.userFirstName || '',
                        lastName: entry.userLastName || '',
                    };
                }
                acc[entry.userId].hours += entry.hours;
                return acc;
            }, {} as Record<string, {
                hours: number;
                firstName: string;
                lastName: string;
            }>);
            
            // Group activity entries by user
            const activityByUser = dayEntries.reduce((acc, entry) => {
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

            // Get all unique user IDs from both timesheet and activities
            const allUserIds = new Set([
                ...Object.keys(timesheetByUser),
                ...Object.keys(activityByUser)
            ]);

            // Create rows for all users with timesheet entries
            allUserIds.forEach(userId => {
                const timesheetData = timesheetByUser[userId];
                const activityData = activityByUser[userId];
                
                // Only include if there's a timesheet entry
                if (timesheetData) {
                    const target = timesheetData.hours;
                    const totalHours = activityData?.totalHours || 0;
                    const activityCount = activityData?.activityCount || 0;
                    const delta = totalHours - target;
                    const percentageOfTarget = target > 0 ? (totalHours / target) * 100 : 0;
                    const meetsThreshold = percentageOfTarget >= dailyActivityThreshold;
                    
                    rows.push({
                        date: day,
                        dateStr: format(day, 'yyyy-MM-dd'),
                        userId,
                        userName: `${timesheetData.firstName} ${timesheetData.lastName}`,
                        firstName: timesheetData.firstName,
                        lastName: timesheetData.lastName,
                        totalHours,
                        activityCount,
                        target,
                        delta,
                        percentageOfTarget,
                        meetsThreshold,
                    });
                }
            });
        });
        
        return rows.sort((a, b) => b.date.getTime() - a.date.getTime());
    }, [timeEntries, timesheetEntries, monthDays, dailyActivityThreshold]);

    // Get unique operators for filter
    const uniqueOperators = useMemo(() => {
        const operators = new Map<string, { id: string; name: string; firstName: string; lastName: string }>();
        allDeltaRows.forEach(row => {
            if (!operators.has(row.userId)) {
                operators.set(row.userId, {
                    id: row.userId,
                    name: row.userName,
                    firstName: row.firstName,
                    lastName: row.lastName,
                });
            }
        });
        return Array.from(operators.values()).sort((a, b) => a.name.localeCompare(b.name));
    }, [allDeltaRows]);

    // Get unique dates for filter
    const uniqueDates = useMemo(() => {
        const dates = new Set<string>();
        allDeltaRows.forEach(row => dates.add(row.dateStr));
        return Array.from(dates).sort((a, b) => b.localeCompare(a));
    }, [allDeltaRows]);

    // Apply filters
    const filteredRows = useMemo(() => {
        return allDeltaRows.filter(row => {
            if (filterOperator !== 'all' && row.userId !== filterOperator) return false;
            if (filterDate !== 'all' && row.dateStr !== filterDate) return false;
            if (filterStatus === 'above' && !row.meetsThreshold) return false;
            if (filterStatus === 'below' && row.meetsThreshold) return false;
            return true;
        });
    }, [allDeltaRows, filterOperator, filterDate, filterStatus]);

    // Calculate summary statistics
    const summaryStats = useMemo(() => {
        const totalRows = filteredRows.length;
        const aboveThreshold = filteredRows.filter(r => r.meetsThreshold).length;
        const belowThreshold = totalRows - aboveThreshold;
        const avgDelta = totalRows > 0 ? filteredRows.reduce((sum, r) => sum + r.delta, 0) / totalRows : 0;
        const avgPercentage = totalRows > 0 ? filteredRows.reduce((sum, r) => sum + r.percentageOfTarget, 0) / totalRows : 0;
        
        return {
            totalRows,
            aboveThreshold,
            belowThreshold,
            avgDelta,
            avgPercentage,
        };
    }, [filteredRows]);

    const clearFilters = () => {
        setFilterOperator('all');
        setFilterDate('all');
        setFilterStatus('all');
    };

    const hasActiveFilters = filterOperator !== 'all' || filterDate !== 'all' || filterStatus !== 'all';

    const handleExport = () => {
        // Prepare data for Excel
        const excelData = filteredRows.map(row => ({
            'Data': format(row.date, 'dd/MM/yyyy', { locale: it }),
            'Operatore': row.userName,
            'Attività': row.activityCount,
            'Ore Lavorate': row.totalHours,
            'Target': row.target,
            'Delta': parseFloat(row.delta.toFixed(1)),
            '% Target': parseFloat(row.percentageOfTarget.toFixed(0)),
            'Stato': row.meetsThreshold ? 'OK' : 'Attenzione',
        }));

        // Create worksheet
        const ws = XLSX.utils.json_to_sheet(excelData);

        // Set column widths
        ws['!cols'] = [
            { wch: 12 }, // Data
            { wch: 25 }, // Operatore
            { wch: 10 }, // Attività
            { wch: 15 }, // Ore Lavorate
            { wch: 10 }, // Target
            { wch: 10 }, // Delta
            { wch: 12 }, // % Target
            { wch: 12 }, // Stato
        ];

        // Create workbook
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Report Delta');

        // Generate Excel file
        XLSX.writeFile(wb, `report-delta-${format(selectedMonth, 'yyyy-MM')}.xlsx`);
    };

    if (loading) {
        return (
            <div>
                <TopBar title="Report Delta Giornaliero" />
                <div className="flex items-center justify-center h-[60vh]">
                    <div className="flex flex-col items-center gap-3">
                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                        <p className="text-sm text-muted-foreground">Caricamento report delta...</p>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div>
            <TopBar title="Report Delta Giornaliero" />

            <div className="p-6 space-y-6 animate-fade-in">
                {/* Header */}
                <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
                    <div className="flex items-center gap-4">
                        <Link href="/report">
                            <Button variant="outline" size="sm" className="gap-2">
                                <ArrowLeft className="h-4 w-4" />
                                Indietro
                            </Button>
                        </Link>
                        <div>
                            <h1 className="text-xl font-semibold">Report Delta Giornaliero</h1>
                            <p className="text-sm text-muted-foreground">
                                Griglia completa dei delta ore per operatore e giorno
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <Label className="text-xs">Mese</Label>
                        <Input
                            type="month"
                            value={format(selectedMonth, 'yyyy-MM')}
                            onChange={e => setSelectedMonth(new Date(e.target.value + '-01'))}
                            className="h-9 w-40"
                        />
                        <Button variant="outline" className="gap-2" onClick={handleExport}>
                            <FileSpreadsheet className="h-4 w-4" />
                            Esporta Excel
                        </Button>
                    </div>
                </div>

                {/* Summary Cards */}
                <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                    <Card>
                        <CardContent className="p-4">
                            <div className="text-center">
                                <p className="text-2xl font-bold">{summaryStats.totalRows}</p>
                                <p className="text-xs text-muted-foreground">Totale Righe</p>
                            </div>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardContent className="p-4">
                            <div className="text-center">
                                <p className="text-2xl font-bold text-emerald-600">{summaryStats.aboveThreshold}</p>
                                <p className="text-xs text-muted-foreground">Sopra Soglia</p>
                            </div>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardContent className="p-4">
                            <div className="text-center">
                                <p className="text-2xl font-bold text-amber-600">{summaryStats.belowThreshold}</p>
                                <p className="text-xs text-muted-foreground">Sotto Soglia</p>
                            </div>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardContent className="p-4">
                            <div className="text-center">
                                <p className={cn(
                                    "text-2xl font-bold",
                                    summaryStats.avgDelta >= 0 ? "text-emerald-600" : "text-red-600"
                                )}>
                                    {summaryStats.avgDelta >= 0 ? '+' : ''}{summaryStats.avgDelta.toFixed(1)}h
                                </p>
                                <p className="text-xs text-muted-foreground">Delta Medio</p>
                            </div>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardContent className="p-4">
                            <div className="text-center">
                                <p className={cn(
                                    "text-2xl font-bold",
                                    summaryStats.avgPercentage >= dailyActivityThreshold ? "text-emerald-600" : "text-amber-600"
                                )}>
                                    {summaryStats.avgPercentage.toFixed(0)}%
                                </p>
                                <p className="text-xs text-muted-foreground">% Media Target</p>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Filters */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base flex items-center gap-2">
                            <Filter className="h-4 w-4" />
                            Filtri
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="flex flex-wrap gap-4 items-end">
                            <div className="space-y-2">
                                <Label className="text-xs">Operatore</Label>
                                <Select value={filterOperator} onValueChange={setFilterOperator}>
                                    <SelectTrigger className="h-9 w-48">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">Tutti gli Operatori</SelectItem>
                                        {uniqueOperators.map(op => (
                                            <SelectItem key={op.id} value={op.id}>
                                                {op.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label className="text-xs">Giorno</Label>
                                <Select value={filterDate} onValueChange={setFilterDate}>
                                    <SelectTrigger className="h-9 w-48">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">Tutti i Giorni</SelectItem>
                                        {uniqueDates.map(date => (
                                            <SelectItem key={date} value={date}>
                                                {format(parseISO(date), 'dd MMM yyyy', { locale: it })}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label className="text-xs">Stato</Label>
                                <Select value={filterStatus} onValueChange={setFilterStatus}>
                                    <SelectTrigger className="h-9 w-48">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">Tutti</SelectItem>
                                        <SelectItem value="above">Sopra Soglia</SelectItem>
                                        <SelectItem value="below">Sotto Soglia</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            {hasActiveFilters && (
                                <Button variant="outline" size="sm" onClick={clearFilters} className="gap-2">
                                    <X className="h-4 w-4" />
                                    Pulisci Filtri
                                </Button>
                            )}
                        </div>
                    </CardContent>
                </Card>

                {/* Data Table */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base flex items-center gap-2">
                            <Calendar className="h-4 w-4" />
                            Dettaglio Delta Giornaliero
                        </CardTitle>
                        <CardDescription>
                            Soglia: {dailyActivityThreshold}% | {filteredRows.length} righe trovate
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        {filteredRows.length === 0 ? (
                            <div className="text-center py-8">
                                <Calendar className="h-12 w-12 mx-auto text-muted-foreground/30 mb-3" />
                                <p className="text-sm text-muted-foreground">
                                    Nessun dato disponibile per i filtri selezionati
                                </p>
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead className="w-[120px]">Data</TableHead>
                                            <TableHead>Operatore</TableHead>
                                            <TableHead className="text-right">Attività</TableHead>
                                            <TableHead className="text-right">Ore Lavorate</TableHead>
                                            <TableHead className="text-right">Target</TableHead>
                                            <TableHead className="text-right">Delta</TableHead>
                                            <TableHead className="text-right">% Target</TableHead>
                                            <TableHead className="text-center">Stato</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {filteredRows.map((row, index) => (
                                            <TableRow key={`${row.userId}-${row.dateStr}-${index}`}>
                                                <TableCell className="font-medium">
                                                    {format(row.date, 'dd MMM yyyy', { locale: it })}
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex items-center gap-2">
                                                        <Avatar className="h-6 w-6">
                                                            <AvatarFallback className="text-[8px] bg-primary/10 text-primary">
                                                                {row.firstName?.[0]}{row.lastName?.[0]}
                                                            </AvatarFallback>
                                                        </Avatar>
                                                        <span className="text-sm">{row.userName}</span>
                                                    </div>
                                                </TableCell>
                                                <TableCell className="text-right">{row.activityCount}</TableCell>
                                                <TableCell className="text-right font-medium">{row.totalHours}h</TableCell>
                                                <TableCell className="text-right text-muted-foreground">{row.target}h</TableCell>
                                                <TableCell className={cn(
                                                    "text-right font-medium",
                                                    row.delta >= 0 ? "text-emerald-600" : "text-red-600"
                                                )}>
                                                    {row.delta >= 0 ? '+' : ''}{row.delta.toFixed(1)}h
                                                </TableCell>
                                                <TableCell className={cn(
                                                    "text-right font-medium",
                                                    row.meetsThreshold ? "text-emerald-600" : "text-amber-600"
                                                )}>
                                                    {row.percentageOfTarget.toFixed(0)}%
                                                </TableCell>
                                                <TableCell className="text-center">
                                                    {row.meetsThreshold ? (
                                                        <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200">
                                                            <CheckCircle2 className="h-3 w-3 mr-1" />
                                                            OK
                                                        </Badge>
                                                    ) : (
                                                        <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200">
                                                            <AlertTriangle className="h-3 w-3 mr-1" />
                                                            Attenzione
                                                        </Badge>
                                                    )}
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}