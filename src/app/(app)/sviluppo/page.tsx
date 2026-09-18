'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
    DragDropContext,
    Draggable,
    Droppable,
    type DropResult,
} from '@hello-pangea/dnd';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
    AlignLeft,
    AlertTriangle,
    ArrowRight,
    Blocks,
    CheckCircle2,
    CircleDashed,
    Clock3,
    Code2,
    Columns3,
    Filter,
    FlaskConical,
    GitPullRequest,
    GripVertical,
    LayoutList,
    Loader2,
    MessageSquare,
    Paperclip,
    Plus,
    Search,
    ShieldAlert,
    Tag,
    Upload,
    UserRound,
    X,
} from 'lucide-react';
import { toast } from 'sonner';

import TopBar from '@/components/layout/topbar';
import { useApp } from '@/lib/context';
import { cn } from '@/lib/utils';
import {
    createTicket,
    getClients,
    getCommesse,
    getDevelopmentCategories,
    getProductModules,
    getProducts,
    getProfiles,
    getTickets,
    updateTicketStatus,
    uploadTicketAttachment,
    type AppClient,
    type AppCommessa,
    type AppDevelopmentCategory,
    type AppProduct,
    type AppProductModule,
    type AppTicket,
    type AppUser,
    type TicketInput,
} from '@/lib/api';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
import { Textarea } from '@/components/ui/textarea';

type DevelopmentStatus = Extract<
    AppTicket['status'],
    'backlog' | 'ready' | 'in_progress' | 'review' | 'testing' | 'blocked' | 'done' | 'cancelled'
>;

const DEVELOPMENT_VIEW_STORAGE_KEY = 'nexticket:development-view';

const WORKFLOW: Array<{
    key: DevelopmentStatus;
    label: string;
    shortLabel: string;
    icon: React.ElementType;
    accent: string;
    rail: string;
}> = [
    { key: 'backlog', label: 'Backlog', shortLabel: 'Backlog', icon: CircleDashed, accent: 'text-slate-500', rail: 'bg-slate-400' },
    { key: 'ready', label: 'Pronto', shortLabel: 'Pronto', icon: ArrowRight, accent: 'text-blue-600', rail: 'bg-blue-500' },
    { key: 'in_progress', label: 'In sviluppo', shortLabel: 'Sviluppo', icon: Code2, accent: 'text-amber-600', rail: 'bg-amber-500' },
    { key: 'review', label: 'Revisione', shortLabel: 'Review', icon: GitPullRequest, accent: 'text-violet-600', rail: 'bg-violet-500' },
    { key: 'testing', label: 'Test', shortLabel: 'Test', icon: FlaskConical, accent: 'text-cyan-600', rail: 'bg-cyan-500' },
    { key: 'blocked', label: 'Bloccato', shortLabel: 'Bloccato', icon: ShieldAlert, accent: 'text-red-600', rail: 'bg-red-500' },
    { key: 'done', label: 'Completato', shortLabel: 'Fatto', icon: CheckCircle2, accent: 'text-emerald-600', rail: 'bg-emerald-500' },
    { key: 'cancelled', label: 'Annullato', shortLabel: 'Annullato', icon: X, accent: 'text-zinc-600', rail: 'bg-zinc-500' },
];

const PRIORITIES: Record<AppTicket['priority'], { label: string; className: string }> = {
    low: { label: 'Bassa', className: 'text-slate-600 bg-slate-100 dark:bg-slate-900/60' },
    medium: { label: 'Media', className: 'text-blue-700 bg-blue-100 dark:bg-blue-950/60 dark:text-blue-300' },
    high: { label: 'Alta', className: 'text-orange-700 bg-orange-100 dark:bg-orange-950/60 dark:text-orange-300' },
    critical: { label: 'Critica', className: 'text-red-700 bg-red-100 dark:bg-red-950/60 dark:text-red-300' },
};

function initials(ticket: AppTicket) {
    return `${ticket.assigneeFirstName?.[0] ?? ''}${ticket.assigneeLastName?.[0] ?? ''}` || '?';
}

