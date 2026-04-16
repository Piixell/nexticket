'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import TopBar from '@/components/layout/topbar';
import { useApp } from '@/lib/context';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
    ChartContainer,
    ChartTooltip,
    ChartTooltipContent,
    type ChartConfig,
} from '@/components/ui/chart';
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    ResponsiveContainer,
    RadialBarChart,
    RadialBar,
    PolarAngleAxis,
} from 'recharts';
import {
    ArrowUp,
    ArrowDown,
    CheckCircle2,
    AlertTriangle,
    Clock,
    Ticket,
    Users,
    Loader2,
    Timer,
    Zap,
} from 'lucide-react';
import {
    getDashboardData,
    type DashboardData,
} from '@/lib/api';

// Efficiency Metric Card Component
function EfficiencyCard({
    title,
    value,
    trend,
    trendValue,
    trendLabel,
    icon: Icon,
    iconColor,
    highlight = false,
}: {
    title: string;
    value: string;
    trend: 'up' | 'down' | 'neutral';
    trendValue: string;
    trendLabel: string;
    icon: React.ElementType;
    iconColor: string;
    highlight?: boolean;
}) {
    return (
        <Card className={`transition-all ${highlight ? 'border-teal-500/50 bg-teal-500/10' : ''}`}>
            <CardContent className="p-5">
                <div className="flex items-start justify-between mb-3">
                    <div className={`p-2 rounded-lg ${iconColor}`}>
                        <Icon className="h-5 w-5 text-white" />
                    </div>
                    {highlight && (
                        <CheckCircle2 className="h-6 w-6 text-emerald-500" />
                    )}
                </div>
                <div className="space-y-1">
                    <p className="text-4xl font-bold text-foreground">{value}</p>
                    <p className="text-sm text-muted-foreground">{title}</p>
                    <div className="flex items-center gap-1.5 mt-2">
                        {trend === 'up' ? (
                            <ArrowUp className="h-3.5 w-3.5 text-emerald-500" />
                        ) : trend === 'down' ? (
                            <ArrowDown className="h-3.5 w-3.5 text-red-500" />
                        ) : null}
                        <span className={`text-sm font-medium ${trend === 'up' ? 'text-emerald-500' : trend === 'down' ? 'text-red-500' : 'text-muted-foreground'}`}>
                            {trendValue}
                        </span>
                        <span className="text-sm text-muted-foreground">{trendLabel}</span>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}

// SLA Card Component
function SLACard({ percentage, trend }: { percentage: number; trend: number }) {
    const isWarning = percentage < 80;
    return (
        <Card className={`relative ${isWarning ? 'border-red-500/50' : ''}`}>
            {isWarning && (
                <div className="absolute -top-2 -right-2 p-1.5 bg-red-500 rounded-full">
                    <AlertTriangle className="h-4 w-4 text-white" />
                </div>
            )}
            <CardContent className="p-5">
                <div className="text-center">
                    <p className="text-5xl font-bold text-foreground">{percentage}%</p>
                    <p className="text-sm text-muted-foreground mt-1">SLA raggiunti</p>
                    <div className="flex items-center justify-center gap-1 mt-3">
                        {trend >= 0 ? (
                            <ArrowUp className="h-4 w-4 text-emerald-500" />
                        ) : (
                            <ArrowDown className="h-4 w-4 text-red-500" />
                        )}
                        <span className={`font-medium ${trend >= 0 ? 'text-emerald-500' : 'text-red-500'}`}>
                            {Math.abs(trend)}%
                        </span>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}

// CSAT Gauge Component
function CSATGauge({ percentage }: { percentage: number }) {
    const data = [
        {
            name: 'CSAT',
            value: percentage,
            fill: percentage >= 80 ? '#10b981' : percentage >= 60 ? '#f59e0b' : '#ef4444',
        },
    ];

    return (
        <Card>
            <CardContent className="p-5">
                <p className="text-sm text-muted-foreground mb-2">CSAT</p>
                <div className="relative h-32">
                    <ChartContainer config={{}} className="h-full w-full">
                        <RadialBarChart
                            cx="50%"
                            cy="85%"
                            startAngle={180}
                            endAngle={0}
                            innerRadius="70%"
                            outerRadius="100%"
                            data={data}
                        >
                            <PolarAngleAxis
                                type="number"
                                domain={[0, 100]}
                                tick={false}
                            />
                            <RadialBar
                                dataKey="value"
                                cornerRadius={10}
                                fill={data[0].fill}
                            />
                        </RadialBarChart>
                    </ChartContainer>
                    <div className="absolute inset-0 flex flex-col items-center justify-end pb-2">
                        <span className="text-3xl font-bold text-foreground">{percentage}%</span>
                    </div>
                </div>
                <div className="flex justify-between text-xs text-muted-foreground mt-2">
                    <span>0%</span>
                    <span>100%</span>
                </div>
            </CardContent>
        </Card>
    );
}

// Top Solvers Item Component
function TopSolverItem({
    rank,
    name,
    ticketsSolved,
    isTop,
}: {
    rank: number;
    name: string;
    ticketsSolved: number;
    isTop: boolean;
}) {
    return (
        <div className={`flex items-center justify-between py-2 ${rank < 7 ? 'border-b border-border' : ''}`}>
            <div className="flex items-center gap-3">
                <span className={`text-sm ${isTop ? 'text-foreground font-medium' : 'text-muted-foreground'}`}>
                    {name}
                </span>
            </div>
            <span className={`text-sm ${isTop ? 'text-foreground font-medium' : 'text-muted-foreground'}`}>
                {ticketsSolved}
            </span>
        </div>
    );
}

export default function DashboardPage() {
    const { user } = useApp();
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);

    const loadData = useCallback(async () => {
        try {
            setLoading(true);
            const data = await getDashboardData();
            setDashboardData(data);
        } catch (err) {
            console.error('Error loading dashboard data:', err);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (user) {
            // Redirect non-admin/non-manager users away from dashboard
            if (user.role !== 'admin' && user.role !== 'manager') {
                router.push('/tickets');
                return;
            }
            loadData();
        }
    }, [user, loadData, router]);

    if (!user || loading) {
        return (
            <div>
                <TopBar title="Dashboard" />
                <div className="flex items-center justify-center h-[60vh]">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                </div>
            </div>
        );
    }

    const chartConfig: ChartConfig = {
        received: {
            label: "Ticket ricevuti",
            color: "#22d3ee",
        },
        solved: {
            label: "Ticket risolti",
            color: "#facc15",
        },
    };

    return (
        <div>
            <TopBar title="Dashboard" />

            <div className="p-6 space-y-6 animate-fade-in">
                {/* Efficiency last week Section */}
                <div className="space-y-4">
                    <h2 className="text-lg font-semibold text-foreground">Efficienza ultima settimana</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        <EfficiencyCard
                            title="Tempo prima risposta"
                            value={dashboardData?.efficiency.firstReplyTime.value || '0h'}
                            trend={dashboardData?.efficiency.firstReplyTime.trend || 'neutral'}
                            trendValue={dashboardData?.efficiency.firstReplyTime.trendValue || '0m'}
                            trendLabel="vs settimana precedente"
                            icon={Clock}
                            iconColor="bg-blue-600"
                        />
                        <EfficiencyCard
                            title="Tempo risoluzione"
                            value={dashboardData?.efficiency.resolutionTime.value || '0h'}
                            trend={dashboardData?.efficiency.resolutionTime.trend || 'neutral'}
                            trendValue={dashboardData?.efficiency.resolutionTime.trendValue || '0m'}
                            trendLabel="vs settimana precedente"
                            icon={Timer}
                            iconColor="bg-purple-600"
                        />
                        <EfficiencyCard
                            title="Tasso one-touch"
                            value={dashboardData?.efficiency.oneTouchRate.value || '0%'}
                            trend={dashboardData?.efficiency.oneTouchRate.trend || 'neutral'}
                            trendValue={dashboardData?.efficiency.oneTouchRate.trendValue || '0%'}
                            trendLabel="vs settimana precedente"
                            icon={Zap}
                            iconColor="bg-teal-600"
                            highlight={true}
                        />
                        <EfficiencyCard
                            title="Tempo attesa medio"
                            value={dashboardData?.efficiency.waitTime.value || '0h'}
                            trend={dashboardData?.efficiency.waitTime.trend || 'neutral'}
                            trendValue={dashboardData?.efficiency.waitTime.trendValue || '0m'}
                            trendLabel="vs settimana precedente"
                            icon={Ticket}
                            iconColor="bg-indigo-600"
                        />
                    </div>
                </div>

                {/* Tickets last week Section */}
                <div className="space-y-4">
                    <h2 className="text-lg font-semibold text-foreground">Ticket ultima settimana</h2>
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        {/* Bar Chart */}
                        <Card className="lg:col-span-2">
                            <CardContent className="p-5">
                                <ChartContainer config={chartConfig} className="h-[300px] w-full">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart
                                            data={dashboardData?.ticketChartData || []}
                                            margin={{ top: 20, right: 30, left: 0, bottom: 5 }}
                                        >
                                            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                                            <XAxis
                                                dataKey="day"
                                                tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                                                axisLine={{ stroke: 'hsl(var(--border))' }}
                                            />
                                            <YAxis
                                                tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                                                axisLine={{ stroke: 'hsl(var(--border))' }}
                                            />
                                            <ChartTooltip
                                                content={<ChartTooltipContent />}
                                            />
                                            <Bar
                                                dataKey="received"
                                                fill="#22d3ee"
                                                radius={[4, 4, 0, 0]}
                                                name="received"
                                            />
                                            <Bar
                                                dataKey="solved"
                                                fill="#facc15"
                                                radius={[4, 4, 0, 0]}
                                                name="solved"
                                            />
                                        </BarChart>
                                    </ResponsiveContainer>
                                </ChartContainer>
                                <div className="flex items-center justify-center gap-6 mt-4">
                                    <div className="flex items-center gap-2">
                                        <div className="w-3 h-3 rounded-sm bg-cyan-400" />
                                        <span className="text-sm text-muted-foreground">Ticket ricevuti</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <div className="w-3 h-3 rounded-sm bg-yellow-400" />
                                        <span className="text-sm text-muted-foreground">Ticket risolti</span>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Top ticket solvers */}
                        <Card>
                            <CardHeader className="pb-3">
                                <CardTitle className="text-base text-foreground">Top risolutori ticket</CardTitle>
                            </CardHeader>
                            <CardContent className="pt-0">
                                <div className="space-y-0">
                                    {(dashboardData?.topSolvers || []).length > 0 ? (
                                        dashboardData?.topSolvers.map((solver, index) => (
                                            <TopSolverItem
                                                key={solver.name}
                                                rank={index + 1}
                                                name={solver.name}
                                                ticketsSolved={solver.tickets}
                                                isTop={index < 5}
                                            />
                                        ))
                                    ) : (
                                        <p className="text-sm text-muted-foreground text-center py-4">
                                            Nessun dato disponibile
                                        </p>
                                    )}
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </div>

                {/* Right Sidebar Cards - SLA & CSAT */}
                <div className="flex justify-end">
                    <div className="w-full lg:w-80 space-y-4">
                        <SLACard
                            percentage={dashboardData?.sla.percentage || 0}
                            trend={dashboardData?.sla.trend || 0}
                        />
                        <CSATGauge percentage={dashboardData?.csat.percentage || 0} />
                    </div>
                </div>
            </div>

            {/* Footer Bar */}
            <div className="fixed bottom-0 left-0 right-0 bg-background/95 backdrop-blur border-t border-border px-6 py-3">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-emerald-600 flex items-center justify-center">
                            <span className="text-white font-bold text-sm">T</span>
                        </div>
                        <span className="text-foreground font-medium">Tier 1 support ultima settimana</span>
                    </div>
                    <span className="text-muted-foreground text-sm">
                        {new Date().toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                </div>
            </div>
        </div>
    );
}