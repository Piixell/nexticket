'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import { useApp } from '@/lib/context';
import {
    LayoutDashboard,
    Briefcase,
    Ticket,
    Clock,
    CalendarDays,
    ClipboardList,
    BarChart3,
    Bell,
    Users,
    Building2,
    Settings,
    ChevronLeft,
    ChevronRight,
    LogOut,
    Zap,
    Package,
    Code2,
} from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
    TooltipProvider,
} from '@/components/ui/tooltip';
import { Separator } from '@/components/ui/separator';

const navItems = [
    { title: 'Dashboard', href: '/dashboard', icon: LayoutDashboard, roles: ['admin', 'manager'] },
    { title: 'Commesse', href: '/commesse', icon: Briefcase, roles: ['admin', 'manager', 'employee'] },
    { title: 'Tickets', href: '/tickets', icon: Ticket, roles: ['admin', 'manager', 'employee', 'client', 'client_admin'] },
    { title: 'Sviluppo', href: '/sviluppo', icon: Code2, roles: ['admin', 'manager', 'employee'] },
    { title: 'Timesheet', href: '/timesheet', icon: Clock, roles: ['admin', 'manager', 'employee'] },
    { title: 'Calendario', href: '/calendario', icon: CalendarDays, roles: ['admin', 'manager', 'employee'] },
    { title: 'Attività', href: '/attivita', icon: ClipboardList, roles: ['admin', 'manager', 'employee'] },
    { title: 'Report', href: '/report', icon: BarChart3, roles: ['admin', 'manager'] },
    { title: 'Notifiche', href: '/notifiche', icon: Bell, roles: ['admin', 'manager', 'employee', 'client', 'client_admin'] },
];

const adminItems = [
    { title: 'Clienti', href: '/clienti', icon: Building2, roles: ['admin', 'manager'] },
    { title: 'Prodotti', href: '/prodotti', icon: Package, roles: ['admin'] },
    { title: 'Utenti', href: '/utenti', icon: Users, roles: ['admin', 'client_admin'] },
    { title: 'Impostazioni', href: '/impostazioni', icon: Settings, roles: ['admin'] },
];

