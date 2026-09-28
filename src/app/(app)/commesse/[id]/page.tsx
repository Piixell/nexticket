'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import TopBar from '@/components/layout/topbar';
import { useApp } from '@/lib/context';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { EntityAutocomplete } from '@/components/ui/entity-autocomplete';
import { SmartDateInput } from '@/components/ui/smart-date-input';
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
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import {
    ArrowLeft,
    Briefcase,
    Calendar,
    Clock,
    Euro,
    AlertTriangle,
    Plus,
    Trash2,
    Edit3,
    Loader2,
    Ticket,
    Users,
    BarChart3,
    Target,
    CheckCircle2,
    XCircle,
    PauseCircle,
    Save,
} from 'lucide-react';
import {
    getCommessaById,
    getAssignmentsByCommessa,
    getTicketsByCommessa,
    getTimesheetByCommessa,
    updateCommessa,
    deleteCommessa,
    createAssignment,
    deleteAssignment,
    getCommessaTasks,
    setPublicReferent,
    type AppCommessa,
    type AppAssignment,
    type CommessaInput,
    type AssignmentInput,
    getProfiles,
    getTeams, type AppTeam,
    getClients, type AppClient,
} from '@/lib/api';
import type { AppUser } from '@/lib/api';
import { assertSmartFieldsValid } from '@/lib/forms/smart-date-time';
import { format } from 'date-fns';
import { it } from 'date-fns/locale';
import { toast } from 'sonner';
import { ClientCommessaDetail } from '@/components/commesse/client-commessa-detail';
import { TaskPanel } from '@/components/commesse/task-panel';
import { taskIdFromSearch } from '@/lib/commesse/task-domain';

const statusConfig: Record<string, { label: string; color: string; icon: React.ElementType }> = {
    active: { label: 'Attiva', color: 'bg-emerald-500/10 text-emerald-600 border-emerald-200', icon: CheckCircle2 },
    completed: { label: 'Completata', color: 'bg-blue-500/10 text-blue-600 border-blue-200', icon: CheckCircle2 },
    on_hold: { label: 'In Pausa', color: 'bg-amber-500/10 text-amber-600 border-amber-200', icon: PauseCircle },
    cancelled: { label: 'Annullata', color: 'bg-red-500/10 text-red-600 border-red-200', icon: XCircle },
};

const ticketStatusConfig: Record<string, { label: string; color: string }> = {
    open: { label: 'Aperto', color: 'bg-blue-500/10 text-blue-600 border-blue-200' },
    in_progress: { label: 'In Corso', color: 'bg-amber-500/10 text-amber-600 border-amber-200' },
    waiting: { label: 'In Attesa', color: 'bg-purple-500/10 text-purple-600 border-purple-200' },
    closed: { label: 'Chiuso', color: 'bg-emerald-500/10 text-emerald-600 border-emerald-200' },
};

