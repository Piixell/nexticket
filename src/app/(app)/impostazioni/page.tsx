'use client';

import React, { useState, useEffect, useCallback } from 'react';
import TopBar from '@/components/layout/topbar';
import { useApp } from '@/lib/context';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    Settings,
    Save,
    Building2,
    Loader2,
    Clock,
    CheckCircle2,
    AlertTriangle,
    RotateCcw,
    ShieldCheck,
    Bell,
    Mail,
} from 'lucide-react';
import {
    getAppSettings,
    updateAppSettings,
    createDefaultAppSettings,
    type AppSettingsData,
    type AppSettingsInput,
} from '@/lib/api';
import { toast } from 'sonner';

// ────────────── Company Tab ──────────────
function CompanyTab({
    form, setField, saving, onSave, onReset, hasChanges,
}: {
    form: AppSettingsInput;
    setField: (key: keyof AppSettingsInput, value: unknown) => void;
    saving: boolean;
    onSave: () => void;
    onReset: () => void;
    hasChanges: boolean;
}) {
    return (
        <div className="space-y-6 animate-fade-in">
            <Card>
                <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                        <Building2 className="h-4 w-4 text-primary" />
                        Informazioni Azienda
                    </CardTitle>
                    <CardDescription>Configura i dati generali dell&apos;organizzazione</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label className="text-xs">Nome Azienda</Label>
                            <Input
                                id="company-name"
                                value={form.companyName || ''}
                                onChange={e => setField('companyName', e.target.value)}
                                placeholder="Nome della tua azienda"
                            />
                        </div>
                        <div className="space-y-2">
                            <Label className="text-xs">P.IVA</Label>
                            <Input
                                id="company-vat"
                                value={form.companyVat || ''}
                                onChange={e => setField('companyVat', e.target.value)}
                                placeholder="IT12345678901"
                            />
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label className="text-xs">Email Aziendale</Label>
                            <Input
                                id="company-email"
                                type="email"
                                value={form.companyEmail || ''}
                                onChange={e => setField('companyEmail', e.target.value)}
                                placeholder="info@azienda.it"
                            />
                        </div>
                        <div className="space-y-2">
                            <Label className="text-xs">Telefono</Label>
                            <Input
                                id="company-phone"
                                value={form.companyPhone || ''}
                                onChange={e => setField('companyPhone', e.target.value)}
                                placeholder="+39 02 1234567"
                            />
                        </div>
                    </div>
                    <div className="space-y-2">
                        <Label className="text-xs">Indirizzo</Label>
                        <Input
                            id="company-address"
                            value={form.companyAddress || ''}
                            onChange={e => setField('companyAddress', e.target.value)}
                            placeholder="Via Roma 1, 20100 Milano (MI)"
                        />
                    </div>
                </CardContent>
            </Card>

            {/* Save bar */}
            <SaveBar saving={saving} hasChanges={hasChanges} onSave={onSave} onReset={onReset} />
        </div>
    );
}

