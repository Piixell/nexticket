'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import TopBar from '@/components/layout/topbar';
import { ActivityFormDialog } from '@/components/activities/activity-form-dialog';
import { MarkdownContent, MarkdownEditor } from '@/components/tickets/markdown-editor';
import { useApp } from '@/lib/context';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { EntityAutocomplete } from '@/components/ui/entity-autocomplete';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { SmartDateInput } from '@/components/ui/smart-date-input';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { Progress } from '@/components/ui/progress';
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
    ArrowLeft,
    Calendar,
    Clock,
    Loader2,
    Ticket,
    Save,
    Trash2,
    Tag,
    MessageSquare,
    AlertCircle,
    CheckCircle2,
    PauseCircle,
    PlayCircle,
    Plus,
    X,
    FileText,
    Send,
    Paperclip,
    Upload,
    Download,
    File as FileIcon,
    Image as ImageIcon,
    Mail,
    Pencil,
} from 'lucide-react';
import {
    getTicketById,
    getTicketComments,
    updateTicket,
    deleteTicket,
    createTicketComment,
    getActivities,
    deleteActivity,
    getTicketAttachments,
    uploadTicketAttachment,
    deleteTicketAttachment,
    type AppTicket,
    type AppTicketComment,
    type TicketInput,
    type AppActivity,
    type AppTicketAttachment,
    getCommesse, type AppCommessa,
    getProfiles, type AppUser,
    getProducts, type AppProduct,
    getProductModules, type AppProductModule,
    getDevelopmentCategories, type AppDevelopmentCategory,
    getClients, type AppClient,
} from '@/lib/api';
import { format, formatDistanceToNow, parseISO } from 'date-fns';
import { it } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { assertSmartFieldsValid } from '@/lib/forms/smart-date-time';
import { attachmentImageUrl } from '@/lib/tickets/inline-images';

const statusConfig: Record<string, { label: string; color: string; bgColor: string; icon: React.ElementType; gradient: string }> = {
    open: { label: 'Aperto', color: 'text-blue-600', bgColor: 'bg-blue-500/10 border-blue-200', icon: AlertCircle, gradient: 'from-blue-500 to-blue-600' },
    in_progress: { label: 'In Corso', color: 'text-amber-600', bgColor: 'bg-amber-500/10 border-amber-200', icon: PlayCircle, gradient: 'from-amber-500 to-amber-600' },
    waiting: { label: 'In Attesa', color: 'text-purple-600', bgColor: 'bg-purple-500/10 border-purple-200', icon: PauseCircle, gradient: 'from-purple-500 to-purple-600' },
    closed: { label: 'Chiuso', color: 'text-emerald-600', bgColor: 'bg-emerald-500/10 border-emerald-200', icon: CheckCircle2, gradient: 'from-emerald-500 to-emerald-600' },
    backlog: { label: 'Backlog', color: 'text-slate-600', bgColor: 'bg-slate-500/10 border-slate-200', icon: PauseCircle, gradient: 'from-slate-500 to-slate-600' },
    ready: { label: 'Preso in carico', color: 'text-blue-600', bgColor: 'bg-blue-500/10 border-blue-200', icon: AlertCircle, gradient: 'from-blue-500 to-blue-600' },
    review: { label: 'Revisione', color: 'text-violet-600', bgColor: 'bg-violet-500/10 border-violet-200', icon: PauseCircle, gradient: 'from-violet-500 to-violet-600' },
    testing: { label: 'Test', color: 'text-cyan-600', bgColor: 'bg-cyan-500/10 border-cyan-200', icon: PlayCircle, gradient: 'from-cyan-500 to-cyan-600' },
    blocked: { label: 'Bloccato', color: 'text-red-600', bgColor: 'bg-red-500/10 border-red-200', icon: AlertCircle, gradient: 'from-red-500 to-red-600' },
    done: { label: 'Completato', color: 'text-emerald-600', bgColor: 'bg-emerald-500/10 border-emerald-200', icon: CheckCircle2, gradient: 'from-emerald-500 to-emerald-600' },
    cancelled: { label: 'Annullato', color: 'text-zinc-600', bgColor: 'bg-zinc-500/10 border-zinc-200', icon: PauseCircle, gradient: 'from-zinc-500 to-zinc-600' },
};

const supportStatusOptions = [
    { value: 'open', label: 'Aperto' },
    { value: 'in_progress', label: 'In corso' },
    { value: 'waiting', label: 'In attesa' },
    { value: 'closed', label: 'Chiuso' },
];

const developmentStatusOptions = [
    { value: 'backlog', label: 'Backlog' },
    { value: 'ready', label: 'Preso in carico' },
    { value: 'in_progress', label: 'In sviluppo' },
    { value: 'review', label: 'Revisione' },
    { value: 'testing', label: 'Test' },
    { value: 'blocked', label: 'Bloccato' },
    { value: 'done', label: 'Completato' },
    { value: 'cancelled', label: 'Annullato' },
];

const priorityConfig: Record<string, { label: string; color: string; dot: string }> = {
    low: { label: 'Bassa', color: 'bg-gray-100 text-gray-600', dot: 'bg-gray-400' },
    medium: { label: 'Media', color: 'bg-blue-100 text-blue-700', dot: 'bg-blue-500' },
    high: { label: 'Alta', color: 'bg-orange-100 text-orange-700', dot: 'bg-orange-500' },
    critical: { label: 'Critica', color: 'bg-red-100 text-red-700', dot: 'bg-red-500' },
};

interface TicketTimeSummary {
    userId: string;
    firstName?: string;
    lastName?: string;
    entryCount: number;
    totalHours: number;
    billableHours: number;
    nonBillableHours: number;
}

