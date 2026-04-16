import { prisma } from '@/lib/prisma';
import type { NotificationType } from '@prisma/client';

export type NotificationTypeEnum = NotificationType;

export interface AppNotification {
    id: string;
    userId: string;
    type: NotificationTypeEnum;
    title: string;
    message: string;
    read: boolean;
    link: string | null;
    metadata: Record<string, unknown> | null;
    createdAt: string;
}

function mapNotification(n: any): AppNotification {
    return {
        id: n.id,
        userId: n.userId,
        type: n.type,
        title: n.title,
        message: n.message,
        read: n.read,
        link: n.link,
        metadata: n.metadata as Record<string, unknown> | null,
        createdAt: n.createdAt instanceof Date ? n.createdAt.toISOString() : n.createdAt,
    };
}

export async function getNotifications(
    userId: string,
    options?: { limit?: number; unreadOnly?: boolean }
): Promise<AppNotification[]> {
    const notifications = await prisma.notification.findMany({
        where: {
            userId,
            ...(options?.unreadOnly ? { read: false } : {}),
        },
        orderBy: { createdAt: 'desc' },
        take: options?.limit ?? 100,
    });
    return notifications.map(mapNotification);
}

export async function getUnreadCount(userId: string): Promise<number> {
    return prisma.notification.count({
        where: { userId, read: false },
    });
}

export async function markNotificationAsRead(notificationId: string): Promise<void> {
    await prisma.notification.update({
        where: { id: notificationId },
        data: { read: true },
    });
}

export async function markAllNotificationsRead(userId: string): Promise<void> {
    await prisma.notification.updateMany({
        where: { userId, read: false },
        data: { read: true },
    });
}

export async function deleteNotification(notificationId: string): Promise<void> {
    await prisma.notification.delete({ where: { id: notificationId } });
}

export async function deleteAllReadNotifications(userId: string): Promise<void> {
    await prisma.notification.deleteMany({
        where: { userId, read: true },
    });
}

export async function createNotification(data: {
    userId: string;
    type: NotificationTypeEnum;
    title: string;
    message: string;
    link?: string;
    metadata?: Record<string, unknown>;
}): Promise<AppNotification> {
    const notification = await prisma.notification.create({
        data: {
            userId: data.userId,
            type: data.type,
            title: data.title,
            message: data.message,
            link: data.link ?? null,
            metadata: (data.metadata ?? {}) as any,
        },
    });
    return mapNotification(notification);
}

/**
 * Polling-based subscription replacement for Supabase Realtime.
 * Returns an unsubscribe function.
 * Polls every `intervalMs` ms for new notifications since `since`.
 * Default interval is 30 seconds to reduce DB calls.
 */
export function subscribeToNotifications(
    userId: string,
    callbacks: {
        onInsert?: (notification: AppNotification) => void;
        onUpdate?: (notification: AppNotification) => void;
    },
    intervalMs = 30000 // Increased from 10s to 30s to reduce DB calls
): () => void {
    let lastCheck = new Date();
    let stopped = false;
    let isPolling = false;

    async function poll() {
        if (stopped || isPolling) return;
        isPolling = true;
        try {
            const newOnes = await prisma.notification.findMany({
                where: { userId, createdAt: { gt: lastCheck } },
                orderBy: { createdAt: 'asc' },
                take: 50, // Limit results to avoid large payloads
            });
            lastCheck = new Date();
            for (const n of newOnes) {
                callbacks.onInsert?.(mapNotification(n));
            }
        } catch {
            // fail silently
        } finally {
            isPolling = false;
        }
        if (!stopped) {
            setTimeout(poll, intervalMs);
        }
    }

    // Start polling after first interval
    const timer = setTimeout(poll, intervalMs);

    return () => {
        stopped = true;
        clearTimeout(timer);
    };
}
