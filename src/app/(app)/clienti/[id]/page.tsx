'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import TopBar from '@/components/layout/topbar';
import { useApp } from '@/lib/context';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from '@/components/ui/dialog';
import {
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
    ArrowLeft, Loader2, Building2, Save, Trash2, Plus, X,
    Mail, Phone, Globe, MapPin, FileText, CheckCircle2, XCircle,
    Users, Briefcase, Package, Contact2, Boxes, Edit3,
} from 'lucide-react';
import {
    getClientById, updateClientCompany, deleteClientCompany,
    type AppClient, type ClientInput,
    getProfiles, type AppUser,
    getCommesse, type AppCommessa,
    getProducts, getClientProducts, addClientProduct, removeClientProduct,
    type AppProduct,
    getClientContacts, createClientContact, updateClientContact, deleteClientContact,
    type AppContact, type ContactInput,
} from '@/lib/api';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { formatDistanceToNow } from 'date-fns';
import { it } from 'date-fns/locale';

export default function ClientDetailPage() {
    const params = useParams();
    const router = useRouter();
    const { user } = useApp();
    const clientId = params.id as string;

    const canManage = user?.role === 'admin' || user?.role === 'manager';

    const [loading, setLoading] = useState(true);
    const [client, setClient] = useState<AppClient | null>(null);
    const [users, setUsers] = useState<AppUser[]>([]);
    const [commesse, setCommesse] = useState<AppCommessa[]>([]);
    const [contacts, setContacts] = useState<AppContact[]>([]);

    const [editMode, setEditMode] = useState(false);
    const [editForm, setEditForm] = useState<ClientInput>({ name: '' });
    const [saving, setSaving] = useState(false);
    const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
    const [deleting, setDeleting] = useState(false);

    const [allProducts, setAllProducts] = useState<AppProduct[]>([]);
    const [clientProducts, setClientProducts] = useState<AppProduct[]>([]);
    const [selectedProductId, setSelectedProductId] = useState('');
    const [productLoading, setProductLoading] = useState(false);

    const loadData = useCallback(async () => {
        try {
            setLoading(true);
            const [clientData, usersData, commesseData, contactsData, productsData, cProductsData] = await Promise.all([
                getClientById(clientId),
                getProfiles(),
                getCommesse(),
                getClientContacts(clientId),
                getProducts(),
                getClientProducts(clientId),
            ]);
            setClient(clientData);
            setUsers(usersData);
            setCommesse(commesseData);
            setContacts(contactsData);
            setAllProducts(productsData);
            setClientProducts(cProductsData);
        } catch (err) {
            console.error('Error loading client:', err);
            toast.error('Errore nel caricamento dati');
        } finally {
            setLoading(false);
        }
    }, [clientId]);

    useEffect(() => { loadData(); }, [loadData]);

    const startEdit = () => {
        if (!client) return;
        setEditForm({
            name: client.name,
            vatNumber: client.vatNumber || '',
            email: client.email || '',
            phone: client.phone || '',
            address: client.address || '',
            website: client.website || '',
            notes: client.notes || '',
            isActive: client.isActive,
        });
        setEditMode(true);
    };

    const cancelEdit = () => {
        if (!client) return;
        setEditForm({
            name: client.name,
            vatNumber: client.vatNumber || '',
            email: client.email || '',
            phone: client.phone || '',
            address: client.address || '',
            website: client.website || '',
            notes: client.notes || '',
            isActive: client.isActive,
        });
        setEditMode(false);
    };

    const saveEdit = async () => {
        if (!client || !editForm.name.trim()) { toast.error('Nome azienda obbligatorio'); return; }
        try {
            setSaving(true);
            const updated = await updateClientCompany(client.id, editForm);
            setClient(updated);
            setEditMode(false);
            toast.success('Cliente aggiornato');
        } catch (err: unknown) {
            toast.error(err instanceof Error ? err.message : 'Errore');
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async () => {
        if (!client) return;
        try {
            setDeleting(true);
            await deleteClientCompany(client.id);
            toast.success('Cliente eliminato');
            router.push('/clienti');
        } catch (err: unknown) {
            toast.error(err instanceof Error ? err.message : 'Errore eliminazione');
        } finally {
            setDeleting(false);
            setDeleteConfirmOpen(false);
        }
    };

    const handleToggleActive = async () => {
        if (!client) return;
        try {
            const updated = await updateClientCompany(client.id, { isActive: !client.isActive });
            setClient(updated);
            setEditForm(p => ({ ...p, isActive: !client.isActive }));
        } catch (err: unknown) {
            toast.error(err instanceof Error ? err.message : 'Errore');
        }
    };

    const handleAddProduct = async () => {
        if (!client || !selectedProductId) return;
        setProductLoading(true);
        try {
            await addClientProduct(client.id, selectedProductId);
            const updated = await getClientProducts(client.id);
            setClientProducts(updated);
            setSelectedProductId('');
            toast.success('Prodotto aggiunto');
        } catch (err: unknown) {
            toast.error(err instanceof Error ? err.message : 'Errore');
        } finally { setProductLoading(false); }
    };

    const handleRemoveProduct = async (productId: string) => {
        if (!client) return;
        setProductLoading(true);
        try {
            await removeClientProduct(client.id, productId);
            const updated = await getClientProducts(client.id);
            setClientProducts(updated);
            toast.success('Prodotto rimosso');
        } catch (err: unknown) {
            toast.error(err instanceof Error ? err.message : 'Errore');
        } finally { setProductLoading(false); }
    };

    const handleUpdateContact = async (contactId: string, data: Partial<ContactInput>) => {
        try {
            const updated = await updateClientContact(clientId, contactId, data);
            setContacts(prev => prev.map(c => c.id === contactId ? updated : c));
            toast.success('Contatto aggiornato');
        } catch (err: unknown) {
            toast.error(err instanceof Error ? err.message : 'Errore');
        }
    };

    const handleDeleteContact = async (contactId: string) => {
        try {
            await deleteClientContact(clientId, contactId);
            setContacts(prev => prev.filter(c => c.id !== contactId));
            toast.success('Contatto eliminato');
        } catch (err: unknown) {
            toast.error(err instanceof Error ? err.message : 'Errore');
        }
    };

    const clientUsers = users.filter(u => u.clientId === clientId && u.isActive);
    const clientCommesse = commesse.filter(c => c.clientId === clientId);

    const availableProducts = allProducts.filter(
        p => p.isActive && !clientProducts.some(cp => cp.id === p.id)
    );

    const set = (k: string, v: unknown) => setEditForm(p => ({ ...p, [k]: v }));

    if (loading) {
        return (
            <div>
                <TopBar title="Dettaglio Cliente" />
                <div className="flex items-center justify-center h-[60vh]">
                    <div className="flex flex-col items-center gap-3">
                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                        <p className="text-sm text-muted-foreground">Caricamento cliente...</p>
                    </div>
                </div>
            </div>
        );
    }

    if (!client) {
        return (
            <div>
                <TopBar title="Cliente non trovato" />
                <div className="flex flex-col items-center justify-center h-[60vh] gap-4">
                    <Building2 className="h-16 w-16 text-muted-foreground/30" />
                    <p className="text-lg font-medium text-muted-foreground">Cliente non trovato</p>
                    <Button variant="outline" onClick={() => router.push('/clienti')} className="gap-2">
                        <ArrowLeft className="h-4 w-4" />
                        Torna ai Clienti
                    </Button>
                </div>
            </div>
        );
    }

    return (
        <div>
            <TopBar title="Dettaglio Cliente" />
            <div className="p-3 animate-fade-in space-y-3">

                {/* ── Header ── */}
                <div className="flex flex-col gap-2">
                    <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-2 min-w-0">
                            <Button
                                variant="outline"
                                size="icon"
                                className="h-7 w-7 flex-shrink-0 mt-0.5"
                                onClick={() => router.push('/clienti')}
                            >
                                <ArrowLeft className="h-3 w-3" />
                            </Button>
                            <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
                                    <Badge variant="outline" className={cn(
                                        'text-xs py-0.5 h-5',
                                        client.isActive
                                            ? 'bg-emerald-500/10 text-emerald-600 border-emerald-200'
                                            : 'bg-gray-500/10 text-gray-500 border-gray-200'
                                    )}>
                                        {client.isActive ? <CheckCircle2 className="h-2.5 w-2.5 mr-0.5" /> : <XCircle className="h-2.5 w-2.5 mr-0.5" />}
                                        {client.isActive ? 'Attivo' : 'Inattivo'}
                                    </Badge>
                                    <Badge variant="outline" className="text-xs py-0.5 h-5 gap-0.5">
                                        <Users className="h-2.5 w-2.5" />{clientUsers.length}
                                    </Badge>
                                    <Badge variant="outline" className="text-xs py-0.5 h-5 gap-0.5">
                                        <Briefcase className="h-2.5 w-2.5" />{clientCommesse.length}
                                    </Badge>
                                </div>
                                <h1 className="text-base font-bold leading-tight">{client.name}</h1>
                                <p className="text-xs text-muted-foreground mt-0.5">
                                    Creato {formatDistanceToNow(new Date(client.createdAt), { addSuffix: true, locale: it })}
                                    {' · '}Aggiornato {formatDistanceToNow(new Date(client.updatedAt), { addSuffix: true, locale: it })}
                                </p>
                            </div>
                        </div>

                        {canManage && (
                            <div className="flex flex-wrap items-center gap-1.5 flex-shrink-0">
                                {editMode ? (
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
                                ) : (
                                    <Button variant="outline" className="h-8 text-xs px-2.5" onClick={startEdit}>
                                        Modifica
                                    </Button>
                                )}
                                <Button variant="destructive" className="h-8 w-8 p-0" onClick={() => setDeleteConfirmOpen(true)}>
                                    <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                            </div>
                        )}
                    </div>

                    {/* Quick meta row */}
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground ml-9">
                        {client.vatNumber && (
                            <span className="font-mono font-medium text-foreground">{client.vatNumber}</span>
                        )}
                        {client.email && (
                            <span className="flex items-center gap-1">
                                <Mail className="h-3 w-3" />{client.email}
                            </span>
                        )}
                        {client.phone && (
                            <span className="flex items-center gap-1">
                                <Phone className="h-3 w-3" />{client.phone}
                            </span>
                        )}
                        {client.website && (
                            <span className="flex items-center gap-1">
                                <Globe className="h-3 w-3" />
                                <a href={client.website} target="_blank" rel="noopener noreferrer" className="hover:underline text-primary">
                                    {client.website}
                                </a>
                            </span>
                        )}
                    </div>
                </div>

                {/* ── Tabs ── */}
                <Tabs defaultValue="anagrafica" className="w-full">
                    <TabsList className="w-full grid grid-cols-3">
                        <TabsTrigger value="anagrafica" className="text-xs gap-1">
                            <Building2 className="h-3 w-3" />
                            Anagrafica
                        </TabsTrigger>
                        <TabsTrigger value="contatti" className="text-xs gap-1">
                            <Contact2 className="h-3 w-3" />
                            Contatti
                            {contacts.length > 0 && (
                                <span className="ml-0.5 text-xs bg-primary/10 text-primary px-1 rounded-full">
                                    {contacts.length}
                                </span>
                            )}
                        </TabsTrigger>
                        <TabsTrigger value="moduli" className="text-xs gap-1">
                            <Boxes className="h-3 w-3" />
                            Moduli
                        </TabsTrigger>
                    </TabsList>

                    {/* ── Tab: Anagrafica ── */}
                    <TabsContent value="anagrafica" className="mt-2 space-y-2">
                        {/* Dati Azienda */}
                        <Card>
                            <CardHeader className="py-2 px-3">
                                <CardTitle className="text-sm flex items-center gap-1.5">
                                    <Building2 className="h-3.5 w-3.5" />
                                    Dati Azienda
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="pt-0 px-4 pb-3">
                                {editMode ? (
                                    <div className="grid grid-cols-2 gap-2">
                                        <div className="col-span-2">
                                            <Label className="text-xs mb-1">Nome Azienda *</Label>
                                            <Input className="h-8 text-xs" value={editForm.name} onChange={e => set('name', e.target.value)} />
                                        </div>
                                        <div>
                                            <Label className="text-xs mb-1">P.IVA / Cod. Fiscale</Label>
                                            <Input className="h-8 text-xs" value={editForm.vatNumber || ''} onChange={e => set('vatNumber', e.target.value)} />
                                        </div>
                                        <div>
                                            <Label className="text-xs mb-1">Email</Label>
                                            <Input className="h-8 text-xs" type="email" value={editForm.email || ''} onChange={e => set('email', e.target.value)} />
                                        </div>
                                        <div>
                                            <Label className="text-xs mb-1">Telefono</Label>
                                            <Input className="h-8 text-xs" value={editForm.phone || ''} onChange={e => set('phone', e.target.value)} />
                                        </div>
                                        <div>
                                            <Label className="text-xs mb-1">Sito Web</Label>
                                            <Input className="h-8 text-xs" value={editForm.website || ''} onChange={e => set('website', e.target.value)} />
                                        </div>
                                        <div className="col-span-2">
                                            <Label className="text-xs mb-1">Indirizzo</Label>
                                            <Input className="h-8 text-xs" value={editForm.address || ''} onChange={e => set('address', e.target.value)} />
                                        </div>
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
                                        {client.vatNumber && (
                                            <div className="col-span-2 sm:col-span-1">
                                                <span className="text-muted-foreground">P.IVA / Cod. Fiscale</span>
                                                <p className="font-mono font-medium">{client.vatNumber}</p>
                                            </div>
                                        )}
                                        {client.email && (
                                            <div className="col-span-2 sm:col-span-1">
                                                <span className="text-muted-foreground">Email</span>
                                                <p className="flex items-center gap-1">
                                                    <Mail className="h-2.5 w-2.5 text-muted-foreground" />{client.email}
                                                </p>
                                            </div>
                                        )}
                                        {client.phone && (
                                            <div className="col-span-2 sm:col-span-1">
                                                <span className="text-muted-foreground">Telefono</span>
                                                <p className="flex items-center gap-1">
                                                    <Phone className="h-2.5 w-2.5 text-muted-foreground" />{client.phone}
                                                </p>
                                            </div>
                                        )}
                                        {client.website && (
                                            <div className="col-span-2 sm:col-span-1">
                                                <span className="text-muted-foreground">Sito Web</span>
                                                <p className="flex items-center gap-1">
                                                    <Globe className="h-2.5 w-2.5 text-muted-foreground" />
                                                    <a href={client.website} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline truncate">
                                                        {client.website}
                                                    </a>
                                                </p>
                                            </div>
                                        )}
                                        {client.address && (
                                            <div className="col-span-2">
                                                <span className="text-muted-foreground">Indirizzo</span>
                                                <p className="flex items-center gap-1">
                                                    <MapPin className="h-2.5 w-2.5 text-muted-foreground" />{client.address}
                                                </p>
                                            </div>
                                        )}
                                        {!client.vatNumber && !client.email && !client.phone && !client.website && !client.address && (
                                            <p className="col-span-2 text-muted-foreground/50 italic">Nessun dato aggiuntivo inserito</p>
                                        )}
                                    </div>
                                )}
                            </CardContent>
                        </Card>

                        {/* Note */}
                        <Card>
                            <CardHeader className="py-2 px-3">
                                <CardTitle className="text-sm flex items-center gap-1.5">
                                    <FileText className="h-3.5 w-3.5" />
                                    Note
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="pt-0 px-4 pb-3">
                                {editMode ? (
                                    <Textarea
                                        value={editForm.notes || ''}
                                        onChange={e => set('notes', e.target.value)}
                                        rows={3}
                                        placeholder="Note sul cliente..."
                                        className="text-xs"
                                    />
                                ) : (
                                    client.notes ? (
                                        <p className="text-xs leading-relaxed whitespace-pre-wrap">{client.notes}</p>
                                    ) : (
                                        <p className="text-xs text-muted-foreground/50 italic">Nessuna nota</p>
                                    )
                                )}
                            </CardContent>
                        </Card>

                        {/* Prodotti Acquistati */}
                        <Card>
                            <CardHeader className="py-2 px-3">
                                <CardTitle className="text-sm flex items-center gap-1.5">
                                    <Package className="h-3.5 w-3.5" />
                                    Prodotti Acquistati
                                    <Badge variant="secondary" className="text-[10px] ml-1">{clientProducts.length}</Badge>
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="pt-0 px-4 pb-3 space-y-2">
                                {clientProducts.length > 0 && (
                                    <div className="flex flex-wrap gap-1.5">
                                        {clientProducts.map(p => (
                                            <Badge key={p.id} variant="outline" className="text-xs gap-1 pr-1">
                                                {p.description || p.name}
                                                {canManage && (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleRemoveProduct(p.id)}
                                                        disabled={productLoading}
                                                        className="ml-0.5 rounded-full hover:bg-destructive/20 p-0.5"
                                                    >
                                                        <X className="h-2.5 w-2.5" />
                                                    </button>
                                                )}
                                            </Badge>
                                        ))}
                                    </div>
                                )}
                                {clientProducts.length === 0 && (
                                    <p className="text-xs text-muted-foreground/50 italic">Nessun prodotto associato</p>
                                )}
                                {canManage && availableProducts.length > 0 && (
                                    <div className="flex gap-2">
                                        <Select value={selectedProductId} onValueChange={setSelectedProductId}>
                                            <SelectTrigger className="flex-1 h-8 text-xs">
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
                                            className="h-8 gap-1 text-xs"
                                            onClick={handleAddProduct}
                                            disabled={!selectedProductId || productLoading}
                                        >
                                            {productLoading ? <Loader2 className="h-3 w-3 animate-spin" /> : <Plus className="h-3 w-3" />}
                                            Aggiungi
                                        </Button>
                                    </div>
                                )}
                                {canManage && availableProducts.length === 0 && clientProducts.length > 0 && (
                                    <p className="text-[11px] text-muted-foreground">Tutti i prodotti attivi sono già associati</p>
                                )}
                            </CardContent>
                        </Card>

                        {/* Toggle Attivo/Inattivo */}
                        {canManage && (
                            <Card>
                                <CardContent className="p-3">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            {client.isActive ? (
                                                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                                            ) : (
                                                <XCircle className="h-4 w-4 text-red-500" />
                                            )}
                                            <span className="text-sm font-medium">
                                                {client.isActive ? 'Cliente attivo' : 'Cliente disattivato'}
                                            </span>
                                        </div>
                                        <Button
                                            type="button"
                                            variant={client.isActive ? 'outline' : 'default'}
                                            size="sm"
                                            className="h-7 text-xs"
                                            onClick={handleToggleActive}
                                        >
                                            {client.isActive ? 'Disattiva' : 'Attiva'}
                                        </Button>
                                    </div>
                                </CardContent>
                            </Card>
                        )}
                    </TabsContent>

                    {/* ── Tab: Contatti ── */}
                    <TabsContent value="contatti" className="mt-2 space-y-2">
                        <Card>
                            <CardHeader className="py-2 px-3">
                                <div className="flex items-center justify-between">
                                    <CardTitle className="text-sm flex items-center gap-1.5">
                                        <Contact2 className="h-3.5 w-3.5" />
                                        Persone di contatto
                                        <Badge variant="secondary" className="text-[10px] ml-1">{contacts.length}</Badge>
                                    </CardTitle>
                                    {canManage && (
                                        <AddContactDialog
                                            clientId={clientId}
                                            onAdded={(c) => { setContacts(prev => [c, ...prev]); toast.success('Contatto aggiunto'); }}
                                            onError={(e) => toast.error(e)}
                                        />
                                    )}
                                </div>
                            </CardHeader>
                            <CardContent className="pt-0 px-4 pb-3">
                                {contacts.length === 0 ? (
                                    <div className="flex flex-col items-center justify-center py-8 text-center">
                                        <Contact2 className="h-8 w-8 text-muted-foreground/30 mb-2" />
                                        <p className="text-xs text-muted-foreground">Nessuna persona di contatto</p>
                                        {canManage && (
                                            <p className="text-[11px] text-muted-foreground/60 mt-0.5">
                                                Aggiungi un contatto per gestire le comunicazioni con il cliente
                                            </p>
                                        )}
                                    </div>
                                ) : (
                                    <div className="space-y-2">
                                        {contacts.map(contact => (
                                            <ContactCard
                                                key={contact.id}
                                                contact={contact}
                                                canManage={canManage}
                                                onUpdate={(id, data) => handleUpdateContact(id, data)}
                                                onDelete={(id) => handleDeleteContact(id)}
                                            />
                                        ))}
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </TabsContent>

                    {/* ── Tab: Moduli ── */}
                    <TabsContent value="moduli" className="mt-2">
                        <Card>
                            <CardContent className="flex flex-col items-center justify-center py-16 text-center">
                                <Boxes className="h-12 w-12 text-muted-foreground/20 mb-4" />
                                <p className="text-sm font-medium text-muted-foreground">Moduli in arrivo</p>
                                <p className="text-xs text-muted-foreground/60 mt-1 max-w-sm">
                                    In questa sezione appariranno i moduli collegati ai prodotti acquistati dal cliente.
                                    Questa funzionalità sarà disponibile in un prossimo aggiornamento.
                                </p>
                            </CardContent>
                        </Card>
                    </TabsContent>
                </Tabs>
            </div>

            {/* Delete Confirm Dialog */}
            <Dialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
                <DialogContent className="sm:max-w-sm">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-destructive">
                            <Trash2 className="h-5 w-5" />Elimina Cliente
                        </DialogTitle>
                        <DialogDescription>
                            Sei sicuro di voler eliminare il cliente &quot;{client.name}&quot;?
                            Questa azione è irreversibile.
                            Le commesse e gli utenti associati perderanno il collegamento.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setDeleteConfirmOpen(false)}>Annulla</Button>
                        <Button variant="destructive" onClick={handleDelete} disabled={deleting}>
                            {deleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Elimina
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}

// ── Add Contact Dialog ──
function AddContactDialog({ clientId, onAdded, onError }: {
    clientId: string; onAdded: (c: AppContact) => void; onError: (msg: string) => void;
}) {
    const [open, setOpen] = useState(false);
    const [saving, setSaving] = useState(false);
    const [form, setForm] = useState<ContactInput>({
        firstName: '', lastName: '', phone: '', email: '', department: '',
    });
    const set = (k: string, v: string) => setForm((p: ContactInput) => ({ ...p, [k]: v }));

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.firstName?.trim() && !form.lastName?.trim()) {
            toast.error('Inserire almeno nome o cognome');
            return;
        }
        setSaving(true);
        try {
            const created = await createClientContact(clientId, form);
            onAdded(created);
            setForm({ firstName: '', lastName: '', phone: '', email: '', department: '' });
            setOpen(false);
        } catch (err: unknown) {
            onError(err instanceof Error ? err.message : 'Errore');
        } finally { setSaving(false); }
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <Button variant="outline" size="sm" className="h-7 text-xs gap-1" onClick={() => setOpen(true)}>
                <Plus className="h-3 w-3" />Nuovo Contatto
            </Button>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Contact2 className="h-5 w-5 text-primary" />
                        Nuovo Contatto
                    </DialogTitle>
                    <DialogDescription>Inserisci i dati della persona di contatto</DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-3 pt-2">
                    <div className="grid grid-cols-2 gap-2">
                        <div>
                            <Label className="text-xs mb-1">Nome</Label>
                            <Input className="h-8 text-xs" value={form.firstName || ''} onChange={e => set('firstName', e.target.value)} placeholder="Mario" />
                        </div>
                        <div>
                            <Label className="text-xs mb-1">Cognome</Label>
                            <Input className="h-8 text-xs" value={form.lastName || ''} onChange={e => set('lastName', e.target.value)} placeholder="Rossi" />
                        </div>
                        <div>
                            <Label className="text-xs mb-1">Telefono</Label>
                            <Input className="h-8 text-xs" value={form.phone || ''} onChange={e => set('phone', e.target.value)} placeholder="+39 02 1234567" />
                        </div>
                        <div>
                            <Label className="text-xs mb-1">Email</Label>
                            <Input className="h-8 text-xs" type="email" value={form.email || ''} onChange={e => set('email', e.target.value)} placeholder="m.rossi@azienda.it" />
                        </div>
                        <div className="col-span-2">
                            <Label className="text-xs mb-1">Reparto</Label>
                            <Input className="h-8 text-xs" value={form.department || ''} onChange={e => set('department', e.target.value)} placeholder="Es. Acquisti, IT, Amministrazione..." />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button type="button" variant="outline" size="sm" onClick={() => setOpen(false)}>Annulla</Button>
                        <Button type="submit" size="sm" disabled={saving} className="gap-2">
                            {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                            Aggiungi Contatto
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

// ── Contact Card (with inline edit) ──
function ContactCard({ contact, canManage, onUpdate, onDelete }: {
    contact: AppContact; canManage: boolean;
    onUpdate: (id: string, data: Partial<ContactInput>) => void;
    onDelete: (id: string) => void;
}) {
    const [editing, setEditing] = useState(false);
    const [saving, setSaving] = useState(false);
    const [form, setForm] = useState<ContactInput>({
        firstName: contact.firstName,
        lastName: contact.lastName,
        phone: contact.phone,
        email: contact.email,
        department: contact.department,
    });

    const handleSave = async () => {
        setSaving(true);
        try {
            await onUpdate(contact.id, form);
            setEditing(false);
        } catch {
            // error handled by parent
        } finally { setSaving(false); }
    };

    const handleCancel = () => {
        setForm({
            firstName: contact.firstName,
            lastName: contact.lastName,
            phone: contact.phone,
            email: contact.email,
            department: contact.department,
        });
        setEditing(false);
    };

    const displayName = [contact.firstName, contact.lastName].filter(Boolean).join(' ') || '—';

    return (
        <div className="flex items-start justify-between gap-3 p-2.5 rounded-lg bg-muted/30 border">
            {editing ? (
                <div className="flex-1 space-y-2">
                    <div className="grid grid-cols-2 gap-1.5">
                        <Input className="h-7 text-xs" value={form.firstName || ''} onChange={e => setForm((p: ContactInput) => ({ ...p, firstName: e.target.value }))} placeholder="Nome" />
                        <Input className="h-7 text-xs" value={form.lastName || ''} onChange={e => setForm((p: ContactInput) => ({ ...p, lastName: e.target.value }))} placeholder="Cognome" />
                        <Input className="h-7 text-xs" value={form.phone || ''} onChange={e => setForm((p: ContactInput) => ({ ...p, phone: e.target.value }))} placeholder="Telefono" />
                        <Input className="h-7 text-xs" type="email" value={form.email || ''} onChange={e => setForm((p: ContactInput) => ({ ...p, email: e.target.value }))} placeholder="Email" />
                        <Input className="h-7 text-xs col-span-2" value={form.department || ''} onChange={e => setForm((p: ContactInput) => ({ ...p, department: e.target.value }))} placeholder="Reparto" />
                    </div>
                    <div className="flex gap-1.5 justify-end">
                        <Button variant="outline" size="sm" className="h-6 text-[10px] px-2" onClick={handleCancel}>Annulla</Button>
                        <Button size="sm" className="h-6 text-[10px] px-2 gap-1" onClick={handleSave} disabled={saving}>
                            {saving && <Loader2 className="h-2.5 w-2.5 animate-spin" />}
                            Salva
                        </Button>
                    </div>
                </div>
            ) : (
                <>
                    <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium">{displayName}</p>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-muted-foreground mt-0.5">
                            {contact.phone && (
                                <span className="flex items-center gap-0.5">
                                    <Phone className="h-2.5 w-2.5" />{contact.phone}
                                </span>
                            )}
                            {contact.email && (
                                <span className="flex items-center gap-0.5">
                                    <Mail className="h-2.5 w-2.5" />{contact.email}
                                </span>
                            )}
                            {contact.department && (
                                <Badge variant="secondary" className="text-[10px] font-normal py-0 h-4">{contact.department}</Badge>
                            )}
                        </div>
                    </div>
                    {canManage && (
                        <div className="flex items-center gap-0.5 flex-shrink-0">
                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-6 w-6"
                                onClick={() => setEditing(true)}
                            >
                                <Edit3 className="h-3 w-3" />
                            </Button>
                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-6 w-6 text-destructive hover:text-destructive"
                                onClick={() => onDelete(contact.id)}
                            >
                                <Trash2 className="h-3 w-3" />
                            </Button>
                        </div>
                    )}
                </>
            )}
        </div>
    );
}
