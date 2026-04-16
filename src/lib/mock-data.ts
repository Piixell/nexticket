// NexTicket - Mock Data for demo purposes
import {
    User, Team, Commessa, Ticket, TimesheetEntry,
    LeaveRequest, KanbanBoard, Notification, CommessaAssignment,
    TicketComment
} from './types';

// ==========================================
// USERS
// ==========================================
export const mockUsers: User[] = [
    {
        id: 'usr_1',
        email: 'marco.rossi@nexticket.it',
        firstName: 'Marco',
        lastName: 'Rossi',
        role: 'ADMIN',
        avatar: '',
        phone: '+39 02 1234567',
        position: 'CTO',
        department: 'Direzione',
        teamId: 'team_1',
        isActive: true,
        createdAt: '2024-01-15T08:00:00Z',
    },
    {
        id: 'usr_2',
        email: 'giulia.bianchi@nexticket.it',
        firstName: 'Giulia',
        lastName: 'Bianchi',
        role: 'MANAGER',
        avatar: '',
        phone: '+39 02 2345678',
        position: 'Project Manager',
        department: 'Sviluppo',
        teamId: 'team_1',
        isActive: true,
        createdAt: '2024-02-01T08:00:00Z',
    },
    {
        id: 'usr_3',
        email: 'luca.verdi@nexticket.it',
        firstName: 'Luca',
        lastName: 'Verdi',
        role: 'EMPLOYEE',
        avatar: '',
        phone: '+39 02 3456789',
        position: 'Senior Developer',
        department: 'Sviluppo',
        teamId: 'team_1',
        isActive: true,
        createdAt: '2024-02-15T08:00:00Z',
    },
    {
        id: 'usr_4',
        email: 'sara.ferrari@nexticket.it',
        firstName: 'Sara',
        lastName: 'Ferrari',
        role: 'EMPLOYEE',
        avatar: '',
        phone: '+39 02 4567890',
        position: 'UX Designer',
        department: 'Design',
        teamId: 'team_2',
        isActive: true,
        createdAt: '2024-03-01T08:00:00Z',
    },
    {
        id: 'usr_5',
        email: 'andrea.colombo@nexticket.it',
        firstName: 'Andrea',
        lastName: 'Colombo',
        role: 'EMPLOYEE',
        avatar: '',
        phone: '+39 02 5678901',
        position: 'Backend Developer',
        department: 'Sviluppo',
        teamId: 'team_1',
        isActive: true,
        createdAt: '2024-03-10T08:00:00Z',
    },
    {
        id: 'usr_6',
        email: 'elena.russo@nexticket.it',
        firstName: 'Elena',
        lastName: 'Russo',
        role: 'MANAGER',
        avatar: '',
        phone: '+39 02 6789012',
        position: 'Team Lead Design',
        department: 'Design',
        teamId: 'team_2',
        isActive: true,
        createdAt: '2024-03-15T08:00:00Z',
    },
    {
        id: 'usr_7',
        email: 'cliente@acmecorp.it',
        firstName: 'Paolo',
        lastName: 'Neri',
        role: 'CLIENT',
        avatar: '',
        position: 'Responsabile IT',
        department: 'IT',
        isActive: true,
        createdAt: '2024-04-01T08:00:00Z',
    },
    {
        id: 'usr_8',
        email: 'francesca.moretti@nexticket.it',
        firstName: 'Francesca',
        lastName: 'Moretti',
        role: 'EMPLOYEE',
        avatar: '',
        phone: '+39 02 7890123',
        position: 'Frontend Developer',
        department: 'Sviluppo',
        teamId: 'team_1',
        isActive: true,
        createdAt: '2024-04-15T08:00:00Z',
    },
];

// ==========================================
// TEAMS
// ==========================================
export const mockTeams: Team[] = [
    {
        id: 'team_1',
        name: 'Team Sviluppo',
        color: '#3B82F6',
        managerId: 'usr_2',
    },
    {
        id: 'team_2',
        name: 'Team Design',
        color: '#8B5CF6',
        managerId: 'usr_6',
    },
    {
        id: 'team_3',
        name: 'Team QA',
        color: '#10B981',
    },
];

