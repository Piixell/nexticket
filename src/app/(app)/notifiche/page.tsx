'use client';

import React, { useState, useMemo } from 'react';
import TopBar from '@/components/layout/topbar';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import {
    Bell,
    CheckCheck,
    Ticket,
    AlertTriangle,
    Calendar,
    CheckCircle2,
    XCircle,
    MessageSquare,
    Clock,
    Trash2,
    Search,
    Filter,
    Inbox,
    BellOff,
    Sparkles,
    ArrowUpRight,
    MailOpen,
    X,
} from 'lucide-react';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
    DropdownMenuSeparator,
    DropdownMenuLabel,
} from '@/components/ui/dropdown-menu';
import { useApp } from '@/lib/context';
import { useRouter } from 'next/navigation';
import { formatDistanceToNow, format, isToday, isYesterday, isThisWeek } from 'date-fns';
import { it } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import type { AppNotification } from '@/lib/api';

// ──────────────────────────────────────────────────────────────
// Configuration
// ──────────────────────────────────────────────────────────────

const notificationConfig: Record<string, {
    icon: React.ReactNode;
    color: string;
    bgColor: string;
    ringColor: string;
    label: string;
}> = {
    ticket_assigned: {
        icon: <Ticket className="h-4 w-4" />,
        color: 'text-blue-500',
        bgColor: 'bg-blue-500/10',
        ringColor: 'ring-blue-500/20',
        label: 'Ticket assegnato',
    },
    ticket_updated: {
        icon: <Ticket className="h-4 w-4" />,
        color: 'text-emerald-500',
        bgColor: 'bg-emerald-500/10',
        ringColor: 'ring-emerald-500/20',
        label: 'Ticket aggiornato',
    },
    leave_requested: {
        icon: <Calendar className="h-4 w-4" />,
        color: 'text-amber-500',
        bgColor: 'bg-amber-500/10',
        ringColor: 'ring-amber-500/20',
        label: 'Ferie richieste',
    },
    leave_approved: {
        icon: <CheckCircle2 className="h-4 w-4" />,
        color: 'text-emerald-500',
        bgColor: 'bg-emerald-500/10',
        ringColor: 'ring-emerald-500/20',
        label: 'Ferie approvate',
    },
    leave_rejected: {
        icon: <XCircle className="h-4 w-4" />,
        color: 'text-red-500',
        bgColor: 'bg-red-500/10',
        ringColor: 'ring-red-500/20',
        label: 'Ferie respinte',
    },
    budget_warning: {
        icon: <AlertTriangle className="h-4 w-4" />,
        color: 'text-amber-500',
        bgColor: 'bg-amber-500/10',
        ringColor: 'ring-amber-500/20',
        label: 'Avviso budget',
    },
    deadline_approaching: {
        icon: <Clock className="h-4 w-4" />,
        color: 'text-orange-500',
        bgColor: 'bg-orange-500/10',
        ringColor: 'ring-orange-500/20',
        label: 'Scadenza vicina',
    },
    comment_added: {
        icon: <MessageSquare className="h-4 w-4" />,
        color: 'text-purple-500',
        bgColor: 'bg-purple-500/10',
        ringColor: 'ring-purple-500/20',
        label: 'Commento aggiunto',
    },
};

const defaultConfig = {
    icon: <Bell className="h-4 w-4" />,
    color: 'text-muted-foreground',
    bgColor: 'bg-secondary',
    ringColor: 'ring-border',
    label: 'Notifica',
};

type TabFilter = 'all' | 'unread' | 'read';
type TypeFilter = string | null;

// ──────────────────────────────────────────────────────────────
// Helper: group notifications by date
// ──────────────────────────────────────────────────────────────

function groupByDate(notifications: AppNotification[]): { label: string; items: AppNotification[] }[] {
    const groups: Map<string, AppNotification[]> = new Map();

    notifications.forEach(n => {
        const date = new Date(n.createdAt);
        let label: string;

        if (isToday(date)) {
            label = 'Oggi';
        } else if (isYesterday(date)) {
            label = 'Ieri';
        } else if (isThisWeek(date, { weekStartsOn: 1 })) {
            label = 'Questa settimana';
        } else {
            label = format(date, 'MMMM yyyy', { locale: it });
            // Capitalize first letter
            label = label.charAt(0).toUpperCase() + label.slice(1);
        }

        if (!groups.has(label)) {
            groups.set(label, []);
        }
        groups.get(label)!.push(n);
    });

    return Array.from(groups.entries()).map(([label, items]) => ({ label, items }));
}

