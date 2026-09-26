import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { profileToAppUser, type AppUser } from './auth';
import type { UserRole } from '@prisma/client';

export type { AppUser };

// ────────────────────── PROFILES ──────────────────────

export async function getProfiles(): Promise<AppUser[]> {
    const profiles = await prisma.profile.findMany({
        orderBy: { firstName: 'asc' },
    });
    return profiles.map(profileToAppUser);
}

export async function getProfilesForClient(clientId: string): Promise<AppUser[]> {
    const profiles = await prisma.profile.findMany({
        where: { clientId, deletedAt: null, role: { in: ['client', 'client_admin'] } },
        orderBy: { firstName: 'asc' },
    });
    return profiles.map(profileToAppUser);
}

export async function getProfileById(id: string): Promise<AppUser | null> {
    const profile = await prisma.profile.findUnique({ where: { id } });
    if (!profile) return null;
    return profileToAppUser(profile);
}

export interface ProfileUpdateInput {
    firstName?: string;
    lastName?: string;
    role?: UserRole;
    phone?: string | null;
    mobile?: string | null;
    position?: string | null;
    department?: string | null;
    teamId?: string | null;
    clientId?: string | null;
    isActive?: boolean;
    password?: string; // solo se si vuole cambiare la password
}

export async function updateProfile(id: string, input: ProfileUpdateInput): Promise<AppUser> {
    const data: Record<string, unknown> = {};
    if (input.firstName !== undefined) data.firstName = input.firstName;
    if (input.lastName !== undefined) data.lastName = input.lastName;
    if (input.role !== undefined) data.role = input.role;
    if (input.phone !== undefined) data.phone = input.phone;
    if (input.mobile !== undefined) data.mobile = input.mobile;
    if (input.position !== undefined) data.position = input.position;
    if (input.department !== undefined) data.department = input.department;
    if (input.teamId !== undefined) data.teamId = input.teamId || null;
    if (input.clientId !== undefined) data.clientId = input.clientId || null;
    if (input.isActive !== undefined) data.isActive = input.isActive;
    if (input.password) {
        data.passwordHash = await bcrypt.hash(input.password, 12);
    }

    const profile = await prisma.profile.update({ where: { id }, data });
    return profileToAppUser(profile);
}

export async function createProfile(input: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    role?: UserRole;
    phone?: string | null;
    position?: string | null;
    department?: string | null;
    teamId?: string | null;
    clientId?: string | null;
}): Promise<AppUser> {
    const passwordHash = await bcrypt.hash(input.password, 12);
    const profile = await prisma.profile.create({
        data: {
            email: input.email,
            passwordHash,
            firstName: input.firstName,
            lastName: input.lastName,
            role: input.role ?? 'employee',
            phone: input.phone ?? null,
            position: input.position ?? null,
            department: input.department ?? null,
            teamId: input.teamId || null,
            clientId: input.clientId || null,
        },
    });
    return profileToAppUser(profile);
}

export async function deleteProfile(id: string): Promise<void> {
    await prisma.profile.delete({ where: { id } });
}


// ────────────────────── TEAMS ──────────────────────

export interface AppTeam {
    id: string;
    name: string;
    description: string | null;
    color: string;
    managerId: string | null;
    createdAt: string;
}

export async function getTeams(): Promise<AppTeam[]> {
    const teams = await prisma.team.findMany({ orderBy: { name: 'asc' } });
    return teams.map(t => ({
        id: t.id,
        name: t.name,
        description: t.description,
        color: t.color,
        managerId: t.managerId,
        createdAt: t.createdAt.toISOString(),
    }));
}

export interface TeamInput {
    name: string;
    description?: string | null;
    color?: string;
    managerId?: string | null;
}

export async function createTeam(input: TeamInput): Promise<AppTeam> {
    const team = await prisma.team.create({
        data: {
            name: input.name,
            description: input.description ?? null,
            color: input.color ?? '#3B82F6',
            managerId: input.managerId ?? null,
        },
    });
    return {
        id: team.id,
        name: team.name,
        description: team.description,
        color: team.color,
        managerId: team.managerId,
        createdAt: team.createdAt.toISOString(),
    };
}

export async function updateTeam(id: string, input: Partial<TeamInput>): Promise<AppTeam> {
    const data: Record<string, unknown> = {};
    if (input.name !== undefined) data.name = input.name;
    if (input.description !== undefined) data.description = input.description;
    if (input.color !== undefined) data.color = input.color;
    if (input.managerId !== undefined) data.managerId = input.managerId;

    const team = await prisma.team.update({ where: { id }, data });
    return {
        id: team.id,
        name: team.name,
        description: team.description,
        color: team.color,
        managerId: team.managerId,
        createdAt: team.createdAt.toISOString(),
    };
}

export async function deleteTeam(id: string): Promise<void> {
    await prisma.team.delete({ where: { id } });
}
