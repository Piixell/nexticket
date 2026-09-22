// Data Access Layer - barrel export
export { getCurrentUserProfile, profileToAppUser } from './auth';
export type { AppUser } from './auth';

export { getProfiles, getProfileById, updateProfile, createProfile, deleteProfile, getTeams, createTeam, updateTeam, deleteTeam } from './profiles';
export type { AppTeam, ProfileUpdateInput, TeamInput } from './profiles';

export { getClients, getClientById, createClientCompany, updateClientCompany, deleteClientCompany } from './clients';
export type { AppClient, ClientInput } from './clients';

export { getClientContacts, createClientContact, updateClientContact, deactivateClientContact } from './client-contacts';
export type { AppClientContact, ClientContactInput } from './client-contacts';

export { listActivities, createActivity, updateActivity, deleteActivity, requestActivityReport } from './activities';
export type { AppActivity, ActivityFilters, ActivityMutationResult, AppActivityReportRequest } from './activities';

export { getCommesse, getCommessaById, getAssignmentsByCommessa, getAllAssignments, createCommessa, updateCommessa, deleteCommessa, createAssignment, deleteAssignment, getTicketsByCommessa, getTimesheetByCommessa } from './commesse';
export type { AppCommessa, AppAssignment, CommessaInput, AssignmentInput } from './commesse';

export { getTickets, getTicketsForClient, getTicketById, getTicketComments, createTicketComment, updateTicketStatus, createTicket, updateTicket, deleteTicket } from './tickets';
export type { AppTicket, AppTicketComment, TicketInput } from './tickets';

export { getTimesheetEntries, createTimesheetEntry, deleteTimesheetEntry } from './timesheet';
export type { AppTimesheetEntry } from './timesheet';

export { createLeaveRequest, getLeaveRequests, updateLeaveRequestStatus } from './leave-requests';
export type { AppLeaveRequest } from './leave-requests';

export { getNotifications, getUnreadCount, markNotificationAsRead, markAllNotificationsRead, deleteNotification, deleteAllReadNotifications, createNotification, createNotificationSafe } from './notifications';
export type { AppNotification, NotificationTypeEnum } from './notifications';

export { getNotificationPreferences, getOrCreateNotificationPreferences, updateNotificationPreference, updateAllNotificationPreferences } from './notification-preferences';
export type { NotificationPreferenceData } from './notification-preferences';

export { getProducts, getProductById, createProduct, updateProduct, deleteProduct } from './products';
export type { AppProduct, ProductInput } from './products';

export { getClientProducts, addClientProduct, removeClientProduct, setClientProducts } from './client-products';

export { getProductModules, createProductModule, updateProductModule, deleteProductModule } from './product-modules';
export type { AppProductModule, ProductModuleInput } from './product-modules';
export {
    getDevelopmentCategories,
    createDevelopmentCategory,
    updateDevelopmentCategory,
} from './development-categories';
export type {
    AppDevelopmentCategory,
    DevelopmentCategoryInput,
} from './development-categories';

export { getClientModules, addClientModule, removeClientModule } from './client-modules';
export type { ClientModulesGroup } from './client-modules';

export { getAppSettings, updateAppSettings, createDefaultAppSettings } from './settings';
export type { AppSettingsData, AppSettingsInput } from './settings';