// ──────────────────────────────────────────────────────────────
// Notification Item Component
// ──────────────────────────────────────────────────────────────

function NotificationItem({
    notification,
    onRead,
    onDelete,
    onNavigate,
}: {
    notification: AppNotification;
    onRead: (id: string) => void;
    onDelete: (id: string) => void;
    onNavigate: (link: string) => void;
}) {
    const config = notificationConfig[notification.type] || defaultConfig;
    const timeAgo = formatDistanceToNow(new Date(notification.createdAt), {
        addSuffix: true,
        locale: it,
    });
    const fullDate = format(new Date(notification.createdAt), "d MMMM yyyy 'alle' HH:mm", { locale: it });

    return (
        <div
            className={cn(
                'flex items-start gap-4 px-5 py-4 transition-all duration-200 cursor-pointer group relative',
                !notification.read
                    ? 'bg-primary/[0.02] hover:bg-primary/[0.05]'
                    : 'hover:bg-muted/40 opacity-70 hover:opacity-100'
            )}
            onClick={() => {
                if (!notification.read) onRead(notification.id);
                if (notification.link) onNavigate(notification.link);
            }}
        >
            {/* Unread indicator */}
            {!notification.read && (
                <div className="absolute left-0 top-4 bottom-4 w-[3px] rounded-r-full bg-gradient-to-b from-primary to-primary/60" />
            )}

            {/* Icon */}
            <div className={cn(
                'p-2.5 rounded-xl flex-shrink-0 mt-0.5 ring-1 transition-transform duration-200 group-hover:scale-105',
                config.bgColor,
                config.ringColor,
                config.color
            )}>
                {config.icon}
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 mb-0.5">
                            <p className={cn(
                                'text-sm leading-tight',
                                !notification.read ? 'font-semibold' : 'font-medium'
                            )}>
                                {notification.title}
                            </p>
                            {!notification.read && (
                                <div className="w-2 h-2 rounded-full bg-primary flex-shrink-0 animate-pulse" />
                            )}
                        </div>
                        <p className="text-xs text-muted-foreground mt-1 leading-relaxed line-clamp-2">
                            {notification.message}
                        </p>
                        <div className="flex items-center gap-3 mt-2">
                            <Badge variant="secondary" className="h-5 text-[10px] font-medium px-2 gap-1">
                                {config.icon}
                                {(notificationConfig[notification.type] || defaultConfig).label}
                            </Badge>
                            <span className="text-[10px] text-muted-foreground/50" title={fullDate}>
                                {timeAgo}
                            </span>
                        </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-1 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity duration-150">
                        {notification.link && (
                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 text-muted-foreground/60 hover:text-primary"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onNavigate(notification.link!);
                                }}
                                title="Vai al link"
                            >
                                <ArrowUpRight className="h-3.5 w-3.5" />
                            </Button>
                        )}
                        {!notification.read && (
                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 text-muted-foreground/60 hover:text-primary"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onRead(notification.id);
                                }}
                                title="Segna come letta"
                            >
                                <MailOpen className="h-3.5 w-3.5" />
                            </Button>
                        )}
                        <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-muted-foreground/60 hover:text-destructive"
                            onClick={(e) => {
                                e.stopPropagation();
                                onDelete(notification.id);
                            }}
                            title="Elimina"
                        >
                            <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
}

// ──────────────────────────────────────────────────────────────
// KPI Cards
// ──────────────────────────────────────────────────────────────

function StatsCard({
    icon,
    label,
    value,
    color,
    bgColor,
}: {
    icon: React.ReactNode;
    label: string;
    value: number;
    color: string;
    bgColor: string;
}) {
    return (
        <div className="flex items-center gap-3 bg-card border border-border/50 rounded-xl px-4 py-3 hover:shadow-md transition-shadow">
            <div className={cn('p-2 rounded-lg', bgColor, color)}>
                {icon}
            </div>
            <div>
                <p className="text-2xl font-bold tracking-tight">{value}</p>
                <p className="text-[11px] text-muted-foreground font-medium">{label}</p>
            </div>
        </div>
    );
}