// ==========================================
// COMMESSE
// ==========================================
export const mockCommesse: Commessa[] = [
    {
        id: 'com_1',
        code: 'COM-2024-001',
        name: 'Portale E-Commerce ACME',
        clientName: 'ACME Corp',
        description: 'Sviluppo completo portale e-commerce con CMS integrato',
        budgetHours: 800,
        budgetEuro: 64000,
        hourlyRate: 80,
        marginExpected: 35,
        startDate: '2024-06-01',
        endDate: '2025-03-31',
        status: 'active',
        progress: 62,
        teamId: 'team_1',
        hoursConsumed: 496,
        costConsumed: 39680,
    },
    {
        id: 'com_2',
        code: 'COM-2024-002',
        name: 'App Mobile Banking',
        clientName: 'Banca Futuro',
        description: 'Applicazione mobile per internet banking con autenticazione biometrica',
        budgetHours: 1200,
        budgetEuro: 120000,
        hourlyRate: 100,
        marginExpected: 40,
        startDate: '2024-07-15',
        endDate: '2025-06-30',
        status: 'active',
        progress: 38,
        teamId: 'team_1',
        hoursConsumed: 456,
        costConsumed: 45600,
    },
    {
        id: 'com_3',
        code: 'COM-2024-003',
        name: 'Redesign UX Dashboard',
        clientName: 'DataVision Srl',
        description: 'Redesign completo della dashboard analytics con focus su usabilità',
        budgetHours: 400,
        budgetEuro: 36000,
        hourlyRate: 90,
        marginExpected: 30,
        startDate: '2024-09-01',
        endDate: '2025-01-31',
        status: 'active',
        progress: 85,
        teamId: 'team_2',
        hoursConsumed: 340,
        costConsumed: 30600,
    },
    {
        id: 'com_4',
        code: 'COM-2024-004',
        name: 'Integrazione API Logistics',
        clientName: 'LogiTech Spa',
        description: 'Integrazione sistemi logistici con API REST e tracking real-time',
        budgetHours: 500,
        budgetEuro: 40000,
        hourlyRate: 80,
        marginExpected: 28,
        startDate: '2024-10-01',
        endDate: '2025-04-30',
        status: 'active',
        progress: 45,
        teamId: 'team_1',
        hoursConsumed: 225,
        costConsumed: 18000,
    },
    {
        id: 'com_5',
        code: 'COM-2023-012',
        name: 'CRM Custom',
        clientName: 'SalesForce Italia',
        description: 'CRM personalizzato con moduli vendite, supporto e marketing',
        budgetHours: 600,
        budgetEuro: 48000,
        hourlyRate: 80,
        marginExpected: 32,
        startDate: '2023-11-01',
        endDate: '2024-09-30',
        status: 'completed',
        progress: 100,
        teamId: 'team_1',
        hoursConsumed: 580,
        costConsumed: 46400,
    },
    {
        id: 'com_6',
        code: 'COM-2025-001',
        name: 'Piattaforma IoT Smart Factory',
        clientName: 'IndusTech Srl',
        description: 'Dashboard IoT per monitoraggio impianti industriali',
        budgetHours: 1000,
        budgetEuro: 90000,
        hourlyRate: 90,
        marginExpected: 38,
        startDate: '2025-01-15',
        endDate: '2025-12-31',
        status: 'active',
        progress: 12,
        teamId: 'team_1',
        hoursConsumed: 120,
        costConsumed: 10800,
    },
];

