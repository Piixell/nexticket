'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import TopBar from '@/components/layout/topbar';
import { MarkdownContent, MarkdownEditor } from '@/components/tickets/markdown-editor';
import { useApp } from '@/lib/context';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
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
} from 'lucide-react';
import {
    getTicketById,
    getTicketComments,
    updateTicket,
    deleteTicket,
    createTicketComment,
    getTicketTimeEntries,
    getTicketTimeEntrySummary,
    createTicketTimeEntry,
    deleteTicketTimeEntry,
    getTicketAttachments,
    uploadTicketAttachment,
    deleteTicketAttachment,
    type AppTicket,
    type AppTicketComment,
    type TicketInput,
    type AppTicketTimeEntry,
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
    const [editTags, setEditTags] = useState<string[]>([]);
    const [tagInput, setTagInput] = useState('');
    const [saving, setSaving] = useState(false);
    const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

    const [newComment, setNewComment] = useState('');
    const [submittingComment, setSubmittingComment] = useState(false);

    const [attachments, setAttachments] = useState<AppTicketAttachment[]>([]);
    const [uploadingFile, setUploadingFile] = useState(false);
    const [dragOver, setDragOver] = useState(false);
    const fileInputRef = React.useRef<HTMLInputElement>(null);

    const [timeEntries, setTimeEntries] = useState<AppTicketTimeEntry[]>([]);
    const [timeSummary, setTimeSummary] = useState<TicketTimeSummary[]>([]);
    const [timeEntryDialogOpen, setTimeEntryDialogOpen] = useState(false);
    const [timeEntryForm, setTimeEntryForm] = useState({
        startTime: '',
        endTime: '',
        hours: 0,
        description: '',
        activityType: 'development',
        billable: true,
    });
    const [submittingTimeEntry, setSubmittingTimeEntry] = useState(false);
    const [customHours, setCustomHours] = useState('');

    const hoursOptions = [
        0.25, 0.50, 0.75, 1, 1.25, 1.50, 1.75, 2, 2.25, 2.50, 2.75, 3, 3.25, 3.50, 3.75, 4,
        4.25, 4.50, 4.75, 5, 5.25, 5.50, 5.75, 6, 6.25, 6.50, 6.75, 7, 7.25, 7.50, 7.75, 8
    ];

    const isOperator = user?.role !== 'client' && user?.role !== 'client_admin';
    const canEdit = isOperator && (
        ticket?.type === 'development' || user?.role === 'admin' || user?.role === 'manager' ||
        user?.id === ticket?.assigneeId || user?.id === ticket?.creatorId
    );
    const canDelete =
        user?.role === 'admin' ||
        (ticket?.type === 'development' && user?.role === 'manager');

    const loadData = useCallback(async () => {
        try {
            setLoading(true);
            const [ticketData, commentsData, commData, usersData, timeEntriesData, timeSummaryData, attachmentsData, productsData, categoriesData, clientsData] = await Promise.all([
                getTicketById(ticketId),
                getTicketComments(ticketId),
                getCommesse(),
                getProfiles(),
                getTicketTimeEntries(ticketId),
                getTicketTimeEntrySummary(ticketId),
                getTicketAttachments(ticketId),
                getProducts(),
                getDevelopmentCategories(),
                getClients(),
            ]);
            setTicket(ticketData);
            setComments(commentsData);
            setCommesse(commData);
            setAllUsers(usersData);
            setTimeEntries(timeEntriesData);
            setTimeSummary(timeSummaryData);
            setAttachments(attachmentsData);
            setProducts(productsData);
            setDevelopmentCategories(categoriesData);
            setClients(clientsData);
        } catch (err) {
            console.error('Error loading ticket:', err);
        } finally {
            setLoading(false);
        }
    }, [ticketId]);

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

    useEffect(() => { loadData(); }, [loadData]);

    useEffect(() => {
        const productId = editForm.productId ?? ticket?.productId;
        if (!productId) {
            setProductModules([]);
            return;
        }
        getProductModules(productId).then(setProductModules).catch(() => setProductModules([]));
    }, [editForm.productId, ticket?.productId]);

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
        setEditTags([...ticket.tags]);
        setEditMode(true);
    };

    const saveEdit = async () => {
        if (!ticket) return;
        try {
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
        if (!newComment.trim() || !user) return;
        try {
            setSubmittingComment(true);
            await createTicketComment(ticketId, user.id, newComment.trim());
            const data = await getTicketComments(ticketId);
            setComments(data);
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
                <TopBar title="Ticket non trovato" />
                <div className="flex flex-col items-center justify-center h-[60vh] gap-4">
                    <Ticket className="h-16 w-16 text-muted-foreground/30" />
                    <p className="text-lg font-medium text-muted-foreground">Ticket non trovato</p>
                    <Button variant="outline" onClick={() => router.push('/tickets')} className="gap-2">
                        <ArrowLeft className="h-4 w-4" />
                        Torna ai Tickets
                    </Button>
                </div>
            </div>
        );
    }

    const status = statusConfig[ticket.status] || statusConfig.open;
    const priority = priorityConfig[ticket.priority] || priorityConfig.medium;
    const StatusIcon = status.icon;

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
                                    {isOverdue && (
                                        <Badge variant="outline" className="text-xs py-0.5 h-5 bg-red-500/10 text-red-600 border-red-200">
                                            Scaduto
                                        </Badge>
                                    )}
                                    {isOverHours && (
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
                                        <Button className="h-8 text-xs gap-1.5 px-2.5" onClick={saveEdit} disabled={saving}>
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
                        <span className="text-muted-foreground/30">|</span>
                        <span className="flex items-center gap-1">
                            <Clock className={cn('h-3 w-3', isOverHours ? 'text-amber-500' : 'text-primary')} />
                            {ticket.actualHours}h
                            {ticket.estimatedHours ? <span className="text-muted-foreground/70">/ {ticket.estimatedHours}h</span> : null}
                            {ticket.estimatedHours && ticket.estimatedHours > 0 && (
                                <span className={cn('font-medium', isOverHours ? 'text-amber-500' : 'text-primary')}>{hoursPercent}%</span>
                            )}
                        </span>
                        {ticket.dueDate && (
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
                                                        />
                                                        <div className="flex items-center justify-between">
                                                            <p className="text-xs text-muted-foreground">Ctrl+Invio per inviare</p>
                                                            <Button
                                                                size="sm"
                                                                className="h-6 text-xs gap-1 px-2"
                                                                disabled={!newComment.trim() || submittingComment}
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
                                                                <Button
                                                                    variant="ghost"
                                                                    size="icon"
                                                                    className="h-6 w-6 hover:text-destructive"
                                                                    onClick={() => handleDeleteAttachment(att.id)}
                                                                >
                                                                    <X className="h-3 w-3" />
                                                                </Button>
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
                                                    const now = new Date();
                                                    const today = now.toISOString().slice(0, 16);
                                                    setTimeEntryForm({
                                                        startTime: today,
                                                        endTime: today,
                                                        hours: 0,
                                                        description: '',
                                                        activityType: 'development',
                                                        billable: true,
                                                    });
                                                    setCustomHours('');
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
                                                                    <p className="text-xs text-muted-foreground">{summary.entryCount} sessioni</p>
                                                                </div>
                                                            </div>
                                                            <div className="text-right">
                                                                <p className="text-xs font-bold">{summary.totalHours}h</p>
                                                                <div className="flex gap-1.5 text-xs">
                                                                    <span className="text-emerald-600">{summary.billableHours}h fatt.</span>
                                                                    <span className="text-muted-foreground">{summary.nonBillableHours}h non fatt.</span>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}

                                            {timeEntries.length > 0 && (
                                                <div className="space-y-1">
                                                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Sessioni Recenti</p>
                                                    {timeEntries.slice(0, 5).map((entry) => (
                                                        <div key={entry.id} className="flex items-center justify-between p-1.5 rounded-md hover:bg-secondary/30 transition-colors group">
                                                            <div className="flex items-center gap-1.5 min-w-0">
                                                                <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${entry.billable ? 'bg-emerald-500' : 'bg-gray-400'}`} />
                                                                <div className="flex-1 min-w-0">
                                                                    <p className="text-sm font-medium truncate">{entry.userFirstName} {entry.userLastName}</p>
                                                                    <p className="text-xs text-muted-foreground truncate">{entry.description || entry.activityType}</p>
                                                                </div>
                                                            </div>
                                                            <div className="flex items-center gap-2 flex-shrink-0">
                                                                <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground">
                                                                    <Calendar className="h-3 w-3" />
                                                                    {format(parseISO(entry.startTime), 'dd/MM/yyyy')}
                                                                </span>
                                                                <span className="text-sm font-medium">{entry.hours}h</span>
                                                                <Button
                                                                    variant="ghost"
                                                                    size="icon"
                                                                    className="h-5 w-5 opacity-0 group-hover:opacity-100 transition-opacity"
                                                                    onClick={async () => {
                                                                        try {
                                                                            await deleteTicketTimeEntry(ticketId, entry.id);
                                                                            const [entriesData, summaryData] = await Promise.all([
                                                                                getTicketTimeEntries(ticketId),
                                                                                getTicketTimeEntrySummary(ticketId),
                                                                            ]);
                                                                            setTimeEntries(entriesData);
                                                                            setTimeSummary(summaryData);
                                                                            const updatedTicket = await getTicketById(ticketId);
                                                                            setTicket(updatedTicket);
                                                                        } catch (err) {
                                                                            console.error('Error deleting time entry:', err);
                                                                        }
                                                                    }}
                                                                >
                                                                    <X className="h-2.5 w-2.5 text-muted-foreground hover:text-destructive" />
                                                                </Button>
                                                            </div>
                                                        </div>
                                                    ))}
                                                    {timeEntries.length > 5 && (
                                                        <p className="text-xs text-muted-foreground text-center pt-1">
                                                            +{timeEntries.length - 5} altre sessioni
                                                        </p>
                                                    )}
                                                </div>
                                            )}

                                            {timeEntries.length === 0 && (
                                                <p className="text-xs text-muted-foreground/50 italic text-center py-3">
                                                    Nessuna sessione di lavoro registrata
                                                </p>
                                            )}
                                        </CardContent>
                                    </Card>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Right: Sidebar Info */}
                    <aside className="h-fit space-y-1 rounded-xl border bg-secondary/20 p-4 lg:sticky lg:top-4">
                        <p className="mb-1 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Proprietà</p>
                        {/* Card 1: Riferimenti */}
                        <Card className="border-0 bg-transparent shadow-none">
                            <CardHeader className="px-0 py-2">
                                <CardTitle className="text-xs">Riferimenti</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-2 px-0 pb-3 pt-0">
                                <div className="space-y-1.5">
                                    <Label className="text-xs">Prodotto</Label>
                                    {editMode ? (
                                        <Select
                                            value={editForm.productId || 'none'}
                                            onValueChange={value => setEditForm(previous => ({
                                                ...previous,
                                                productId: value === 'none' ? null : value,
                                                productModuleId: null,
                                            }))}
                                        >
                                            <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Nessun prodotto" /></SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="none">Nessun prodotto</SelectItem>
                                                {products.filter(product => product.isActive).map(product => (
                                                    <SelectItem key={product.id} value={product.id}>{product.name}</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    ) : (
                                        <p className="text-xs font-medium">{ticket.productName || 'Nessun prodotto'}</p>
                                    )}
                                </div>

                                {ticket.type === 'development' && (
                                    <div className="space-y-3">
                                        <div className="space-y-1.5">
                                            <Label className="text-xs">Categoria</Label>
                                            {editMode ? (
                                                <Select
                                                    value={editForm.developmentCategoryId || 'none'}
                                                    onValueChange={value => setEditForm(previous => ({ ...previous, developmentCategoryId: value === 'none' ? null : value }))}
                                                >
                                                    <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Categoria" /></SelectTrigger>
                                                    <SelectContent>
                                                        <SelectItem value="none">Nessuna</SelectItem>
                                                        {developmentCategories.filter(category => category.isActive).map(category => (
                                                            <SelectItem key={category.id} value={category.id}>{category.name}</SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                            ) : (
                                                <p className="text-xs font-medium">{ticket.developmentCategoryName || 'Nessuna'}</p>
                                            )}
                                        </div>
                                        <div className="space-y-1.5">
                                            <Label className="text-xs">Modulo</Label>
                                            {editMode ? (
                                                <Select
                                                    value={editForm.productModuleId || 'none'}
                                                    onValueChange={value => setEditForm(previous => ({ ...previous, productModuleId: value === 'none' ? null : value }))}
                                                    disabled={!editForm.productId}
                                                >
                                                    <SelectTrigger className="h-8 w-full min-w-0 text-xs"><SelectValue placeholder="Modulo" /></SelectTrigger>
                                                    <SelectContent position="popper" className="w-[var(--radix-select-trigger-width)] max-w-[var(--radix-select-trigger-width)]">
                                                        <SelectItem value="none">Nessuno</SelectItem>
                                                        {productModules.map(productModule => (
                                                            <SelectItem key={productModule.id} value={productModule.id} className="whitespace-normal break-words">{productModule.description}</SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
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
                                        {editMode ? (
                                            <Select
                                                value={editForm.assigneeId || 'none'}
                                                onValueChange={v => setEditForm(p => ({ ...p, assigneeId: v === 'none' ? null : v }))}
                                            >
                                                <SelectTrigger className="text-xs h-7">
                                                    <SelectValue placeholder="Non assegnato" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="none">Non assegnato</SelectItem>
                                                    {allUsers.filter(u => u.role !== 'client' && u.role !== 'client_admin').map(u => (
                                                        <SelectItem key={u.id} value={u.id}>{u.firstName} {u.lastName}</SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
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

                                {isOperator && (
                                    <>
                                        <Separator />
                                        <div>
                                            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-0.5">Cliente</p>
                                            {editMode ? (
                                                <Select
                                                    value={editForm.clientId || 'none'}
                                                    onValueChange={value => setEditForm(previous => ({ ...previous, clientId: value === 'none' ? null : value }))}
                                                >
                                                    <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Interno" /></SelectTrigger>
                                                    <SelectContent>
                                                        <SelectItem value="none">Interno</SelectItem>
                                                        {clients.filter(client => client.isActive).map(client => (
                                                            <SelectItem key={client.id} value={client.id}>{client.name}</SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                            ) : (
                                                <div className="rounded-md border border-primary/10 bg-primary/5 p-1.5">
                                                    <p className="text-xs font-semibold text-primary">{ticket.clientName || 'Interno'}</p>
                                                </div>
                                            )}
                                        </div>
                                    </>
                                )}

                                {isOperator && (
                                    <>
                                        <Separator />
                                        <div>
                                            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-0.5">Commessa</p>
                                            {editMode ? (
                                                <Select
                                                    value={editForm.commessaId || 'placeholder'}
                                                    onValueChange={v => setEditForm(p => ({ ...p, commessaId: v === 'placeholder' ? null : v }))}
                                                >
                                                    <SelectTrigger className="text-xs h-7">
                                                        <SelectValue placeholder="Seleziona commessa" />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        <SelectItem value="placeholder">Nessuna commessa</SelectItem>
                                                        {commesse.filter(c => c.status === 'active').map(c => (
                                                            <SelectItem key={c.id} value={c.id}>{c.code} — {c.name}</SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                            ) : (
                                                ticket.commessaId ? (
                                                    <div
                                                        className="p-2 rounded-md bg-secondary/30 hover:bg-secondary/50 transition-colors cursor-pointer group"
                                                        onClick={() => commessa && router.push(`/commesse/${commessa.id}`)}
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
                                    </>
                                )}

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
                        <Card className="border-0 bg-transparent shadow-none">
                            <CardHeader className="px-0 py-2">
                                <CardTitle className="text-xs">Metriche</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-2 px-0 pb-3 pt-0">
                                {editMode ? (
                                    <div className="space-y-1.5">
                                        <div className="space-y-0.5">
                                            <Label className="text-xs">Stato</Label>
                                            <Select
                                                value={editForm.status || ticket.status}
                                                onValueChange={value => setEditForm(previous => ({ ...previous, status: value as AppTicket['status'] }))}
                                            >
                                                <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                                                <SelectContent>
                                                    {ticket.type === 'development' ? (
                                                        <>
                                                            <SelectItem value="backlog">Backlog</SelectItem>
                                                            <SelectItem value="ready">Preso in carico</SelectItem>
                                                            <SelectItem value="in_progress">In sviluppo</SelectItem>
                                                            <SelectItem value="review">Revisione</SelectItem>
                                                            <SelectItem value="testing">Test</SelectItem>
                                                            <SelectItem value="blocked">Bloccato</SelectItem>
                                                            <SelectItem value="done">Completato</SelectItem>
                                                            <SelectItem value="cancelled">Annullato</SelectItem>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <SelectItem value="open">Aperto</SelectItem>
                                                            <SelectItem value="in_progress">In corso</SelectItem>
                                                            <SelectItem value="waiting">In attesa</SelectItem>
                                                            <SelectItem value="closed">Chiuso</SelectItem>
                                                        </>
                                                    )}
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
                                            <Input
                                                type="date"
                                                value={editForm.dueDate || ''}
                                                onChange={e => setEditForm(p => ({ ...p, dueDate: e.target.value || null }))}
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
                                            <span className={cn('font-medium flex items-center gap-1', status.color)}>
                                                <StatusIcon className="h-3 w-3" /> {status.label}
                                            </span>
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
                        </Card>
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

            {/* ── Add Time Entry Dialog ── */}
            <Dialog open={timeEntryDialogOpen} onOpenChange={setTimeEntryDialogOpen}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <Clock className="h-5 w-5" />
                            Aggiungi Ore di Lavoro
                        </DialogTitle>
                        <DialogDescription>
                            Registra il tempo lavorato su questo ticket.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-4 pt-2">
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label className="text-xs">Data e Ora Inizio</Label>
                                <Input
                                    type="datetime-local"
                                    value={timeEntryForm.startTime}
                                    onChange={e => setTimeEntryForm(p => ({ ...p, startTime: e.target.value }))}
                                    className="h-9"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label className="text-xs">Data e Ora Fine</Label>
                                <Input
                                    type="datetime-local"
                                    value={timeEntryForm.endTime}
                                    onChange={e => setTimeEntryForm(p => ({ ...p, endTime: e.target.value }))}
                                    className="h-9"
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label className="text-xs">Ore Totali *</Label>
                            <div className="relative">
                                <Input
                                    type="number"
                                    min={0}
                                    step={0.25}
                                    value={timeEntryForm.hours || customHours}
                                    onChange={e => {
                                        const value = e.target.value;
                                        setCustomHours(value);
                                        setTimeEntryForm(p => ({ ...p, hours: Number(value) || 0 }));
                                    }}
                                    className="h-9 pr-10"
                                    placeholder="es. 2.5"
                                />
                                <Select
                                    value={timeEntryForm.hours?.toString() || ''}
                                    onValueChange={v => {
                                        setTimeEntryForm(p => ({ ...p, hours: Number(v) }));
                                        setCustomHours('');
                                    }}
                                >
                                    <SelectTrigger className="absolute right-0 top-0 h-9 w-9 border-0 bg-transparent hover:bg-accent rounded-l-none">
                                        <Clock className="h-4 w-4 text-muted-foreground" />
                                    </SelectTrigger>
                                    <SelectContent className="max-h-[300px]">
                                        {hoursOptions.map(h => (
                                            <SelectItem key={h} value={h.toString()}>
                                                {h}h
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label className="text-xs">Tipo di Attività</Label>
                            <Select
                                value={timeEntryForm.activityType}
                                onValueChange={v => setTimeEntryForm(p => ({ ...p, activityType: v }))}
                            >
                                <SelectTrigger className="h-9">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="development">Sviluppo</SelectItem>
                                    <SelectItem value="testing">Testing</SelectItem>
                                    <SelectItem value="bugfix">Bugfix</SelectItem>
                                    <SelectItem value="meeting">Riunione</SelectItem>
                                    <SelectItem value="analysis">Analisi</SelectItem>
                                    <SelectItem value="documentation">Documentazione</SelectItem>
                                    <SelectItem value="support">Supporto</SelectItem>
                                    <SelectItem value="other">Altro</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <Label className="text-xs">Descrizione</Label>
                            <Textarea
                                value={timeEntryForm.description}
                                onChange={e => setTimeEntryForm(p => ({ ...p, description: e.target.value }))}
                                rows={3}
                                placeholder="Cosa hai fatto durante questa sessione..."
                            />
                        </div>

                        <div className="flex items-center gap-2">
                            <input
                                type="checkbox"
                                id="billable"
                                checked={timeEntryForm.billable}
                                onChange={e => setTimeEntryForm(p => ({ ...p, billable: e.target.checked }))}
                                className="rounded"
                            />
                            <Label htmlFor="billable" className="text-sm cursor-pointer">
                                Ore fatturabili
                            </Label>
                        </div>
                    </div>

                    <DialogFooter>
                        <Button variant="outline" onClick={() => setTimeEntryDialogOpen(false)}>
                            Annulla
                        </Button>
                        <Button
                            onClick={async () => {
                                if (!timeEntryForm.hours || timeEntryForm.hours <= 0) return;
                                try {
                                    setSubmittingTimeEntry(true);
                                    await createTicketTimeEntry(ticketId, {
                                        startTime: timeEntryForm.startTime || new Date().toISOString(),
                                        endTime: timeEntryForm.endTime || undefined,
                                        hours: timeEntryForm.hours,
                                        description: timeEntryForm.description || undefined,
                                        activityType: timeEntryForm.activityType,
                                        billable: timeEntryForm.billable,
                                    });
                                    const [entriesData, summaryData, updatedTicket] = await Promise.all([
                                        getTicketTimeEntries(ticketId),
                                        getTicketTimeEntrySummary(ticketId),
                                        getTicketById(ticketId),
                                    ]);
                                    setTimeEntries(entriesData);
                                    setTimeSummary(summaryData);
                                    setTicket(updatedTicket);
                                    setTimeEntryDialogOpen(false);
                                    setTimeEntryForm({
                                        startTime: '',
                                        endTime: '',
                                        hours: 0,
                                        description: '',
                                        activityType: 'development',
                                        billable: true,
                                    });
                                } catch (err) {
                                    console.error('Error creating time entry:', err);
                                } finally {
                                    setSubmittingTimeEntry(false);
                                }
                            }}
                            disabled={!timeEntryForm.hours || timeEntryForm.hours <= 0 || submittingTimeEntry}
                            className="gap-2"
                        >
                            {submittingTimeEntry ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                                <Clock className="h-4 w-4" />
                            )}
                            Salva Ore
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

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
