'use client';

import React from 'react';
import { AppProvider, useApp } from '@/lib/context';
import AppSidebar from '@/components/layout/sidebar';
import { cn } from '@/lib/utils';
import { Loader2 } from 'lucide-react';
import { Toaster } from 'sonner';

function AppLayoutInner({ children }: { children: React.ReactNode }) {
    const { sidebarOpen, isLoading, user } = useApp();

    console.log(`[DEBUG LAYOUT] isLoading=${isLoading}, user=${user ? user.email : 'null'}`);

    if (isLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-background">
                <div className="flex flex-col items-center gap-4">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    <p className="text-sm text-muted-foreground">Caricamento...</p>
                </div>
            </div>
        );
    }

    if (!user) {
        console.log(`[DEBUG LAYOUT] No user, returning null`);
        return null; // Will redirect to login via context
    }

    return (
        <div className="min-h-screen bg-background">
            <AppSidebar />
            <main
                className={cn(
                    'transition-all duration-300 ease-in-out min-h-screen',
                    sidebarOpen ? 'ml-64' : 'ml-[68px]'
                )}
            >
                {children}
            </main>
        </div>
    );
}

export default function DashboardLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <AppProvider>
            <AppLayoutInner>{children}</AppLayoutInner>
            <Toaster richColors position="bottom-right" />
        </AppProvider>
    );
}
