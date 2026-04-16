'use client';

import { useSession, signIn, signOut } from 'next-auth/react';

export type UserRole = 'admin' | 'manager' | 'employee' | 'client' | 'client_admin';

export interface AuthUser {
    id: string;
    email: string;
    name: string;
    firstName: string;
    lastName: string;
    role: UserRole;
    avatarUrl?: string | null;
    teamId?: string | null;
    clientId?: string | null;
    isActive: boolean;
}

export function useAuth() {
    const { data: session, status } = useSession();

    const isLoading = status === 'loading';
    const isAuthenticated = status === 'authenticated';

    const user: AuthUser | null = session?.user
        ? {
            id: (session.user as any).id ?? '',
            email: session.user.email ?? '',
            name: session.user.name ?? '',
            firstName: (session.user as any).firstName ?? '',
            lastName: (session.user as any).lastName ?? '',
            role: ((session.user as any).role as UserRole) ?? 'employee',
            avatarUrl: (session.user as any).avatarUrl ?? null,
            teamId: (session.user as any).teamId ?? null,
            clientId: (session.user as any).clientId ?? null,
            isActive: (session.user as any).isActive ?? true,
        }
        : null;

    const handleSignIn = async (email: string, password: string) => {
        return signIn('credentials', { email, password, redirect: false });
    };

    const handleSignOut = async () => {
        await signOut({ callbackUrl: '/login' });
    };

    return {
        user,
        isLoading,
        isAuthenticated,
        signIn: handleSignIn,
        signOut: handleSignOut,
        session,
    };
}

export default useAuth;
