# Graph Report - .  (2026-05-20)

## Corpus Check
- 151 files · ~83,699 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 684 nodes · 916 edges · 63 communities detected
- Extraction: 88% EXTRACTED · 12% INFERRED · 0% AMBIGUOUS · INFERRED: 112 edges (avg confidence: 0.81)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- [[_COMMUNITY_API Client Wrapper|API Client Wrapper]]
- [[_COMMUNITY_API Route Handlers|API Route Handlers]]
- [[_COMMUNITY_Notifications & Auth DAL|Notifications & Auth DAL]]
- [[_COMMUNITY_Detail Pages (ClientiProdottiTickets)|Detail Pages (Clienti/Prodotti/Tickets)]]
- [[_COMMUNITY_Database Schema & Patterns|Database Schema & Patterns]]
- [[_COMMUNITY_Time Entries & Product Routes|Time Entries & Product Routes]]
- [[_COMMUNITY_App Context & Auth|App Context & Auth]]
- [[_COMMUNITY_Middleware & Client Pages|Middleware & Client Pages]]
- [[_COMMUNITY_Tickets Page|Tickets Page]]
- [[_COMMUNITY_Commesse DAL|Commesse DAL]]
- [[_COMMUNITY_Real-time & Context Hooks|Real-time & Context Hooks]]
- [[_COMMUNITY_Notification Preferences DAL|Notification Preferences DAL]]
- [[_COMMUNITY_Timesheet DAL|Timesheet DAL]]
- [[_COMMUNITY_Attivita Page|Attivita Page]]
- [[_COMMUNITY_Clienti Page|Clienti Page]]
- [[_COMMUNITY_UI Sidebar Component|UI Sidebar Component]]
- [[_COMMUNITY_Clients DAL|Clients DAL]]
- [[_COMMUNITY_Design System & Brand|Design System & Brand]]
- [[_COMMUNITY_Products DAL|Products DAL]]
- [[_COMMUNITY_Product Modules DAL|Product Modules DAL]]
- [[_COMMUNITY_Utenti Page|Utenti Page]]
- [[_COMMUNITY_Settings DAL|Settings DAL]]
- [[_COMMUNITY_Supabase Client|Supabase Client]]
- [[_COMMUNITY_Modules API Routes|Modules API Routes]]
- [[_COMMUNITY_Products API Routes|Products API Routes]]
- [[_COMMUNITY_Community 34|Community 34]]
- [[_COMMUNITY_Community 35|Community 35]]
- [[_COMMUNITY_Community 41|Community 41]]
- [[_COMMUNITY_Community 48|Community 48]]
- [[_COMMUNITY_Community 74|Community 74]]
- [[_COMMUNITY_Community 75|Community 75]]
- [[_COMMUNITY_Community 76|Community 76]]
- [[_COMMUNITY_Community 95|Community 95]]
- [[_COMMUNITY_Community 96|Community 96]]
- [[_COMMUNITY_Community 97|Community 97]]
- [[_COMMUNITY_Community 98|Community 98]]
- [[_COMMUNITY_Community 99|Community 99]]
- [[_COMMUNITY_Community 100|Community 100]]
- [[_COMMUNITY_Community 101|Community 101]]
- [[_COMMUNITY_Community 102|Community 102]]
- [[_COMMUNITY_Community 103|Community 103]]
- [[_COMMUNITY_Community 104|Community 104]]
- [[_COMMUNITY_Community 105|Community 105]]
- [[_COMMUNITY_Community 106|Community 106]]
- [[_COMMUNITY_Community 107|Community 107]]
- [[_COMMUNITY_Community 108|Community 108]]
- [[_COMMUNITY_Community 109|Community 109]]
- [[_COMMUNITY_Community 110|Community 110]]
- [[_COMMUNITY_Community 111|Community 111]]
- [[_COMMUNITY_Community 112|Community 112]]
- [[_COMMUNITY_Community 113|Community 113]]
- [[_COMMUNITY_Community 114|Community 114]]
- [[_COMMUNITY_Community 115|Community 115]]
- [[_COMMUNITY_Community 116|Community 116]]
- [[_COMMUNITY_Community 117|Community 117]]
- [[_COMMUNITY_Community 118|Community 118]]
- [[_COMMUNITY_Community 119|Community 119]]
- [[_COMMUNITY_Community 120|Community 120]]
- [[_COMMUNITY_Community 121|Community 121]]
- [[_COMMUNITY_Community 122|Community 122]]
- [[_COMMUNITY_Community 123|Community 123]]
- [[_COMMUNITY_Community 124|Community 124]]
- [[_COMMUNITY_Community 125|Community 125]]

