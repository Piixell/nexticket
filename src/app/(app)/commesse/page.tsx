'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import TopBar from '@/components/layout/topbar';
import { useApp } from '@/lib/context';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from '@/components/ui/dialog';
import { EntityAutocomplete } from '@/components/ui/entity-autocomplete';
import { SmartDateInput } from '@/components/ui/smart-date-input';
import { assertSmartFieldsValid } from '@/lib/forms/smart-date-time';
import {
    Plus,
    Search,
    Calendar,
    Euro,
    Clock,
    AlertTriangle,
    TrendingUp,
    Loader2,
    Briefcase,
    Target,
    ArrowUpRight,
} from 'lucide-react';
import {
    getCommesse,
    getAllAssignments,
    createCommessa,
    type AppCommessa,
    type AppAssignment,
    type CommessaInput,
    getTickets, type AppTicket,
    getTeams, type AppTeam,
    getClients, type AppClient,
} from '@/lib/api';
import { format } from 'date-fns';
import { it } from 'date-fns/locale';
import { ClientCommessePage } from '@/components/commesse/client-commesse-page';

const statusConfig: Record<string, { label: string; color: string; bg: string }> = {
    active: { label: 'Attiva', color: 'bg-emerald-500/10 text-emerald-600 border-emerald-200', bg: 'from-emerald-500 to-emerald-600' },
    completed: { label: 'Completata', color: 'bg-blue-500/10 text-blue-600 border-blue-200', bg: 'from-blue-500 to-blue-600' },
    on_hold: { label: 'In Pausa', color: 'bg-amber-500/10 text-amber-600 border-amber-200', bg: 'from-amber-500 to-amber-600' },
    cancelled: { label: 'Annullata', color: 'bg-red-500/10 text-red-600 border-red-200', bg: 'from-red-500 to-red-600' },
};

