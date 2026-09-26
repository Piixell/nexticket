'use client';

import React, { useState, useEffect, useCallback } from 'react';
import TopBar from '@/components/layout/topbar';
import { useApp } from '@/lib/context';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { EntityAutocomplete } from '@/components/ui/entity-autocomplete';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import {
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from '@/components/ui/dialog';
import {
    DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
    Search, Mail, Phone, Shield, Users, UserPlus, MoreVertical, Edit3, Trash2,
    Loader2, Building2, UserCheck, UserX, Palette, Crown, Eye, EyeOff, KeyRound,
} from 'lucide-react';
import {
    getProfiles, updateProfile, type AppUser, type ProfileUpdateInput,
    getTeams, createTeam, updateTeam, deleteTeam, type AppTeam, type TeamInput,
    getClients, type AppClient
} from '@/lib/api';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

const roleConfig: Record<string, { label: string; color: string; icon: string }> = {
    admin: { label: 'Amministratore', color: 'bg-red-500/10 text-red-600 border-red-200', icon: '🛡️' },
    manager: { label: 'Manager', color: 'bg-blue-500/10 text-blue-600 border-blue-200', icon: '👔' },
    employee: { label: 'Collaboratore', color: 'bg-emerald-500/10 text-emerald-600 border-emerald-200', icon: '💻' },
    client: { label: 'Cliente', color: 'bg-purple-500/10 text-purple-600 border-purple-200', icon: '🏢' },
    client_admin: { label: 'Admin Cliente', color: 'bg-purple-700/10 text-purple-700 border-purple-300', icon: '👑' },
};

// ──────────────── Create User Dialog ────────────────
function CreateUserDialog({ open, onOpenChange, onCreated, teams, clients, isAdminOrManager, isClientAdmin }: {
    open: boolean; onOpenChange: (o: boolean) => void; onCreated: () => void; teams: AppTeam[]; clients: AppClient[]; isAdminOrManager: boolean; isClientAdmin: boolean;
}) {
    const [saving, setSaving] = useState(false);
    const [showPwd, setShowPwd] = useState(false);
    const [teamSelection, setTeamSelection] = useState({ text: '', selectedId: null as string | null });
    const [clientSelection, setClientSelection] = useState({ text: '', selectedId: null as string | null });
    const [form, setForm] = useState({
        email: '', password: '', firstName: '', lastName: '',
        role: isClientAdmin ? 'client' : 'employee', phone: '', position: '', department: '', teamId: '', clientId: '',
    });
    const set = (k: string, v: string) => setForm(p => ({ ...p, [k]: v }));

    useEffect(() => {
        if (!isClientAdmin) return;
        setForm(previous => ({ ...previous, role: 'client', department: '', teamId: '', clientId: '' }));
        setTeamSelection({ text: '', selectedId: null });
        setClientSelection({ text: '', selectedId: null });
    }, [isClientAdmin]);

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (!form.email || !form.password || !form.firstName || !form.lastName) {
            toast.error('Compila tutti i campi obbligatori'); return;
        }
        setSaving(true);
        try {
            const res = await fetch('/api/users', {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...form,
                    role: isClientAdmin ? 'client' : form.role,
                    department: isClientAdmin ? null : form.department,
                    teamId: isClientAdmin ? null : form.teamId || null,
                    clientId: (!isClientAdmin && (form.role === 'client' || form.role === 'client_admin'))
                        ? form.clientId || null
                        : null,
                }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error);
            toast.success('Utente creato con successo');
            onCreated();
            onOpenChange(false);
            setForm({ email: '', password: '', firstName: '', lastName: '', role: isClientAdmin ? 'client' : 'employee', phone: '', position: '', department: '', teamId: '', clientId: '' });
            setTeamSelection({ text: '', selectedId: null });
            setClientSelection({ text: '', selectedId: null });
        } catch (err: unknown) {
            toast.error(err instanceof Error ? err.message : 'Errore nella creazione');
        } finally { setSaving(false); }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2"><UserPlus className="h-5 w-5 text-primary" /> Nuovo Utente</DialogTitle>
                    <DialogDescription>Crea un nuovo account utente nel sistema</DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-2 gap-3">
                        <div><Label className="text-xs mb-1.5">Nome *</Label><Input value={form.firstName} onChange={e => set('firstName', e.target.value)} placeholder="Mario" /></div>
                        <div><Label className="text-xs mb-1.5">Cognome *</Label><Input value={form.lastName} onChange={e => set('lastName', e.target.value)} placeholder="Rossi" /></div>
                    </div>
                    <div><Label className="text-xs mb-1.5">Email *</Label><Input type="email" value={form.email} onChange={e => set('email', e.target.value)} placeholder="mario@azienda.it" /></div>
                    <div className="relative">
                        <Label className="text-xs mb-1.5">Password *</Label>
                        <div className="relative">
                            <Input type={showPwd ? 'text' : 'password'} value={form.password} onChange={e => set('password', e.target.value)} placeholder="Min. 8 caratteri" className="pr-10" />
                            <Button type="button" variant="ghost" size="icon" className="absolute right-0 top-0 h-full w-9" onClick={() => setShowPwd(!showPwd)}>
                                {showPwd ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                            </Button>
                        </div>
                    </div>
                    <div className={`grid gap-3 ${isClientAdmin || form.role === 'client_admin' ? 'grid-cols-1' : 'grid-cols-2'}`}>
                        <div>
                            <Label className="text-xs mb-1.5">Ruolo</Label>
                            <Select value={form.role} disabled={isClientAdmin} onValueChange={v => {
                                set('role', v);
                                if (v === 'client_admin') {
                                    setTeamSelection({ text: '', selectedId: null });
                                    set('teamId', '');
                                }
                                if (v !== 'client' && v !== 'client_admin') {
                                    setClientSelection({ text: '', selectedId: null });
                                    set('clientId', '');
                                }
                            }}>
                                <SelectTrigger><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    {Object.entries(roleConfig).map(([k, v]) => (<SelectItem key={k} value={k}>{v.icon} {v.label}</SelectItem>))}
                                </SelectContent>
                            </Select>
                        </div>
                        {!isClientAdmin && form.role !== 'client_admin' && (
                            <div>
                                <Label className="text-xs mb-1.5">Team</Label>
                                <EntityAutocomplete
                                    id="create-user-team"
                                    value={teamSelection}
                                    options={teams.map(team => ({
                                        id: team.id,
                                        label: team.name,
                                        title: team.name,
                                        description: team.description || undefined,
                                    }))}
                                    placeholder="Nessun team"
                                    invalid={Boolean(teamSelection.text && !teamSelection.selectedId)}
                                    onChange={selection => {
                                        setTeamSelection(selection);
                                        set('teamId', selection.selectedId || '');
                                    }}
                                />
                            </div>
                        )}
                    </div>
                    {isAdminOrManager && (form.role === 'client' || form.role === 'client_admin') && clients.length > 0 && (
                        <div>
                            <Label className="text-xs mb-1.5">Azienda Cliente</Label>
                            <EntityAutocomplete
                                id="create-user-client"
                                value={clientSelection}
                                options={clients.filter(client => client.isActive).map(client => ({
                                    id: client.id,
                                    label: client.name,
                                    title: client.name,
                                    searchText: `${client.name} ${client.vatNumber ?? ''}`,
                                }))}
                                placeholder="Nessuna azienda"
                                invalid={Boolean(clientSelection.text && !clientSelection.selectedId)}
                                onChange={selection => {
                                    setClientSelection(selection);
                                    set('clientId', selection.selectedId || '');
                                }}
                            />
                        </div>
                    )}
                    {form.role !== 'client_admin' && (
                        <div className={cn('grid gap-3', isClientAdmin ? 'grid-cols-1' : 'grid-cols-2')}>
                            <div><Label className="text-xs mb-1.5">Posizione</Label><Input value={form.position} onChange={e => set('position', e.target.value)} placeholder="Developer" /></div>
                            {!isClientAdmin && <div><Label className="text-xs mb-1.5">Dipartimento</Label><Input value={form.department} onChange={e => set('department', e.target.value)} placeholder="Engineering" /></div>}
                        </div>
                    )}
                    <div><Label className="text-xs mb-1.5">Telefono</Label><Input value={form.phone} onChange={e => set('phone', e.target.value)} placeholder="+39 333 1234567" /></div>
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Annulla</Button>
                        <Button type="submit" disabled={saving}>{saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Crea Utente</Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

// ──────────────── Edit User Dialog ────────────────
function EditUserDialog({ open, onOpenChange, user, onSaved, teams, clients }: {
    open: boolean; onOpenChange: (o: boolean) => void; user: AppUser | null; onSaved: () => void; teams: AppTeam[]; clients: AppClient[];
}) {
    const [saving, setSaving] = useState(false);
    const [teamSelection, setTeamSelection] = useState({ text: '', selectedId: null as string | null });
    const [clientSelection, setClientSelection] = useState({ text: '', selectedId: null as string | null });
    const [form, setForm] = useState<ProfileUpdateInput & { firstName: string; lastName: string }>(
        { firstName: '', lastName: '', role: 'employee', phone: '', position: '', department: '', teamId: '', clientId: '', isActive: true }
    );
    const set = (k: string, v: unknown) => setForm(p => ({ ...p, [k]: v }));

    useEffect(() => {
        if (!user) return;
        setForm({
            firstName: user.firstName, lastName: user.lastName, role: user.role,
            phone: user.phone || '', position: user.position || '',
            department: user.department || '', teamId: user.teamId || '', clientId: user.clientId || '', isActive: user.isActive,
        });
        const selectedTeam = teams.find(team => team.id === user.teamId);
        setTeamSelection({ text: selectedTeam?.name || '', selectedId: selectedTeam?.id || null });
        const selectedClient = clients.find(client => client.id === user.clientId);
        setClientSelection({ text: selectedClient?.name || '', selectedId: selectedClient?.id || null });
    }, [clients, teams, user]);

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (!user) return;
        setSaving(true);
        try {
            await updateProfile(user.id, {
                firstName: form.firstName, lastName: form.lastName, role: form.role,
                phone: form.phone || null, position: form.position || null,
                department: form.department || null,
                teamId: (form.teamId as string) || null,
                clientId: (form.role === 'client' || form.role === 'client_admin') ? ((form.clientId as string) || null) : null,
                isActive: form.isActive,
            });
            toast.success('Profilo aggiornato');
            onSaved();
            onOpenChange(false);
        } catch (err: unknown) {
            toast.error(err instanceof Error ? err.message : 'Errore aggiornamento');
        } finally { setSaving(false); }
    }

    if (!user) return null;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2"><Edit3 className="h-5 w-5 text-primary" /> Modifica Utente</DialogTitle>
                    <DialogDescription>{user.email}</DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-2 gap-3">
                        <div><Label className="text-xs mb-1.5">Nome</Label><Input value={form.firstName} onChange={e => set('firstName', e.target.value)} /></div>
                        <div><Label className="text-xs mb-1.5">Cognome</Label><Input value={form.lastName} onChange={e => set('lastName', e.target.value)} /></div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <Label className="text-xs mb-1.5">Ruolo</Label>
                            <Select value={form.role} onValueChange={v => {
                                set('role', v);
                                if (v === 'client_admin') {
                                    setTeamSelection({ text: '', selectedId: null });
                                    set('teamId', '');
                                }
                                if (v !== 'client' && v !== 'client_admin') {
                                    setClientSelection({ text: '', selectedId: null });
                                    set('clientId', '');
                                }
                            }}>
                                <SelectTrigger><SelectValue /></SelectTrigger>
                                <SelectContent>{Object.entries(roleConfig).map(([k, v]) => (<SelectItem key={k} value={k}>{v.icon} {v.label}</SelectItem>))}</SelectContent>
                            </Select>
                        </div>
                        <div>
                            <Label className="text-xs mb-1.5">Team</Label>
                            <EntityAutocomplete
                                id="edit-user-team"
                                value={teamSelection}
                                options={teams.map(team => ({
                                    id: team.id,
                                    label: team.name,
                                    title: team.name,
                                    description: team.description || undefined,
                                }))}
                                placeholder="Nessun team"
                                invalid={Boolean(teamSelection.text && !teamSelection.selectedId)}
                                onChange={selection => {
                                    setTeamSelection(selection);
                                    set('teamId', selection.selectedId || '');
                                }}
                            />
                        </div>
                    </div>
                    {(form.role === 'client' || form.role === 'client_admin') && clients.length > 0 && (
                        <div>
                            <Label className="text-xs mb-1.5">Azienda Cliente</Label>
                            <EntityAutocomplete
                                id="edit-user-client"
                                value={clientSelection}
                                options={clients.filter(client => client.isActive).map(client => ({
                                    id: client.id,
                                    label: client.name,
                                    title: client.name,
                                    searchText: `${client.name} ${client.vatNumber ?? ''}`,
                                }))}
                                placeholder="Nessuna azienda"
                                invalid={Boolean(clientSelection.text && !clientSelection.selectedId)}
                                onChange={selection => {
                                    setClientSelection(selection);
                                    set('clientId', selection.selectedId || '');
                                }}
                            />
                        </div>
                    )}
                    <div className="grid grid-cols-2 gap-3">
                        <div><Label className="text-xs mb-1.5">Posizione</Label><Input value={form.position || ''} onChange={e => set('position', e.target.value)} /></div>
                        <div><Label className="text-xs mb-1.5">Dipartimento</Label><Input value={form.department || ''} onChange={e => set('department', e.target.value)} /></div>
                    </div>
                    <div><Label className="text-xs mb-1.5">Telefono</Label><Input value={form.phone || ''} onChange={e => set('phone', e.target.value)} /></div>
                    <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50 border">
                        <div className="flex items-center gap-2">
                            {form.isActive ? <UserCheck className="h-4 w-4 text-emerald-500" /> : <UserX className="h-4 w-4 text-red-500" />}
                            <span className="text-sm font-medium">{form.isActive ? 'Utente attivo' : 'Utente disattivato'}</span>
                        </div>
                        <Button type="button" variant={form.isActive ? 'outline' : 'default'} size="sm" className="h-7 text-xs"
                            onClick={() => set('isActive', !form.isActive)}>
                            {form.isActive ? 'Disattiva' : 'Attiva'}
                        </Button>
                    </div>
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Annulla</Button>
                        <Button type="submit" disabled={saving}>{saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Salva Modifiche</Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

// ──────────────── Team Dialog ────────────────
function TeamDialog({ open, onOpenChange, team, onSaved, managers }: {
    open: boolean; onOpenChange: (o: boolean) => void; team: AppTeam | null; onSaved: () => void; managers: AppUser[];
}) {
    const [saving, setSaving] = useState(false);
    const [form, setForm] = useState<TeamInput>({ name: '', description: '', color: '#3B82F6', managerId: '' });
    const [managerSelection, setManagerSelection] = useState({ text: '', selectedId: null as string | null });
    const set = (k: string, v: unknown) => setForm(p => ({ ...p, [k]: v }));
    const colors = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#06B6D4', '#F97316'];

    useEffect(() => {
        if (team) {
            setForm({ name: team.name, description: team.description || '', color: team.color, managerId: team.managerId || '' });
            const selectedManager = managers.find(manager => manager.id === team.managerId);
            setManagerSelection({
                text: selectedManager ? `${selectedManager.firstName} ${selectedManager.lastName}` : '',
                selectedId: selectedManager?.id || null,
            });
        } else {
            setForm({ name: '', description: '', color: '#3B82F6', managerId: '' });
            setManagerSelection({ text: '', selectedId: null });
        }
    }, [managers, open, team]);

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (!form.name.trim()) { toast.error('Nome team obbligatorio'); return; }
        setSaving(true);
        try {
            const input = { ...form, managerId: form.managerId || null };
            if (team) await updateTeam(team.id, input);
            else await createTeam(input);
            toast.success(team ? 'Team aggiornato' : 'Team creato');
            onSaved(); onOpenChange(false);
        } catch (err: unknown) {
            toast.error(err instanceof Error ? err.message : 'Errore');
        } finally { setSaving(false); }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2"><Users className="h-5 w-5 text-primary" /> {team ? 'Modifica Team' : 'Nuovo Team'}</DialogTitle>
                    <DialogDescription>{team ? 'Modifica le informazioni del team' : 'Crea un nuovo team di lavoro'}</DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div><Label className="text-xs mb-1.5">Nome *</Label><Input value={form.name} onChange={e => set('name', e.target.value)} placeholder="Nome del team" /></div>
                    <div><Label className="text-xs mb-1.5">Descrizione</Label><Input value={form.description || ''} onChange={e => set('description', e.target.value)} placeholder="Descrizione opzionale" /></div>
                    <div>
                        <Label className="text-xs mb-1.5">Colore</Label>
                        <div className="flex gap-2 mt-1">
                            {colors.map(c => (
                                <button key={c} type="button" onClick={() => set('color', c)}
                                    className={cn('w-7 h-7 rounded-full transition-all', form.color === c ? 'ring-2 ring-offset-2 ring-primary scale-110' : 'hover:scale-105')}
                                    style={{ backgroundColor: c }} />
                            ))}
                        </div>
                    </div>
                    <div>
                        <Label className="text-xs mb-1.5">Manager</Label>
                        <EntityAutocomplete
                            id="team-manager"
                            value={managerSelection}
                            options={managers.map(manager => ({
                                id: manager.id,
                                label: `${manager.firstName} ${manager.lastName}`,
                                title: `${manager.firstName} ${manager.lastName}`,
                                description: manager.position || manager.role,
                                searchText: `${manager.firstName} ${manager.lastName} ${manager.email}`,
                            }))}
                            placeholder="Nessun manager"
                            invalid={Boolean(managerSelection.text && !managerSelection.selectedId)}
                            onChange={selection => {
                                setManagerSelection(selection);
                                set('managerId', selection.selectedId || '');
                            }}
                        />
                    </div>
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Annulla</Button>
                        <Button type="submit" disabled={saving}>{saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{team ? 'Salva' : 'Crea Team'}</Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

// ──────────────── Delete Confirm Dialog ────────────────
function ConfirmDeleteDialog({ open, onOpenChange, title, description, onConfirm, loading }: {
    open: boolean; onOpenChange: (o: boolean) => void; title: string; description: string; onConfirm: () => void; loading: boolean;
}) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-sm">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-destructive"><Trash2 className="h-5 w-5" />{title}</DialogTitle>
                    <DialogDescription>{description}</DialogDescription>
                </DialogHeader>
                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>Annulla</Button>
                    <Button variant="destructive" onClick={onConfirm} disabled={loading}>{loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Elimina</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

// ──────────────── Reset Password Dialog ────────────────
function ResetPasswordDialog({ open, onOpenChange, user, onReset }: {
    open: boolean; onOpenChange: (o: boolean) => void; user: AppUser | null; onReset: () => void;
}) {
    const [saving, setSaving] = useState(false);
    const [newPassword, setNewPassword] = useState('');
    const [showPwd, setShowPwd] = useState(false);

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (!user || !newPassword) return;
        if (newPassword.length < 6) {
            toast.error('La password deve essere di almeno 6 caratteri');
            return;
        }
        setSaving(true);
        try {
            const res = await fetch('/api/users/reset-password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ userId: user.id, newPassword }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error);
            toast.success('Password resettata con successo');
            onReset();
            onOpenChange(false);
            setNewPassword('');
        } catch (err: unknown) {
            toast.error(err instanceof Error ? err.message : 'Errore nel reset password');
        } finally { setSaving(false); }
    }

    if (!user) return null;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2"><KeyRound className="h-5 w-5 text-primary" /> Reset Password</DialogTitle>
                    <DialogDescription>Resetta la password per {user.firstName} {user.lastName} ({user.email})</DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="relative">
                        <Label className="text-xs mb-1.5">Nuova Password *</Label>
                        <div className="relative">
                            <Input
                                type={showPwd ? 'text' : 'password'}
                                value={newPassword}
                                onChange={e => setNewPassword(e.target.value)}
                                placeholder="Min. 6 caratteri"
                                className="pr-10"
                            />
                            <Button type="button" variant="ghost" size="icon" className="absolute right-0 top-0 h-full w-9" onClick={() => setShowPwd(!showPwd)}>
                                {showPwd ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                            </Button>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Annulla</Button>
                        <Button type="submit" disabled={saving || !newPassword}>{saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Resetta Password</Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

// ──────────────── Main Page ────────────────
export default function UtentiPage() {
    const { user: currentUser } = useApp();
    const isAdmin = currentUser?.role === 'admin';
    const isAdminOrManager = currentUser?.role === 'admin' || currentUser?.role === 'manager';
    const isClientAdmin = currentUser?.role === 'client_admin';
    const isClientUser = currentUser?.role === 'client' || isClientAdmin;

    const [search, setSearch] = useState('');
    const [roleFilter, setRoleFilter] = useState<string>('all');
    const [statusFilter, setStatusFilter] = useState<string>('active');
    const [loading, setLoading] = useState(true);
    const [users, setUsers] = useState<AppUser[]>([]);
    const [teams, setTeams] = useState<AppTeam[]>([]);
    const [clients, setClients] = useState<AppClient[]>([]);

    // Dialogs
    const [createOpen, setCreateOpen] = useState(false);
    const [editOpen, setEditOpen] = useState(false);
    const [editUser, setEditUser] = useState<AppUser | null>(null);
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState<{ type: 'user' | 'team'; id: string; name: string } | null>(null);
    const [deleting, setDeleting] = useState(false);
    const [teamDialogOpen, setTeamDialogOpen] = useState(false);
    const [editTeam, setEditTeam] = useState<AppTeam | null>(null);
    const [resetOpen, setResetOpen] = useState(false);
    const [resetUser, setResetUser] = useState<AppUser | null>(null);

    const loadData = useCallback(async (signal?: AbortSignal) => {
        if (!currentUser) return;
        try {
            setLoading(true);
            const [usersData, teamsData, clientsData] = await Promise.all([
                getProfiles(),
                isClientAdmin ? Promise.resolve([] as AppTeam[]) : getTeams(),
                getClients(),
            ]);

            if (signal?.aborted) return;

            setUsers(usersData);
            setTeams(teamsData);
            setClients(clientsData);
        } catch (err) {
            if (err instanceof DOMException && err.name === 'AbortError') return;
            console.error('Error loading:', err);
            toast.error('Errore nel caricamento dati');
        } finally {
            if (!signal?.aborted) setLoading(false);
        }
    }, [currentUser, isClientAdmin]);

    useEffect(() => {
        const controller = new AbortController();
        loadData(controller.signal);
        return () => controller.abort();
    }, [loadData]);

    const filtered = users.filter(u => {
        if (isClientAdmin && u.clientId !== currentUser?.clientId) return false;
        const ms = `${u.firstName} ${u.lastName} ${u.email} ${u.position || ''} ${u.department || ''}`.toLowerCase().includes(search.toLowerCase());
        const mr = roleFilter === 'all' || u.role === roleFilter;
        const mst = statusFilter === 'all' || (statusFilter === 'active' ? u.isActive : !u.isActive);
        return ms && mr && mst;
    });

    const managers = users.filter(u => u.role === 'admin' || u.role === 'manager');

    async function handleDeleteConfirm() {
        if (!deleteTarget) return;
        setDeleting(true);
        try {
            if (deleteTarget.type === 'user') {
                const res = await fetch(`/api/users?id=${deleteTarget.id}`, { method: 'DELETE' });
                const data = await res.json();
                if (!res.ok) throw new Error(data.error);
                toast.success('Utente eliminato');
            } else {
                await deleteTeam(deleteTarget.id);
                toast.success('Team eliminato');
            }
            setDeleteOpen(false);
            loadData();
        } catch (err: unknown) {
            toast.error(err instanceof Error ? err.message : 'Errore eliminazione');
        } finally { setDeleting(false); }
    }

    if (loading) {
        return (
            <div><TopBar title="Gestione Utenti" />
                <div className="flex items-center justify-center h-[60vh]"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
            </div>
        );
    }

    return (
        <div>
            <TopBar title="Gestione Utenti" />
            <div className="p-6 space-y-6 animate-fade-in">

                {/* KPI Cards */}
                {!isClientUser && <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
                    <Card className="cursor-pointer hover:shadow-md transition-all" onClick={() => { setRoleFilter('all'); setStatusFilter('active'); }}>
                        <CardContent className="p-4 flex items-center gap-3">
                            <div className="p-2 rounded-lg bg-primary/10"><Users className="h-5 w-5 text-primary" /></div>
                            <div><p className="text-xs text-muted-foreground">Totale Attivi</p><p className="text-xl font-bold">{users.filter(u => u.isActive).length}</p></div>
                        </CardContent>
                    </Card>
                    {Object.entries(roleConfig).map(([key, config]) => {
                        const count = users.filter(u => u.role === key && u.isActive).length;
                        return (
                            <Card key={key} className="cursor-pointer hover:shadow-md transition-all" onClick={() => setRoleFilter(roleFilter === key ? 'all' : key)}>
                                <CardContent className="p-4 flex items-center gap-3">
                                    <span className="text-2xl">{config.icon}</span>
                                    <div><p className="text-xs text-muted-foreground">{config.label}</p><p className="text-xl font-bold">{count}</p></div>
                                </CardContent>
                            </Card>
                        );
                    })}
                </div>}

                {/* Tabs */}
                <Tabs defaultValue="users">
                    <TabsList>
                        <TabsTrigger value="users" className="gap-1.5"><Users className="h-3.5 w-3.5" />Utenti</TabsTrigger>
                        {!isClientUser && <TabsTrigger value="teams" className="gap-1.5"><Building2 className="h-3.5 w-3.5" />Team</TabsTrigger>}
                    </TabsList>

                    {/* ── USERS TAB ── */}
                    <TabsContent value="users" className="space-y-4 mt-4">
                        <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
                            <div className="flex gap-2 flex-1 w-full sm:w-auto">
                                <div className="relative flex-1 sm:max-w-xs">
                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                    <Input placeholder="Cerca utenti..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9 h-9" />
                                </div>
                                <Select value={roleFilter} onValueChange={setRoleFilter}>
                                    <SelectTrigger className="w-40 h-9 text-xs"><SelectValue placeholder="Filtro ruolo" /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">Tutti i ruoli</SelectItem>
                                        {Object.entries(roleConfig).map(([k, v]) => (<SelectItem key={k} value={k}>{v.label}</SelectItem>))}
                                    </SelectContent>
                                </Select>
                                <Select value={statusFilter} onValueChange={setStatusFilter}>
                                    <SelectTrigger className="w-32 h-9 text-xs"><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">Tutti</SelectItem>
                                        <SelectItem value="active">Attivi</SelectItem>
                                        <SelectItem value="inactive">Disattivati</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            {(isAdmin || isClientAdmin) && (
                                <Button className="h-9 gap-2 text-xs" onClick={() => setCreateOpen(true)}>
                                    <UserPlus className="h-3.5 w-3.5" />Nuovo Utente
                                </Button>
                            )}
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                            {filtered.length === 0 ? (
                                <p className="text-sm text-muted-foreground col-span-3 text-center py-8">Nessun utente trovato</p>
                            ) : filtered.map(user => {
                                const role = roleConfig[user.role] || roleConfig.employee;
                                const team = teams.find(t => t.id === user.teamId);
                                return (
                                    <Card key={user.id} className={cn('hover:shadow-lg transition-all duration-300 group overflow-hidden', !user.isActive && 'opacity-60')}>
                                        <CardContent className="p-5 space-y-4">
                                            <div className="flex items-start justify-between">
                                                <div className="flex items-center gap-3">
                                                    <div className="relative">
                                                        <Avatar className="h-11 w-11">
                                                            <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                                                                {user.firstName[0]}{user.lastName[0]}
                                                            </AvatarFallback>
                                                        </Avatar>
                                                        <span className={cn('absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-card', user.isActive ? 'bg-emerald-500' : 'bg-gray-400')} />
                                                    </div>
                                                    <div>
                                                        <p className="text-sm font-semibold">{user.firstName} {user.lastName}</p>
                                                        <p className="text-[11px] text-muted-foreground">{user.position || 'Nessuna posizione'}</p>
                                                    </div>
                                                </div>
                                                {(isAdminOrManager || (isClientAdmin && user.role === 'client' && user.clientId === currentUser?.clientId)) && (
                                                    <DropdownMenu>
                                                        <DropdownMenuTrigger asChild>
                                                            <Button variant="ghost" size="icon" className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity">
                                                                <MoreVertical className="h-3.5 w-3.5" />
                                                            </Button>
                                                        </DropdownMenuTrigger>
                                                        <DropdownMenuContent align="end" className="w-44">
                                                            <DropdownMenuItem onClick={() => { setEditUser(user); setEditOpen(true); }}>
                                                                <Edit3 className="h-3.5 w-3.5 mr-2" />Modifica
                                                            </DropdownMenuItem>
                                                            {user.id !== currentUser?.id && (isAdmin || (isClientAdmin && user.role === 'client' && user.clientId === currentUser?.clientId)) && (
                                                                <DropdownMenuItem onClick={() => { setResetUser(user); setResetOpen(true); }}>
                                                                    <KeyRound className="h-3.5 w-3.5 mr-2" />Reset Password
                                                                </DropdownMenuItem>
                                                            )}
                                                            {(isAdmin || isClientAdmin) && user.id !== currentUser?.id && (
                                                                <>
                                                                    <DropdownMenuSeparator />
                                                                    <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => {
                                                                        setDeleteTarget({ type: 'user', id: user.id, name: `${user.firstName} ${user.lastName}` });
                                                                        setDeleteOpen(true);
                                                                    }}><Trash2 className="h-3.5 w-3.5 mr-2" />Elimina</DropdownMenuItem>
                                                                </>
                                                            )}
                                                        </DropdownMenuContent>
                                                    </DropdownMenu>
                                                )}
                                            </div>
                                            <div className="space-y-2">
                                                <div className="flex items-center gap-2 text-xs text-muted-foreground"><Mail className="h-3 w-3 flex-shrink-0" /><span className="truncate">{user.email}</span></div>
                                                {user.phone && <div className="flex items-center gap-2 text-xs text-muted-foreground"><Phone className="h-3 w-3" /><span>{user.phone}</span></div>}
                                                {user.department && <div className="flex items-center gap-2 text-xs text-muted-foreground"><Building2 className="h-3 w-3" /><span>{user.department}</span></div>}
                                                {team && (
                                                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                                        <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: team.color }} />
                                                        <span>{team.name}</span>
                                                    </div>
                                                )}
                                            </div>
                                            <div className="flex items-center justify-between pt-2 border-t border-border">
                                                <Badge variant="outline" className={cn('text-[10px]', role.color)}>
                                                    <Shield className="h-2.5 w-2.5 mr-1" />{role.label}
                                                </Badge>
                                                {!user.isActive && <Badge variant="secondary" className="text-[10px]">Disattivato</Badge>}
                                            </div>
                                        </CardContent>
                                    </Card>
                                );
                            })}
                        </div>
                    </TabsContent>

                    {/* ── TEAMS TAB ── */}
                    {!isClientUser && <TabsContent value="teams" className="space-y-4 mt-4">
                        <div className="flex items-center justify-between">
                            <p className="text-sm text-muted-foreground">{teams.length} team configurati</p>
                            {isAdminOrManager && (
                                <Button className="h-9 gap-2 text-xs" onClick={() => { setEditTeam(null); setTeamDialogOpen(true); }}>
                                    <UserPlus className="h-3.5 w-3.5" />Nuovo Team
                                </Button>
                            )}
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                            {teams.length === 0 ? (
                                <p className="text-sm text-muted-foreground col-span-3 text-center py-8">Nessun team configurato</p>
                            ) : teams.map(team => {
                                const members = users.filter(u => u.teamId === team.id && u.isActive);
                                const manager = team.managerId ? users.find(u => u.id === team.managerId) : null;
                                return (
                                    <Card key={team.id} className="hover:shadow-lg transition-all duration-300 group overflow-hidden">
                                        <div className="h-1.5" style={{ backgroundColor: team.color }} />
                                        <CardContent className="p-5 space-y-4">
                                            <div className="flex items-start justify-between">
                                                <div className="flex items-center gap-3">
                                                    <div className="p-2.5 rounded-lg" style={{ backgroundColor: `${team.color}15` }}>
                                                        <Users className="h-5 w-5" style={{ color: team.color }} />
                                                    </div>
                                                    <div>
                                                        <p className="text-sm font-semibold">{team.name}</p>
                                                        {team.description && <p className="text-[11px] text-muted-foreground line-clamp-1">{team.description}</p>}
                                                    </div>
                                                </div>
                                                {isAdminOrManager && (
                                                    <DropdownMenu>
                                                        <DropdownMenuTrigger asChild>
                                                            <Button variant="ghost" size="icon" className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity">
                                                                <MoreVertical className="h-3.5 w-3.5" />
                                                            </Button>
                                                        </DropdownMenuTrigger>
                                                        <DropdownMenuContent align="end" className="w-44">
                                                            <DropdownMenuItem onClick={() => { setEditTeam(team); setTeamDialogOpen(true); }}>
                                                                <Edit3 className="h-3.5 w-3.5 mr-2" />Modifica
                                                            </DropdownMenuItem>
                                                            <DropdownMenuSeparator />
                                                            <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => {
                                                                setDeleteTarget({ type: 'team', id: team.id, name: team.name });
                                                                setDeleteOpen(true);
                                                            }}><Trash2 className="h-3.5 w-3.5 mr-2" />Elimina</DropdownMenuItem>
                                                        </DropdownMenuContent>
                                                    </DropdownMenu>
                                                )}
                                            </div>
                                            {manager && (
                                                <div className="flex items-center gap-2 text-xs">
                                                    <Crown className="h-3 w-3 text-amber-500" />
                                                    <span className="text-muted-foreground">Manager:</span>
                                                    <span className="font-medium">{manager.firstName} {manager.lastName}</span>
                                                </div>
                                            )}
                                            <div className="pt-2 border-t border-border">
                                                <p className="text-xs text-muted-foreground mb-2">{members.length} membri</p>
                                                <div className="flex -space-x-2">
                                                    {members.slice(0, 6).map(m => (
                                                        <Avatar key={m.id} className="h-7 w-7 border-2 border-card">
                                                            <AvatarFallback className="text-[9px] bg-primary/10 text-primary">{m.firstName[0]}{m.lastName[0]}</AvatarFallback>
                                                        </Avatar>
                                                    ))}
                                                    {members.length > 6 && (
                                                        <div className="h-7 w-7 rounded-full bg-muted border-2 border-card flex items-center justify-center text-[9px] font-medium">
                                                            +{members.length - 6}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </CardContent>
                                    </Card>
                                );
                            })}
                        </div>
                    </TabsContent>}
                </Tabs>
            </div>

            {/* Dialogs */}
            <CreateUserDialog open={createOpen} onOpenChange={setCreateOpen} onCreated={loadData} teams={teams} clients={clients} isAdminOrManager={isAdminOrManager} isClientAdmin={isClientAdmin} />
            <EditUserDialog open={editOpen} onOpenChange={setEditOpen} user={editUser} onSaved={loadData} teams={teams} clients={clients} />
            <TeamDialog open={teamDialogOpen} onOpenChange={setTeamDialogOpen} team={editTeam} onSaved={loadData} managers={managers} />
            <ConfirmDeleteDialog open={deleteOpen} onOpenChange={setDeleteOpen}
                title={deleteTarget?.type === 'user' ? 'Elimina Utente' : 'Elimina Team'}
                description={`Sei sicuro di voler eliminare ${deleteTarget?.type === 'user' ? "l'utente" : 'il team'} "${deleteTarget?.name}"? Questa azione è irreversibile.`}
                onConfirm={handleDeleteConfirm} loading={deleting} />
            <ResetPasswordDialog open={resetOpen} onOpenChange={setResetOpen} user={resetUser} onReset={loadData} />
        </div>
    );
}
