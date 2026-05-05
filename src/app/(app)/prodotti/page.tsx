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
    Search, Plus, Loader2, Package, MoreVertical, Edit3, Trash2,
    CheckCircle2, XCircle,
} from 'lucide-react';
import {
    getProducts, createProduct, updateProduct, deleteProduct,
    type AppProduct, type ProductInput,
} from '@/lib/api';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

// ──────────────── Product Dialog (Create/Edit) ────────────────
function ProductDialog({ open, onOpenChange, product, onSaved }: {
    open: boolean; onOpenChange: (o: boolean) => void; product: AppProduct | null; onSaved: () => void;
}) {
    const [saving, setSaving] = useState(false);
    const [form, setForm] = useState<ProductInput>({
        name: '', description: '', isActive: true,
    });
    const set = (k: string, v: unknown) => setForm(p => ({ ...p, [k]: v }));

    useEffect(() => {
        if (product) {
            setForm({
                name: product.name,
                description: product.description || '',
                isActive: product.isActive,
            });
        } else {
            setForm({ name: '', description: '', isActive: true });
        }
    }, [product, open]);

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (!form.name.trim()) { toast.error('Nome prodotto obbligatorio'); return; }
        setSaving(true);
        try {
            if (product) {
                await updateProduct(product.id, form);
                toast.success('Prodotto aggiornato');
            } else {
                await createProduct(form);
                toast.success('Prodotto creato');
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
                            <Package className="h-5 w-5 text-primary" />
                        </div>
                        {product ? 'Modifica Prodotto' : 'Nuovo Prodotto'}
                    </DialogTitle>
                    <DialogDescription>
                        {product ? 'Modifica le informazioni del prodotto' : 'Inserisci i dati del nuovo prodotto nel catalogo'}
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4 pt-2">
                    <div className="space-y-2">
                        <Label className="text-xs mb-1.5">Nome Prodotto *</Label>
                        <Input value={form.name} onChange={e => set('name', e.target.value)} placeholder="Es. Software Gestionale v2.0" required />
                    </div>
                    <div className="space-y-2">
                        <Label className="text-xs mb-1.5">Descrizione</Label>
                        <Textarea value={form.description || ''} onChange={e => set('description', e.target.value)} placeholder="Descrizione del prodotto..." rows={3} />
                    </div>
                    {product && (
                        <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50 border">
                            <div className="flex items-center gap-2">
                                {form.isActive ? <CheckCircle2 className="h-4 w-4 text-emerald-500" /> : <XCircle className="h-4 w-4 text-red-500" />}
                                <span className="text-sm font-medium">{form.isActive ? 'Prodotto attivo' : 'Prodotto disattivato'}</span>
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
                            {product ? 'Salva Modifiche' : 'Crea Prodotto'}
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
                    <DialogTitle className="flex items-center gap-2 text-destructive"><Trash2 className="h-5 w-5" />Elimina Prodotto</DialogTitle>
                    <DialogDescription>
                        Sei sicuro di voler eliminare il prodotto &quot;{name}&quot;? Questa azione è irreversibile.
                        I ticket e le associazioni clienti perderanno il collegamento.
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
export default function ProdottiPage() {
    const { user } = useApp();
    const isAdmin = user?.role === 'admin';

    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('active');
    const [loading, setLoading] = useState(true);
    const [products, setProducts] = useState<AppProduct[]>([]);

    // Dialogs
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editProduct, setEditProduct] = useState<AppProduct | null>(null);
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState<AppProduct | null>(null);
    const [deleting, setDeleting] = useState(false);

    const loadData = useCallback(async (signal?: AbortSignal) => {
        try {
            setLoading(true);
            const productsData = await getProducts();
            if (signal?.aborted) return;
            setProducts(productsData);
        } catch (err) {
            if (err instanceof DOMException && err.name === 'AbortError') return;
            console.error('Error loading products:', err);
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

    const filtered = products.filter(p => {
        const matchSearch = `${p.name} ${p.description || ''}`.toLowerCase().includes(search.toLowerCase());
        const matchStatus = statusFilter === 'all' || (statusFilter === 'active' ? p.isActive : !p.isActive);
        return matchSearch && matchStatus;
    });

    async function handleDelete() {
        if (!deleteTarget) return;
        setDeleting(true);
        try {
            await deleteProduct(deleteTarget.id);
            toast.success('Prodotto eliminato');
            setDeleteOpen(false);
            loadData();
        } catch (err: unknown) {
            toast.error(err instanceof Error ? err.message : 'Errore eliminazione');
        } finally { setDeleting(false); }
    }

    if (!isAdmin) {
        return (
            <div>
                <TopBar title="Catalogo Prodotti" />
                <div className="flex items-center justify-center h-[60vh]">
                    <div className="flex flex-col items-center gap-3">
                        <Package className="h-12 w-12 text-muted-foreground/30" />
                        <p className="text-sm font-medium text-muted-foreground">Accesso non autorizzato</p>
                        <p className="text-xs text-muted-foreground/60">Solo gli amministratori possono gestire il catalogo prodotti</p>
                    </div>
                </div>
            </div>
        );
    }

    if (loading) {
        return (
            <div><TopBar title="Catalogo Prodotti" />
                <div className="flex items-center justify-center h-[60vh]">
                    <div className="flex flex-col items-center gap-3">
                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                        <p className="text-sm text-muted-foreground">Caricamento prodotti...</p>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div>
            <TopBar title="Catalogo Prodotti" />
            <div className="p-6 space-y-6 animate-fade-in">

                {/* KPI Cards */}
                <div className="grid grid-cols-2 gap-4">
                    <Card className="hover:shadow-lg transition-all duration-300 group">
                        <CardContent className="p-4">
                            <div className="flex items-center justify-between">
                                <div className="space-y-1">
                                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Totale Prodotti</p>
                                    <p className="text-2xl font-bold tracking-tight">{products.length}</p>
                                </div>
                                <div className="p-2.5 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 transition-transform duration-300 group-hover:scale-110">
                                    <Package className="h-5 w-5 text-white" />
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                    <Card className="hover:shadow-lg transition-all duration-300 group">
                        <CardContent className="p-4">
                            <div className="flex items-center justify-between">
                                <div className="space-y-1">
                                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Attivi</p>
                                    <p className="text-2xl font-bold tracking-tight">{products.filter(p => p.isActive).length}</p>
                                </div>
                                <div className="p-2.5 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-600 transition-transform duration-300 group-hover:scale-110">
                                    <CheckCircle2 className="h-5 w-5 text-white" />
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
                            <Input placeholder="Cerca prodotti..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9 h-9" />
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
                    <Button className="h-9 gap-2 text-xs" onClick={() => { setEditProduct(null); setDialogOpen(true); }}>
                        <Plus className="h-3.5 w-3.5" />Nuovo Prodotto
                    </Button>
                </div>

                {/* Product Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {filtered.length === 0 ? (
                        <div className="col-span-3 flex flex-col items-center justify-center py-16 text-center">
                            <Package className="h-12 w-12 text-muted-foreground/30 mb-4" />
                            <p className="text-sm font-medium text-muted-foreground">Nessun prodotto trovato</p>
                            <p className="text-xs text-muted-foreground/60 mt-1">
                                Prova a cambiare i filtri o crea un nuovo prodotto
                            </p>
                            <Button size="sm" className="mt-4 gap-2" onClick={() => { setEditProduct(null); setDialogOpen(true); }}>
                                <Plus className="h-3.5 w-3.5" />Crea Prodotto
                            </Button>
                        </div>
                    ) : filtered.map(product => (
                        <Card key={product.id} className={cn(
                            'hover:shadow-lg transition-all duration-300 group overflow-hidden',
                            !product.isActive && 'opacity-60'
                        )}>
                            <div className="h-1 bg-gradient-to-r from-violet-500 to-purple-600" />
                            <CardContent className="p-5 space-y-3">
                                <div className="flex items-start justify-between">
                                    <div className="flex items-center gap-3">
                                        <div className="relative">
                                            <div className="h-11 w-11 rounded-lg bg-primary/10 flex items-center justify-center">
                                                <Package className="h-5 w-5 text-primary" />
                                            </div>
                                            <span className={cn(
                                                'absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-card',
                                                product.isActive ? 'bg-emerald-500' : 'bg-gray-400'
                                            )} />
                                        </div>
                                        <div>
                                            <p className="text-sm font-semibold group-hover:text-primary transition-colors">{product.name}</p>
                                        </div>
                                    </div>
                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <Button variant="ghost" size="icon" className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity">
                                                <MoreVertical className="h-3.5 w-3.5" />
                                            </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end" className="w-44">
                                            <DropdownMenuItem onClick={() => { setEditProduct(product); setDialogOpen(true); }}>
                                                <Edit3 className="h-3.5 w-3.5 mr-2" />Modifica
                                            </DropdownMenuItem>
                                            <DropdownMenuSeparator />
                                            <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => {
                                                setDeleteTarget(product);
                                                setDeleteOpen(true);
                                            }}>
                                                <Trash2 className="h-3.5 w-3.5 mr-2" />Elimina
                                            </DropdownMenuItem>
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                </div>

                                {product.description && (
                                    <p className="text-xs text-muted-foreground line-clamp-2">{product.description}</p>
                                )}

                                <div className="flex items-center justify-end pt-2 border-t border-border">
                                    {!product.isActive && <Badge variant="secondary" className="text-[10px]">Inattivo</Badge>}
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            </div>

            {/* Dialogs */}
            <ProductDialog open={dialogOpen} onOpenChange={setDialogOpen} product={editProduct} onSaved={loadData} />
            <ConfirmDeleteDialog open={deleteOpen} onOpenChange={setDeleteOpen} name={deleteTarget?.name || ''} onConfirm={handleDelete} loading={deleting} />
        </div>
    );
}
