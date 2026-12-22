import type { AuthOptions } from 'next-auth';
import { getServerSession } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';

export async function auth() {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return null;
    const profile = await prisma.profile.findUnique({
        where: { id: session.user.id },
        select: { role: true, clientId: true, teamId: true, isActive: true, deletedAt: true },
    });
    if (!profile?.isActive || profile.deletedAt) return null;
    return {
        ...session,
        user: {
            ...session.user,
            role: profile.role,
            clientId: profile.clientId,
            teamId: profile.teamId,
            isActive: profile.isActive,
        },
    };
}

export const authOptions: AuthOptions = {
    providers: [
        CredentialsProvider({
            name: 'credentials',
            credentials: {
                email: { label: 'Email', type: 'email' },
                password: { label: 'Password', type: 'password' },
            },
            async authorize(credentials) {
                if (!credentials?.email || !credentials?.password) {
                    return null;
                }

                try {
                    const profile = await prisma.profile.findUnique({
                        where: { email: credentials.email },
                    });

                    if (!profile || !profile.isActive || profile.deletedAt) {
                        return null;
                    }

                    const passwordMatch = await bcrypt.compare(
                        credentials.password,
                        profile.passwordHash
                    );

                    if (!passwordMatch) {
                        return null;
                    }

                    return {
                        id: profile.id,
                        email: profile.email,
                        name: `${profile.firstName} ${profile.lastName}`,
                        role: profile.role,
                        firstName: profile.firstName,
                        lastName: profile.lastName,
                        avatarUrl: profile.avatarUrl,
                        teamId: profile.teamId,
                        clientId: profile.clientId,
                        isActive: profile.isActive,
                    };
                } catch (error) {
                    console.error('[auth] authorize error:', error);
                    return null;
                }
            },
        }),
    ],
    callbacks: {
        async jwt({ token, user }) {
            if (user) {
                token.id = user.id;
                token.role = (user as any).role;
                token.firstName = (user as any).firstName;
                token.lastName = (user as any).lastName;
                token.avatarUrl = (user as any).avatarUrl;
                token.teamId = (user as any).teamId;
                token.clientId = (user as any).clientId;
                token.isActive = (user as any).isActive;
            }
            return token;
        },
        async session({ session, token }) {
            if (session.user) {
                session.user.id = token.id as string;
                (session.user as any).role = token.role;
                (session.user as any).firstName = token.firstName;
                (session.user as any).lastName = token.lastName;
                (session.user as any).avatarUrl = token.avatarUrl;
                (session.user as any).teamId = token.teamId;
                (session.user as any).clientId = token.clientId;
                (session.user as any).isActive = token.isActive;
            }
            return session;
        },
    },
    pages: {
        signIn: '/login',
    },
    session: {
        strategy: 'jwt',
        maxAge: 30 * 24 * 60 * 60,
    },
    secret: process.env.AUTH_SECRET,
};
