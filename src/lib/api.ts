/**
 * Client-side API wrapper for NexTicket.
 * Replaces the Supabase client pattern with fetch calls to Next.js API routes.
 * All functions mirror the old DAL signatures but without the `supabase` parameter.
 */

// ── Helpers ──────────────────────────────────────────────────────────────────

// Cache per deduplicare richieste GET simultanee allo stesso endpoint
const inflightRequests = new Map<string, Promise<unknown>>();

async function apiFetch<T>(
    path: string,
    options?: RequestInit
): Promise<T> {
    const url = `/api${path}`;
    const method = options?.method ?? 'GET';

    // Deduplica solo le richieste GET (le altre sono side-effects)
    if (method === 'GET') {
        const existing = inflightRequests.get(url) as Promise<T> | undefined;
        if (existing) {
            return existing;
        }

        const promise = (async () => {
            try {
                const res = await fetch(url, {
                    credentials: 'include',
                    headers: { 'Content-Type': 'application/json' },
                    ...options,
                });
                if (!res.ok) {
                    const body = await res.json().catch(() => ({}));
                    console.error(`[apiFetch] ${res.status} ${url}`, body);
                    throw new Error(body.error ?? `HTTP ${res.status}`);
                }
                return res.json() as Promise<T>;
            } finally {
                inflightRequests.delete(url);
            }
        })();

        inflightRequests.set(url, promise);
        return promise;
    }

    const res = await fetch(url, {
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        ...options,
    });
    if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        console.error(`[apiFetch] ${res.status} ${url}`, body);
        throw new Error(body.error ?? `HTTP ${res.status}`);
    }
    if (res.status === 204) return undefined as T;
    return res.json() as Promise<T>;
}

const get = <T>(path: string) => apiFetch<T>(path);
const post = <T>(path: string, body: unknown) => apiFetch<T>(path, { method: 'POST', body: JSON.stringify(body) });
const del = <T>(path: string) => apiFetch<T>(path, { method: 'DELETE' });
const patch = <T>(path: string, body: unknown) => apiFetch<T>(path, { method: 'PATCH', body: JSON.stringify(body) });

// ── Re-export types from DAL (no runtime code) ───────────────────────────────
export type { AppUser } from './dal/auth';
export type { AppTeam, ProfileUpdateInput, TeamInput } from './dal/profiles';
export type { AppClient, ClientInput } from './dal/clients';
export type { AppClientContact, ClientContactInput } from './dal/client-contacts';
export type { AppCommessa, AppAssignment, CommessaInput, AssignmentInput } from './dal/commesse';
export type { AppClientCommessa } from './commesse/client-view';
export type { AppCommessaTask, AppCommessaTaskComment, TaskMutationInput } from './dal/commessa-tasks';
export type { AppTicket, AppTicketComment, TicketInput } from './dal/tickets';
export type {
    AppActivity,
    ActivityFilters,
    ActivityMutationResult,
    AppActivityReportRequest,
} from './dal/activities';
export type { ActivityInput, ActivityStatus } from './activities/domain';
export type { LeaveRequestInput, LeaveStatus, LeaveType } from './leave-requests/domain';
export type { AppTimesheetEntry } from './dal/timesheet';
export type { AppLeaveRequest } from './dal/leave-requests';
export type { AppNotification } from './dal/notifications';
export type { AppSettingsData, AppSettingsInput } from './dal/settings';
export type { AppProduct, ProductInput } from './dal/products';
export type { AppProductModule, ProductModuleInput } from './dal/product-modules';
export type { ClientModulesGroup } from './dal/client-modules';
export type {
    AppDevelopmentCategory,
    DevelopmentCategoryInput,
} from './dal/development-categories';

// ── Profiles & Teams ──────────────────────────────────────────────────────────
import type { AppUser } from './dal/auth';
import type { AppTeam, ProfileUpdateInput, TeamInput } from './dal/profiles';