function DevelopmentCard({ ticket, index }: { ticket: AppTicket; index: number }) {
    const router = useRouter();
    const priority = PRIORITIES[ticket.priority];

    return (
        <Draggable draggableId={ticket.id} index={index}>
            {(provided, snapshot) => (
                <article
                    ref={provided.innerRef}
                    {...provided.draggableProps}
                    className={cn(
                        'group rounded-lg border bg-card p-3 shadow-sm transition-[box-shadow,transform,border-color] duration-150',
                        'hover:border-primary/35 hover:shadow-md',
                        snapshot.isDragging && 'rotate-[0.7deg] border-primary/50 shadow-xl'
                    )}
                >
                    <div className="flex items-start gap-2">
                        <button
                            type="button"
                            aria-label={`Sposta ${ticket.code}`}
                            className="mt-0.5 cursor-grab rounded p-0.5 text-muted-foreground/45 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            {...provided.dragHandleProps}
                        >
                            <GripVertical className="h-4 w-4" />
                        </button>
                        <button
                            type="button"
                            onClick={() => router.push(`/sviluppo/${ticket.id}`)}
                            className="min-w-0 flex-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
                        >
                            <div className="flex items-center justify-between gap-2">
                                <span className="font-mono text-[11px] font-semibold tracking-wide text-primary">
                                    {ticket.code}
                                </span>
                                <Badge className={cn('border-0 px-1.5 py-0 text-[10px]', priority.className)}>
                                    {priority.label}
                                </Badge>
                            </div>
                            <h3 className="mt-2 line-clamp-2 text-sm font-semibold leading-snug">
                                {ticket.title}
                            </h3>
                        </button>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                        {ticket.developmentCategoryName && (
                            <span className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium">
                                <span
                                    className="h-1.5 w-1.5 rounded-full"
                                    style={{ backgroundColor: ticket.developmentCategoryColor }}
                                />
                                {ticket.developmentCategoryName}
                            </span>
                        )}
                        {ticket.productModuleCode && (
                            <span className="rounded bg-secondary px-1.5 py-0.5 font-mono text-[10px] text-secondary-foreground">
                                {ticket.productModuleCode}
                            </span>
                        )}
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t pt-2.5 text-[10px] text-muted-foreground">
                        <div className="flex items-center gap-2.5">
                            {ticket.estimatedHours !== null && (
                                <span className="inline-flex items-center gap-1"><Clock3 className="h-3 w-3" />{ticket.estimatedHours}h</span>
                            )}
                            {ticket.commentCount > 0 && (
                                <span className="inline-flex items-center gap-1"><MessageSquare className="h-3 w-3" />{ticket.commentCount}</span>
                            )}
                            {ticket.attachmentCount > 0 && (
                                <span className="inline-flex items-center gap-1"><Paperclip className="h-3 w-3" />{ticket.attachmentCount}</span>
                            )}
                        </div>
                        {ticket.assigneeId ? (
                            <Avatar className="h-6 w-6 border">
                                <AvatarFallback className="text-[9px] font-semibold">{initials(ticket)}</AvatarFallback>
                            </Avatar>
                        ) : (
                            <UserRound className="h-3.5 w-3.5 opacity-50" />
                        )}
                    </div>
                </article>
            )}
        </Draggable>
    );
}

