import { prisma } from '@/lib/prisma';
import type { NotificationType } from '@prisma/client';

export interface NotificationPreferenceData {
    id: string;
    userId: string;
    type: NotificationType;
    emailEnabled: boolean;
    createdAt: string;
    updatedAt: string;
}

function mapPreference(p: any): NotificationPreferenceData {
    return {
        id: p.id,
        userId: p.userId,
        type: p.type,
        emailEnabled: p.emailEnabled,
        createdAt: p.createdAt instanceof Date ? p.createdAt.toISOString() : p.createdAt,
        updatedAt: p.updatedAt instanceof Date ? p.updatedAt.toISOString() : p.updatedAt,
    };
}

export async function getNotificationPreferences(userId: string): Promise<NotificationPreferenceData[]> {
    const preferences = await prisma.notificationPreference.findMany({
        where: { userId },
        orderBy: { type: 'asc' },
    });
    return preferences.map(mapPreference);
}

export async function getOrCreateNotificationPreferences(userId: string): Promise<NotificationPreferenceData[]> {
    const existing = await getNotificationPreferences(userId);

    if (existing.length > 0) {
        return existing;
    }

    const defaultTypes: NotificationType[] = [
        'ticket_assigned',
        'ticket_updated',
        'leave_requested',
        'leave_approved',
        'leave_rejected',
        'budget_warning',
        'deadline_approaching',
        'comment_added',
    ];

    await prisma.notificationPreference.createMany({
        data: defaultTypes.map(type => ({
            userId,
            type,
            emailEnabled: true,
        })),
    });

    return getNotificationPreferences(userId);
}

export async function updateNotificationPreference(
    userId: string,
    type: NotificationType,
    emailEnabled: boolean
): Promise<NotificationPreferenceData> {
    const preference = await prisma.notificationPreference.upsert({
        where: { userId_type: { userId, type } },
        update: { emailEnabled },
        create: { userId, type, emailEnabled },
    });
    return mapPreference(preference);
}

export async function updateAllNotificationPreferences(
    userId: string,
    emailEnabled: boolean
): Promise<void> {
    await prisma.notificationPreference.updateMany({
        where: { userId },
        data: { emailEnabled },
    });
}

export async function isEmailEnabledForType(userId: string, type: NotificationType): Promise<boolean> {
    const preference = await prisma.notificationPreference.findUnique({
        where: { userId_type: { userId, type } },
    });

    if (!preference) {
        return true;
    }

    return preference.emailEnabled;
}