// ==========================================
// TICKETS
// ==========================================
export const mockTickets: Ticket[] = [
    {
        id: 'tkt_1',
        code: 'TKT-001',
        title: 'Implementazione carrello acquisti',
        description: 'Sviluppo del modulo carrello con gestione quantità, sconti e codici promo',
        status: 'IN_PROGRESS',
        priority: 'HIGH',
        estimatedHours: 40,
        actualHours: 28,
        dueDate: '2025-03-15',
        tags: ['frontend', 'e-commerce'],
        commessaId: 'com_1',
        assigneeId: 'usr_3',
        creatorId: 'usr_2',
        createdAt: '2025-01-10T09:00:00Z',
        updatedAt: '2025-02-20T14:30:00Z',
    },
    {
        id: 'tkt_2',
        code: 'TKT-002',
        title: 'Integrazione gateway di pagamento',
        description: 'Integrare Stripe e PayPal come gateway di pagamento con gestione 3D-Secure',
        status: 'OPEN',
        priority: 'CRITICAL',
        estimatedHours: 60,
        actualHours: 0,
        dueDate: '2025-03-20',
        tags: ['backend', 'payments'],
        commessaId: 'com_1',
        assigneeId: 'usr_5',
        creatorId: 'usr_2',
        createdAt: '2025-01-15T10:00:00Z',
        updatedAt: '2025-01-15T10:00:00Z',
    },
    {
        id: 'tkt_3',
        code: 'TKT-003',
        title: 'Autenticazione biometrica iOS',
        description: 'Implementare Face ID e Touch ID per l\'app iOS',
        status: 'IN_PROGRESS',
        priority: 'HIGH',
        estimatedHours: 30,
        actualHours: 18,
        dueDate: '2025-04-01',
        tags: ['mobile', 'security'],
        commessaId: 'com_2',
        assigneeId: 'usr_3',
        creatorId: 'usr_2',
        createdAt: '2025-01-20T08:30:00Z',
        updatedAt: '2025-02-18T16:00:00Z',
    },
    {
        id: 'tkt_4',
        code: 'TKT-004',
        title: 'Design sistema di grafici interattivi',
        description: 'Prototipazione e design dei componenti grafici della dashboard',
        status: 'WAITING',
        priority: 'MEDIUM',
        estimatedHours: 25,
        actualHours: 15,
        dueDate: '2025-02-28',
        tags: ['design', 'charts'],
        commessaId: 'com_3',
        assigneeId: 'usr_4',
        creatorId: 'usr_6',
        createdAt: '2025-01-05T11:00:00Z',
        updatedAt: '2025-02-15T09:00:00Z',
    },
    {
        id: 'tkt_5',
        code: 'TKT-005',
        title: 'API REST tracking spedizioni',
        description: 'Endpoint per monitoraggio real-time di spedizioni e ordini',
        status: 'IN_PROGRESS',
        priority: 'HIGH',
        estimatedHours: 35,
        actualHours: 12,
        dueDate: '2025-03-31',
        tags: ['backend', 'api'],
        commessaId: 'com_4',
        assigneeId: 'usr_5',
        creatorId: 'usr_2',
        createdAt: '2025-02-01T09:00:00Z',
        updatedAt: '2025-02-22T11:30:00Z',
    },
    {
        id: 'tkt_6',
        code: 'TKT-006',
        title: 'Ottimizzazione performance query SQL',
        description: 'Ottimizzare le query più lente della dashboard analytics',
        status: 'OPEN',
        priority: 'MEDIUM',
        estimatedHours: 15,
        actualHours: 0,
        tags: ['backend', 'performance'],
        commessaId: 'com_3',
        assigneeId: 'usr_5',
        creatorId: 'usr_1',
        createdAt: '2025-02-10T14:00:00Z',
        updatedAt: '2025-02-10T14:00:00Z',
    },
    {
        id: 'tkt_7',
        code: 'TKT-007',
        title: 'Layout responsive pagina prodotto',
        description: 'Rendere la pagina prodotto perfettamente responsive su tutti i dispositivi',
        status: 'CLOSED',
        priority: 'MEDIUM',
        estimatedHours: 20,
        actualHours: 18,
        tags: ['frontend', 'responsive'],
        commessaId: 'com_1',
        assigneeId: 'usr_8',
        creatorId: 'usr_2',
        createdAt: '2024-12-15T08:00:00Z',
        updatedAt: '2025-01-20T17:00:00Z',
    },
    {
        id: 'tkt_8',
        code: 'TKT-008',
        title: 'Setup dashboard IoT sensori',
        description: 'Configurazione iniziale dashboard per visualizzazione dati sensori industriali',
        status: 'OPEN',
        priority: 'HIGH',
        estimatedHours: 50,
        actualHours: 0,
        dueDate: '2025-04-15',
        tags: ['iot', 'dashboard'],
        commessaId: 'com_6',
        assigneeId: 'usr_3',
        creatorId: 'usr_1',
        createdAt: '2025-02-20T10:00:00Z',
        updatedAt: '2025-02-20T10:00:00Z',
    },
    {
        id: 'tkt_9',
        code: 'TKT-009',
        title: 'Test di sicurezza penetration',
        description: 'Eseguire test di sicurezza completi sull\'app mobile banking',
        status: 'OPEN',
        priority: 'CRITICAL',
        estimatedHours: 40,
        actualHours: 0,
        dueDate: '2025-05-01',
        tags: ['security', 'testing'],
        commessaId: 'com_2',
        creatorId: 'usr_1',
        createdAt: '2025-02-22T09:00:00Z',
        updatedAt: '2025-02-22T09:00:00Z',
    },
    {
        id: 'tkt_10',
        code: 'TKT-010',
        title: 'Migrazione database legacy',
        description: 'Migrazione dati dal vecchio CRM al nuovo sistema',
        status: 'CLOSED',
        priority: 'HIGH',
        estimatedHours: 30,
        actualHours: 35,
        tags: ['backend', 'migration'],
        commessaId: 'com_5',
        assigneeId: 'usr_5',
        creatorId: 'usr_1',
        createdAt: '2024-06-01T08:00:00Z',
        updatedAt: '2024-08-15T16:00:00Z',
    },
];