// ────────────── Timesheet Parameters Tab ──────────────
function TimesheetTab({
    form, setField, saving, onSave, onReset, hasChanges,
}: {
    form: AppSettingsInput;
    setField: (key: keyof AppSettingsInput, value: unknown) => void;
    saving: boolean;
    onSave: () => void;
    onReset: () => void;
    hasChanges: boolean;
}) {
    return (
        <div className="space-y-6 animate-fade-in">
            <Card>
                <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                        <Clock className="h-4 w-4 text-primary" />
                        Parametri Timesheet
                    </CardTitle>
                    <CardDescription>
                        Configura le impostazioni per il timesheet e le ore lavorative
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                    <div className="grid grid-cols-3 gap-4">
                        <div className="space-y-2">
                            <Label className="text-xs">Ore Giornaliere Target</Label>
                            <Input
                                id="daily-hours"
                                type="number"
                                min={1}
                                max={24}
                                value={form.dailyHoursTarget ?? 8}
                                onChange={e => setField('dailyHoursTarget', parseInt(e.target.value) || 0)}
                            />
                            <p className="text-[10px] text-muted-foreground">
                                Ore lavorative per giorno
                            </p>
                        </div>
                        <div className="space-y-2">
                            <Label className="text-xs">Ore Settimanali Target</Label>
                            <Input
                                id="weekly-hours"
                                type="number"
                                min={1}
                                max={168}
                                value={form.weeklyHoursTarget ?? 40}
                                onChange={e => setField('weeklyHoursTarget', parseInt(e.target.value) || 0)}
                            />
                            <p className="text-[10px] text-muted-foreground">
                                Ore lavorative per settimana
                            </p>
                        </div>
                        <div className="space-y-2">
                            <Label className="text-xs">Tariffa Oraria Default (€)</Label>
                            <Input
                                id="hourly-rate"
                                type="number"
                                min={0}
                                step={5}
                                value={form.defaultHourlyRate ?? 80}
                                onChange={e => setField('defaultHourlyRate', parseFloat(e.target.value) || 0)}
                            />
                            <p className="text-[10px] text-muted-foreground">
                                Usata per nuove commesse
                            </p>
                        </div>
                    </div>

                    <Separator />

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label className="text-xs">Soglia Allarme Budget (%)</Label>
                            <Input
                                id="budget-threshold"
                                type="number"
                                min={1}
                                max={100}
                                value={form.budgetWarningThreshold ?? 85}
                                onChange={e => setField('budgetWarningThreshold', parseInt(e.target.value) || 0)}
                            />
                            <p className="text-[10px] text-muted-foreground">
                                Notifica quando superata
                            </p>
                        </div>
                        <div className="space-y-2">
                            <Label className="text-xs">Soglia Attività Giornaliera (%)</Label>
                            <Input
                                id="daily-activity-threshold"
                                type="number"
                                min={1}
                                max={100}
                                value={form.dailyActivityThreshold ?? 80}
                                onChange={e => setField('dailyActivityThreshold', parseInt(e.target.value) || 0)}
                            />
                            <p className="text-[10px] text-muted-foreground">
                                Percentuale minima ore lavorative
                            </p>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label className="text-xs">Giorni Ferie Annuali</Label>
                            <Input
                                id="annual-leave"
                                type="number"
                                min={0}
                                max={365}
                                value={form.annualLeaveDays ?? 26}
                                onChange={e => setField('annualLeaveDays', parseInt(e.target.value) || 0)}
                            />
                            <p className="text-[10px] text-muted-foreground">
                                Per ogni dipendente
                            </p>
                        </div>
                        <div className="space-y-2">
                            <Label className="text-xs">Inizio Anno Fiscale (mese)</Label>
                            <Select
                                value={String(form.fiscalYearStart ?? 1)}
                                onValueChange={v => setField('fiscalYearStart', parseInt(v))}
                            >
                                <SelectTrigger id="fiscal-year-start">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {[
                                        { v: '1', l: 'Gennaio' }, { v: '2', l: 'Febbraio' },
                                        { v: '3', l: 'Marzo' }, { v: '4', l: 'Aprile' },
                                        { v: '5', l: 'Maggio' }, { v: '6', l: 'Giugno' },
                                        { v: '7', l: 'Luglio' }, { v: '8', l: 'Agosto' },
                                        { v: '9', l: 'Settembre' }, { v: '10', l: 'Ottobre' },
                                        { v: '11', l: 'Novembre' }, { v: '12', l: 'Dicembre' },
                                    ].map(m => (
                                        <SelectItem key={m.v} value={m.v}>{m.l}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <p className="text-[10px] text-muted-foreground">
                                Mese di inizio
                            </p>
                        </div>
                    </div>
                </CardContent>
            </Card>

            <SaveBar saving={saving} hasChanges={hasChanges} onSave={onSave} onReset={onReset} />
        </div>
    );
}

// ────────────── Notification Preferences Tab ──────────────
const notificationTypeLabels: Record<string, string> = {
    ticket_assigned: 'Ticket Assegnato',
    ticket_updated: 'Ticket Aggiornato',
    leave_requested: 'Richiesta Ferie',
    leave_approved: 'Ferie Approvate',
    leave_rejected: 'Ferie Rifiutate',
    budget_warning: 'Avviso Budget',
    deadline_approaching: 'Scadenza in Avvicinamento',
    comment_added: 'Nuovo Commento',
};

const notificationTypeDescriptions: Record<string, string> = {
    ticket_assigned: 'Quando un ticket viene assegnato a te',
    ticket_updated: 'Quando lo stato di un tuo ticket cambia',
    leave_requested: 'Quando un dipendente ti invia una richiesta di ferie',
    leave_approved: 'Quando una tua richiesta di ferie viene approvata',
    leave_rejected: 'Quando una tua richiesta di ferie viene rifiutata',
    budget_warning: 'Quando il budget di una commessa supera la soglia',
    deadline_approaching: 'Quando la scadenza di un ticket è vicina',
    comment_added: 'Quando qualcuno commenta un tuo ticket',
};

function NotificationPreferencesTab({ userId }: { userId: string }) {
    const [preferences, setPreferences] = useState<Array<{ type: string; emailEnabled: boolean }>>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState<string | null>(null);

    const loadPreferences = useCallback(async () => {
        try {
            setLoading(true);
            const response = await fetch(`/api/notification-preferences?userId=${userId}`);
            if (!response.ok) throw new Error('Failed to fetch');
            const data = await response.json();
            setPreferences(data.preferences);
        } catch (error) {
            console.error('Error loading preferences:', error);
            toast.error('Errore nel caricamento delle preferenze');
        } finally {
            setLoading(false);
        }
    }, [userId]);

    useEffect(() => {
        loadPreferences();
    }, [loadPreferences]);

    const handleToggle = useCallback(async (type: string, enabled: boolean) => {
        setSaving(type);
        try {
            const response = await fetch('/api/notification-preferences', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ userId, type, emailEnabled: enabled }),
            });
            if (!response.ok) throw new Error('Failed to update');
            const data = await response.json();
            setPreferences(data.preferences);
            toast.success(enabled ? 'Email abilitata' : 'Email disabilitata');
        } catch (error) {
            console.error('Error updating preference:', error);
            toast.error('Errore nell\'aggiornamento');
        } finally {
            setSaving(null);
        }
    }, [userId]);

    const handleToggleAll = useCallback(async (enabled: boolean) => {
        setSaving('all');
        try {
            const response = await fetch('/api/notification-preferences', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ userId, all: enabled }),
            });
            if (!response.ok) throw new Error('Failed to update');
            const data = await response.json();
            setPreferences(data.preferences);
            toast.success(enabled ? 'Tutte le email abilitate' : 'Tutte le email disabilitate');
        } catch (error) {
            console.error('Error updating preferences:', error);
            toast.error('Errore nell\'aggiornamento');
        } finally {
            setSaving(null);
        }
    }, [userId]);

    if (loading) {
        return (
            <div className="flex items-center justify-center py-12">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
            </div>
        );
    }

    return (
        <div className="space-y-6 animate-fade-in">
            <Card>
                <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                        <Mail className="h-4 w-4 text-primary" />
                        Preferenze Notifiche Email
                    </CardTitle>
                    <CardDescription>
                        Scegli quali notifiche ricevere via email. Le notifiche in-app sono sempre attive.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="flex items-center justify-between pb-4 border-b">
                        <span className="text-sm font-medium">Tutte le notifiche email</span>
                        <div className="flex items-center gap-2">
                            <Button
                                variant="outline"
                                size="sm"
                                className="text-xs"
                                onClick={() => handleToggleAll(true)}
                                disabled={saving !== null}
                            >
                                {saving === 'all' ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : null}
                                Abilita Tutte
                            </Button>
                            <Button
                                variant="outline"
                                size="sm"
                                className="text-xs"
                                onClick={() => handleToggleAll(false)}
                                disabled={saving !== null}
                            >
                                {saving === 'all' ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : null}
                                Disabilita Tutte
                            </Button>
                        </div>
                    </div>

                    <div className="space-y-3">
                        {preferences.map(pref => (
                            <div
                                key={pref.type}
                                className="flex items-center justify-between p-3 rounded-lg border bg-card hover:bg-accent/50 transition-colors"
                            >
                                <div className="space-y-0.5">
                                    <p className="text-sm font-medium">
                                        {notificationTypeLabels[pref.type] || pref.type}
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        {notificationTypeDescriptions[pref.type] || ''}
                                    </p>
                                </div>
                                <div className="flex items-center gap-2">
                                    {saving === pref.type && <Loader2 className="h-3 w-3 animate-spin text-muted-foreground" />}
                                    <button
                                        onClick={() => handleToggle(pref.type, !pref.emailEnabled)}
                                        disabled={saving !== null}
                                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                                            pref.emailEnabled ? 'bg-primary' : 'bg-muted'
                                        } ${saving !== null ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                                    >
                                        <span
                                            className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                                                pref.emailEnabled ? 'translate-x-6' : 'translate-x-1'
                                            }`}
                                        />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>

                    <p className="text-xs text-muted-foreground pt-2">
                        Le email vengono inviate con un rate limit di 1 email per tipo ogni 5 minuti per evitare spam.
                    </p>
                </CardContent>
            </Card>
        </div>
    );
}

// ────────────── Sticky Save Bar ──────────────
function SaveBar({
    saving, hasChanges, onSave, onReset,
}: {
    saving: boolean;
    hasChanges: boolean;
    onSave: () => void;
    onReset: () => void;
}) {
    return (
        <div className={`flex items-center justify-between p-4 rounded-xl border transition-all duration-300 ${
            hasChanges
                ? 'bg-primary/5 border-primary/20 shadow-sm'
                : 'bg-muted/30 border-border'
        }`}>
            <div className="flex items-center gap-2 text-sm">
                {hasChanges ? (
                    <>
                        <AlertTriangle className="h-4 w-4 text-amber-500" />
                        <span className="text-muted-foreground">Hai modifiche non salvate</span>
                    </>
                ) : (
                    <>
                        <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                        <span className="text-muted-foreground">Tutto salvato</span>
                    </>
                )}
            </div>
            <div className="flex items-center gap-2">
                {hasChanges && (
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="gap-1.5 text-xs"
                        onClick={onReset}
                        disabled={saving}
                    >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Annulla Modifiche
                    </Button>
                )}
                <Button
                    type="button"
                    size="sm"
                    className="gap-1.5 text-xs"
                    onClick={onSave}
                    disabled={saving || !hasChanges}
                >
                    {saving ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                        <Save className="h-3.5 w-3.5" />
                    )}
                    Salva Impostazioni
                </Button>
            </div>
        </div>
    );
}

// ────────────── Main Page ──────────────
export default function ImpostazioniPage() {
    const { user } = useApp();
    const isAdmin = user?.role === 'admin';

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [settings, setSettings] = useState<AppSettingsData | null>(null);
    const [form, setForm] = useState<AppSettingsInput>({});
    const [hasChanges, setHasChanges] = useState(false);

    // Load settings
    const loadSettings = useCallback(async () => {
        try {
            setLoading(true);
            let data = await getAppSettings();

            // If no settings exist, create default
            if (!data) {
                data = await createDefaultAppSettings();
            }

            setSettings(data);
            setForm({
                companyName: data.companyName,
                companyVat: data.companyVat,
                companyEmail: data.companyEmail,
                companyPhone: data.companyPhone,
                companyAddress: data.companyAddress,
                dailyHoursTarget: data.dailyHoursTarget,
                weeklyHoursTarget: data.weeklyHoursTarget,
                defaultHourlyRate: data.defaultHourlyRate,
                budgetWarningThreshold: data.budgetWarningThreshold,
                dailyActivityThreshold: data.dailyActivityThreshold,
                annualLeaveDays: data.annualLeaveDays,
                fiscalYearStart: data.fiscalYearStart,
            });
            setHasChanges(false);
        } catch (err) {
            console.error('Error loading settings:', err);
            toast.error('Errore nel caricamento delle impostazioni');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadSettings();
    }, [loadSettings]);

    // Track changes
    const setField = useCallback((key: keyof AppSettingsInput, value: unknown) => {
        setForm(prev => ({ ...prev, [key]: value }));
        setHasChanges(true);
    }, []);

    // Reset form to saved state
    const handleReset = useCallback(() => {
        if (!settings) return;
        setForm({
            companyName: settings.companyName,
            companyVat: settings.companyVat,
            companyEmail: settings.companyEmail,
            companyPhone: settings.companyPhone,
            companyAddress: settings.companyAddress,
            dailyHoursTarget: settings.dailyHoursTarget,
            weeklyHoursTarget: settings.weeklyHoursTarget,
            defaultHourlyRate: settings.defaultHourlyRate,
            budgetWarningThreshold: settings.budgetWarningThreshold,
            dailyActivityThreshold: settings.dailyActivityThreshold,
            annualLeaveDays: settings.annualLeaveDays,
            fiscalYearStart: settings.fiscalYearStart,
        });
        setHasChanges(false);
    }, [settings]);

    // Save
    const handleSave = useCallback(async () => {
        if (!settings) return;
        setSaving(true);
        try {
            const updated = await updateAppSettings(settings.id, form);
            setSettings(updated);
            setHasChanges(false);
            toast.success('Impostazioni salvate con successo');
        } catch (err) {
            console.error('Error saving settings:', err);
            toast.error(err instanceof Error ? err.message : 'Errore nel salvataggio');
        } finally {
            setSaving(false);
        }
    }, [settings, form]);

    // Loading state
    if (loading) {
        return (
            <div>
                <TopBar title="Impostazioni" />
                <div className="flex items-center justify-center h-[60vh]">
                    <div className="flex flex-col items-center gap-3">
                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                        <p className="text-sm text-muted-foreground">Caricamento impostazioni...</p>
                    </div>
                </div>
            </div>
        );
    }

    // Non-admin notice
    if (!isAdmin) {
        return (
            <div>
                <TopBar title="Impostazioni" />
                <div className="p-6 space-y-6 animate-fade-in max-w-3xl">
                    <Tabs defaultValue="notifications">
                        <TabsList>
                            <TabsTrigger value="notifications" className="gap-1.5">
                                <Bell className="h-3.5 w-3.5" />Notifiche
                            </TabsTrigger>
                        </TabsList>

                        <TabsContent value="notifications" className="mt-4">
                            {user?.id && <NotificationPreferencesTab userId={user.id} />}
                        </TabsContent>
                    </Tabs>
                </div>
            </div>
        );
    }

    // Admin view
    return (
        <div>
            <TopBar title="Impostazioni" />
            <div className="p-6 space-y-6 animate-fade-in max-w-3xl">
                {/* Settings last updated badge */}
                {settings && (
                    <div className="flex items-center gap-2">
                        <Badge variant="outline" className="text-[10px] gap-1 text-muted-foreground">
                            <Clock className="h-2.5 w-2.5" />
                            Ultimo aggiornamento: {new Date(settings.updatedAt).toLocaleString('it-IT', {
                                day: '2-digit', month: 'short', year: 'numeric',
                                hour: '2-digit', minute: '2-digit',
                            })}
                        </Badge>
                    </div>
                )}

                <Tabs defaultValue="company">
                    <TabsList>
                        <TabsTrigger value="company" className="gap-1.5">
                            <Building2 className="h-3.5 w-3.5" />Azienda
                        </TabsTrigger>
                        <TabsTrigger value="timesheet" className="gap-1.5">
                            <Settings className="h-3.5 w-3.5" />Parametri
                        </TabsTrigger>
                        <TabsTrigger value="notifications" className="gap-1.5">
                            <Bell className="h-3.5 w-3.5" />Notifiche
                        </TabsTrigger>
                    </TabsList>

                    <TabsContent value="company" className="mt-4">
                        <CompanyTab
                            form={form}
                            setField={setField}
                            saving={saving}
                            onSave={handleSave}
                            onReset={handleReset}
                            hasChanges={hasChanges}
                        />
                    </TabsContent>

                    <TabsContent value="timesheet" className="mt-4">
                        <TimesheetTab
                            form={form}
                            setField={setField}
                            saving={saving}
                            onSave={handleSave}
                            onReset={handleReset}
                            hasChanges={hasChanges}
                        />
                    </TabsContent>

                    <TabsContent value="notifications" className="mt-4">
                        {user?.id && <NotificationPreferencesTab userId={user.id} />}
                    </TabsContent>
                </Tabs>
            </div>
        </div>
    );
}