## God Nodes (most connected - your core abstractions)
1. `auth()` - 39 edges
2. `get()` - 32 edges
3. `patch()` - 19 edges
4. `del()` - 17 edges
5. `post()` - 16 edges
6. `Supabase Database Schema` - 15 edges
7. `DELETE()` - 14 edges
8. `PATCH()` - 13 edges
9. `Tickets Table` - 13 edges
10. `Commesse Table (Projects)` - 12 edges

## Surprising Connections (you probably didn't know these)
- `createNotification()` --conceptually_related_to--> `Real-time Notifications`  [INFERRED]
  lib\dal\notifications.ts → README.md
- `updateClientCompany()` --calls--> `handleToggleActive()`  [INFERRED]
  lib\api.ts → app\(app)\clienti\[id]\page.tsx
- `getProfileById()` --semantically_similar_to--> `getProfileById()`  [INFERRED] [semantically similar]
  lib\dal\auth.ts → lib\dal\profiles.ts
- `NexTicket Application` --references--> `Supabase Database Schema`  [EXTRACTED]
  README.md → supabase/schema.sql
- `NexTicket Application` --references--> `Next.js Template SVG Icons`  [INFERRED]
  README.md → public/next.svg

## Hyperedges (group relationships)
- **Role-Based Access Control Enforcement** — route_post_clientproducts, route_post_clientmodules, route_patch_product, route_delete_product, route_post_productmodules, route_patch_productmodule, route_delete_productmodule, route_patch_profile, route_delete_profile, route_patch_profieemail [INFERRED 0.95]
- **Client-Product-Module Assignment Flow** — page_clientdetailpage, route_get_clientproducts, route_post_clientproducts, route_delete_clientproducts, route_get_clientmodules, route_post_clientmodules, route_delete_clientmodules, page_newticketdialog [INFERRED 0.85]
- **Profile Self-Service (Edit + Email + Password)** — page_profilopage, page_profiletab, page_securitytab, page_savebar, route_get_profile, route_patch_profile, route_patch_profieemail [EXTRACTED 1.00]
- **Notification Delivery Pipeline** — dal_notifications_createnotification, dal_notifications_createnotificationsafe, dal_notifications_sendemailnotification [INFERRED 0.85]
- **Ticket Mutation Triggers Notification** — dal_tickets_createticketcomment, dal_tickets_updateticketstatus, dal_tickets_updateticket, dal_notifications_createnotificationsafe [INFERRED 0.85]

## Communities

### Community 0 - "API Client Wrapper"
Cohesion: 0.07
Nodes (81): async(), addClientModule(), addClientProduct(), apiFetch(), approveTimesheetEntry(), createAssignment(), createClientCompany(), createCommessa() (+73 more)

### Community 1 - "API Route Handlers"
Cohesion: 0.04
Nodes (37): GET(), POST(), GET(), POST(), DELETE(), GET(), POST(), GET() (+29 more)

### Community 2 - "Notifications & Auth DAL"
Cohesion: 0.09
Nodes (33): GET(), DAL Barrel Export, AppNotification Interface, createNotification(), createNotificationSafe(), deleteAllReadNotifications(), deleteNotification(), getNotifications() (+25 more)

### Community 3 - "Detail Pages (Clienti/Prodotti/Tickets)"
Cohesion: 0.07
Nodes (20): getClientProducts(), setClientProducts(), AppProduct Interface, addEditTag(), cancelEdit(), formatFileSize(), getFileIcon(), handleAddProduct() (+12 more)

### Community 4 - "Database Schema & Patterns"
Cohesion: 0.1
Nodes (39): Activity Log Table, App Settings Table, Auto Code Generation Pattern, Auto updated_at Trigger Pattern, Budget Warning System, check_budget_warning Trigger, Clients Table, Commessa Assignments Table (+31 more)