// ==========================================
// TICKET COMMENTS
// ==========================================
export const mockTicketComments: TicketComment[] = [
    {
        id: 'cmt_1',
        content: 'Ho iniziato l\'implementazione del carrello. La struttura base è pronta.',
        ticketId: 'tkt_1',
        authorId: 'usr_3',
        createdAt: '2025-01-12T10:00:00Z',
    },
    {
        id: 'cmt_2',
        content: 'Ottimo lavoro! Ricorda di gestire anche i codici sconto.',
        ticketId: 'tkt_1',
        authorId: 'usr_2',
        createdAt: '2025-01-12T14:30:00Z',
    },
    {
        id: 'cmt_3',
        content: 'In attesa della documentazione API da parte del cliente per la parte biometrica.',
        ticketId: 'tkt_3',
        authorId: 'usr_3',
        createdAt: '2025-02-15T11:00:00Z',
    },
];

// ==========================================
// TIMESHEET ENTRIES
// ==========================================

function generateTimesheetEntries(): TimesheetEntry[] {
    const entries: TimesheetEntry[] = [];
    const users = ['usr_3', 'usr_4', 'usr_5', 'usr_8'];
    const commesse = ['com_1', 'com_2', 'com_3', 'com_4', 'com_6'];
    const descriptions = [
        'Sviluppo componenti frontend',
        'Backend API implementation',
        'Code review e refactoring',
        'Meeting di allineamento',
        'Testing e debug',
        'Design wireframes',
        'Documentazione tecnica',
        'Deploy e configurazione',
    ];

    let id = 1;
    // Generate entries for the last 30 days
    for (let dayOffset = 0; dayOffset < 30; dayOffset++) {
        const date = new Date();
        date.setDate(date.getDate() - dayOffset);
        // Skip weekends
        if (date.getDay() === 0 || date.getDay() === 6) continue;

        for (const userId of users) {
            const numEntries = Math.floor(Math.random() * 2) + 1;
            for (let j = 0; j < numEntries; j++) {
                const commessaId = commesse[Math.floor(Math.random() * commesse.length)];
                entries.push({
                    id: `ts_${id++}`,
                    date: date.toISOString().split('T')[0],
                    hours: [2, 3, 4, 5, 6][Math.floor(Math.random() * 5)],
                    description: descriptions[Math.floor(Math.random() * descriptions.length)],
                    billable: Math.random() > 0.15,
                    approved: dayOffset > 7,
                    userId,
                    commessaId,
                });
            }
        }
    }
    return entries;
}