const priorityConfig: Record<string, { label: string; color: string }> = {
    low: { label: 'Bassa', color: 'bg-gray-100 text-gray-600' },
    medium: { label: 'Media', color: 'bg-blue-100 text-blue-700' },
    high: { label: 'Alta', color: 'bg-orange-100 text-orange-700' },
    critical: { label: 'Critica', color: 'bg-red-100 text-red-700' },
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type TimesheetRow = any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type TicketRow = any;

function InternalCommessaDetailPage() {
    const params = useParams();
    const searchParams = useSearchParams();
    const router = useRouter();
    const { user } = useApp();
    const commessaId = params.id as string;
    const [now] = useState(() => Date.now());

    const [loading, setLoading] = useState(true);
    const [commessa, setCommessa] = useState<AppCommessa | null>(null);
    const [assignments, setAssignments] = useState<AppAssignment[]>([]);
    const [tickets, setTickets] = useState<TicketRow[]>([]);
    const [timesheetEntries, setTimesheetEntries] = useState<TimesheetRow[]>([]);
    const [allUsers, setAllUsers] = useState<AppUser[]>([]);
    const [teams, setTeams] = useState<AppTeam[]>([]);
    const [clients, setClients] = useState<AppClient[]>([]);

    const [editMode, setEditMode] = useState(false);
    const [editForm, setEditForm] = useState<Partial<CommessaInput>>({});
    const [dateValidity, setDateValidity] = useState({ startDate: true, endDate: true });
    const [editClientSelection, setEditClientSelection] = useState({ text: '', selectedId: null as string | null });
    const [editTeamSelection, setEditTeamSelection] = useState({ text: '', selectedId: null as string | null });
    const [saving, setSaving] = useState(false);
    const [addMemberOpen, setAddMemberOpen] = useState(false);
    const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
    const [taskCount, setTaskCount] = useState(0);
    const [activeTab, setActiveTab] = useState('overview');

    const canEdit = user?.role === 'admin' || user?.role === 'manager';

    const loadData = useCallback(async () => {
        try {
            setLoading(true);
            const [commData, assignData, ticketData, tsData, usersData, teamsData, clientsData, taskData] = await Promise.all([
                getCommessaById(commessaId),
                getAssignmentsByCommessa(commessaId),
                getTicketsByCommessa(commessaId),
                getTimesheetByCommessa(commessaId),
                getProfiles(),
                getTeams(),
                getClients(),
                getCommessaTasks(commessaId),
            ]);
            setCommessa(commData);
            setAssignments(assignData);
            setTickets(ticketData);
            setTimesheetEntries(tsData);
            setAllUsers(usersData);
            setTeams(teamsData);
            setClients(clientsData);
            setTaskCount(taskData.length);
        } catch (err) {
            console.error('Error loading commessa:', err);
        } finally {
            setLoading(false);
        }
    }, [commessaId]);

    useEffect(() => { loadData(); }, [loadData]);
    useEffect(() => {
        if (taskIdFromSearch(searchParams.toString())) setActiveTab('tasks');
    }, [searchParams, commessaId]);

    // ── Edit Functions ──
    const startEdit = () => {
        if (!commessa) return;
        setEditForm({
            name: commessa.name,
            clientId: commessa.clientId || '',
            description: commessa.description || '',
            publicDescription: commessa.publicDescription || '',
            budgetHours: commessa.budgetHours,
            budgetEuro: commessa.budgetEuro,
            hourlyRate: commessa.hourlyRate,
            marginExpected: commessa.marginExpected,
            startDate: commessa.startDate,
            endDate: commessa.endDate,
            status: commessa.status,
            ...(taskCount === 0 ? { progress: commessa.progress } : {}),
            teamId: commessa.teamId,
            allowsTravel: commessa.allowsTravel,
            billable: commessa.billable,
        });
        setDateValidity({ startDate: true, endDate: true });
        setEditClientSelection({ text: commessa.clientName || '', selectedId: commessa.clientId || null });
        const selectedTeam = teams.find(team => team.id === commessa.teamId);
        setEditTeamSelection({ text: selectedTeam?.name || '', selectedId: selectedTeam?.id || null });
        setEditMode(true);
    };

    const saveEdit = async () => {
        if (!commessa) return;
        try {
            assertSmartFieldsValid({
                'Data inizio': dateValidity.startDate,
                'Data fine': dateValidity.endDate,
            });
            setSaving(true);
            const { progress: manualProgress, ...otherFields } = editForm;
            const updated = await updateCommessa(commessa.id,
                taskCount > 0 ? otherFields : { ...otherFields, progress: manualProgress });
            setCommessa(prev => prev ? { ...prev, ...updated } : updated);
            setEditMode(false);
        } catch (err) {
            console.error('Error updating commessa:', err);
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async () => {
        if (!commessa) return;
        try {
            await deleteCommessa(commessa.id);
            router.push('/commesse');
        } catch (err) {
            console.error('Error deleting commessa:', err);
        }
    };

    const handleAddMember = async (userId: string, role: string) => {
        if (!commessa) return;
        try {
            const input: AssignmentInput = {
                userId,
                commessaId: commessa.id,
                role,
                startDate: commessa.startDate,
                endDate: commessa.endDate,
            };
            await createAssignment(input);
            await loadData();
            setAddMemberOpen(false);
        } catch (err) {
            console.error('Error adding member:', err);
        }
    };

    const handleRemoveMember = async (assignmentId: string) => {
        try {
            await deleteAssignment(assignmentId);
            setAssignments(prev => prev.filter(a => a.id !== assignmentId));
        } catch (err) {
            console.error('Error removing member:', err);
        }
    };

    const handlePublicReferent = async (assignmentId: string, enabled: boolean) => {
        try {
            const updated = await setPublicReferent(assignmentId, enabled);
            setAssignments(previous => previous.map(item => item.id === assignmentId ? updated : item));
        } catch (err) {
            toast.error(err instanceof Error ? err.message : 'Impossibile modificare il referente');
        }
    };

    const refreshPlanProgress = async () => {
        const [updated, tasks] = await Promise.all([
            getCommessaById(commessaId), getCommessaTasks(commessaId),
        ]);
        setCommessa(updated);
        setTaskCount(tasks.length);
    };

    const handleStatusChange = async (status: AppCommessa['status']) => {
        if (!commessa) return;
        try {
            const updated = await updateCommessa(commessa.id, { status });
            setCommessa(prev => prev ? { ...prev, ...updated } : updated);
        } catch (err) {
            console.error('Error changing status:', err);
        }
    };

    if (loading) {
        return (
            <div>
                <TopBar title="Dettaglio Commessa" />
                <div className="flex items-center justify-center h-[60vh]">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                </div>
            </div>
        );
    }

    if (!commessa) {
        return (
            <div>
                <TopBar title="Commessa non trovata" />
                <div className="flex flex-col items-center justify-center h-[60vh] gap-4">
                    <Briefcase className="h-16 w-16 text-muted-foreground/30" />
                    <p className="text-lg font-medium text-muted-foreground">Commessa non trovata</p>
                    <Button variant="outline" onClick={() => router.push('/commesse')} className="gap-2">
                        <ArrowLeft className="h-4 w-4" />
                        Torna alle Commesse
                    </Button>
                </div>
            </div>
        );
    }

    const hoursPercent = commessa.hoursConsumed && commessa.budgetHours > 0
        ? Math.round((commessa.hoursConsumed / commessa.budgetHours) * 100)
        : 0;
    const costPercent = commessa.costConsumed && commessa.budgetEuro > 0
        ? Math.round((commessa.costConsumed / commessa.budgetEuro) * 100)
        : 0;
    const isOverBudget = hoursPercent > 85;

    const openTickets = tickets.filter((t: TicketRow) => t.status !== 'closed').length;
    const totalHoursLogged = timesheetEntries.reduce((s: number, e: TimesheetRow) => s + e.hours, 0);

    const daysLeft = Math.ceil(
        (new Date(commessa.endDate).getTime() - now) / (1000 * 60 * 60 * 24)
    );
    const totalDays = Math.ceil(
        (new Date(commessa.endDate).getTime() - new Date(commessa.startDate).getTime()) / (1000 * 60 * 60 * 24)
    );
    const daysElapsed = totalDays - Math.max(0, daysLeft);
    const timePercent = totalDays > 0 ? Math.round((daysElapsed / totalDays) * 100) : 0;

    const status = statusConfig[commessa.status];
    const StatusIcon = status?.icon || CheckCircle2;

    // Available users (not already assigned)
    const assignedUserIds = new Set(assignments.map(a => a.userId));
    const availableUsers = allUsers.filter(u => !assignedUserIds.has(u.id) && u.role !== 'client');

    return (
        <div>
            <TopBar title="Dettaglio Commessa" />
            <div className="p-6 space-y-6 animate-fade-in">

                {/* ── Header ── */}
                <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-4">
                        <Button
                            variant="outline"
                            size="icon"
                            className="h-9 w-9 flex-shrink-0 mt-1"
                            onClick={() => router.push('/commesse')}
                        >
                            <ArrowLeft className="h-4 w-4" />
                        </Button>
                        <div>
                            <div className="flex items-center gap-2 mb-1">
                                <span className="text-xs font-mono text-muted-foreground">{commessa.code}</span>
                                <Badge variant="outline" className={`text-xs ${status?.color}`}>
                                    <StatusIcon className="h-3 w-3 mr-1" />
                                    {status?.label}
                                </Badge>
                                {isOverBudget && (
                                    <Badge variant="outline" className="text-xs bg-amber-500/10 text-amber-600 border-amber-200">
                                        <AlertTriangle className="h-3 w-3 mr-1" />
                                        Budget Alert
                                    </Badge>
                                )}
                            </div>
                            {editMode ? (
                                <Input
                                    className="text-xl font-bold h-auto py-1 px-2 -ml-2"
                                    value={editForm.name}
                                    onChange={e => setEditForm(p => ({ ...p, name: e.target.value }))}
                                />
                            ) : (
                                <h1 className="text-xl font-bold">{commessa.name}</h1>
                            )}
                            {editMode ? (
                                <div className="mt-2 space-y-2">
                                    <EntityAutocomplete
                                        id="commessa-edit-client"
                                        className="min-w-64"
                                        inputClassName="h-8"
                                        value={editClientSelection}
                                        options={clients.filter(client => client.isActive).map(client => ({
                                            id: client.id,
                                            label: client.name,
                                            title: client.name,
                                            searchText: `${client.name} ${client.vatNumber ?? ''}`,
                                        }))}
                                        placeholder="Scrivi o seleziona il cliente"
                                        required
                                        invalid={Boolean(editClientSelection.text && !editClientSelection.selectedId)}
                                        onChange={selection => {
                                            setEditClientSelection(selection);
                                            setEditTeamSelection({ text: '', selectedId: null });
                                            setEditForm(previous => ({
                                                ...previous,
                                                clientId: selection.selectedId || '',
                                                teamId: null,
                                            }));
                                        }}
                                    />
                                    <div className="flex gap-4 text-xs">
                                        <label className="flex items-center gap-2">
                                            <Checkbox
                                                checked={editForm.billable === true}
                                                onCheckedChange={checked => setEditForm(p => ({ ...p, billable: checked === true }))}
                                            />
                                            Fatturabile
                                        </label>
                                        <label className="flex items-center gap-2">
                                            <Checkbox
                                                checked={editForm.allowsTravel === true}
                                                onCheckedChange={checked => setEditForm(p => ({ ...p, allowsTravel: checked === true }))}
                                            />
                                            Prevede trasferte
                                        </label>
                                    </div>
                                </div>
                            ) : (
                                <div className="mt-0.5 flex items-center gap-2">
                                    <p className="text-sm text-muted-foreground">{commessa.clientName}</p>
                                    <Badge variant="secondary" className="text-[10px]">
                                        {commessa.billable ? 'Fatturabile' : 'Non fatturabile'}
                                    </Badge>
                                    {commessa.allowsTravel && (
                                        <Badge variant="secondary" className="text-[10px]">Trasferte</Badge>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>

                    {canEdit && (
                        <div className="flex gap-2">
                            {editMode ? (
                                <>
                                    <Button variant="outline" size="sm" onClick={() => setEditMode(false)}>
                                        Annulla
                                    </Button>
                                    <Button size="sm" className="gap-2" onClick={saveEdit} disabled={saving}>
                                        {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                                        <Save className="h-3.5 w-3.5" />
                                        Salva
                                    </Button>
                                </>
                            ) : (
                                <>
                                    {/* Quick status change */}
                                    <Select value={commessa.status} onValueChange={(v) => handleStatusChange(v as AppCommessa['status'])}>
                                        <SelectTrigger className="h-9 w-[140px] text-xs">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="active">✅ Attiva</SelectItem>
                                            <SelectItem value="on_hold">⏸ In Pausa</SelectItem>
                                            <SelectItem value="completed">🏁 Completata</SelectItem>
                                            <SelectItem value="cancelled">❌ Annullata</SelectItem>
                                        </SelectContent>
                                    </Select>
                                    <Button variant="outline" size="sm" className="gap-2" onClick={startEdit}>
                                        <Edit3 className="h-3.5 w-3.5" />
                                        Modifica
                                    </Button>
                                    {user?.role === 'admin' && (
                                        <Button variant="destructive" size="sm" className="gap-2" onClick={() => setDeleteConfirmOpen(true)}>
                                            <Trash2 className="h-3.5 w-3.5" />
                                        </Button>
                                    )}
                                </>
                            )}
                        </div>
                    )}
                </div>

                {/* ── Overview Cards ── */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    {/* Progress */}
                    <Card>
                        <CardContent className="p-4 space-y-3">
                            <div className="flex items-center justify-between">
                                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Avanzamento</p>
                                <Target className="h-4 w-4 text-primary" />
                            </div>
                            <div className="flex items-baseline gap-2">
                                {editMode && taskCount === 0 ? (
                                    <Input
                                        type="number"
                                        min={0}
                                        max={100}
                                        className="w-20 h-8 text-lg font-bold"
                                        value={editForm.progress}
                                        onChange={e => setEditForm(p => ({ ...p, progress: Number(e.target.value) }))}
                                    />
                                ) : (
                                    <span className="text-2xl font-bold">{commessa.progress}%</span>
                                )}
                            </div>
                            <Progress value={editMode && taskCount === 0 ? (editForm.progress || 0) : commessa.progress} className="h-2" />
                            {taskCount > 0 && <p className="text-xs text-muted-foreground">Calcolato dalla media delle Task attive.</p>}
                        </CardContent>
                    </Card>

                    {/* Hours */}
                    <Card>
                        <CardContent className="p-4 space-y-3">
                            <div className="flex items-center justify-between">
                                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Ore</p>
                                <Clock className={`h-4 w-4 ${isOverBudget ? 'text-amber-500' : 'text-emerald-500'}`} />
                            </div>
                            <p className="text-2xl font-bold">
                                {commessa.hoursConsumed || 0}
                                <span className="text-sm text-muted-foreground font-normal">/{commessa.budgetHours}h</span>
                            </p>
                            <div className="w-full bg-secondary rounded-full h-2">
                                <div
                                    className={`h-2 rounded-full transition-all ${isOverBudget ? 'bg-amber-500' : 'bg-primary'}`}
                                    style={{ width: `${Math.min(hoursPercent, 100)}%` }}
                                />
                            </div>
                            <p className="text-[10px] text-muted-foreground">{hoursPercent}% utilizzato</p>
                        </CardContent>
                    </Card>

                    {/* Budget */}
                    <Card>
                        <CardContent className="p-4 space-y-3">
                            <div className="flex items-center justify-between">
                                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Budget</p>
                                <Euro className="h-4 w-4 text-accent" />
                            </div>
                            <p className="text-2xl font-bold">
                                €{(commessa.costConsumed || 0).toLocaleString('it-IT')}
                            </p>
                            <div className="w-full bg-secondary rounded-full h-2">
                                <div
                                    className="h-2 rounded-full bg-accent transition-all"
                                    style={{ width: `${Math.min(costPercent, 100)}%` }}
                                />
                            </div>
                            <p className="text-[10px] text-muted-foreground">
                                di €{commessa.budgetEuro.toLocaleString('it-IT')} ({costPercent}%)
                            </p>
                        </CardContent>
                    </Card>

                    {/* Timeline */}
                    <Card>
                        <CardContent className="p-4 space-y-3">
                            <div className="flex items-center justify-between">
                                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Timeline</p>
                                <Calendar className={`h-4 w-4 ${daysLeft < 0 ? 'text-red-500' : daysLeft <= 30 ? 'text-amber-500' : 'text-blue-500'}`} />
                            </div>
                            <p className="text-2xl font-bold">
                                {daysLeft > 0 ? daysLeft : 0}
                                <span className="text-sm text-muted-foreground font-normal"> giorni rimasti</span>
                            </p>
                            <div className="w-full bg-secondary rounded-full h-2">
                                <div
                                    className={`h-2 rounded-full transition-all ${daysLeft < 0 ? 'bg-red-500' : 'bg-blue-500'}`}
                                    style={{ width: `${Math.min(timePercent, 100)}%` }}
                                />
                            </div>
                            <p className="text-[10px] text-muted-foreground">
                                {format(new Date(commessa.startDate), 'dd MMM', { locale: it })} → {format(new Date(commessa.endDate), 'dd MMM yyyy', { locale: it })}
                            </p>
                        </CardContent>
                    </Card>
                </div>

                {/* ── Tabs ── */}
                <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
                    <div className="min-w-0 max-w-full overflow-x-auto">
                        <TabsList className="justify-start align-top">
                            <TabsTrigger value="overview" className="gap-2 text-xs">
                                <BarChart3 className="h-3.5 w-3.5" />
                                Overview
                            </TabsTrigger>
                            <TabsTrigger value="tickets" className="gap-2 text-xs">
                                <Ticket className="h-3.5 w-3.5" />
                                Ticket ({tickets.length})
                            </TabsTrigger>
                            <TabsTrigger value="team" className="gap-2 text-xs">
                                <Users className="h-3.5 w-3.5" />
                                Risorse ({assignments.length})
                            </TabsTrigger>
                            <TabsTrigger value="timesheet" className="gap-2 text-xs">
                                <Clock className="h-3.5 w-3.5" />
                                Timesheet ({timesheetEntries.length})
                            </TabsTrigger>
                            <TabsTrigger value="tasks" className="gap-2 text-xs">
                                <Target className="h-3.5 w-3.5" />
                                Task ({taskCount})
                            </TabsTrigger>
                        </TabsList>
                    </div>

                    {/* ── Overview Tab ── */}
                    <TabsContent value="overview" className="space-y-6">
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                            {/* Description & Details */}
                            <Card className="lg:col-span-2">
                                <CardHeader>
                                    <CardTitle className="text-base">Dettagli Commessa</CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    {editMode ? (
                                        <div className="space-y-4">
                                            <div className="space-y-2">
                                                <Label>Descrizione</Label>
                                                <Textarea
                                                    value={editForm.description || ''}
                                                    onChange={e => setEditForm(p => ({ ...p, description: e.target.value }))}
                                                    rows={4}
                                                />
                                            </div>
                                            <div className="space-y-2">
                                                <Label>Descrizione visibile al cliente</Label>
                                                <Textarea value={editForm.publicDescription ?? ''} rows={3}
                                                    onChange={event => setEditForm(previous => ({ ...previous, publicDescription: event.target.value }))} />
                                            </div>
                                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                                                <div className="space-y-2">
                                                    <Label>Ore Budget</Label>
                                                    <Input
                                                        type="number"
                                                        value={editForm.budgetHours}
                                                        onChange={e => setEditForm(p => ({ ...p, budgetHours: Number(e.target.value) }))}
                                                    />
                                                </div>
                                                <div className="space-y-2">
                                                    <Label>Budget (€)</Label>
                                                    <Input
                                                        type="number"
                                                        value={editForm.budgetEuro}
                                                        onChange={e => setEditForm(p => ({ ...p, budgetEuro: Number(e.target.value) }))}
                                                    />
                                                </div>
                                                <div className="space-y-2">
                                                    <Label>Tariffa Oraria (€)</Label>
                                                    <Input
                                                        type="number"
                                                        value={editForm.hourlyRate}
                                                        onChange={e => setEditForm(p => ({ ...p, hourlyRate: Number(e.target.value) }))}
                                                    />
                                                </div>
                                                <div className="space-y-2">
                                                    <Label>Margine (%)</Label>
                                                    <Input
                                                        type="number"
                                                        value={editForm.marginExpected}
                                                        onChange={e => setEditForm(p => ({ ...p, marginExpected: Number(e.target.value) }))}
                                                    />
                                                </div>
                                            </div>
                                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                                                <div className="space-y-2">
                                                    <Label>Data Inizio</Label>
                                                    <SmartDateInput
                                                        value={editForm.startDate || ''}
                                                        required
                                                        onValueChange={startDate => setEditForm(previous => ({ ...previous, startDate }))}
                                                        onValidityChange={startDate => setDateValidity(previous => ({ ...previous, startDate }))}
                                                    />
                                                </div>
                                                <div className="space-y-2">
                                                    <Label>Data Fine</Label>
                                                    <SmartDateInput
                                                        value={editForm.endDate || ''}
                                                        required
                                                        onValueChange={endDate => setEditForm(previous => ({ ...previous, endDate }))}
                                                        onValidityChange={endDate => setDateValidity(previous => ({ ...previous, endDate }))}
                                                    />
                                                </div>
                                                <div className="space-y-2">
                                                    <Label>Team</Label>
                                                    <EntityAutocomplete
                                                        id="commessa-edit-team"
                                                        value={editTeamSelection}
                                                        options={teams.map(team => ({
                                                            id: team.id,
                                                            label: team.name,
                                                            title: team.name,
                                                            description: team.description || undefined,
                                                        }))}
                                                        placeholder="Nessun team"
                                                        invalid={Boolean(editTeamSelection.text && !editTeamSelection.selectedId)}
                                                        onChange={selection => {
                                                            setEditTeamSelection(selection);
                                                            setEditForm(previous => ({ ...previous, teamId: selection.selectedId }));
                                                        }}
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    ) : (
                                        <>
                                            {commessa.description && (
                                                <p className="text-sm text-muted-foreground leading-relaxed">
                                                    {commessa.description}
                                                </p>
                                            )}
                                            {!commessa.description && (
                                                <p className="text-sm text-muted-foreground/50 italic">Nessuna descrizione</p>
                                            )}
                                            <div className="rounded-lg border p-3">
                                                <p className="text-xs font-medium text-muted-foreground">Descrizione visibile al cliente</p>
                                                <p className="mt-1 whitespace-pre-wrap text-sm">{commessa.publicDescription || 'Nessuna descrizione condivisa'}</p>
                                            </div>
                                            <Separator />
                                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-y-4 gap-x-6 text-sm">
                                                <div>
                                                    <p className="text-xs text-muted-foreground">Tariffa Oraria</p>
                                                    <p className="font-semibold">€{commessa.hourlyRate}/h</p>
                                                </div>
                                                <div>
                                                    <p className="text-xs text-muted-foreground">Margine Previsto</p>
                                                    <p className="font-semibold">{commessa.marginExpected}%</p>
                                                </div>
                                                <div>
                                                    <p className="text-xs text-muted-foreground">Team</p>
                                                    <p className="font-semibold">
                                                        {teams.find(t => t.id === commessa.teamId)?.name || '—'}
                                                    </p>
                                                </div>
                                                <div>
                                                    <p className="text-xs text-muted-foreground">Data Inizio</p>
                                                    <p className="font-semibold">{format(new Date(commessa.startDate), 'dd MMMM yyyy', { locale: it })}</p>
                                                </div>
                                                <div>
                                                    <p className="text-xs text-muted-foreground">Data Fine</p>
                                                    <p className="font-semibold">{format(new Date(commessa.endDate), 'dd MMMM yyyy', { locale: it })}</p>
                                                </div>
                                                <div>
                                                    <p className="text-xs text-muted-foreground">Creata il</p>
                                                    <p className="font-semibold">{format(new Date(commessa.createdAt), 'dd MMM yyyy', { locale: it })}</p>
                                                </div>
                                            </div>
                                        </>
                                    )}
                                </CardContent>
                            </Card>

                            {/* Quick Stats */}
                            <div className="space-y-4">
                                <Card>
                                    <CardHeader className="pb-2">
                                        <CardTitle className="text-sm">Riepilogo Rapido</CardTitle>
                                    </CardHeader>
                                    <CardContent className="space-y-4">
                                        <div className="flex justify-between items-center">
                                            <span className="text-sm text-muted-foreground">Ticket aperti</span>
                                            <Badge variant="outline">{openTickets}</Badge>
                                        </div>
                                        <div className="flex justify-between items-center">
                                            <span className="text-sm text-muted-foreground">Ticket totali</span>
                                            <Badge variant="outline">{tickets.length}</Badge>
                                        </div>
                                        <div className="flex justify-between items-center">
                                            <span className="text-sm text-muted-foreground">Risorse assegnate</span>
                                            <Badge variant="outline">{assignments.length}</Badge>
                                        </div>
                                        <div className="flex justify-between items-center">
                                            <span className="text-sm text-muted-foreground">Ore registrate</span>
                                            <Badge variant="outline">{totalHoursLogged}h</Badge>
                                        </div>
                                        <Separator />
                                        <div className="flex justify-between items-center">
                                            <span className="text-sm text-muted-foreground">Costo/Ora effettivo</span>
                                            <span className="text-sm font-semibold">
                                                €{totalHoursLogged > 0 ? Math.round((commessa.costConsumed || 0) / totalHoursLogged) : 0}/h
                                            </span>
                                        </div>
                                        <div className="flex justify-between items-center">
                                            <span className="text-sm text-muted-foreground">Budget rimanente</span>
                                            <span className={`text-sm font-semibold ${(commessa.budgetEuro - (commessa.costConsumed || 0)) < 0 ? 'text-red-600' : 'text-emerald-600'}`}>
                                                €{(commessa.budgetEuro - (commessa.costConsumed || 0)).toLocaleString('it-IT')}
                                            </span>
                                        </div>
                                    </CardContent>
                                </Card>
                            </div>
                        </div>
                    </TabsContent>

                    {/* ── Tickets Tab ── */}
                    <TabsContent value="tickets" className="space-y-4">
                        <Card>
                            <CardHeader className="pb-3">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <CardTitle className="text-base">Ticket</CardTitle>
                                        <CardDescription>{openTickets} aperti su {tickets.length} totali</CardDescription>
                                    </div>
                                    <Button size="sm" className="gap-2" onClick={() => router.push('/tickets')}>
                                        <Plus className="h-3.5 w-3.5" />
                                        Vai ai Ticket
                                    </Button>
                                </div>
                            </CardHeader>
                            <CardContent>
                                {tickets.length === 0 ? (
                                    <div className="text-center py-8">
                                        <Ticket className="h-10 w-10 text-muted-foreground/30 mx-auto mb-3" />
                                        <p className="text-sm text-muted-foreground">Nessun ticket per questa commessa</p>
                                    </div>
                                ) : (
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead className="w-[100px]">Codice</TableHead>
                                                <TableHead>Titolo</TableHead>
                                                <TableHead className="w-[100px]">Stato</TableHead>
                                                <TableHead className="w-[100px]">Priorità</TableHead>
                                                <TableHead className="w-[100px]">Assegnato a</TableHead>
                                                <TableHead className="w-[80px] text-right">Ore</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {tickets.map((ticket: TicketRow) => (
                                                <TableRow key={ticket.id} className="cursor-pointer hover:bg-secondary/50">
                                                    <TableCell className="font-mono text-xs text-muted-foreground">{ticket.code}</TableCell>
                                                    <TableCell className="font-medium text-sm">{ticket.title}</TableCell>
                                                    <TableCell>
                                                        <Badge variant="outline" className={`text-[10px] ${ticketStatusConfig[ticket.status]?.color}`}>
                                                            {ticketStatusConfig[ticket.status]?.label}
                                                        </Badge>
                                                    </TableCell>
                                                    <TableCell>
                                                        <Badge variant="secondary" className={`text-[10px] ${priorityConfig[ticket.priority]?.color}`}>
                                                            {priorityConfig[ticket.priority]?.label}
                                                        </Badge>
                                                    </TableCell>
                                                    <TableCell>
                                                        {ticket.assigneeFirstName ? (
                                                            <div className="flex items-center gap-2">
                                                                <Avatar className="h-6 w-6">
                                                                    <AvatarFallback className="text-[8px] bg-secondary">
                                                                        {ticket.assigneeFirstName[0]}{ticket.assigneeLastName?.[0]}
                                                                    </AvatarFallback>
                                                                </Avatar>
                                                                <span className="text-xs">{ticket.assigneeFirstName}</span>
                                                            </div>
                                                        ) : (
                                                            <span className="text-xs text-muted-foreground">—</span>
                                                        )}
                                                    </TableCell>
                                                    <TableCell className="text-right text-xs">
                                                        {ticket.actualHours}/{ticket.estimatedHours || '—'}
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                )}
                            </CardContent>
                        </Card>
                    </TabsContent>

                    {/* ── Team / Resources Tab ── */}
                    <TabsContent value="team" className="space-y-4">
                        <Card>
                            <CardHeader className="pb-3">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <CardTitle className="text-base">Risorse Assegnate</CardTitle>
                                        <CardDescription>{assignments.length} persone assegnate a questa commessa</CardDescription>
                                    </div>
                                    {canEdit && (
                                        <Button size="sm" className="gap-2" onClick={() => setAddMemberOpen(true)}>
                                            <Plus className="h-3.5 w-3.5" />
                                            Aggiungi Risorsa
                                        </Button>
                                    )}
                                </div>
                            </CardHeader>
                            <CardContent>
                                {assignments.length === 0 ? (
                                    <div className="text-center py-8">
                                        <Users className="h-10 w-10 text-muted-foreground/30 mx-auto mb-3" />
                                        <p className="text-sm text-muted-foreground">Nessuna risorsa assegnata</p>
                                        {canEdit && (
                                            <Button size="sm" variant="outline" className="mt-3 gap-2" onClick={() => setAddMemberOpen(true)}>
                                                <Plus className="h-3.5 w-3.5" />
                                                Aggiungi la prima risorsa
                                            </Button>
                                        )}
                                    </div>
                                ) : (
                                    <div className="space-y-3">
                                        {assignments.map(asgn => (
                                            <div
                                                key={asgn.id}
                                                className="flex items-center gap-4 p-3 rounded-lg bg-secondary/30 hover:bg-secondary/50 transition-colors"
                                            >
                                                <Avatar className="h-10 w-10">
                                                    <AvatarFallback className="text-xs bg-primary/10 text-primary">
                                                        {asgn.user?.firstName?.[0]}{asgn.user?.lastName?.[0]}
                                                    </AvatarFallback>
                                                </Avatar>
                                                <div className="flex-1 min-w-0">
                                                    <p className="text-sm font-medium">
                                                        {asgn.user?.firstName} {asgn.user?.lastName}
                                                    </p>
                                                    <p className="text-xs text-muted-foreground capitalize">{asgn.role}</p>
                                                </div>
                                                {canEdit && <label className="flex items-center gap-2 text-xs">
                                                    <Checkbox checked={asgn.isPublicContact}
                                                        onCheckedChange={checked => void handlePublicReferent(asgn.id, checked === true)} />
                                                    Referente visibile al cliente
                                                </label>}
                                                <div className="text-right">
                                                    <p className="text-sm font-semibold">{asgn.hoursAllocated}h</p>
                                                    <p className="text-[10px] text-muted-foreground">allocate</p>
                                                </div>
                                                <div className="text-right text-xs text-muted-foreground">
                                                    {format(new Date(asgn.startDate), 'dd/MM', { locale: it })} - {format(new Date(asgn.endDate), 'dd/MM/yy', { locale: it })}
                                                </div>
                                                {canEdit && (
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-8 w-8 text-muted-foreground hover:text-red-500"
                                                        onClick={() => handleRemoveMember(asgn.id)}
                                                    >
                                                        <Trash2 className="h-3.5 w-3.5" />
                                                    </Button>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </TabsContent>

                    <TabsContent value="tasks" className="space-y-4">
                        <Card><CardContent className="pt-6">
                            <TaskPanel commessaId={commessaId} canManage onChanged={refreshPlanProgress} />
                        </CardContent></Card>
                    </TabsContent>

                    {/* ── Timesheet Tab ── */}
                    <TabsContent value="timesheet" className="space-y-4">
                        <Card>
                            <CardHeader className="pb-3">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <CardTitle className="text-base">Registrazioni Ore</CardTitle>
                                        <CardDescription>{totalHoursLogged} ore totali registrate</CardDescription>
                                    </div>
                                    <Button size="sm" variant="outline" className="gap-2" onClick={() => router.push('/timesheet')}>
                                        <Clock className="h-3.5 w-3.5" />
                                        Vai al Timesheet
                                    </Button>
                                </div>
                            </CardHeader>
                            <CardContent>
                                {timesheetEntries.length === 0 ? (
                                    <div className="text-center py-8">
                                        <Clock className="h-10 w-10 text-muted-foreground/30 mx-auto mb-3" />
                                        <p className="text-sm text-muted-foreground">Nessuna registrazione ore per questa commessa</p>
                                    </div>
                                ) : (
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Data</TableHead>
                                                <TableHead>Risorsa</TableHead>
                                                <TableHead>Descrizione</TableHead>
                                                <TableHead className="w-[80px] text-right">Ore</TableHead>
                                                <TableHead className="w-[80px]">Fatturabile</TableHead>
                                                <TableHead className="w-[80px]">Approvato</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {timesheetEntries.slice(0, 20).map((entry: TimesheetRow) => (
                                                <TableRow key={entry.id}>
                                                    <TableCell className="text-xs">
                                                        {format(new Date(entry.date), 'dd MMM yyyy', { locale: it })}
                                                    </TableCell>
                                                    <TableCell>
                                                        <div className="flex items-center gap-2">
                                                            <Avatar className="h-6 w-6">
                                                                <AvatarFallback className="text-[8px] bg-secondary">
                                                                    {entry.userFirstName?.[0]}{entry.userLastName?.[0]}
                                                                </AvatarFallback>
                                                            </Avatar>
                                                            <span className="text-xs">{entry.userFirstName} {entry.userLastName}</span>
                                                        </div>
                                                    </TableCell>
                                                    <TableCell className="text-xs text-muted-foreground max-w-[200px] truncate">
                                                        {entry.description || '—'}
                                                    </TableCell>
                                                    <TableCell className="text-right font-semibold text-sm">{entry.hours}h</TableCell>
                                                    <TableCell>
                                                        {entry.billable ? (
                                                            <Badge variant="outline" className="text-[10px] bg-emerald-500/10 text-emerald-600">Sì</Badge>
                                                        ) : (
                                                            <Badge variant="outline" className="text-[10px]">No</Badge>
                                                        )}
                                                    </TableCell>
                                                    <TableCell>
                                                        {entry.approved ? (
                                                            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                                                        ) : (
                                                            <Clock className="h-4 w-4 text-amber-500" />
                                                        )}
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                )}
                            </CardContent>
                        </Card>
                    </TabsContent>
                </Tabs>
            </div>

            {/* ── Add Member Dialog ── */}
            <AddMemberDialog
                open={addMemberOpen}
                onOpenChange={setAddMemberOpen}
                availableUsers={availableUsers}
                onAdd={handleAddMember}
            />

            {/* ── Delete Confirm Dialog ── */}
            <Dialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle className="text-red-600">Elimina Commessa</DialogTitle>
                        <DialogDescription>
                            Sei sicuro di voler eliminare la commessa <strong>{commessa.name}</strong>?
                            Questa azione è irreversibile e cancellerà anche tutti i ticket, le registrazioni ore e le assegnazioni collegate.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setDeleteConfirmOpen(false)}>
                            Annulla
                        </Button>
                        <Button variant="destructive" onClick={handleDelete} className="gap-2">
                            <Trash2 className="h-4 w-4" />
                            Elimina
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}

export default function CommessaDetailPage() {
    const { user } = useApp();
    const params = useParams();
    if (!user) return null;
    return user.role === 'client' || user.role === 'client_admin'
        ? <ClientCommessaDetail id={params.id as string} />
        : <InternalCommessaDetailPage />;
}

// ──────────────── Add Member Dialog ────────────────
function AddMemberDialog({
    open,
    onOpenChange,
    availableUsers,
    onAdd,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    availableUsers: AppUser[];
    onAdd: (userId: string, role: string) => void;
}) {
    const [userSelection, setUserSelection] = useState({ text: '', selectedId: null as string | null });
    const [role, setRole] = useState('developer');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async () => {
        if (!userSelection.selectedId) return;
        setLoading(true);
        await onAdd(userSelection.selectedId, role);
        setUserSelection({ text: '', selectedId: null });
        setRole('developer');
        setLoading(false);
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Users className="h-5 w-5 text-primary" />
                        Aggiungi Risorsa
                    </DialogTitle>
                    <DialogDescription>
                        Seleziona una persona da assegnare a questa commessa.
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4 py-2">
                    <div className="space-y-2">
                        <Label>Persona</Label>
                        <EntityAutocomplete
                            id="assignment-person"
                            value={userSelection}
                            options={availableUsers.map(person => ({
                                id: person.id,
                                label: `${person.firstName} ${person.lastName}`,
                                title: `${person.firstName} ${person.lastName}`,
                                description: person.position || person.role,
                                searchText: `${person.firstName} ${person.lastName} ${person.email}`,
                            }))}
                            placeholder="Seleziona persona"
                            emptyMessage="Nessuna persona disponibile"
                            required
                            invalid={Boolean(userSelection.text && !userSelection.selectedId)}
                            onChange={setUserSelection}
                        />
                    </div>
                    <div className="space-y-2">
                        <Label>Ruolo nel progetto</Label>
                        <Select value={role} onValueChange={setRole}>
                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="project_manager">Project Manager</SelectItem>
                                <SelectItem value="developer">Developer</SelectItem>
                                <SelectItem value="designer">Designer</SelectItem>
                                <SelectItem value="tester">Tester</SelectItem>
                                <SelectItem value="analyst">Analista</SelectItem>
                                <SelectItem value="consultant">Consulente</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>
                        Annulla
                    </Button>
                    <Button onClick={handleSubmit} disabled={!userSelection.selectedId || loading} className="gap-2">
                        {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                        Aggiungi
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