// ──────────────── KPI Card ────────────────
function KPICard({
    title,
    value,
    icon: Icon,
    iconColor,
    subtitle,
}: {
    title: string;
    value: string | number;
    icon: React.ElementType;
    iconColor: string;
    subtitle?: string;
}) {
    return (
        <Card className="hover:shadow-lg transition-all duration-300 group">
            <CardContent className="p-5">
                <div className="flex items-start justify-between">
                    <div className="space-y-2">
                        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{title}</p>
                        <p className="text-2xl font-bold tracking-tight">{value}</p>
                        {subtitle && (
                            <p className="text-[11px] text-muted-foreground">{subtitle}</p>
                        )}
                    </div>
                    <div className={`p-2.5 rounded-xl ${iconColor} transition-transform duration-300 group-hover:scale-110`}>
                        <Icon className="h-5 w-5 text-white" />
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}

// ──────────────── Commessa Card ────────────────
function CommessaCard({
    commessa,
    tickets,
    assignments,
    onClick,
}: {
    commessa: AppCommessa;
    tickets: AppTicket[];
    assignments: AppAssignment[];
    onClick: () => void;
}) {
    const hoursPercent = commessa.hoursConsumed && commessa.budgetHours > 0
        ? Math.round((commessa.hoursConsumed / commessa.budgetHours) * 100)
        : 0;
    const costPercent = commessa.costConsumed && commessa.budgetEuro > 0
        ? Math.round((commessa.costConsumed / commessa.budgetEuro) * 100)
        : 0;
    const isOverBudget = hoursPercent > 85;
    const commessaTickets = tickets.filter(t => t.commessaId === commessa.id);
    const commessaAssignments = assignments.filter(a => a.commessaId === commessa.id);
    const status = statusConfig[commessa.status];

    const [now] = useState(() => Date.now());
    const daysLeft = Math.ceil(
        (new Date(commessa.endDate).getTime() - now) / (1000 * 60 * 60 * 24)
    );

    return (
        <Card
            className="hover:shadow-lg transition-all duration-300 group overflow-hidden cursor-pointer hover:border-primary/30"
            onClick={onClick}
        >
            <div className={`h-1 bg-gradient-to-r ${status?.bg || 'from-primary to-accent'}`} />
            <CardContent className="p-5 space-y-4">
                <div className="flex items-start justify-between">
                    <div className="space-y-1 flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                            <span className="text-[10px] font-mono text-muted-foreground">{commessa.code}</span>
                            <Badge variant="outline" className={`text-[10px] ${status?.color}`}>
                                {status?.label}
                            </Badge>
                        </div>
                        <h3 className="text-sm font-semibold leading-tight group-hover:text-primary transition-colors truncate">{commessa.name}</h3>
                        <p className="text-xs text-muted-foreground">{commessa.clientName}</p>
                    </div>
                    <div className="flex flex-col items-end gap-1 flex-shrink-0">
                        {isOverBudget && (
                            <div className="p-1.5 rounded-lg bg-amber-50 text-amber-500">
                                <AlertTriangle className="h-4 w-4" />
                            </div>
                        )}
                        {daysLeft > 0 && daysLeft <= 30 && (
                            <span className="text-[10px] text-amber-600 font-medium">{daysLeft}g rimasti</span>
                        )}
                        {daysLeft < 0 && (
                            <span className="text-[10px] text-red-600 font-medium">Scaduta</span>
                        )}
                    </div>
                </div>

                <div className="space-y-2">
                    <div className="flex justify-between text-xs">
                        <span className="text-muted-foreground">Avanzamento</span>
                        <span className="font-semibold">{commessa.progress}%</span>
                    </div>
                    <Progress value={commessa.progress} className="h-1.5" />
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1 p-2 rounded-lg bg-secondary/50">
                        <div className="flex items-center gap-1">
                            <Clock className="h-3 w-3 text-muted-foreground" />
                            <span className="text-[10px] text-muted-foreground">Ore</span>
                        </div>
                        <p className="text-sm font-semibold">{commessa.hoursConsumed || 0}<span className="text-muted-foreground font-normal">/{commessa.budgetHours}</span></p>
                        <div className="w-full bg-secondary rounded-full h-1">
                            <div
                                className={`h-1 rounded-full transition-all ${isOverBudget ? 'bg-amber-500' : 'bg-primary'}`}
                                style={{ width: `${Math.min(hoursPercent, 100)}%` }}
                            />
                        </div>
                    </div>
                    <div className="space-y-1 p-2 rounded-lg bg-secondary/50">
                        <div className="flex items-center gap-1">
                            <Euro className="h-3 w-3 text-muted-foreground" />
                            <span className="text-[10px] text-muted-foreground">Budget</span>
                        </div>
                        <p className="text-sm font-semibold">€{(commessa.costConsumed || 0).toLocaleString('it-IT')}</p>
                        <div className="w-full bg-secondary rounded-full h-1">
                            <div
                                className="h-1 rounded-full bg-accent transition-all"
                                style={{ width: `${Math.min(costPercent, 100)}%` }}
                            />
                        </div>
                    </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-border">
                    <div className="flex items-center gap-2">
                        <div className="flex -space-x-2">
                            {commessaAssignments.slice(0, 3).map((asgn) => (
                                <Avatar key={asgn.id} className="h-6 w-6 border-2 border-card">
                                    <AvatarFallback className="text-[8px] bg-primary/10 text-primary">
                                        {asgn.user?.firstName?.[0]}{asgn.user?.lastName?.[0]}
                                    </AvatarFallback>
                                </Avatar>
                            ))}
                            {commessaAssignments.length > 3 && (
                                <div className="h-6 w-6 rounded-full bg-secondary flex items-center justify-center text-[8px] font-semibold border-2 border-card">
                                    +{commessaAssignments.length - 3}
                                </div>
                            )}
                        </div>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                            <TrendingUp className="h-3 w-3" />
                            {commessa.marginExpected}%
                        </span>
                        <span className="flex items-center gap-1">
                            🎫 {commessaTickets.length}
                        </span>
                        <ArrowUpRight className="h-3.5 w-3.5 text-primary opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}

// ──────────────── Riga Commessa ────────────────
function CommessaListRow({
    commessa,
    tickets,
    assignments,
    onClick,
}: {
    commessa: AppCommessa;
    tickets: AppTicket[];
    assignments: AppAssignment[];
    onClick: () => void;
}) {
    const hoursConsumed = commessa.hoursConsumed || 0;
    const hoursPercent = commessa.budgetHours > 0
        ? Math.round((hoursConsumed / commessa.budgetHours) * 100)
        : 0;
    const isOverBudget = hoursPercent > 85;
    const commessaTickets = tickets.filter(ticket => ticket.commessaId === commessa.id);
    const commessaAssignments = assignments.filter(assignment => assignment.commessaId === commessa.id);
    const status = statusConfig[commessa.status];

    const handleKeyDown = (event: React.KeyboardEvent<HTMLTableRowElement>) => {
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            onClick();
        }
    };

    return (
        <TableRow
            className="group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset"
            onClick={onClick}
            onKeyDown={handleKeyDown}
            tabIndex={0}
            role="link"
            aria-label={`Apri la commessa ${commessa.code} ${commessa.name}`}
        >
            <TableCell className="min-w-64 py-3">
                <div className="flex items-center gap-3">
                    <div className={`h-9 w-1 shrink-0 rounded-full bg-gradient-to-b ${status?.bg || 'from-primary to-accent'}`} />
                    <div className="min-w-0">
                        <p className="font-mono text-[10px] text-muted-foreground">{commessa.code}</p>
                        <p className="max-w-72 truncate font-medium transition-colors group-hover:text-primary">{commessa.name}</p>
                        <p className="max-w-72 truncate text-xs text-muted-foreground">{commessa.clientName}</p>
                    </div>
                </div>
            </TableCell>
            <TableCell>
                <Badge variant="outline" className={`text-[10px] ${status?.color}`}>
                    {status?.label}
                </Badge>
            </TableCell>
            <TableCell className="text-xs text-muted-foreground">
                <p>{format(new Date(commessa.startDate), 'dd/MM/yyyy')}</p>
                <p>{format(new Date(commessa.endDate), 'dd/MM/yyyy')}</p>
            </TableCell>
            <TableCell className="min-w-40">
                <div className="flex items-center justify-between gap-3 text-xs">
                    <span className="text-muted-foreground">Completata</span>
                    <span className="font-semibold">{commessa.progress}%</span>
                </div>
                <Progress value={commessa.progress} className="mt-1.5 h-1.5" />
            </TableCell>
            <TableCell>
                <div className="flex items-center gap-1.5">
                    {isOverBudget && <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />}
                    <span className="font-medium">{hoursConsumed.toLocaleString('it-IT')}</span>
                    <span className="text-muted-foreground">/ {commessa.budgetHours.toLocaleString('it-IT')} h</span>
                </div>
                <p className={`mt-0.5 text-[10px] ${isOverBudget ? 'text-amber-600' : 'text-muted-foreground'}`}>
                    {hoursPercent}% utilizzato
                </p>
            </TableCell>
            <TableCell>
                <p className="font-medium">€{(commessa.costConsumed || 0).toLocaleString('it-IT')}</p>
                <p className="text-[10px] text-muted-foreground">
                    su €{commessa.budgetEuro.toLocaleString('it-IT')} · margine {commessa.marginExpected}%
                </p>
            </TableCell>
            <TableCell>
                <div className="flex items-center justify-between gap-4">
                    <div className="flex -space-x-2">
                        {commessaAssignments.slice(0, 3).map(assignment => (
                            <Avatar key={assignment.id} className="h-6 w-6 border-2 border-card">
                                <AvatarFallback className="bg-primary/10 text-[8px] text-primary">
                                    {assignment.user?.firstName?.[0]}{assignment.user?.lastName?.[0]}
                                </AvatarFallback>
                            </Avatar>
                        ))}
                        {commessaAssignments.length > 3 && (
                            <div className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-card bg-secondary text-[8px] font-semibold">
                                +{commessaAssignments.length - 3}
                            </div>
                        )}
                        {commessaAssignments.length === 0 && (
                            <span className="text-xs text-muted-foreground">Nessuno</span>
                        )}
                    </div>
                    <span className="text-xs text-muted-foreground">🎫 {commessaTickets.length}</span>
                </div>
            </TableCell>
        </TableRow>
    );
}

// ──────────────── Gantt Row ────────────────
function GanttRow({ commessa, timelineStart, timelineEnd, onClick }: {
    commessa: AppCommessa;
    timelineStart: Date;
    timelineEnd: Date;
    onClick: () => void;
}) {
    const start = new Date(commessa.startDate);
    const end = new Date(commessa.endDate);
    const totalDays = (timelineEnd.getTime() - timelineStart.getTime()) / (1000 * 60 * 60 * 24);
    const startOffset = Math.max(0, (start.getTime() - timelineStart.getTime()) / (1000 * 60 * 60 * 24));
    const duration = Math.max(1, (end.getTime() - Math.max(start.getTime(), timelineStart.getTime())) / (1000 * 60 * 60 * 24));
    const leftPercent = (startOffset / totalDays) * 100;
    const widthPercent = Math.min((duration / totalDays) * 100, 100 - leftPercent);
    const status = statusConfig[commessa.status];

    const statusGradient: Record<string, string> = {
        active: 'from-primary/80 to-primary',
        completed: 'from-blue-500/80 to-blue-500',
        on_hold: 'from-amber-500/80 to-amber-500',
        cancelled: 'from-red-400/60 to-red-400',
    };

    return (
        <div
            className="flex items-center gap-4 py-2.5 px-3 hover:bg-secondary/30 rounded-lg transition-colors cursor-pointer group"
            onClick={onClick}
        >
            <div className="w-52 flex-shrink-0">
                <p className="text-sm font-medium truncate group-hover:text-primary transition-colors">{commessa.name}</p>
                <p className="text-[10px] text-muted-foreground">{commessa.clientName}</p>
            </div>
            <div className="flex-1 relative h-8 bg-secondary/50 rounded-md overflow-hidden">
                <div
                    className={`absolute top-1 h-6 rounded-md bg-gradient-to-r ${statusGradient[commessa.status] || statusGradient.active} flex items-center px-2 transition-all shadow-sm`}
                    style={{ left: `${leftPercent}%`, width: `${widthPercent}%`, minWidth: '40px' }}
                >
                    <span className="text-[9px] text-white font-medium truncate">{commessa.progress}%</span>
                </div>
            </div>
            <div className="w-24 flex-shrink-0 text-right">
                <Badge variant="outline" className={`text-[10px] ${status?.color}`}>{status?.label}</Badge>
            </div>
        </div>
    );
}

// ──────────────── New Commessa Dialog ────────────────
function NewCommessaDialog({
    open,
    onOpenChange,
    onCreated,
    teams,
    clients,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onCreated: () => void;
    teams: AppTeam[];
    clients: AppClient[];
}) {
    const [loading, setLoading] = useState(false);
    const [dateValidity, setDateValidity] = useState({ startDate: true, endDate: true });
    const [clientSelection, setClientSelection] = useState({ text: '', selectedId: null as string | null });
    const [teamSelection, setTeamSelection] = useState({ text: '', selectedId: null as string | null });
    const [form, setForm] = useState<CommessaInput>(() => ({
        name: '',
        clientId: '',
        description: '',
        publicDescription: '',
        budgetHours: 0,
        budgetEuro: 0,
        hourlyRate: 80,
        marginExpected: 30,
        startDate: format(new Date(), 'yyyy-MM-dd'),
        endDate: format(new Date(Date.now() + 90 * 24 * 60 * 60 * 1000), 'yyyy-MM-dd'),
        status: 'active',
        teamId: null,
        allowsTravel: false,
        billable: true,
    }));

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.name || !form.clientId) return;

        try {
            assertSmartFieldsValid({
                'Data inizio': dateValidity.startDate,
                'Data fine': dateValidity.endDate,
            });
            setLoading(true);
            await createCommessa(form);
            onCreated();
            onOpenChange(false);
            // Reset form
            setForm({
                name: '',
                clientId: '',
                description: '',
                publicDescription: '',
                budgetHours: 0,
                budgetEuro: 0,
                hourlyRate: 80,
                marginExpected: 30,
                startDate: format(new Date(), 'yyyy-MM-dd'),
                endDate: format(new Date(Date.now() + 90 * 24 * 60 * 60 * 1000), 'yyyy-MM-dd'),
                status: 'active',
                teamId: null,
                allowsTravel: false,
                billable: true,
            });
            setDateValidity({ startDate: true, endDate: true });
            setClientSelection({ text: '', selectedId: null });
            setTeamSelection({ text: '', selectedId: null });
        } catch (err) {
            console.error('Error creating commessa:', err);
        } finally {
            setLoading(false);
        }
    };

    const updateField = (field: keyof CommessaInput, value: unknown) => {
        setForm(prev => ({ ...prev, [field]: value }));
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <div className="p-2 rounded-lg bg-primary/10">
                            <Briefcase className="h-5 w-5 text-primary" />
                        </div>
                        Nuova Commessa
                    </DialogTitle>
                    <DialogDescription>
                        Inserisci i dati della nuova commessa. Il codice verrà generato automaticamente.
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-6 pt-2">
                    {/* General info */}
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="name">Nome Commessa *</Label>
                            <Input
                                id="name"
                                placeholder="Es. Portale E-commerce"
                                value={form.name}
                                onChange={e => updateField('name', e.target.value)}
                                required
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="clientSelect">Cliente *</Label>
                            <EntityAutocomplete
                                id="clientSelect"
                                value={clientSelection}
                                options={clients.filter(client => client.isActive).map(client => ({
                                    id: client.id,
                                    label: client.name,
                                    title: client.name,
                                    searchText: `${client.name} ${client.vatNumber ?? ''}`,
                                }))}
                                placeholder="Scrivi o seleziona il cliente"
                                required
                                invalid={Boolean(clientSelection.text && !clientSelection.selectedId)}
                                onChange={selection => {
                                    setClientSelection(selection);
                                    setTeamSelection({ text: '', selectedId: null });
                                    updateField('clientId', selection.selectedId || '');
                                    updateField('teamId', null);
                                }}
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4 rounded-lg border p-4">
                        <label className="flex items-center gap-3 text-sm">
                            <Checkbox
                                checked={form.billable}
                                onCheckedChange={checked => updateField('billable', checked === true)}
                            />
                            Fatturabile
                        </label>
                        <label className="flex items-center gap-3 text-sm">
                            <Checkbox
                                checked={form.allowsTravel}
                                onCheckedChange={checked => updateField('allowsTravel', checked === true)}
                            />
                            Prevede trasferte
                        </label>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="description">Descrizione</Label>
                        <Textarea
                            id="description"
                            placeholder="Breve descrizione del progetto..."
                            value={form.description}
                            onChange={e => updateField('description', e.target.value)}
                            rows={3}
                        />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="publicDescription">Descrizione visibile al cliente</Label>
                        <Textarea id="publicDescription" value={form.publicDescription ?? ''} rows={3}
                            placeholder="Descrivi il progetto con informazioni condivisibili"
                            onChange={event => updateField('publicDescription', event.target.value)} />
                    </div>

                    {/* Budget */}
                    <div className="space-y-3">
                        <h4 className="text-sm font-semibold flex items-center gap-2">
                            <Euro className="h-4 w-4 text-muted-foreground" />
                            Budget & Margini
                        </h4>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="budgetHours">Ore Budget</Label>
                                <Input
                                    id="budgetHours"
                                    type="number"
                                    min={0}
                                    step={0.5}
                                    value={form.budgetHours}
                                    onChange={e => updateField('budgetHours', Number(e.target.value))}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="budgetEuro">Budget (€)</Label>
                                <Input
                                    id="budgetEuro"
                                    type="number"
                                    min={0}
                                    step={100}
                                    value={form.budgetEuro}
                                    onChange={e => updateField('budgetEuro', Number(e.target.value))}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="hourlyRate">Tariffa Oraria (€)</Label>
                                <Input
                                    id="hourlyRate"
                                    type="number"
                                    min={0}
                                    step={5}
                                    value={form.hourlyRate}
                                    onChange={e => updateField('hourlyRate', Number(e.target.value))}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="marginExpected">Margine (%)</Label>
                                <Input
                                    id="marginExpected"
                                    type="number"
                                    min={0}
                                    max={100}
                                    step={1}
                                    value={form.marginExpected}
                                    onChange={e => updateField('marginExpected', Number(e.target.value))}
                                />
                            </div>
                        </div>
                    </div>

                    {/* Timeline */}
                    <div className="space-y-3">
                        <h4 className="text-sm font-semibold flex items-center gap-2">
                            <Calendar className="h-4 w-4 text-muted-foreground" />
                            Timeline
                        </h4>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="startDate">Data Inizio</Label>
                                <SmartDateInput
                                    id="startDate"
                                    value={form.startDate}
                                    required
                                    onValueChange={value => updateField('startDate', value)}
                                    onValidityChange={startDate => setDateValidity(previous => ({ ...previous, startDate }))}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="endDate">Data Fine</Label>
                                <SmartDateInput
                                    id="endDate"
                                    value={form.endDate}
                                    required
                                    onValueChange={value => updateField('endDate', value)}
                                    onValidityChange={endDate => setDateValidity(previous => ({ ...previous, endDate }))}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="team">Team</Label>
                                <EntityAutocomplete
                                    id="team"
                                    value={teamSelection}
                                    options={teams.map(team => ({
                                        id: team.id,
                                        label: team.name,
                                        title: team.name,
                                        description: team.description || undefined,
                                    }))}
                                    placeholder="Nessun team"
                                    invalid={Boolean(teamSelection.text && !teamSelection.selectedId)}
                                    onChange={selection => {
                                        setTeamSelection(selection);
                                        updateField('teamId', selection.selectedId);
                                    }}
                                />
                            </div>
                        </div>
                    </div>

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                            Annulla
                        </Button>
                        <Button type="submit" disabled={loading || !form.name || !form.clientId} className="gap-2">
                            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                            Crea Commessa
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

// ──────────────── Main Page ────────────────
function InternalCommessePage() {
    const router = useRouter();
    const { user } = useApp();
    const [search, setSearch] = useState('');
    const [now] = useState(() => Date.now());
    const [statusFilter, setStatusFilter] = useState<string>('all');
    const [view, setView] = useState<'list' | 'grid' | 'planning'>('list');
    const [loading, setLoading] = useState(true);
    const [commesse, setCommesse] = useState<AppCommessa[]>([]);
    const [tickets, setTickets] = useState<AppTicket[]>([]);
    const [assignments, setAssignments] = useState<AppAssignment[]>([]);
    const [teams, setTeams] = useState<AppTeam[]>([]);
    const [clients, setClients] = useState<AppClient[]>([]);
    const [createOpen, setCreateOpen] = useState(false);

    const loadData = useCallback(async (signal?: AbortSignal) => {
        try {
            setLoading(true);
            const [commData, ticketData, assignData, teamsData, clientsData] = await Promise.all([
                getCommesse(),
                getTickets(),
                getAllAssignments(),
                getTeams(),
                getClients(),
            ]);

            if (signal?.aborted) return;

            setCommesse(commData);
            setTickets(ticketData);
            setAssignments(assignData);
            setTeams(teamsData);
            setClients(clientsData);
        } catch (err) {
            if (err instanceof DOMException && err.name === 'AbortError') return;
            console.error('Error loading commesse:', err);
        } finally {
            if (!signal?.aborted) setLoading(false);
        }
    }, []);

    useEffect(() => {
        const controller = new AbortController();
        loadData(controller.signal);
        return () => controller.abort();
    }, [loadData]);

    const filtered = commesse.filter(c => {
        const matchSearch = c.name.toLowerCase().includes(search.toLowerCase()) ||
            c.clientName.toLowerCase().includes(search.toLowerCase()) ||
            c.code.toLowerCase().includes(search.toLowerCase());
        const matchStatus = statusFilter === 'all' || c.status === statusFilter;
        return matchSearch && matchStatus;
    });

    // ── KPI Calculations ──
    const activeCommesse = commesse.filter(c => c.status === 'active');
    const totalBudgetEuro = activeCommesse.reduce((s, c) => s + c.budgetEuro, 0);
    const totalConsumed = activeCommesse.reduce((s, c) => s + (c.costConsumed || 0), 0);
    const totalBudgetHours = activeCommesse.reduce((s, c) => s + c.budgetHours, 0);
    const totalConsumedHours = activeCommesse.reduce((s, c) => s + (c.hoursConsumed || 0), 0);
    const avgMargin = activeCommesse.length > 0
        ? Math.round(activeCommesse.reduce((s, c) => s + c.marginExpected, 0) / activeCommesse.length)
        : 0;
    const overBudgetCount = activeCommesse.filter(c =>
        c.hoursConsumed && c.budgetHours > 0 && (c.hoursConsumed / c.budgetHours) > 0.85
    ).length;

    // ── Dynamic Gantt timeline ──
    const allDates = commesse.flatMap(c => [new Date(c.startDate), new Date(c.endDate)]);
    const timelineStart = allDates.length > 0
        ? new Date(Math.min(...allDates.map(d => d.getTime())) - 30 * 24 * 60 * 60 * 1000)
        : new Date(now);
    const timelineEnd = allDates.length > 0
        ? new Date(Math.max(...allDates.map(d => d.getTime())) + 30 * 24 * 60 * 60 * 1000)
        : new Date(now + 365 * 24 * 60 * 60 * 1000);

    // Generate month labels for Gantt
    const ganttMonths: { label: string; percent: number }[] = [];
    const totalMs = timelineEnd.getTime() - timelineStart.getTime();
    const cursor = new Date(timelineStart);
    cursor.setDate(1);
    cursor.setMonth(cursor.getMonth() + 1);
    while (cursor.getTime() < timelineEnd.getTime()) {
        const pct = ((cursor.getTime() - timelineStart.getTime()) / totalMs) * 100;
        ganttMonths.push({
            label: format(cursor, 'MMM yy', { locale: it }),
            percent: pct,
        });
        cursor.setMonth(cursor.getMonth() + 1);
    }

    const canCreate = user?.role === 'admin' || user?.role === 'manager';

    if (loading) {
        return (
            <div>
                <TopBar title="Commesse" />
                <div className="flex items-center justify-center h-[60vh]">
                    <div className="flex flex-col items-center gap-3">
                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                        <p className="text-sm text-muted-foreground">Caricamento commesse...</p>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div>
            <TopBar title="Commesse" />
            <div className="p-6 space-y-6 animate-fade-in">

                {/* ── KPI Summary Cards ── */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                    <KPICard
                        title="Totale Commesse"
                        value={commesse.length}
                        icon={Briefcase}
                        iconColor="bg-gradient-to-br from-blue-500 to-blue-600"
                        subtitle={`${activeCommesse.length} attive`}
                    />
                    <KPICard
                        title="Budget Totale"
                        value={`€${totalBudgetEuro.toLocaleString('it-IT')}`}
                        icon={Euro}
                        iconColor="bg-gradient-to-br from-emerald-500 to-green-600"
                        subtitle={`€${totalConsumed.toLocaleString('it-IT')} consumato`}
                    />
                    <KPICard
                        title="Ore Totali"
                        value={`${totalConsumedHours}/${totalBudgetHours}`}
                        icon={Clock}
                        iconColor="bg-gradient-to-br from-violet-500 to-purple-600"
                        subtitle="ore consumate/budget"
                    />
                    <KPICard
                        title="Margine Medio"
                        value={`${avgMargin}%`}
                        icon={TrendingUp}
                        iconColor="bg-gradient-to-br from-amber-500 to-orange-500"
                        subtitle="sulle commesse attive"
                    />
                    <KPICard
                        title="Alert Budget"
                        value={overBudgetCount}
                        icon={Target}
                        iconColor={overBudgetCount > 0 ? 'bg-gradient-to-br from-red-500 to-rose-600' : 'bg-gradient-to-br from-gray-400 to-gray-500'}
                        subtitle={overBudgetCount > 0 ? 'sopra l\'85% del budget' : 'tutto nella norma'}
                    />
                </div>

                {/* ── Filters & Actions ── */}
                <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
                    <div className="flex gap-2 flex-1 w-full sm:w-auto flex-wrap">
                        <div className="relative flex-1 sm:max-w-xs">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="Cerca commesse..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="pl-9 h-9"
                                id="search-commesse"
                            />
                        </div>
                        <div className="flex gap-1">
                            {['all', 'active', 'completed', 'on_hold', 'cancelled'].map((status) => (
                                <Button
                                    key={status}
                                    variant={statusFilter === status ? 'default' : 'outline'}
                                    size="sm"
                                    className="h-9 text-xs"
                                    onClick={() => setStatusFilter(status)}
                                    id={`filter-${status}`}
                                >
                                    {status === 'all' ? 'Tutte' : statusConfig[status]?.label || status}
                                </Button>
                            ))}
                        </div>
                    </div>
                    <div className="flex gap-2">
                        <Tabs value={view} onValueChange={(v) => setView(v as 'list' | 'grid' | 'planning')}>
                            <TabsList className="h-9">
                                <TabsTrigger value="list" className="text-xs px-3" id="view-list">Lista</TabsTrigger>
                                <TabsTrigger value="grid" className="text-xs px-3" id="view-grid">Griglia</TabsTrigger>
                                <TabsTrigger value="planning" className="text-xs px-3" id="view-planning">Pianificazione</TabsTrigger>
                            </TabsList>
                        </Tabs>
                        {canCreate && (
                            <Button className="h-9 gap-2 text-xs" onClick={() => setCreateOpen(true)} id="btn-new-commessa">
                                <Plus className="h-3.5 w-3.5" />
                                Nuova Commessa
                            </Button>
                        )}
                    </div>
                </div>

                {/* ── List View ── */}
                {view === 'list' && (
                    <Card className="overflow-hidden">
                        <Table className="min-w-[1080px]">
                            <TableHeader className="bg-muted/40">
                                <TableRow className="hover:bg-muted/40">
                                    <TableHead>Commessa</TableHead>
                                    <TableHead>Stato</TableHead>
                                    <TableHead>Periodo</TableHead>
                                    <TableHead>Avanzamento</TableHead>
                                    <TableHead>Ore</TableHead>
                                    <TableHead>Budget</TableHead>
                                    <TableHead>Risorse / Ticket</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {filtered.length === 0 ? (
                                    <TableRow className="hover:bg-transparent">
                                        <TableCell colSpan={7} className="h-52 text-center">
                                            <Briefcase className="mx-auto mb-3 h-10 w-10 text-muted-foreground/30" />
                                            <p className="text-sm font-medium text-muted-foreground">Nessuna commessa trovata</p>
                                            <p className="mt-1 text-xs text-muted-foreground/60">
                                                Prova a cambiare i filtri o crea una nuova commessa
                                            </p>
                                            {canCreate && (
                                                <Button size="sm" className="mt-4 gap-2" onClick={() => setCreateOpen(true)}>
                                                    <Plus className="h-3.5 w-3.5" />
                                                    Crea Commessa
                                                </Button>
                                            )}
                                        </TableCell>
                                    </TableRow>
                                ) : filtered.map(commessa => (
                                    <CommessaListRow
                                        key={commessa.id}
                                        commessa={commessa}
                                        tickets={tickets}
                                        assignments={assignments}
                                        onClick={() => router.push(`/commesse/${commessa.id}`)}
                                    />
                                ))}
                            </TableBody>
                        </Table>
                    </Card>
                )}

                {/* ── Grid View ── */}
                {view === 'grid' && (
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                        {filtered.length === 0 ? (
                            <div className="col-span-3 flex flex-col items-center justify-center py-16 text-center">
                                <Briefcase className="h-12 w-12 text-muted-foreground/30 mb-4" />
                                <p className="text-sm font-medium text-muted-foreground">Nessuna commessa trovata</p>
                                <p className="text-xs text-muted-foreground/60 mt-1">
                                    Prova a cambiare i filtri o crea una nuova commessa
                                </p>
                                {canCreate && (
                                    <Button size="sm" className="mt-4 gap-2" onClick={() => setCreateOpen(true)}>
                                        <Plus className="h-3.5 w-3.5" />
                                        Crea Commessa
                                    </Button>
                                )}
                            </div>
                        ) : filtered.map(commessa => (
                            <CommessaCard
                                key={commessa.id}
                                commessa={commessa}
                                tickets={tickets}
                                assignments={assignments}
                                onClick={() => router.push(`/commesse/${commessa.id}`)}
                            />
                        ))}
                    </div>
                )}

                {/* ── Planning / Gantt View ── */}
                {view === 'planning' && (
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-base flex items-center gap-2">
                                <Calendar className="h-4 w-4" />
                                Pianificazione Commesse
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            {/* Month headers */}
                            <div className="flex items-center gap-4 mb-2 pl-56">
                                <div className="flex-1 relative h-6">
                                    {ganttMonths.map((m, i) => (
                                        <div
                                            key={`${m.label}-${i}`}
                                            className="absolute text-[10px] text-muted-foreground font-medium -translate-x-1/2"
                                            style={{ left: `${m.percent}%` }}
                                        >
                                            {m.label}
                                        </div>
                                    ))}
                                </div>
                                <div className="w-24" />
                            </div>
                            <div className="space-y-1">
                                {filtered.length === 0 ? (
                                    <p className="text-sm text-muted-foreground text-center py-8">Nessuna commessa trovata</p>
                                ) : filtered.map(commessa => (
                                    <GanttRow
                                        key={commessa.id}
                                        commessa={commessa}
                                        timelineStart={timelineStart}
                                        timelineEnd={timelineEnd}
                                        onClick={() => router.push(`/commesse/${commessa.id}`)}
                                    />
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                )}
            </div>

            {/* ── Create Dialog ── */}
            <NewCommessaDialog
                open={createOpen}
                onOpenChange={setCreateOpen}
                onCreated={loadData}
                teams={teams}
                clients={clients}
            />
        </div>
    );
}

export default function CommessePage() {
    const { user } = useApp();
    if (!user) return null;
    return user.role === 'client' || user.role === 'client_admin'
        ? <ClientCommessePage /> : <InternalCommessePage />;
}
