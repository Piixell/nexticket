# NexTicket

<div align="center">

![Next.js](https://img.shields.io/badge/Next.js-16-black?style=for-the-badge&logo=next.js)
![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5.0-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-7.5-2D3748?style=for-the-badge&logo=prisma&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)

**A comprehensive project management and ticketing system built for modern teams**

[Features](#-features) • [Tech Stack](#-tech-stack) • [Getting Started](#-getting-started) • [Architecture](#-architecture) • [API Reference](#-api-reference) • [Contributing](#-contributing)

</div>

---

## 📋 Overview

**NexTicket** is a full-featured, enterprise-grade project management and ticketing platform designed to streamline team collaboration, track project progress, and manage support tickets efficiently. Built with modern web technologies, it provides a seamless experience for managing clients, projects (commesse), tickets, timesheets, and team resources.

### Why NexTicket?

- 🎯 **All-in-One Solution**: Manage projects, tickets, timesheets, and teams from a single dashboard
- 🔄 **Real-Time Updates**: Stay synchronized with live notifications and updates
- 📊 **Data-Driven Insights**: Comprehensive reports and analytics for informed decision-making
- 🔐 **Enterprise Security**: Role-based access control with GDPR compliance
- 🎨 **Modern UI/UX**: Clean, responsive interface built with shadcn/ui components

---

## ✨ Features

### 📊 Dashboard
- Real-time project statistics and KPIs
- Budget tracking with visual indicators
- Team performance metrics
- Quick access to recent activities

### 👥 Client Management
- Complete client profiles with contact information
- VAT number tracking
- Client-specific project associations
- GDPR-compliant data handling

### 📁 Project Management (Commesse)
- Project lifecycle tracking (Active, Completed, On Hold, Cancelled)
- Budget management (hours & euros)
- Team assignments with role definitions
- Progress tracking with visual indicators
- Hourly rate and margin calculations

### 🎫 Ticket System
- Full ticket lifecycle management
- Priority levels (Low, Medium, High, Critical)
- Status tracking (Open, In Progress, Waiting, Closed)
- Comments and attachments support
- Time estimation and actual hours tracking
- Tag-based organization

### 📌 Kanban Boards
- Drag-and-drop task management
- Customizable columns with WIP limits
- Color-coded priorities
- Checklist support
- Direct ticket integration

### ⏱️ Timesheet Tracking
- Daily time entry logging
- Billable/non-billable hours
- Approval workflow
- Project and ticket association
- Weekly/monthly summaries

### 🏖️ Leave Management
- Multiple leave types (Vacation, Permission, Smart Working, Sick Leave)
- Approval workflow with manager oversight
- Leave balance tracking
- Rejection reason documentation

### 👤 User Management
- Role-based access control (Admin, Manager, Employee, Client)
- Team assignments
- Profile management
- Activity logging

### 🔔 Notifications
- Real-time notification system
- Multiple notification types
- Read/unread status tracking
- Deep linking to relevant content

### 📅 Calendar
- Visual project timeline
- Deadline tracking
- Event management

### 📈 Reports
- Customizable report generation
- Export capabilities
- Data visualization with charts

### ⚙️ Settings
- Company configuration
- Working hours targets
- Default rates and thresholds
- Fiscal year settings

---

## 🛠️ Tech Stack

### Frontend
| Technology | Purpose |
|------------|---------|
| **Next.js 16** | React framework with App Router |
| **React 19** | UI library with latest features |
| **TypeScript** | Type-safe development |
| **Tailwind CSS 4** | Utility-first CSS framework |
| **shadcn/ui** | Re-usable component library |
| **Recharts** | Data visualization |
| **React Big Calendar** | Calendar component |
| **@hello-pangea/dnd** | Drag and drop functionality |
| **Zustand** | State management |
| **TanStack Query** | Data fetching & caching |
| **SWR** | Stale-while-revalidate strategy |

### Backend
| Technology | Purpose |
|------------|---------|
| **Next.js API Routes** | RESTful API endpoints |
| **Prisma 7.5** | Database ORM |
| **PostgreSQL** | Primary database |
| **Supabase** | Real-time subscriptions |
| **NextAuth 5** | Authentication (JWT) |
| **bcryptjs** | Password hashing |

### Development
| Technology | Purpose |
|------------|---------|
| **ESLint** | Code linting |
| **Prisma Studio** | Database management |
| **tsx** | TypeScript execution |

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** 18.x or higher
- **PostgreSQL** 14.x or higher
- **npm** or **yarn** or **pnpm**

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/nexticket.git
   cd nexticket
   ```

2. **Install dependencies**
   ```bash
   npm install
   # or
   yarn install
   # or
   pnpm install
   ```

3. **Set up environment variables**
   
   Create a `.env` file in the root directory:
   ```env
   # Database
   DATABASE_URL="postgresql://user:password@localhost:5432/nexticket"
   
   # NextAuth
   NEXTAUTH_URL="http://localhost:3000"
   NEXTAUTH_SECRET="your-secret-key-here"
   
   # Supabase (optional, for real-time features)
   NEXT_PUBLIC_SUPABASE_URL="your-supabase-url"
   NEXT_PUBLIC_SUPABASE_ANON_KEY="your-supabase-anon-key"
   ```

4. **Set up the database**
   ```bash
   # Run migrations
   npx prisma migrate dev
   
   # Seed the database with sample data
   npx prisma db seed
   ```

5. **Start the development server**
   ```bash
   npm run dev
   # or
   yarn dev
   # or
   pnpm dev
   ```

6. **Open your browser**
   
   Navigate to [http://localhost:3000](http://localhost:3000)

### Default Login Credentials

After seeding the database, you can log in with:
- **Admin**: admin@nexticket.com / password123
- **Manager**: manager@nexticket.com / password123
- **Employee**: employee@nexticket.com / password123

---

## 🏗️ Architecture

### Project Structure

```
nexticket/
├── prisma/
│   ├── schema.prisma          # Database schema
│   └── seed.ts                # Database seeder
├── public/                    # Static assets
├── src/
│   ├── app/
│   │   ├── (app)/            # Protected app routes
│   │   │   ├── calendario/   # Calendar view
│   │   │   ├── clienti/      # Client management
│   │   │   ├── commesse/     # Project management
│   │   │   ├── dashboard/    # Main dashboard
│   │   │   ├── impostazioni/ # Settings
│   │   │   ├── kanban/       # Kanban boards
│   │   │   ├── notifiche/    # Notifications
│   │   │   ├── report/       # Reports
│   │   │   ├── tickets/      # Ticket management
│   │   │   ├── timesheet/    # Time tracking
│   │   │   └── utenti/       # User management
│   │   ├── api/              # API routes
│   │   ├── auth/             # Authentication callbacks
│   │   └── login/            # Login page
│   ├── components/
│   │   ├── layout/           # Layout components
│   │   └── ui/               # UI components (shadcn)
│   ├── hooks/                # Custom React hooks
│   └── lib/
│       ├── dal/              # Data Access Layer
│       ├── supabase/         # Supabase client
│       ├── api.ts            # API utilities
│       ├── auth.ts           # Auth configuration
│       ├── context.tsx       # React context providers
│       ├── prisma.ts         # Prisma client
│       └── types.ts          # TypeScript types
├── package.json
└── tsconfig.json
```

### Database Schema

The application uses a comprehensive PostgreSQL schema with the following main entities:

- **Profiles** - User accounts with role-based access
- **Clients** - Customer organizations
- **Commesse** - Projects with budget tracking
- **Tickets** - Support/development tickets
- **Kanban Boards/Columns/Cards** - Visual task management
- **Timesheet Entries** - Time tracking records
- **Leave Requests** - Time-off management
- **Notifications** - User notifications
- **Activity Logs** - Audit trail

### Authentication Flow

```mermaid
sequenceDiagram
    User->>Login Page: Enter credentials
    Login Page->>NextAuth: POST /api/auth/callback
    NextAuth->>Database: Validate credentials
    Database-->>NextAuth: User data
    NextAuth-->>Login Page: JWT token
    Login Page->>Dashboard: Redirect with session
```

---

## 📡 API Reference

### Authentication
| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/auth/[...nextauth]` | * | NextAuth endpoints |

### Clients
| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/clients` | GET | List all clients |
| `/api/clients` | POST | Create new client |
| `/api/clients/[id]` | GET | Get client details |
| `/api/clients/[id]` | PUT | Update client |
| `/api/clients/[id]` | DELETE | Delete client |

### Projects (Commesse)
| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/commesse` | GET | List all projects |
| `/api/commesse` | POST | Create new project |
| `/api/commesse/[id]` | GET | Get project details |
| `/api/commesse/[id]` | PUT | Update project |
| `/api/commesse/[id]` | DELETE | Delete project |
| `/api/commesse/[id]/assignments` | GET | Get project assignments |
| `/api/commesse/[id]/tickets` | GET | Get project tickets |
| `/api/commesse/[id]/timesheet` | GET | Get project timesheets |

### Tickets
| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/tickets` | GET | List all tickets |
| `/api/tickets` | POST | Create new ticket |
| `/api/tickets/[id]` | GET | Get ticket details |
| `/api/tickets/[id]` | PUT | Update ticket |
| `/api/tickets/[id]` | DELETE | Delete ticket |
| `/api/tickets/[id]/comments` | GET/POST | Manage comments |
| `/api/tickets/[id]/status` | PUT | Update ticket status |

### Kanban
| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/kanban` | GET | List kanban boards |
| `/api/kanban/[id]` | GET | Get board details |
| `/api/kanban/columns` | GET | List columns |
| `/api/kanban/columns/[id]` | PUT | Update column |
| `/api/kanban/cards` | GET | List cards |
| `/api/kanban/cards/[id]` | PUT | Update card |
| `/api/kanban/cards/[id]/move` | PUT | Move card to column |

### Timesheet
| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/timesheet` | GET | List entries |
| `/api/timesheet` | POST | Create entry |
| `/api/timesheet/[id]` | PUT | Update entry |
| `/api/timesheet/[id]` | DELETE | Delete entry |

### Leave Requests
| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/leave-requests` | GET | List requests |
| `/api/leave-requests` | POST | Create request |
| `/api/leave-requests/[id]` | GET | Get request details |
| `/api/leave-requests/[id]` | PUT | Update request status |

### Notifications
| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/notifications` | GET | List notifications |
| `/api/notifications/[id]` | PUT | Mark as read |
| `/api/notifications/read-all` | PUT | Mark all as read |

### Users & Teams
| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/users` | GET | List users |
| `/api/users` | POST | Create user |
| `/api/profiles` | GET | List profiles |
| `/api/profiles/[id]` | GET/PUT | Manage profile |
| `/api/teams` | GET | List teams |
| `/api/teams` | POST | Create team |
| `/api/teams/[id]` | GET/PUT | Manage team |

### Settings
| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/settings` | GET | Get app settings |
| `/api/settings/[id]` | PUT | Update settings |

---

## 🔧 Development

### Available Scripts

```bash
# Development
npm run dev          # Start development server
npm run build        # Build for production
npm run start        # Start production server
npm run lint         # Run ESLint

# Database
npx prisma studio    # Open Prisma Studio
npx prisma migrate dev    # Run migrations
npx prisma db seed   # Seed database
npx prisma generate  # Generate Prisma client
```

### Code Style

This project follows strict coding standards:

- **TypeScript** for type safety
- **ESLint** for code quality
- **Prettier** for formatting (recommended)
- **SOLID principles** for architecture
- **DRY** for code reuse

### Testing

```bash
# Run tests (when implemented)
npm run test

# Run tests in watch mode
npm run test:watch
```

---

## 🚢 Deployment

### Vercel (Recommended)

1. Push your code to GitHub
2. Import project in Vercel
3. Configure environment variables
4. Deploy

### Docker

```dockerfile
# Dockerfile example
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
```

### Environment Variables for Production

```env
DATABASE_URL="your-production-database-url"
NEXTAUTH_URL="https://your-domain.com"
NEXTAUTH_SECRET="strong-random-secret"
NEXT_PUBLIC_SUPABASE_URL="your-supabase-url"
NEXT_PUBLIC_SUPABASE_ANON_KEY="your-supabase-key"
```

---

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Development Guidelines

- Write clean, documented code
- Follow existing code patterns
- Add tests for new features
- Update documentation as needed

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## 🙏 Acknowledgments

- [Next.js](https://nextjs.org/) - The React Framework
- [Prisma](https://www.prisma.io/) - Next-generation ORM
- [shadcn/ui](https://ui.shadcn.com/) - Re-usable components
- [Tailwind CSS](https://tailwindcss.com/) - CSS framework
- [Vercel](https://vercel.com/) - Deployment platform

---

<div align="center">

**[⬆ back to top](#nexticket)**

Made with ❤️ by [Your Name](https://github.com/yourusername)

</div>
