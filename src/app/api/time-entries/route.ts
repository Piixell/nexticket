import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getAllTicketTimeEntries } from '@/lib/dal/ticket-time-entries';

export async function GET(request: NextRequest) {
    try {
        const session = await auth();
        if (!session?.user) {
            return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
        }

        const { searchParams } = new URL(request.url);
        const startDate = searchParams.get('startDate') || undefined;
        const endDate = searchParams.get('endDate') || undefined;
        const commessaId = searchParams.get('commessaId') || undefined;

        const entries = await getAllTicketTimeEntries({
            startDate,
            endDate,
            commessaId,
        });

        return NextResponse.json(entries);
    } catch (error) {
        console.error('Error fetching time entries:', error);
        return NextResponse.json(
            { error: 'Failed to fetch time entries' },
            { status: 500 }
        );
    }
}