export default function TicketDetailPage() {
    const params = useParams();
    const router = useRouter();
    const { user } = useApp();
    const ticketId = params.id as string;

    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [ticket, setTicket] = useState<AppTicket | null>(null);
    const [comments, setComments] = useState<AppTicketComment[]>([]);
    const [commesse, setCommesse] = useState<AppCommessa[]>([]);
    const [allUsers, setAllUsers] = useState<AppUser[]>([]);
    const [products, setProducts] = useState<AppProduct[]>([]);
    const [productModules, setProductModules] = useState<AppProductModule[]>([]);
    const [developmentCategories, setDevelopmentCategories] = useState<AppDevelopmentCategory[]>([]);
    const [clients, setClients] = useState<AppClient[]>([]);

    const [editMode, setEditMode] = useState(false);
    const [editForm, setEditForm] = useState<Partial<TicketInput>>({});
    const [dueDateValid, setDueDateValid] = useState(true);
    const [productSelection, setProductSelection] = useState({ text: '', selectedId: null as string | null });
    const [categorySelection, setCategorySelection] = useState({ text: '', selectedId: null as string | null });
    const [moduleSelection, setModuleSelection] = useState({ text: '', selectedId: null as string | null });
    const [assigneeSelection, setAssigneeSelection] = useState({ text: '', selectedId: null as string | null });
    const [clientSelection, setClientSelection] = useState({ text: '', selectedId: null as string | null });
    const [commessaSelection, setCommessaSelection] = useState({ text: '', selectedId: null as string | null });
    const [editTags, setEditTags] = useState<string[]>([]);
    const [tagInput, setTagInput] = useState('');
    const [saving, setSaving] = useState(false);
    const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

    const [newComment, setNewComment] = useState('');
    const [submittingComment, setSubmittingComment] = useState(false);
    const [descriptionImagesUploading, setDescriptionImagesUploading] = useState(false);
    const [commentImagesUploading, setCommentImagesUploading] = useState(false);

    const [attachments, setAttachments] = useState<AppTicketAttachment[]>([]);
    const [uploadingFile, setUploadingFile] = useState(false);
    const [dragOver, setDragOver] = useState(false);
    const fileInputRef = React.useRef<HTMLInputElement>(null);

    const [timeEntries, setTimeEntries] = useState<AppActivity[]>([]);
    const [timeEntryDialogOpen, setTimeEntryDialogOpen] = useState(false);
    const [editingActivity, setEditingActivity] = useState<AppActivity | null>(null);

    const isOperator = !!user && user.role !== 'client' && user.role !== 'client_admin';
    const canEdit = isOperator && !!ticket && (
        ticket.type === 'development' || user.role === 'admin' || user.role === 'manager' ||
        user.id === ticket.assigneeId || user.id === ticket.creatorId
    );
    const canDelete =
        isOperator && (user?.role === 'admin' ||
        (ticket?.type === 'development' && user?.role === 'manager'));

    const timeSummary = useMemo<TicketTimeSummary[]>(() => {
        const grouped = new Map<string, TicketTimeSummary>();
        timeEntries.forEach(entry => {
            const current = grouped.get(entry.creatorId) || {
                userId: entry.creatorId,
                firstName: entry.creatorFirstName,
                lastName: entry.creatorLastName,
                entryCount: 0,
                totalHours: 0,
                billableHours: 0,
                nonBillableHours: 0,
            };
            const hours = entry.durationMinutes / 60;
            current.entryCount += 1;
            current.totalHours += hours;
            if (entry.commessaBillable) current.billableHours += hours;
            else current.nonBillableHours += hours;
            grouped.set(entry.creatorId, current);
        });
        return [...grouped.values()];
    }, [timeEntries]);

    const loadData = useCallback(async () => {
        try {
            setLoading(true);
            setLoadError(null);
            const [ticketData, commentsData, commData, usersData, timeEntriesData, attachmentsData, productsData, categoriesData, clientsData] = await Promise.all([
                getTicketById(ticketId),
                getTicketComments(ticketId),
                isOperator ? getCommesse() : Promise.resolve([]),
                isOperator ? getProfiles() : Promise.resolve([]),
                isOperator ? getActivities({ ticketId }) : Promise.resolve([]),
                getTicketAttachments(ticketId),
                isOperator ? getProducts() : Promise.resolve([]),
                isOperator ? getDevelopmentCategories() : Promise.resolve([]),
                isOperator ? getClients() : Promise.resolve([]),
            ]);
            setTicket(ticketData);
            setComments(commentsData);
            setCommesse(commData);
            setAllUsers(usersData);
            setTimeEntries(timeEntriesData);
            setAttachments(attachmentsData);
            setProducts(productsData);
            setDevelopmentCategories(categoriesData);
            setClients(clientsData);
        } catch (err) {
            console.error('Error loading ticket:', err);
            setLoadError(err instanceof Error ? err.message : 'Errore imprevisto');
        } finally {
            setLoading(false);
        }
    }, [ticketId, isOperator]);

    const handleFileUpload = async (files: FileList | File[]) => {
        const arr = Array.from(files);
        if (!arr.length) return;
        try {
            setUploadingFile(true);
            await Promise.all(arr.map(f => uploadTicketAttachment(ticketId, f)));
            setAttachments(await getTicketAttachments(ticketId));
        } catch (err) {
            console.error('Upload error:', err);
        } finally {
            setUploadingFile(false);
        }
    };

    const handleImageUpload = async (file: File) => {
        const attachment = await uploadTicketAttachment(ticketId, file);
        setAttachments(current => [attachment, ...current]);
        return { src: attachmentImageUrl(ticketId, attachment.id) };
    };

    const handleDeleteAttachment = async (attachmentId: string) => {
        try {
            await deleteTicketAttachment(ticketId, attachmentId);
            setAttachments(prev => prev.filter(a => a.id !== attachmentId));
        } catch (err) {
            console.error('Delete attachment error:', err);
        }
    };

    const formatFileSize = (bytes: number) => {
        if (bytes < 1024) return `${bytes} B`;
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
        return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    };

    const getFileIcon = (mimeType: string) => {
        if (mimeType.startsWith('image/')) return ImageIcon;
        return FileIcon;
    };

    useEffect(() => { if (user) loadData(); }, [loadData, user]);

    useEffect(() => {
        const productId = editForm.productId ?? ticket?.productId;
        if (!isOperator || !productId) {
            setProductModules([]);
            return;
        }
        getProductModules(productId).then(setProductModules).catch(() => setProductModules([]));
    }, [editForm.productId, ticket?.productId, isOperator]);

    useEffect(() => {
        if (ticket && canEdit && !editMode) {
            startEdit();
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [ticket?.id, canEdit]);

    const startEdit = () => {
        if (!ticket) return;
        setEditForm({
            title: ticket.title,
            description: ticket.description || '',
            status: ticket.status,
            priority: ticket.priority,
            estimatedHours: ticket.estimatedHours,
            dueDate: ticket.dueDate,
            commessaId: ticket.commessaId,
            assigneeId: ticket.assigneeId,
            productId: ticket.productId,
            productModuleId: ticket.productModuleId,
            developmentCategoryId: ticket.developmentCategoryId,
            clientId: ticket.clientId,
        });
        setProductSelection({ text: ticket.productName || '', selectedId: ticket.productId });
        setCategorySelection({ text: ticket.developmentCategoryName || '', selectedId: ticket.developmentCategoryId });
        setModuleSelection({
            text: ticket.productModuleCode
                ? `${ticket.productModuleCode} · ${ticket.productModuleDescription || ''}`
                : '',
            selectedId: ticket.productModuleId,
        });
        setAssigneeSelection({
            text: ticket.assigneeFirstName
                ? `${ticket.assigneeFirstName} ${ticket.assigneeLastName || ''}`.trim()
                : '',
            selectedId: ticket.assigneeId,
        });
        setClientSelection({ text: ticket.clientName || '', selectedId: ticket.clientId });
        setCommessaSelection({
            text: ticket.commessaCode ? `${ticket.commessaCode} · ${ticket.commessaName || ''}` : '',
            selectedId: ticket.commessaId,
        });
        setEditTags([...ticket.tags]);
        setDueDateValid(true);
        setEditMode(true);
    };

    const saveEdit = async () => {
        if (!ticket || saving || descriptionImagesUploading) return;
        try {
            assertSmartFieldsValid({ Scadenza: dueDateValid });
            setSaving(true);
            const updated = await updateTicket(ticket.id, { ...editForm, tags: editTags });
            setTicket(updated);
        } catch (err) {
            console.error('Error updating ticket:', err);
        } finally {
            setSaving(false);
        }
    };

    const cancelEdit = () => {
        if (!ticket) return;
        setEditForm({
            title: ticket.title,
            description: ticket.description || '',
            status: ticket.status,
            priority: ticket.priority,
            estimatedHours: ticket.estimatedHours,
            dueDate: ticket.dueDate,
            commessaId: ticket.commessaId,
            assigneeId: ticket.assigneeId,
            productId: ticket.productId,
            productModuleId: ticket.productModuleId,
            developmentCategoryId: ticket.developmentCategoryId,
            clientId: ticket.clientId,
        });
        setEditTags([...ticket.tags]);
        setProductSelection({ text: ticket.productName || '', selectedId: ticket.productId });
        setCategorySelection({ text: ticket.developmentCategoryName || '', selectedId: ticket.developmentCategoryId });
        setModuleSelection({
            text: ticket.productModuleCode
                ? `${ticket.productModuleCode} · ${ticket.productModuleDescription || ''}`
                : '',
            selectedId: ticket.productModuleId,
        });
        setAssigneeSelection({
            text: ticket.assigneeFirstName
                ? `${ticket.assigneeFirstName} ${ticket.assigneeLastName || ''}`.trim()
                : '',
            selectedId: ticket.assigneeId,
        });
        setClientSelection({ text: ticket.clientName || '', selectedId: ticket.clientId });
        setCommessaSelection({
            text: ticket.commessaCode ? `${ticket.commessaCode} · ${ticket.commessaName || ''}` : '',
            selectedId: ticket.commessaId,
        });
        setDueDateValid(true);
    };

    const handleDelete = async () => {
        if (!ticket) return;
        try {
            await deleteTicket(ticket.id);
            router.push(ticket.type === 'development' ? '/sviluppo' : '/tickets');
        } catch (err) {
            console.error('Error deleting ticket:', err);
        }
    };

    const handleSubmitComment = async () => {
        if (!newComment.trim() || !user || submittingComment || commentImagesUploading) return;
        try {
            setSubmittingComment(true);
            await createTicketComment(ticketId, user.id, newComment.trim());
            const [data, updatedTicket] = await Promise.all([
                getTicketComments(ticketId),
                getTicketById(ticketId),
            ]);
            setComments(data);
            setTicket(updatedTicket);
            setNewComment('');
        } catch (err) {
            console.error('Error creating comment:', err);
        } finally {
            setSubmittingComment(false);
        }
    };

    const addEditTag = () => {
        const tag = tagInput.trim();
        if (tag && !editTags.includes(tag)) {
            setEditTags(prev => [...prev, tag]);
            setTagInput('');
        }
    };

    const removeEditTag = (tag: string) => {
        setEditTags(prev => prev.filter(t => t !== tag));
    };

    if (loading) {
        return (
            <div>
                <TopBar title="Dettaglio Ticket" />
                <div className="flex items-center justify-center h-[60vh]">
                    <div className="flex flex-col items-center gap-3">
                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                        <p className="text-sm text-muted-foreground">Caricamento ticket...</p>
                    </div>
                </div>
            </div>
        );
    }

    if (!ticket) {
        return (
            <div>
                <TopBar title={loadError ? 'Errore nel caricamento' : 'Ticket non trovato'} />
                <div className="flex flex-col items-center justify-center h-[60vh] gap-4">
                    <Ticket className="h-16 w-16 text-muted-foreground/30" />
                    <p className="text-lg font-medium text-muted-foreground">
                        {loadError ? `Impossibile caricare il ticket: ${loadError}` : 'Ticket non trovato'}
                    </p>
                    <Button variant="outline" onClick={() => router.push('/tickets')} className="gap-2">
                        <ArrowLeft className="h-4 w-4" />
                        Torna ai Tickets
                    </Button>
                </div>
            </div>
        );
    }

    const status = statusConfig[ticket.status] || statusConfig.open;
    const selectedStatus = statusConfig[editForm.status || ticket.status] || status;
    const priority = priorityConfig[ticket.priority] || priorityConfig.medium;
    const StatusIcon = status.icon;
    const hasReferences = Boolean(
        (editMode ? editForm.productId : ticket.productId) ||
        (editMode ? editForm.developmentCategoryId : ticket.developmentCategoryId) ||
        (editMode ? editForm.productModuleId : ticket.productModuleId) ||
        (editMode ? editForm.clientId : ticket.clientId) ||
        (editMode ? editForm.commessaId : ticket.commessaId)
    );
    const hasMetrics = ticket.actualHours > 0 || (editMode ? editForm.estimatedHours ?? 0 : ticket.estimatedHours ?? 0) > 0 || comments.length > 0 || attachments.length > 0;

    const hoursPercent = ticket.estimatedHours && ticket.estimatedHours > 0
        ? Math.round((ticket.actualHours / ticket.estimatedHours) * 100)
        : 0;
    const isOverHours = hoursPercent > 100;
    const isOverdue = ticket.dueDate && new Date(ticket.dueDate) < new Date() && ticket.status !== 'closed';

    const commessa = commesse.find(c => c.id === ticket.commessaId);

    return (
        <div>
            <TopBar title={ticket.type === 'development' ? 'Issue di sviluppo' : 'Dettaglio ticket'} />
            <div className="mx-auto max-w-[1440px] animate-fade-in space-y-5 px-4 py-4 lg:px-6">

                {/* ── Compact Header ── */}
                <div className="flex flex-col gap-2">
                    <div className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-5">
                        <div className="flex min-w-0 items-start gap-2">
                            <Button
                                variant="outline"
                                size="icon"
                                className="h-7 w-7 flex-shrink-0 mt-0.5"
                                onClick={() => router.push(ticket.type === 'development' ? '/sviluppo' : '/tickets')}
                            >
                                <ArrowLeft className="h-3 w-3" />
                            </Button>
                            <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
                                    <span className="text-sm font-mono text-muted-foreground">{ticket.code}</span>
                                    <Badge variant="secondary" className={`text-xs py-0.5 h-5 ${priority.color}`}>
                                        {priority.label}
                                    </Badge>
                                    <Badge variant="outline" className={`text-xs py-0.5 h-5 ${status.bgColor} ${status.color}`}>
                                        <StatusIcon className="h-2.5 w-2.5 mr-0.5" />
                                        {status.label}
                                    </Badge>
                                    {isOperator && isOverdue && (
                                        <Badge variant="outline" className="text-xs py-0.5 h-5 bg-red-500/10 text-red-600 border-red-200">
                                            Scaduto
                                        </Badge>
                                    )}
                                    {isOperator && isOverHours && (
                                        <Badge variant="outline" className="text-xs py-0.5 h-5 bg-amber-500/10 text-amber-600 border-amber-200">
                                            Ore superate
                                        </Badge>
                                    )}
                                </div>
                                {editMode ? (
                                    <Input
                                        className="-ml-2 h-auto w-[calc(100%+0.5rem)] border-0 bg-transparent px-2 py-0.5 text-xl font-semibold shadow-none focus-visible:ring-0 md:text-2xl"
                                        value={editForm.title}
                                        onChange={e => setEditForm(p => ({ ...p, title: e.target.value }))}
                                    />
                                ) : (
                                    <h1 className="text-xl font-semibold leading-tight md:text-2xl">{ticket.title}</h1>
                                )}
                                <p className="text-xs text-muted-foreground mt-0.5">
                                    Creato {formatDistanceToNow(new Date(ticket.createdAt), { addSuffix: true, locale: it })}
                                    {' · '}Aggiornato {formatDistanceToNow(new Date(ticket.updatedAt), { addSuffix: true, locale: it })}
                                </p>
                            </div>
                        </div>

                        {canEdit && (
                            <div className="flex flex-wrap items-center gap-1.5 lg:justify-end">
                                {editMode && (
                                    <>
                                        <Button variant="outline" className="h-8 text-xs px-2.5" onClick={cancelEdit}>
                                            Annulla
                                        </Button>
                                        <Button className="h-8 text-xs gap-1.5 px-2.5" onClick={saveEdit} disabled={saving || descriptionImagesUploading}>
                                            {saving && <Loader2 className="h-3 w-3 animate-spin" />}
                                            <Save className="h-3 w-3" />
                                            Salva
                                        </Button>
                                    </>
                                )}
                                {canDelete && (
                                    <Button variant="destructive" className="h-8 w-8 p-0" onClick={() => setDeleteConfirmOpen(true)}>
                                        <Trash2 className="h-3.5 w-3.5" />
                                    </Button>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Quick meta row */}
                    <div className="ml-9 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                        {/* Prodotto */}
                        <span className="flex items-center gap-1 text-xs font-medium text-foreground">
                            <FileIcon className="h-3 w-3 text-muted-foreground" />
                            <span>{ticket.productName || 'Nessun prodotto'}</span>
                        </span>
                        {ticket.type === 'development' && ticket.developmentCategoryName && (
                            <>
                                <span className="text-muted-foreground/30">|</span>
                                <span className="flex items-center gap-1 text-xs">
                                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: ticket.developmentCategoryColor }} />
                                    {ticket.developmentCategoryName}
                                </span>
                            </>
                        )}
                        {ticket.type === 'development' && ticket.productModuleCode && (
                            <>
                                <span className="text-muted-foreground/30">|</span>
                                <span className="font-mono text-xs">{ticket.productModuleCode}</span>
                            </>
                        )}
                        {isOperator && <>
                            <span className="text-muted-foreground/30">|</span>
                            <span className="flex items-center gap-1">
                                <Clock className={cn('h-3 w-3', isOverHours ? 'text-amber-500' : 'text-primary')} />
                                {ticket.actualHours}h
                                {ticket.estimatedHours ? <span className="text-muted-foreground/70">/ {ticket.estimatedHours}h</span> : null}
                                {ticket.estimatedHours && ticket.estimatedHours > 0 && (
                                    <span className={cn('font-medium', isOverHours ? 'text-amber-500' : 'text-primary')}>{hoursPercent}%</span>
                                )}
                            </span>
                        </>}
                        {isOperator && ticket.dueDate && (
                            <span className={cn('flex items-center gap-1', isOverdue && 'text-red-500')}>
                                <Calendar className="h-3 w-3" />
                                Scade {format(new Date(ticket.dueDate), 'dd MMM yyyy', { locale: it })}
                            </span>
                        )}
                        <span className="flex items-center gap-1">
                            <MessageSquare className="h-3 w-3" />
                            {comments.length} commenti
                        </span>
                        <span className="flex items-center gap-1">
                            <Paperclip className="h-3 w-3" />
                            {attachments.length} allegati
                        </span>
                    </div>

                    {/* Ticket aperto da email: mittente non ancora censito */}
                    {ticket.source === 'email' && ticket.senderEmail && (
                        <div className="mt-2 flex flex-wrap items-center gap-2 rounded-md border border-border bg-muted/40 px-2.5 py-1.5 text-xs">
                            <Mail className="h-3 w-3 text-primary" />
                            <span className="text-muted-foreground">Ticket ricevuto via email da</span>
                            <a
                                href={`mailto:${ticket.senderEmail}`}
                                className="font-medium text-primary hover:underline"
                            >
                                {ticket.senderName ? `${ticket.senderName} <${ticket.senderEmail}>` : ticket.senderEmail}
                            </a>
                            {!ticket.clientId && (
                                <Badge variant="outline" className="h-5 py-0 text-[11px]">
                                    Cliente non associato
                                </Badge>
                            )}
                        </div>
                    )}
                </div>

                {/* ── Main Layout ── */}
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
                    {/* Corpo issue: descrizione, attività e allegati nello stesso flusso */}
                    <div
                        className="min-w-0 space-y-3 rounded-xl border bg-card px-4 py-2 sm:px-6 lg:h-[calc(100dvh-13rem)] lg:min-h-[32rem] lg:max-h-[calc(100dvh-6rem)] lg:resize-y lg:overflow-y-auto lg:[scrollbar-gutter:stable]"
                        title="Scorri il contenuto o trascina il bordo inferiore per ridimensionarlo"
                    >
                        <div className="space-y-3">

                            {/* Tab: Dettagli */}
                            <div className="space-y-3">
                                <Card className="border-0 shadow-none">
                                    <CardHeader className="border-b px-0 py-3">
                                        <CardTitle className="text-sm flex items-center gap-1.5">
                                            <FileText className="h-3.5 w-3.5" />
                                            Descrizione
                                        </CardTitle>
                                    </CardHeader>
                                    <CardContent className="px-0 pb-4 pt-4">
                                        {editMode ? (
                                            <MarkdownEditor
                                                value={editForm.description || ''}
                                                onChange={description => setEditForm(p => ({ ...p, description }))}
                                                placeholder="Descrivi il problema, il comportamento atteso e i criteri di accettazione…"
                                                minHeight="min-h-64"
                                                disabled={saving}
                                                onImageUpload={handleImageUpload}
                                                onImageUploadStateChange={setDescriptionImagesUploading}
                                            />
                                        ) : (
                                            ticket.description ? (
                                                <MarkdownContent content={ticket.description} />
                                            ) : (
                                                <p className="text-xs text-muted-foreground/50 italic">Nessuna descrizione</p>
                                            )
                                        )}
                                    </CardContent>
                                </Card>
                            </div>

                            {/* Tab: Commenti */}
                            <div>
                                <Card className="border-0 shadow-none">
                                    <CardHeader className="border-b px-0 py-3">
                                        <CardTitle className="text-sm flex items-center gap-1.5">
                                            <MessageSquare className="h-3.5 w-3.5" />
                                            Attività e commenti
                                        </CardTitle>
                                    </CardHeader>
                                    <CardContent className="space-y-3 px-0 pb-4 pt-4">
                                        {comments.length === 0 && (
                                            <p className="text-xs text-muted-foreground/50 italic text-center py-3">
                                                Nessun commento ancora. Sii il primo a commentare!
                                            </p>
                                        )}

                                        {comments.map(comment => (
                                            <div key={comment.id} className="flex gap-2">
                                                <Avatar className="h-5 w-5 flex-shrink-0">
                                                    <AvatarFallback className="text-[10px] bg-primary/10 text-primary">
                                                        {comment.authorFirstName?.[0]}{comment.authorLastName?.[0]}
                                                    </AvatarFallback>
                                                </Avatar>
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-baseline gap-1.5 mb-0.5">
                                                        <span className="text-xs font-semibold">{comment.authorFirstName} {comment.authorLastName}</span>
                                                        <span className="text-xs text-muted-foreground">
                                                            {format(new Date(comment.createdAt), 'dd MMM yyyy, HH:mm', { locale: it })}
                                                        </span>
                                                    </div>
                                                    <div className="rounded-lg border bg-secondary/25 p-3">
                                                        <MarkdownContent content={comment.content} className="text-xs leading-5" />
                                                    </div>
                                                </div>
                                            </div>
                                        ))}

                                        {user && (
                                            <>
                                                <Separator />
                                                <div className="flex gap-2">
                                                    <Avatar className="h-5 w-5 flex-shrink-0">
                                                        <AvatarFallback className="text-[10px] bg-primary/10 text-primary">
                                                            {user.firstName?.[0]}{user.lastName?.[0]}
                                                        </AvatarFallback>
                                                    </Avatar>
                                                    <div className="flex-1 space-y-1">
                                                        <MarkdownEditor
                                                            placeholder="Scrivi un commento in Markdown…"
                                                            value={newComment}
                                                            onChange={setNewComment}
                                                            compact
                                                            minHeight="min-h-24"
                                                            onModEnter={handleSubmitComment}
                                                            disabled={submittingComment}
                                                            onImageUpload={handleImageUpload}
                                                            onImageUploadStateChange={setCommentImagesUploading}
                                                        />
                                                        <div className="flex items-center justify-between">
                                                            <p className="text-xs text-muted-foreground">Ctrl+Invio per inviare</p>
                                                            <Button
                                                                size="sm"
                                                                className="h-6 text-xs gap-1 px-2"
                                                                disabled={!newComment.trim() || submittingComment || commentImagesUploading}
                                                                onClick={handleSubmitComment}
                                                            >
                                                                {submittingComment ? (
                                                                    <Loader2 className="h-3 w-3 animate-spin" />
                                                                ) : (
                                                                    <Send className="h-3 w-3" />
                                                                )}
                                                                Invia
                                                            </Button>
                                                        </div>
                                                    </div>
                                                </div>
                                            </>
                                        )}
                                    </CardContent>
                                </Card>
                            </div>

                            {/* Tab: Allegati */}
                            <div>
                                <Card className="border-0 shadow-none">
                                    <CardHeader className="border-b px-0 py-3">
                                        <div className="flex items-center justify-between">
                                            <CardTitle className="text-sm flex items-center gap-1.5">
                                                <Paperclip className="h-3.5 w-3.5" />
                                                Allegati ({attachments.length})
                                            </CardTitle>
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                className="h-6 gap-1 text-xs px-2"
                                                onClick={() => fileInputRef.current?.click()}
                                                disabled={uploadingFile}
                                            >
                                                {uploadingFile ? (
                                                    <Loader2 className="h-3 w-3 animate-spin" />
                                                ) : (
                                                    <Upload className="h-3 w-3" />
                                                )}
                                                Carica
                                            </Button>
                                        </div>
                                    </CardHeader>
                                    <CardContent className="space-y-2 px-0 pb-4 pt-4">
                                        <div
                                            className={cn(
                                                'border-2 border-dashed rounded-lg p-2.5 text-center transition-all duration-200 cursor-pointer',
                                                dragOver
                                                    ? 'border-primary bg-primary/5'
                                                    : 'border-muted-foreground/20 hover:border-primary/40 hover:bg-secondary/20'
                                            )}
                                            onDragOver={e => { e.preventDefault(); setDragOver(true); }}
                                            onDragLeave={() => setDragOver(false)}
                                            onDrop={e => {
                                                e.preventDefault();
                                                setDragOver(false);
                                                handleFileUpload(e.dataTransfer.files);
                                            }}
                                            onClick={() => fileInputRef.current?.click()}
                                        >
                                            <Upload className="h-4 w-4 text-muted-foreground/40 mx-auto mb-0.5" />
                                            <p className="text-xs text-muted-foreground">
                                                {uploadingFile ? 'Caricamento in corso...' : 'Trascina i file qui o clicca per selezionarli'}
                                            </p>
                                            <p className="text-xs text-muted-foreground/50">Max 20 MB per file</p>
                                        </div>

                                        {attachments.length > 0 && (
                                            <div className="space-y-1">
                                                {attachments.map(att => {
                                                    const FileIco = getFileIcon(att.mimeType);
                                                    return (
                                                        <div
                                                            key={att.id}
                                                            className="flex items-center gap-2 p-1.5 rounded-md bg-secondary/30 hover:bg-secondary/50 transition-colors group"
                                                        >
                                                            <div className="flex-shrink-0 w-6 h-6 rounded-md bg-primary/10 flex items-center justify-center">
                                                                <FileIco className="h-3 w-3 text-primary" />
                                                            </div>
                                                            <div className="flex-1 min-w-0">
                                                                <p className="text-sm font-medium truncate">{att.fileName}</p>
                                                                <p className="text-xs text-muted-foreground">
                                                                    {formatFileSize(att.fileSize)} · {att.uploaderFirstName} {att.uploaderLastName}
                                                                </p>
                                                            </div>
                                                            <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                                                                <Button variant="ghost" size="icon" className="h-6 w-6" asChild>
                                                                    <a href={att.url ?? att.filePath} download={att.fileName} target="_blank" rel="noreferrer">
                                                                        <Download className="h-3 w-3" />
                                                                    </a>
                                                                </Button>
                                                                {isOperator && (
                                                                    <Button
                                                                        variant="ghost"
                                                                        size="icon"
                                                                        className="h-6 w-6 hover:text-destructive"
                                                                        onClick={() => handleDeleteAttachment(att.id)}
                                                                    >
                                                                        <X className="h-3 w-3" />
                                                                    </Button>
                                                                )}
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        )}

                                        {attachments.length === 0 && !uploadingFile && (
                                            <p className="text-xs text-muted-foreground/50 italic text-center py-1">Nessun allegato</p>
                                        )}
                                    </CardContent>
                                </Card>
                            </div>

                            {/* Tab: Time Tracking */}
                            {isOperator && (
                                <div>
                                    <Card className="border-0 shadow-none">
                                        <CardHeader className="border-b px-0 py-3">
                                            <div className="flex items-center justify-between">
                                                <CardTitle className="text-sm flex items-center gap-1.5">
                                                    <Clock className="h-3.5 w-3.5" />
                                                    Tempo registrato
                                                </CardTitle>
                                                <Button size="sm" variant="outline" className="h-6 gap-1 text-xs px-2" onClick={() => {
                                                    setEditingActivity(null);
                                                    setTimeEntryDialogOpen(true);
                                                }}>
                                                    <Plus className="h-3 w-3" />
                                                    Aggiungi
                                                </Button>
                                            </div>
                                        </CardHeader>
                                        <CardContent className="space-y-3 px-0 pb-4 pt-4">
                                            {timeSummary.length > 0 && (
                                                <div className="space-y-1.5">
                                                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Riepilogo per Operatore</p>
                                                    {timeSummary.map((summary) => (
                                                        <div key={summary.userId} className="flex items-center justify-between p-1.5 rounded-md bg-secondary/30">
                                                            <div className="flex items-center gap-1.5">
                                                                <Avatar className="h-5 w-5">
                                                                    <AvatarFallback className="text-[10px] bg-primary/10 text-primary">
                                                                        {summary.firstName?.[0]}{summary.lastName?.[0]}
                                                                    </AvatarFallback>
                                                                </Avatar>
                                                                <div>
                                                                    <p className="text-xs font-medium">{summary.firstName} {summary.lastName}</p>
                                                                    <p className="text-xs text-muted-foreground">{summary.entryCount} attività</p>
                                                                </div>
                                                            </div>
                                                            <div className="text-right">
                                                                <p className="text-xs font-bold">{summary.totalHours}h</p>
                                                                <div className="flex gap-1.5 text-xs">
                                                                    <span className="text-emerald-600">{summary.billableHours.toLocaleString('it-IT', { maximumFractionDigits: 2 })}h fatt.</span>
                                                                    <span className="text-muted-foreground">{summary.nonBillableHours.toLocaleString('it-IT', { maximumFractionDigits: 2 })}h non fatt.</span>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}

                                            {timeEntries.length > 0 && (
                                                <div className="space-y-1">
                                                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Attività recenti</p>
                                                    {timeEntries.slice(0, 5).map((entry) => (
                                                        <div key={entry.id} className="flex items-center justify-between p-1.5 rounded-md hover:bg-secondary/30 transition-colors group">
                                                            <div className="flex items-center gap-1.5 min-w-0">
                                                                <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${entry.commessaBillable ? 'bg-emerald-500' : 'bg-gray-400'}`} />
                                                                <div className="flex-1 min-w-0">
                                                                    <p className="text-sm font-medium truncate">{entry.title}</p>
                                                                    <p className="text-xs text-muted-foreground truncate">{entry.creatorFirstName} {entry.creatorLastName} · {statusConfig[entry.status]?.label || entry.status}</p>
                                                                </div>
                                                            </div>
                                                            <div className="flex items-center gap-2 flex-shrink-0">
                                                                <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground">
                                                                    <Calendar className="h-3 w-3" />
                                                                    {format(parseISO(entry.startAt), 'dd/MM/yyyy')}
                                                                </span>
                                                                <span className="text-sm font-medium">{(entry.durationMinutes / 60).toLocaleString('it-IT', { maximumFractionDigits: 2 })}h</span>
                                                                {entry.creatorId === user?.id && (
                                                                    <>
                                                                        <Button variant="ghost" size="icon" className="h-5 w-5 opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => { setEditingActivity(entry); setTimeEntryDialogOpen(true); }}>
                                                                            <Pencil className="h-2.5 w-2.5" />
                                                                        </Button>
                                                                        <Button
                                                                            variant="ghost"
                                                                            size="icon"
                                                                            className="h-5 w-5 opacity-0 group-hover:opacity-100 transition-opacity"
                                                                            onClick={async () => {
                                                                                try {
                                                                                    await deleteActivity(entry.id);
                                                                                    setTimeEntries(await getActivities({ ticketId }));
                                                                                    setTicket(await getTicketById(ticketId));
                                                                                } catch (err) {
                                                                                    console.error('Error deleting activity:', err);
                                                                                }
                                                                            }}
                                                                        >
                                                                            <X className="h-2.5 w-2.5 text-muted-foreground hover:text-destructive" />
                                                                        </Button>
                                                                    </>
                                                                )}
                                                            </div>
                                                        </div>
                                                    ))}
                                                    {timeEntries.length > 5 && (
                                                        <p className="text-xs text-muted-foreground text-center pt-1">
                                                            +{timeEntries.length - 5} altre attività
                                                        </p>
                                                    )}
                                                </div>
                                            )}

                                            {timeEntries.length === 0 && (
                                                <p className="text-xs text-muted-foreground/50 italic text-center py-3">
                                                    Nessuna attività registrata sul ticket
                                                </p>
                                            )}
                                        </CardContent>
                                    </Card>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Right: Sidebar Info */}
                    <aside className="h-fit space-y-3 rounded-xl border bg-secondary/20 p-4 lg:sticky lg:top-4">
                        <p className="mb-1 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Proprietà</p>
                        {/* Card 1: Riferimenti */}
                        <Card className="gap-2 border-0 bg-transparent py-0 shadow-none">
                            {hasReferences && (
                                <CardHeader className="px-0 py-0">
                                    <CardTitle className="text-xs">Riferimenti</CardTitle>
                                </CardHeader>
                            )}
                            <CardContent className="space-y-2 px-0 pb-0 pt-0">
                                <div className="space-y-1.5">
                                    <Label className="text-xs">Prodotto</Label>
                                    {editMode && isOperator ? (
                                        <EntityAutocomplete
                                            id="ticket-edit-product"
                                            inputClassName="h-8 text-xs"
                                            value={productSelection}
                                            options={products.filter(product => product.isActive).map(product => ({
                                                id: product.id,
                                                label: product.name,
                                                title: product.name,
                                            }))}
                                            placeholder="Nessun prodotto"
                                            invalid={Boolean(productSelection.text && !productSelection.selectedId)}
                                            onChange={selection => {
                                                setProductSelection(selection);
                                                setModuleSelection({ text: '', selectedId: null });
                                                setEditForm(previous => ({
                                                    ...previous,
                                                    productId: selection.selectedId,
                                                    productModuleId: null,
                                                }));
                                            }}
                                        />
                                    ) : (
                                        <p className="text-xs font-medium">{ticket.productName || 'Nessun prodotto'}</p>
                                    )}
                                </div>

                                {ticket.type === 'development' && (
                                    <div className="space-y-3">
                                        <div className="space-y-1.5">
                                            <Label className="text-xs">Categoria</Label>
                                            {editMode ? (
                                                <EntityAutocomplete
                                                    id="ticket-edit-category"
                                                    inputClassName="h-8 text-xs"
                                                    value={categorySelection}
                                                    options={developmentCategories.filter(category => category.isActive).map(category => ({
                                                        id: category.id,
                                                        label: category.name,
                                                        title: category.name,
                                                    }))}
                                                    placeholder="Nessuna categoria"
                                                    invalid={Boolean(categorySelection.text && !categorySelection.selectedId)}
                                                    onChange={selection => {
                                                        setCategorySelection(selection);
                                                        setEditForm(previous => ({ ...previous, developmentCategoryId: selection.selectedId }));
                                                    }}
                                                />
                                            ) : (
                                                <p className="text-xs font-medium">{ticket.developmentCategoryName || 'Nessuna'}</p>
                                            )}
                                        </div>
                                        <div className="space-y-1.5">
                                            <Label className="text-xs">Modulo</Label>
                                            {editMode ? (
                                                <EntityAutocomplete
                                                    id="ticket-edit-module"
                                                    inputClassName="h-8 text-xs"
                                                    value={moduleSelection}
                                                    options={productModules.map(productModule => ({
                                                        id: productModule.id,
                                                        label: `${productModule.code} · ${productModule.description}`,
                                                        title: productModule.code,
                                                        description: productModule.description,
                                                        searchText: `${productModule.group} ${productModule.code} ${productModule.description}`,
                                                    }))}
                                                    placeholder="Nessun modulo"
                                                    disabled={!editForm.productId}
                                                    invalid={Boolean(moduleSelection.text && !moduleSelection.selectedId)}
                                                    onChange={selection => {
                                                        setModuleSelection(selection);
                                                        setEditForm(previous => ({ ...previous, productModuleId: selection.selectedId }));
                                                    }}
                                                />
                                            ) : (
                                                <p className="font-mono text-xs font-medium">{ticket.productModuleCode || 'Nessuno'}</p>
                                            )}
                                        </div>
                                    </div>
                                )}

                                <Separator />

                                {/* Persone */}
                                <div className="flex items-center gap-4">
                                    <div className="flex-1">
                                        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-0.5">Assegnato a</p>
                                        {editMode && isOperator ? (
                                            <EntityAutocomplete
                                                id="ticket-edit-assignee"
                                                inputClassName="h-7 text-xs"
                                                value={assigneeSelection}
                                                options={allUsers
                                                    .filter(person => person.isActive && person.role !== 'client' && person.role !== 'client_admin')
                                                    .map(person => ({
                                                        id: person.id,
                                                        label: `${person.firstName} ${person.lastName}`,
                                                        title: `${person.firstName} ${person.lastName}`,
                                                        description: person.position || person.role,
                                                        searchText: `${person.firstName} ${person.lastName} ${person.email}`,
                                                    }))}
                                                placeholder="Non assegnato"
                                                invalid={Boolean(assigneeSelection.text && !assigneeSelection.selectedId)}
                                                onChange={selection => {
                                                    setAssigneeSelection(selection);
                                                    setEditForm(previous => ({ ...previous, assigneeId: selection.selectedId }));
                                                }}
                                            />
                                        ) : (
                                            ticket.assigneeFirstName ? (
                                                <div className="flex items-center gap-1.5">
                                                    <Avatar className="h-5 w-5">
                                                        <AvatarFallback className="text-[10px] bg-primary/10 text-primary">{ticket.assigneeFirstName[0]}{ticket.assigneeLastName?.[0]}</AvatarFallback>
                                                    </Avatar>
                                                    <span className="text-xs font-medium">{ticket.assigneeFirstName} {ticket.assigneeLastName}</span>
                                                </div>
                                            ) : (
                                                <span className="text-xs text-muted-foreground">Non assegnato</span>
                                            )
                                        )}
                                    </div>
                                    <div className="flex-1">
                                        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-0.5">Creato da</p>
                                        <div className="flex items-center gap-1.5">
                                            <Avatar className="h-5 w-5">
                                                <AvatarFallback className="text-[10px] bg-secondary">{ticket.creatorFirstName?.[0]}{ticket.creatorLastName?.[0]}</AvatarFallback>
                                            </Avatar>
                                            <span className="text-xs font-medium">{ticket.creatorFirstName} {ticket.creatorLastName}</span>
                                        </div>
                                    </div>
                                </div>

                                <Separator />
                                        <div>
                                            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-0.5">Cliente</p>
                                            {editMode && isOperator ? (
                                                <EntityAutocomplete
                                                    id="ticket-edit-client"
                                                    inputClassName="h-8 text-xs"
                                                    value={clientSelection}
                                                    options={clients.filter(client => client.isActive).map(client => ({
                                                        id: client.id,
                                                        label: client.name,
                                                        title: client.name,
                                                        searchText: `${client.name} ${client.vatNumber ?? ''}`,
                                                    }))}
                                                    placeholder="Interno"
                                                    invalid={Boolean(clientSelection.text && !clientSelection.selectedId)}
                                                    onChange={selection => {
                                                        setClientSelection(selection);
                                                        setCommessaSelection({ text: '', selectedId: null });
                                                        setEditForm(previous => ({
                                                            ...previous,
                                                            clientId: selection.selectedId,
                                                            commessaId: null,
                                                        }));
                                                    }}
                                                />
                                            ) : (
                                                <div className="rounded-md border border-primary/10 bg-primary/5 p-1.5">
                                                    <p className="text-xs font-semibold text-primary">{ticket.clientName || 'Interno'}</p>
                                                </div>
                                            )}
                                        </div>
                                <Separator />
                                        <div>
                                            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-0.5">Commessa</p>
                                            {editMode && isOperator ? (
                                                <EntityAutocomplete
                                                    id="ticket-edit-commessa"
                                                    inputClassName="h-7 text-xs"
                                                    value={commessaSelection}
                                                    options={commesse
                                                        .filter(commessa => commessa.status === 'active' && (!editForm.clientId || commessa.clientId === editForm.clientId))
                                                        .map(commessa => ({
                                                            id: commessa.id,
                                                            label: `${commessa.code} · ${commessa.name}`,
                                                            title: commessa.code,
                                                            description: commessa.name,
                                                            searchText: `${commessa.code} ${commessa.name} ${commessa.clientName}`,
                                                        }))}
                                                    placeholder="Nessuna commessa"
                                                    invalid={Boolean(commessaSelection.text && !commessaSelection.selectedId)}
                                                    onChange={selection => {
                                                        setCommessaSelection(selection);
                                                        setEditForm(previous => ({ ...previous, commessaId: selection.selectedId }));
                                                    }}
                                                />
                                            ) : (
                                                ticket.commessaId ? (
                                                    <div
                                                        className={cn('p-2 rounded-md bg-secondary/30', isOperator && 'hover:bg-secondary/50 transition-colors cursor-pointer group')}
                                                        onClick={() => { if (isOperator && commessa) router.push(`/commesse/${commessa.id}`); }}
                                                    >
                                                        <div className="flex items-center justify-between">
                                                            <div>
                                                                <p className="text-xs font-semibold group-hover:text-primary transition-colors">{ticket.commessaName}</p>
                                                                <p className="text-xs text-muted-foreground font-mono">{ticket.commessaCode}</p>
                                                            </div>
                                                            {commessa && (
                                                                <Badge variant="outline" className={`text-xs py-0.5 h-5 ${commessa.status === 'active' ? 'bg-emerald-500/10 text-emerald-600 border-emerald-200' : commessa.status === 'completed' ? 'bg-blue-500/10 text-blue-600 border-blue-200' : 'bg-gray-500/10 text-gray-600 border-gray-200'}`}>
                                                                    {commessa.status === 'active' ? 'Attiva' : commessa.status === 'completed' ? 'Completata' : commessa.status === 'on_hold' ? 'In Pausa' : 'Annullata'}
                                                                </Badge>
                                                            )}
                                                        </div>
                                                        {commessa && (
                                                            <div className="mt-1">
                                                                <div className="flex justify-between text-[11px] text-muted-foreground mb-0.5">
                                                                    <span>Avanzamento</span>
                                                                    <span>{commessa.progress}%</span>
                                                                </div>
                                                                <Progress value={commessa.progress} className="h-1" />
                                                            </div>
                                                        )}
                                                    </div>
                                                ) : (
                                                    <p className="text-xs text-muted-foreground/50 italic">Nessuna commessa</p>
                                                )
                                            )}
                                        </div>
                                {isOperator && (
                                    <>
                                        <Separator />
                                        <div className="space-y-1.5">
                                            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Tags</p>
                                            {editMode ? (
                                                <div className="space-y-1.5">
                                                    <div className="flex gap-1.5">
                                                        <Input
                                                            placeholder="Aggiungi un tag..."
                                                            value={tagInput}
                                                            onChange={e => setTagInput(e.target.value)}
                                                            onKeyDown={e => {
                                                                if (e.key === 'Enter') {
                                                                    e.preventDefault();
                                                                    addEditTag();
                                                                }
                                                            }}
                                                            className="h-7 flex-1 text-xs"
                                                        />
                                                        <Button type="button" variant="outline" size="sm" onClick={addEditTag} className="h-7 w-7 shrink-0 p-0">
                                                            <Plus className="h-3 w-3" />
                                                        </Button>
                                                    </div>
                                                    <div className="flex flex-wrap gap-1">
                                                        {editTags.map(tag => (
                                                            <Badge key={tag} variant="secondary" className="gap-0.5 pr-0.5 text-xs">
                                                                {tag}
                                                                <button
                                                                    type="button"
                                                                    onClick={() => removeEditTag(tag)}
                                                                    className="ml-0.5 rounded-full p-0.5 hover:bg-destructive/20"
                                                                    aria-label={`Rimuovi il tag ${tag}`}
                                                                >
                                                                    <X className="h-2 w-2" />
                                                                </button>
                                                            </Badge>
                                                        ))}
                                                    </div>
                                                </div>
                                            ) : ticket.tags.length > 0 ? (
                                                <div className="flex flex-wrap gap-1">
                                                    {ticket.tags.map(tag => (
                                                        <Badge key={tag} variant="secondary" className="text-xs">
                                                            <Tag className="mr-0.5 h-2 w-2" />
                                                            {tag}
                                                        </Badge>
                                                    ))}
                                                </div>
                                            ) : (
                                                <p className="text-xs italic text-muted-foreground/50">Nessun tag</p>
                                            )}
                                        </div>
                                    </>
                                )}
                            </CardContent>
                        </Card>

                        {/* Card 2: Metriche */}
                        {isOperator && <Card className="gap-2 border-0 bg-transparent py-0 shadow-none">
                            {hasMetrics && (
                                <CardHeader className="px-0 py-0">
                                    <CardTitle className="text-xs">Metriche</CardTitle>
                                </CardHeader>
                            )}
                            <CardContent className="space-y-2 px-0 pb-0 pt-0">
                                {editMode ? (
                                    <div className="space-y-1.5">
                                        <div className="space-y-0.5">
                                            <Label className="text-xs">Stato</Label>
                                            <Select
                                                value={editForm.status || ticket.status}
                                                onValueChange={value => setEditForm(previous => ({ ...previous, status: value as AppTicket['status'] }))}
                                            >
                                                <SelectTrigger className={cn('h-8 text-xs font-medium', selectedStatus.bgColor, selectedStatus.color)}><SelectValue /></SelectTrigger>
                                                <SelectContent>
                                                    {(ticket.type === 'development' ? developmentStatusOptions : supportStatusOptions).map(option => {
                                                        const optionStatus = statusConfig[option.value];
                                                        const OptionIcon = optionStatus.icon;
                                                        return (
                                                            <SelectItem key={option.value} value={option.value}>
                                                                <span className={cn('flex items-center gap-1.5', optionStatus.color)}>
                                                                    <OptionIcon className={cn('h-3 w-3', optionStatus.color)} />
                                                                    {option.label}
                                                                </span>
                                                            </SelectItem>
                                                        );
                                                    })}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <div className="space-y-0.5">
                                            <Label className="text-xs">Priorità</Label>
                                            <Select
                                                value={editForm.priority || 'medium'}
                                                onValueChange={v => setEditForm(p => ({ ...p, priority: v as AppTicket['priority'] }))}
                                            >
                                                <SelectTrigger className="text-xs h-7">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="low">Bassa</SelectItem>
                                                    <SelectItem value="medium">Media</SelectItem>
                                                    <SelectItem value="high">Alta</SelectItem>
                                                    <SelectItem value="critical">Critica</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <div className="space-y-0.5">
                                            <Label className="text-xs">Ore stimate</Label>
                                            <Input
                                                type="number"
                                                min={0}
                                                step={0.5}
                                                value={editForm.estimatedHours ?? ''}
                                                onChange={e => setEditForm(p => ({ ...p, estimatedHours: e.target.value ? Number(e.target.value) : null }))}
                                                className="h-7 text-xs"
                                            />
                                        </div>
                                        <div className="space-y-0.5">
                                            <Label className="text-xs">Scadenza</Label>
                                            <SmartDateInput
                                                value={editForm.dueDate || ''}
                                                onValueChange={value => setEditForm(previous => ({ ...previous, dueDate: value || null }))}
                                                onValidityChange={setDueDateValid}
                                                className="h-7 text-xs"
                                            />
                                        </div>
                                    </div>
                                ) : (
                                    <div className="space-y-1.5 text-xs">
                                        <div className="flex justify-between items-center">
                                            <span className="text-muted-foreground">Codice</span>
                                            <span className="font-mono font-medium">{ticket.code}</span>
                                        </div>
                                        <Separator />
                                        <div className="flex justify-between items-center">
                                            <span className="text-muted-foreground">Stato</span>
                                            <Badge variant="outline" className={cn('gap-1 px-1.5 py-0 text-[10px]', status.bgColor, status.color)}>
                                                <StatusIcon className="h-2.5 w-2.5" /> {ticket.type === 'development' && ticket.status === 'in_progress' ? 'In sviluppo' : status.label}
                                            </Badge>
                                        </div>
                                        <div className="flex justify-between items-center">
                                            <span className="text-muted-foreground">Priorità</span>
                                            <span className="font-medium">{priority.label}</span>
                                        </div>
                                        <Separator />
                                        <div className="flex justify-between items-center">
                                            <span className="text-muted-foreground">Creato il</span>
                                            <span className="font-medium">{format(new Date(ticket.createdAt), 'dd MMM yyyy', { locale: it })}</span>
                                        </div>
                                        <div className="flex justify-between items-center">
                                            <span className="text-muted-foreground">Aggiornato il</span>
                                            <span className="font-medium">{format(new Date(ticket.updatedAt), 'dd MMM yyyy', { locale: it })}</span>
                                        </div>
                                        {ticket.dueDate && (
                                            <div className="flex justify-between items-center">
                                                <span className="text-muted-foreground">Scadenza</span>
                                                <span className={cn('font-medium', isOverdue && 'text-red-500')}>
                                                    {format(new Date(ticket.dueDate), 'dd MMM yyyy', { locale: it })}
                                                </span>
                                            </div>
                                        )}
                                        {isOperator && (
                                            <>
                                                <Separator />
                                                <div className="flex justify-between items-center">
                                                    <span className="text-muted-foreground">Ore effettive</span>
                                                    <span className="font-medium">{ticket.actualHours}h</span>
                                                </div>
                                                {ticket.estimatedHours && (
                                                    <div className="flex justify-between items-center">
                                                        <span className="text-muted-foreground">Ore stimate</span>
                                                        <span className="font-medium">{ticket.estimatedHours}h</span>
                                                    </div>
                                                )}
                                                {ticket.estimatedHours && ticket.estimatedHours > 0 && (
                                                    <div className="pt-0.5">
                                                        <div className="flex justify-between text-xs text-muted-foreground mb-0.5">
                                                            <span>Avanzamento ore</span>
                                                            <span className={cn(isOverHours && 'text-amber-600')}>{hoursPercent}%</span>
                                                        </div>
                                                        <Progress value={Math.min(hoursPercent, 100)} className="h-1" />
                                                    </div>
                                                )}
                                            </>
                                        )}
                                        <Separator />
                                        <div className="flex justify-between items-center">
                                            <span className="text-muted-foreground">Commenti</span>
                                            <Badge variant="outline" className="text-xs py-0.5 h-5">{comments.length}</Badge>
                                        </div>
                                        <div className="flex justify-between items-center">
                                            <span className="text-muted-foreground">Allegati</span>
                                            <Badge variant="outline" className="text-xs py-0.5 h-5">{attachments.length}</Badge>
                                        </div>
                                    </div>
                                )}
                            </CardContent>
                        </Card>}
                    </aside>
                </div>
            </div>

            <input
                ref={fileInputRef}
                type="file"
                multiple
                className="hidden"
                onChange={e => e.target.files && handleFileUpload(e.target.files)}
            />

            <ActivityFormDialog
                open={timeEntryDialogOpen}
                onOpenChange={setTimeEntryDialogOpen}
                activity={editingActivity}
                initialTicketId={ticket.id}
                initialClientId={ticket.clientId}
                initialCommessaId={ticket.commessaId}
                onSaved={async () => {
                    setTimeEntries(await getActivities({ ticketId }));
                    setTicket(await getTicketById(ticketId));
                }}
            />

            {/* ── Delete Confirmation Dialog ── */}
            <Dialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle className="text-red-600 flex items-center gap-2">
                            <Trash2 className="h-5 w-5" />
                            Elimina Ticket
                        </DialogTitle>
                        <DialogDescription>
                            Sei sicuro di voler eliminare il ticket <strong>{ticket.code}</strong>?
                            Questa azione è irreversibile e cancellerà anche commenti e allegati associati.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setDeleteConfirmOpen(false)}>
                            Annulla
                        </Button>
                        <Button variant="destructive" className="gap-2" onClick={handleDelete}>
                            <Trash2 className="h-4 w-4" />
                            Elimina Ticket
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
