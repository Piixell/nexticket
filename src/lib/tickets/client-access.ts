import type { AppTicket } from '@/lib/dal/tickets';

export function presentTicketToClient(ticket: AppTicket): AppTicket {
    return {
        ...ticket,
        estimatedHours: null,
        actualHours: 0,
        dueDate: null,
        tags: [],
    };
}
