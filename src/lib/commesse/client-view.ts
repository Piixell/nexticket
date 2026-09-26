import type { Prisma } from '@prisma/client';

export interface AppClientCommessa {
    id: string;
    code: string;
    name: string;
    description: string | null;
    startDate: string;
    endDate: string;
    status: 'active' | 'completed' | 'on_hold' | 'cancelled';
    progress: number;
    referents: string[];
}

interface PublicCommessaRow {
    id: string;
    code: string;
    name: string;
    publicDescription: string | null;
    startDate: Date | string;
    endDate: Date | string;
    status: string;
    progress: number | { toString(): string };
    assignments: Array<{ user: { firstName: string; lastName: string } }>;
}

export function clientCommessaWhere(clientId: string): Prisma.CommessaWhereInput {
    if (!clientId.trim()) throw new Error('Cliente non associato al profilo');
    return { clientId, needsReview: false };
}

function dateOnly(value: Date | string): string {
    return value instanceof Date ? value.toISOString().slice(0, 10) : value;
}

export function presentCommessaToClient(row: PublicCommessaRow): AppClientCommessa {
    return {
        id: row.id,
        code: row.code,
        name: row.name,
        description: row.publicDescription,
        startDate: dateOnly(row.startDate),
        endDate: dateOnly(row.endDate),
        status: row.status as AppClientCommessa['status'],
        progress: Number(row.progress),
        referents: row.assignments.map(({ user }) => `${user.firstName} ${user.lastName}`.trim()),
    };
}
