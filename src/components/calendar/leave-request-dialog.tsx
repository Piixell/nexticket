'use client';

import { useEffect, useMemo, useState, type ElementType, type FormEvent } from 'react';
import { formatInTimeZone } from 'date-fns-tz';
import { ClipboardList, Heart, Home, Loader2, Plane } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { EntityAutocomplete } from '@/components/ui/entity-autocomplete';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { SmartDateInput } from '@/components/ui/smart-date-input';
import { Textarea } from '@/components/ui/textarea';
import {
    createLeaveRequest,
    type AppLeaveRequest,
    type AppUser,
    type LeaveRequestInput,
    type LeaveType,
} from '@/lib/api';
import { ACTIVITY_TIME_ZONE } from '@/lib/activities/domain';
import { assertSmartFieldsValid } from '@/lib/forms/smart-date-time';

type LeaveRequestDialogProps = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    currentUser: AppUser;
    operators: AppUser[];
    canSelectUser: boolean;
    initialDate?: string;
    onSaved?: (leave: AppLeaveRequest) => void | Promise<void>;
};

type LeaveFormState = LeaveRequestInput & {
    requestorText: string;
};

const leaveTypes: Array<{ value: LeaveType; label: string; icon: ElementType }> = [
    { value: 'ferie', label: 'Ferie', icon: Plane },
    { value: 'permesso', label: 'Permesso', icon: ClipboardList },
    { value: 'smart_working', label: 'Smart working', icon: Home },
    { value: 'malattia', label: 'Malattia', icon: Heart },
];

function userLabel(user: Pick<AppUser, 'firstName' | 'lastName'>): string {
    return [user.firstName, user.lastName].filter(Boolean).join(' ');
}

function emptyForm(currentUser: AppUser, date: string): LeaveFormState {
    return {
        requestorId: currentUser.id,
        requestorText: userLabel(currentUser),
        type: 'ferie',
        startDate: date,
        endDate: date,
        notes: null,
    };
}

export function LeaveRequestDialog({
    open,
    onOpenChange,
    currentUser,
    operators,
    canSelectUser,
    initialDate,
    onSaved,
}: LeaveRequestDialogProps) {
    const today = formatInTimeZone(new Date(), ACTIVITY_TIME_ZONE, 'yyyy-MM-dd');
    const [form, setForm] = useState<LeaveFormState>(() => emptyForm(currentUser, initialDate || today));
    const [saving, setSaving] = useState(false);
    const [startDateValid, setStartDateValid] = useState(true);
    const [endDateValid, setEndDateValid] = useState(true);

    const operatorOptions = useMemo(() => operators
        .filter(operator => operator.isActive && ['admin', 'manager', 'employee'].includes(operator.role))
        .map(operator => ({
            id: operator.id,
            label: userLabel(operator),
            title: userLabel(operator),
            description: operator.position || operator.email,
        })), [operators]);

    useEffect(() => {
        if (!open) return;
        setForm(emptyForm(currentUser, initialDate || today));
        setStartDateValid(true);
        setEndDateValid(true);
    }, [currentUser, initialDate, open, today]);

    const submit = async (event: FormEvent) => {
        event.preventDefault();
        try {
            assertSmartFieldsValid({
                'Data inizio': startDateValid,
                'Data fine': endDateValid,
            });
            if (!form.requestorId) throw new Error('Seleziona l’utente');
            if (form.endDate < form.startDate) {
                throw new Error('La data fine non può precedere la data inizio');
            }

            setSaving(true);
            const created = await createLeaveRequest({
                requestorId: form.requestorId,
                type: form.type,
                startDate: form.startDate,
                endDate: form.endDate,
                notes: form.notes,
            });
            toast.success('Richiesta di assenza creata');
            onOpenChange(false);
            await onSaved?.(created);
        } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Errore nella creazione della richiesta di assenza');
        } finally {
            setSaving(false);
        }
    };

    const selectedType = leaveTypes.find(item => item.value === form.type) || leaveTypes[0];
    const SelectedTypeIcon = selectedType.icon;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-2xl">
                <form onSubmit={submit}>
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                                <SelectedTypeIcon className="h-4 w-4" />
                            </span>
                            Nuova assenza
                        </DialogTitle>
                        <DialogDescription>
                            La richiesta rimarrà in attesa finché un manager o un amministratore non la approva.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="grid gap-4 py-5 sm:grid-cols-2">
                        <div className="space-y-2 sm:col-span-2">
                            <Label htmlFor="leave-requestor">Utente *</Label>
                            {canSelectUser ? (
                                <EntityAutocomplete
                                    id="leave-requestor"
                                    value={{ text: form.requestorText, selectedId: form.requestorId || null }}
                                    options={operatorOptions}
                                    placeholder="Cerca un utente..."
                                    required
                                    invalid={!form.requestorId}
                                    onChange={value => setForm(current => ({
                                        ...current,
                                        requestorId: value.selectedId || '',
                                        requestorText: value.text,
                                    }))}
                                />
                            ) : (
                                <div className="rounded-md border bg-muted/30 px-3 py-2 text-sm font-medium">
                                    {userLabel(currentUser)}
                                </div>
                            )}
                        </div>

                        <div className="space-y-2 sm:col-span-2">
                            <Label htmlFor="leave-type">Tipo assenza *</Label>
                            <Select
                                value={form.type}
                                onValueChange={value => setForm(current => ({ ...current, type: value as LeaveType }))}
                            >
                                <SelectTrigger id="leave-type" className="w-full">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {leaveTypes.map(item => {
                                        const Icon = item.icon;
                                        return (
                                            <SelectItem key={item.value} value={item.value}>
                                                <span className="flex items-center gap-2"><Icon className="h-4 w-4" />{item.label}</span>
                                            </SelectItem>
                                        );
                                    })}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="leave-start-date">Data inizio *</Label>
                            <SmartDateInput
                                id="leave-start-date"
                                value={form.startDate}
                                required
                                onValidityChange={setStartDateValid}
                                onValueChange={value => setForm(current => ({
                                    ...current,
                                    startDate: value,
                                    endDate: current.endDate < value ? value : current.endDate,
                                }))}
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="leave-end-date">Data fine *</Label>
                            <SmartDateInput
                                id="leave-end-date"
                                value={form.endDate}
                                required
                                onValidityChange={setEndDateValid}
                                onValueChange={value => setForm(current => ({ ...current, endDate: value }))}
                            />
                        </div>

                        <div className="space-y-2 sm:col-span-2">
                            <Label htmlFor="leave-notes">Note</Label>
                            <Textarea
                                id="leave-notes"
                                rows={3}
                                placeholder="Aggiungi una nota facoltativa..."
                                value={form.notes || ''}
                                onChange={event => setForm(current => ({ ...current, notes: event.target.value || null }))}
                            />
                        </div>
                    </div>

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
                            Annulla
                        </Button>
                        <Button type="submit" disabled={saving}>
                            {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Crea richiesta
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
