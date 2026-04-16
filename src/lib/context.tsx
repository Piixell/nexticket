'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback, useRef } from 'react';
import { useSession, signOut as nextAuthSignOut } from 'next-auth/react';
import useSWR from 'swr';
import type { AppUser } from '@/lib/dal/auth';
import {
    getNotifications,
    markNotificationAsRead,
    markAllNotificationsRead,
    deleteNotification as dalDeleteNotification,
    deleteAllReadNotifications,
    type AppNotification
} from '@/lib/api';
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

function playNotificationSound() {
    try {
        if (!globalAudioCtx) {
            globalAudioCtx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
        }
        const audioCtx = globalAudioCtx;

        if (audioCtx.state === 'suspended') {
            audioCtx.resume();
        }

        const osc1 = audioCtx.createOscillator();
        const gain1 = audioCtx.createGain();
        osc1.connect(gain1);
        gain1.connect(audioCtx.destination);
        osc1.frequency.value = 830;
        osc1.type = 'sine';
        gain1.gain.setValueAtTime(0.6, audioCtx.currentTime); // Volume aumentato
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
        gain2.gain.linearRampToValueAtTime(0.6, audioCtx.currentTime + 0.15); // Volume aumentato
        gain2.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.35);
        osc2.start(audioCtx.currentTime + 0.12);
        osc2.stop(audioCtx.currentTime + 0.35);

    } catch {
        // Audio not available
    }
}

function sessionUserToAppUser(sessionUser: any): AppUser | null {
    if (!sessionUser?.id) return null;
    return {
        id: sessionUser.id,
        email: sessionUser.email ?? '',
        firstName: sessionUser.firstName ?? '',
        lastName: sessionUser.lastName ?? '',
        role: sessionUser.role ?? 'employee',
        avatarUrl: sessionUser.avatarUrl ?? null,
        phone: sessionUser.phone ?? null,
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
    const [notifications, setNotifications] = useState<AppNotification[]>([]);
    const [sidebarOpen, setSidebarOpen] = useState(true);
    const router = useRouter();
    const prevNotifsRef = useRef<string | null>(null);

    const user: AppUser | null = status === 'authenticated'
        ? sessionUserToAppUser(session?.user)
        : null;

    const isLoading = status === 'loading';

    // SWR Polling: intelligente, memorizza in cache e capisce se i dati sono realmente modificati
    const { data: swrNotifs, mutate: swrMutate } = useSWR(
        user ? `notifications-${user.id}` : null,
        () => getNotifications(user!.id),
        {
            refreshInterval: 10000, // Controlla ogni 10 secondi
            revalidateOnFocus: true,
            dedupingInterval: 5000,
        }
    );

    // Sincronizzazione intelligente nel Context: evita refresh forzati!
    useEffect(() => {
        if (!swrNotifs) {
            if (!user) {
                setNotifications([]);
                prevNotifsRef.current = null;
            }
            return;
        }

        const nextStr = JSON.stringify(swrNotifs);
        if (prevNotifsRef.current !== nextStr) {
            const prevStr = prevNotifsRef.current;
            const prevParsed = prevStr ? (JSON.parse(prevStr) as AppNotification[]) : [];
            
            // Rilevatore di nuove notifiche per suonare e mostrare toast
            const currentIds = prevParsed.map(n => n.id);
            const incoming = swrNotifs.filter(n => !currentIds.includes(n.id) && !n.read);
            
            // Evita di spammarlo al primissimo caricamento o al refresh pagina
            if (currentIds.length > 0 && incoming.length > 0) {
                for (const n of incoming) {
                    playNotificationSound();
                    toast(n.title, {
                        description: n.message,
                        action: n.link ? { label: 'Apri', onClick: () => router.push(n.link!) } : undefined,
                        duration: 5000,
                    });
                }
            }
            
            prevNotifsRef.current = nextStr;
            setNotifications(swrNotifs); // Attiva il re-render di React Context
        }
    }, [swrNotifs, user, router]);

    const unreadCount = notifications.filter(n => !n.read).length;

    const markAsRead = async (id: string) => {
        try {
            await markNotificationAsRead(id);
            setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
        } catch (err) {
            console.error('Error marking notification as read:', err);
        }
    };

    const markAllAsRead = async () => {
        if (!user) return;
        try {
            await markAllNotificationsRead(user.id);
            setNotifications(prev => prev.map(n => ({ ...n, read: true })));
        } catch (err) {
            console.error('Error marking all as read:', err);
        }
    };

    const handleDeleteNotification = async (id: string) => {
        try {
            await dalDeleteNotification(id);
            setNotifications(prev => prev.filter(n => n.id !== id));
        } catch (err) {
            console.error('Error deleting notification:', err);
        }
    };

    const handleDeleteAllRead = async () => {
        if (!user) return;
        try {
            await deleteAllReadNotifications(user.id);
            setNotifications(prev => prev.filter(n => !n.read));
        } catch (err) {
            console.error('Error deleting read notifications:', err);
        }
    };

    const refreshNotifications = useCallback(async () => {
        if (!user) return;
        try {
            await swrMutate();
        } catch (err) {
            console.error('Error refreshing notifications:', err);
        }
    }, [user, swrMutate]);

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