function WorkflowRail({ tickets }: { tickets: AppTicket[] }) {
    return (
        <div className="hidden overflow-hidden rounded-xl border bg-card lg:block">
            <div className="grid grid-cols-8">
                {WORKFLOW.map((stage, index) => {
                    const Icon = stage.icon;
                    const count = tickets.filter((ticket) => ticket.status === stage.key).length;
                    return (
                        <div key={stage.key} className="relative px-4 py-3">
                            <div className="flex items-center gap-2">
                                <span className={cn('grid h-7 w-7 place-items-center rounded-md bg-secondary', stage.accent)}>
                                    <Icon className="h-3.5 w-3.5" />
                                </span>
                                <div>
                                    <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{stage.shortLabel}</p>
                                    <p className="font-mono text-sm font-semibold">{count}</p>
                                </div>
                            </div>
                            <div className={cn('absolute bottom-0 left-0 h-0.5 w-full', stage.rail)} />
                            {index < WORKFLOW.length - 1 && <div className="absolute right-0 top-3 bottom-3 w-px bg-border" />}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

function MarkdownPreview({ content }: { content: string }) {
    if (!content.trim()) {
        return (
            <div className="grid min-h-72 place-items-center px-6 text-center text-sm text-muted-foreground">
                L&apos;anteprima Markdown apparirà qui mentre scrivi.
            </div>
        );
    }

    return (
        <div className="min-h-72 space-y-3 p-4 text-sm leading-6 text-foreground
            [&_a]:font-medium [&_a]:text-primary [&_a]:underline [&_a]:underline-offset-4
            [&_blockquote]:border-l-2 [&_blockquote]:border-primary/40 [&_blockquote]:pl-4 [&_blockquote]:text-muted-foreground
            [&_code]:rounded [&_code]:bg-secondary [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[0.85em]
            [&_h1]:mb-3 [&_h1]:text-2xl [&_h1]:font-bold [&_h2]:mb-2 [&_h2]:mt-5 [&_h2]:text-xl [&_h2]:font-semibold
            [&_h3]:mb-2 [&_h3]:mt-4 [&_h3]:text-base [&_h3]:font-semibold
            [&_hr]:my-5 [&_hr]:border-border [&_li]:ml-5 [&_ol]:list-decimal [&_p]:my-3
            [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:bg-secondary [&_pre]:p-3 [&_pre_code]:bg-transparent [&_pre_code]:p-0
            [&_table]:w-full [&_table]:border-collapse [&_td]:border [&_td]:border-border [&_td]:p-2
            [&_th]:border [&_th]:border-border [&_th]:bg-secondary [&_th]:p-2 [&_th]:text-left [&_ul]:list-disc">
            <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                    a: ({ ...props }) => <a {...props} target="_blank" rel="noreferrer" />,
                }}
            >
                {content}
            </ReactMarkdown>
        </div>
    );
}

function NewDevelopmentDialog({
    open,
    onOpenChange,
    onCreated,
    categories,
    products,
    users,
    commesse,
    clients,
    currentUser,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onCreated: () => Promise<void>;
    categories: AppDevelopmentCategory[];
    products: AppProduct[];
    users: AppUser[];
    commesse: AppCommessa[];
    clients: AppClient[];
    currentUser: AppUser;
}) {
    const [saving, setSaving] = useState(false);
    const [modules, setModules] = useState<AppProductModule[]>([]);
    const [tagInput, setTagInput] = useState('');
    const [files, setFiles] = useState<File[]>([]);
    const [descriptionMode, setDescriptionMode] = useState<'markdown' | 'plain'>('markdown');
    const [form, setForm] = useState<TicketInput>(() => ({
        title: '',
        description: '',
        type: 'development',
        status: 'backlog',
        priority: 'medium',
        creatorId: currentUser.id,
        productId: null,
        productModuleId: null,
        developmentCategoryId: null,
        commessaId: null,
        clientId: null,
        assigneeId: null,
        estimatedHours: null,
        dueDate: null,
        tags: [],
    }));

    useEffect(() => {
        if (!form.productId) {
            setModules([]);
            return;
        }
        getProductModules(form.productId).then(setModules).catch(() => setModules([]));
    }, [form.productId]);

    const update = <K extends keyof TicketInput>(key: K, value: TicketInput[K]) => {
        setForm((current) => ({ ...current, [key]: value }));
    };

    const reset = () => {
        setForm({
            title: '', description: '', type: 'development', status: 'backlog',
            priority: 'medium', creatorId: currentUser.id, productId: null,
            productModuleId: null, developmentCategoryId: null, commessaId: null,
            clientId: null, assigneeId: null, estimatedHours: null, dueDate: null, tags: [],
        });
        setFiles([]);
        setTagInput('');
        setDescriptionMode('markdown');
    };

    const addTag = () => {
        const value = tagInput.trim().toLowerCase();
        if (value && !form.tags?.includes(value)) update('tags', [...(form.tags ?? []), value]);
        setTagInput('');
    };

    const submit = async (event: React.FormEvent) => {
        event.preventDefault();
        if (!form.title.trim() || !form.productId || !form.developmentCategoryId) return;

        try {
            setSaving(true);
            const ticket = await createTicket(form);
            if (files.length) {
                await Promise.all(files.map((file) => uploadTicketAttachment(ticket.id, file)));
            }
            await onCreated();
            toast.success(`${ticket.code} creato`);
            reset();
            onOpenChange(false);
        } catch (error) {
            toast.error((error as Error).message || 'Creazione non riuscita');
        } finally {
            setSaving(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[92vh] sm:max-w-5xl overflow-y-auto p-0">
                <DialogHeader className="border-b px-6 py-5">
                    <DialogTitle className="flex items-center gap-3">
                        <span className="grid h-9 w-9 place-items-center rounded-lg bg-primary text-primary-foreground"><Code2 className="h-4 w-4" /></span>
                        Nuova issue di sviluppo
                    </DialogTitle>
                    <DialogDescription>Descrivi il lavoro e assegna subito il contesto tecnico necessario.</DialogDescription>
                </DialogHeader>

                <form onSubmit={submit}>
                    <div className="grid lg:grid-cols-[minmax(0,1.55fr)_minmax(280px,0.8fr)]">
                        <div className="space-y-5 px-6 py-5 lg:border-r">
                            <div className="space-y-2">
                                <Label htmlFor="dev-title">Titolo *</Label>
                                <Input id="dev-title" value={form.title} onChange={(e) => update('title', e.target.value)} placeholder="Es. Gestire il rinnovo automatico delle sessioni" autoFocus />
                            </div>
                            <div className="space-y-2">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <Label htmlFor="dev-description">Descrizione</Label>
                                    <div className="flex rounded-lg border bg-secondary/30 p-1" aria-label="Modalità descrizione">
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant={descriptionMode === 'markdown' ? 'secondary' : 'ghost'}
                                            className="h-7 gap-1.5 px-2.5"
                                            aria-pressed={descriptionMode === 'markdown'}
                                            onClick={() => setDescriptionMode('markdown')}
                                        >
                                            <Code2 className="h-3.5 w-3.5" />
                                            Markdown
                                        </Button>
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant={descriptionMode === 'plain' ? 'secondary' : 'ghost'}
                                            className="h-7 gap-1.5 px-2.5"
                                            aria-pressed={descriptionMode === 'plain'}
                                            onClick={() => setDescriptionMode('plain')}
                                        >
                                            <AlignLeft className="h-3.5 w-3.5" />
                                            Testo
                                        </Button>
                                    </div>
                                </div>

                                {descriptionMode === 'markdown' ? (
                                    <div className="grid overflow-hidden rounded-xl border bg-background md:grid-cols-2">
                                        <div>
                                            <div className="border-b bg-secondary/30 px-3 py-2 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                                                Sorgente Markdown
                                            </div>
                                            <Textarea
                                                id="dev-description"
                                                value={form.description ?? ''}
                                                onChange={(e) => update('description', e.target.value)}
                                                rows={14}
                                                className="min-h-72 resize-y rounded-none border-0 font-mono text-sm shadow-none focus-visible:ring-0"
                                                placeholder={'# Contesto\n\n## Comportamento atteso\n\n- Criterio di accettazione'}
                                            />
                                        </div>
                                        <div className="border-t bg-secondary/10 md:border-l md:border-t-0">
                                            <div className="border-b bg-secondary/30 px-3 py-2 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                                                Anteprima
                                            </div>
                                            <div className="max-h-[23rem] overflow-y-auto">
                                                <MarkdownPreview content={form.description ?? ''} />
                                            </div>
                                        </div>
                                    </div>
                                ) : (
                                    <Textarea
                                        id="dev-description"
                                        value={form.description ?? ''}
                                        onChange={(e) => update('description', e.target.value)}
                                        rows={12}
                                        placeholder={'Contesto\n\nComportamento atteso\n\nCriteri di accettazione'}
                                    />
                                )}
                            </div>
                            <div className="space-y-2">
                                <Label>Tag</Label>
                                <div className="flex gap-2">
                                    <Input value={tagInput} onChange={(e) => setTagInput(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addTag(); } }} placeholder="api, sicurezza, frontend…" />
                                    <Button type="button" variant="outline" onClick={addTag}><Tag className="h-4 w-4" /></Button>
                                </div>
                                {!!form.tags?.length && <div className="flex flex-wrap gap-1.5">{form.tags.map((tag) => <Badge key={tag} variant="secondary" className="gap-1">{tag}<button type="button" onClick={() => update('tags', form.tags?.filter((value) => value !== tag))}><X className="h-3 w-3" /></button></Badge>)}</div>}
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="dev-files">Allegati</Label>
                                <label htmlFor="dev-files" className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed p-4 text-sm text-muted-foreground transition-colors hover:border-primary/50 hover:bg-secondary/30">
                                    <Upload className="h-4 w-4" />
                                    {files.length ? `${files.length} file selezionati` : 'Seleziona file o schermate'}
                                </label>
                                <input id="dev-files" type="file" multiple className="hidden" onChange={(e) => setFiles(Array.from(e.target.files ?? []))} />
                            </div>
                        </div>

                        <aside className="space-y-4 bg-secondary/20 px-6 py-5">
                            <div className="space-y-2"><Label>Categoria *</Label><Select value={form.developmentCategoryId ?? ''} onValueChange={(value) => update('developmentCategoryId', value)}><SelectTrigger><SelectValue placeholder="Seleziona categoria" /></SelectTrigger><SelectContent>{categories.map((category) => <SelectItem key={category.id} value={category.id}>{category.name}</SelectItem>)}</SelectContent></Select></div>
                            <div className="space-y-2"><Label>Prodotto *</Label><Select value={form.productId ?? ''} onValueChange={(value) => { update('productId', value); update('productModuleId', null); }}><SelectTrigger><SelectValue placeholder="Seleziona prodotto" /></SelectTrigger><SelectContent>{products.filter((p) => p.isActive).map((product) => <SelectItem key={product.id} value={product.id}>{product.name}</SelectItem>)}</SelectContent></Select></div>
                            <div className="space-y-2"><Label>Modulo</Label><Select value={form.productModuleId ?? 'none'} onValueChange={(value) => update('productModuleId', value === 'none' ? null : value)} disabled={!form.productId}><SelectTrigger><SelectValue placeholder="Nessun modulo" /></SelectTrigger><SelectContent><SelectItem value="none">Nessun modulo</SelectItem>{modules.map((module) => <SelectItem key={module.id} value={module.id}>{module.code} — {module.description}</SelectItem>)}</SelectContent></Select></div>
                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-2"><Label>Priorità</Label><Select value={form.priority} onValueChange={(value) => update('priority', value as AppTicket['priority'])}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{Object.entries(PRIORITIES).map(([key, value]) => <SelectItem key={key} value={key}>{value.label}</SelectItem>)}</SelectContent></Select></div>
                                <div className="space-y-2"><Label>Ore stimate</Label><Input type="number" min="0" step="0.5" value={form.estimatedHours ?? ''} onChange={(e) => update('estimatedHours', e.target.value ? Number(e.target.value) : null)} /></div>
                            </div>
                            <div className="space-y-2"><Label>Assegnatario</Label><Select value={form.assigneeId ?? 'none'} onValueChange={(value) => update('assigneeId', value === 'none' ? null : value)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="none">Non assegnato</SelectItem>{users.filter((u) => ['admin', 'manager', 'employee'].includes(u.role)).map((person) => <SelectItem key={person.id} value={person.id}>{person.firstName} {person.lastName}</SelectItem>)}</SelectContent></Select></div>
                            <div className="space-y-2"><Label>Commessa</Label><Select value={form.commessaId ?? 'none'} onValueChange={(value) => update('commessaId', value === 'none' ? null : value)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="none">Nessuna commessa</SelectItem>{commesse.filter((c) => c.status === 'active').map((commessa) => <SelectItem key={commessa.id} value={commessa.id}>{commessa.code} — {commessa.name}</SelectItem>)}</SelectContent></Select></div>
                            <div className="space-y-2"><Label>Cliente</Label><Select value={form.clientId ?? 'none'} onValueChange={(value) => update('clientId', value === 'none' ? null : value)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="none">Interno</SelectItem>{clients.filter((c) => c.isActive).map((client) => <SelectItem key={client.id} value={client.id}>{client.name}</SelectItem>)}</SelectContent></Select></div>
                            <div className="space-y-2"><Label>Scadenza</Label><Input type="date" value={form.dueDate ?? ''} onChange={(e) => update('dueDate', e.target.value || null)} /></div>
                        </aside>
                    </div>

                    <DialogFooter className="border-t px-6 py-4">
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Annulla</Button>
                        <Button type="submit" disabled={saving || !form.title.trim() || !form.productId || !form.developmentCategoryId} className="gap-2">
                            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                            Crea issue
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

export default function DevelopmentPage() {
    const router = useRouter();
    const { user } = useApp();
    const [loading, setLoading] = useState(true);
    const [tickets, setTickets] = useState<AppTicket[]>([]);
    const [categories, setCategories] = useState<AppDevelopmentCategory[]>([]);
    const [products, setProducts] = useState<AppProduct[]>([]);
    const [users, setUsers] = useState<AppUser[]>([]);
    const [commesse, setCommesse] = useState<AppCommessa[]>([]);
    const [clients, setClients] = useState<AppClient[]>([]);
    const [createOpen, setCreateOpen] = useState(false);
    const [view, setView] = useState<'board' | 'list'>('board');
    const [search, setSearch] = useState('');
    const [categoryFilter, setCategoryFilter] = useState('all');
    const [priorityFilter, setPriorityFilter] = useState('all');
    const [assigneeFilter, setAssigneeFilter] = useState('all');
    const [productFilter, setProductFilter] = useState('all');

    const loadData = useCallback(async () => {
        try {
            setLoading(true);
            const [ticketData, categoryData, productData, userData, commessaData, clientData] = await Promise.all([
                getTickets('development'), getDevelopmentCategories(), getProducts(),
                getProfiles(), getCommesse(), getClients(),
            ]);
            setTickets(ticketData);
            setCategories(categoryData);
            setProducts(productData);
            setUsers(userData);
            setCommesse(commessaData);
            setClients(clientData);
        } catch (error) {
            toast.error((error as Error).message || 'Impossibile caricare lo sviluppo');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { void loadData(); }, [loadData]);

    useEffect(() => {
        const savedView = window.localStorage.getItem(DEVELOPMENT_VIEW_STORAGE_KEY);
        if (savedView === 'board' || savedView === 'list') {
            setView(savedView);
        }
    }, []);

    const changeView = (nextView: 'board' | 'list') => {
        setView(nextView);
        window.localStorage.setItem(DEVELOPMENT_VIEW_STORAGE_KEY, nextView);
    };

    const filtered = useMemo(() => tickets.filter((ticket) => {
        const query = search.trim().toLowerCase();
        const matchesSearch = !query || [ticket.code, ticket.title, ticket.description, ticket.productName, ticket.productModuleCode, ticket.assigneeFirstName, ticket.assigneeLastName].some((value) => value?.toLowerCase().includes(query));
        return matchesSearch
            && (categoryFilter === 'all' || ticket.developmentCategoryId === categoryFilter)
            && (priorityFilter === 'all' || ticket.priority === priorityFilter)
            && (assigneeFilter === 'all' || (assigneeFilter === 'none' ? !ticket.assigneeId : ticket.assigneeId === assigneeFilter))
            && (productFilter === 'all' || ticket.productId === productFilter);
    }), [tickets, search, categoryFilter, priorityFilter, assigneeFilter, productFilter]);

    const onDragEnd = async (result: DropResult) => {
        if (!result.destination || result.destination.droppableId === result.source.droppableId) return;
        const ticket = tickets.find((item) => item.id === result.draggableId);
        if (!ticket) return;
        const nextStatus = result.destination.droppableId as DevelopmentStatus;
        const previousStatus = ticket.status;
        setTickets((current) => current.map((item) => item.id === ticket.id ? { ...item, status: nextStatus } : item));
        try {
            await updateTicketStatus(ticket.id, nextStatus);
        } catch (error) {
            setTickets((current) => current.map((item) => item.id === ticket.id ? { ...item, status: previousStatus } : item));
            toast.error((error as Error).message || 'Spostamento non riuscito');
        }
    };

    const activeFilters = [categoryFilter, priorityFilter, assigneeFilter, productFilter].filter((value) => value !== 'all').length;
    const clearFilters = () => { setCategoryFilter('all'); setPriorityFilter('all'); setAssigneeFilter('all'); setProductFilter('all'); setSearch(''); };

    if (!user || !['admin', 'manager', 'employee'].includes(user.role)) return null;

    return (
        <div className="min-h-screen bg-[radial-gradient(circle_at_top_right,oklch(0.82_0.16_85_/_0.08),transparent_28rem)]">
            <TopBar title="Sviluppo" />
            <div className="space-y-5 p-4 sm:p-6">
                <div className="flex justify-end">
                    <Button className="gap-2" onClick={() => setCreateOpen(true)}><Plus className="h-4 w-4" />Nuova issue</Button>
                </div>

                <WorkflowRail tickets={filtered} />

                <Card>
                    <CardContent className="p-3 sm:p-4">
                        <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
                            <div className="relative min-w-0 flex-1 xl:max-w-sm">
                                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cerca codice, titolo, modulo…" className="pl-9" />
                            </div>
                            <div className="grid flex-1 grid-cols-2 gap-2 md:grid-cols-4">
                                <Select value={categoryFilter} onValueChange={setCategoryFilter}><SelectTrigger><SelectValue placeholder="Categoria" /></SelectTrigger><SelectContent><SelectItem value="all">Tutte le categorie</SelectItem>{categories.map((category) => <SelectItem key={category.id} value={category.id}>{category.name}</SelectItem>)}</SelectContent></Select>
                                <Select value={priorityFilter} onValueChange={setPriorityFilter}><SelectTrigger><SelectValue placeholder="Priorità" /></SelectTrigger><SelectContent><SelectItem value="all">Tutte le priorità</SelectItem>{Object.entries(PRIORITIES).map(([key, value]) => <SelectItem key={key} value={key}>{value.label}</SelectItem>)}</SelectContent></Select>
                                <Select value={assigneeFilter} onValueChange={setAssigneeFilter}><SelectTrigger><SelectValue placeholder="Assegnatario" /></SelectTrigger><SelectContent><SelectItem value="all">Tutti gli assegnatari</SelectItem><SelectItem value="none">Non assegnati</SelectItem>{users.filter((person) => ['admin', 'manager', 'employee'].includes(person.role)).map((person) => <SelectItem key={person.id} value={person.id}>{person.firstName} {person.lastName}</SelectItem>)}</SelectContent></Select>
                                <Select value={productFilter} onValueChange={setProductFilter}><SelectTrigger><SelectValue placeholder="Prodotto" /></SelectTrigger><SelectContent><SelectItem value="all">Tutti i prodotti</SelectItem>{products.map((product) => <SelectItem key={product.id} value={product.id}>{product.name}</SelectItem>)}</SelectContent></Select>
                            </div>
                            <div className="flex items-center justify-between gap-2 xl:justify-end">
                                {activeFilters > 0 && <Button variant="ghost" size="sm" onClick={clearFilters} className="gap-1.5"><Filter className="h-3.5 w-3.5" />Azzera ({activeFilters})</Button>}
                                <div className="flex rounded-lg border bg-secondary/30 p-1">
                                    <Button size="sm" variant={view === 'board' ? 'secondary' : 'ghost'} className="h-7 gap-1.5 px-2.5" onClick={() => changeView('board')}><Columns3 className="h-3.5 w-3.5" />Board</Button>
                                    <Button size="sm" variant={view === 'list' ? 'secondary' : 'ghost'} className="h-7 gap-1.5 px-2.5" onClick={() => changeView('list')}><LayoutList className="h-3.5 w-3.5" />Lista</Button>
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {loading ? (
                    <div className="grid min-h-72 place-items-center"><div className="text-center"><Loader2 className="mx-auto h-7 w-7 animate-spin text-primary" /><p className="mt-3 text-sm text-muted-foreground">Caricamento backlog…</p></div></div>
                ) : view === 'board' ? (
                    <DragDropContext onDragEnd={onDragEnd}>
                        <div className="flex gap-3 overflow-x-auto pb-4">
                            {WORKFLOW.map((stage) => {
                                const stageTickets = filtered.filter((ticket) => ticket.status === stage.key);
                                const Icon = stage.icon;
                                return (
                                    <section key={stage.key} className="w-[290px] shrink-0 rounded-xl border bg-secondary/20">
                                        <header className="flex items-center justify-between border-b px-3 py-2.5"><div className={cn('flex items-center gap-2 text-xs font-semibold uppercase tracking-wider', stage.accent)}><Icon className="h-3.5 w-3.5" />{stage.label}</div><span className="font-mono text-xs text-muted-foreground">{stageTickets.length}</span></header>
                                        <Droppable droppableId={stage.key}>
                                            {(provided, snapshot) => (
                                                <div ref={provided.innerRef} {...provided.droppableProps} className={cn('min-h-48 space-y-2 p-2 transition-colors', snapshot.isDraggingOver && 'bg-primary/5')}>
                                                    {stageTickets.map((ticket, index) => <DevelopmentCard key={ticket.id} ticket={ticket} index={index} />)}
                                                    {provided.placeholder}
                                                    {stageTickets.length === 0 && <div className="grid h-24 place-items-center rounded-lg border border-dashed text-[11px] text-muted-foreground/60">Trascina qui una issue</div>}
                                                </div>
                                            )}
                                        </Droppable>
                                    </section>
                                );
                            })}
                        </div>
                    </DragDropContext>
                ) : (
                    <Card className="overflow-hidden"><Table><TableHeader><TableRow><TableHead>Issue</TableHead><TableHead>Stato</TableHead><TableHead>Categoria</TableHead><TableHead>Prodotto / modulo</TableHead><TableHead>Priorità</TableHead><TableHead>Assegnatario</TableHead><TableHead className="text-right">Stima</TableHead></TableRow></TableHeader><TableBody>{filtered.map((ticket) => { const stage = WORKFLOW.find((item) => item.key === ticket.status); return <TableRow key={ticket.id} className="cursor-pointer" onClick={() => router.push(`/sviluppo/${ticket.id}`)}><TableCell><div className="font-mono text-[11px] font-semibold text-primary">{ticket.code}</div><div className="mt-0.5 max-w-sm truncate text-sm font-medium">{ticket.title}</div></TableCell><TableCell>{stage ? <Badge variant="outline" className={stage.accent}>{stage.label}</Badge> : ticket.status}</TableCell><TableCell>{ticket.developmentCategoryName ?? '—'}</TableCell><TableCell><div className="text-sm">{ticket.productName ?? '—'}</div><div className="font-mono text-[10px] text-muted-foreground">{ticket.productModuleCode ?? ''}</div></TableCell><TableCell><Badge className={cn('border-0', PRIORITIES[ticket.priority].className)}>{PRIORITIES[ticket.priority].label}</Badge></TableCell><TableCell>{ticket.assigneeFirstName ? `${ticket.assigneeFirstName} ${ticket.assigneeLastName ?? ''}` : 'Non assegnato'}</TableCell><TableCell className="text-right font-mono text-xs">{ticket.estimatedHours !== null ? `${ticket.estimatedHours}h` : '—'}</TableCell></TableRow>; })}{filtered.length === 0 && <TableRow><TableCell colSpan={7} className="h-40 text-center"><Blocks className="mx-auto mb-2 h-8 w-8 text-muted-foreground/30" /><p className="text-sm font-medium">Nessuna issue trovata</p><p className="mt-1 text-xs text-muted-foreground">Modifica i filtri oppure crea il primo lavoro.</p></TableCell></TableRow>}</TableBody></Table></Card>
                )}

                <div className="flex items-center justify-between text-xs text-muted-foreground"><span>{filtered.length} issue visualizzate</span><span className="hidden items-center gap-1 sm:flex"><AlertTriangle className="h-3.5 w-3.5" />Le modifiche di stato vengono salvate al rilascio della card.</span></div>
            </div>

            <NewDevelopmentDialog open={createOpen} onOpenChange={setCreateOpen} onCreated={loadData} categories={categories} products={products} users={users} commesse={commesse} clients={clients} currentUser={user} />
        </div>
    );
}