// ──────────────────────────────────────────────────────────────
// Main Page
// ──────────────────────────────────────────────────────────────

export default function NotifichePage() {
    const { notifications, unreadCount, markAsRead, markAllAsRead, deleteNotification, deleteAllRead } = useApp();
    const router = useRouter();
    const [tabFilter, setTabFilter] = useState<TabFilter>('all');
    const [typeFilter, setTypeFilter] = useState<TypeFilter>(null);
    const [searchQuery, setSearchQuery] = useState('');

    // Type counts for filter badges
    const typeCounts = useMemo(() => {
        const counts: Record<string, number> = {};
        notifications.forEach(n => {
            counts[n.type] = (counts[n.type] || 0) + 1;
        });
        return counts;
    }, [notifications]);

    // Filter notifications
    const filteredNotifications = useMemo(() => {
        let filtered = [...notifications];

        // Tab filter
        if (tabFilter === 'unread') {
            filtered = filtered.filter(n => !n.read);
        } else if (tabFilter === 'read') {
            filtered = filtered.filter(n => n.read);
        }

        // Type filter
        if (typeFilter) {
            filtered = filtered.filter(n => n.type === typeFilter);
        }

        // Search
        if (searchQuery.trim()) {
            const q = searchQuery.toLowerCase();
            filtered = filtered.filter(n =>
                n.title.toLowerCase().includes(q) ||
                n.message.toLowerCase().includes(q)
            );
        }

        // Sort by date desc
        filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

        return filtered;
    }, [notifications, tabFilter, typeFilter, searchQuery]);

    // Group filtered notifications by date
    const groupedNotifications = useMemo(() => groupByDate(filteredNotifications), [filteredNotifications]);

    const readCount = notifications.filter(n => n.read).length;
    const totalCount = notifications.length;

    const activeTypeFilters = Object.entries(notificationConfig)
        .filter(([key]) => typeCounts[key])
        .map(([key, config]) => ({
            key,
            label: config.label,
            count: typeCounts[key],
            icon: config.icon,
            color: config.color,
        }));

    // Tab definitions
    const tabs: { key: TabFilter; label: string; icon: React.ReactNode; count: number }[] = [
        { key: 'all', label: 'Tutte', icon: <Inbox className="h-4 w-4" />, count: totalCount },
        { key: 'unread', label: 'Non lette', icon: <Bell className="h-4 w-4" />, count: unreadCount },
        { key: 'read', label: 'Lette', icon: <MailOpen className="h-4 w-4" />, count: readCount },
    ];

    return (
        <div>
            <TopBar title="Notifiche" />

            <div className="p-6 space-y-6 animate-fade-in max-w-4xl mx-auto">
                {/* ── Header ── */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
                            <div className="p-2 rounded-xl bg-primary/10 text-primary">
                                <Bell className="h-5 w-5" />
                            </div>
                            Centro Notifiche
                        </h1>
                        <p className="text-sm text-muted-foreground mt-1">
                            Gestisci tutte le tue notifiche in un unico posto
                        </p>
                    </div>

                    {/* Bulk Actions */}
                    <div className="flex items-center gap-2">
                        {unreadCount > 0 && (
                            <Button
                                variant="outline"
                                size="sm"
                                className="gap-2 text-xs h-8"
                                onClick={markAllAsRead}
                            >
                                <CheckCheck className="h-3.5 w-3.5" />
                                Segna tutte lette
                            </Button>
                        )}
                        {readCount > 0 && (
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="outline" size="sm" className="gap-2 text-xs h-8">
                                        <Trash2 className="h-3.5 w-3.5" />
                                        Pulisci
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                    <DropdownMenuLabel className="text-xs">Elimina notifiche</DropdownMenuLabel>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem
                                        className="text-xs text-destructive focus:text-destructive gap-2"
                                        onClick={deleteAllRead}
                                    >
                                        <Trash2 className="h-3.5 w-3.5" />
                                        Elimina tutte le lette ({readCount})
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        )}
                    </div>
                </div>

                {/* ── KPI Cards ── */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <StatsCard
                        icon={<Inbox className="h-4 w-4" />}
                        label="Totale"
                        value={totalCount}
                        color="text-blue-500"
                        bgColor="bg-blue-500/10"
                    />
                    <StatsCard
                        icon={<Bell className="h-4 w-4" />}
                        label="Non lette"
                        value={unreadCount}
                        color="text-amber-500"
                        bgColor="bg-amber-500/10"
                    />
                    <StatsCard
                        icon={<MailOpen className="h-4 w-4" />}
                        label="Lette"
                        value={readCount}
                        color="text-emerald-500"
                        bgColor="bg-emerald-500/10"
                    />
                    <StatsCard
                        icon={<Sparkles className="h-4 w-4" />}
                        label="Tipi diversi"
                        value={activeTypeFilters.length}
                        color="text-purple-500"
                        bgColor="bg-purple-500/10"
                    />
                </div>

                {/* ── Tabs + Filters ── */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    {/* Tabs */}
                    <div className="flex items-center gap-1 bg-muted/50 rounded-lg p-1">
                        {tabs.map(tab => (
                            <button
                                key={tab.key}
                                onClick={() => setTabFilter(tab.key)}
                                className={cn(
                                    'flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all duration-200',
                                    tabFilter === tab.key
                                        ? 'bg-background text-foreground shadow-sm'
                                        : 'text-muted-foreground hover:text-foreground'
                                )}
                            >
                                {tab.icon}
                                {tab.label}
                                <Badge
                                    variant="secondary"
                                    className={cn(
                                        'h-4 min-w-4 text-[9px] px-1 font-bold',
                                        tabFilter === tab.key
                                            ? 'bg-primary/10 text-primary'
                                            : 'bg-muted-foreground/10'
                                    )}
                                >
                                    {tab.count}
                                </Badge>
                            </button>
                        ))}
                    </div>

                    {/* Search + Filter */}
                    <div className="flex items-center gap-2 w-full sm:w-auto">
                        <div className="relative flex-1 sm:w-56">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                            <Input
                                value={searchQuery}
                                onChange={e => setSearchQuery(e.target.value)}
                                placeholder="Cerca nelle notifiche..."
                                className="h-8 pl-9 pr-8 text-xs bg-muted/30"
                            />
                            {searchQuery && (
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="absolute right-0 top-0 h-8 w-7"
                                    onClick={() => setSearchQuery('')}
                                >
                                    <X className="h-3 w-3" />
                                </Button>
                            )}
                        </div>
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button
                                    variant={typeFilter ? 'default' : 'outline'}
                                    size="sm"
                                    className="h-8 gap-1.5 text-xs"
                                >
                                    <Filter className="h-3.5 w-3.5" />
                                    {typeFilter
                                        ? (notificationConfig[typeFilter]?.label || 'Filtro')
                                        : 'Tipo'}
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-56">
                                <DropdownMenuLabel className="text-xs">Filtra per tipo</DropdownMenuLabel>
                                <DropdownMenuSeparator />
                                {typeFilter && (
                                    <>
                                        <DropdownMenuItem
                                            className="text-xs gap-2"
                                            onClick={() => setTypeFilter(null)}
                                        >
                                            <X className="h-3.5 w-3.5" />
                                            Rimuovi filtro
                                        </DropdownMenuItem>
                                        <DropdownMenuSeparator />
                                    </>
                                )}
                                {activeTypeFilters.map(filter => (
                                    <DropdownMenuItem
                                        key={filter.key}
                                        className={cn(
                                            'text-xs gap-2',
                                            typeFilter === filter.key && 'bg-primary/5'
                                        )}
                                        onClick={() => setTypeFilter(filter.key === typeFilter ? null : filter.key)}
                                    >
                                        <span className={filter.color}>{filter.icon}</span>
                                        <span className="flex-1">{filter.label}</span>
                                        <Badge variant="secondary" className="h-4 text-[9px] px-1.5">
                                            {filter.count}
                                        </Badge>
                                    </DropdownMenuItem>
                                ))}
                                {activeTypeFilters.length === 0 && (
                                    <div className="text-xs text-muted-foreground text-center py-3">
                                        Nessun tipo disponibile
                                    </div>
                                )}
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                </div>

                {/* Active filters display */}
                {(typeFilter || searchQuery) && (
                    <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs text-muted-foreground">Filtri attivi:</span>
                        {typeFilter && (
                            <Badge
                                variant="secondary"
                                className="gap-1.5 cursor-pointer hover:bg-destructive/10 transition-colors"
                                onClick={() => setTypeFilter(null)}
                            >
                                <span className={notificationConfig[typeFilter]?.color}>
                                    {notificationConfig[typeFilter]?.icon}
                                </span>
                                {notificationConfig[typeFilter]?.label}
                                <X className="h-3 w-3 text-muted-foreground" />
                            </Badge>
                        )}
                        {searchQuery && (
                            <Badge
                                variant="secondary"
                                className="gap-1.5 cursor-pointer hover:bg-destructive/10 transition-colors"
                                onClick={() => setSearchQuery('')}
                            >
                                <Search className="h-3 w-3" />
                                &quot;{searchQuery}&quot;
                                <X className="h-3 w-3 text-muted-foreground" />
                            </Badge>
                        )}
                        <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 text-[10px] text-muted-foreground"
                            onClick={() => {
                                setTypeFilter(null);
                                setSearchQuery('');
                            }}
                        >
                            Cancella tutto
                        </Button>
                    </div>
                )}

                {/* ── Notification List ── */}
                {filteredNotifications.length > 0 ? (
                    <div className="space-y-6">
                        {groupedNotifications.map(group => (
                            <div key={group.label} className="space-y-2">
                                {/* Date group header */}
                                <div className="flex items-center gap-3 px-1">
                                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">
                                        {group.label}
                                    </p>
                                    <Separator className="flex-1" />
                                    <Badge variant="secondary" className="h-4 text-[9px] px-1.5">
                                        {group.items.length}
                                    </Badge>
                                </div>

                                {/* Cards */}
                                <Card className="overflow-hidden border-border/50 shadow-sm hover:shadow-md transition-shadow">
                                    <CardContent className="p-0 divide-y divide-border/50">
                                        {group.items.map(notification => (
                                            <NotificationItem
                                                key={notification.id}
                                                notification={notification}
                                                onRead={markAsRead}
                                                onDelete={deleteNotification}
                                                onNavigate={(link) => router.push(link)}
                                            />
                                        ))}
                                    </CardContent>
                                </Card>
                            </div>
                        ))}
                    </div>
                ) : (
                    /* Empty state */
                    <Card className="border-dashed border-2 border-border/50">
                        <CardContent className="p-16 text-center">
                            <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center mx-auto mb-4">
                                {searchQuery || typeFilter ? (
                                    <BellOff className="h-7 w-7 text-muted-foreground/30" />
                                ) : tabFilter === 'unread' ? (
                                    <Sparkles className="h-7 w-7 text-emerald-500/40" />
                                ) : (
                                    <Bell className="h-7 w-7 text-muted-foreground/30" />
                                )}
                            </div>
                            <h3 className="text-base font-semibold mb-1">
                                {searchQuery || typeFilter
                                    ? 'Nessun risultato'
                                    : tabFilter === 'unread'
                                        ? 'Tutto letto!'
                                        : 'Nessuna notifica'
                                }
                            </h3>
                            <p className="text-sm text-muted-foreground max-w-sm mx-auto">
                                {searchQuery || typeFilter
                                    ? 'Prova a modificare i filtri o la ricerca per trovare quello che cerchi.'
                                    : tabFilter === 'unread'
                                        ? 'Sei in pari con tutte le notifiche. Ottimo lavoro! 🎉'
                                        : 'Le notifiche appariranno qui quando ci saranno aggiornamenti sui tuoi ticket, commesse e altro.'
                                }
                            </p>
                            {(searchQuery || typeFilter) && (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="mt-4 gap-2"
                                    onClick={() => {
                                        setSearchQuery('');
                                        setTypeFilter(null);
                                    }}
                                >
                                    <X className="h-3.5 w-3.5" />
                                    Cancella filtri
                                </Button>
                            )}
                        </CardContent>
                    </Card>
                )}

                {/* Footer info */}
                {filteredNotifications.length > 0 && (
                    <p className="text-center text-[11px] text-muted-foreground/50 pb-4">
                        {filteredNotifications.length} notifiche visualizzate
                        {(typeFilter || searchQuery || tabFilter !== 'all') && ` su ${totalCount} totali`}
                    </p>
                )}
            </div>
        </div>
    );
}