### Community 5 - "Time Entries & Product Routes"
Cohesion: 0.11
Nodes (5): deleteStandaloneActivity(), updateStandaloneActivity(), DELETE(), GET(), PATCH()

### Community 6 - "App Context & Auth"
Cohesion: 0.13
Nodes (20): AppProvider Context, playNotificationSound, sessionUserToAppUser Converter, AppUser Interface, getCurrentUserProfile(), getProfileById(), profileToAppUser(), createProfile() (+12 more)

### Community 7 - "Middleware & Client Pages"
Cohesion: 0.09
Nodes (26): Middleware Route Matcher, Protected Route Paths, Proxy Middleware, ClientDetailPage, ClientiPage (Client Listing), ColumnFilter (Header Filter Popover), CreateUserDialog, EditUserDialog (+18 more)

### Community 8 - "Tickets Page"
Cohesion: 0.25
Nodes (14): addTag(), clearFilters(), ColumnFilter(), format(), formatFileSize(), getColumnDisplayValue(), handleFileSelection(), handleSort() (+6 more)

### Community 9 - "Commesse DAL"
Cohesion: 0.18
Nodes (7): createAssignment(), createCommessa(), getCommessaById(), getNextCommessaCode(), rowToAssignment(), rowToCommessa(), updateCommessa()

### Community 10 - "Real-time & Context Hooks"
Cohesion: 0.24
Nodes (6): useNotifications(), useRealtime(), AppProvider(), initAudio(), playNotificationSound(), sessionUserToAppUser()

### Community 12 - "Notification Preferences DAL"
Cohesion: 0.31
Nodes (7): getNotificationPreferences(), getOrCreateNotificationPreferences(), mapPreference(), updateAllNotificationPreferences(), updateNotificationPreference(), GET(), PUT()

### Community 13 - "Timesheet DAL"
Cohesion: 0.33
Nodes (5): approveTimesheetEntry(), createTimesheetEntry(), dateStr(), getTimesheetEntryById(), updateTimesheetEntry()

### Community 14 - "Attivita Page"
Cohesion: 0.39
Nodes (6): calculateHours(), handleEndTimeChange(), handleOpenDialog(), handleSave(), handleStartTimeChange(), resetForm()

### Community 15 - "Clienti Page"
Cohesion: 0.48
Nodes (5): getClientCommesse(), getClientUsers(), handleDelete(), handleSubmit(), set()

### Community 18 - "UI Sidebar Component"
Cohesion: 0.33
Nodes (2): SidebarMenuButton(), useSidebar()

### Community 19 - "Clients DAL"
Cohesion: 0.43
Nodes (4): createClientCompany(), getClientById(), rowToClient(), updateClientCompany()

### Community 20 - "Design System & Brand"
Cohesion: 0.29
Nodes (7): Cream Canvas Surface Pattern, ESLint Output Report, Fin Orange Brand Color, Intercom Design System, NexTicket Application, Next.js Template SVG Icons, Saans Typography System

### Community 21 - "Products DAL"
Cohesion: 0.43
Nodes (4): createProduct(), getProductById(), mapProductRow(), updateProduct()

### Community 22 - "Product Modules DAL"
Cohesion: 0.47
Nodes (3): createProductModule(), mapModuleRow(), updateProductModule()

### Community 23 - "Utenti Page"
Cohesion: 0.6
Nodes (3): handleDeleteConfirm(), handleSubmit(), set()

### Community 26 - "Settings DAL"
Cohesion: 0.7
Nodes (4): createDefaultAppSettings(), getAppSettings(), mapRow(), updateAppSettings()

### Community 27 - "Supabase Client"
Cohesion: 0.4
Nodes (2): getSupabaseBrowserClient(), createClient()

### Community 28 - "Modules API Routes"
Cohesion: 0.6
Nodes (3): DELETE(), GET(), POST()

### Community 29 - "Products API Routes"
Cohesion: 0.6
Nodes (3): DELETE(), GET(), POST()

