import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';

export const { handlers, auth, signIn, signOut } = NextAuth({
    trustHost: true,
    providers: [
        Credentials({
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
                        where: { email: credentials.email as string },
                    });

                    if (!profile || !profile.isActive) {
                        return null;
                    }

                    const passwordMatch = await bcrypt.compare(
                        credentials.password as string,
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
        async redirect({ url, baseUrl }) {
            if (url.startsWith('/')) return `${baseUrl}${url}`;
            if (new URL(url).origin === baseUrl) return url;
            return baseUrl;
        },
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
        maxAge: 30 * 24 * 60 * 60, // 30 giorni
    },
    secret: process.env.AUTH_SECRET,
});
