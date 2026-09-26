'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { SmartDateInput } from '@/components/ui/smart-date-input';
import { assertSmartFieldsValid } from '@/lib/forms/smart-date-time';
import {
    createCommessaTask, updateCommessaTask,
    type AppCommessaTask, type TaskMutationInput,
} from '@/lib/api';
import { taskFormConflicts } from '@/lib/commesse/task-domain';

const statusLabels = {
    todo: 'Da fare', in_progress: 'In corso', waiting_client: 'In attesa del cliente',
    blocked: 'Bloccata', done: 'Completata',
} as const;

function day(value: Date) { return value.toISOString().slice(0, 10); }

function initialValue(task?: AppCommessaTask): TaskMutationInput {
    const now = new Date();
    const later = new Date(now);
    later.setUTCDate(later.getUTCDate() + 14);
    return task ? {
        title: task.title, description: task.description, startDate: task.startDate,
        endDate: task.endDate, status: task.status, progress: task.progress,
        responsibleParty: task.responsibleParty, predecessorIds: task.predecessorIds,
        sortOrder: task.sortOrder,
    } : {
        title: '', description: '', startDate: day(now), endDate: day(later),
        status: 'todo', progress: 0, responsibleParty: 'nexvia', predecessorIds: [],
    };
}

export function TaskForm({ commessaId, task, tasks, onSaved, onCancel }: {
    commessaId: string;
    task?: AppCommessaTask;
    tasks: AppCommessaTask[];
    onSaved: () => void;
    onCancel: () => void;
}) {
    const [form, setForm] = useState<TaskMutationInput>(() => initialValue(task));
    const [validity, setValidity] = useState({ startDate: true, endDate: true });
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    useEffect(() => { setForm(initialValue(task)); setError(''); }, [task]);

    const update = <K extends keyof TaskMutationInput>(key: K, value: TaskMutationInput[K]) =>
        setForm(current => ({ ...current, [key]: value }));
    const conflictingPredecessors = taskFormConflicts({
        id: task?.id ?? '__nuova__',
        startDate: form.startDate,
        endDate: form.endDate,
        predecessorIds: form.predecessorIds ?? [],
    }, tasks.filter(candidate => candidate.id !== task?.id));

    async function save(event: FormEvent) {
        event.preventDefault();
        try {
            assertSmartFieldsValid({ 'Data inizio': validity.startDate, 'Data fine': validity.endDate });
            setSaving(true);
            setError('');
            if (task) await updateCommessaTask(commessaId, task.id, form);
            else await createCommessaTask(commessaId, form);
            onSaved();
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Impossibile salvare la Task');
        } finally {
            setSaving(false);
        }
    }

    return <form onSubmit={save} className="space-y-4 rounded-lg border bg-card p-4">
        <h3 className="font-semibold">{task ? 'Modifica Task' : 'Nuova Task'}</h3>
        <div className="space-y-1"><Label htmlFor="task-title">Titolo</Label>
            <Input id="task-title" required maxLength={200} value={form.title}
                onChange={event => update('title', event.target.value)} /></div>
        <div className="space-y-1"><Label htmlFor="task-description">Descrizione condivisa</Label>
            <Textarea id="task-description" maxLength={5000} value={form.description ?? ''}
                onChange={event => update('description', event.target.value)} /></div>
        <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1"><Label htmlFor="task-start">Data inizio</Label>
                <SmartDateInput id="task-start" value={form.startDate} required
                    onValueChange={value => update('startDate', value)}
                    onValidityChange={startDate => setValidity(current => ({ ...current, startDate }))} /></div>
            <div className="space-y-1"><Label htmlFor="task-end">Scadenza</Label>
                <SmartDateInput id="task-end" value={form.endDate} required
                    onValueChange={value => update('endDate', value)}
                    onValidityChange={endDate => setValidity(current => ({ ...current, endDate }))} /></div>
            <div className="space-y-1"><Label htmlFor="task-status">Stato</Label>
                <select id="task-status" value={form.status} onChange={event => update('status', event.target.value)}
                    className="h-9 w-full rounded-md border bg-background px-3 text-sm">
                    {Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select></div>
            <div className="space-y-1"><Label htmlFor="task-progress">Avanzamento (%)</Label>
                <Input id="task-progress" type="number" min={0} max={100} step={1} value={form.progress}
                    onChange={event => update('progress', Number(event.target.value))} /></div>
            <div className="space-y-1"><Label htmlFor="task-party">Parte responsabile</Label>
                <select id="task-party" value={form.responsibleParty}
                    onChange={event => update('responsibleParty', event.target.value)}
                    className="h-9 w-full rounded-md border bg-background px-3 text-sm">
                    <option value="nexvia">Nexvia</option><option value="client">Cliente</option>
                </select></div>
            <div className="space-y-1"><Label htmlFor="task-order">Ordine</Label>
                <Input id="task-order" type="number" min={0} step={1} value={form.sortOrder ?? ''}
                    onChange={event => update('sortOrder', event.target.value === '' ? undefined : Number(event.target.value))} /></div>
        </div>
        {tasks.some(candidate => candidate.id !== task?.id) && <fieldset className="space-y-2">
            <legend className="text-sm font-medium">Dipende da</legend>
            <div className="grid max-h-36 gap-2 overflow-y-auto sm:grid-cols-2">
                {tasks.filter(candidate => candidate.id !== task?.id).map(candidate =>
                    <label key={candidate.id} className="flex items-center gap-2 text-sm">
                        <input type="checkbox" checked={(form.predecessorIds ?? []).includes(candidate.id)}
                            onChange={event => update('predecessorIds', event.target.checked
                                ? [...(form.predecessorIds ?? []), candidate.id]
                                : (form.predecessorIds ?? []).filter(id => id !== candidate.id))} />
                        <span className="truncate">{candidate.title}</span>
                    </label>)}
            </div>
        </fieldset>}
        {conflictingPredecessors.length > 0 && <p role="status" className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-100">
            Date in conflitto con le Task collegate: {conflictingPredecessors.join(', ')}.
        </p>}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={onCancel}>Annulla</Button>
            <Button type="submit" disabled={saving}>{saving ? 'Salvataggio…' : 'Salva Task'}</Button></div>
    </form>;
}
