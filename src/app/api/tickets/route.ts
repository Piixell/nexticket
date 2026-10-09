import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getTickets, getTicketsForClient } from '@/lib/dal/tickets';
import { isClientRole, isInternalRole } from '@/lib/authz';
import { presentTicketToClient } from '@/lib/tickets/client-access';
import { createTicketWithInlineImages } from '@/lib/tickets/create-with-images';
import { parseDraftTicketImages, type DraftTicketImage } from '@/lib/tickets/inline-images';

export async function GET(request: NextRequest) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    
    if (isClientRole(session.user.role)) {
        if (!session.user.clientId) {
            return NextResponse.json([], { status: 200 });
        }
        const tickets = await getTicketsForClient(session.user.clientId);
        return NextResponse.json(tickets.map(presentTicketToClient));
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
    let body;
    let images: DraftTicketImage[] = [];
    try {
        if (request.headers.get('content-type')?.startsWith('multipart/form-data')) {
            const form = await request.formData();
            body = JSON.parse(String(form.get('ticket')));
            images = parseDraftTicketImages(form);
        } else {
            body = await request.json();
        }
        if (!body || typeof body !== 'object' || typeof body.title !== 'string') throw new Error('Dati ticket non validi');
    } catch (error) {
        return NextResponse.json({ error: error instanceof Error ? error.message : 'Dati ticket non validi' }, { status: 400 });
    }
    const requestedType = body.type === 'development' ? 'development' : 'support';

    if (requestedType === 'development' && !isInternalRole(session.user.role)) {
        return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
    }

    if (isClientRole(session.user.role)) {
        body.type = 'support';
        body.clientId = session.user.clientId ?? null;
        body.assigneeId = null;
        body.status = 'open';
        body.estimatedHours = null;
        body.dueDate = null;
        body.tags = [];
        body.commessaId = null;
        body.developmentCategoryId = null;
        body.productModuleId = null;
    } else {
        body.type = requestedType;
    }
    body.creatorId = session.user.id;

    try {
        const ticket = await createTicketWithInlineImages(body, images);
        return NextResponse.json(
            isClientRole(session.user.role) ? presentTicketToClient(ticket) : ticket,
            { status: 201 }
        );
    } catch (error) {
        return NextResponse.json(
            { error: (error as Error).message || 'Dati ticket non validi' },
            { status: 400 }
        );
    }
}
