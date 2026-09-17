import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { isInternalRole } from '@/lib/authz';
import {
    createDevelopmentCategory,
    getDevelopmentCategories,
} from '@/lib/dal/development-categories';

export async function GET(request: NextRequest) {
    const session = await auth();
    if (!session?.user) {
        return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    }
    if (!isInternalRole(session.user.role)) {
        return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
    }

    const includeInactive =
        session.user.role === 'admin' &&
        request.nextUrl.searchParams.get('includeInactive') === 'true';
    return NextResponse.json(await getDevelopmentCategories(includeInactive));
}

export async function POST(request: NextRequest) {
    const session = await auth();
    if (!session?.user) {
        return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    }
    if (session.user.role !== 'admin') {
        return NextResponse.json({ error: 'Non autorizzato' }, { status: 403 });
    }

    const body = await request.json();
    if (!body.slug?.trim() || !body.name?.trim() || !body.color?.trim()) {
        return NextResponse.json(
            { error: 'Slug, nome e colore sono obbligatori' },
            { status: 400 }
        );
    }

    return NextResponse.json(
        await createDevelopmentCategory({
            slug: body.slug.trim(),
            name: body.name.trim(),
            color: body.color.trim(),
            sortOrder: body.sortOrder,
            isActive: body.isActive,
        }),
        { status: 201 }
    );
}
