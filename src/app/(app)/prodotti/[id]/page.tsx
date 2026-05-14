'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import TopBar from '@/components/layout/topbar';
import { useApp } from '@/lib/context';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/table';
import {
    ArrowLeft, Loader2, Package, Save, Trash2,
    CheckCircle2, XCircle, Plus, X, Boxes,
} from 'lucide-react';
import {
    getProductById, updateProduct, deleteProduct,
    getProductModules, createProductModule, updateProductModule, deleteProductModule,
    type AppProduct, type AppProductModule, type ProductModuleInput,
} from '@/lib/api';
import { toast } from 'sonner';

export default function ProductDetailPage() {
    const params = useParams();
    const router = useRouter();
    const { user } = useApp();
    const productId = params.id as string;
    const isAdmin = user?.role === 'admin';

    const [loading, setLoading] = useState(true);
    const [product, setProduct] = useState<AppProduct | null>(null);
    const [modules, setModules] = useState<AppProductModule[]>([]);

    const [editMode, setEditMode] = useState(false);
    const [editName, setEditName] = useState('');
    const [editDescription, setEditDescription] = useState('');
    const [editIsActive, setEditIsActive] = useState(true);
    const [saving, setSaving] = useState(false);

    const [editingModuleId, setEditingModuleId] = useState<string | null>(null);
    const [editModule, setEditModule] = useState<Partial<ProductModuleInput>>({});
    const [savingModule, setSavingModule] = useState(false);

    const [newModule, setNewModule] = useState<ProductModuleInput>({ group: '', code: '', description: '' });
    const [addingModule, setAddingModule] = useState(false);

    const loadData = useCallback(async () => {
        try {
            setLoading(true);
            const [productData, modulesData] = await Promise.all([
                getProductById(productId),
                getProductModules(productId),
            ]);
            setProduct(productData);
            setModules(modulesData);
            setEditName(productData.name);
            setEditDescription(productData.description || '');
            setEditIsActive(productData.isActive);
            setEditMode(false);
        } catch (err) {
            console.error('Error loading product:', err);
            toast.error('Errore nel caricamento dati');
        } finally {
            setLoading(false);
        }
    }, [productId]);

    useEffect(() => { loadData(); }, [loadData]);

    const handleSave = async () => {
        if (!product || !editName.trim()) { toast.error('Il codice prodotto è obbligatorio'); return; }
        try {
            setSaving(true);
            const updated = await updateProduct(product.id, {
                name: editName.trim(),
                description: editDescription || undefined,
                isActive: editIsActive,
            });
            setProduct(updated);
            setEditMode(false);
            toast.success('Prodotto aggiornato');
        } catch (err: unknown) {
            toast.error(err instanceof Error ? err.message : 'Errore salvataggio');
        } finally { setSaving(false); }
    };

    const handleDelete = async () => {
        if (!product) return;
        try {
            await deleteProduct(product.id);
            toast.success('Prodotto eliminato');
            router.push('/prodotti');
        } catch (err: unknown) {
            toast.error(err instanceof Error ? err.message : 'Errore eliminazione');
        }
    };

    const startEditModule = (m: AppProductModule) => {
        setEditingModuleId(m.id);
        setEditModule({ group: m.group, code: m.code, description: m.description });
    };

    const cancelEditModule = () => {
        setEditingModuleId(null);
        setEditModule({});
    };

    const saveModule = async () => {
        if (!editingModuleId || !editModule.group?.trim() || !editModule.code?.trim() || !editModule.description?.trim()) {
            toast.error('Tutti i campi sono obbligatori');
            return;
        }
        try {
            setSavingModule(true);
            const updated = await updateProductModule(productId, editingModuleId, {
                group: editModule.group.trim(),
                code: editModule.code.trim(),
                description: editModule.description.trim(),
            });
            setModules(prev => prev.map(m => m.id === updated.id ? updated : m));
            setEditingModuleId(null);
            setEditModule({});
            toast.success('Modulo aggiornato');
        } catch (err: unknown) {
            toast.error(err instanceof Error ? err.message : 'Errore salvataggio modulo');
        } finally { setSavingModule(false); }
    };

    const handleDeleteModule = async (moduleId: string) => {
        try {
            await deleteProductModule(productId, moduleId);
            setModules(prev => prev.filter(m => m.id !== moduleId));
            toast.success('Modulo eliminato');
        } catch (err: unknown) {
            toast.error(err instanceof Error ? err.message : 'Errore eliminazione modulo');
        }
    };

    const addModule = async () => {
        if (!newModule.group.trim() || !newModule.code.trim() || !newModule.description.trim()) {
            toast.error('Tutti i campi sono obbligatori');
            return;
        }
        try {
            setAddingModule(true);
            const created = await createProductModule(productId, {
                group: newModule.group.trim(),
                code: newModule.code.trim(),
                description: newModule.description.trim(),
            });
            setModules(prev => [...prev, created]);
            setNewModule({ group: '', code: '', description: '' });
            toast.success('Modulo creato');
        } catch (err: unknown) {
            toast.error(err instanceof Error ? err.message : 'Errore creazione modulo');
        } finally { setAddingModule(false); }
    };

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
            <div>
                <TopBar title="Dettaglio Prodotto" />
                <div className="flex items-center justify-center h-[60vh]">
                    <div className="flex flex-col items-center gap-3">
                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                        <p className="text-sm text-muted-foreground">Caricamento prodotto...</p>
                    </div>
                </div>
            </div>
        );
    }

    if (!product) {
        return (
            <div>
                <TopBar title="Prodotto non trovato" />
                <div className="flex flex-col items-center justify-center h-[60vh] gap-4">
                    <Package className="h-16 w-16 text-muted-foreground/30" />
                    <p className="text-lg font-medium text-muted-foreground">Prodotto non trovato</p>
                    <Button variant="outline" onClick={() => router.push('/prodotti')} className="gap-2">
                        <ArrowLeft className="h-4 w-4" />
                        Torna ai Prodotti
                    </Button>
                </div>
            </div>
        );
    }

    return (
        <div>
            <TopBar title="Dettaglio Prodotto" />
            <div className="p-3 animate-fade-in space-y-3">

                {/* Product Info Card */}
                <Card>
                    <CardHeader className="py-2 px-3">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <Button
                                    variant="outline"
                                    size="icon"
                                    className="h-7 w-7"
                                    onClick={() => router.push('/prodotti')}
                                >
                                    <ArrowLeft className="h-3 w-3" />
                                </Button>
                                <div className="p-1.5 rounded-lg bg-primary/10">
                                    <Package className="h-4 w-4 text-primary" />
                                </div>
                                <CardTitle className="text-sm">Informazioni Prodotto</CardTitle>
                            </div>
                            <div className="flex items-center gap-1.5">
                                {editMode ? (
                                    <>
                                        <Button variant="outline" size="sm" className="h-7 text-xs" onClick={() => {
                                            setEditMode(false);
                                            setEditName(product.name);
                                            setEditDescription(product.description || '');
                                            setEditIsActive(product.isActive);
                                        }}>
                                            Annulla
                                        </Button>
                                        <Button size="sm" className="h-7 text-xs gap-1" onClick={handleSave} disabled={saving}>
                                            {saving && <Loader2 className="h-3 w-3 animate-spin" />}
                                            <Save className="h-3 w-3" />
                                            Salva
                                        </Button>
                                    </>
                                ) : (
                                    <>
                                        <Button variant="outline" size="sm" className="h-7 text-xs" onClick={() => setEditMode(true)}>
                                            Modifica
                                        </Button>
                                        <Button variant="destructive" size="sm" className="h-7 text-xs gap-1" onClick={handleDelete}>
                                            <Trash2 className="h-3 w-3" />
                                            Elimina
                                        </Button>
                                    </>
                                )}
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="pt-0 px-4 pb-3 space-y-3">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                            <div className="space-y-1">
                                <p className="text-xs font-medium text-muted-foreground">Codice</p>
                                {editMode ? (
                                    <Input
                                        value={editName}
                                        onChange={e => setEditName(e.target.value)}
                                        className="h-8 text-sm"
                                        placeholder="Codice prodotto"
                                    />
                                ) : (
                                    <p className="text-sm font-semibold font-mono">{product.name}</p>
                                )}
                            </div>
                            <div className="md:col-span-2 space-y-1">
                                <p className="text-xs font-medium text-muted-foreground">Descrizione</p>
                                {editMode ? (
                                    <Textarea
                                        value={editDescription}
                                        onChange={e => setEditDescription(e.target.value)}
                                        className="text-sm min-h-[60px]"
                                        placeholder="Descrizione del prodotto"
                                    />
                                ) : (
                                    <p className="text-sm">{product.description || <span className="text-muted-foreground/50 italic">Nessuna descrizione</span>}</p>
                                )}
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            <p className="text-xs font-medium text-muted-foreground">Stato:</p>
                            {editMode ? (
                                <Button
                                    type="button"
                                    variant={editIsActive ? 'default' : 'outline'}
                                    size="sm"
                                    className="h-7 text-xs gap-1"
                                    onClick={() => setEditIsActive(!editIsActive)}
                                >
                                    {editIsActive ? (
                                        <><CheckCircle2 className="h-3 w-3" /> Attivo</>
                                    ) : (
                                        <><XCircle className="h-3 w-3" /> Inattivo</>
                                    )}
                                </Button>
                            ) : (
                                <Badge variant={product.isActive ? 'default' : 'secondary'} className="text-xs gap-1">
                                    {product.isActive ? (
                                        <><CheckCircle2 className="h-3 w-3" /> Attivo</>
                                    ) : (
                                        <><XCircle className="h-3 w-3" /> Inattivo</>
                                    )}
                                </Badge>
                            )}
                        </div>
                    </CardContent>
                </Card>

                {/* Modules Card */}
                <Card>
                    <CardHeader className="py-2 px-3">
                        <div className="flex items-center gap-2">
                            <div className="p-1.5 rounded-lg bg-violet-500/10">
                                <Boxes className="h-4 w-4 text-violet-500" />
                            </div>
                            <CardTitle className="text-sm">Moduli ({modules.length})</CardTitle>
                        </div>
                    </CardHeader>
                    <CardContent className="pt-0 px-0 pb-0">
                        {modules.length === 0 && !newModule.group && !newModule.code ? (
                            <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
                                <Boxes className="h-10 w-10 text-muted-foreground/20 mb-3" />
                                <p className="text-sm font-medium text-muted-foreground">Nessun modulo</p>
                                <p className="text-xs text-muted-foreground/60 mt-1">Aggiungi il primo modulo utilizzando la riga qui sotto</p>
                            </div>
                        ) : (
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead className="text-xs w-[25%]">Gruppo</TableHead>
                                        <TableHead className="text-xs w-[20%]">Codice</TableHead>
                                        <TableHead className="text-xs w-[40%]">Descrizione</TableHead>
                                        <TableHead className="text-xs w-[15%] text-right">Azioni</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {modules.map(m => (
                                        <TableRow key={m.id} className="group">
                                            {editingModuleId === m.id ? (
                                                <>
                                                    <TableCell>
                                                        <Input
                                                            value={editModule.group || ''}
                                                            onChange={e => setEditModule(p => ({ ...p, group: e.target.value }))}
                                                            className="h-7 text-xs"
                                                        />
                                                    </TableCell>
                                                    <TableCell>
                                                        <Input
                                                            value={editModule.code || ''}
                                                            onChange={e => setEditModule(p => ({ ...p, code: e.target.value }))}
                                                            className="h-7 text-xs"
                                                        />
                                                    </TableCell>
                                                    <TableCell>
                                                        <Input
                                                            value={editModule.description || ''}
                                                            onChange={e => setEditModule(p => ({ ...p, description: e.target.value }))}
                                                            className="h-7 text-xs"
                                                        />
                                                    </TableCell>
                                                    <TableCell className="text-right">
                                                        <div className="flex items-center justify-end gap-1">
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                className="h-6 w-6 text-muted-foreground hover:text-foreground"
                                                                onClick={cancelEditModule}
                                                            >
                                                                <X className="h-3 w-3" />
                                                            </Button>
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                className="h-6 w-6 text-emerald-600 hover:text-emerald-700"
                                                                onClick={saveModule}
                                                                disabled={savingModule}
                                                            >
                                                                {savingModule ? <Loader2 className="h-3 w-3 animate-spin" /> : <CheckCircle2 className="h-3 w-3" />}
                                                            </Button>
                                                        </div>
                                                    </TableCell>
                                                </>
                                            ) : (
                                                <>
                                                    <TableCell className="text-xs font-medium cursor-pointer hover:text-primary transition-colors" onClick={() => startEditModule(m)}>
                                                        {m.group}
                                                    </TableCell>
                                                    <TableCell className="text-xs font-mono cursor-pointer hover:text-primary transition-colors" onClick={() => startEditModule(m)}>
                                                        {m.code}
                                                    </TableCell>
                                                    <TableCell className="text-xs cursor-pointer hover:text-primary transition-colors" onClick={() => startEditModule(m)}>
                                                        {m.description}
                                                    </TableCell>
                                                    <TableCell className="text-right">
                                                        <div className="flex items-center justify-end gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                className="h-6 w-6 text-destructive hover:text-destructive"
                                                                onClick={(e) => { e.stopPropagation(); handleDeleteModule(m.id); }}
                                                            >
                                                                <Trash2 className="h-3 w-3" />
                                                            </Button>
                                                        </div>
                                                    </TableCell>
                                                </>
                                            )}
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        )}

                        {/* Add new module row */}
                        <div className="border-t p-2 px-3">
                            <div className="flex items-center gap-2">
                                <div className="flex-1 grid grid-cols-1 sm:grid-cols-[1fr_1fr_2fr_auto] gap-2">
                                    <Input
                                        value={newModule.group}
                                        onChange={e => setNewModule(p => ({ ...p, group: e.target.value }))}
                                        placeholder="Gruppo"
                                        className="h-7 text-xs"
                                        onKeyDown={e => { if (e.key === 'Enter') addModule(); }}
                                    />
                                    <Input
                                        value={newModule.code}
                                        onChange={e => setNewModule(p => ({ ...p, code: e.target.value }))}
                                        placeholder="Codice"
                                        className="h-7 text-xs"
                                        onKeyDown={e => { if (e.key === 'Enter') addModule(); }}
                                    />
                                    <Input
                                        value={newModule.description}
                                        onChange={e => setNewModule(p => ({ ...p, description: e.target.value }))}
                                        placeholder="Descrizione"
                                        className="h-7 text-xs"
                                        onKeyDown={e => { if (e.key === 'Enter') addModule(); }}
                                    />
                                    <Button
                                        size="sm"
                                        className="h-7 text-xs gap-1"
                                        onClick={addModule}
                                        disabled={addingModule || !newModule.group.trim() || !newModule.code.trim() || !newModule.description.trim()}
                                    >
                                        {addingModule ? <Loader2 className="h-3 w-3 animate-spin" /> : <Plus className="h-3 w-3" />}
                                        Aggiungi
                                    </Button>
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}