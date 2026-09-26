import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getTicketsByCommessa } from '@/lib/dal/commesse';
import { getTicketsForClient } from '@/lib/dal/tickets';
import { canReadCommessa, isClientRole } from '@/lib/authz';
import { presentTicketToClient } from '@/lib/tickets/client-access';

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    const commessaId = (await params).id;
    if (isClientRole(session.user.role)) {
        if (!session.user.clientId || !(await canReadCommessa(commessaId, session.user))) {
            return NextResponse.json({ error: 'Non trovato' }, { status: 404 });
        }
        const tickets = await getTicketsForClient(session.user.clientId);
        return NextResponse.json(
            tickets.filter(ticket => ticket.commessaId === commessaId).map(presentTicketToClient)
        );
    }
    return NextResponse.json(await getTicketsByCommessa(commessaId));
}
