'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import TopBar from '@/components/layout/topbar';
import { useApp } from '@/lib/context';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { EntityAutocomplete } from '@/components/ui/entity-autocomplete';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/table';
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from '@/components/ui/dialog';
import {
    ArrowLeft, Loader2, Building2, Save, Trash2, Plus, X,
    Mail, Phone, Globe, MapPin, FileText, CheckCircle2, XCircle,
    Users, Briefcase, Package, Boxes, Edit3,
} from 'lucide-react';
import {
    getClientById, updateClientCompany, deleteClientCompany,
    type AppClient, type ClientInput,
    getProfiles, type AppUser,
    getCommesse, type AppCommessa,
    getProducts, getClientProducts, addClientProduct, removeClientProduct,
    type AppProduct,
    getClientModules, addClientModule, removeClientModule, type ClientModulesGroup,
    getClientContacts, createClientContact, updateClientContact, deactivateClientContact,
    type AppClientContact, type ClientContactInput,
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
    const [contacts, setContacts] = useState<AppClientContact[]>([]);

    const [editMode, setEditMode] = useState(false);
    const [editForm, setEditForm] = useState<ClientInput>({ name: '' });
    const [saving, setSaving] = useState(false);
    const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [contactDialogOpen, setContactDialogOpen] = useState(false);
    const [editingContact, setEditingContact] = useState<AppClientContact | null>(null);
    const [contactForm, setContactForm] = useState<ClientContactInput>({ name: '' });
    const [contactSaving, setContactSaving] = useState(false);

    const [allProducts, setAllProducts] = useState<AppProduct[]>([]);
    const [clientProducts, setClientProducts] = useState<AppProduct[]>([]);
    const [productSelection, setProductSelection] = useState({ text: '', selectedId: null as string | null });
    const [productLoading, setProductLoading] = useState(false);

    const [clientModules, setClientModules] = useState<ClientModulesGroup[]>([]);
    const [modulesLoading, setModulesLoading] = useState(false);
    const [modulesLoaded, setModulesLoaded] = useState(false);
    const [moduleSelections, setModuleSelections] = useState<Record<string, { text: string; selectedId: string | null }>>({});

    const loadData = useCallback(async () => {
        try {
            setLoading(true);
            const [clientData, usersData, commesseData, productsData, cProductsData, contactsData] = await Promise.all([
                getClientById(clientId),
                getProfiles(),
                getCommesse(),
                getProducts(),
                getClientProducts(clientId),
                getClientContacts(clientId, true),
            ]);
            setClient(clientData);
            setUsers(usersData);
            setCommesse(commesseData);
            setAllProducts(productsData);
            setClientProducts(cProductsData);
            setContacts(contactsData);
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

    const openNewContact = () => {
        setEditingContact(null);
        setContactForm({ name: '', role: '', phone: '', email: '' });
        setContactDialogOpen(true);
    };

    const openEditContact = (contact: AppClientContact) => {
        setEditingContact(contact);
        setContactForm({
            name: contact.name,
            role: contact.role || '',
            phone: contact.phone || '',
            email: contact.email || '',
        });
        setContactDialogOpen(true);
    };

    const saveContact = async () => {
        if (!contactForm.name.trim()) {
            toast.error('Nome del contatto obbligatorio');
            return;
        }
        try {
            setContactSaving(true);
            if (editingContact) {
                await updateClientContact(clientId, editingContact.id, contactForm);
                toast.success('Contatto aggiornato');
            } else {
                await createClientContact(clientId, contactForm);
                toast.success('Contatto creato');
            }
            setContacts(await getClientContacts(clientId, true));
            setContactDialogOpen(false);
        } catch (err: unknown) {
            toast.error(err instanceof Error ? err.message : 'Errore nel salvataggio del contatto');
        } finally {
            setContactSaving(false);
        }
    };

    const removeContact = async (contact: AppClientContact) => {
        try {
            await deactivateClientContact(clientId, contact.id);
            setContacts(await getClientContacts(clientId, true));
            toast.success('Contatto disattivato');
        } catch (err: unknown) {
            toast.error(err instanceof Error ? err.message : 'Errore nella disattivazione del contatto');
        }
    };

    const handleAddProduct = async () => {
        if (!client || !productSelection.selectedId) return;
        setProductLoading(true);
        try {
            await addClientProduct(client.id, productSelection.selectedId);
            const updated = await getClientProducts(client.id);
            setClientProducts(updated);
            setProductSelection({ text: '', selectedId: null });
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

    const loadModules = async () => {
        if (modulesLoaded || modulesLoading) return;
        try {
            setModulesLoading(true);
            const data = await getClientModules(clientId);
            setClientModules(data);
            setModulesLoaded(true);
        } catch (err: unknown) {
            toast.error(err instanceof Error ? err.message : 'Errore caricamento moduli');
        } finally { setModulesLoading(false); }
    };

    const handleAddModule = async (productId: string, moduleId: string) => {
        try {
            await addClientModule(clientId, moduleId);
            const data = await getClientModules(clientId);
            setClientModules(data);
            setModuleSelections(previous => ({
                ...previous,
                [productId]: { text: '', selectedId: null },
            }));
            toast.success('Modulo aggiunto');
        } catch (err: unknown) {
            toast.error(err instanceof Error ? err.message : 'Errore');
        }
    };

    const handleRemoveModule = async (moduleId: string) => {
        try {
            await removeClientModule(clientId, moduleId);
            const data = await getClientModules(clientId);
            setClientModules(data);
            toast.success('Modulo rimosso');
        } catch (err: unknown) {
            toast.error(err instanceof Error ? err.message : 'Errore');
        }
    };

    const handleTabChange = (value: string) => {
        if (value === 'moduli') loadModules();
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
                <Tabs defaultValue="anagrafica" className="w-full" onValueChange={handleTabChange}>
                    <TabsList className="w-full grid grid-cols-3">
                        <TabsTrigger value="anagrafica" className="text-xs gap-1">
                            <Building2 className="h-3 w-3" />
                            Anagrafica
                        </TabsTrigger>
                        <TabsTrigger value="contatti" className="text-xs gap-1">
                            <Phone className="h-3 w-3" />
                            Contatti
                            {contacts.length + clientUsers.length > 0 && (
                                <span className="ml-0.5 text-xs bg-primary/10 text-primary px-1 rounded-full">
                                    {contacts.length + clientUsers.length}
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
                                        <EntityAutocomplete
                                            id="client-add-product"
                                            className="flex-1"
                                            inputClassName="h-8 text-xs"
                                            value={productSelection}
                                            options={availableProducts.map(product => ({
                                                id: product.id,
                                                label: product.name,
                                                title: product.name,
                                                description: product.description || undefined,
                                            }))}
                                            placeholder="Seleziona prodotto da aggiungere..."
                                            invalid={Boolean(productSelection.text && !productSelection.selectedId)}
                                            onChange={setProductSelection}
                                        />
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            className="h-8 gap-1 text-xs"
                                            onClick={handleAddProduct}
                                            disabled={!productSelection.selectedId || productLoading}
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
                            <CardHeader className="py-2 px-3 flex flex-row items-center justify-between space-y-0">
                                <CardTitle className="text-sm flex items-center gap-1.5">
                                    <Mail className="h-3.5 w-3.5" />
                                    Contatti per rapportini
                                    <Badge variant="secondary" className="text-[10px] ml-1">{contacts.length}</Badge>
                                </CardTitle>
                                {canManage && (
                                    <Button size="sm" className="h-7 text-xs gap-1" onClick={openNewContact}>
                                        <Plus className="h-3 w-3" />Nuovo contatto
                                    </Button>
                                )}
                            </CardHeader>
                            <CardContent className="pt-0 px-3 pb-3">
                                {contacts.length === 0 ? (
                                    <div className="flex flex-col items-center justify-center py-8 text-center">
                                        <Mail className="h-8 w-8 text-muted-foreground/30 mb-2" />
                                        <p className="text-xs text-muted-foreground">Nessun contatto configurato per i rapportini</p>
                                        <p className="text-[11px] text-muted-foreground/70 mt-1">In assenza di contatti sarà proposta l&apos;email principale del cliente.</p>
                                    </div>
                                ) : (
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Nome</TableHead>
                                                <TableHead>Ruolo</TableHead>
                                                <TableHead>Email</TableHead>
                                                <TableHead>Telefono</TableHead>
                                                <TableHead>Stato</TableHead>
                                                {canManage && <TableHead className="w-20 text-right">Azioni</TableHead>}
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {contacts.map(contact => (
                                                <TableRow key={contact.id} className={cn(!contact.isActive && 'opacity-60')}>
                                                    <TableCell className="font-medium">{contact.name}</TableCell>
                                                    <TableCell>{contact.role || '—'}</TableCell>
                                                    <TableCell>{contact.email || '—'}</TableCell>
                                                    <TableCell>{contact.phone || '—'}</TableCell>
                                                    <TableCell>
                                                        <Badge variant={contact.isActive ? 'default' : 'secondary'} className="text-[10px]">
                                                            {contact.isActive ? 'Attivo' : 'Disattivato'}
                                                        </Badge>
                                                    </TableCell>
                                                    {canManage && (
                                                        <TableCell className="text-right">
                                                            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEditContact(contact)}>
                                                                <Edit3 className="h-3.5 w-3.5" />
                                                            </Button>
                                                            {contact.isActive && (
                                                                <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => removeContact(contact)}>
                                                                    <X className="h-3.5 w-3.5" />
                                                                </Button>
                                                            )}
                                                        </TableCell>
                                                    )}
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                )}
                            </CardContent>
                        </Card>
                        <Card>
                            <CardHeader className="py-2 px-3">
                                <CardTitle className="text-sm flex items-center gap-1.5">
                                    <Users className="h-3.5 w-3.5" />
                                    Utenti portale collegati
                                    <Badge variant="secondary" className="text-[10px] ml-1">{clientUsers.length}</Badge>
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="pt-0 px-4 pb-3">
                                {clientUsers.length === 0 ? (
                                    <div className="flex flex-col items-center justify-center py-8 text-center">
                                        <Users className="h-8 w-8 text-muted-foreground/30 mb-2" />
                                        <p className="text-xs text-muted-foreground">Nessun utente collegato al cliente</p>
                                    </div>
                                ) : (
                                    <div className="space-y-2">
                                        {clientUsers.map(u => (
                                            <div key={u.id} className="flex items-start gap-3 p-2.5 rounded-lg bg-muted/30 border">
                                                <Avatar className="h-8 w-8 flex-shrink-0">
                                                    <AvatarFallback className="text-xs bg-primary/10 text-primary">
                                                        {u.firstName?.[0]}{u.lastName?.[0]}
                                                    </AvatarFallback>
                                                </Avatar>
                                                <div className="flex-1 min-w-0">
                                                    <p className="text-sm font-medium">{u.firstName} {u.lastName}</p>
                                                    <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-muted-foreground mt-0.5">
                                                        {u.email && (
                                                            <span className="flex items-center gap-0.5">
                                                                <Mail className="h-2.5 w-2.5" />{u.email}
                                                            </span>
                                                        )}
                                                        <Badge variant="secondary" className="text-[10px] font-normal py-0 h-4">
                                                            {u.role === 'admin' ? 'Admin' :
                                                             u.role === 'manager' ? 'Manager' :
                                                             u.role === 'employee' ? 'Dipendente' :
                                                             u.role === 'client_admin' ? 'Admin Cliente' : 'Cliente'}
                                                        </Badge>
                                                        {u.phone && (
                                                            <span className="flex items-center gap-0.5">
                                                                <Phone className="h-2.5 w-2.5" />{u.phone}
                                                            </span>
                                                        )}
                                                        {u.mobile && (
                                                            <span className="flex items-center gap-0.5">
                                                                <svg className="h-2.5 w-2.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                                                    <rect width="14" height="20" x="5" y="2" rx="2" ry="2"/>
                                                                    <path d="M12 18h.01"/>
                                                                </svg>
                                                                {u.mobile}
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </TabsContent>

{/* ── Tab: Moduli ── */}
                    <TabsContent value="moduli" className="mt-2">
                        {modulesLoading ? (
                            <Card>
                                <CardContent className="flex flex-col items-center justify-center py-16 text-center">
                                    <Loader2 className="h-8 w-8 animate-spin text-primary mb-4" />
                                    <p className="text-sm font-medium text-muted-foreground">Caricamento moduli...</p>
                                </CardContent>
                            </Card>
                        ) : clientProducts.length === 0 ? (
                            <Card>
                                <CardContent className="flex flex-col items-center justify-center py-16 text-center">
                                    <Package className="h-12 w-12 text-muted-foreground/20 mb-4" />
                                    <p className="text-sm font-medium text-muted-foreground">Nessun prodotto associato</p>
                                    <p className="text-xs text-muted-foreground/60 mt-1 max-w-sm">
                                        Associa un prodotto al cliente dalla sezione Anagrafica per selezionare i moduli.
                                    </p>
                                </CardContent>
                            </Card>
                        ) : clientModules.length === 0 ? (
                            <Card>
                                <CardContent className="flex flex-col items-center justify-center py-16 text-center">
                                    <Boxes className="h-12 w-12 text-muted-foreground/20 mb-4" />
                                    <p className="text-sm font-medium text-muted-foreground">Nessun modulo selezionato</p>
                                    <p className="text-xs text-muted-foreground/60 mt-1 max-w-sm">
                                        Seleziona i moduli da associare al cliente utilizzando i dropdown qui sotto.
                                    </p>
                                </CardContent>
                            </Card>
                        ) : (
                            <div className="space-y-2">
                                {clientModules.map(group => (
                                    <Card key={group.productId}>
                                        <CardHeader className="py-2 px-3">
                                            <CardTitle className="text-sm flex items-center gap-1.5">
                                                <Package className="h-3.5 w-3.5 text-primary" />
                                                {group.productName}
                                                <Badge variant="secondary" className="text-[10px] ml-1">{group.selected.length}</Badge>
                                            </CardTitle>
                                        </CardHeader>
                                        <CardContent className="pt-0 px-3 pb-3 space-y-2">
                                            {group.selected.length > 0 && (
                                                <Table>
                                                    <TableHeader>
                                                        <TableRow>
                                                            <TableHead className="text-xs">Gruppo</TableHead>
                                                            <TableHead className="text-xs">Codice</TableHead>
                                                            <TableHead className="text-xs">Descrizione</TableHead>
                                                            <TableHead className="text-xs w-[50px]"></TableHead>
                                                        </TableRow>
                                                    </TableHeader>
                                                    <TableBody>
                                                        {group.selected.map(m => (
                                                            <TableRow key={m.id} className="group">
                                                                <TableCell className="text-xs font-medium">{m.group}</TableCell>
                                                                <TableCell className="text-xs font-mono">{m.code}</TableCell>
                                                                <TableCell className="text-xs">{m.description}</TableCell>
                                                                <TableCell>
                                                                    {canManage && (
                                                                        <Button
                                                                            variant="ghost"
                                                                            size="icon"
                                                                            className="h-6 w-6 text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
                                                                            onClick={() => handleRemoveModule(m.id)}
                                                                        >
                                                                            <X className="h-3 w-3" />
                                                                        </Button>
                                                                    )}
                                                                </TableCell>
                                                            </TableRow>
                                                        ))}
                                                    </TableBody>
                                                </Table>
                                            )}
                                            {group.selected.length === 0 && (
                                                <p className="text-xs text-muted-foreground/50 italic py-2">Nessun modulo selezionato per questo prodotto</p>
                                            )}
                                            {canManage && group.available.length > 0 && (
                                                <div className="flex gap-2">
                                                    <EntityAutocomplete
                                                        id={`client-add-module-${group.productId}`}
                                                        className="flex-1"
                                                        inputClassName="h-8 text-xs"
                                                        value={moduleSelections[group.productId] || { text: '', selectedId: null }}
                                                        options={group.available.map(module => ({
                                                            id: module.id,
                                                            label: `${module.group} · ${module.code}`,
                                                            title: `${module.group} · ${module.code}`,
                                                            description: module.description,
                                                            searchText: `${module.group} ${module.code} ${module.description}`,
                                                        }))}
                                                        placeholder="Seleziona modulo da aggiungere..."
                                                        invalid={Boolean(moduleSelections[group.productId]?.text && !moduleSelections[group.productId]?.selectedId)}
                                                        onChange={selection => setModuleSelections(previous => ({
                                                            ...previous,
                                                            [group.productId]: selection,
                                                        }))}
                                                    />
                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        size="sm"
                                                        className="h-8 gap-1 text-xs"
                                                        disabled={!moduleSelections[group.productId]?.selectedId}
                                                        onClick={() => {
                                                            const moduleId = moduleSelections[group.productId]?.selectedId;
                                                            if (moduleId) void handleAddModule(group.productId, moduleId);
                                                        }}
                                                    >
                                                        <Plus className="h-3 w-3" />
                                                        Aggiungi
                                                    </Button>
                                                </div>
                                            )}
                                        </CardContent>
                                    </Card>
                                ))}
                            </div>
                        )}
                    </TabsContent>
                </Tabs>
            </div>

            <Dialog open={contactDialogOpen} onOpenChange={setContactDialogOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>{editingContact ? 'Modifica contatto' : 'Nuovo contatto'}</DialogTitle>
                        <DialogDescription>
                            L&apos;email è opzionale. Se assente, per il rapportino sarà usata l&apos;email principale del cliente.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-3 py-2">
                        <div className="grid gap-1.5">
                            <Label htmlFor="contact-name">Nome *</Label>
                            <Input id="contact-name" value={contactForm.name} onChange={e => setContactForm(p => ({ ...p, name: e.target.value }))} />
                        </div>
                        <div className="grid gap-1.5">
                            <Label htmlFor="contact-role">Ruolo</Label>
                            <Input id="contact-role" value={contactForm.role || ''} onChange={e => setContactForm(p => ({ ...p, role: e.target.value }))} />
                        </div>
                        <div className="grid gap-1.5">
                            <Label htmlFor="contact-email">Email</Label>
                            <Input id="contact-email" type="email" value={contactForm.email || ''} onChange={e => setContactForm(p => ({ ...p, email: e.target.value }))} />
                        </div>
                        <div className="grid gap-1.5">
                            <Label htmlFor="contact-phone">Telefono</Label>
                            <Input id="contact-phone" value={contactForm.phone || ''} onChange={e => setContactForm(p => ({ ...p, phone: e.target.value }))} />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setContactDialogOpen(false)}>Annulla</Button>
                        <Button onClick={saveContact} disabled={contactSaving || !contactForm.name.trim()}>
                            {contactSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Salva
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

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
