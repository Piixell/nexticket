'use client';

import React, { useState, useEffect, useCallback } from 'react';
import TopBar from '@/components/layout/topbar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Plus,
    ChevronLeft,
    ChevronRight,
    CalendarDays,
    Home,
    Plane,
    ClipboardList,
    Heart,
    CheckCircle2,
    XCircle,
    Clock,
    Loader2,
} from 'lucide-react';
import { getLeaveRequests, type AppLeaveRequest } from '@/lib/api';
import { useApp } from '@/lib/context';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, isSameMonth, addMonths, subMonths, getDay, isWeekend } from 'date-fns';
import { it } from 'date-fns/locale';
import { cn } from '@/lib/utils';

const leaveTypeConfig: Record<string, { label: string; icon: React.ReactNode; color: string; bgColor: string }> = {
    ferie: { label: 'Ferie', icon: <Plane className="h-3 w-3" />, color: 'text-blue-600', bgColor: 'bg-blue-500/15' },
    permesso: { label: 'Permesso', icon: <ClipboardList className="h-3 w-3" />, color: 'text-amber-600', bgColor: 'bg-amber-500/15' },
    smart_working: { label: 'Smart Working', icon: <Home className="h-3 w-3" />, color: 'text-emerald-600', bgColor: 'bg-emerald-500/15' },
    malattia: { label: 'Malattia', icon: <Heart className="h-3 w-3" />, color: 'text-red-600', bgColor: 'bg-red-500/15' },
};

const statusBadge: Record<string, { label: string; color: string }> = {
    pending: { label: 'In Attesa', color: 'bg-amber-500/10 text-amber-600 border-amber-200' },
    approved: { label: 'Approvata', color: 'bg-emerald-500/10 text-emerald-600 border-emerald-200' },
    rejected: { label: 'Rifiutata', color: 'bg-red-500/10 text-red-600 border-red-200' },
};

function CalendarDay({ day, currentMonth, leaves }: { day: Date; currentMonth: Date; leaves: AppLeaveRequest[] }) {
    const isToday = isSameDay(day, new Date());
    const isCurrentMonth = isSameMonth(day, currentMonth);
    const isWknd = isWeekend(day);

    const dayLeaves = leaves.filter(l => {
        const start = new Date(l.startDate);
        const end = new Date(l.endDate);
        return day >= start && day <= end && l.status === 'approved';
    });

    return (
        <div className={cn(
            'min-h-[90px] p-1 border-b border-r border-border/50 transition-colors',
            !isCurrentMonth && 'opacity-30',
            isWknd && 'bg-secondary/20',
            isToday && 'bg-primary/5'
        )}>
            <div className={cn(
                'text-xs font-medium px-1 py-0.5 mb-0.5',
                isToday && 'bg-primary text-primary-foreground rounded-md w-6 h-6 flex items-center justify-center',
                !isToday && 'text-muted-foreground'
            )}>
                {format(day, 'd')}
            </div>
            <div className="space-y-0.5">
                {dayLeaves.slice(0, 2).map(leave => {
                    const config = leaveTypeConfig[leave.type] || leaveTypeConfig.ferie;
                    return (
                        <div key={leave.id} className={cn('text-[9px] px-1 py-0.5 rounded truncate flex items-center gap-1', config.bgColor, config.color)}>
                            {config.icon}
                            <span className="truncate">{leave.requestorFirstName}</span>
                        </div>
                    );
                })}
                {dayLeaves.length > 2 && (
                    <div className="text-[9px] text-muted-foreground px-1">+{dayLeaves.length - 2} altri</div>
                )}
            </div>
        </div>
    );
}

