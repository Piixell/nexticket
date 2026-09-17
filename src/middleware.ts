import { getToken } from 'next-auth/jwt';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const protectedPaths = [
    '/dashboard',
    '/commesse',
    '/tickets',
    '/sviluppo',
    '/timesheet',
    '/calendario',
    '/kanban',
    '/report',
    '/notifiche',
    '/utenti',
    '/impostazioni',
    '/profilo',
];

export default async function proxy(request: NextRequest) {
    const token = await getToken({ req: request, secret: process.env.AUTH_SECRET });
    const pathname = request.nextUrl.pathname;
    const isProtected = protectedPaths.some(path => pathname.startsWith(path));

    console.log(`[DEBUG MW] pathname=${pathname} | token presente=${!!token} | isProtected=${isProtected}`);

    if (isProtected && !token) {
        const url = request.nextUrl.clone();
        url.pathname = '/login';
        url.searchParams.set('redirect', pathname);
        console.log(`[DEBUG MW] Protected route, NO token → redirect to ${url.toString()}`);
        return NextResponse.redirect(url);
    }

    if (
        token &&
        pathname.startsWith('/sviluppo') &&
        !['admin', 'manager', 'employee'].includes(String(token.role))
    ) {
        const url = request.nextUrl.clone();
        url.pathname = '/tickets';
        url.searchParams.set('access', 'denied');
        return NextResponse.redirect(url);
    }

    if (token && pathname === '/login') {
        const url = request.nextUrl.clone();
        url.pathname = '/dashboard';
        console.log(`[DEBUG MW] /login con token → redirect to ${url.toString()}`);
        return NextResponse.redirect(url);
    }

    console.log(`[DEBUG MW] Nessuna condizione matchata → proseguo`);
    return NextResponse.next();
}

export const config = {
    matcher: [
        '/((?!_next/static|_next/image|favicon.ico|api/auth|api/inbound|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
    ],
};
