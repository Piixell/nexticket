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
            try {
                if (url.startsWith('/')) {
                    console.log(`[DEBUG AUTH redirect] relative url=${url} → ${baseUrl}${url}`);
                    return `${baseUrl}${url}`;
                }
                const urlObj = new URL(url);
                const callbackUrl = urlObj.searchParams.get('callbackUrl');
                if (callbackUrl) {
                    const resolved = callbackUrl.startsWith('/') ? `${baseUrl}${callbackUrl}` : callbackUrl;
                    console.log(`[DEBUG AUTH redirect] callbackUrl → ${resolved}`);
                    return resolved;
                }
                console.log(`[DEBUG AUTH redirect] full url, no callbackUrl → ${baseUrl}`);
                return baseUrl;
            } catch (e) {
                console.log(`[DEBUG AUTH redirect] ERROR ${e} → ${baseUrl}`);
                return baseUrl;
            }
        },
        async jwt({ token, user, account }) {
            console.log(`[DEBUG AUTH jwt] account=${JSON.stringify(account)}`);
            if (user) {
                token.id = user.id;
                token.role = (user as any).role;
                token.firstName = (user as any).firstName;
                token.lastName = (user as any).lastName;
                token.avatarUrl = (user as any).avatarUrl;
                token.teamId = (user as any).teamId;
                token.clientId = (user as any).clientId;
                token.isActive = (user as any).isActive;
                console.log(`[DEBUG AUTH jwt] enriched token for user=${user.email}`);
            }
            console.log(`[DEBUG AUTH jwt] returning token.sub=${token.sub}, token.id=${token.id}`);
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
                console.log(`[DEBUG AUTH session] enriched for id=${token.id}, role=${token.role}`);
            }
            console.log(`[DEBUG AUTH session] returning session.user=${JSON.stringify(session.user)}`);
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
