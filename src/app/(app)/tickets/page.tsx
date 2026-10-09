'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import TopBar from '@/components/layout/topbar';
import { useApp } from '@/lib/context';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { EntityAutocomplete } from '@/components/ui/entity-autocomplete';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { SmartDateInput } from '@/components/ui/smart-date-input';
import { MarkdownEditor } from '@/components/tickets/markdown-editor';
import { useDraftTicketImages } from '@/hooks/use-draft-ticket-images';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Checkbox } from '@/components/ui/checkbox';
import {
    Table,
    TableHeader,
    TableBody,
    TableHead,
    TableRow,
    TableCell,
} from '@/components/ui/table';
import {
    Popover,
    PopoverTrigger,
    PopoverContent,
} from '@/components/ui/popover';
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
import { assertSmartFieldsValid } from '@/lib/forms/smart-date-time';
import {
    Plus,
    Search,
    Clock,
    Calendar,
    Loader2,
    Ticket,
    AlertCircle,
    CheckCircle2,
    PauseCircle,
    PlayCircle,
    X,
    Paperclip,
    Upload,
    ArrowUp,
    ArrowDown,
    ArrowUpDown,
    Filter,
} from 'lucide-react';
import {
    getTickets,
    getTicketsForClient,
    createTicket,
    uploadTicketAttachment,
    type AppTicket,
    type TicketInput,
    getCommesse,
    type AppCommessa,
    getProfiles,
    type AppUser,
    getClients,
    type AppClient,
    getProducts,
    getClientProducts,
    type AppProduct,
} from '@/lib/api';
import { format } from 'date-fns';
import { it } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

const statusConfig: Record<
    string,
    {
        label: string;
        color: string;
        bgColor: string;
        icon: React.ElementType;
        dot: string;
    }
> = {
    open: {
        label: 'Aperto',
        color: 'text-blue-600',
        bgColor: 'bg-blue-500/10 border-blue-200',
        icon: AlertCircle,
        dot: 'bg-blue-500',
    },
    in_progress: {
        label: 'In Corso',
        color: 'text-amber-600',
        bgColor: 'bg-amber-500/10 border-amber-200',
        icon: PlayCircle,
        dot: 'bg-amber-500',
    },
    waiting: {
        label: 'In Attesa',
        color: 'text-purple-600',
        bgColor: 'bg-purple-500/10 border-purple-200',
        icon: PauseCircle,
        dot: 'bg-purple-500',
    },
    closed: {
        label: 'Chiuso',
        color: 'text-emerald-600',
        bgColor: 'bg-emerald-500/10 border-emerald-200',
        icon: CheckCircle2,
        dot: 'bg-emerald-500',
    },
};

const priorityConfig: Record<
    string,
    { label: string; color: string; dot: string }
> = {
    low: { label: 'Bassa', color: 'bg-gray-100 text-gray-600', dot: 'bg-gray-400' },
    medium: { label: 'Media', color: 'bg-blue-100 text-blue-700', dot: 'bg-blue-500' },
    high: { label: 'Alta', color: 'bg-orange-100 text-orange-700', dot: 'bg-orange-500' },
    critical: {
        label: 'Critica',
        color: 'bg-red-100 text-red-700',
        dot: 'bg-red-500',
    },
};

