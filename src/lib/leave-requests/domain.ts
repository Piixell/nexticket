export type LeaveType = 'ferie' | 'permesso' | 'smart_working' | 'malattia';
export type LeaveStatus = 'pending' | 'approved' | 'rejected';

export type LeaveRequestActor = {
    id: string;
    role?: string | null;
};

export type LeaveRequestInput = {
    requestorId: string;
    type: LeaveType;
    startDate: string;
    endDate: string;
    notes: string | null;
};

export type LeaveStatusUpdate = {
    status: Extract<LeaveStatus, 'approved' | 'rejected'>;
    rejectionReason: string | null;
};

const leaveTypes: LeaveType[] = ['ferie', 'permesso', 'smart_working', 'malattia'];
const internalRoles = ['admin', 'manager', 'employee'];

function requiredText(value: unknown): string {
    return typeof value === 'string' ? value.trim() : '';
}

function isValidIsoDate(value: string): boolean {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (!match) return false;

    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const candidate = new Date(Date.UTC(year, month - 1, day));
    return candidate.getUTCFullYear() === year
        && candidate.getUTCMonth() === month - 1
        && candidate.getUTCDate() === day;
}

export function canManageLeaveRequests(role?: string | null): boolean {
    return role === 'admin' || role === 'manager';
}

export function normalizeLeaveRequestInput(
    actor: LeaveRequestActor,
    input: Record<string, unknown>
): LeaveRequestInput {
    if (!internalRoles.includes(actor.role ?? '')) {
        throw new Error('Non puoi inserire richieste di assenza');
    }

    const requestedUserId = requiredText(input.requestorId) || actor.id;
    if (!canManageLeaveRequests(actor.role) && requestedUserId !== actor.id) {
        throw new Error('Puoi inserire assenze soltanto per te stesso');
    }

    const type = requiredText(input.type) as LeaveType;
    if (!leaveTypes.includes(type)) throw new Error('Tipo di assenza non valido');

    const startDate = requiredText(input.startDate);
    const endDate = requiredText(input.endDate);
    if (!isValidIsoDate(startDate)) throw new Error('Data inizio non valida');
    if (!isValidIsoDate(endDate)) throw new Error('Data fine non valida');
    if (endDate < startDate) throw new Error('La data fine non può precedere la data inizio');

    const notes = requiredText(input.notes) || null;
    return {
        requestorId: requestedUserId,
        type,
        startDate,
        endDate,
        notes,
    };
}

export function normalizeLeaveStatusUpdate(
    role: string | null | undefined,
    input: Record<string, unknown>
): LeaveStatusUpdate {
    if (!canManageLeaveRequests(role)) {
        throw new Error('Non puoi gestire le richieste di assenza');
    }

    const status = requiredText(input.status);
    if (status !== 'approved' && status !== 'rejected') {
        throw new Error('Stato della richiesta non valido');
    }

    return {
        status,
        rejectionReason: requiredText(input.rejectionReason) || null,
    };
}