export const mockTimesheetEntries: TimesheetEntry[] = generateTimesheetEntries();

// ==========================================
// LEAVE REQUESTS
// ==========================================
export const mockLeaveRequests: LeaveRequest[] = [
    {
        id: 'leave_1',
        type: 'FERIE',
        status: 'APPROVED',
        startDate: '2025-03-10',
        endDate: '2025-03-14',
        notes: 'Vacanza in famiglia',
        requestorId: 'usr_3',
        approverId: 'usr_2',
        createdAt: '2025-02-01T09:00:00Z',
    },
    {
        id: 'leave_2',
        type: 'SMART_WORKING',
        status: 'APPROVED',
        startDate: '2025-02-26',
        endDate: '2025-02-26',
        notes: 'Lavoro da casa',
        requestorId: 'usr_4',
        approverId: 'usr_6',
        createdAt: '2025-02-20T10:00:00Z',
    },
    {
        id: 'leave_3',
        type: 'PERMESSO',
        status: 'PENDING',
        startDate: '2025-03-05',
        endDate: '2025-03-05',
        notes: 'Visita medica',
        requestorId: 'usr_5',
        createdAt: '2025-02-22T14:00:00Z',
    },
    {
        id: 'leave_4',
        type: 'FERIE',
        status: 'PENDING',
        startDate: '2025-04-21',
        endDate: '2025-04-25',
        notes: 'Ponte 25 aprile',
        requestorId: 'usr_8',
        createdAt: '2025-02-18T11:00:00Z',
    },
    {
        id: 'leave_5',
        type: 'MALATTIA',
        status: 'APPROVED',
        startDate: '2025-02-17',
        endDate: '2025-02-18',
        notes: 'Influenza',
        requestorId: 'usr_3',
        approverId: 'usr_2',
        createdAt: '2025-02-17T08:00:00Z',
    },
    {
        id: 'leave_6',
        type: 'SMART_WORKING',
        status: 'APPROVED',
        startDate: '2025-02-27',
        endDate: '2025-02-28',
        requestorId: 'usr_5',
        approverId: 'usr_2',
        createdAt: '2025-02-24T09:00:00Z',
    },
];