export default function AppSidebar() {
    const pathname = usePathname();
    const router = useRouter();
    const { user, unreadCount, sidebarOpen, setSidebarOpen, signOut } = useApp();

    if (!user) return null;

    const userRole = user.role;
    const filteredNav = navItems.filter(item => item.roles.includes(userRole));
    const filteredAdmin = adminItems.filter(item => item.roles.includes(userRole));

    const handleLogout = async () => {
        await signOut();
    };

    return (
        <TooltipProvider delayDuration={0}>
            <aside
                className={cn(
                    'fixed left-0 top-0 z-40 h-screen bg-sidebar text-sidebar-foreground border-r border-sidebar-border transition-all duration-300 ease-in-out flex flex-col',
                    sidebarOpen ? 'w-64' : 'w-[68px]'
                )}
            >
                {/* Logo */}
                <div className="flex items-center h-16 px-4 border-b border-sidebar-border">
                    <Link href={userRole === 'admin' || userRole === 'manager' ? '/dashboard' : '/tickets'} className="flex items-center gap-3 min-w-0">
                        <div className="flex-shrink-0 w-9 h-9 rounded-lg bg-sidebar-primary flex items-center justify-center">
                            <Zap className="h-5 w-5 text-sidebar-primary-foreground" />
                        </div>
                        {sidebarOpen && (
                            <div className="animate-fade-in">
                                <h1 className="text-lg font-bold tracking-tight text-sidebar-foreground">
                                    Nex<span className="text-sidebar-primary">Ticket</span>
                                </h1>
                            </div>
                        )}
                    </Link>
                </div>

                {/* Navigation */}
                <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
                    {sidebarOpen && (
                        <p className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-widest text-sidebar-foreground/40">
                            Menu principale
                        </p>
                    )}
                    {filteredNav.map((item) => {
                        const isActive = pathname === item.href || pathname?.startsWith(item.href + '/');
                        const Icon = item.icon;
                        const showBadge = item.href === '/notifiche' && unreadCount > 0;

                        const linkContent = (
                            <Link
                                key={item.href}
                                href={item.href}
                                className={cn(
                                    'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 group relative',
                                    isActive
                                        ? 'bg-sidebar-accent text-sidebar-accent-foreground shadow-sm'
                                        : 'text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground'
                                )}
                            >
                                {isActive && (
                                    <div className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-r-full bg-sidebar-primary" />
                                )}
                                <Icon className={cn('h-[18px] w-[18px] flex-shrink-0', isActive ? 'text-sidebar-primary' : '')} />
                                {sidebarOpen && (
                                    <span className="truncate">{item.title}</span>
                                )}
                                {showBadge && sidebarOpen && (
                                    <Badge variant="destructive" className="ml-auto h-5 min-w-5 flex items-center justify-center text-[10px] px-1.5">
                                        {unreadCount}
                                    </Badge>
                                )}
                                {showBadge && !sidebarOpen && (
                                    <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-red-500" />
                                )}
                            </Link>
                        );

                        if (!sidebarOpen) {
                            return (
                                <Tooltip key={item.href}>
                                    <TooltipTrigger asChild>{linkContent}</TooltipTrigger>
                                    <TooltipContent side="right" className="font-medium">
                                        {item.title}
                                        {showBadge && ` (${unreadCount})`}
                                    </TooltipContent>
                                </Tooltip>
                            );
                        }

                        return linkContent;
                    })}

                    {filteredAdmin.length > 0 && (
                        <>
                            <Separator className="my-3 bg-sidebar-border" />
                            {sidebarOpen && (
                                <p className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-widest text-sidebar-foreground/40">
                                    Amministrazione
                                </p>
                            )}
                            {filteredAdmin.map((item) => {
                                const isActive = pathname === item.href || pathname?.startsWith(item.href + '/');
                                const Icon = item.icon;

                                const linkContent = (
                                    <Link
                                        key={item.href}
                                        href={item.href}
                                        className={cn(
                                            'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200',
                                            isActive
                                                ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                                                : 'text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground'
                                        )}
                                    >
                                        <Icon className="h-[18px] w-[18px] flex-shrink-0" />
                                        {sidebarOpen && <span className="truncate">{item.title}</span>}
                                    </Link>
                                );

                                if (!sidebarOpen) {
                                    return (
                                        <Tooltip key={item.href}>
                                            <TooltipTrigger asChild>{linkContent}</TooltipTrigger>
                                            <TooltipContent side="right" className="font-medium">{item.title}</TooltipContent>
                                        </Tooltip>
                                    );
                                }

                                return linkContent;
                            })}
                        </>
                    )}
                </nav>

                {/* User section */}
                <div className="border-t border-sidebar-border p-3">
                    <div className={cn('flex items-center gap-3', !sidebarOpen && 'justify-center')}>
                        <Link href="/profilo" className={cn('flex items-center gap-3', !sidebarOpen && 'justify-center')}>
                            <Avatar className="h-9 w-9 flex-shrink-0">
                                <AvatarFallback className="bg-sidebar-primary text-sidebar-primary-foreground text-xs font-semibold">
                                    {user.firstName?.[0]}{user.lastName?.[0]}
                                </AvatarFallback>
                            </Avatar>
                            {sidebarOpen && (
                                <div className="flex-1 min-w-0 animate-fade-in">
                                    <p className="text-sm font-medium truncate text-sidebar-foreground">
                                        {user.firstName} {user.lastName}
                                    </p>
                                    <p className="text-[11px] text-sidebar-foreground/50 truncate">
                                        {user.role === 'admin' ? 'Amministratore' : user.role === 'manager' ? 'Manager' : user.role === 'client' ? 'Cliente' : user.role === 'client_admin' ? 'Admin Cliente' : 'Collaboratore'}
                                    </p>
                                </div>
                            )}
                        </Link>
                        {sidebarOpen && (
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-sidebar-foreground/50 hover:text-sidebar-foreground" onClick={handleLogout}>
                                <LogOut className="h-4 w-4" />
                            </Button>
                        )}
                    </div>
                </div>

                {/* Toggle button */}
                <Button
                    variant="ghost"
                    size="icon"
                    className="absolute -right-3 top-20 h-6 w-6 rounded-full border border-sidebar-border bg-sidebar text-sidebar-foreground/60 hover:text-sidebar-foreground shadow-sm"
                    onClick={() => setSidebarOpen(!sidebarOpen)}
                >
                    {sidebarOpen ? <ChevronLeft className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
                </Button>
            </aside>
        </TooltipProvider>
    );
}
