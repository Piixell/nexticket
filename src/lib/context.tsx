'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback, useRef } from 'react';
import { useSession, signOut as nextAuthSignOut } from 'next-auth/react';
import type { Session } from 'next-auth';
import type { AppUser } from '@/lib/dal/auth';
import type { AppNotification } from '@/lib/api';
import { useNotifications } from '@/hooks/use-notifications';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

interface AppContextType {
    user: AppUser | null;
    isLoading: boolean;
    notifications: AppNotification[];
    setNotifications: (notifications: AppNotification[]) => void;
    unreadCount: number;
    markAsRead: (id: string) => void;
    markAllAsRead: () => void;
    deleteNotification: (id: string) => void;
    deleteAllRead: () => void;
    refreshNotifications: () => Promise<void>;
    sidebarOpen: boolean;
    setSidebarOpen: (open: boolean) => void;
    refreshUser: () => Promise<void>;
    signOut: () => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

let globalAudioCtx: AudioContext | null = null;

if (typeof document !== 'undefined') {
    const initAudio = () => {
        try {
            if (!globalAudioCtx) {
                globalAudioCtx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
            }
            if (globalAudioCtx.state === 'suspended') {
                globalAudioCtx.resume();
            }
            document.removeEventListener('click', initAudio);
            document.removeEventListener('keydown', initAudio);
        } catch { }
    };
    document.addEventListener('click', initAudio);
    document.addEventListener('keydown', initAudio);
}

async function playNotificationSound() {
    try {
        if (!globalAudioCtx) {
            globalAudioCtx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
        }
        const audioCtx = globalAudioCtx;

        if (audioCtx.state === 'suspended') {
            await audioCtx.resume();
        }

        const osc1 = audioCtx.createOscillator();
        const gain1 = audioCtx.createGain();
        osc1.connect(gain1);
        gain1.connect(audioCtx.destination);
        osc1.frequency.value = 830;
        osc1.type = 'sine';
        gain1.gain.setValueAtTime(0.12, audioCtx.currentTime);
        gain1.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.15);
        osc1.start(audioCtx.currentTime);
        osc1.stop(audioCtx.currentTime + 0.15);

        const osc2 = audioCtx.createOscillator();
        const gain2 = audioCtx.createGain();
        osc2.connect(gain2);
        gain2.connect(audioCtx.destination);
        osc2.frequency.value = 1050;
        osc2.type = 'sine';
        gain2.gain.setValueAtTime(0, audioCtx.currentTime + 0.12);
        gain2.gain.linearRampToValueAtTime(0.12, audioCtx.currentTime + 0.15);
        gain2.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.35);
        osc2.start(audioCtx.currentTime + 0.12);
        osc2.stop(audioCtx.currentTime + 0.35);

    } catch {
        // Audio not available
    }
}

function sessionUserToAppUser(
    sessionUser: (Session['user'] & Partial<Pick<AppUser, 'phone' | 'mobile' | 'position' | 'department'>>) | undefined
): AppUser | null {
    if (!sessionUser?.id) return null;
    return {
        id: sessionUser.id,
        email: sessionUser.email ?? '',
        firstName: sessionUser.firstName ?? '',
        lastName: sessionUser.lastName ?? '',
        role: (sessionUser.role ?? 'employee') as AppUser['role'],
        avatarUrl: sessionUser.avatarUrl ?? null,
        phone: sessionUser.phone ?? null,
        mobile: sessionUser.mobile ?? null,
        position: sessionUser.position ?? null,
        department: sessionUser.department ?? null,
        teamId: sessionUser.teamId ?? null,
        clientId: sessionUser.clientId ?? null,
        isActive: sessionUser.isActive ?? true,
        createdAt: new Date().toISOString(),
    };
}