// ==========================================
// KANBAN BOARDS
// ==========================================
export const mockKanbanBoards: KanbanBoard[] = [
    {
        id: 'kb_1',
        name: 'Portale E-Commerce ACME',
        commessaId: 'com_1',
        columns: [
            {
                id: 'col_1',
                title: 'To Do',
                order: 0,
                color: '#6B7280',
                boardId: 'kb_1',
                cards: [
                    {
                        id: 'card_1',
                        title: 'Configurazione SEO',
                        description: 'Setup meta tags e sitemap dinamica',
                        order: 0,
                        priority: 'MEDIUM',
                        dueDate: '2025-03-20',
                        tags: ['seo', 'frontend'],
                        columnId: 'col_1',
                        assigneeId: 'usr_8',
                        checklist: [
                            { id: 'cl_1', text: 'Meta tags dinamici', completed: false },
                            { id: 'cl_2', text: 'Sitemap XML', completed: false },
                            { id: 'cl_3', text: 'Schema.org markup', completed: false },
                        ],
                    },
                    {
                        id: 'card_2',
                        title: 'Sistema di notifiche email',
                        description: 'Template email per ordini, spedizioni e promozioni',
                        order: 1,
                        priority: 'LOW',
                        tags: ['backend', 'email'],
                        columnId: 'col_1',
                        assigneeId: 'usr_5',
                    },
                ],
            },
            {
                id: 'col_2',
                title: 'In Progress',
                order: 1,
                color: '#3B82F6',
                boardId: 'kb_1',
                cards: [
                    {
                        id: 'card_3',
                        title: 'Carrello acquisti avanzato',
                        description: 'Wish list, salva per dopo, coupon multipli',
                        order: 0,
                        priority: 'HIGH',
                        dueDate: '2025-03-15',
                        tags: ['frontend', 'e-commerce'],
                        columnId: 'col_2',
                        assigneeId: 'usr_3',
                        checklist: [
                            { id: 'cl_4', text: 'Wish list', completed: true },
                            { id: 'cl_5', text: 'Salva per dopo', completed: true },
                            { id: 'cl_6', text: 'Coupon multipli', completed: false },
                            { id: 'cl_7', text: 'Calcolo spedizione', completed: false },
                        ],
                    },
                    {
                        id: 'card_4',
                        title: 'Dashboard admin ordini',
                        description: 'Pannello gestione ordini per gli admin del negozio',
                        order: 1,
                        priority: 'HIGH',
                        tags: ['frontend', 'admin'],
                        columnId: 'col_2',
                        assigneeId: 'usr_8',
                    },
                ],
            },
            {
                id: 'col_3',
                title: 'Review',
                order: 2,
                color: '#F59E0B',
                boardId: 'kb_1',
                cards: [
                    {
                        id: 'card_5',
                        title: 'Catalogo prodotti',
                        description: 'Pagine di listing con filtri e ricerca avanzata',
                        order: 0,
                        priority: 'MEDIUM',
                        tags: ['frontend'],
                        columnId: 'col_3',
                        assigneeId: 'usr_3',
                    },
                ],
            },
            {
                id: 'col_4',
                title: 'Done',
                order: 3,
                color: '#10B981',
                boardId: 'kb_1',
                cards: [
                    {
                        id: 'card_6',
                        title: 'Setup progetto e CI/CD',
                        description: 'Configurazione iniziale Next.js, GitHub Actions, staging',
                        order: 0,
                        priority: 'HIGH',
                        tags: ['devops'],
                        columnId: 'col_4',
                        assigneeId: 'usr_5',
                    },
                    {
                        id: 'card_7',
                        title: 'Autenticazione utenti',
                        description: 'Login, registrazione, reset password, OAuth',
                        order: 1,
                        priority: 'CRITICAL',
                        tags: ['backend', 'security'],
                        columnId: 'col_4',
                        assigneeId: 'usr_5',
                    },
                    {
                        id: 'card_8',
                        title: 'Layout responsive base',
                        description: 'Header, footer, navigation, sidebar responsive',
                        order: 2,
                        priority: 'HIGH',
                        tags: ['frontend', 'responsive'],
                        columnId: 'col_4',
                        assigneeId: 'usr_8',
                    },
                ],
            },
        ],
    },
];

// ==========================================
// COMMESSA ASSIGNMENTS
// ==========================================
export const mockAssignments: CommessaAssignment[] = [
    { id: 'asgn_1', userId: 'usr_3', commessaId: 'com_1', role: 'Senior Developer', hoursAllocated: 300, startDate: '2024-06-01', endDate: '2025-03-31' },
    { id: 'asgn_2', userId: 'usr_5', commessaId: 'com_1', role: 'Backend Developer', hoursAllocated: 250, startDate: '2024-06-01', endDate: '2025-03-31' },
    { id: 'asgn_3', userId: 'usr_8', commessaId: 'com_1', role: 'Frontend Developer', hoursAllocated: 200, startDate: '2024-07-01', endDate: '2025-03-31' },
    { id: 'asgn_4', userId: 'usr_3', commessaId: 'com_2', role: 'Mobile Developer', hoursAllocated: 400, startDate: '2024-07-15', endDate: '2025-06-30' },
    { id: 'asgn_5', userId: 'usr_4', commessaId: 'com_3', role: 'UX Designer', hoursAllocated: 300, startDate: '2024-09-01', endDate: '2025-01-31' },
    { id: 'asgn_6', userId: 'usr_5', commessaId: 'com_4', role: 'Backend Developer', hoursAllocated: 350, startDate: '2024-10-01', endDate: '2025-04-30' },
    { id: 'asgn_7', userId: 'usr_3', commessaId: 'com_6', role: 'Tech Lead', hoursAllocated: 400, startDate: '2025-01-15', endDate: '2025-12-31' },
    { id: 'asgn_8', userId: 'usr_8', commessaId: 'com_6', role: 'Frontend Developer', hoursAllocated: 300, startDate: '2025-02-01', endDate: '2025-12-31' },
];

