import { prisma } from '@/lib/prisma';
import type { Profile, UserRole } from '@prisma/client';

export interface AppUser {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    role: UserRole;
    avatarUrl: string | null;
    phone: string | null;
    mobile: string | null;
    position: string | null;
    department: string | null;
    teamId: string | null;
    clientId: string | null;
    isActive: boolean;
    createdAt: string;
}

export function profileToAppUser(profile: Profile): AppUser {
    return {
        id: profile.id,
        email: profile.email,
        firstName: profile.firstName,
        lastName: profile.lastName,
        role: profile.role,
        avatarUrl: profile.avatarUrl,
        phone: profile.phone,
        mobile: profile.mobile,
        position: profile.position,
        department: profile.department,
        teamId: profile.teamId,
        clientId: profile.clientId,
        isActive: profile.isActive,
        createdAt: profile.createdAt.toISOString(),
    };
}

export async function getProfileById(id: string): Promise<AppUser | null> {
    const profile = await prisma.profile.findUnique({ where: { id } });
    if (!profile) return null;
    return profileToAppUser(profile);
}

// Kept for compatibility — server-side only
export async function getCurrentUserProfile(userId: string): Promise<AppUser | null> {
    return getProfileById(userId);
}
