import assert from 'node:assert/strict';
import test from 'node:test';

import {
    averageTaskProgress,
    buildTaskDependencyEdges,
    validateTaskGraph,
    restoredActiveEdges,
    taskFormConflicts,
    taskIdFromSearch,
    findDateConflicts,
    normalizeTaskInput,
    wouldCreateCycle,
} from '../src/lib/commesse/task-domain';
import { ganttWindow } from '../src/lib/commesse/gantt-domain';

test('ripristina due Task collegate anche se entrambe erano eliminate', () => {
    const links: Array<[string, string]> = [['a', 'b']];
    assert.deepEqual(restoredActiveEdges(['a'], links), []);
    assert.deepEqual(restoredActiveEdges(['a', 'b'], links), links);
});

test('il Gantt limita i giorni renderizzati anche con date estreme', () => {
    const week = ganttWindow('0001-01-01', '9999-12-31', 'week', 0);
    const month = ganttWindow('0001-01-01', '9999-12-31', 'month', 0);
    assert.ok(week.days <= 180);
    assert.ok(month.days <= 730);
    assert.ok(week.maxOffset > 0);
});

test('il form segnala un predecessore che termina dopo l’inizio scelto', () => {
    const conflict = taskFormConflicts({ id: 'b', startDate: '2026-10-05', endDate: '2026-10-08',
        predecessorIds: ['a'] }, [{ id: 'a', title: 'Analisi', startDate: '2026-10-01', endDate: '2026-10-06' }]);
    assert.deepEqual(conflict, ['Analisi']);
});

test('il form segnala anche una Task successiva che inizia troppo presto', () => {
    const conflict = taskFormConflicts({ id: 'a', startDate: '2026-10-01', endDate: '2026-10-06',
        predecessorIds: [] }, [{ id: 'b', title: 'Sviluppo', startDate: '2026-10-05',
        endDate: '2026-10-08', predecessorIds: ['a'] }]);
    assert.deepEqual(conflict, ['Sviluppo']);
});

test('il link a una Task segue il parametro corrente della commessa', () => {
    assert.equal(taskIdFromSearch('?task=a'), 'a');
    assert.equal(taskIdFromSearch('?task=b'), 'b');
    assert.equal(taskIdFromSearch(''), null);
});

test('un ripristino non può reintrodurre un ciclo di dipendenze', () => {
    assert.throws(() => validateTaskGraph(['a', 'b', 'c'], [['a', 'b'], ['b', 'c'], ['c', 'a']]), /ciclo/i);
});

const input = {
    title: ' Analisi ', description: ' Definire requisiti ',
    startDate: '2026-10-01', endDate: '2026-10-03',
    status: 'in_progress', progress: 25, responsibleParty: 'nexvia',
    predecessorIds: ['prima'],
};

test('normalizza titolo, descrizione e stato completo', () => {
    assert.deepEqual(normalizeTaskInput({ ...input, progress: 100 }), {
        ...input, title: 'Analisi', description: 'Definire requisiti',
        status: 'done', progress: 100,
    });
    assert.equal(normalizeTaskInput({ ...input, status: 'done' }).progress, 100);
});

test('rifiuta titolo, date e percentuali non validi', () => {
    assert.throws(() => normalizeTaskInput({ ...input, title: ' ' }), /titolo/i);
    assert.throws(() => normalizeTaskInput({ ...input, endDate: '2026-09-30' }), /data/i);
    assert.throws(() => normalizeTaskInput({ ...input, startDate: '2026-02-30' }), /data/i);
    assert.throws(() => normalizeTaskInput({ ...input, progress: 101 }), /avanzamento/i);
    assert.throws(() => normalizeTaskInput({ ...input, progress: 1.5 }), /avanzamento/i);
});

test('calcola la media semplice e gestisce il piano vuoto', () => {
    assert.equal(averageTaskProgress([0, 50, 100]), 50);
    assert.equal(averageTaskProgress([0, 33, 33]), 22);
    assert.equal(averageTaskProgress([]), 0);
});

test('rileva auto dipendenze e cicli', () => {
    const edges: Array<[string, string]> = [['a', 'b'], ['b', 'c']];
    assert.equal(wouldCreateCycle(edges, 'c', 'a'), true);
    assert.equal(wouldCreateCycle(edges, 'c', 'd'), false);
    assert.equal(wouldCreateCycle(edges, 'a', 'a'), true);
});

test('rifiuta dipendenze fuori commessa, cancellate e cicliche', () => {
    const active = ['a', 'b', 'c'];
    assert.throws(() => buildTaskDependencyEdges(active, [], 'b', ['esterna']), /dipendenz/i);
    assert.throws(() => buildTaskDependencyEdges(active, [['a', 'b'], ['b', 'c']], 'a', ['c']), /ciclo/i);
    assert.deepEqual(buildTaskDependencyEdges(active, [['a', 'b']], 'c', ['b']), [['a', 'b'], ['b', 'c']]);
});

test('segnala sovrapposizioni senza modificare le date', () => {
    const tasks = [
        { id: 'a', startDate: '2026-10-01', endDate: '2026-10-05' },
        { id: 'b', startDate: '2026-10-04', endDate: '2026-10-06' },
    ];
    assert.deepEqual(findDateConflicts(tasks, [['a', 'b']]), [['a', 'b']]);
    assert.equal(tasks[1].startDate, '2026-10-04');
});
