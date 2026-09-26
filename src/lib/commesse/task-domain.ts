export type TaskStatus = 'todo' | 'in_progress' | 'waiting_client' | 'blocked' | 'done';
export type TaskResponsibleParty = 'nexvia' | 'client';

export interface TaskInput {
    title: string;
    description?: string | null;
    startDate: string;
    endDate: string;
    status: TaskStatus | string;
    progress: number;
    responsibleParty: TaskResponsibleParty | string;
    predecessorIds?: string[];
}

export interface NormalizedTaskInput {
    title: string;
    description: string | null;
    startDate: string;
    endDate: string;
    status: TaskStatus;
    progress: number;
    responsibleParty: TaskResponsibleParty;
    predecessorIds: string[];
}

function validDateOnly(value: string): boolean {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function normalizeTaskInput(input: TaskInput): NormalizedTaskInput {
    const title = typeof input.title === 'string' ? input.title.trim() : '';
    if (!title || title.length > 200) throw new Error('Titolo Task non valido');
    const description = typeof input.description === 'string' ? input.description.trim() : null;
    if (description && description.length > 5000) throw new Error('Descrizione Task troppo lunga');
    if (!validDateOnly(input.startDate) || !validDateOnly(input.endDate) || input.startDate > input.endDate) {
        throw new Error('Intervallo data Task non valido');
    }
    if (!Number.isInteger(input.progress) || input.progress < 0 || input.progress > 100) {
        throw new Error('Avanzamento Task non valido');
    }
    const statuses: TaskStatus[] = ['todo', 'in_progress', 'waiting_client', 'blocked', 'done'];
    if (!statuses.includes(input.status as TaskStatus)) throw new Error('Stato Task non valido');
    if (input.responsibleParty !== 'nexvia' && input.responsibleParty !== 'client') {
        throw new Error('Responsabile Task non valido');
    }
    if (input.predecessorIds !== undefined && !Array.isArray(input.predecessorIds)) {
        throw new Error('Dipendenze Task non valide');
    }
    const predecessorIds = (input.predecessorIds ?? []).map(id => typeof id === 'string' ? id.trim() : '');
    if (predecessorIds.some(id => !id) || new Set(predecessorIds).size !== predecessorIds.length) {
        throw new Error('Dipendenze Task non valide');
    }
    return {
        title,
        description: description || null,
        startDate: input.startDate,
        endDate: input.endDate,
        status: input.progress === 100 ? 'done' : input.status as TaskStatus,
        progress: input.status === 'done' ? 100 : input.progress,
        responsibleParty: input.responsibleParty,
        predecessorIds,
    };
}

export function averageTaskProgress(values: number[]): number {
    if (values.length === 0) return 0;
    return Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);
}

export function wouldCreateCycle(edges: Array<[string, string]>, from: string, to: string): boolean {
    if (from === to) return true;
    const outgoing = new Map<string, string[]>();
    for (const [a, b] of edges) outgoing.set(a, [...(outgoing.get(a) ?? []), b]);
    const pending = [to];
    const seen = new Set<string>();
    while (pending.length > 0) {
        const current = pending.pop()!;
        if (current === from) return true;
        if (seen.has(current)) continue;
        seen.add(current);
        pending.push(...(outgoing.get(current) ?? []));
    }
    return false;
}

export function buildTaskDependencyEdges(
    activeTaskIds: string[],
    existingEdges: Array<[string, string]>,
    successorId: string,
    predecessorIds: string[]
): Array<[string, string]> {
    const active = new Set(activeTaskIds);
    if (!active.has(successorId) || predecessorIds.some(id => !active.has(id))) {
        throw new Error('Dipendenze Task non valide per questa commessa');
    }
    if (new Set(predecessorIds).size !== predecessorIds.length) {
        throw new Error('Dipendenze Task duplicate');
    }
    const edges = existingEdges.filter(([from, to]) =>
        to !== successorId && active.has(from) && active.has(to)
    );
    for (const predecessorId of predecessorIds) {
        if (wouldCreateCycle(edges, predecessorId, successorId)) {
            throw new Error('La dipendenza crea un ciclo');
        }
        edges.push([predecessorId, successorId]);
    }
    return edges;
}

export function validateTaskGraph(activeTaskIds: string[], edges: Array<[string, string]>): void {
    const active = new Set(activeTaskIds);
    const accepted: Array<[string, string]> = [];
    for (const [from, to] of edges) {
        if (!active.has(from) || !active.has(to)) throw new Error('Dipendenze Task non valide');
        if (wouldCreateCycle(accepted, from, to)) throw new Error('La dipendenza crea un ciclo');
        accepted.push([from, to]);
    }
}

export function restoredActiveEdges(
    activeTaskIds: string[], allEdges: Array<[string, string]>
): Array<[string, string]> {
    const active = new Set(activeTaskIds);
    const edges = allEdges.filter(([from, to]) => active.has(from) && active.has(to));
    validateTaskGraph(activeTaskIds, edges);
    return edges;
}

export function taskFormConflicts(
    draft: { id: string; startDate: string; endDate: string; predecessorIds: string[] },
    otherTasks: Array<{ id: string; title: string; startDate: string; endDate: string; predecessorIds?: string[] }>
): string[] {
    const edges = [
        ...draft.predecessorIds.map(id => [id, draft.id] as [string, string]),
        ...otherTasks.filter(task => task.predecessorIds?.includes(draft.id))
            .map(task => [draft.id, task.id] as [string, string]),
    ];
    const conflicts = findDateConflicts([...otherTasks, draft], edges);
    const byId = new Map(otherTasks.map(task => [task.id, task.title]));
    return conflicts.map(([from, to]) => byId.get(from === draft.id ? to : from) ?? 'Task collegata');
}

export function taskIdFromSearch(search: string): string | null {
    const value = new URLSearchParams(search).get('task')?.trim();
    return value || null;
}

export function findDateConflicts(
    tasks: Array<{ id: string; startDate: string; endDate: string }>,
    edges: Array<[string, string]>
): Array<[string, string]> {
    const byId = new Map(tasks.map(task => [task.id, task]));
    return edges.filter(([from, to]) => {
        const predecessor = byId.get(from);
        const successor = byId.get(to);
        return Boolean(predecessor && successor && predecessor.endDate > successor.startDate);
    });
}