// ──────────────── Column Filter (Header Filter Popover) ────────────────
function ColumnFilter({
    values,
    selectedValues,
    onSelectionChange,
    label,
}: {
    values: string[];
    selectedValues: string[];
    onSelectionChange: (values: string[]) => void;
    label: string;
}) {
    const [open, setOpen] = useState(false);

    const toggleValue = (value: string) => {
        if (selectedValues.includes(value)) {
            onSelectionChange(selectedValues.filter((v) => v !== value));
        } else {
            onSelectionChange([...selectedValues, value]);
        }
    };

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <button
                    type="button"
                    className={cn(
                        'ml-1 p-0.5 rounded hover:bg-muted transition-colors inline-flex',
                        selectedValues.length > 0 && 'text-primary bg-primary/10'
                    )}
                    onClick={(e) => {
                        e.stopPropagation();
                        setOpen(true);
                    }}
                    onMouseDown={(e) => e.stopPropagation()}
                >
                    <Filter className="h-3 w-3" />
                </button>
            </PopoverTrigger>
            <PopoverContent
                className="w-48 p-2"
                align="start"
                onClick={(e) => e.stopPropagation()}
                onMouseDown={(e) => e.stopPropagation()}
            >
                <p className="text-xs font-medium mb-2 text-muted-foreground">
                    {label}
                </p>
                <div className="space-y-0.5 max-h-48 overflow-y-auto">
                    {values.map((value) => (
                        <label
                            key={value}
                            className="flex items-center gap-2 text-xs cursor-pointer hover:bg-muted/50 p-1.5 rounded"
                        >
                            <Checkbox
                                checked={selectedValues.includes(value)}
                                onCheckedChange={() => toggleValue(value)}
                            />
                            <span className="truncate">{value}</span>
                        </label>
                    ))}
                </div>
                {selectedValues.length > 0 && (
                    <Button
                        variant="ghost"
                        size="sm"
                        className="w-full mt-2 h-7 text-xs"
                        onClick={() => onSelectionChange([])}
                    >
                        Rimuovi filtro
                    </Button>
                )}
            </PopoverContent>
        </Popover>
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
    const [clientProducts, setClientProducts] = useState<AppProduct[]>([]);
    const defaultCommessaId =
        commesse.find((c) => c.code === 'COM-2026-001')?.id || '';

    const [form, setForm] = useState<TicketInput>({
        title: '',
        description: '',
        commessaId: defaultCommessaId,
        clientId:
            currentUser?.role === 'client' || currentUser?.role === 'client_admin'
                ? currentUser.clientId || null
                : null,
        productId: null,
        priority: 'medium',
        estimatedHours: null,
        dueDate: null,
        tags: [],
        assigneeId: null,
        creatorId: currentUser?.id || '',
    });
    const [pendingAttachments, setPendingAttachments] = useState<File[]>([]);
    const draftImages = useDraftTicketImages();
    const [imagesUploading, setImagesUploading] = useState(false);
    const [dueDateValid, setDueDateValid] = useState(true);
    const [clientSelection, setClientSelection] = useState({ text: '', selectedId: null as string | null });
    const [productSelection, setProductSelection] = useState({ text: '', selectedId: null as string | null });
    const [commessaSelection, setCommessaSelection] = useState(() => {
        const selected = commesse.find(commessa => commessa.id === defaultCommessaId);
        return {
            text: selected ? `${selected.code} · ${selected.name}` : '',
            selectedId: selected?.id || null,
        };
    });
    const [assigneeSelection, setAssigneeSelection] = useState({ text: '', selectedId: null as string | null });
    const fileInputRef = React.useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (currentUser) {
            const clientId = currentUser.role === 'client' || currentUser.role === 'client_admin'
                ? currentUser.clientId || null
                : null;
            const selectedClient = clients.find(client => client.id === clientId);
            setForm((prev) => ({
                ...prev,
                creatorId: currentUser.id,
                clientId: clientId ?? prev.clientId,
            }));
            if (selectedClient) {
                setClientSelection({ text: selectedClient.name, selectedId: selectedClient.id });
            }
        }
    }, [clients, currentUser]);

    useEffect(() => {
        if (form.clientId) {
            getClientProducts(form.clientId).then(setClientProducts).catch(() => setClientProducts([]));
        } else {
            setClientProducts([]);
        }
    }, [form.clientId]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.title || !form.creatorId || loading || imagesUploading) return;
        if (form.clientId && clientProducts.length > 0 && !form.productId) return;

        try {
            assertSmartFieldsValid({ Scadenza: dueDateValid });
            setLoading(true);
            const newTicket = await createTicket(form, draftImages.images);

            if (pendingAttachments.length > 0) {
                await Promise.all(
                    pendingAttachments.map((f) => uploadTicketAttachment(newTicket.id, f))
                );
            }

            onCreated();
            onOpenChange(false);
            setForm({
                title: '',
                description: '',
                commessaId: defaultCommessaId,
                clientId:
                    currentUser?.role === 'client' || currentUser?.role === 'client_admin'
                        ? currentUser.clientId || null
                        : null,
                productId: null,
                priority: 'medium',
                estimatedHours: null,
                dueDate: null,
                tags: [],
                assigneeId: null,
                creatorId: currentUser?.id || '',
            });
            setTagInput('');
            setPendingAttachments([]);
            draftImages.reset();
            setDueDateValid(true);
            setProductSelection({ text: '', selectedId: null });
            setAssigneeSelection({ text: '', selectedId: null });
            const selectedCommessa = commesse.find(commessa => commessa.id === defaultCommessaId);
            setCommessaSelection({
                text: selectedCommessa ? `${selectedCommessa.code} · ${selectedCommessa.name}` : '',
                selectedId: selectedCommessa?.id || null,
            });
            if (currentUser?.role !== 'client' && currentUser?.role !== 'client_admin') {
                setClientSelection({ text: '', selectedId: null });
            }
        } catch (err) {
            console.error('Error creating ticket:', err);
            toast.error(err instanceof Error ? err.message : 'Creazione del ticket non riuscita');
        } finally {
            setLoading(false);
        }
    };

    const handleFileSelection = (files: FileList | null) => {
        if (!files) return;
        setPendingAttachments((prev) => [...prev, ...Array.from(files)]);
    };

    const removePendingAttachment = (index: number) => {
        setPendingAttachments((prev) => prev.filter((_, i) => i !== index));
    };

    const formatFileSize = (bytes: number) => {
        if (bytes < 1024) return `${bytes} B`;
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
        return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    };

    const updateField = (field: keyof TicketInput, value: unknown) => {
        setForm((prev) => ({ ...prev, [field]: value }));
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

    const activeCommesse = commesse.filter((c) => c.status === 'active');

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[92vh] sm:max-w-5xl overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <div className="p-2 rounded-lg bg-primary/10">
                            <Ticket className="h-5 w-5 text-primary" />
                        </div>
                        Nuovo Ticket
                    </DialogTitle>
                    <DialogDescription>
                        Crea un nuovo ticket e assegnalo a una commessa. Il codice verrà
                        generato automaticamente.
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
                            onChange={(e) => updateField('title', e.target.value)}
                            required
                        />
                    </div>

                    {/* Description */}
                    <div className="space-y-2">
                        <Label htmlFor="ticket-description">Descrizione</Label>
                        <MarkdownEditor
                            placeholder="Descrizione dettagliata del ticket..."
                            value={form.description || ''}
                            onChange={description => updateField('description', description)}
                            minHeight="min-h-32"
                            disabled={loading}
                            onImageUpload={draftImages.addImage}
                            imagePreviews={draftImages.previews}
                            onImageUploadStateChange={setImagesUploading}
                        />
                    </div>

                    {/* Cliente */}
                    {currentUser?.role !== 'client' &&
                        currentUser?.role !== 'client_admin' && (
                            <div className="space-y-2">
                                <Label htmlFor="ticket-client">
                                    Cliente (Opzionale)
                                </Label>
                                <EntityAutocomplete
                                    id="ticket-client"
                                    value={clientSelection}
                                    options={clients.filter(client => client.isActive).map(client => ({
                                        id: client.id,
                                        label: client.name,
                                        title: client.name,
                                        searchText: `${client.name} ${client.vatNumber ?? ''}`,
                                    }))}
                                    placeholder="Nessun cliente (interno)"
                                    invalid={Boolean(clientSelection.text && !clientSelection.selectedId)}
                                    onChange={selection => {
                                        setClientSelection(selection);
                                        setProductSelection({ text: '', selectedId: null });
                                        setCommessaSelection({ text: '', selectedId: null });
                                        updateField('clientId', selection.selectedId);
                                        updateField('productId', null);
                                        updateField('commessaId', '');
                                    }}
                                />
                            </div>
                        )}

                    {/* Prodotto (visibile solo se cliente selezionato) */}
                    {form.clientId && clientProducts.length > 0 && (
                        <div className="space-y-2">
                            <Label htmlFor="ticket-product">
                                Prodotto *
                            </Label>
                            <EntityAutocomplete
                                id="ticket-product"
                                value={productSelection}
                                options={clientProducts.filter(product => product.isActive).map(product => ({
                                    id: product.id,
                                    label: product.name,
                                    title: product.name,
                                }))}
                                placeholder="Scrivi o seleziona un prodotto"
                                required
                                invalid={Boolean(productSelection.text && !productSelection.selectedId)}
                                onChange={selection => {
                                    setProductSelection(selection);
                                    updateField('productId', selection.selectedId);
                                }}
                            />
                        </div>
                    )}

                    {/* Commessa & Assignee — hidden for clients */}
                    {currentUser?.role !== 'client' &&
                        currentUser?.role !== 'client_admin' && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="ticket-commessa">
                                        Commessa
                                    </Label>
                                    <EntityAutocomplete
                                        id="ticket-commessa"
                                        value={commessaSelection}
                                        options={activeCommesse
                                            .filter(commessa => !form.clientId || commessa.clientId === form.clientId)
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
                                            updateField('commessaId', selection.selectedId || '');
                                        }}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="ticket-assignee">Assegnato a</Label>
                                    <EntityAutocomplete
                                        id="ticket-assignee"
                                        value={assigneeSelection}
                                        options={users
                                            .filter(user => user.isActive && user.role !== 'client' && user.role !== 'client_admin')
                                            .map(user => ({
                                                id: user.id,
                                                label: `${user.firstName} ${user.lastName}`,
                                                title: `${user.firstName} ${user.lastName}`,
                                                description: user.position || user.role,
                                                searchText: `${user.firstName} ${user.lastName} ${user.email}`,
                                            }))}
                                        placeholder="Non assegnato"
                                        invalid={Boolean(assigneeSelection.text && !assigneeSelection.selectedId)}
                                        onChange={selection => {
                                            setAssigneeSelection(selection);
                                            updateField('assigneeId', selection.selectedId);
                                        }}
                                    />
                                </div>
                            </div>
                        )}

                    {/* Priority, Hours, Due Date */}
                    <div
                        className={`grid gap-4 ${
                            currentUser?.role === 'client' ||
                            currentUser?.role === 'client_admin'
                                ? 'grid-cols-1'
                                : 'grid-cols-3'
                        }`}
                    >
                        <div className="space-y-2">
                            <Label htmlFor="ticket-priority">Priorità</Label>
                            <Select
                                value={form.priority || 'medium'}
                                onValueChange={(v) =>
                                    updateField('priority', v)
                                }
                            >
                                <SelectTrigger id="ticket-priority">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="low">🟢 Bassa</SelectItem>
                                    <SelectItem value="medium">
                                        🔵 Media
                                    </SelectItem>
                                    <SelectItem value="high">🟠 Alta</SelectItem>
                                    <SelectItem value="critical">
                                        🔴 Critica
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        {currentUser?.role !== 'client' &&
                            currentUser?.role !== 'client_admin' && (
                                <>
                                    <div className="space-y-2">
                                        <Label htmlFor="ticket-hours">
                                            Ore Stimate
                                        </Label>
                                        <Input
                                            id="ticket-hours"
                                            type="number"
                                            min={0}
                                            step={0.5}
                                            placeholder="0"
                                            value={
                                                form.estimatedHours ?? ''
                                            }
                                            onChange={(e) =>
                                                updateField(
                                                    'estimatedHours',
                                                    e.target.value
                                                        ? Number(e.target.value)
                                                        : null
                                                )
                                            }
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="ticket-due-date">
                                            Scadenza
                                        </Label>
                                        <SmartDateInput
                                            id="ticket-due-date"
                                            value={form.dueDate || ''}
                                            onValueChange={(value) => updateField('dueDate', value || null)}
                                            onValidityChange={setDueDateValid}
                                        />
                                    </div>
                                </>
                            )}
                    </div>

                    {/* Tags */}
                    {currentUser?.role !== 'client' &&
                        currentUser?.role !== 'client_admin' && (
                            <div className="space-y-2">
                                <Label>Tags</Label>
                                <div className="flex gap-2">
                                    <Input
                                        placeholder="Aggiungi un tag..."
                                        value={tagInput}
                                        onChange={(e) =>
                                            setTagInput(e.target.value)
                                        }
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter') {
                                                e.preventDefault();
                                                addTag();
                                            }
                                        }}
                                        className="flex-1"
                                    />
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={addTag}
                                        className="h-9"
                                    >
                                        <Plus className="h-3.5 w-3.5" />
                                    </Button>
                                </div>
                                {(form.tags || []).length > 0 && (
                                    <div className="flex flex-wrap gap-1.5 pt-1">
                                        {(form.tags || []).map(
                                            (tag: string) => (
                                                <Badge
                                                    key={tag}
                                                    variant="secondary"
                                                    className="text-xs gap-1 pr-1"
                                                >
                                                    {tag}
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            removeTag(tag)
                                                        }
                                                        className="ml-0.5 rounded-full hover:bg-destructive/20 p-0.5"
                                                    >
                                                        <X className="h-2.5 w-2.5" />
                                                    </button>
                                                </Badge>
                                            )
                                        )}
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
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={(e) => {
                                e.preventDefault();
                                handleFileSelection(e.dataTransfer.files);
                            }}
                        >
                            <input
                                ref={fileInputRef}
                                type="file"
                                multiple
                                className="hidden"
                                onChange={(e) =>
                                    handleFileSelection(e.target.files)
                                }
                            />
                            <Upload className="h-5 w-5 text-muted-foreground/40 mx-auto mb-1" />
                            <p className="text-xs text-muted-foreground">
                                Clicca o trascina qui i file
                            </p>
                            <p className="text-[10px] text-muted-foreground/50">
                                Max 20 MB per file
                            </p>
                        </div>
                        {draftImages.images.length > 0 && (
                            <div className="space-y-1 text-xs text-muted-foreground">
                                {draftImages.images.map(image => <p key={image.src} className="flex items-center gap-1.5"><Paperclip className="h-3 w-3" />{image.file.name} — immagine incollata</p>)}
                            </div>
                        )}
                        {pendingAttachments.length > 0 && (
                            <div className="space-y-1.5 mt-2">
                                {pendingAttachments.map((f, i) => (
                                    <div
                                        key={i}
                                        className="flex items-center justify-between p-2 rounded-md bg-secondary/30 text-xs"
                                    >
                                        <div className="flex items-center gap-2 overflow-hidden">
                                            <Paperclip className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                                            <span className="truncate max-w-[200px] sm:max-w-xs">
                                                {f.name}
                                            </span>
                                            <span className="text-[10px] text-muted-foreground shrink-0">
                                                ({formatFileSize(f.size)})
                                            </span>
                                        </div>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            className="h-5 w-5 shrink-0 hover:text-destructive"
                                            onClick={() =>
                                                removePendingAttachment(i)
                                            }
                                        >
                                            <X className="h-3 w-3" />
                                        </Button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => onOpenChange(false)}
                        >
                            Annulla
                        </Button>
                        <Button
                            type="submit"
                            disabled={loading || imagesUploading || !form.title || (!!form.clientId && clientProducts.length > 0 && !form.productId)}
                            className="gap-2"
                        >
                            {loading && (
                                <Loader2 className="h-4 w-4 animate-spin" />
                            )}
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
    const [loading, setLoading] = useState(true);
    const [tickets, setTickets] = useState<AppTicket[]>([]);
    const [commesse, setCommesse] = useState<AppCommessa[]>([]);
    const [clients, setClients] = useState<AppClient[]>([]);
    const [allUsers, setAllUsers] = useState<AppUser[]>([]);
    const [createOpen, setCreateOpen] = useState(false);
    const [includeClosed, setIncludeClosed] = useState(() => {
        if (typeof window !== 'undefined') {
            return localStorage.getItem('tickets-include-closed') === 'true';
        }
        return false;
    });

    // Persist includeClosed to localStorage
    useEffect(() => {
        localStorage.setItem('tickets-include-closed', String(includeClosed));
    }, [includeClosed]);

    // DataGrid state
    const [sortField, setSortField] = useState<string | null>(null);
    const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
    const [columnFilters, setColumnFilters] = useState<
        Record<string, string[]>
    >({});

    const currentUser = user;

    const loadData = useCallback(async (signal?: AbortSignal) => {
        if (!currentUser) return;

        try {
            setLoading(true);
            const ticketPromise =
                (currentUser?.role === 'client' ||
                    currentUser?.role === 'client_admin') &&
                currentUser?.clientId
                    ? getTicketsForClient(currentUser.clientId)
                    : getTickets('support');

            const [ticketData, commData, usersData, clientsData] =
                await Promise.all([
                    ticketPromise,
                    getCommesse(),
                    currentUser.role === 'client' ? Promise.resolve([]) : getProfiles(),
                    currentUser.role === 'client' ? Promise.resolve([]) : getClients(),
                ]);

            if (signal?.aborted) return;

            setTickets(ticketData);
            setCommesse(commData);
            setAllUsers(usersData);
            setClients(clientsData);
        } catch (err) {
            if (err instanceof DOMException && err.name === 'AbortError') return;
            console.error('Error loading tickets:', err);
        } finally {
            if (!signal?.aborted) setLoading(false);
        }
    }, [currentUser]);

    useEffect(() => {
        const controller = new AbortController();
        loadData(controller.signal);
        return () => controller.abort();
    }, [loadData]);

    // ── Global search + toolbar filters ──
    const filtered = tickets.filter((t) => {
        const matchSearch =
            t.title.toLowerCase().includes(search.toLowerCase()) ||
            t.code.toLowerCase().includes(search.toLowerCase()) ||
            (t.description || '').toLowerCase().includes(search.toLowerCase()) ||
            (t.clientName || '').toLowerCase().includes(search.toLowerCase()) ||
            (t.commessaName || '').toLowerCase().includes(search.toLowerCase()) ||
            (t.creatorFirstName || '').toLowerCase().includes(search.toLowerCase()) ||
            (t.creatorLastName || '').toLowerCase().includes(search.toLowerCase()) ||
            (t.assigneeFirstName || '').toLowerCase().includes(search.toLowerCase()) ||
            (t.assigneeLastName || '').toLowerCase().includes(search.toLowerCase()) ||
            (t.productName || '').toLowerCase().includes(search.toLowerCase());
        const matchStatus =
            statusFilter === 'all' || t.status === statusFilter;
        const matchPriority =
            priorityFilter === 'all' || t.priority === priorityFilter;
        const matchCommessa =
            commessaFilter === 'all' ||
            (commessaFilter === 'none' && !t.commessaId) ||
            t.commessaId === commessaFilter;
        const matchClosed = includeClosed || t.status !== 'closed';
        return matchSearch && matchStatus && matchPriority && matchCommessa && matchClosed;
    });

    // ── Unique values for column filters ──
    const uniqueStatuses = useMemo(
        () =>
            [
                ...new Set(
                    tickets.map(
                        (t) => statusConfig[t.status]?.label || t.status
                    )
                ),
            ].sort(),
        [tickets]
    );
    const uniquePriorities = useMemo(() => {
        const order = ['Critica', 'Alta', 'Media', 'Bassa'];
        const set = new Set(
            tickets.map(
                (t) => priorityConfig[t.priority]?.label || t.priority
            )
        );
        return order.filter((p) => set.has(p));
    }, [tickets]);
    const uniqueClients = useMemo(
        () =>
            [
                ...new Set(
                    tickets.map((t) => t.clientName || 'Nessun cliente')
                ),
            ].sort(),
        [tickets]
    );
    const uniqueProducts = useMemo(
        () =>
            [
                ...new Set(
                    tickets.map((t) => t.productName || 'Nessun prodotto')
                ),
            ].sort(),
        [tickets]
    );
    const uniqueAssignees = useMemo(
        () =>
            [
                ...new Set(
                    tickets.map((t) =>
                        t.assigneeFirstName
                            ? `${t.assigneeFirstName} ${t.assigneeLastName || ''}`
                            : 'Non assegnato'
                    )
                ),
            ].sort(),
        [tickets]
    );
    const uniqueCreators = useMemo(
        () =>
            [
                ...new Set(
                    tickets.map((t) =>
                        t.creatorFirstName
                            ? `${t.creatorFirstName} ${t.creatorLastName || ''}`
                            : 'Sconosciuto'
                    )
                ),
            ].sort(),
        [tickets]
    );

    // ── Column filter helpers ──
    const getColumnDisplayValue = (
        ticket: AppTicket,
        field: string
    ): string => {
        switch (field) {
            case 'status':
                return statusConfig[ticket.status]?.label || ticket.status;
            case 'priority':
                return (
                    priorityConfig[ticket.priority]?.label || ticket.priority
                );
            case 'clientName':
                return ticket.clientName || 'Nessun cliente';
            case 'productName':
                return ticket.productName || 'Nessun prodotto';
            case 'assignee':
                return ticket.assigneeFirstName
                    ? `${ticket.assigneeFirstName} ${ticket.assigneeLastName || ''}`
                    : 'Non assegnato';
            case 'creator':
                return ticket.creatorFirstName
                    ? `${ticket.creatorFirstName} ${ticket.creatorLastName || ''}`
                    : 'Sconosciuto';
            default:
                return '';
        }
    };

    const updateColumnFilter = (field: string, values: string[]) => {
        setColumnFilters((prev) => ({ ...prev, [field]: values }));
    };

    // ── Sort + Column filter applied ──
    const sortedAndFiltered = useMemo(() => {
        let result = [...filtered];

        // Apply column filters
        Object.entries(columnFilters).forEach(([field, values]) => {
            if (values.length > 0) {
                result = result.filter((t) =>
                    values.includes(getColumnDisplayValue(t, field))
                );
            }
        });

        // Apply sort
        if (sortField) {
            result.sort((a, b) => {
                let aVal: string | number;
                let bVal: string | number;

                switch (sortField) {
                    case 'status':
                        aVal = a.status;
                        bVal = b.status;
                        break;
                    case 'priority': {
                        const order: Record<string, number> = {
                            critical: 0,
                            high: 1,
                            medium: 2,
                            low: 3,
                        };
                        aVal = order[a.priority] ?? 4;
                        bVal = order[b.priority] ?? 4;
                        break;
                    }
                    case 'code':
                        aVal = a.code;
                        bVal = b.code;
                        break;
                    case 'clientName':
                        aVal = a.clientName || '';
                        bVal = b.clientName || '';
                        break;
                    case 'title':
                        aVal = a.title.toLowerCase();
                        bVal = b.title.toLowerCase();
                        break;
                    case 'assignee':
                        aVal = a.assigneeFirstName || '';
                        bVal = b.assigneeFirstName || '';
                        break;
                    case 'creator':
                        aVal = a.creatorFirstName || '';
                        bVal = b.creatorFirstName || '';
                        break;
                    case 'createdAt':
                        aVal = a.createdAt;
                        bVal = b.createdAt;
                        break;
                    case 'productName':
                        aVal = a.productName || '';
                        bVal = b.productName || '';
                        break;
                    default:
                        aVal = '';
                        bVal = '';
                }

                const comparison = aVal < bVal ? -1 : aVal > bVal ? 1 : 0;
                return sortDirection === 'asc' ? comparison : -comparison;
            });
        }

        return result;
    }, [filtered, columnFilters, sortField, sortDirection]);

    const handleSort = (field: string) => {
        if (sortField === field) {
            if (sortDirection === 'asc') {
                setSortDirection('desc');
            } else {
                setSortField(null);
            }
        } else {
            setSortField(field);
            setSortDirection('asc');
        }
    };

    const activeFiltersCount =
        [statusFilter, priorityFilter, commessaFilter].filter(
            (f) => f !== 'all'
        ).length +
        Object.values(columnFilters).filter((v) => v.length > 0).length;

    const clearFilters = () => {
        setStatusFilter('all');
        setPriorityFilter('all');
        setCommessaFilter('all');
        setSearch('');
        setColumnFilters({});
        setSortField(null);
    };

    // ── Sort icon helper ──
    const SortIcon = ({ field }: { field: string }) => {
        if (sortField !== field)
            return (
                <ArrowUpDown className="h-3 w-3 text-muted-foreground/40" />
            );
        return sortDirection === 'asc' ? (
            <ArrowUp className="h-3 w-3 text-primary" />
        ) : (
            <ArrowDown className="h-3 w-3 text-primary" />
        );
    };

    if (loading) {
        return (
            <div>
                <TopBar title="Tickets" />
                <div className="flex items-center justify-center h-[60vh]">
                    <div className="flex flex-col items-center gap-3">
                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                        <p className="text-sm text-muted-foreground">
                            Caricamento tickets...
                        </p>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div>
            <TopBar title="Tickets" />

            <div className="p-6 space-y-6 animate-fade-in">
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
                        <Select
                            value={priorityFilter}
                            onValueChange={setPriorityFilter}
                        >
                            <SelectTrigger
                                className="w-32 h-9 text-xs"
                                id="filter-priority"
                            >
                                <SelectValue placeholder="Priorità" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Tutte</SelectItem>
                                <SelectItem value="critical">
                                    🔴 Critica
                                </SelectItem>
                                <SelectItem value="high">🟠 Alta</SelectItem>
                                <SelectItem value="medium">
                                    🔵 Media
                                </SelectItem>
                                <SelectItem value="low">🟢 Bassa</SelectItem>
                            </SelectContent>
                        </Select>
                        <Select
                            value={commessaFilter}
                            onValueChange={setCommessaFilter}
                        >
                            <SelectTrigger
                                className="w-44 h-9 text-xs"
                                id="filter-commessa"
                            >
                                <SelectValue placeholder="Commessa" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">
                                    Tutte le Commesse
                                </SelectItem>
                                <SelectItem value="none">
                                    Senza commessa
                                </SelectItem>
                                {commesse
                                    .filter((c) => c.status === 'active')
                                    .map((c) => (
                                        <SelectItem
                                            key={c.id}
                                            value={c.id}
                                        >
                                            {c.code} — {c.name}
                                        </SelectItem>
                                    ))}
                            </SelectContent>
                        </Select>
                        <label className="flex items-center gap-2 text-xs cursor-pointer select-none h-9 px-2 rounded-md hover:bg-muted/50 transition-colors">
                            <Checkbox
                                checked={includeClosed}
                                onCheckedChange={(v) => setIncludeClosed(v === true)}
                            />
                            <span>Includi chiusi</span>
                        </label>
                        {activeFiltersCount > 0 && (
                            <Button
                                variant="ghost"
                                size="sm"
                                className="h-9 text-xs gap-1.5 text-muted-foreground"
                                onClick={clearFilters}
                            >
                                <X className="h-3.5 w-3.5" />
                                Cancella filtri ({activeFiltersCount})
                            </Button>
                        )}
                    </div>
                    <div className="flex gap-2">
                        <Button
                            className="h-9 gap-2 text-xs"
                            onClick={() => setCreateOpen(true)}
                            id="btn-new-ticket"
                        >
                            <Plus className="h-3.5 w-3.5" />
                            Nuovo Ticket
                        </Button>
                    </div>
                </div>

                {/* ── DataGrid Table View ── */}
                <Card>
                        <CardContent className="p-0">
                            <div className="overflow-x-auto">
                                <Table>
                                    <TableHeader className="sticky top-0 z-10 bg-card">
                                        <TableRow className="hover:bg-card">
                                            {/* Stato */}
                                            <TableHead
                                                className="cursor-pointer select-none w-[130px]"
                                                onClick={() =>
                                                    handleSort('status')
                                                }
                                            >
                                                <div className="flex items-center gap-1">
                                                    <span>Stato</span>
                                                    <SortIcon field="status" />
                                                    <ColumnFilter
                                                        values={uniqueStatuses}
                                                        selectedValues={
                                                            columnFilters.status ||
                                                            []
                                                        }
                                                        onSelectionChange={(v) =>
                                                            updateColumnFilter(
                                                                'status',
                                                                v
                                                            )
                                                        }
                                                        label="Filtra per stato"
                                                    />
                                                </div>
                                            </TableHead>

                                            {/* Priorità */}
                                            <TableHead
                                                className="cursor-pointer select-none w-[110px]"
                                                onClick={() =>
                                                    handleSort('priority')
                                                }
                                            >
                                                <div className="flex items-center gap-1">
                                                    <span>Priorità</span>
                                                    <SortIcon field="priority" />
                                                    <ColumnFilter
                                                        values={uniquePriorities}
                                                        selectedValues={
                                                            columnFilters.priority ||
                                                            []
                                                        }
                                                        onSelectionChange={(v) =>
                                                            updateColumnFilter(
                                                                'priority',
                                                                v
                                                            )
                                                        }
                                                        label="Filtra per priorità"
                                                    />
                                                </div>
                                            </TableHead>

                                            {/* Numero */}
                                            <TableHead
                                                className="cursor-pointer select-none w-[100px]"
                                                onClick={() =>
                                                    handleSort('code')
                                                }
                                            >
                                                <div className="flex items-center gap-1">
                                                    <span>Numero</span>
                                                    <SortIcon field="code" />
                                                </div>
                                            </TableHead>

                                            {/* Cliente */}
                                            <TableHead
                                                className="cursor-pointer select-none w-[160px]"
                                                onClick={() =>
                                                    handleSort('clientName')
                                                }
                                            >
                                                <div className="flex items-center gap-1">
                                                    <span>Cliente</span>
                                                    <SortIcon field="clientName" />
                                                    <ColumnFilter
                                                        values={uniqueClients}
                                                        selectedValues={
                                                            columnFilters.clientName ||
                                                            []
                                                        }
                                                        onSelectionChange={(v) =>
                                                            updateColumnFilter(
                                                                'clientName',
                                                                v
                                                            )
                                                        }
                                                        label="Filtra per cliente"
                                                    />
                                                </div>
                                            </TableHead>

                                            {/* Prodotto */}
                                            <TableHead
                                                className="cursor-pointer select-none w-[160px]"
                                                onClick={() =>
                                                    handleSort('productName')
                                                }
                                            >
                                                <div className="flex items-center gap-1">
                                                    <span>Prodotto</span>
                                                    <SortIcon field="productName" />
                                                    <ColumnFilter
                                                        values={uniqueProducts}
                                                        selectedValues={
                                                            columnFilters.productName ||
                                                            []
                                                        }
                                                        onSelectionChange={(v) =>
                                                            updateColumnFilter(
                                                                'productName',
                                                                v
                                                            )
                                                        }
                                                        label="Filtra per prodotto"
                                                    />
                                                </div>
                                            </TableHead>

                                            {/* Titolo */}
                                            <TableHead
                                                className="cursor-pointer select-none min-w-[200px]"
                                                onClick={() =>
                                                    handleSort('title')
                                                }
                                            >
                                                <div className="flex items-center gap-1">
                                                    <span>Titolo</span>
                                                    <SortIcon field="title" />
                                                </div>
                                            </TableHead>

                                            {/* Descrizione */}
                                            <TableHead className="w-[200px]">
                                                <span>Descrizione</span>
                                            </TableHead>

                                            {/* Assegnatario */}
                                            <TableHead
                                                className="cursor-pointer select-none w-[160px]"
                                                onClick={() =>
                                                    handleSort('assignee')
                                                }
                                            >
                                                <div className="flex items-center gap-1">
                                                    <span>Assegnatario</span>
                                                    <SortIcon field="assignee" />
                                                    <ColumnFilter
                                                        values={uniqueAssignees}
                                                        selectedValues={
                                                            columnFilters.assignee ||
                                                            []
                                                        }
                                                        onSelectionChange={(v) =>
                                                            updateColumnFilter(
                                                                'assignee',
                                                                v
                                                            )
                                                        }
                                                        label="Filtra per assegnatario"
                                                    />
                                                </div>
                                            </TableHead>

                                            {/* Utente Apertura */}
                                            <TableHead
                                                className="cursor-pointer select-none w-[160px]"
                                                onClick={() =>
                                                    handleSort('creator')
                                                }
                                            >
                                                <div className="flex items-center gap-1">
                                                    <span>Aperto da</span>
                                                    <SortIcon field="creator" />
                                                    <ColumnFilter
                                                        values={uniqueCreators}
                                                        selectedValues={
                                                            columnFilters.creator ||
                                                            []
                                                        }
                                                        onSelectionChange={(v) =>
                                                            updateColumnFilter(
                                                                'creator',
                                                                v
                                                            )
                                                        }
                                                        label="Filtra per utente"
                                                    />
                                                </div>
                                            </TableHead>

                                            {/* Data Apertura */}
                                            <TableHead
                                                className="cursor-pointer select-none w-[120px]"
                                                onClick={() =>
                                                    handleSort('createdAt')
                                                }
                                            >
                                                <div className="flex items-center gap-1">
                                                    <span>Data Apertura</span>
                                                    <SortIcon field="createdAt" />
                                                </div>
                                            </TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {sortedAndFiltered.map((ticket) => {
                                            const status =
                                                statusConfig[ticket.status] ||
                                                statusConfig.open;
                                            const priority =
                                                priorityConfig[
                                                    ticket.priority
                                                ] || priorityConfig.medium;
                                            const StatusIcon = status.icon;

                                            return (
                                                <TableRow
                                                    key={ticket.id}
                                                    className="cursor-pointer"
                                                    onClick={() =>
                                                        router.push(
                                                            `/tickets/${ticket.id}`
                                                        )
                                                    }
                                                >
                                                    {/* Stato */}
                                                    <TableCell>
                                                        <Badge
                                                            variant="outline"
                                                            className={`text-[10px] px-1.5 py-0 ${status.bgColor} ${status.color}`}
                                                        >
                                                            <StatusIcon className="h-2.5 w-2.5 mr-0.5" />
                                                            {status.label}
                                                        </Badge>
                                                    </TableCell>

                                                    {/* Priorità */}
                                                    <TableCell>
                                                        <Badge
                                                            variant="secondary"
                                                            className={`text-[10px] ${priority.color}`}
                                                        >
                                                            {priority.label}
                                                        </Badge>
                                                    </TableCell>

                                                    {/* Numero */}
                                                    <TableCell>
                                                        <span className="text-[11px] font-mono text-muted-foreground">
                                                            {ticket.code}
                                                        </span>
                                                    </TableCell>

                                                    {/* Cliente */}
                                                    <TableCell>
                                                        <span className="text-xs">
                                                            {ticket.clientName || (
                                                                <span className="text-muted-foreground">
                                                                    —
                                                                </span>
                                                            )}
                                                        </span>
                                                    </TableCell>

                                                    {/* Prodotto */}
                                                    <TableCell>
                                                        <span className="text-xs">
                                                            {ticket.productName || (
                                                                <span className="text-muted-foreground">
                                                                    —
                                                                </span>
                                                            )}
                                                        </span>
                                                    </TableCell>

                                                    {/* Titolo */}
                                                    <TableCell>
                                                        <span className="text-sm font-medium truncate max-w-[280px] block">
                                                            {ticket.title}
                                                        </span>
                                                    </TableCell>

                                                    {/* Descrizione */}
                                                    <TableCell>
                                                        <span className="text-xs text-muted-foreground truncate max-w-[200px] block">
                                                            {ticket.description ||
                                                                '—'}
                                                        </span>
                                                    </TableCell>

                                                    {/* Assegnatario */}
                                                    <TableCell>
                                                        <div className="flex items-center gap-2">
                                                            {ticket.assigneeFirstName ? (
                                                                <>
                                                                    <Avatar className="h-6 w-6 shrink-0">
                                                                        <AvatarFallback className="text-[9px] bg-secondary">
                                                                            {
                                                                                ticket
                                                                                    .assigneeFirstName[0]
                                                                            }
                                                                            {ticket.assigneeLastName?.[0]}
                                                                        </AvatarFallback>
                                                                    </Avatar>
                                                                    <span className="text-xs truncate">
                                                                        {
                                                                            ticket.assigneeFirstName
                                                                        }{' '}
                                                                        {ticket.assigneeLastName}
                                                                    </span>
                                                                </>
                                                            ) : (
                                                                <span className="text-xs text-muted-foreground">
                                                                    Non assegnato
                                                                </span>
                                                            )}
                                                        </div>
                                                    </TableCell>

                                                    {/* Utente Apertura */}
                                                    <TableCell>
                                                        <span className="text-xs">
                                                            {ticket.creatorFirstName
                                                                ? `${ticket.creatorFirstName} ${ticket.creatorLastName || ''}`
                                                                : '—'}
                                                        </span>
                                                    </TableCell>

                                                    {/* Data Apertura */}
                                                    <TableCell>
                                                        <span className="text-xs text-muted-foreground">
                                                            {format(
                                                                new Date(
                                                                    ticket.createdAt
                                                                ),
                                                                'dd MMM yyyy',
                                                                { locale: it }
                                                            )}
                                                        </span>
                                                    </TableCell>
                                                </TableRow>
                                            );
                                        })}

                                        {sortedAndFiltered.length === 0 && (
                                            <TableRow>
                                                <TableCell
                                                    colSpan={9}
                                                    className="h-32 text-center"
                                                >
                                                    <Ticket className="h-10 w-10 text-muted-foreground/30 mx-auto mb-3" />
                                                    <p className="text-sm font-medium text-muted-foreground">
                                                        Nessun ticket trovato
                                                    </p>
                                                    <p className="text-xs text-muted-foreground/60 mt-1">
                                                        Prova a cambiare i
                                                        filtri o crea un nuovo
                                                        ticket
                                                    </p>
                                                    <Button
                                                        size="sm"
                                                        className="mt-3 gap-2"
                                                        onClick={() =>
                                                            setCreateOpen(true)
                                                        }
                                                    >
                                                        <Plus className="h-3.5 w-3.5" />
                                                        Crea Ticket
                                                    </Button>
                                                </TableCell>
                                            </TableRow>
                                        )}
                                    </TableBody>
                                </Table>
                            </div>
                        </CardContent>
                    </Card>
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
