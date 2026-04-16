'use client';

import React, { useState, useMemo } from 'react';
import { useApp } from '@/lib/context';
import { useRouter } from 'next/navigation';
import {
    Bell,
    Search,
    Moon,
    Sun,
    X,
    CheckCheck,
    Ticket,
    AlertTriangle,
    Calendar,
    CheckCircle2,
    XCircle,
    MessageSquare,
    Clock,
    ArrowRight,
    Trash2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import { formatDistanceToNow } from 'date-fns';
import { it } from 'date-fns/locale';

const notificationConfig: Record<string, { icon: React.ReactNode; color: string; bgColor: string }> = {
    ticket_assigned: {
        icon: <Ticket className="h-4 w-4" />,
        color: 'text-blue-500',
        bgColor: 'bg-blue-500/10 ring-blue-500/20',
    },
    ticket_updated: {
        icon: <Ticket className="h-4 w-4" />,
        color: 'text-emerald-500',
        bgColor: 'bg-emerald-500/10 ring-emerald-500/20',
    },
    leave_requested: {
        icon: <Calendar className="h-4 w-4" />,
        color: 'text-amber-500',
        bgColor: 'bg-amber-500/10 ring-amber-500/20',
    },
    leave_approved: {
        icon: <CheckCircle2 className="h-4 w-4" />,
        color: 'text-emerald-500',
        bgColor: 'bg-emerald-500/10 ring-emerald-500/20',
    },
    leave_rejected: {
        icon: <XCircle className="h-4 w-4" />,
        color: 'text-red-500',
        bgColor: 'bg-red-500/10 ring-red-500/20',
    },
    budget_warning: {
        icon: <AlertTriangle className="h-4 w-4" />,
        color: 'text-amber-500',
        bgColor: 'bg-amber-500/10 ring-amber-500/20',
    },
    deadline_approaching: {
        icon: <Clock className="h-4 w-4" />,
        color: 'text-orange-500',
        bgColor: 'bg-orange-500/10 ring-orange-500/20',
    },
    comment_added: {
        icon: <MessageSquare className="h-4 w-4" />,
        color: 'text-purple-500',
        bgColor: 'bg-purple-500/10 ring-purple-500/20',
    },
};

const defaultConfig = {
    icon: <Bell className="h-4 w-4" />,
    color: 'text-muted-foreground',
    bgColor: 'bg-secondary ring-border',
};

export default function TopBar({ title }: { title: string }) {
    const { notifications, unreadCount, markAsRead, markAllAsRead, deleteNotification } = useApp();
    const router = useRouter();
    const [isDark, setIsDark] = useState(false);
    const [searchOpen, setSearchOpen] = useState(false);
    const [dropdownOpen, setDropdownOpen] = useState(false);

    const toggleTheme = () => {
        setIsDark(!isDark);
        document.documentElement.classList.toggle('dark');
    };

    // Get most recent notifications for dropdown (max 8)
    const recentNotifications = useMemo(() => {
        return [...notifications]
            .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
            .slice(0, 8);
    }, [notifications]);

    const handleNotificationClick = (notification: typeof notifications[0]) => {
        if (!notification.read) {
            markAsRead(notification.id);
        }
        if (notification.link) {
            setDropdownOpen(false);
            router.push(notification.link);
        }
    };

    const handleViewAll = () => {
        setDropdownOpen(false);
        router.push('/notifiche');
    };

    return (
        <header className="sticky top-0 z-30 h-16 bg-background/80 backdrop-blur-lg border-b border-border flex items-center justify-between px-6">
            <div className="flex items-center gap-4">
                <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
            </div>

            <div className="flex items-center gap-2">
                {/* Search */}
                <div className={cn(
                    'flex items-center transition-all duration-300 overflow-hidden',
                    searchOpen ? 'w-64' : 'w-10'
                )}>
                    {searchOpen ? (
                        <div className="relative w-full">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="Cerca ovunque..."
                                className="pl-9 pr-8 h-9 bg-secondary/50"
                                autoFocus
                                onBlur={() => setSearchOpen(false)}
                            />
                            <Button
                                variant="ghost"
                                size="icon"
                                className="absolute right-0 top-0 h-9 w-8"
                                onClick={() => setSearchOpen(false)}
                            >
                                <X className="h-3.5 w-3.5" />
                            </Button>
                        </div>
                    ) : (
                        <Button variant="ghost" size="icon" className="h-9 w-9" onClick={() => setSearchOpen(true)}>
                            <Search className="h-4 w-4" />
                        </Button>
                    )}
                </div>

                {/* Theme Toggle */}
                <Button variant="ghost" size="icon" className="h-9 w-9" onClick={toggleTheme}>
                    {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                </Button>

                {/* Notifications */}
                <DropdownMenu open={dropdownOpen} onOpenChange={setDropdownOpen}>
                    <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-9 w-9 relative group">
                            <Bell className={cn(
                                "h-4 w-4 transition-transform duration-200",
                                unreadCount > 0 && "group-hover:animate-wiggle"
                            )} />
                            {unreadCount > 0 && (
                                <span className="absolute -top-0.5 -right-0.5 h-[18px] min-w-[18px] rounded-full bg-gradient-to-r from-red-500 to-rose-500 flex items-center justify-center text-[10px] text-white font-bold px-1 shadow-lg shadow-red-500/30 animate-in zoom-in-50 duration-200">
                                    {unreadCount > 99 ? '99+' : unreadCount}
                                </span>
                            )}
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent
                        align="end"
                        className="w-[400px] p-0 rounded-xl shadow-2xl border-border/50 overflow-hidden"
                        sideOffset={8}
                    >
                        {/* Header */}
                        <div className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-primary/5 to-transparent">
                            <div className="flex items-center gap-2">
                                <h3 className="text-sm font-semibold">Notifiche</h3>
                                {unreadCount > 0 && (
                                    <Badge
                                        variant="secondary"
                                        className="h-5 text-[10px] bg-primary/10 text-primary border-0 font-bold"
                                    >
                                        {unreadCount} nuove
                                    </Badge>
                                )}
                            </div>
                            {unreadCount > 0 && (
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-7 text-[11px] text-muted-foreground hover:text-primary gap-1.5"
                                    onClick={(e) => {
                                        e.preventDefault();
                                        e.stopPropagation();
                                        markAllAsRead();
                                    }}
                                >
                                    <CheckCheck className="h-3 w-3" />
                                    Segna tutte lette
                                </Button>
                            )}
                        </div>

                        <Separator />

                        {/* Notification list */}
                        <ScrollArea className="max-h-[420px]">
                            {recentNotifications.length === 0 ? (
                                <div className="flex flex-col items-center justify-center py-12 px-4">
                                    <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-3">
                                        <Bell className="h-5 w-5 text-muted-foreground/40" />
                                    </div>
                                    <p className="text-sm font-medium text-muted-foreground">Nessuna notifica</p>
                                    <p className="text-[11px] text-muted-foreground/60 mt-0.5">Sei in pari con tutto!</p>
                                </div>
                            ) : (
                                <div className="py-1">
                                    {recentNotifications.map((notification, index) => {
                                        const config = notificationConfig[notification.type] || defaultConfig;
                                        const timeAgo = formatDistanceToNow(new Date(notification.createdAt), {
                                            addSuffix: true,
                                            locale: it,
                                        });

                                        return (
                                            <div key={notification.id}>
                                                <div
                                                    className={cn(
                                                        'flex items-start gap-3 px-4 py-3 cursor-pointer transition-all duration-150 group relative',
                                                        !notification.read
                                                            ? 'bg-primary/[0.03] hover:bg-primary/[0.06]'
                                                            : 'hover:bg-muted/50 opacity-75 hover:opacity-100'
                                                    )}
                                                    onClick={() => handleNotificationClick(notification)}
                                                >
                                                    {/* Unread indicator line */}
                                                    {!notification.read && (
                                                        <div className="absolute left-0 top-3 bottom-3 w-[3px] rounded-r-full bg-primary" />
                                                    )}

                                                    {/* Icon */}
                                                    <div className={cn(
                                                        'p-2 rounded-lg flex-shrink-0 mt-0.5 ring-1',
                                                        config.bgColor,
                                                        config.color
                                                    )}>
                                                        {config.icon}
                                                    </div>

                                                    {/* Content */}
                                                    <div className="flex-1 min-w-0">
                                                        <p className={cn(
                                                            'text-[13px] leading-snug',
                                                            !notification.read ? 'font-semibold' : 'font-medium'
                                                        )}>
                                                            {notification.title}
                                                        </p>
                                                        <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-2 leading-relaxed">
                                                            {notification.message}
                                                        </p>
                                                        <p className="text-[10px] text-muted-foreground/50 mt-1">
                                                            {timeAgo}
                                                        </p>
                                                    </div>

                                                    {/* Actions */}
                                                    <div className="flex items-center gap-1 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            className="h-6 w-6 text-muted-foreground/60 hover:text-destructive"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                deleteNotification(notification.id);
                                                            }}
                                                        >
                                                            <Trash2 className="h-3 w-3" />
                                                        </Button>
                                                    </div>

                                                    {/* Unread dot */}
                                                    {!notification.read && (
                                                        <div className="w-2 h-2 rounded-full bg-primary flex-shrink-0 mt-2 animate-pulse" />
                                                    )}
                                                </div>
                                                {index < recentNotifications.length - 1 && (
                                                    <Separator className="mx-4 opacity-50" />
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </ScrollArea>

                        {/* Footer */}
                        {notifications.length > 0 && (
                            <>
                                <Separator />
                                <button
                                    className="w-full flex items-center justify-center gap-2 py-2.5 text-[12px] font-medium text-primary hover:bg-primary/5 transition-colors"
                                    onClick={handleViewAll}
                                >
                                    Vedi tutte le notifiche
                                    <ArrowRight className="h-3 w-3" />
                                </button>
                            </>
                        )}
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>
        </header>
    );
}