### Community 34 - "Community 34"
Cohesion: 0.5
Nodes (4): CreateProductDialog, ProdottiPage (Product Catalog), ProductDetailPage, GET /api/products/[id]/modules

### Community 35 - "Community 35"
Cohesion: 0.67
Nodes (1): proxy()

### Community 41 - "Community 41"
Cohesion: 0.67
Nodes (1): handleLogout()

### Community 48 - "Community 48"
Cohesion: 0.67
Nodes (3): useApp Hook, NexTicket Platform, AppSidebar Component

### Community 74 - "Community 74"
Cohesion: 1.0
Nodes (2): Ticket Status Configuration, Ticket Detail Status Configuration

### Community 75 - "Community 75"
Cohesion: 1.0
Nodes (2): apiFetch Client-Side API Wrapper, REST API (47 endpoints)

### Community 76 - "Community 76"
Cohesion: 1.0
Nodes (2): Supabase Realtime, useRealtime Hook

### Community 95 - "Community 95"
Cohesion: 1.0
Nodes (1): POST /api/clients/[id]/modules

### Community 96 - "Community 96"
Cohesion: 1.0
Nodes (1): DELETE /api/clients/[id]/modules

### Community 97 - "Community 97"
Cohesion: 1.0
Nodes (1): POST /api/clients/[id]/products

### Community 98 - "Community 98"
Cohesion: 1.0
Nodes (1): DELETE /api/clients/[id]/products

### Community 99 - "Community 99"
Cohesion: 1.0
Nodes (1): POST /api/products

### Community 100 - "Community 100"
Cohesion: 1.0
Nodes (1): GET /api/products/[id]

### Community 101 - "Community 101"
Cohesion: 1.0
Nodes (1): PATCH /api/products/[id]

### Community 102 - "Community 102"
Cohesion: 1.0
Nodes (1): DELETE /api/products/[id]

### Community 103 - "Community 103"
Cohesion: 1.0
Nodes (1): POST /api/products/[id]/modules

### Community 104 - "Community 104"
Cohesion: 1.0
Nodes (1): PATCH /api/products/[id]/modules/[moduleId]

### Community 105 - "Community 105"
Cohesion: 1.0
Nodes (1): DELETE /api/products/[id]/modules/[moduleId]

### Community 106 - "Community 106"
Cohesion: 1.0
Nodes (1): Role Display Configuration

### Community 107 - "Community 107"
Cohesion: 1.0
Nodes (1): Next.js 16

### Community 108 - "Community 108"
Cohesion: 1.0
Nodes (1): React 19

### Community 109 - "Community 109"
Cohesion: 1.0
Nodes (1): TypeScript 5

### Community 110 - "Community 110"
Cohesion: 1.0
Nodes (1): Tailwind CSS 4

### Community 111 - "Community 111"
Cohesion: 1.0
Nodes (1): shadcn/ui

### Community 112 - "Community 112"
Cohesion: 1.0
Nodes (1): PostgreSQL

### Community 113 - "Community 113"
Cohesion: 1.0
Nodes (1): Prisma 7

### Community 114 - "Community 114"
Cohesion: 1.0
Nodes (1): Nodemailer

### Community 115 - "Community 115"
Cohesion: 1.0
Nodes (1): Zustand

### Community 116 - "Community 116"
Cohesion: 1.0
Nodes (1): TanStack React Query

### Community 117 - "Community 117"
Cohesion: 1.0
Nodes (1): Vercel

### Community 118 - "Community 118"
Cohesion: 1.0
Nodes (1): Role-Based Access Control (5 roles)

### Community 119 - "Community 119"
Cohesion: 1.0
Nodes (1): Commesse Management

### Community 120 - "Community 120"
Cohesion: 1.0
Nodes (1): Ticketing System

### Community 121 - "Community 121"
Cohesion: 1.0
Nodes (1): Kanban Board

### Community 122 - "Community 122"
Cohesion: 1.0
Nodes (1): Timesheet

### Community 123 - "Community 123"
Cohesion: 1.0
Nodes (1): Leave Management

### Community 124 - "Community 124"
Cohesion: 1.0
Nodes (1): Dashboard KPI

### Community 125 - "Community 125"
Cohesion: 1.0
Nodes (1): AppTicket Interface

