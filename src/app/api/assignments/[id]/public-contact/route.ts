import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { canManageCommessa } from '@/lib/authz';
import { setPublicReferent } from '@/lib/dal/commesse';

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    if (!canManageCommessa(session.user.role)) {
        return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
    }
    try {
        const body = await request.json();
        if (typeof body.enabled !== 'boolean') {
            return NextResponse.json({ error: 'Valore referente non valido' }, { status: 400 });
        }
        return NextResponse.json(await setPublicReferent((await params).id, body.enabled));
    } catch (error) {
        if (error instanceof Error && error.message === 'Assegnazione Nexvia non trovata') {
            return NextResponse.json({ error: error.message }, { status: 404 });
        }
        console.error('Errore nella modifica del referente', error);
        return NextResponse.json({ error: 'Impossibile modificare il referente' }, { status: 500 });
    }
}
