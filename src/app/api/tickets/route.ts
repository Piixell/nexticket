import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getTickets, getTicketsForClient, createTicket } from '@/lib/dal/tickets';
import { isClientRole, isInternalRole } from '@/lib/authz';

export async function GET(request: NextRequest) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    
    if (isClientRole(session.user.role)) {
        if (!session.user.clientId) {
            return NextResponse.json([], { status: 200 });
        }
        return NextResponse.json(await getTicketsForClient(session.user.clientId));
    }

    const type = request.nextUrl.searchParams.get('type');
    if (type && type !== 'support' && type !== 'development') {
        return NextResponse.json({ error: 'Tipologia ticket non valida' }, { status: 400 });
    }
    const clientId = request.nextUrl.searchParams.get('clientId') ?? undefined;
    return NextResponse.json(
        await getTickets({
            type: type as 'support' | 'development' | undefined,
            clientId,
        })
    );
}

export async function POST(request: NextRequest) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    const body = await request.json();
    const requestedType = body.type === 'development' ? 'development' : 'support';

    if (requestedType === 'development' && !isInternalRole(session.user.role)) {
        return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
    }

    if (isClientRole(session.user.role)) {
        body.type = 'support';
        body.clientId = session.user.clientId ?? null;
        body.assigneeId = null;
    } else {
        body.type = requestedType;
    }
    body.creatorId = session.user.id;

    try {
        return NextResponse.json(await createTicket(body), { status: 201 });
    } catch (error) {
        return NextResponse.json(
            { error: (error as Error).message || 'Dati ticket non validi' },
            { status: 400 }
        );
    }
}
