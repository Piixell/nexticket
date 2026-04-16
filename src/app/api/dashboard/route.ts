import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { subDays, format, startOfDay, endOfDay, differenceInHours } from 'date-fns';

export async function GET() {
    try {
        const session = await auth();
        if (!session?.user) {
            return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
        }

        const now = new Date();
        const sevenDaysAgo = subDays(now, 7);
        const fourteenDaysAgo = subDays(now, 14);

        // Fetch all tickets
        const tickets = await prisma.ticket.findMany({
            where: {
                deletedAt: null,
            },
            include: {
                assignee: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                    },
                },
                timeEntries: {
                    select: {
                        id: true,
                        userId: true,
                        startTime: true,
                        hours: true,
                    },
                    orderBy: {
                        startTime: 'asc',
                    },
                },
                comments: {
                    select: {
                        id: true,
                        createdAt: true,
                    },
                    orderBy: {
                        createdAt: 'asc',
                    },
                },
            },
        });

        // Fetch time entries for last 7 days and previous 7 days
        const timeEntriesLast7Days = await prisma.ticketTimeEntry.findMany({
            where: {
                startTime: {
                    gte: sevenDaysAgo,
                },
            },
            include: {
                user: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                    },
                },
                ticket: {
                    select: {
                        id: true,
                        status: true,
                        createdAt: true,
                        updatedAt: true,
                        dueDate: true,
                    },
                },
            },
        });

        const timeEntriesPrevious7Days = await prisma.ticketTimeEntry.findMany({
            where: {
                startTime: {
                    gte: fourteenDaysAgo,
                    lt: sevenDaysAgo,
                },
            },
        });

        // Calculate ticket chart data (last 7 days)
        const ticketChartData = [];
        for (let i = 6; i >= 0; i--) {
            const day = subDays(now, i);
            const dayStart = startOfDay(day);
            const dayEnd = endOfDay(day);

            const received = tickets.filter(t => {
                const createdAt = new Date(t.createdAt);
                return createdAt >= dayStart && createdAt <= dayEnd;
            }).length;

            const solved = tickets.filter(t => {
                const updatedAt = new Date(t.updatedAt);
                return t.status === 'closed' && updatedAt >= dayStart && updatedAt <= dayEnd;
            }).length;

            ticketChartData.push({
                day: format(day, 'dd MMM'),
                received,
                solved,
            });
        }

        // Calculate efficiency metrics for last 7 days
        const ticketsLast7Days = tickets.filter(t => new Date(t.createdAt) >= sevenDaysAgo);
        const ticketsPrevious7Days = tickets.filter(t => {
            const createdAt = new Date(t.createdAt);
            return createdAt >= fourteenDaysAgo && createdAt < sevenDaysAgo;
        });

        // First reply time (average hours between ticket creation and first comment/activity)
        const firstReplyTimes = ticketsLast7Days
            .filter(t => t.comments.length > 0 || t.timeEntries.length > 0)
            .map(t => {
                const createdAt = new Date(t.createdAt);
                let firstReply: Date | null = null;

                if (t.comments.length > 0) {
                    firstReply = new Date(t.comments[0].createdAt);
                }
                if (t.timeEntries.length > 0) {
                    const firstEntry = new Date(t.timeEntries[0].startTime);
                    if (!firstReply || firstEntry < firstReply) {
                        firstReply = firstEntry;
                    }
                }

                return firstReply ? differenceInHours(firstReply, createdAt) : null;
            })
            .filter((h): h is number => h !== null);

        const avgFirstReplyTime = firstReplyTimes.length > 0
            ? firstReplyTimes.reduce((a, b) => a + b, 0) / firstReplyTimes.length
            : 0;

        // Previous period for comparison
        const prevFirstReplyTimes = ticketsPrevious7Days
            .filter(t => t.comments.length > 0 || t.timeEntries.length > 0)
            .map(t => {
                const createdAt = new Date(t.createdAt);
                let firstReply: Date | null = null;

                if (t.comments.length > 0) {
                    firstReply = new Date(t.comments[0].createdAt);
                }
                if (t.timeEntries.length > 0) {
                    const firstEntry = new Date(t.timeEntries[0].startTime);
                    if (!firstReply || firstEntry < firstReply) {
                        firstReply = firstEntry;
                    }
                }

                return firstReply ? differenceInHours(firstReply, createdAt) : null;
            })
            .filter((h): h is number => h !== null);

        const prevAvgFirstReplyTime = prevFirstReplyTimes.length > 0
            ? prevFirstReplyTimes.reduce((a, b) => a + b, 0) / prevFirstReplyTimes.length
            : 0;

        // Full resolution time (average hours from creation to closure)
        const closedTicketsLast7Days = ticketsLast7Days.filter(t => t.status === 'closed');
        const resolutionTimes = closedTicketsLast7Days.map(t =>
            differenceInHours(new Date(t.updatedAt), new Date(t.createdAt))
        );
        const avgResolutionTime = resolutionTimes.length > 0
            ? resolutionTimes.reduce((a, b) => a + b, 0) / resolutionTimes.length
            : 0;

        const prevClosedTickets = ticketsPrevious7Days.filter(t => t.status === 'closed');
        const prevResolutionTimes = prevClosedTickets.map(t =>
            differenceInHours(new Date(t.updatedAt), new Date(t.createdAt))
        );
        const prevAvgResolutionTime = prevResolutionTimes.length > 0
            ? prevResolutionTimes.reduce((a, b) => a + b, 0) / prevResolutionTimes.length
            : 0;

        // One touch ticket rate (tickets with only one time entry)
        const oneTouchTickets = ticketsLast7Days.filter(t => t.timeEntries.length === 1).length;
        const oneTouchRate = ticketsLast7Days.length > 0
            ? Math.round((oneTouchTickets / ticketsLast7Days.length) * 100)
            : 0;

        const prevOneTouchTickets = ticketsPrevious7Days.filter(t => t.timeEntries.length === 1).length;
        const prevOneTouchRate = ticketsPrevious7Days.length > 0
            ? Math.round((prevOneTouchTickets / ticketsPrevious7Days.length) * 100)
            : 0;

        // Average agent wait time (average time between ticket updates)
        const waitTimes: number[] = [];
        ticketsLast7Days.forEach(t => {
            if (t.timeEntries.length >= 2) {
                for (let i = 1; i < t.timeEntries.length; i++) {
                    const wait = differenceInHours(
                        new Date(t.timeEntries[i].startTime),
                        new Date(t.timeEntries[i - 1].startTime)
                    );
                    if (wait > 0 && wait < 168) { // Max 1 week wait
                        waitTimes.push(wait);
                    }
                }
            }
        });
        const avgWaitTime = waitTimes.length > 0
            ? waitTimes.reduce((a, b) => a + b, 0) / waitTimes.length
            : 0;

        const prevWaitTimes: number[] = [];
        ticketsPrevious7Days.forEach(t => {
            if (t.timeEntries.length >= 2) {
                for (let i = 1; i < t.timeEntries.length; i++) {
                    const wait = differenceInHours(
                        new Date(t.timeEntries[i].startTime),
                        new Date(t.timeEntries[i - 1].startTime)
                    );
                    if (wait > 0 && wait < 168) {
                        prevWaitTimes.push(wait);
                    }
                }
            }
        });
        const prevAvgWaitTime = prevWaitTimes.length > 0
            ? prevWaitTimes.reduce((a, b) => a + b, 0) / prevWaitTimes.length
            : 0;

        // Calculate trend (difference from previous period)
        const firstReplyTrend = avgFirstReplyTime - prevAvgFirstReplyTime;
        const resolutionTrend = avgResolutionTime - prevAvgResolutionTime;
        const oneTouchTrend = oneTouchRate - prevOneTouchRate;
        const waitTimeTrend = avgWaitTime - prevAvgWaitTime;

        // Top solvers (operators with most closed tickets in last 7 days)
        const solverCounts = new Map<string, { firstName: string; lastName: string; count: number }>();
        closedTicketsLast7Days.forEach(t => {
            if (t.assignee) {
                const key = t.assignee.id;
                const existing = solverCounts.get(key);
                if (existing) {
                    existing.count++;
                } else {
                    solverCounts.set(key, {
                        firstName: t.assignee.firstName,
                        lastName: t.assignee.lastName,
                        count: 1,
                    });
                }
            }
        });

        // Also count by time entries (who actually worked on closed tickets)
        timeEntriesLast7Days.forEach(entry => {
            if (entry.ticket?.status === 'closed') {
                const key = entry.user.id;
                const existing = solverCounts.get(key);
                if (existing) {
                    // Don't double count, already counted via assignee
                } else {
                    solverCounts.set(key, {
                        firstName: entry.user.firstName,
                        lastName: entry.user.lastName,
                        count: 1,
                    });
                }
            }
        });

        const topSolvers = Array.from(solverCounts.values())
            .sort((a, b) => b.count - a.count)
            .slice(0, 8)
            .map(s => ({
                name: `${s.firstName} ${s.lastName}`,
                tickets: s.count,
            }));

        // SLA calculation (% of tickets closed before due date)
        const ticketsWithDueDate = closedTicketsLast7Days.filter(t => t.dueDate);
        const slaCompliant = ticketsWithDueDate.filter(t =>
            new Date(t.updatedAt) <= new Date(t.dueDate!)
        ).length;
        const slaPercentage = ticketsWithDueDate.length > 0
            ? Math.round((slaCompliant / ticketsWithDueDate.length) * 100)
            : 100;

        const prevTicketsWithDueDate = prevClosedTickets.filter(t => t.dueDate);
        const prevSlaCompliant = prevTicketsWithDueDate.filter(t =>
            new Date(t.updatedAt) <= new Date(t.dueDate!)
        ).length;
        const prevSlaPercentage = prevTicketsWithDueDate.length > 0
            ? Math.round((prevSlaCompliant / prevTicketsWithDueDate.length) * 100)
            : 100;
        const slaTrend = slaPercentage - prevSlaPercentage;

        // CSAT (placeholder - not available in DB)
        const csatPercentage = 89;

        // Format helper
        function formatDuration(hours: number): string {
            const h = Math.floor(hours);
            const m = Math.round((hours - h) * 60);
            if (h === 0) return `${m}m`;
            if (m === 0) return `${h}h`;
            return `${h}h${m.toString().padStart(2, '0')}m`;
        }

        return NextResponse.json({
            ticketChartData,
            efficiency: {
                firstReplyTime: {
                    value: formatDuration(avgFirstReplyTime),
                    trend: firstReplyTrend <= 0 ? 'up' : 'down',
                    trendValue: formatDuration(Math.abs(firstReplyTrend)),
                },
                resolutionTime: {
                    value: formatDuration(avgResolutionTime),
                    trend: resolutionTrend <= 0 ? 'up' : 'down',
                    trendValue: formatDuration(Math.abs(resolutionTrend)),
                },
                oneTouchRate: {
                    value: `${oneTouchRate}%`,
                    trend: oneTouchTrend >= 0 ? 'up' : 'down',
                    trendValue: `${Math.abs(oneTouchTrend)}%`,
                },
                waitTime: {
                    value: formatDuration(avgWaitTime),
                    trend: waitTimeTrend <= 0 ? 'up' : 'down',
                    trendValue: formatDuration(Math.abs(waitTimeTrend)),
                },
            },
            topSolvers,
            sla: {
                percentage: slaPercentage,
                trend: slaTrend,
            },
            csat: {
                percentage: csatPercentage,
            },
        });
    } catch (error) {
        console.error('Error fetching dashboard data:', error);
        return NextResponse.json(
            { error: 'Failed to fetch dashboard data' },
            { status: 500 }
        );
    }
}