export function AppProvider({ children }: { children: ReactNode }) {
    const { data: session, status } = useSession();
    const [sidebarOpen, setSidebarOpen] = useState(true);
    const router = useRouter();
    const prevNotifsRef = useRef<{ userId: string; ids: Set<string> } | null>(null);

    console.log(`[DEBUG CONTEXT] useSession status=${status}, hasSession=${!!session}, userId=${session?.user?.id ?? 'none'}`);

    const user = React.useMemo<AppUser | null>(() => {
        return status === 'authenticated'
            ? sessionUserToAppUser(session?.user)
            : null;
    }, [status, session?.user]);

    const isLoading = status === 'loading';

    console.log(`[DEBUG CONTEXT] derived: isLoading=${isLoading}, user=${user ? user.email : 'null'}`);

    // Use the new useNotifications hook with Supabase Realtime
    const {
        notifications,
        unreadCount,
        isLoading: notificationsLoading,
        markAsRead: hookMarkAsRead,
        markAllAsRead: hookMarkAllAsRead,
        deleteNotification: hookDeleteNotification,
        deleteAllRead: hookDeleteAllRead,
        refresh: hookRefresh
    } = useNotifications({
        userId: user?.id ?? '',
        enabled: !!user
    });

    // La prima lettura fissa la base: le notifiche già presenti non fanno suonare il browser.
    useEffect(() => {
        if (!user?.id || notificationsLoading) return;
        const previous = prevNotifsRef.current;
        const ids = new Set(previous?.userId === user.id ? previous.ids : []);
        for (const notification of notifications) ids.add(notification.id);
        prevNotifsRef.current = { userId: user.id, ids };
        if (!previous || previous.userId !== user.id) return;

        for (const notification of notifications) {
            if (previous.ids.has(notification.id) || notification.read) continue;
            void playNotificationSound();
            toast.custom(id => (
                <button
                    type="button"
                    className="w-full max-w-sm rounded-lg border border-border bg-background px-4 py-3 text-left shadow-lg transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    onClick={() => {
                        void hookMarkAsRead(notification.id);
                        toast.dismiss(id);
                        if (notification.link) router.push(notification.link);
                    }}
                    aria-label={`Apri notifica: ${notification.title}`}
                >
                    <span className="block text-sm font-semibold">{notification.title}</span>
                    <span className="mt-1 block text-sm text-muted-foreground">{notification.message}</span>
                    {notification.link && <span className="mt-2 block text-xs font-medium text-primary">Apri →</span>}
                </button>
            ), { duration: 6000 });
        }
    }, [notifications, notificationsLoading, user?.id, router, hookMarkAsRead]);

    const setNotifications = useCallback(() => {
        // This is now handled by the hook internally
        // We keep this for backward compatibility but it's essentially a no-op
    }, []);

    const markAsRead = useCallback(async (id: string) => {
        try {
            await hookMarkAsRead(id);
        } catch (err) {
            console.error('Error marking notification as read:', err);
        }
    }, [hookMarkAsRead]);

    const markAllAsRead = useCallback(async () => {
        try {
            await hookMarkAllAsRead();
        } catch (err) {
            console.error('Error marking all as read:', err);
        }
    }, [hookMarkAllAsRead]);

    const handleDeleteNotification = useCallback(async (id: string) => {
        try {
            await hookDeleteNotification(id);
        } catch (err) {
            console.error('Error deleting notification:', err);
        }
    }, [hookDeleteNotification]);

    const handleDeleteAllRead = useCallback(async () => {
        try {
            await hookDeleteAllRead();
        } catch (err) {
            console.error('Error deleting read notifications:', err);
        }
    }, [hookDeleteAllRead]);

    const refreshNotifications = useCallback(async () => {
        try {
            await hookRefresh();
        } catch (err) {
            console.error('Error refreshing notifications:', err);
        }
    }, [hookRefresh]);

    const refreshUser = useCallback(async () => {
        // With NextAuth JWT strategy, the session auto-refreshes
        // For forced refresh, redirect to trigger session reload
        router.refresh();
    }, [router]);

    const handleSignOut = useCallback(async () => {
        await nextAuthSignOut({ callbackUrl: '/login' });
    }, []);

    return (
        <AppContext.Provider
            value={{
                user,
                isLoading,
                notifications,
                setNotifications,
                unreadCount,
                markAsRead,
                markAllAsRead,
                deleteNotification: handleDeleteNotification,
                deleteAllRead: handleDeleteAllRead,
                refreshNotifications,
                sidebarOpen,
                setSidebarOpen,
                refreshUser,
                signOut: handleSignOut,
            }}
        >
            {children}
        </AppContext.Provider>
    );
}

export function useApp() {
    const context = useContext(AppContext);
    if (context === undefined) {
        throw new Error('useApp must be used within an AppProvider');
    }
    return context;
}
