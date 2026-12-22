import { prisma } from '@/lib/prisma';
import { createServiceRoleClient } from '@/lib/supabase/server';
import { shouldSendEmail, sendNotificationEmail, logEmailSent } from '@/lib/email';
import type { Notification, NotificationType } from '@prisma/client';
import type { Json } from '@/lib/supabase/database.types';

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

function mapNotification(n: Notification): AppNotification {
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

export async function markNotificationAsRead(notificationId: string, userId: string): Promise<boolean> {
    const result = await prisma.notification.updateMany({
        where: { id: notificationId, userId },
        data: { read: true },
    });
    return result.count > 0;
}

export async function markAllNotificationsRead(userId: string): Promise<void> {
    await prisma.notification.updateMany({
        where: { userId, read: false },
        data: { read: true },
    });
}

export async function deleteNotification(notificationId: string, userId: string): Promise<boolean> {
    const result = await prisma.notification.deleteMany({ where: { id: notificationId, userId } });
    return result.count > 0;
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
    console.log('Creating notification in Supabase:', data);
    const supabase = createServiceRoleClient();

    const { data: notification, error } = await supabase
        .from('notifications')
        .insert({
            user_id: data.userId,
            type: data.type,
            title: data.title,
            message: data.message,
            link: data.link ?? null,
            metadata: (data.metadata ?? {}) as Json,
        })
        .select()
        .single();

    if (error) {
        console.error('Error creating notification in Supabase:', error);
        throw error;
    }

    console.log('Notification created successfully in Supabase:', notification);

    sendEmailNotification(data).catch(err => {
        console.error('Error sending notification email:', err);
    });

    return {
        id: notification.id,
        userId: notification.user_id,
        type: notification.type,
        title: notification.title,
        message: notification.message,
        read: notification.read,
        link: notification.link,
        metadata: notification.metadata as Record<string, unknown> | null,
        createdAt: notification.created_at,
    };
}

export async function createNotificationSafe(data: {
    userId: string;
    type: NotificationTypeEnum;
    title: string;
    message: string;
    link?: string;
    metadata?: Record<string, unknown>;
}): Promise<AppNotification | null> {
    try {
        return await createNotification(data);
    } catch (error) {
        console.error('[createNotificationSafe] Notification creation failed silently:', error);
        return null;
    }
}

async function sendEmailNotification(data: {
    userId: string;
    type: NotificationTypeEnum;
    title: string;
    message: string;
    link?: string;
    metadata?: Record<string, unknown>;
}): Promise<void> {
    if (data.metadata?.skip_email === true) return;
    const canSend = await shouldSendEmail(data.userId, data.type);
    if (!canSend) return;

    const user = await prisma.profile.findUnique({
        where: { id: data.userId },
        select: { email: true },
    });

    if (!user?.email) return;

    const ticketCode = data.metadata?.ticket_code;
    const origin = data.metadata?.notification_origin;

    const sent = await sendNotificationEmail(user.email, {
        title: data.title,
        message: data.message,
        link: data.link,
        type: data.type,
        ticketCode: typeof ticketCode === 'string' ? ticketCode : undefined,
        origin: origin === 'commessa_task' ? 'commessa_task' : undefined,
    });

    if (sent) {
        await logEmailSent(data.userId, data.type);
    }
}
