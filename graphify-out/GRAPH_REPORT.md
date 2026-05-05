# Graph Report - .  (2026-05-04)

## Corpus Check
- 137 files · ~75,426 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 515 nodes · 615 edges · 18 communities detected
- Extraction: 88% EXTRACTED · 12% INFERRED · 0% AMBIGUOUS · INFERRED: 71 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- [[_COMMUNITY_API Client Layer|API Client Layer]]
- [[_COMMUNITY_API Routes|API Routes]]
- [[_COMMUNITY_Database Schema & Triggers|Database Schema & Triggers]]
- [[_COMMUNITY_Notifications & Auth Callback|Notifications & Auth Callback]]
- [[_COMMUNITY_Ticket Time Entries|Ticket Time Entries]]
- [[_COMMUNITY_Ticket Detail Page|Ticket Detail Page]]
- [[_COMMUNITY_Auth & Profiles DAL|Auth & Profiles DAL]]
- [[_COMMUNITY_Tickets List Page|Tickets List Page]]
- [[_COMMUNITY_Commesse (Projects) DAL|Commesse (Projects) DAL]]
- [[_COMMUNITY_Notification Preferences|Notification Preferences]]
- [[_COMMUNITY_React Hooks & Context|React Hooks & Context]]
- [[_COMMUNITY_Timesheet DAL|Timesheet DAL]]
- [[_COMMUNITY_Activity Page|Activity Page]]
- [[_COMMUNITY_UI Sidebar Component|UI Sidebar Component]]
- [[_COMMUNITY_Clients DAL|Clients DAL]]
- [[_COMMUNITY_Design System & Documentation|Design System & Documentation]]
- [[_COMMUNITY_Settings DAL|Settings DAL]]
- [[_COMMUNITY_Supabase Client Hooks|Supabase Client Hooks]]

## God Nodes (most connected - your core abstractions)
1. `auth()` - 39 edges
2. `get()` - 26 edges
3. `patch()` - 15 edges
4. `Supabase Database Schema` - 15 edges
5. `Tickets Table` - 13 edges
6. `DELETE()` - 12 edges
7. `del()` - 12 edges
8. `Commesse Table (Projects)` - 12 edges
9. `PATCH()` - 11 edges
10. `post()` - 11 edges

## Surprising Connections (you probably didn't know these)
- `NexTicket Application` --references--> `Supabase Database Schema`  [EXTRACTED]
  README.md → supabase/schema.sql
- `Next.js Template SVG Icons` --references--> `NexTicket Application`  [INFERRED]
  public/next.svg → README.md
- `async()` --calls--> `getTicketTimeEntrySummary()`  [INFERRED]
  src\app\(app)\tickets\[id]\page.tsx → src\lib\api.ts
- `GET()` --calls--> `auth()`  [INFERRED]
  src\app\api\activities\route.ts → src\lib\auth.ts
- `PATCH()` --calls--> `auth()`  [INFERRED]
  src\app\api\timesheet\[id]\route.ts → src\lib\auth.ts

## Hyperedges (group relationships)
- **RBAC + RLS Access Control Pattern** — rbac_system, rls_policy_layer, profiles_table, clients_table [EXTRACTED 1.00]
- **Notification Trigger Chain** — notifications_table, notify_ticket_assigned, notify_comment_added, notify_ticket_status_changed, notify_leave_requested, notify_leave_status_change [EXTRACTED 1.00]
- **Budget and Timesheet Tracking Flow** — commesse_table, timesheet_entries_table, tickets_table, check_budget_warning, budget_warning_system [EXTRACTED 1.00]

## Communities

### Community 0 - "API Client Layer"
Cohesion: 0.06
Nodes (62): apiFetch(), approveTimesheetEntry(), createAssignment(), createClientCompany(), createCommessa(), createDefaultAppSettings(), createTeam(), createTicket() (+54 more)

### Community 1 - "API Routes"
Cohesion: 0.04
Nodes (37): GET(), POST(), GET(), POST(), DELETE(), GET(), POST(), GET() (+29 more)

### Community 2 - "Database Schema & Triggers"
Cohesion: 0.1
Nodes (39): Activity Log Table, App Settings Table, Auto Code Generation Pattern, Auto updated_at Trigger Pattern, Budget Warning System, check_budget_warning Trigger, Clients Table, Commessa Assignments Table (+31 more)

### Community 3 - "Notifications & Auth Callback"
Cohesion: 0.08
Nodes (19): GET(), createNotification(), getUnreadCount(), sendEmailNotification(), createTicket(), createTicketComment(), getNextTicketCode(), getTicketById() (+11 more)