export default function CalendarioPage() {
    const { user } = useApp();
    const [currentMonth, setCurrentMonth] = useState(new Date());
    const [newLeaveOpen, setNewLeaveOpen] = useState(false);
    const [loading, setLoading] = useState(true);
    const [leaves, setLeaves] = useState<AppLeaveRequest[]>([]);

    const loadData = useCallback(async () => {
        try {
            setLoading(true);
            const data = await getLeaveRequests();
            setLeaves(data);
        } catch (err) {
            console.error('Error loading leaves:', err);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { loadData(); }, [loadData]);

    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(currentMonth);
    const startDayOfWeek = getDay(monthStart);
    const calendarStart = new Date(monthStart);
    calendarStart.setDate(calendarStart.getDate() - (startDayOfWeek === 0 ? 6 : startDayOfWeek - 1));
    const calendarEnd = new Date(monthEnd);
    const endDayOfWeek = getDay(monthEnd);
    if (endDayOfWeek !== 0) calendarEnd.setDate(calendarEnd.getDate() + (7 - endDayOfWeek));
    const calendarDays = eachDayOfInterval({ start: calendarStart, end: calendarEnd });

    const pendingRequests = leaves.filter(l => l.status === 'pending');
    const weekDayNames = ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'];

    if (loading) {
        return (
            <div>
                <TopBar title="Calendario Presenze" />
                <div className="flex items-center justify-center h-[60vh]">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                </div>
            </div>
        );
    }

    return (
        <div>
            <TopBar title="Calendario Presenze" />
            <div className="p-6 space-y-6 animate-fade-in">
                <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                    <Card className="lg:col-span-3">
                        <CardHeader className="pb-3">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}>
                                        <ChevronLeft className="h-4 w-4" />
                                    </Button>
                                    <h3 className="text-base font-semibold w-48 text-center capitalize">
                                        {format(currentMonth, 'MMMM yyyy', { locale: it })}
                                    </h3>
                                    <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}>
                                        <ChevronRight className="h-4 w-4" />
                                    </Button>
                                    <Button variant="ghost" size="sm" className="text-xs ml-2" onClick={() => setCurrentMonth(new Date())}>Oggi</Button>
                                </div>
                                <Dialog open={newLeaveOpen} onOpenChange={setNewLeaveOpen}>
                                    <DialogTrigger asChild>
                                        <Button size="sm" className="gap-2 text-xs">
                                            <Plus className="h-3.5 w-3.5" />Nuova Richiesta
                                        </Button>
                                    </DialogTrigger>
                                    <DialogContent>
                                        <DialogHeader><DialogTitle>Nuova Richiesta</DialogTitle></DialogHeader>
                                        <div className="space-y-4 mt-4">
                                            <div className="space-y-2">
                                                <Label className="text-xs">Tipo</Label>
                                                <Select>
                                                    <SelectTrigger><SelectValue placeholder="Seleziona tipo" /></SelectTrigger>
                                                    <SelectContent>
                                                        <SelectItem value="ferie">🏖️ Ferie</SelectItem>
                                                        <SelectItem value="permesso">📋 Permesso</SelectItem>
                                                        <SelectItem value="smart_working">🏠 Smart Working</SelectItem>
                                                        <SelectItem value="malattia">🏥 Malattia</SelectItem>
                                                    </SelectContent>
                                                </Select>
                                            </div>
                                            <div className="grid grid-cols-2 gap-3">
                                                <div className="space-y-2"><Label className="text-xs">Data Inizio</Label><Input type="date" /></div>
                                                <div className="space-y-2"><Label className="text-xs">Data Fine</Label><Input type="date" /></div>
                                            </div>
                                            <div className="space-y-2"><Label className="text-xs">Note</Label><Textarea placeholder="Motivo della richiesta..." /></div>
                                            <Button className="w-full" onClick={() => setNewLeaveOpen(false)}>Invia Richiesta</Button>
                                        </div>
                                    </DialogContent>
                                </Dialog>
                            </div>
                        </CardHeader>
                        <CardContent className="p-3">
                            <div className="flex gap-4 mb-3 flex-wrap">
                                {Object.entries(leaveTypeConfig).map(([key, config]) => (
                                    <div key={key} className="flex items-center gap-1.5">
                                        <div className={cn('w-3 h-3 rounded-sm', config.bgColor)} />
                                        <span className="text-[10px] text-muted-foreground">{config.label}</span>
                                    </div>
                                ))}
                            </div>
                            <div className="grid grid-cols-7 border-l border-t border-border/50 rounded-lg overflow-hidden">
                                {weekDayNames.map(name => (
                                    <div key={name} className="p-2 text-center text-xs font-semibold text-muted-foreground bg-secondary/30 border-b border-r border-border/50">{name}</div>
                                ))}
                                {calendarDays.map(day => (
                                    <CalendarDay key={day.toISOString()} day={day} currentMonth={currentMonth} leaves={leaves} />
                                ))}
                            </div>
                        </CardContent>
                    </Card>

                    <div className="space-y-6">
                        <Card>
                            <CardHeader className="pb-3">
                                <CardTitle className="text-sm flex items-center gap-2">
                                    <Clock className="h-4 w-4" />
                                    Richieste Pendenti
                                    <Badge variant="outline" className="ml-auto text-[10px]">{pendingRequests.length}</Badge>
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                {pendingRequests.map(leave => {
                                    const config = leaveTypeConfig[leave.type] || leaveTypeConfig.ferie;
                                    return (
                                        <div key={leave.id} className="p-3 rounded-lg bg-secondary/30 space-y-2">
                                            <div className="flex items-center gap-2">
                                                <Avatar className="h-6 w-6">
                                                    <AvatarFallback className="text-[8px]">{leave.requestorFirstName?.[0]}{leave.requestorLastName?.[0]}</AvatarFallback>
                                                </Avatar>
                                                <div className="flex-1 min-w-0">
                                                    <p className="text-xs font-medium truncate">{leave.requestorFirstName} {leave.requestorLastName}</p>
                                                </div>
                                            </div>
                                            <div className={cn('flex items-center gap-1.5 text-xs', config.color)}>
                                                {config.icon}<span>{config.label}</span>
                                            </div>
                                            <p className="text-[11px] text-muted-foreground">
                                                {format(new Date(leave.startDate), 'dd MMM', { locale: it })}
                                                {leave.startDate !== leave.endDate && ` - ${format(new Date(leave.endDate), 'dd MMM', { locale: it })}`}
                                            </p>
                                            {leave.notes && <p className="text-[10px] text-muted-foreground italic">&ldquo;{leave.notes}&rdquo;</p>}
                                            {(user?.role === 'admin' || user?.role === 'manager') && (
                                                <div className="flex gap-2">
                                                    <Button size="sm" className="h-7 flex-1 text-xs gap-1 bg-emerald-600 hover:bg-emerald-700">
                                                        <CheckCircle2 className="h-3 w-3" />Approva
                                                    </Button>
                                                    <Button size="sm" variant="outline" className="h-7 flex-1 text-xs gap-1 text-red-500 hover:bg-red-50">
                                                        <XCircle className="h-3 w-3" />Rifiuta
                                                    </Button>
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                                {pendingRequests.length === 0 && (
                                    <div className="text-center py-4">
                                        <CheckCircle2 className="h-8 w-8 mx-auto text-emerald-500 mb-2" />
                                        <p className="text-xs text-muted-foreground">Nessuna richiesta pendente</p>
                                    </div>
                                )}
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader className="pb-3">
                                <CardTitle className="text-sm flex items-center gap-2">
                                    <CalendarDays className="h-4 w-4" />
                                    Prossime Assenze
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-2">
                                {leaves
                                    .filter(l => l.status === 'approved' && new Date(l.startDate) >= new Date())
                                    .sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime())
                                    .slice(0, 4)
                                    .map(leave => {
                                        const config = leaveTypeConfig[leave.type] || leaveTypeConfig.ferie;
                                        return (
                                            <div key={leave.id} className="flex items-center gap-2 py-1.5">
                                                <div className={cn('w-1.5 h-8 rounded-full', config.bgColor)} />
                                                <div className="flex-1 min-w-0">
                                                    <p className="text-xs font-medium truncate">{leave.requestorFirstName} {leave.requestorLastName}</p>
                                                    <p className="text-[10px] text-muted-foreground">
                                                        {config.label} · {format(new Date(leave.startDate), 'dd/MM', { locale: it })}
                                                        {leave.startDate !== leave.endDate && ` - ${format(new Date(leave.endDate), 'dd/MM', { locale: it })}`}
                                                    </p>
                                                </div>
                                            </div>
                                        );
                                    })}
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>
        </div>
    );
}
