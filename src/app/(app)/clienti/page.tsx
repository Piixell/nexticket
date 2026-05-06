'use client';

import React, { useState, useEffect, useCallback } from 'react';
import TopBar from '@/components/layout/topbar';
import { useApp } from '@/lib/context';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from '@/components/ui/dialog';
import {
    DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
    Search, Plus, Loader2, Building2, MoreVertical, Edit3, Trash2,
    Mail, Phone, Globe, MapPin, FileText, CheckCircle2, XCircle,
    Users, Briefcase, Package, X,
} from 'lucide-react';
import {
    getClients, createClientCompany, updateClientCompany, deleteClientCompany,
    type AppClient, type ClientInput,
    getProfiles, type AppUser,
    getCommesse, type AppCommessa,
    getProducts, getClientProducts, addClientProduct, removeClientProduct,
    type AppProduct,
} from '@/lib/api';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

// ──────────────── Client Dialog (Create/Edit) ────────────────
function ClientDialog({ open, onOpenChange, client, onSaved }: {
    open: boolean; onOpenChange: (o: boolean) => void; client: AppClient | null; onSaved: () => void;
}) {
    const [saving, setSaving] = useState(false);
    const [form, setForm] = useState<ClientInput>({
        name: '', vatNumber: '', email: '', phone: '', address: '', website: '', notes: '', isActive: true,
    });
    const set = (k: string, v: unknown) => setForm(p => ({ ...p, [k]: v }));

    // Product management state
    const [allProducts, setAllProducts] = useState<AppProduct[]>([]);
    const [clientProducts, setClientProducts] = useState<AppProduct[]>([]);
    const [selectedProductId, setSelectedProductId] = useState('');
    const [productLoading, setProductLoading] = useState(false);

    const loadClientProducts = useCallback(async (clientId: string) => {
        try {
            const [products, cProducts] = await Promise.all([
                getProducts(),
                getClientProducts(clientId),
            ]);
            setAllProducts(products);
            setClientProducts(cProducts);
        } catch {
            // silent
        }
    }, []);

    useEffect(() => {
        if (client && open) {
            loadClientProducts(client.id);
        } else {
            setAllProducts([]);
            setClientProducts([]);
            setSelectedProductId('');
        }
    }, [client, open, loadClientProducts]);

    const handleAddProduct = async () => {
        if (!client || !selectedProductId) return;
        setProductLoading(true);
        try {
            await addClientProduct(client.id, selectedProductId);
            await loadClientProducts(client.id);
            setSelectedProductId('');
            toast.success('Prodotto aggiunto al cliente');
        } catch (err: unknown) {
            toast.error(err instanceof Error ? err.message : 'Errore');
        } finally { setProductLoading(false); }
    };

    const handleRemoveProduct = async (productId: string) => {
        if (!client) return;
        setProductLoading(true);
        try {
            await removeClientProduct(client.id, productId);
            await loadClientProducts(client.id);
            toast.success('Prodotto rimosso dal cliente');
        } catch (err: unknown) {
            toast.error(err instanceof Error ? err.message : 'Errore');
        } finally { setProductLoading(false); }
    };

    const availableProducts = allProducts.filter(
        p => p.isActive && !clientProducts.some(cp => cp.id === p.id)
    );

    useEffect(() => {
        if (client) {
            setForm({
                name: client.name,
                vatNumber: client.vatNumber || '',
                email: client.email || '',
                phone: client.phone || '',
                address: client.address || '',
                website: client.website || '',
                notes: client.notes || '',
                isActive: client.isActive,
            });
        } else {
            setForm({ name: '', vatNumber: '', email: '', phone: '', address: '', website: '', notes: '', isActive: true });
        }
    }, [client, open]);

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (!form.name.trim()) { toast.error('Nome azienda obbligatorio'); return; }
        setSaving(true);
        try {
            if (client) {
                await updateClientCompany(client.id, form);
                toast.success('Cliente aggiornato');
            } else {
                await createClientCompany(form);
                toast.success('Cliente creato');
            }
            onSaved();
            onOpenChange(false);
        } catch (err: unknown) {
            toast.error(err instanceof Error ? err.message : 'Errore');
        } finally { setSaving(false); }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <div className="p-2 rounded-lg bg-primary/10">
                            <Building2 className="h-5 w-5 text-primary" />
                        </div>
                        {client ? 'Modifica Cliente' : 'Nuovo Cliente'}
                    </DialogTitle>
                    <DialogDescription>
                        {client ? 'Modifica le informazioni dell\'azienda cliente' : 'Inserisci i dati della nuova azienda cliente'}
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4 pt-2">
                    <div className="grid grid-cols-2 gap-3">
                        <div className="col-span-2">
                            <Label className="text-xs mb-1.5">Nome Azienda *</Label>
                            <Input value={form.name} onChange={e => set('name', e.target.value)} placeholder="Es. Acme S.r.l." required />
                        </div>
                        <div>
                            <Label className="text-xs mb-1.5">P.IVA / Cod. Fiscale</Label>
                            <Input value={form.vatNumber || ''} onChange={e => set('vatNumber', e.target.value)} placeholder="IT01234567890" />
                        </div>
                        <div>
                            <Label className="text-xs mb-1.5">Email</Label>
                            <Input type="email" value={form.email || ''} onChange={e => set('email', e.target.value)} placeholder="info@azienda.it" />
                        </div>
                        <div>
                            <Label className="text-xs mb-1.5">Telefono</Label>
                            <Input value={form.phone || ''} onChange={e => set('phone', e.target.value)} placeholder="+39 02 1234567" />
                        </div>
                        <div>
                            <Label className="text-xs mb-1.5">Sito Web</Label>
                            <Input value={form.website || ''} onChange={e => set('website', e.target.value)} placeholder="https://www.azienda.it" />
                        </div>
                        <div className="col-span-2">
                            <Label className="text-xs mb-1.5">Indirizzo</Label>
                            <Input value={form.address || ''} onChange={e => set('address', e.target.value)} placeholder="Via Roma 1, 20121 Milano" />
                        </div>
                        <div className="col-span-2">
                            <Label className="text-xs mb-1.5">Note</Label>
                            <Textarea value={form.notes || ''} onChange={e => set('notes', e.target.value)} placeholder="Note aggiuntive..." rows={3} />
                        </div>
                    </div>

                    {/* Prodotti Acquistati (solo in modifica) */}
                    {client && (
                        <div className="space-y-3 p-4 rounded-lg bg-muted/30 border">
                            <div className="flex items-center gap-2">
                                <Package className="h-4 w-4 text-primary" />
                                <Label className="text-sm font-semibold">Prodotti Acquistati</Label>
                                <Badge variant="secondary" className="text-[10px]">{clientProducts.length}</Badge>
                            </div>

                            {/* Lista prodotti associati */}
                            {clientProducts.length > 0 && (
                                <div className="flex flex-wrap gap-1.5">
                                    {clientProducts.map(p => (
                                        <Badge key={p.id} variant="outline" className="text-xs gap-1 pr-1">
                                            {p.description || p.name}
                                            <button
                                                type="button"
                                                onClick={() => handleRemoveProduct(p.id)}
                                                disabled={productLoading}
                                                className="ml-0.5 rounded-full hover:bg-destructive/20 p-0.5"
                                            >
                                                <X className="h-2.5 w-2.5" />
                                            </button>
                                        </Badge>
                                    ))}
                                </div>
                            )}

                            {clientProducts.length === 0 && (
                                <p className="text-xs text-muted-foreground">Nessun prodotto associato a questo cliente</p>
                            )}

                            {/* Select per aggiungere prodotto */}
                            {availableProducts.length > 0 && (
                                <div className="flex gap-2">
                                    <Select value={selectedProductId} onValueChange={setSelectedProductId}>
                                        <SelectTrigger className="flex-1 h-9">
                                            <SelectValue placeholder="Seleziona prodotto da aggiungere..." />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {availableProducts.map(p => (
                                                <SelectItem key={p.id} value={p.id}>{p.name}{p.description ? ` - ${p.description}` : ''}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        className="h-9 gap-1"
                                        onClick={handleAddProduct}
                                        disabled={!selectedProductId || productLoading}
                                    >
                                        {productLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
                                        Aggiungi
                                    </Button>
                                </div>
                            )}

                            {availableProducts.length === 0 && clientProducts.length > 0 && (
                                <p className="text-[11px] text-muted-foreground">Tutti i prodotti attivi sono già associati</p>
                            )}
                        </div>
                    )}

                    {client && (
                        <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50 border">
                            <div className="flex items-center gap-2">
                                {form.isActive ? <CheckCircle2 className="h-4 w-4 text-emerald-500" /> : <XCircle className="h-4 w-4 text-red-500" />}
                                <span className="text-sm font-medium">{form.isActive ? 'Cliente attivo' : 'Cliente disattivato'}</span>
                            </div>
                            <Button type="button" variant={form.isActive ? 'outline' : 'default'} size="sm" className="h-7 text-xs"
                                onClick={() => set('isActive', !form.isActive)}>
                                {form.isActive ? 'Disattiva' : 'Attiva'}
                            </Button>
                        </div>
                    )}
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Annulla</Button>
                        <Button type="submit" disabled={saving} className="gap-2">
                            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                            {client ? 'Salva Modifiche' : 'Crea Cliente'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

// ──────────────── Delete Confirm Dialog ────────────────
function ConfirmDeleteDialog({ open, onOpenChange, name, onConfirm, loading }: {
    open: boolean; onOpenChange: (o: boolean) => void; name: string; onConfirm: () => void; loading: boolean;
}) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-sm">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-destructive"><Trash2 className="h-5 w-5" />Elimina Cliente</DialogTitle>
                    <DialogDescription>
                        Sei sicuro di voler eliminare il cliente &quot;{name}&quot;? Questa azione è irreversibile.
                        Le commesse e gli utenti associati perderanno il collegamento.
                    </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>Annulla</Button>
                    <Button variant="destructive" onClick={onConfirm} disabled={loading}>
                        {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Elimina
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

// ──────────────── Main Page ────────────────
export default function ClientiPage() {
    const { user } = useApp();
    const canManage = user?.role === 'admin' || user?.role === 'manager';

    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('active');
    const [loading, setLoading] = useState(true);
    const [clients, setClients] = useState<AppClient[]>([]);
    const [users, setUsers] = useState<AppUser[]>([]);
    const [commesse, setCommesse] = useState<AppCommessa[]>([]);

    // Dialogs
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editClient, setEditClient] = useState<AppClient | null>(null);
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState<AppClient | null>(null);
    const [deleting, setDeleting] = useState(false);

    const loadData = useCallback(async (signal?: AbortSignal) => {
        try {
            setLoading(true);
            const [clientsData, usersData, commesseData] = await Promise.all([
                getClients(true), // include inactive
                getProfiles(),
                getCommesse(),
            ]);

            if (signal?.aborted) return;

            setClients(clientsData);
            setUsers(usersData);
            setCommesse(commesseData);
        } catch (err) {
            if (err instanceof DOMException && err.name === 'AbortError') return;
            console.error('Error loading clients:', err);
            toast.error('Errore nel caricamento dati');
        } finally {
            if (!signal?.aborted) setLoading(false);
        }
    }, []);

    useEffect(() => {
        const controller = new AbortController();
        loadData(controller.signal);
        return () => controller.abort();
    }, [loadData]);

    const filtered = clients.filter(c => {
        const matchSearch = `${c.name} ${c.email || ''} ${c.vatNumber || ''} ${c.phone || ''}`.toLowerCase().includes(search.toLowerCase());
        const matchStatus = statusFilter === 'all' || (statusFilter === 'active' ? c.isActive : !c.isActive);
        return matchSearch && matchStatus;
    });

    // KPI: count users per client, commesse per client
    const getClientUsers = (clientId: string) => users.filter(u => u.clientId === clientId && u.isActive);
    const getClientCommesse = (clientId: string) => commesse.filter(c => c.clientId === clientId);

    async function handleDelete() {
        if (!deleteTarget) return;
        setDeleting(true);
        try {
            await deleteClientCompany(deleteTarget.id);
            toast.success('Cliente eliminato');
            setDeleteOpen(false);
            loadData();
        } catch (err: unknown) {
            toast.error(err instanceof Error ? err.message : 'Errore eliminazione');
        } finally { setDeleting(false); }
    }

    if (loading) {
        return (
            <div><TopBar title="Anagrafica Clienti" />
                <div className="flex items-center justify-center h-[60vh]">
                    <div className="flex flex-col items-center gap-3">
                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                        <p className="text-sm text-muted-foreground">Caricamento clienti...</p>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div>
            <TopBar title="Anagrafica Clienti" />
            <div className="p-6 space-y-6 animate-fade-in">

                {/* KPI Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <Card className="hover:shadow-lg transition-all duration-300 group">
                        <CardContent className="p-4">
                            <div className="flex items-center justify-between">
                                <div className="space-y-1">
                                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Totale Clienti</p>
                                    <p className="text-2xl font-bold tracking-tight">{clients.length}</p>
                                </div>
                                <div className="p-2.5 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 transition-transform duration-300 group-hover:scale-110">
                                    <Building2 className="h-5 w-5 text-white" />
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                    <Card className="hover:shadow-lg transition-all duration-300 group">
                        <CardContent className="p-4">
                            <div className="flex items-center justify-between">
                                <div className="space-y-1">
                                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Attivi</p>
                                    <p className="text-2xl font-bold tracking-tight">{clients.filter(c => c.isActive).length}</p>
                                </div>
                                <div className="p-2.5 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-600 transition-transform duration-300 group-hover:scale-110">
                                    <CheckCircle2 className="h-5 w-5 text-white" />
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                    <Card className="hover:shadow-lg transition-all duration-300 group">
                        <CardContent className="p-4">
                            <div className="flex items-center justify-between">
                                <div className="space-y-1">
                                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Utenti Collegati</p>
                                    <p className="text-2xl font-bold tracking-tight">{users.filter(u => (u.role === 'client' || u.role === 'client_admin') && u.clientId).length}</p>
                                </div>
                                <div className="p-2.5 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 transition-transform duration-300 group-hover:scale-110">
                                    <Users className="h-5 w-5 text-white" />
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                    <Card className="hover:shadow-lg transition-all duration-300 group">
                        <CardContent className="p-4">
                            <div className="flex items-center justify-between">
                                <div className="space-y-1">
                                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Commesse Collegate</p>
                                    <p className="text-2xl font-bold tracking-tight">{commesse.filter(c => c.clientId).length}</p>
                                </div>
                                <div className="p-2.5 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 transition-transform duration-300 group-hover:scale-110">
                                    <Briefcase className="h-5 w-5 text-white" />
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Toolbar */}
                <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
                    <div className="flex gap-2 flex-1 w-full sm:w-auto flex-wrap items-center">
                        <div className="relative flex-1 sm:max-w-xs">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input placeholder="Cerca clienti..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9 h-9" id="search-clients" />
                        </div>
                        <div className="flex gap-1">
                            {(['all', 'active', 'inactive'] as const).map(s => (
                                <Button
                                    key={s}
                                    variant={statusFilter === s ? 'default' : 'outline'}
                                    size="sm"
                                    className="h-9 text-xs"
                                    onClick={() => setStatusFilter(s)}
                                >
                                    {s === 'all' ? 'Tutti' : s === 'active' ? 'Attivi' : 'Inattivi'}
                                </Button>
                            ))}
                        </div>
                    </div>
                    {canManage && (
                        <Button className="h-9 gap-2 text-xs" onClick={() => { setEditClient(null); setDialogOpen(true); }} id="btn-new-client">
                            <Plus className="h-3.5 w-3.5" />Nuovo Cliente
                        </Button>
                    )}
                </div>

                {/* Client Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {filtered.length === 0 ? (
                        <div className="col-span-3 flex flex-col items-center justify-center py-16 text-center">
                            <Building2 className="h-12 w-12 text-muted-foreground/30 mb-4" />
                            <p className="text-sm font-medium text-muted-foreground">Nessun cliente trovato</p>
                            <p className="text-xs text-muted-foreground/60 mt-1">
                                Prova a cambiare i filtri o crea un nuovo cliente
                            </p>
                            {canManage && (
                                <Button size="sm" className="mt-4 gap-2" onClick={() => { setEditClient(null); setDialogOpen(true); }}>
                                    <Plus className="h-3.5 w-3.5" />Crea Cliente
                                </Button>
                            )}
                        </div>
                    ) : filtered.map(client => {
                        const clientUsers = getClientUsers(client.id);
                        const clientCommesse = getClientCommesse(client.id);

                        return (
                            <Card key={client.id} className={cn(
                                'hover:shadow-lg transition-all duration-300 group overflow-hidden',
                                !client.isActive && 'opacity-60'
                            )}>
                                <div className="h-1 bg-gradient-to-r from-blue-500 to-indigo-600" />
                                <CardContent className="p-5 space-y-4">
                                    <div className="flex items-start justify-between">
                                        <div className="flex items-center gap-3">
                                            <div className="relative">
                                                <div className="h-11 w-11 rounded-lg bg-primary/10 flex items-center justify-center">
                                                    <Building2 className="h-5 w-5 text-primary" />
                                                </div>
                                                <span className={cn(
                                                    'absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-card',
                                                    client.isActive ? 'bg-emerald-500' : 'bg-gray-400'
                                                )} />
                                            </div>
                                            <div>
                                                <p className="text-sm font-semibold group-hover:text-primary transition-colors">{client.name}</p>
                                                {client.vatNumber && <p className="text-[11px] text-muted-foreground font-mono">{client.vatNumber}</p>}
                                            </div>
                                        </div>
                                        {canManage && (
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <Button variant="ghost" size="icon" className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity">
                                                        <MoreVertical className="h-3.5 w-3.5" />
                                                    </Button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent align="end" className="w-44">
                                                    <DropdownMenuItem onClick={() => { setEditClient(client); setDialogOpen(true); }}>
                                                        <Edit3 className="h-3.5 w-3.5 mr-2" />Modifica
                                                    </DropdownMenuItem>
                                                    <DropdownMenuSeparator />
                                                    <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => {
                                                        setDeleteTarget(client);
                                                        setDeleteOpen(true);
                                                    }}>
                                                        <Trash2 className="h-3.5 w-3.5 mr-2" />Elimina
                                                    </DropdownMenuItem>
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                        )}
                                    </div>

                                    <div className="space-y-2">
                                        {client.email && (
                                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                                <Mail className="h-3 w-3 flex-shrink-0" /><span className="truncate">{client.email}</span>
                                            </div>
                                        )}
                                        {client.phone && (
                                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                                <Phone className="h-3 w-3" /><span>{client.phone}</span>
                                            </div>
                                        )}
                                        {client.website && (
                                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                                <Globe className="h-3 w-3" /><span className="truncate">{client.website}</span>
                                            </div>
                                        )}
                                        {client.address && (
                                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                                <MapPin className="h-3 w-3 flex-shrink-0" /><span className="truncate">{client.address}</span>
                                            </div>
                                        )}
                                        {client.notes && (
                                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                                <FileText className="h-3 w-3 flex-shrink-0" /><span className="line-clamp-1">{client.notes}</span>
                                            </div>
                                        )}
                                    </div>

                                    <div className="flex items-center justify-between pt-2 border-t border-border">
                                        <div className="flex items-center gap-3">
                                            <Badge variant="outline" className="text-[10px] gap-1">
                                                <Users className="h-2.5 w-2.5" />{clientUsers.length} utenti
                                            </Badge>
                                            <Badge variant="outline" className="text-[10px] gap-1">
                                                <Briefcase className="h-2.5 w-2.5" />{clientCommesse.length} commesse
                                            </Badge>
                                        </div>
                                        {!client.isActive && <Badge variant="secondary" className="text-[10px]">Inattivo</Badge>}
                                    </div>
                                </CardContent>
                            </Card>
                        );
                    })}
                </div>
            </div>

            {/* Dialogs */}
            <ClientDialog open={dialogOpen} onOpenChange={setDialogOpen} client={editClient} onSaved={loadData} />
            <ConfirmDeleteDialog open={deleteOpen} onOpenChange={setDeleteOpen} name={deleteTarget?.name || ''} onConfirm={handleDelete} loading={deleting} />
        </div>
    );
}