export const getProfiles = () => get<AppUser[]>('/profiles');
export const getProfileById = (id: string) => get<AppUser>(`/profiles/${id}`);
export const updateProfile = (id: string, data: ProfileUpdateInput) => patch<AppUser>(`/profiles/${id}`, data);
export const updateProfileEmail = (id: string, data: { email: string; password: string }) => patch<AppUser>(`/profiles/${id}/email`, data);
export const getTeams = () => get<AppTeam[]>('/teams');
export const createTeam = (data: TeamInput) => post<AppTeam>('/teams', data);
export const updateTeam = (id: string, data: Partial<TeamInput>) => patch<AppTeam>(`/teams/${id}`, data);
export const deleteTeam = (id: string) => del<void>(`/teams/${id}`);

// ── Clients ───────────────────────────────────────────────────────────────────
import type { AppClient, ClientInput } from './dal/clients';
import type { AppClientContact, ClientContactInput } from './dal/client-contacts';

export const getClients = (includeInactive?: boolean) =>
    get<AppClient[]>(`/clients${includeInactive ? '?includeInactive=true' : ''}`);
export const getClientById = (id: string) => get<AppClient>(`/clients/${id}`);
export const createClientCompany = (data: ClientInput) => post<AppClient>('/clients', data);
export const updateClientCompany = (id: string, data: Partial<ClientInput>) => patch<AppClient>(`/clients/${id}`, data);
export const deleteClientCompany = (id: string) => del<void>(`/clients/${id}`);
export const getClientContacts = (clientId: string, includeInactive = false) =>
    get<AppClientContact[]>(
        `/clients/${clientId}/contacts${includeInactive ? '?includeInactive=true' : ''}`
    );
export const createClientContact = (clientId: string, data: ClientContactInput) =>
    post<AppClientContact>(`/clients/${clientId}/contacts`, data);
export const updateClientContact = (
    clientId: string,
    contactId: string,
    data: Partial<ClientContactInput>
) => patch<AppClientContact>(`/clients/${clientId}/contacts/${contactId}`, data);
export const deactivateClientContact = (clientId: string, contactId: string) =>
    del<void>(`/clients/${clientId}/contacts/${contactId}`);

// ── Products ────────────────────────────────────────────────────────────────
import type { AppProduct, ProductInput } from './dal/products';

export const getProducts = () => get<AppProduct[]>('/products');
export const getProductById = (id: string) => get<AppProduct>(`/products/${id}`);
export const createProduct = (data: ProductInput) => post<AppProduct>('/products', data);
export const updateProduct = (id: string, data: Partial<ProductInput>) => patch<AppProduct>(`/products/${id}`, data);
export const deleteProduct = (id: string) => del<void>(`/products/${id}`);

export const getClientProducts = (clientId: string) => get<AppProduct[]>(`/clients/${clientId}/products`);
export const addClientProduct = (clientId: string, productId: string) => post<void>(`/clients/${clientId}/products`, { productId });
export const removeClientProduct = (clientId: string, productId: string) => del<void>(`/clients/${clientId}/products?productId=${productId}`);

// ── Product Modules ──────────────────────────────────────────────────────────
import type { AppProductModule, ProductModuleInput } from './dal/product-modules';

export const getProductModules = (productId: string) => get<AppProductModule[]>(`/products/${productId}/modules`);
export const createProductModule = (productId: string, data: ProductModuleInput) => post<AppProductModule>(`/products/${productId}/modules`, data);
export const updateProductModule = (productId: string, moduleId: string, data: Partial<ProductModuleInput>) => patch<AppProductModule>(`/products/${productId}/modules/${moduleId}`, data);
export const deleteProductModule = (productId: string, moduleId: string) => del<void>(`/products/${productId}/modules/${moduleId}`);

// ── Client Modules ──────────────────────────────────────────────────────────
import type { ClientModulesGroup } from './dal/client-modules';

export const getClientModules = (clientId: string) => get<ClientModulesGroup[]>(`/clients/${clientId}/modules`);
export const addClientModule = (clientId: string, moduleId: string) => post<void>(`/clients/${clientId}/modules`, { moduleId });
export const removeClientModule = (clientId: string, moduleId: string) => del<void>(`/clients/${clientId}/modules?moduleId=${moduleId}`);