## Knowledge Gaps
- **70 isolated node(s):** `Activity Log Table`, `App Settings Table`, `Ticket Attachments Table`, `Auto updated_at Trigger Pattern`, `Budget Warning System` (+65 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **Thin community `UI Sidebar Component`** (7 nodes): `sidebar.tsx`, `cn()`, `handleKeyDown()`, `SidebarMenu()`, `SidebarMenuButton()`, `SidebarMenuItem()`, `useSidebar()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Supabase Client`** (5 nodes): `getSupabaseBrowserClient()`, `useSupabaseQuery()`, `use-supabase-query.ts`, `client.ts`, `createClient()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 35`** (3 nodes): `middleware.ts`, `proxy()`, `middleware.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 41`** (3 nodes): `sidebar.tsx`, `handleLogout()`, `sidebar.tsx`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 74`** (2 nodes): `Ticket Status Configuration`, `Ticket Detail Status Configuration`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 75`** (2 nodes): `apiFetch Client-Side API Wrapper`, `REST API (47 endpoints)`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 76`** (2 nodes): `Supabase Realtime`, `useRealtime Hook`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 95`** (1 nodes): `POST /api/clients/[id]/modules`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 96`** (1 nodes): `DELETE /api/clients/[id]/modules`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 97`** (1 nodes): `POST /api/clients/[id]/products`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 98`** (1 nodes): `DELETE /api/clients/[id]/products`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 99`** (1 nodes): `POST /api/products`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 100`** (1 nodes): `GET /api/products/[id]`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 101`** (1 nodes): `PATCH /api/products/[id]`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 102`** (1 nodes): `DELETE /api/products/[id]`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 103`** (1 nodes): `POST /api/products/[id]/modules`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 104`** (1 nodes): `PATCH /api/products/[id]/modules/[moduleId]`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 105`** (1 nodes): `DELETE /api/products/[id]/modules/[moduleId]`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 106`** (1 nodes): `Role Display Configuration`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 107`** (1 nodes): `Next.js 16`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 108`** (1 nodes): `React 19`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 109`** (1 nodes): `TypeScript 5`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 110`** (1 nodes): `Tailwind CSS 4`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 111`** (1 nodes): `shadcn/ui`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 112`** (1 nodes): `PostgreSQL`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 113`** (1 nodes): `Prisma 7`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 114`** (1 nodes): `Nodemailer`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 115`** (1 nodes): `Zustand`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 116`** (1 nodes): `TanStack React Query`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 117`** (1 nodes): `Vercel`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 118`** (1 nodes): `Role-Based Access Control (5 roles)`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 119`** (1 nodes): `Commesse Management`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 120`** (1 nodes): `Ticketing System`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 121`** (1 nodes): `Kanban Board`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 122`** (1 nodes): `Timesheet`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 123`** (1 nodes): `Leave Management`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 124`** (1 nodes): `Dashboard KPI`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 125`** (1 nodes): `AppTicket Interface`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `auth()` connect `API Route Handlers` to `Time Entries & Product Routes`, `App Context & Auth`?**
  _High betweenness centrality (0.023) - this node is a cross-community bridge._
- **Why does `handleDelete()` connect `Detail Pages (Clienti/Prodotti/Tickets)` to `API Client Wrapper`?**
  _High betweenness centrality (0.008) - this node is a cross-community bridge._
- **Why does `deleteClientCompany()` connect `API Client Wrapper` to `Detail Pages (Clienti/Prodotti/Tickets)`, `Clienti Page`?**
  _High betweenness centrality (0.008) - this node is a cross-community bridge._
- **Are the 38 inferred relationships involving `auth()` (e.g. with `GET()` and `POST()`) actually correct?**
  _`auth()` has 38 INFERRED edges - model-reasoned connections that need verification._
- **What connects `Activity Log Table`, `App Settings Table`, `Ticket Attachments Table` to the rest of the system?**
  _70 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `API Client Wrapper` be split into smaller, more focused modules?**
  _Cohesion score 0.07 - nodes in this community are weakly interconnected._
- **Should `API Route Handlers` be split into smaller, more focused modules?**
  _Cohesion score 0.04 - nodes in this community are weakly interconnected._