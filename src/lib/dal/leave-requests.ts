import { Prisma } from '@prisma/client';
import type { LeaveStatus } from '@prisma/client';

import {
    normalizeLeaveRequestInput,
    type LeaveRequestActor,
} from '@/lib/leave-requests/domain';
import { prisma } from '@/lib/prisma';

export interface AppLeaveRequest {
    id: string;
    requestorId: string;
    approverId: string | null;
    type: 'ferie' | 'permesso' | 'smart_working' | 'malattia';
    status: 'pending' | 'approved' | 'rejected';
    startDate: string;
    endDate: string;
    notes: string | null;
    rejectionReason: string | null;
    createdAt: string;
    requestorFirstName?: string;
    requestorLastName?: string;
    approverFirstName?: string;
    approverLastName?: string;
}

function dateStr(d: Date | string): string {
    if (d instanceof Date) return d.toISOString().split('T')[0];
    return d;
}

const leaveRequestInclude = {
    requestor: { select: { id: true, firstName: true, lastName: true } },
    approver: { select: { id: true, firstName: true, lastName: true } },
} satisfies Prisma.LeaveRequestInclude;

type LeaveRequestRow = Prisma.LeaveRequestGetPayload<{ include: typeof leaveRequestInclude }>;

function mapLeaveRequest(row: LeaveRequestRow): AppLeaveRequest {
    return {
        id: row.id,
        requestorId: row.requestorId,
        approverId: row.approverId,
        type: row.type as AppLeaveRequest['type'],
        status: row.status as AppLeaveRequest['status'],
        startDate: dateStr(row.startDate),
        endDate: dateStr(row.endDate),
        notes: row.notes,
        rejectionReason: row.rejectionReason,
        createdAt: row.createdAt.toISOString(),
        requestorFirstName: row.requestor?.firstName,
        requestorLastName: row.requestor?.lastName,
        approverFirstName: row.approver?.firstName,
        approverLastName: row.approver?.lastName,
    };
}

export async function getLeaveRequests(filters?: {
    status?: LeaveStatus;
    requestorId?: string;
}): Promise<AppLeaveRequest[]> {
    const requests = await prisma.leaveRequest.findMany({
        where: {
            ...(filters?.status ? { status: filters.status } : {}),
            ...(filters?.requestorId ? { requestorId: filters.requestorId } : {}),
        },
        orderBy: { createdAt: 'desc' },
        include: leaveRequestInclude,
    });

    return requests.map(mapLeaveRequest);
}

export async function createLeaveRequest(
    actor: LeaveRequestActor,
    input: Record<string, unknown>
): Promise<AppLeaveRequest> {
    const normalized = normalizeLeaveRequestInput(actor, input);
    const requestor = await prisma.profile.findFirst({
        where: {
            id: normalized.requestorId,
            isActive: true,
            role: { in: ['admin', 'manager', 'employee'] },
        },
        select: { id: true },
    });
    if (!requestor) throw new Error('Utente non valido per la richiesta di assenza');

    const created = await prisma.leaveRequest.create({
        data: {
            requestorId: normalized.requestorId,
            type: normalized.type,
            startDate: new Date(`${normalized.startDate}T00:00:00.000Z`),
            endDate: new Date(`${normalized.endDate}T00:00:00.000Z`),
            notes: normalized.notes,
        },
        include: leaveRequestInclude,
    });
    return mapLeaveRequest(created);
}

export async function updateLeaveRequestStatus(
    id: string,
    status: 'approved' | 'rejected',
    approverId: string,
    rejectionReason?: string
): Promise<void> {
    await prisma.leaveRequest.update({
        where: { id },
        data: {
            status: status as LeaveStatus,
            approverId,
            rejectionReason: status === 'rejected' ? rejectionReason ?? null : null,
        },
    });
}