// ── Commesse ──────────────────────────────────────────────────────────────────
import type { AppCommessa, AppAssignment, CommessaInput, AssignmentInput } from './dal/commesse';
import type { AppClientCommessa } from './commesse/client-view';
import type { AppCommessaTask, AppCommessaTaskComment, TaskMutationInput } from './dal/commessa-tasks';

export const getCommesse = (status?: string) =>
    get<AppCommessa[]>(`/commesse${status ? `?status=${status}` : ''}`);
export const getCommessaById = (id: string) => get<AppCommessa>(`/commesse/${id}`);
export const getClientCommesse = () => get<AppClientCommessa[]>('/commesse');
export const getClientCommessaById = (id: string) => get<AppClientCommessa>(`/commesse/${id}`);
export const createCommessa = (data: CommessaInput) => post<AppCommessa>('/commesse', data);
export const updateCommessa = (id: string, data: Partial<CommessaInput>) => patch<AppCommessa>(`/commesse/${id}`, data);
export const deleteCommessa = (id: string) => del<void>(`/commesse/${id}`);
export const getAssignmentsByCommessa = (commessaId: string) => get<AppAssignment[]>(`/commesse/${commessaId}/assignments`);
export const getAllAssignments = () => get<AppAssignment[]>('/assignments');
export const createAssignment = (data: AssignmentInput) => post<AppAssignment>('/assignments', data);
export const deleteAssignment = (id: string) => del<void>(`/assignments/${id}`);
export const getTicketsByCommessa = (commessaId: string) => get<AppTicket[]>(`/commesse/${commessaId}/tickets`);
export const getTimesheetByCommessa = (commessaId: string) => get<AppTimesheetEntry[]>(`/commesse/${commessaId}/timesheet`);
export const getCommessaTasks = (commessaId: string) => get<AppCommessaTask[]>(`/commesse/${commessaId}/tasks`);
export const createCommessaTask = (commessaId: string, data: TaskMutationInput) =>
    post<AppCommessaTask>(`/commesse/${commessaId}/tasks`, data);
export const updateCommessaTask = (commessaId: string, taskId: string, data: Partial<TaskMutationInput>) =>
    patch<AppCommessaTask>(`/commesse/${commessaId}/tasks/${taskId}`, data);
export const deleteCommessaTask = (commessaId: string, taskId: string) =>
    del<void>(`/commesse/${commessaId}/tasks/${taskId}`);
export const restoreCommessaTask = (commessaId: string, taskId: string) =>
    post<AppCommessaTask>(`/commesse/${commessaId}/tasks/${taskId}/restore`, {});
export const getTaskComments = (commessaId: string, taskId: string) =>
    get<AppCommessaTaskComment[]>(`/commesse/${commessaId}/tasks/${taskId}/comments`);
export const addTaskComment = (commessaId: string, taskId: string, content: string) =>
    post<AppCommessaTaskComment>(`/commesse/${commessaId}/tasks/${taskId}/comments`, { content });
export const hideTaskComment = (commessaId: string, taskId: string, commentId: string) =>
    del<void>(`/commesse/${commessaId}/tasks/${taskId}/comments/${commentId}`);
export const setPublicReferent = (assignmentId: string, enabled: boolean) =>
    patch<AppAssignment>(`/assignments/${assignmentId}/public-contact`, { enabled });

// ── Tickets ───────────────────────────────────────────────────────────────────
import type { AppTicket, AppTicketComment, TicketInput } from './dal/tickets';
import type { DraftTicketImage } from './tickets/inline-images';

export const getTickets = (type?: AppTicket['type']) =>
    get<AppTicket[]>(`/tickets${type ? `?type=${type}` : ''}`);