// ==========================================
// NOTIFICATIONS
// ==========================================
export const mockNotifications: Notification[] = [
    {
        id: 'ntf_1',
        type: 'TICKET_ASSIGNED',
        title: 'Nuovo ticket assegnato',
        message: 'Ti è stato assegnato il ticket TKT-008: Setup dashboard IoT sensori',
        read: false,
        link: '/tickets/tkt_8',
        userId: 'usr_3',
        createdAt: '2025-02-26T09:00:00Z',
    },
    {
        id: 'ntf_2',
        type: 'BUDGET_WARNING',
        title: 'Attenzione budget commessa',
        message: 'La commessa COM-2024-003 ha superato l\'85% del budget ore previsto',
        read: false,
        link: '/commesse/com_3',
        userId: 'usr_1',
        createdAt: '2025-02-25T16:00:00Z',
    },
    {
        id: 'ntf_3',
        type: 'LEAVE_REQUESTED',
        title: 'Richiesta permesso',
        message: 'Andrea Colombo ha richiesto un permesso per il 05/03/2025',
        read: false,
        link: '/calendar',
        userId: 'usr_2',
        createdAt: '2025-02-22T14:10:00Z',
    },
    {
        id: 'ntf_4',
        type: 'DEADLINE_APPROACHING',
        title: 'Scadenza imminente',
        message: 'Il ticket TKT-004 scade tra 2 giorni (28/02/2025)',
        read: true,
        link: '/tickets/tkt_4',
        userId: 'usr_4',
        createdAt: '2025-02-26T08:00:00Z',
    },
    {
        id: 'ntf_5',
        type: 'COMMENT_ADDED',
        title: 'Nuovo commento',
        message: 'Giulia Bianchi ha commentato il ticket TKT-001',
        read: true,
        link: '/tickets/tkt_1',
        userId: 'usr_3',
        createdAt: '2025-02-20T14:30:00Z',
    },
    {
        id: 'ntf_6',
        type: 'LEAVE_APPROVED',
        title: 'Ferie approvate',
        message: 'Le tue ferie dal 10/03 al 14/03 sono state approvate',
        read: false,
        link: '/calendar',
        userId: 'usr_3',
        createdAt: '2025-02-20T11:00:00Z',
    },
];

// ==========================================
// HELPERS
// ==========================================
export function getUserById(id: string): User | undefined {
    return mockUsers.find(u => u.id === id);
}

export function getCommessaById(id: string): Commessa | undefined {
    return mockCommesse.find(c => c.id === id);
}

export function getTicketsByCommessa(commessaId: string): Ticket[] {
    return mockTickets.filter(t => t.commessaId === commessaId);
}

export function getTimesheetByUser(userId: string): TimesheetEntry[] {
    return mockTimesheetEntries.filter(e => e.userId === userId);
}

export function getTimesheetByCommessa(commessaId: string): TimesheetEntry[] {
    return mockTimesheetEntries.filter(e => e.commessaId === commessaId);
}

export function getLeavesByUser(userId: string): LeaveRequest[] {
    return mockLeaveRequests.filter(l => l.requestorId === userId);
}

export function getNotificationsByUser(userId: string): Notification[] {
    return mockNotifications.filter(n => n.userId === userId);
}

export function getUnreadNotificationsCount(userId: string): number {
    return mockNotifications.filter(n => n.userId === userId && !n.read).length;
}

// Current logged-in user (for demo)
export const currentUser: User = mockUsers[0]; // Marco Rossi - Admin
