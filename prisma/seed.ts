import { prisma } from '../src/lib/prisma';
import bcrypt from 'bcryptjs';

async function main() {
    console.log('Inizio seeding del database (Conversione da Supabase a Prisma)...');

    await Promise.all([
        prisma.developmentCategory.upsert({
            where: { slug: 'bug' },
            update: {},
            create: { slug: 'bug', name: 'Bug', color: '#ef4444', sortOrder: 10 },
        }),
        prisma.developmentCategory.upsert({
            where: { slug: 'feature' },
            update: {},
            create: { slug: 'feature', name: 'Nuova funzionalità', color: '#3b82f6', sortOrder: 20 },
        }),
        prisma.developmentCategory.upsert({
            where: { slug: 'improvement' },
            update: {},
            create: { slug: 'improvement', name: 'Miglioria', color: '#10b981', sortOrder: 30 },
        }),
        prisma.developmentCategory.upsert({
            where: { slug: 'technical-debt' },
            update: {},
            create: { slug: 'technical-debt', name: 'Debito tecnico', color: '#f59e0b', sortOrder: 40 },
        }),
        prisma.developmentCategory.upsert({
            where: { slug: 'spike' },
            update: {},
            create: { slug: 'spike', name: 'Ricerca / Spike', color: '#8b5cf6', sortOrder: 50 },
        }),
    ]);
    console.log('✅ Categorie di sviluppo disponibili');

    // 1. App Settings Default
    const existingSettings = await prisma.appSettings.findFirst();
    if (!existingSettings) {
        await prisma.appSettings.create({
            data: {
                companyName: 'NexTicket Srl',
                dailyHoursTarget: 8,
                weeklyHoursTarget: 40,
                defaultHourlyRate: 80,
                budgetWarningThreshold: 85,
                annualLeaveDays: 26,
                fiscalYearStart: 1,
            },
        });
        console.log('✅ Impostazioni base create');
    }

    // 2. Creazione Client Company
    let clientCompany = await prisma.client.findFirst({ where: { email: 'info@clientedemo.it' } });
    if (!clientCompany) {
        clientCompany = await prisma.client.create({
            data: {
                name: 'Cliente Demo SpA',
                email: 'info@clientedemo.it',
                vatNumber: 'IT01234567890',
                isActive: true,
            },
        });
        console.log('✅ Cliente base creato');
    }

    // 3. Creazione Team di sviluppo
    let team = await prisma.team.findFirst({ where: { name: 'Sviluppo Core' } });
    if (!team) {
        team = await prisma.team.create({
            data: {
                name: 'Sviluppo Core',
                description: 'Team principale di ingegneria',
                color: '#3B82F6',
            },
        });
        console.log('✅ Team creato');
    }

    // 4. Creazione Utenti base (Admin, Dipendente, Cliente)
    const passwordHash = await bcrypt.hash('password123', 10);

    let admin = await prisma.profile.findUnique({ where: { email: 'admin@nexticket.it' } });
    if (!admin) {
        admin = await prisma.profile.create({
            data: {
                email: 'admin@nexticket.it',
                passwordHash,
                firstName: 'Super',
                lastName: 'Admin',
                role: 'admin',
                position: 'Amministratore Delegato',
                teamId: team.id,
                isActive: true,
            },
        });
    }

    let employee = await prisma.profile.findUnique({ where: { email: 'dev@nexticket.it' } });
    if (!employee) {
        employee = await prisma.profile.create({
            data: {
                email: 'dev@nexticket.it',
                passwordHash,
                firstName: 'Mario',
                lastName: 'Sviluppatore',
                role: 'employee',
                position: 'Full Stack Dev',
                teamId: team.id,
                isActive: true,
            },
        });
    }

    let clientUser = await prisma.profile.findUnique({ where: { email: 'cliente@clientedemo.it' } });
    if (!clientUser) {
        clientUser = await prisma.profile.create({
            data: {
                email: 'cliente@clientedemo.it',
                passwordHash,
                firstName: 'Luigi',
                lastName: 'Cliente',
                role: 'client',
                clientId: clientCompany.id,
                isActive: true,
            },
        });
    }
    console.log('✅ Utenti base generati (Admin, Employee, Client)');

    // 5. Creazione di una Commessa di esempio
    let commessa = await prisma.commessa.findUnique({ where: { code: 'C001-DEMO' } });
    if (!commessa) {
        commessa = await prisma.commessa.create({
            data: {
                code: 'C001-DEMO',
                name: 'Sviluppo App Mobile',
                clientName: clientCompany.name,
                clientId: clientCompany.id,
                teamId: team.id,
                budgetHours: 100,
                budgetEuro: 8000,
                hourlyRate: 80,
                startDate: new Date(),
                endDate: new Date(new Date().setMonth(new Date().getMonth() + 1)),
                status: 'active',
            },
        });

        // 6. Assegnazione della commessa all'employee
        await prisma.commessaAssignment.create({
            data: {
                userId: employee.id,
                commessaId: commessa.id,
                role: 'sviluppatore',
                hoursAllocated: 50,
                startDate: commessa.startDate,
                endDate: commessa.endDate,
            },
        });
        console.log('✅ Commesse e assegnazioni create');

        // 7. Generazione ticket aperto sulla commessa
        await prisma.ticket.create({
            data: {
                code: 'T-001',
                title: 'Configurazione Ambiente Base',
                description: 'Avviare il setup locale per le librerie React Native.',
                status: 'open',
                priority: 'high',
                commessaId: commessa.id,
                assigneeId: employee.id,
                creatorId: admin.id,
                estimatedHours: 8,
                tags: ['setup', 'react-native'],
            },
        });

        // 8. Inizializzazione della Kanban Board per la Commessa
        const board = await prisma.kanbanBoard.create({
            data: {
                commessaId: commessa.id,
                name: 'Board ' + commessa.name,
            },
        });

        // Colonne Kanban (To Do, In Progress, Done)
        await prisma.kanbanColumn.createMany({
            data: [
                { boardId: board.id, title: 'To Do', order: 0, color: '#e5e7eb' },
                { boardId: board.id, title: 'In Lavorazione', order: 1, color: '#fef08a' },
                { boardId: board.id, title: 'Fatto', order: 2, color: '#bbf7d0' },
            ],
        });
        console.log('✅ Ticket e Kanban Board completati');
    }

    console.log('---');
    console.log('🎉 Seeding Prisma completato con successo!');
    console.log('👉 Usa la mail "admin@nexticket.it" e password "password123" per accedere.');
}

main()
    .catch((e) => {
        console.error('Errore durante il seeding:', e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