### Community 4 - "Ticket Time Entries"
Cohesion: 0.11
Nodes (5): deleteStandaloneActivity(), updateStandaloneActivity(), DELETE(), GET(), PATCH()

### Community 5 - "Ticket Detail Page"
Cohesion: 0.12
Nodes (5): async(), handleDelete(), handleStatusChange(), saveEdit(), startEdit()

### Community 6 - "Auth & Profiles DAL"
Cohesion: 0.15
Nodes (9): getCurrentUserProfile(), getProfileById(), profileToAppUser(), createProfile(), deleteProfile(), getProfileById(), updateProfile(), DELETE() (+1 more)

### Community 7 - "Tickets List Page"
Cohesion: 0.15
Nodes (3): addTag(), removeTag(), updateField()

### Community 8 - "Commesse (Projects) DAL"
Cohesion: 0.18
Nodes (7): createAssignment(), createCommessa(), getCommessaById(), getNextCommessaCode(), rowToAssignment(), rowToCommessa(), updateCommessa()

### Community 9 - "Notification Preferences"
Cohesion: 0.31
Nodes (7): getNotificationPreferences(), getOrCreateNotificationPreferences(), mapPreference(), updateAllNotificationPreferences(), updateNotificationPreference(), GET(), PUT()

### Community 11 - "React Hooks & Context"
Cohesion: 0.22
Nodes (3): useNotifications(), useRealtime(), AppProvider()

### Community 12 - "Timesheet DAL"
Cohesion: 0.33
Nodes (5): approveTimesheetEntry(), createTimesheetEntry(), dateStr(), getTimesheetEntryById(), updateTimesheetEntry()

### Community 13 - "Activity Page"
Cohesion: 0.39
Nodes (6): calculateHours(), handleEndTimeChange(), handleOpenDialog(), handleSave(), handleStartTimeChange(), resetForm()

### Community 16 - "UI Sidebar Component"
Cohesion: 0.33
Nodes (2): SidebarMenuButton(), useSidebar()

### Community 17 - "Clients DAL"
Cohesion: 0.43
Nodes (4): createClientCompany(), getClientById(), rowToClient(), updateClientCompany()

### Community 18 - "Design System & Documentation"
Cohesion: 0.29
Nodes (7): Cream Canvas Surface Pattern, ESLint Output Report, Fin Orange Brand Color, Intercom Design System, NexTicket Application, Next.js Template SVG Icons, Saans Typography System

### Community 22 - "Settings DAL"
Cohesion: 0.7
Nodes (4): createDefaultAppSettings(), getAppSettings(), mapRow(), updateAppSettings()

### Community 23 - "Supabase Client Hooks"
Cohesion: 0.4
Nodes (2): getSupabaseBrowserClient(), createClient()

## Knowledge Gaps
- **11 isolated node(s):** `Activity Log Table`, `App Settings Table`, `Ticket Attachments Table`, `Auto updated_at Trigger Pattern`, `Budget Warning System` (+6 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **Thin community `UI Sidebar Component`** (7 nodes): `sidebar.tsx`, `cn()`, `handleKeyDown()`, `SidebarMenu()`, `SidebarMenuButton()`, `SidebarMenuItem()`, `useSidebar()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Supabase Client Hooks`** (5 nodes): `getSupabaseBrowserClient()`, `useSupabaseQuery()`, `use-supabase-query.ts`, `client.ts`, `createClient()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `auth()` connect `API Routes` to `Ticket Time Entries`, `Auth & Profiles DAL`?**
  _High betweenness centrality (0.035) - this node is a cross-community bridge._
- **Why does `getTicketTimeEntrySummary()` connect `API Client Layer` to `Ticket Detail Page`?**
  _High betweenness centrality (0.009) - this node is a cross-community bridge._
- **Why does `async()` connect `Ticket Detail Page` to `API Client Layer`?**
  _High betweenness centrality (0.009) - this node is a cross-community bridge._
- **Are the 38 inferred relationships involving `auth()` (e.g. with `GET()` and `POST()`) actually correct?**
  _`auth()` has 38 INFERRED edges - model-reasoned connections that need verification._
- **What connects `Activity Log Table`, `App Settings Table`, `Ticket Attachments Table` to the rest of the system?**
  _11 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `API Client Layer` be split into smaller, more focused modules?**
  _Cohesion score 0.06 - nodes in this community are weakly interconnected._
- **Should `API Routes` be split into smaller, more focused modules?**
  _Cohesion score 0.04 - nodes in this community are weakly interconnected._