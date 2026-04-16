import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getTickets, getTicketsForClient, createTicket } from '@/lib/dal/tickets';

export async function GET(request: NextRequest) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    
    const clientId = request.nextUrl.searchParams.get('clientId');
    if (clientId) {
        return NextResponse.json(await getTicketsForClient(clientId));
    }
    return NextResponse.json(await getTickets());
}

export async function POST(request: NextRequest) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    const body = await request.json();
    // creatorId is injected from session if not provided
    if (!body.creatorId) body.creatorId = session.user.id;
    return NextResponse.json(await createTicket(body), { status: 201 });
}
