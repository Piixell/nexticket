'use client';

import { useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import type { AppCommessaTask } from '@/lib/api';
import { findDateConflicts } from '@/lib/commesse/task-domain';
import { ganttWindow } from '@/lib/commesse/gantt-domain';

const DAY_MS = 86_400_000;
const ROW_HEIGHT = 54;
const HEADER_HEIGHT = 48;

function utcDay(date: string): number { return Date.parse(`${date}T00:00:00.000Z`) / DAY_MS; }
function dateAt(day: number): Date { return new Date(day * DAY_MS); }

export function TaskGantt({ tasks, onOpenTask }: {
    tasks: AppCommessaTask[];
    onOpenTask: (taskId: string) => void;
}) {
    const [zoom, setZoom] = useState<'week' | 'month'>('week');
    const [offset, setOffset] = useState(0);
    const scrollRef = useRef<HTMLDivElement>(null);
    const dayWidth = zoom === 'week' ? 32 : 12;
    const ordered = useMemo(() => [...tasks].sort((a, b) => a.sortOrder - b.sortOrder ||
        a.startDate.localeCompare(b.startDate)), [tasks]);
    const edges = useMemo(() => ordered.flatMap(task => task.predecessorIds.map(id =>
        [id, task.id] as [string, string])), [ordered]);
    const conflicts = useMemo(() => new Set(findDateConflicts(ordered, edges).map(([, to]) => to)), [ordered, edges]);

    if (tasks.length === 0) return <p className="text-sm text-muted-foreground">Il Gantt apparirà quando saranno create le Task.</p>;

    const firstDate = ordered.reduce((minimum, task) => task.startDate < minimum ? task.startDate : minimum,
        ordered[0].startDate);
    const lastDate = ordered.reduce((maximum, task) => task.endDate > maximum ? task.endDate : maximum,
        ordered[0].endDate);
    const window = ganttWindow(firstDate, lastDate, zoom, offset);
    const { first, last, days } = window;
    const visibleRows = ordered.filter(task => utcDay(task.endDate) >= first && utcDay(task.startDate) <= last);
    const timelineWidth = days * dayWidth;
    const height = HEADER_HEIGHT + visibleRows.length * ROW_HEIGHT;
    const rowById = new Map(visibleRows.map((task, index) => [task.id, index]));
    const taskById = new Map(visibleRows.map(task => [task.id, task]));
    const labels = Array.from({ length: days }, (_, index) => {
        const date = dateAt(first + index);
        return {
            key: index,
            day: date.getUTCDate(),
            weekday: date.getUTCDay(),
            month: date.toLocaleDateString('it-IT', { month: 'short', year: 'numeric', timeZone: 'UTC' }),
        };
    });
    const monthGroups: Array<{ label: string; start: number; count: number }> = [];
    labels.forEach((label, index) => {
        const previous = monthGroups[monthGroups.length - 1];
        if (previous?.label === label.month) previous.count++;
        else monthGroups.push({ label: label.month, start: index, count: 1 });
    });
    const move = (direction: -1 | 1) => {
        const step = zoom === 'week' ? 90 : 365;
        setOffset(Math.min(window.maxOffset, Math.max(0, window.offset + direction * step)));
        scrollRef.current?.scrollTo({ left: 0 });
    };

    return <section aria-label="Diagramma di Gantt" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
            <div><h3 className="font-semibold">Gantt</h3>
                <p className="text-xs text-muted-foreground">Seleziona una barra per aprire la Task. Le date si modificano nel modulo Task.</p></div>
            <div className="flex items-center gap-1">
                <Button type="button" variant="outline" size="sm" aria-label="Periodo precedente"
                    disabled={window.offset === 0} onClick={() => move(-1)}>←</Button>
                <Button type="button" variant="outline" size="sm" aria-label="Periodo successivo"
                    disabled={window.offset === window.maxOffset} onClick={() => move(1)}>→</Button>
                <Button type="button" size="sm" variant={zoom === 'week' ? 'default' : 'outline'}
                    aria-pressed={zoom === 'week'} onClick={() => setZoom('week')}>Settimane</Button>
                <Button type="button" size="sm" variant={zoom === 'month' ? 'default' : 'outline'}
                    aria-pressed={zoom === 'month'} onClick={() => setZoom('month')}>Mesi</Button>
            </div>
        </div>
        <div ref={scrollRef} className="overflow-x-auto rounded-lg border" tabIndex={0}
            aria-label="Scorri la cronologia delle Task">
            <div className="relative" style={{ width: timelineWidth, height,
                backgroundImage: `repeating-linear-gradient(to right, transparent 0, transparent ${dayWidth - 1}px, var(--border) ${dayWidth - 1}px, var(--border) ${dayWidth}px)` }}>
                <div className="absolute inset-x-0 top-0 border-b bg-muted/70" style={{ height: HEADER_HEIGHT }}>
                    <div className="relative h-6 border-b">
                        {monthGroups.map(group => <div key={group.start}
                            className="absolute h-6 truncate border-r px-2 text-xs font-semibold leading-6"
                            style={{ left: group.start * dayWidth, width: group.count * dayWidth }}>
                            {group.label}
                        </div>)}
                    </div>
                    <div className="flex h-6">
                        {labels.map(label => <div key={label.key}
                            className={`shrink-0 border-r text-center text-[10px] leading-6 ${label.weekday === 0 || label.weekday === 6 ? 'bg-muted' : ''}`}
                            style={{ width: dayWidth }}>
                            {zoom === 'week' || label.day === 1 || label.day === 15 ? label.day : ''}
                        </div>)}
                    </div>
                </div>
                <svg className="pointer-events-none absolute inset-0 z-10" width={timelineWidth} height={height}
                    aria-hidden="true">
                    {edges.map(([from, to]) => {
                        const predecessor = taskById.get(from);
                        const successor = taskById.get(to);
                        const fromRow = rowById.get(from);
                        const toRow = rowById.get(to);
                        if (!predecessor || !successor || fromRow === undefined || toRow === undefined) return null;
                        const x1 = (utcDay(predecessor.endDate) - first + 1) * dayWidth;
                        const x2 = (utcDay(successor.startDate) - first) * dayWidth;
                        const y1 = HEADER_HEIGHT + fromRow * ROW_HEIGHT + ROW_HEIGHT / 2;
                        const y2 = HEADER_HEIGHT + toRow * ROW_HEIGHT + ROW_HEIGHT / 2;
                        const mid = Math.max(x1 + 10, (x1 + x2) / 2);
                        const conflict = conflicts.has(to) && predecessor.endDate > successor.startDate;
                        return <path key={`${from}-${to}`} d={`M ${x1} ${y1} H ${mid} V ${y2} H ${x2}`}
                            fill="none" stroke={conflict ? '#dc2626' : '#64748b'} strokeWidth="1.5"
                            strokeDasharray={conflict ? '4 3' : undefined} />;
                    })}
                </svg>
                {visibleRows.map((task, index) => {
                    const left = Math.max(0, utcDay(task.startDate) - first) * dayWidth;
                    const width = (Math.min(last, utcDay(task.endDate)) - Math.max(first, utcDay(task.startDate)) + 1) * dayWidth;
                    return <div key={task.id} className="absolute left-0 right-0 border-b"
                        style={{ top: HEADER_HEIGHT + index * ROW_HEIGHT, height: ROW_HEIGHT }}>
                        <button type="button" onClick={() => onOpenTask(task.id)}
                            aria-label={`Apri Task ${task.title}${conflicts.has(task.id) ? ', date in conflitto' : ''}`}
                            title={`${task.title} · ${task.startDate} – ${task.endDate} · ${task.progress}%`}
                            className={`absolute z-20 flex h-8 items-center gap-2 overflow-hidden rounded px-2 text-left text-xs text-white shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${conflicts.has(task.id) ? 'bg-red-600' : task.status === 'done' ? 'bg-emerald-600' : 'bg-primary'}`}
                            style={{ left, width: Math.max(width, 30), top: 10 }}>
                            <span className="truncate font-medium">{task.title}</span><span className="shrink-0">{task.progress}%</span>
                        </button>
                    </div>;
                })}
            </div>
        </div>
        {visibleRows.length === 0 && <p className="text-xs text-muted-foreground">Nessuna Task in questo periodo.</p>}
        {conflicts.size > 0 && <p className="text-xs text-destructive" role="status">
            Alcune Task iniziano prima che finiscano le attività da cui dipendono.</p>}
    </section>;
}
