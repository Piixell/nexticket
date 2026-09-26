'use client';

import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
    deleteCommessaTask, getCommessaTasks, restoreCommessaTask, type AppCommessaTask,
} from '@/lib/api';
import { TaskComments } from './task-comments';
import { TaskForm } from './task-form';
import { TaskGantt } from './task-gantt';
import { taskIdFromSearch } from '@/lib/commesse/task-domain';

const statusLabels: Record<AppCommessaTask['status'], string> = {
    todo: 'Da fare', in_progress: 'In corso', waiting_client: 'In attesa del cliente',
    blocked: 'Bloccata', done: 'Completata',
};

export function TaskPanel({ commessaId, canManage, onChanged }: {
    commessaId: string;
    canManage: boolean;
    onChanged?: () => void | Promise<void>;
}) {
    const [tasks, setTasks] = useState<AppCommessaTask[]>([]);
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [editing, setEditing] = useState<'new' | string | null>(null);
    const [deletedId, setDeletedId] = useState<string | null>(null);
    const [view, setView] = useState<'list' | 'gantt'>('list');
    const [filter, setFilter] = useState('all');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const searchParams = useSearchParams();

    const refresh = useCallback(async () => {
        try {
            setTasks(await getCommessaTasks(commessaId));
            setError('');
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Impossibile caricare le Task');
        } finally {
            setLoading(false);
        }
    }, [commessaId]);
    useEffect(() => { void refresh(); }, [refresh]);
    useEffect(() => {
        const requested = taskIdFromSearch(searchParams.toString());
        setSelectedId(requested);
        if (requested) setView('list');
    }, [searchParams, commessaId]);

    const selected = tasks.find(task => task.id === selectedId) ?? null;
    const visible = tasks.filter(task => filter === 'all' || task.status === filter);

    function open(taskId: string) {
        setSelectedId(taskId);
        setEditing(null);
        const url = new URL(window.location.href);
        url.searchParams.set('task', taskId);
        window.history.replaceState(null, '', url);
    }

    function close() {
        setSelectedId(null);
        setEditing(null);
        const url = new URL(window.location.href);
        url.searchParams.delete('task');
        window.history.replaceState(null, '', url);
    }

    async function changed() {
        setEditing(null);
        await refresh();
        await onChanged?.();
    }

    async function remove(taskId: string) {
        if (!window.confirm('Rimuovere questa Task dal piano condiviso?')) return;
        try {
            await deleteCommessaTask(commessaId, taskId);
            setDeletedId(taskId);
            close();
            await changed();
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Impossibile rimuovere la Task');
        }
    }

    async function restore() {
        if (!deletedId) return;
        try {
            await restoreCommessaTask(commessaId, deletedId);
            setDeletedId(null);
            await changed();
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Impossibile ripristinare la Task');
        }
    }

    return <section id="task-panel" className="space-y-5" aria-label="Piano Task condiviso">
        <div className="flex flex-wrap items-center justify-between gap-3">
            <div><h2 className="text-lg font-semibold">Task condivise</h2>
                <p className="text-sm text-muted-foreground">Piano di lavoro e commenti tra cliente e Nexvia.</p></div>
            {canManage && <Button type="button" onClick={() => { setEditing('new'); setSelectedId(null); }}>Nuova Task</Button>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
            <Button type="button" size="sm" variant={view === 'list' ? 'default' : 'outline'}
                aria-pressed={view === 'list'} onClick={() => setView('list')}>Elenco</Button>
            <Button type="button" size="sm" variant={view === 'gantt' ? 'default' : 'outline'}
                aria-pressed={view === 'gantt'} onClick={() => setView('gantt')}>Gantt</Button>
            <select aria-label="Filtra Task per stato" value={filter} onChange={event => setFilter(event.target.value)}
                className="h-9 rounded-md border bg-background px-3 text-sm">
                <option value="all">Tutti gli stati</option>
                {Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
        </div>
        {loading && <p role="status" className="text-sm text-muted-foreground">Caricamento piano…</p>}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        {deletedId && canManage && <div className="flex items-center gap-3 rounded-lg border p-3 text-sm">
            Task rimossa. <Button type="button" size="sm" variant="outline" onClick={() => void restore()}>Ripristina</Button>
        </div>}
        {editing && <TaskForm commessaId={commessaId} task={editing === 'new' ? undefined : tasks.find(task => task.id === editing)}
            tasks={tasks} onSaved={() => void changed()} onCancel={() => setEditing(null)} />}
        {!loading && view === 'gantt' && <TaskGantt tasks={visible} onOpenTask={open} />}
        {!loading && view === 'list' && <div className="space-y-2">
            {visible.length === 0 && <p className="rounded-lg border p-6 text-sm text-muted-foreground">Nessuna Task per questo filtro.</p>}
            {visible.map(task => <button key={task.id} type="button" onClick={() => open(task.id)}
                className={`w-full rounded-lg border p-3 text-left transition-colors hover:bg-muted/50 focus-visible:outline-2 focus-visible:outline-primary ${selectedId === task.id ? 'border-primary bg-primary/5' : ''}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium">{task.title}</span>
                    <div className="flex items-center gap-2"><Badge variant="outline">{statusLabels[task.status]}</Badge>
                        <span className="text-xs text-muted-foreground">{task.progress}%</span></div>
                </div>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                    <span>{task.startDate} → {task.endDate}</span>
                    <span>{task.responsibleParty === 'client' ? 'Cliente' : 'Nexvia'}</span>
                </div>
                <Progress value={task.progress} className="mt-2 h-1.5" />
            </button>)}
        </div>}
        {selected && <article className="space-y-4 rounded-lg border bg-card p-4" aria-label={`Dettaglio Task ${selected.title}`}>
            <div className="flex flex-wrap items-start justify-between gap-2">
                <div><h3 className="font-semibold">{selected.title}</h3>
                    <p className="text-xs text-muted-foreground">{selected.startDate} → {selected.endDate} · {statusLabels[selected.status]} · {selected.progress}%</p></div>
                <div className="flex gap-1">
                    {canManage && <><Button type="button" size="sm" variant="outline"
                        onClick={() => setEditing(selected.id)}>Modifica</Button>
                        <Button type="button" size="sm" variant="outline"
                            onClick={() => void remove(selected.id)}>Rimuovi</Button></>}
                    <Button type="button" size="sm" variant="ghost" onClick={close}>Chiudi</Button>
                </div>
            </div>
            {selected.description && <p className="whitespace-pre-wrap text-sm">{selected.description}</p>}
            {selected.predecessorIds.length > 0 && <p className="text-xs text-muted-foreground">
                Dipende da: {selected.predecessorIds.map(id => tasks.find(task => task.id === id)?.title ?? 'Task').join(', ')}
            </p>}
            <TaskComments key={selected.id} commessaId={commessaId} taskId={selected.id} />
        </article>}
        {selectedId && !selected && !loading && <p className="text-sm text-muted-foreground">
            La Task richiesta non è disponibile in questa commessa.</p>}
    </section>;
}
