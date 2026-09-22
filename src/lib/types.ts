// NexTicket - TypeScript Types

export type Role = 'ADMIN' | 'MANAGER' | 'EMPLOYEE' | 'CLIENT';

export type LeaveType = 'FERIE' | 'PERMESSO' | 'SMART_WORKING' | 'MALATTIA';
export type LeaveStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export type TicketStatus = 'OPEN' | 'IN_PROGRESS' | 'WAITING' | 'CLOSED';
export type TicketPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export type NotificationType =
  | 'TICKET_ASSIGNED'
  | 'TICKET_UPDATED'
  | 'LEAVE_REQUESTED'
  | 'LEAVE_APPROVED'
  | 'LEAVE_REJECTED'
  | 'BUDGET_WARNING'
  | 'DEADLINE_APPROACHING'
  | 'COMMENT_ADDED';

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: Role;
  avatar?: string;
  phone?: string;
  position?: string;
  department?: string;
  teamId?: string;
  isActive: boolean;
  createdAt: string;
}

export interface Team {
  id: string;
  name: string;
  color: string;
  managerId?: string;
  manager?: User;
  members?: User[];
}

export interface Commessa {
  id: string;
  code: string;
  name: string;
  clientName: string;
  description?: string;
  budgetHours: number;
  budgetEuro: number;
  hourlyRate: number;
  marginExpected: number;
  startDate: string;
  endDate: string;
  status: 'active' | 'completed' | 'on_hold' | 'cancelled';
  progress: number;
  teamId?: string;
  team?: Team;
  hoursConsumed?: number;
  costConsumed?: number;
}

export interface CommessaAssignment {
  id: string;
  userId: string;
  commessaId: string;
  role: string;
  hoursAllocated: number;
  startDate: string;
  endDate: string;
  user?: User;
  commessa?: Commessa;
}

export interface Ticket {
  id: string;
  code: string;
  title: string;
  description?: string;
  status: TicketStatus;
  priority: TicketPriority;
  estimatedHours?: number;
  actualHours: number;
  dueDate?: string;
  tags: string[];
  commessaId: string;
  commessa?: Commessa;
  assigneeId?: string;
  assignee?: User;
  creatorId: string;
  creator?: User;
  comments?: TicketComment[];
  createdAt: string;
  updatedAt: string;
}

export interface TicketComment {
  id: string;
  content: string;
  ticketId: string;
  authorId: string;
  author?: User;
  createdAt: string;
}

export interface TimesheetEntry {
  id: string;
  date: string;
  hours: number;
  description?: string;
  billable: boolean;
  approved: boolean;
  userId: string;
  user?: User;
  commessaId: string | null;
  commessa?: Commessa;
  ticketId?: string;
  ticket?: Ticket;
}

export interface LeaveRequest {
  id: string;
  type: LeaveType;
  status: LeaveStatus;
  startDate: string;
  endDate: string;
  notes?: string;
  requestorId: string;
  requestor?: User;
  approverId?: string;
  approver?: User;
  createdAt: string;
}

export interface KanbanBoard {
  id: string;
  name: string;
  commessaId: string;
  columns: KanbanColumn[];
}

export interface KanbanColumn {
  id: string;
  title: string;
  order: number;
  color: string;
  boardId: string;
  cards: KanbanCard[];
}

export interface KanbanCard {
  id: string;
  title: string;
  description?: string;
  order: number;
  priority: TicketPriority;
  dueDate?: string;
  tags: string[];
  checklist?: ChecklistItem[];
  columnId: string;
  assigneeId?: string;
  assignee?: User;
}

export interface ChecklistItem {
  id: string;
  text: string;
  completed: boolean;
}

export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  read: boolean;
  link?: string;
  userId: string;
  createdAt: string;
}

// Dashboard KPIs
export interface DashboardKPI {
  totalCommesse: number;
  activeCommesse: number;
  totalTickets: number;
  openTickets: number;
  hoursThisWeek: number;
  pendingLeaves: number;
  budgetUtilization: number;
  avgMargin: number;
}

// Navigation items
export interface NavItem {
  title: string;
  href: string;
  icon: string;
  roles: Role[];
  badge?: number;
}
