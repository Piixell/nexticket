'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import TopBar from '@/components/layout/topbar';
import { useApp } from '@/lib/context';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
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


import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
    Plus,
    Search,
    Clock,
    Calendar,
    Tag,
    Loader2,
    Ticket,
    AlertCircle,
    CheckCircle2,
    PauseCircle,
    PlayCircle,
    ArrowUpRight,
    LayoutList,
    LayoutGrid,
    X,
    Paperclip,
    Upload,
} from 'lucide-react';
import {
    getTickets,
    getTicketsForClient,
    createTicket,
    uploadTicketAttachment,
    type AppTicket,
    type TicketInput,
    getCommesse, type AppCommessa,
    getProfiles, type AppUser,
    getClients, type AppClient
} from '@/lib/api';
import { format } from 'date-fns';
import { it } from 'date-fns/locale';
import { cn } from '@/lib/utils';

const statusConfig: Record<string, { label: string; color: string; bgColor: string; icon: React.ElementType; dot: string }> = {
    open: { label: 'Aperto', color: 'text-blue-600', bgColor: 'bg-blue-500/10 border-blue-200', icon: AlertCircle, dot: 'bg-blue-500' },
    in_progress: { label: 'In Corso', color: 'text-amber-600', bgColor: 'bg-amber-500/10 border-amber-200', icon: PlayCircle, dot: 'bg-amber-500' },
    waiting: { label: 'In Attesa', color: 'text-purple-600', bgColor: 'bg-purple-500/10 border-purple-200', icon: PauseCircle, dot: 'bg-purple-500' },
    closed: { label: 'Chiuso', color: 'text-emerald-600', bgColor: 'bg-emerald-500/10 border-emerald-200', icon: CheckCircle2, dot: 'bg-emerald-500' },
};

const priorityConfig: Record<string, { label: string; color: string; dot: string }> = {
    low: { label: 'Bassa', color: 'bg-gray-100 text-gray-600', dot: 'bg-gray-400' },
    medium: { label: 'Media', color: 'bg-blue-100 text-blue-700', dot: 'bg-blue-500' },
    high: { label: 'Alta', color: 'bg-orange-100 text-orange-700', dot: 'bg-orange-500' },
    critical: { label: 'Critica', color: 'bg-red-100 text-red-700', dot: 'bg-red-500' },
};