export const getTicketsForClient = (clientId: string) => get<AppTicket[]>(`/tickets?clientId=${clientId}`);
export const getTicketById = (id: string) => get<AppTicket>(`/tickets/${id}`);
export const createTicket = (data: TicketInput, images: DraftTicketImage[] = []) => {
    if (!images.length) return post<AppTicket>('/tickets', data);
    const body = new FormData();
    body.append('ticket', JSON.stringify(data));
    body.append('inlineImages', JSON.stringify(images.map(image => image.src)));
    images.forEach((image, index) => body.append(`image:${index}`, image.file));
    return apiFetch<AppTicket>('/tickets', { method: 'POST', headers: {}, body });
};
export const updateTicket = (id: string, data: Partial<TicketInput>) => patch<AppTicket>(`/tickets/${id}`, data);
export const deleteTicket = (id: string) => del<void>(`/tickets/${id}`);
export const getTicketComments = (ticketId: string) => get<AppTicketComment[]>(`/tickets/${ticketId}/comments`);
export const createTicketComment = (ticketId: string, authorId: string, content: string) =>
    post<void>(`/tickets/${ticketId}/comments`, { authorId, content });
export const updateTicketStatus = (ticketId: string, status: AppTicket['status']) =>
    patch<void>(`/tickets/${ticketId}/status`, { status });

// ── Sviluppo ────────────────────────────────────────────────────────────────
import type {
    AppDevelopmentCategory,
    DevelopmentCategoryInput,
} from './dal/development-categories';

export const getDevelopmentCategories = (includeInactive?: boolean) =>
    get<AppDevelopmentCategory[]>(
        `/development/categories${includeInactive ? '?includeInactive=true' : ''}`
    );
export const createDevelopmentCategory = (data: DevelopmentCategoryInput) =>
    post<AppDevelopmentCategory>('/development/categories', data);
export const updateDevelopmentCategory = (
    id: string,
    data: Partial<DevelopmentCategoryInput>
) => patch<AppDevelopmentCategory>(`/development/categories/${id}`, data);

// ── Ticket Attachments ────────────────────────────────────────────────────────
export type { AppTicketAttachment } from './dal/ticket-attachments';

export const getTicketAttachments = (ticketId: string) =>
    get<import('./dal/ticket-attachments').AppTicketAttachment[]>(`/tickets/${ticketId}/attachments`);

export const uploadTicketAttachment = async (ticketId: string, file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    const res = await fetch(`/api/tickets/${ticketId}/attachments`, {
        credentials: 'include',
        method: 'POST',
        body: formData,
    });
    if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? `HTTP ${res.status}`);
    }
    return res.json() as Promise<import('./dal/ticket-attachments').AppTicketAttachment>;
};

export const deleteTicketAttachment = (ticketId: string, attachmentId: string) =>
    del<void>(`/tickets/${ticketId}/attachments/${attachmentId}`);

// ── Attività canoniche ──────────────────────────────────────────────────────
import type {
    AppActivity,
    ActivityFilters,
    ActivityMutationResult,
    AppActivityReportRequest,
} from './dal/activities';
import type { ActivityInput } from './activities/domain';

export const getActivities = (filters: ActivityFilters = {}) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
        if (value) params.set(key, String(value));
    });
    return get<AppActivity[]>(`/activities${params.size ? `?${params}` : ''}`);
};
export const createActivity = (data: ActivityInput) =>
    post<ActivityMutationResult>('/activities', data);
export const updateActivity = (id: string, data: ActivityInput) =>
    patch<ActivityMutationResult>(`/activities/${id}`, data);
export const deleteActivity = (id: string) => del<void>(`/activities/${id}`);
export const createActivityReportRequest = (activityId: string) =>
    post<AppActivityReportRequest>(`/activities/${activityId}/report-requests`, {});

// ── Timesheet ─────────────────────────────────────────────────────────────────
import type { AppTimesheetEntry } from './dal/timesheet';

