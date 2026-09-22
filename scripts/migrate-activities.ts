import { pathToFileURL } from 'node:url';
import { formatInTimeZone } from 'date-fns-tz';
import type { Prisma } from '@prisma/client';

import { ACTIVITY_TIME_ZONE } from '../src/lib/activities/domain';
import { chooseLegacyCommessa, mapLegacyTimeEntry } from '../src/lib/activities/migration';

export interface MigrationSummary {
    created: number;
    skipped: number;
    needsReview: number;
    failed: number;
    errors: Array<{ legacyId: string; message: string }>;
}

export type MigrationOutcome =
    | { outcome: 'created' | 'skipped'; needsReview: boolean }
    | { outcome: 'failed'; needsReview: boolean; legacyId: string; message: string };

export function summarizeMigration(outcomes: MigrationOutcome[]): MigrationSummary {
    return outcomes.reduce<MigrationSummary>((summary, item) => {
        if (item.outcome === 'created') summary.created += 1;
        if (item.outcome === 'skipped') summary.skipped += 1;
        if (item.outcome === 'failed') {
            summary.failed += 1;
            summary.errors.push({ legacyId: item.legacyId, message: item.message });
        }
        if (item.needsReview) summary.needsReview += 1;
        return summary;
    }, { created: 0, skipped: 0, needsReview: 0, failed: 0, errors: [] });
}

function normalizeName(value: string) {
    return value
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .trim()
        .replace(/\s+/g, ' ')
        .toLowerCase();
}

function chunks<T>(values: T[], size: number): T[][] {
    const result: T[][] = [];
    for (let index = 0; index < values.length; index += size) {
        result.push(values.slice(index, index + size));
    }
    return result;
}

export function matchesLegacyTimesheet(
    legacy: { ticketId: string | null; userId: string; startTime: Date; hours: number },
    timesheet: { ticketId: string | null; userId: string; date: Date; hours: number }
): boolean {
    if (legacy.ticketId) return timesheet.ticketId === legacy.ticketId;
    return !timesheet.ticketId &&
        timesheet.userId === legacy.userId &&
        formatInTimeZone(timesheet.date, ACTIVITY_TIME_ZONE, 'yyyy-MM-dd') ===
            formatInTimeZone(legacy.startTime, ACTIVITY_TIME_ZONE, 'yyyy-MM-dd') &&
        Math.round(timesheet.hours * 60) === Math.round(legacy.hours * 60);
}