// ──────────────── KPI Card ────────────────
function KPICard({
    title,
    value,
    icon: Icon,
    iconColor,
    active,
    onClick,
}: {
    title: string;
    value: number;
    icon: React.ElementType;
    iconColor: string;
    active?: boolean;
    onClick?: () => void;
}) {
    return (
        <Card
            className={cn(
                'cursor-pointer transition-all duration-300 group hover:shadow-lg',
                active && 'ring-2 ring-primary shadow-lg'
            )}
            onClick={onClick}
        >
            <CardContent className="p-4">
                <div className="flex items-center justify-between">
                    <div className="space-y-1">
                        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{title}</p>
                        <p className="text-2xl font-bold tracking-tight">{value}</p>
                    </div>
                    <div className={`p-2.5 rounded-xl ${iconColor} transition-transform duration-300 group-hover:scale-110`}>
                        <Icon className="h-5 w-5 text-white" />
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}


// ──────────────── New Ticket Dialog ────────────────
function NewTicketDialog({
    open,
    onOpenChange,
    onCreated,
    commesse,
    users,
    clients,
    currentUser,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onCreated: () => void;
    commesse: AppCommessa[];
    users: AppUser[];
    clients: AppClient[];
    currentUser: AppUser | null;
}) {
    const [loading, setLoading] = useState(false);
    const [tagInput, setTagInput] = useState('');
    const [form, setForm] = useState<TicketInput>({
        title: '',
        description: '',
        commessaId: '',
        clientId: (currentUser?.role === 'client' || currentUser?.role === 'client_admin') ? (currentUser as any).clientId || null : null,
        priority: 'medium',
        estimatedHours: null,
        dueDate: null,
        tags: [],
        assigneeId: null,
        creatorId: currentUser?.id || '',
    });
    const [pendingAttachments, setPendingAttachments] = useState<File[]>([]);
    const fileInputRef = React.useRef<HTMLInputElement>(null);

    // Update creatorId when currentUser changes
    useEffect(() => {
        if (currentUser) {
            setForm(prev => ({ 
                ...prev, 
                creatorId: currentUser.id,
                clientId: (currentUser.role === 'client' || currentUser.role === 'client_admin') ? (currentUser as any).clientId || null : prev.clientId
            }));
        }
    }, [currentUser]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.title || !form.creatorId) return;

        try {
            setLoading(true);
            const newTicket = await createTicket(form);

            if (pendingAttachments.length > 0) {
                await Promise.all(pendingAttachments.map(f => uploadTicketAttachment(newTicket.id, f)));
            }

            onCreated();
            onOpenChange(false);
            setForm({
                title: '',
                description: '',
                commessaId: '',
                clientId: (currentUser?.role === 'client' || currentUser?.role === 'client_admin') ? (currentUser as any).clientId || null : null,
                priority: 'medium',
                estimatedHours: null,
                dueDate: null,
                tags: [],
                assigneeId: null,
                creatorId: currentUser?.id || '',
            });
            setTagInput('');
            setPendingAttachments([]);
        } catch (err) {
            console.error('Error creating ticket:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleFileSelection = (files: FileList | null) => {
        if (!files) return;
        setPendingAttachments(prev => [...prev, ...Array.from(files)]);
    };

    const removePendingAttachment = (index: number) => {
        setPendingAttachments(prev => prev.filter((_, i) => i !== index));
    };

    const formatFileSize = (bytes: number) => {
        if (bytes < 1024) return `${bytes} B`;
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
        return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    };

    const updateField = (field: keyof TicketInput, value: unknown) => {
        setForm(prev => ({ ...prev, [field]: value }));
    };

    const addTag = () => {
        const tag = tagInput.trim();
        if (tag && !form.tags?.includes(tag)) {
            updateField('tags', [...(form.tags || []), tag]);
            setTagInput('');
        }
    };

    const removeTag = (tag: string) => {
        updateField('tags', (form.tags || []).filter((t: string) => t !== tag));
    };

    const activeCommesse = commesse.filter(c => c.status === 'active');

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <div className="p-2 rounded-lg bg-primary/10">
                            <Ticket className="h-5 w-5 text-primary" />
                        </div>
                        Nuovo Ticket
                    </DialogTitle>
                    <DialogDescription>
                        Crea un nuovo ticket e assegnalo a una commessa. Il codice verrà generato automaticamente.
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-5 pt-2">
                    {/* Title */}
                    <div className="space-y-2">
                        <Label htmlFor="ticket-title">Titolo *</Label>
                        <Input
                            id="ticket-title"
                            placeholder="Es. Fix layout responsive homepage"
                            value={form.title}
                            onChange={e => updateField('title', e.target.value)}
                            required
                        />
                    </div>

                    {/* Description */}
                    <div className="space-y-2">
                        <Label htmlFor="ticket-description">Descrizione</Label>
                        <Textarea
                            id="ticket-description"
                            placeholder="Descrizione dettagliata del ticket..."
                            value={form.description || ''}
                            onChange={e => updateField('description', e.target.value)}
                            rows={3}
                        />
                    </div>

                    {/* Cliente */}
                    {(currentUser?.role !== 'client' && currentUser?.role !== 'client_admin') && (
                        <div className="space-y-2">
                            <Label htmlFor="ticket-client">Cliente (Opzionale)</Label>
                            <Select
                                value={form.clientId || 'placeholder'}
                                onValueChange={v => updateField('clientId', v === 'placeholder' ? null : v)}
                            >
                                <SelectTrigger id="ticket-client" className="w-full">
                                    <SelectValue placeholder="Nessun cliente" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="placeholder">Nessun cliente (Interno)</SelectItem>
                                    {clients.filter(c => c.isActive).map(c => (
                                        <SelectItem key={c.id} value={c.id}>
                                            {c.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    )}

                    {/* Commessa & Assignee */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {(currentUser?.role !== 'client' && currentUser?.role !== 'client_admin') && (
                            <div className="space-y-2">
                                <Label htmlFor="ticket-commessa">Commessa</Label>
                                <Select
                                    value={form.commessaId || 'placeholder'}
                                    onValueChange={v => updateField('commessaId', v === 'placeholder' ? '' : v)}
                                >
                                    <SelectTrigger id="ticket-commessa" className="w-full overflow-hidden *:data-[slot=select-value]:truncate">
                                        <SelectValue placeholder="Nessuna commessa" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="placeholder">Nessuna commessa</SelectItem>
                                        {activeCommesse.map(c => (
                                            <SelectItem key={c.id} value={c.id}>
                                                {c.code} — {c.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        )}
                        <div className="space-y-2">
                            <Label htmlFor="ticket-assignee">Assegnato a</Label>
                            <Select
                                value={form.assigneeId || 'none'}
                                onValueChange={v => updateField('assigneeId', v === 'none' ? null : v)}
                                disabled={currentUser?.role === 'client' || currentUser?.role === 'client_admin'}
                            >
                                <SelectTrigger id="ticket-assignee">
                                    <SelectValue placeholder="Non assegnato" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="none">Non assegnato</SelectItem>
                                    {users.filter(u => u.role !== 'client' && u.role !== 'client_admin').map(u => (
                                        <SelectItem key={u.id} value={u.id}>
                                            {u.firstName} {u.lastName}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    {/* Priority, Hours, Due Date */}
                    <div className={`grid gap-4 ${(currentUser?.role === 'client' || currentUser?.role === 'client_admin') ? 'grid-cols-1' : 'grid-cols-3'}`}>
                        <div className="space-y-2">
                            <Label htmlFor="ticket-priority">Priorità</Label>
                            <Select
                                value={form.priority || 'medium'}
                                onValueChange={v => updateField('priority', v)}
                            >
                                <SelectTrigger id="ticket-priority">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="low">🟢 Bassa</SelectItem>
                                    <SelectItem value="medium">🔵 Media</SelectItem>
                                    <SelectItem value="high">🟠 Alta</SelectItem>
                                    <SelectItem value="critical">🔴 Critica</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        {(currentUser?.role !== 'client' && currentUser?.role !== 'client_admin') && (
                            <>
                                <div className="space-y-2">
                                    <Label htmlFor="ticket-hours">Ore Stimate</Label>
                                    <Input
                                        id="ticket-hours"
                                        type="number"
                                        min={0}
                                        step={0.5}
                                        placeholder="0"
                                        value={form.estimatedHours ?? ''}
                                        onChange={e => updateField('estimatedHours', e.target.value ? Number(e.target.value) : null)}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="ticket-due-date">Scadenza</Label>
                                    <Input
                                        id="ticket-due-date"
                                        type="date"
                                        value={form.dueDate || ''}
                                        onChange={e => updateField('dueDate', e.target.value || null)}
                                    />
                                </div>
                            </>
                        )}
                    </div>

                    {/* Tags */}
                    {(currentUser?.role !== 'client' && currentUser?.role !== 'client_admin') && (
                        <div className="space-y-2">
                            <Label>Tags</Label>
                            <div className="flex gap-2">
                                <Input
                                    placeholder="Aggiungi un tag..."
                                    value={tagInput}
                                    onChange={e => setTagInput(e.target.value)}
                                    onKeyDown={e => {
                                        if (e.key === 'Enter') {
                                            e.preventDefault();
                                            addTag();
                                        }
                                    }}
                                    className="flex-1"
                                />
                                <Button type="button" variant="outline" size="sm" onClick={addTag} className="h-9">
                                    <Plus className="h-3.5 w-3.5" />
                                </Button>
                            </div>
                            {(form.tags || []).length > 0 && (
                                <div className="flex flex-wrap gap-1.5 pt-1">
                                    {(form.tags || []).map((tag: string) => (
                                        <Badge key={tag} variant="secondary" className="text-xs gap-1 pr-1">
                                            {tag}
                                            <button
                                                type="button"
                                                onClick={() => removeTag(tag)}
                                                className="ml-0.5 rounded-full hover:bg-destructive/20 p-0.5"
                                            >
                                                <X className="h-2.5 w-2.5" />
                                            </button>
                                        </Badge>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {/* Attachments */}
                    <div className="space-y-2">
                        <Label>Allegati</Label>
                        <div
                            className="border-2 border-dashed border-muted-foreground/20 hover:border-primary/40 hover:bg-secondary/20 rounded-lg p-3 text-center transition-all cursor-pointer"
                            onClick={() => fileInputRef.current?.click()}
                            onDragOver={e => e.preventDefault()}
                            onDrop={e => {
                                e.preventDefault();
                                handleFileSelection(e.dataTransfer.files);
                            }}
                        >
                            <input
                                ref={fileInputRef}
                                type="file"
                                multiple
                                className="hidden"
                                onChange={e => handleFileSelection(e.target.files)}
                            />
                            <Upload className="h-5 w-5 text-muted-foreground/40 mx-auto mb-1" />
                            <p className="text-xs text-muted-foreground">Clicca o trascina qui i file</p>
                            <p className="text-[10px] text-muted-foreground/50">Max 20 MB per file</p>
                        </div>
                        {pendingAttachments.length > 0 && (
                            <div className="space-y-1.5 mt-2">
                                {pendingAttachments.map((f, i) => (
                                    <div key={i} className="flex items-center justify-between p-2 rounded-md bg-secondary/30 text-xs">
                                        <div className="flex items-center gap-2 overflow-hidden">
                                            <Paperclip className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                                            <span className="truncate max-w-[200px] sm:max-w-xs">{f.name}</span>
                                            <span className="text-[10px] text-muted-foreground shrink-0">({formatFileSize(f.size)})</span>
                                        </div>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            className="h-5 w-5 shrink-0 hover:text-destructive"
                                            onClick={() => removePendingAttachment(i)}
                                        >
                                            <X className="h-3 w-3" />
                                        </Button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                            Annulla
                        </Button>
                        <Button type="submit" disabled={loading || !form.title} className="gap-2">
                            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                            Crea Ticket
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

// ──────────────── Main Page ────────────────
export default function TicketsPage() {
    const router = useRouter();
    const { user } = useApp();
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState<string>('all');
    const [priorityFilter, setPriorityFilter] = useState<string>('all');
    const [commessaFilter, setCommessaFilter] = useState<string>('all');
    const [view, setView] = useState<'list' | 'compact'>('list');
    const [loading, setLoading] = useState(true);
    const [tickets, setTickets] = useState<AppTicket[]>([]);
    const [commesse, setCommesse] = useState<AppCommessa[]>([]);
    const [clients, setClients] = useState<AppClient[]>([]);
    const [allUsers, setAllUsers] = useState<AppUser[]>([]);
    const [createOpen, setCreateOpen] = useState(false);

    // user from context is already AppUser from the DAL
    const currentUser = user;

    const loadData = useCallback(async () => {
        try {
            setLoading(true);
            const ticketPromise = ((currentUser?.role === 'client' || currentUser?.role === 'client_admin') && currentUser?.clientId)
                ? getTicketsForClient(currentUser.clientId)
                : getTickets();

            const [ticketData, commData, usersData, clientsData] = await Promise.all([
                ticketPromise,
                getCommesse(),
                getProfiles(),
                getClients(),
            ]);
            setTickets(ticketData);
            setCommesse(commData);
            setAllUsers(usersData);
            setClients(clientsData);
        } catch (err) {
            console.error('Error loading tickets:', err);
        } finally {
            setLoading(false);
        }
    }, [currentUser]);

    useEffect(() => { loadData(); }, [loadData]);

    const filtered = tickets.filter(t => {
        const matchSearch = t.title.toLowerCase().includes(search.toLowerCase()) ||
            t.code.toLowerCase().includes(search.toLowerCase()) ||
            (t.commessaName || '').toLowerCase().includes(search.toLowerCase());
        const matchStatus = statusFilter === 'all' || t.status === statusFilter;
        const matchPriority = priorityFilter === 'all' || t.priority === priorityFilter;
        const matchCommessa = commessaFilter === 'all' || 
            (commessaFilter === 'none' && !t.commessaId) || 
            t.commessaId === commessaFilter;
        return matchSearch && matchStatus && matchPriority && matchCommessa;
    });

    // ── KPI Stats ──
    const stats = {
        total: tickets.length,
        open: tickets.filter(t => t.status === 'open').length,
        in_progress: tickets.filter(t => t.status === 'in_progress').length,
        waiting: tickets.filter(t => t.status === 'waiting').length,
        closed: tickets.filter(t => t.status === 'closed').length,
        critical: tickets.filter(t => t.priority === 'critical' && t.status !== 'closed').length,
    };

    const totalEstimated = tickets.reduce((s, t) => s + (t.estimatedHours || 0), 0);
    const totalActual = tickets.reduce((s, t) => s + t.actualHours, 0);

    const activeFiltersCount = [statusFilter, priorityFilter, commessaFilter].filter(f => f !== 'all').length;

    const clearFilters = () => {
        setStatusFilter('all');
        setPriorityFilter('all');
        setCommessaFilter('all');
        setSearch('');
    };

    if (loading) {
        return (
            <div>
                <TopBar title="Tickets" />
                <div className="flex items-center justify-center h-[60vh]">
                    <div className="flex flex-col items-center gap-3">
                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                        <p className="text-sm text-muted-foreground">Caricamento tickets...</p>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div>
            <TopBar title="Tickets" />

            <div className="p-6 space-y-6 animate-fade-in">
                {/* ── KPI Summary Cards ── */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                    <KPICard
                        title="Totale"
                        value={stats.total}
                        icon={Ticket}
                        iconColor="bg-gradient-to-br from-slate-500 to-slate-600"
                        active={statusFilter === 'all' && priorityFilter === 'all'}
                        onClick={clearFilters}
                    />
                    <KPICard
                        title="Aperti"
                        value={stats.open}
                        icon={AlertCircle}
                        iconColor="bg-gradient-to-br from-blue-500 to-blue-600"
                        active={statusFilter === 'open'}
                        onClick={() => setStatusFilter(statusFilter === 'open' ? 'all' : 'open')}
                    />
                    <KPICard
                        title="In Corso"
                        value={stats.in_progress}
                        icon={PlayCircle}
                        iconColor="bg-gradient-to-br from-amber-500 to-amber-600"
                        active={statusFilter === 'in_progress'}
                        onClick={() => setStatusFilter(statusFilter === 'in_progress' ? 'all' : 'in_progress')}
                    />
                    <KPICard
                        title="In Attesa"
                        value={stats.waiting}
                        icon={PauseCircle}
                        iconColor="bg-gradient-to-br from-purple-500 to-purple-600"
                        active={statusFilter === 'waiting'}
                        onClick={() => setStatusFilter(statusFilter === 'waiting' ? 'all' : 'waiting')}
                    />
                    <KPICard
                        title="Chiusi"
                        value={stats.closed}
                        icon={CheckCircle2}
                        iconColor="bg-gradient-to-br from-emerald-500 to-emerald-600"
                        active={statusFilter === 'closed'}
                        onClick={() => setStatusFilter(statusFilter === 'closed' ? 'all' : 'closed')}
                    />
                    <Card className="hover:shadow-lg transition-all duration-300 group">
                        <CardContent className="p-4">
                            <div className="flex items-center justify-between">
                                <div className="space-y-1">
                                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Ore</p>
                                    <p className="text-lg font-bold tracking-tight">
                                        {totalActual}<span className="text-sm text-muted-foreground font-normal">/{totalEstimated}h</span>
                                    </p>
                                </div>
                                <div className="p-2.5 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 transition-transform duration-300 group-hover:scale-110">
                                    <Clock className="h-5 w-5 text-white" />
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* ── Toolbar ── */}
                <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
                    <div className="flex gap-2 flex-1 w-full sm:w-auto flex-wrap items-center">
                        <div className="relative flex-1 sm:max-w-xs">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="Cerca ticket..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="pl-9 h-9"
                                id="search-tickets"
                            />
                        </div>
                        <Select value={priorityFilter} onValueChange={setPriorityFilter}>
                            <SelectTrigger className="w-32 h-9 text-xs" id="filter-priority">
                                <SelectValue placeholder="Priorità" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Tutte</SelectItem>
                                <SelectItem value="critical">🔴 Critica</SelectItem>
                                <SelectItem value="high">🟠 Alta</SelectItem>
                                <SelectItem value="medium">🔵 Media</SelectItem>
                                <SelectItem value="low">🟢 Bassa</SelectItem>
                            </SelectContent>
                        </Select>
                        <Select value={commessaFilter} onValueChange={setCommessaFilter}>
                            <SelectTrigger className="w-44 h-9 text-xs" id="filter-commessa">
                                <SelectValue placeholder="Commessa" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Tutte le Commesse</SelectItem>
                                <SelectItem value="none">Senza commessa</SelectItem>
                                {commesse.filter(c => c.status === 'active').map(c => (
                                    <SelectItem key={c.id} value={c.id}>
                                        {c.code} — {c.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        {activeFiltersCount > 0 && (
                            <Button variant="ghost" size="sm" className="h-9 text-xs gap-1.5 text-muted-foreground" onClick={clearFilters}>
                                <X className="h-3.5 w-3.5" />
                                Cancella filtri ({activeFiltersCount})
                            </Button>
                        )}
                    </div>
                    <div className="flex gap-2">
                        <Tabs value={view} onValueChange={(v) => setView(v as 'list' | 'compact')}>
                            <TabsList className="h-9">
                                <TabsTrigger value="list" className="text-xs px-3" id="view-list">
                                    <LayoutList className="h-3.5 w-3.5" />
                                </TabsTrigger>
                                <TabsTrigger value="compact" className="text-xs px-3" id="view-compact">
                                    <LayoutGrid className="h-3.5 w-3.5" />
                                </TabsTrigger>
                            </TabsList>
                        </Tabs>
                        <Button className="h-9 gap-2 text-xs" onClick={() => setCreateOpen(true)} id="btn-new-ticket">
                            <Plus className="h-3.5 w-3.5" />
                            Nuovo Ticket
                        </Button>
                    </div>
                </div>

                {/* ── Ticket List (default) ── */}
                {view === 'list' && (
                    <Card>
                        <CardContent className="p-0">
                            <div className="divide-y divide-border">
                                {filtered.map((ticket) => {
                                    const status = statusConfig[ticket.status] || statusConfig.open;
                                    const priority = priorityConfig[ticket.priority] || priorityConfig.medium;
                                    const StatusIcon = status.icon;

                                    return (
                                        <div
                                            key={ticket.id}
                                            className="flex items-center gap-4 px-5 py-4 hover:bg-secondary/30 transition-colors cursor-pointer group"
                                            onClick={() => router.push(`/tickets/${ticket.id}`)}
                                        >
                                            <div className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${priority.dot}`} />
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center gap-2 mb-1">
                                                    <span className="text-[11px] font-mono text-muted-foreground">{ticket.code}</span>
                                                    <Badge variant="outline" className={`text-[10px] px-1.5 py-0 ${status.bgColor} ${status.color}`}>
                                                        <StatusIcon className="h-2.5 w-2.5 mr-0.5" />
                                                        {status.label}
                                                    </Badge>
                                                    {(currentUser?.role !== 'client' && currentUser?.role !== 'client_admin') && ticket.clientName && (
                                                        <Badge variant="secondary" className="text-[10px] px-1.5 py-0 bg-primary/10 text-primary hidden sm:inline-flex">
                                                            🧑‍💼 {ticket.clientName}
                                                        </Badge>
                                                    )}
                                                    {(currentUser?.role !== 'client' && currentUser?.role !== 'client_admin') && ticket.tags.slice(0, 2).map(tag => (
                                                        <Badge key={tag} variant="secondary" className="text-[10px] px-1.5 py-0 hidden sm:inline-flex">
                                                            {tag}
                                                        </Badge>
                                                    ))}
                                                    {(currentUser?.role !== 'client' && currentUser?.role !== 'client_admin') && ticket.tags.length > 2 && (
                                                        <span className="text-[10px] text-muted-foreground hidden sm:inline">+{ticket.tags.length - 2}</span>
                                                    )}
                                                </div>
                                                <p className="text-sm font-medium truncate group-hover:text-primary transition-colors">{ticket.title}</p>
                                                <p className="text-[11px] text-muted-foreground mt-0.5 truncate">
                                                    {ticket.commessaName ? `${ticket.commessaName} · ${ticket.commessaCode}` : 'Senza commessa'}
                                                </p>
                                            </div>
                                            <div className="flex items-center gap-4 flex-shrink-0">
                                                {ticket.estimatedHours && (currentUser?.role !== 'client' && currentUser?.role !== 'client_admin') && (
                                                    <div className="hidden md:flex items-center gap-1 text-xs text-muted-foreground">
                                                        <Clock className="h-3 w-3" />
                                                        {ticket.actualHours}/{ticket.estimatedHours}h
                                                    </div>
                                                )}
                                                {ticket.dueDate && (currentUser?.role !== 'client' && currentUser?.role !== 'client_admin') && (
                                                    <div className={cn(
                                                        'hidden lg:flex items-center gap-1 text-xs',
                                                        new Date(ticket.dueDate) < new Date() && ticket.status !== 'closed'
                                                            ? 'text-red-500 font-medium'
                                                            : 'text-muted-foreground'
                                                    )}>
                                                        <Calendar className="h-3 w-3" />
                                                        {format(new Date(ticket.dueDate), 'dd MMM', { locale: it })}
                                                    </div>
                                                )}
                                                {ticket.assigneeFirstName ? (
                                                    <Avatar className="h-7 w-7">
                                                        <AvatarFallback className="text-[10px] bg-secondary">
                                                            {ticket.assigneeFirstName[0]}{ticket.assigneeLastName?.[0]}
                                                        </AvatarFallback>
                                                    </Avatar>
                                                ) : (
                                                    <div className="h-7 w-7 rounded-full border-2 border-dashed border-muted-foreground/20 flex items-center justify-center">
                                                        <span className="text-[8px] text-muted-foreground">—</span>
                                                    </div>
                                                )}
                                                <ArrowUpRight className="h-3.5 w-3.5 text-primary opacity-0 group-hover:opacity-100 transition-opacity" />
                                            </div>
                                        </div>
                                    );
                                })}

                                {filtered.length === 0 && (
                                    <div className="p-12 text-center">
                                        <Ticket className="h-12 w-12 text-muted-foreground/30 mx-auto mb-4" />
                                        <p className="text-sm font-medium text-muted-foreground">Nessun ticket trovato</p>
                                        <p className="text-xs text-muted-foreground/60 mt-1">
                                            Prova a cambiare i filtri o crea un nuovo ticket
                                        </p>
                                        <Button size="sm" className="mt-4 gap-2" onClick={() => setCreateOpen(true)}>
                                            <Plus className="h-3.5 w-3.5" />
                                            Crea Ticket
                                        </Button>
                                    </div>
                                )}
                            </div>
                        </CardContent>
                    </Card>
                )}

                {/* ── Compact Grid View ── */}
                {view === 'compact' && (
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                        {filtered.length === 0 ? (
                            <div className="col-span-3 flex flex-col items-center justify-center py-16 text-center">
                                <Ticket className="h-12 w-12 text-muted-foreground/30 mb-4" />
                                <p className="text-sm font-medium text-muted-foreground">Nessun ticket trovato</p>
                                <Button size="sm" className="mt-4 gap-2" onClick={() => setCreateOpen(true)}>
                                    <Plus className="h-3.5 w-3.5" />
                                    Crea Ticket
                                </Button>
                            </div>
                        ) : filtered.map(ticket => {
                            const status = statusConfig[ticket.status] || statusConfig.open;
                            const priority = priorityConfig[ticket.priority] || priorityConfig.medium;
                            const StatusIcon = status.icon;
                            const isOverdue = ticket.dueDate && new Date(ticket.dueDate) < new Date() && ticket.status !== 'closed';

                            return (
                                <Card
                                    key={ticket.id}
                                    className="hover:shadow-lg transition-all duration-300 group overflow-hidden cursor-pointer hover:border-primary/30"
                                    onClick={() => router.push(`/tickets/${ticket.id}`)}
                                >
                                    <div className={`h-1 ${priority.dot}`} />
                                    <CardContent className="p-4 space-y-3">
                                        <div className="flex items-start justify-between">
                                            <div className="space-y-1 flex-1 min-w-0">
                                                <div className="flex items-center gap-2">
                                                    <span className="text-[10px] font-mono text-muted-foreground">{ticket.code}</span>
                                                    <Badge variant="outline" className={`text-[10px] ${status.bgColor} ${status.color}`}>
                                                        <StatusIcon className="h-2.5 w-2.5 mr-0.5" />
                                                        {status.label}
                                                    </Badge>
                                                </div>
                                                <h3 className="text-sm font-semibold leading-tight group-hover:text-primary transition-colors line-clamp-2">
                                                    {ticket.title}
                                                </h3>
                                                <p className="text-xs text-muted-foreground truncate">
                                                    {ticket.commessaName || 'Senza commessa'}
                                                </p>
                                            </div>
                                            <Badge variant="secondary" className={`text-[10px] flex-shrink-0 ml-2 ${priority.color}`}>
                                                {priority.label}
                                            </Badge>
                                        </div>

                                        {(ticket.tags.length > 0 || ticket.clientName) && (currentUser?.role !== 'client' && currentUser?.role !== 'client_admin') && (
                                            <div className="flex gap-1 flex-wrap">
                                                {ticket.clientName && (
                                                    <Badge variant="secondary" className="text-[9px] px-1.5 py-0 bg-primary/10 text-primary">
                                                        🧑‍💼 {ticket.clientName}
                                                    </Badge>
                                                )}
                                                {ticket.tags.slice(0, 3).map(tag => (
                                                    <Badge key={tag} variant="secondary" className="text-[9px] px-1.5 py-0">
                                                        {tag}
                                                    </Badge>
                                                ))}
                                            </div>
                                        )}

                                        <div className="flex items-center justify-between pt-2 border-t border-border">
                                            <div className="flex items-center gap-3 text-xs text-muted-foreground">
                                                {ticket.estimatedHours && (currentUser?.role !== 'client' && currentUser?.role !== 'client_admin') && (
                                                    <span className="flex items-center gap-1">
                                                        <Clock className="h-3 w-3" />
                                                        {ticket.actualHours}/{ticket.estimatedHours}h
                                                    </span>
                                                )}
                                                {ticket.dueDate && (currentUser?.role !== 'client' && currentUser?.role !== 'client_admin') && (
                                                    <span className={cn(
                                                        'flex items-center gap-1',
                                                        isOverdue && 'text-red-500 font-medium'
                                                    )}>
                                                        <Calendar className="h-3 w-3" />
                                                        {format(new Date(ticket.dueDate), 'dd MMM', { locale: it })}
                                                    </span>
                                                )}
                                            </div>
                                            <div className="flex items-center gap-2">
                                                {ticket.assigneeFirstName ? (
                                                    <Avatar className="h-6 w-6">
                                                        <AvatarFallback className="text-[8px] bg-primary/10 text-primary">
                                                            {ticket.assigneeFirstName[0]}{ticket.assigneeLastName?.[0]}
                                                        </AvatarFallback>
                                                    </Avatar>
                                                ) : (
                                                    <div className="h-6 w-6 rounded-full border-2 border-dashed border-muted-foreground/20" />
                                                )}
                                                <ArrowUpRight className="h-3.5 w-3.5 text-primary opacity-0 group-hover:opacity-100 transition-opacity" />
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* ── Create Dialog ── */}
            <NewTicketDialog
                open={createOpen}
                onOpenChange={setCreateOpen}
                onCreated={loadData}
                commesse={commesse}
                users={allUsers}
                clients={clients}
                currentUser={currentUser}
            />
        </div>
    );
}