export const getTimesheetEntries = (filters?: { userId?: string; startDate?: string; endDate?: string; commessaId?: string }) => {
    const params = new URLSearchParams();
    if (filters?.userId) params.set('userId', filters.userId);
    if (filters?.startDate) params.set('startDate', filters.startDate);
    if (filters?.endDate) params.set('endDate', filters.endDate);
    if (filters?.commessaId) params.set('commessaId', filters.commessaId);
    return get<AppTimesheetEntry[]>(`/timesheet${params.size ? `?${params}` : ''}`);
};
export const getTimesheetEntryById = (id: string) => get<AppTimesheetEntry>(`/timesheet/${id}`);
export const createTimesheetEntry = (data: {
    userId: string;
    commessaId?: string | null;
    ticketId?: string | null;
    date: string;
    hours: number;
    description?: string | null;
    billable?: boolean;
}) => post<AppTimesheetEntry>('/timesheet', data);
export const updateTimesheetEntry = (id: string, data: {
    commessaId?: string | null;
    ticketId?: string | null;
    date?: string;
    hours?: number;
    description?: string | null;
    billable?: boolean;
}) => patch<AppTimesheetEntry>(`/timesheet/${id}`, data);
export const approveTimesheetEntry = (id: string) => patch<AppTimesheetEntry>(`/timesheet/${id}`, { action: 'approve' });
export const deleteTimesheetEntry = (id: string) => del<void>(`/timesheet/${id}`);

// ── Leave Requests ────────────────────────────────────────────────────────────
import type { AppLeaveRequest } from './dal/leave-requests';
import type { LeaveRequestInput } from './leave-requests/domain';

export const getLeaveRequests = (filters?: { status?: string; requestorId?: string }) => {
    const params = new URLSearchParams();
    if (filters?.status) params.set('status', filters.status);
    if (filters?.requestorId) params.set('requestorId', filters.requestorId);
    return get<AppLeaveRequest[]>(`/leave-requests${params.size ? `?${params}` : ''}`);
};
export const createLeaveRequest = (input: LeaveRequestInput) =>
    post<AppLeaveRequest>('/leave-requests', input);
export const updateLeaveRequestStatus = (id: string, status: string, rejectionReason?: string) =>
    patch<void>(`/leave-requests/${id}`, { status, rejectionReason });

// ── Notifications ─────────────────────────────────────────────────────────────
import type { AppNotification } from './dal/notifications';

export const getNotifications = (userId: string, options?: { limit?: number; unreadOnly?: boolean }) => {
    const params = new URLSearchParams({ userId });
    if (options?.unreadOnly) params.set('unreadOnly', 'true');
    if (options?.limit) params.set('limit', String(options.limit));
    return get<AppNotification[]>(`/notifications?${params}`);
};
export const markNotificationAsRead = (id: string) => patch<void>(`/notifications/${id}`, { read: true });
export const markAllNotificationsRead = (userId: string) => patch<void>('/notifications/read-all', { userId });
export const deleteNotification = (id: string) => del<void>(`/notifications/${id}`);
export const deleteAllReadNotifications = (userId: string) => del<void>(`/notifications/read-all?userId=${userId}`);

// ── Settings ──────────────────────────────────────────────────────────────────
import type { AppSettingsData, AppSettingsInput } from './dal/settings';

export const getAppSettings = () => get<AppSettingsData | null>('/settings');
export const updateAppSettings = (id: string, data: AppSettingsInput) => patch<AppSettingsData>(`/settings/${id}`, data);
export const createDefaultAppSettings = () => post<AppSettingsData>('/settings', {});

// ── Dashboard ────────────────────────────────────────────────────────────────
export interface DashboardData {
    ticketChartData: { day: string; received: number; solved: number }[];
    efficiency: {
        firstReplyTime: { value: string; trend: 'up' | 'down' | 'neutral'; trendValue: string };
        resolutionTime: { value: string; trend: 'up' | 'down' | 'neutral'; trendValue: string };
        oneTouchRate: { value: string; trend: 'up' | 'down' | 'neutral'; trendValue: string };
        waitTime: { value: string; trend: 'up' | 'down' | 'neutral'; trendValue: string };
    };
    topSolvers: { name: string; tickets: number }[];
}

export const getDashboardData = () => get<DashboardData>('/dashboard');
