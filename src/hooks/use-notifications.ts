'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRealtime } from './use-realtime';
import type { AppNotification } from '@/lib/api';

interface UseNotificationsOptions {
    userId: string;
    enabled?: boolean;
}

interface UseNotificationsReturn {
    notifications: AppNotification[];
    unreadCount: number;
    isLoading: boolean;
    markAsRead: (notificationId: string) => Promise<void>;
    markAllAsRead: () => Promise<void>;
    deleteNotification: (notificationId: string) => Promise<void>;
    deleteAllRead: () => Promise<void>;
    refresh: () => Promise<void>;
}

/**
 * Hook per gestire le notifiche con real-time via Supabase.
 * Carica le notifiche iniziali tramite API e si sottoscrive ai cambiamenti
 * in tempo reale tramite Supabase Realtime.
 */
export function useNotifications({ userId, enabled = true }: UseNotificationsOptions): UseNotificationsReturn {
    const [notifications, setNotifications] = useState<AppNotification[]>([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [isLoading, setIsLoading] = useState(true);

    // Caricamento iniziale delle notifiche tramite API
    const loadNotifications = useCallback(async (silent = false) => {
        if (!userId || !enabled) return;
        
        try {
            if (!silent) setIsLoading(true);
            const response = await fetch(`/api/notifications?userId=${userId}&limit=50`, { cache: 'no-store' });
            if (!response.ok) throw new Error('Failed to fetch notifications');
            const data = await response.json();
            setNotifications(data.notifications);
            setUnreadCount(data.unreadCount);
        } catch (error) {
            console.error('Errore nel caricamento delle notifiche:', error);
        } finally {
            if (!silent) setIsLoading(false);
        }
    }, [userId, enabled]);

    useEffect(() => {
        loadNotifications();
    }, [loadNotifications]);

    // Recupera gli eventi persi quando Realtime non è disponibile o la scheda era sospesa.
    useEffect(() => {
        if (!userId || !enabled) return;
        const interval = window.setInterval(() => { void loadNotifications(true); }, 30_000);
        const onVisible = () => {
            if (document.visibilityState === 'visible') void loadNotifications(true);
        };
        document.addEventListener('visibilitychange', onVisible);
        return () => {
            window.clearInterval(interval);
            document.removeEventListener('visibilitychange', onVisible);
        };
    }, [userId, enabled, loadNotifications]);

    // Sottoscrizione real-time con Supabase
    useRealtime({
        table: 'notifications',
        filter: `user_id=eq.${userId}`,
        event: '*',
        enabled: enabled && !!userId,
        onInsert: (newNotification) => {
            // Converti il formato Supabase nel formato AppNotification
            const notification: AppNotification = {
                id: newNotification.id as string,
                userId: newNotification.user_id as string,
                type: newNotification.type as AppNotification['type'],
                title: newNotification.title as string,
                message: newNotification.message as string,
                read: newNotification.read as boolean,
                link: newNotification.link as string | null,
                metadata: newNotification.metadata as Record<string, unknown> | null,
                createdAt: newNotification.created_at as string,
            };
            
            setNotifications(prev => {
                // Evita duplicati
                if (prev.some(n => n.id === notification.id)) {
                    return prev;
                }
                return [notification, ...prev];
            });
            
            if (!notification.read) {
                setUnreadCount(prev => prev + 1);
            }
        },
        onUpdate: ({ new: updatedNotification }) => {
            const notification: AppNotification = {
                id: updatedNotification.id as string,
                userId: updatedNotification.user_id as string,
                type: updatedNotification.type as AppNotification['type'],
                title: updatedNotification.title as string,
                message: updatedNotification.message as string,
                read: updatedNotification.read as boolean,
                link: updatedNotification.link as string | null,
                metadata: updatedNotification.metadata as Record<string, unknown> | null,
                createdAt: updatedNotification.created_at as string,
            };
            
            setNotifications(prev => 
                prev.map(n => n.id === notification.id ? notification : n)
            );
            
            // Aggiorna contatore non lette
            setUnreadCount(prev => {
                // Se la notifica è stata segnata come letta, decrementa
                if (notification.read) {
                    return Math.max(0, prev - 1);
                }
                return prev;
            });
        },
        onDelete: (deletedNotification) => {
            const deletedId = deletedNotification.id as string;
            
            setNotifications(prev => {
                const deleted = prev.find(n => n.id === deletedId);
                if (deleted && !deleted.read) {
                    setUnreadCount(count => Math.max(0, count - 1));
                }
                return prev.filter(n => n.id !== deletedId);
            });
        }
    });

    // Funzioni di utilità tramite API
    const markAsRead = useCallback(async (notificationId: string) => {
        try {
            await fetch(`/api/notifications/${notificationId}/read`, { method: 'PATCH' });
            // Aggiorna lo stato locale (il real-time potrebbe non arrivare per update del proprio utente)
            setNotifications(prev => 
                prev.map(n => n.id === notificationId ? { ...n, read: true } : n)
            );
            setUnreadCount(prev => Math.max(0, prev - 1));
        } catch (error) {
            console.error('Error marking notification as read:', error);
        }
    }, []);

    const markAllAsRead = useCallback(async () => {
        try {
            await fetch(`/api/notifications/mark-all-read?userId=${userId}`, { method: 'POST' });
            setNotifications(prev => prev.map(n => ({ ...n, read: true })));
            setUnreadCount(0);
        } catch (error) {
            console.error('Error marking all notifications as read:', error);
        }
    }, [userId]);

    const handleDeleteNotification = useCallback(async (notificationId: string) => {
        try {
            await fetch(`/api/notifications/${notificationId}`, { method: 'DELETE' });
            // Lo stato verrà aggiornato dal real-time
        } catch (error) {
            console.error('Error deleting notification:', error);
        }
    }, []);

    const deleteAllRead = useCallback(async () => {
        try {
            await fetch(`/api/notifications/delete-read?userId=${userId}`, { method: 'DELETE' });
            // Lo stato verrà aggiornato dal real-time
        } catch (error) {
            console.error('Error deleting all read notifications:', error);
        }
    }, [userId]);

    const refresh = useCallback(async () => {
        await loadNotifications();
    }, [loadNotifications]);

    return {
        notifications,
        unreadCount,
        isLoading,
        markAsRead,
        markAllAsRead,
        deleteNotification: handleDeleteNotification,
        deleteAllRead,
        refresh
    };
}
