import { prisma } from '@/lib/prisma';
import type { LeaveStatus } from '@prisma/client';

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
        include: {
            requestor: { select: { id: true, firstName: true, lastName: true } },
            approver: { select: { id: true, firstName: true, lastName: true } },
        },
    });

    return requests.map(r => ({
        id: r.id,
        requestorId: r.requestorId,
        approverId: r.approverId,
        type: r.type as AppLeaveRequest['type'],
        status: r.status as AppLeaveRequest['status'],
        startDate: dateStr(r.startDate),
        endDate: dateStr(r.endDate),
        notes: r.notes,
        rejectionReason: r.rejectionReason,
        createdAt: r.createdAt.toISOString(),
        requestorFirstName: r.requestor?.firstName,
        requestorLastName: r.requestor?.lastName,
        approverFirstName: r.approver?.firstName,
        approverLastName: r.approver?.lastName,
    }));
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
            ...(rejectionReason ? { rejectionReason } : {}),
        },
    });
}