export async function migrateActivities({ apply }: { apply: boolean }): Promise<MigrationSummary> {
    const { prisma } = await import('../src/lib/prisma');
    const [clients, commesse, legacyEntries, timesheets, existingActivities] = await Promise.all([
        prisma.client.findMany({ select: { id: true, name: true } }),
        prisma.commessa.findMany({
            select: { id: true, clientId: true, clientName: true, billable: true, needsReview: true },
        }),
        prisma.ticketTimeEntry.findMany({
            orderBy: { createdAt: 'asc' },
            include: { ticket: { select: { id: true, title: true, commessaId: true } } },
        }),
        prisma.timesheetEntry.findMany({
            select: {
                userId: true,
                commessaId: true,
                ticketId: true,
                date: true,
                hours: true,
                billable: true,
            },
        }),
        prisma.activity.findMany({
            where: { legacyTimeEntryId: { not: null } },
            select: { legacyTimeEntryId: true, needsReview: true },
        }),
    ]);

    const validClientIds = new Set(clients.map(client => client.id));
    const clientsByName = new Map<string, string[]>();
    clients.forEach(client => {
        const key = normalizeName(client.name);
        clientsByName.set(key, [...(clientsByName.get(key) || []), client.id]);
    });

    const historicalBillableByCommessa = new Map<string, Set<boolean>>();
    timesheets.forEach(entry => {
        if (!entry.commessaId) return;
        const values = historicalBillableByCommessa.get(entry.commessaId) || new Set<boolean>();
        values.add(entry.billable);
        historicalBillableByCommessa.set(entry.commessaId, values);
    });
    legacyEntries.forEach(entry => {
        const commessaId = entry.ticket?.commessaId;
        if (!commessaId) return;
        const values = historicalBillableByCommessa.get(commessaId) || new Set<boolean>();
        values.add(entry.billable);
        historicalBillableByCommessa.set(commessaId, values);
    });

    const resolvedCommesse = new Map<string, { clientId: string | null; needsReview: boolean }>();
    const commessaUpdates = commesse.map(commessa => {
        const matches = clientsByName.get(normalizeName(commessa.clientName)) || [];
        const validExistingClientId = commessa.clientId && validClientIds.has(commessa.clientId)
            ? commessa.clientId
            : null;
        const clientId = validExistingClientId || (matches.length === 1 ? matches[0] : null);
        const needsReview = !clientId;
        const historicalValues = historicalBillableByCommessa.get(commessa.id);
        const billable = historicalValues?.size === 1
            ? [...historicalValues][0]
            : true;
        resolvedCommesse.set(commessa.id, { clientId, needsReview });
        return { id: commessa.id, clientId, needsReview, billable };
    });

    if (apply) {
        for (const batch of chunks(commessaUpdates, 100)) {
            await prisma.$transaction(batch.map(item => prisma.commessa.update({
                where: { id: item.id },
                data: {
                    clientId: item.clientId,
                    needsReview: item.needsReview,
                    billable: item.billable,
                },
            })));
        }
    }

    const existingByLegacyId = new Map(
        existingActivities
            .filter(item => item.legacyTimeEntryId)
            .map(item => [item.legacyTimeEntryId as string, item.needsReview])
    );
    const outcomes: MigrationOutcome[] = [];
    const pending: Array<{ legacyId: string; needsReview: boolean; data: Prisma.ActivityCreateInput }> = [];

    for (const legacy of legacyEntries) {
        const existingNeedsReview = existingByLegacyId.get(legacy.id);
        if (existingNeedsReview !== undefined) {
            outcomes.push({ outcome: 'skipped', needsReview: existingNeedsReview });
            continue;
        }

        try {
            const timesheetCandidates = timesheets
                .filter(entry => matchesLegacyTimesheet({
                    ticketId: legacy.ticketId,
                    userId: legacy.userId,
                    startTime: legacy.startTime,
                    hours: Number(legacy.hours),
                }, {
                    ticketId: entry.ticketId,
                    userId: entry.userId,
                    date: entry.date,
                    hours: Number(entry.hours),
                }))
                .map(entry => entry.commessaId)
                .filter((commessaId): commessaId is string => commessaId !== null);
            const resolution = chooseLegacyCommessa({
                ticketCommessaId: legacy.ticket?.commessaId ?? null,
                timesheetCommessaIds: timesheetCandidates,
            });
            const commessaNeedsReview = resolution.commessaId
                ? resolvedCommesse.get(resolution.commessaId)?.needsReview ?? true
                : true;
            const draft = mapLegacyTimeEntry({
                id: legacy.id,
                ticketTitle: legacy.ticket?.title ?? null,
                description: legacy.description,
                startAt: legacy.startTime,
                endAt: legacy.endTime,
                hours: Number(legacy.hours),
                commessaId: resolution.commessaId,
                commessaNeedsReview: resolution.needsReview || commessaNeedsReview,
            });
            pending.push({
                legacyId: legacy.id,
                needsReview: draft.needsReview,
                data: {
                    creator: { connect: { id: legacy.userId } },
                    commessa: resolution.commessaId ? { connect: { id: resolution.commessaId } } : undefined,
                    ticket: legacy.ticketId ? { connect: { id: legacy.ticketId } } : undefined,
                    title: draft.title,
                    description: legacy.description,
                    startAt: draft.startAt,
                    endAt: draft.endAt,
                    durationMinutes: draft.durationMinutes,
                    travel: false,
                    status: 'closed',
                    needsReview: draft.needsReview,
                    legacyTimeEntryId: legacy.id,
                },
            });
        } catch (error) {
            outcomes.push({
                outcome: 'failed',
                needsReview: true,
                legacyId: legacy.id,
                message: error instanceof Error ? error.message : 'Errore sconosciuto',
            });
        }
    }

    if (!apply) {
        pending.forEach(item => outcomes.push({ outcome: 'created', needsReview: item.needsReview }));
        return summarizeMigration(outcomes);
    }

    for (const batch of chunks(pending, 100)) {
        try {
            await prisma.$transaction(batch.map(item => prisma.activity.create({ data: item.data })));
            batch.forEach(item => outcomes.push({ outcome: 'created', needsReview: item.needsReview }));
        } catch {
            // Isola gli errori del batch senza perdere le righe valide.
            for (const item of batch) {
                try {
                    await prisma.activity.create({ data: item.data });
                    outcomes.push({ outcome: 'created', needsReview: item.needsReview });
                } catch (error) {
                    const alreadyMigrated = await prisma.activity.findUnique({
                        where: { legacyTimeEntryId: item.legacyId },
                        select: { needsReview: true },
                    });
                    if (alreadyMigrated) {
                        outcomes.push({ outcome: 'skipped', needsReview: alreadyMigrated.needsReview });
                    } else {
                        outcomes.push({
                            outcome: 'failed',
                            needsReview: true,
                            legacyId: item.legacyId,
                            message: error instanceof Error ? error.message : 'Errore sconosciuto',
                        });
                    }
                }
            }
        }
    }

    const ticketTotals = await prisma.activity.groupBy({
        by: ['ticketId'],
        where: { ticketId: { not: null } },
        _sum: { durationMinutes: true },
    });
    for (const batch of chunks(ticketTotals, 100)) {
        await prisma.$transaction(batch.map(total => prisma.ticket.update({
            where: { id: total.ticketId! },
            data: { actualHours: (total._sum.durationMinutes ?? 0) / 60 },
        })));
    }

    return summarizeMigration(outcomes);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    const apply = process.argv.includes('--apply');
    migrateActivities({ apply })
        .then(summary => console.log(JSON.stringify(summary, null, 2)))
        .catch(error => {
            console.error(error);
            process.exitCode = 1;
        });
}
