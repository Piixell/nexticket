# Graph Report - nexticket  (2026-09-18)

## Corpus Check
- 164 files · ~97,197 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 786 nodes · 1627 edges · 74 communities detected
- Extraction: 90% EXTRACTED · 10% INFERRED · 0% AMBIGUOUS · INFERRED: 167 edges (avg confidence: 0.81)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `eb58e499`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- [[_COMMUNITY_Community 0|Community 0]]
- [[_COMMUNITY_Community 1|Community 1]]
- [[_COMMUNITY_Community 2|Community 2]]
- [[_COMMUNITY_Community 3|Community 3]]
- [[_COMMUNITY_Community 4|Community 4]]
- [[_COMMUNITY_Community 5|Community 5]]
- [[_COMMUNITY_Community 6|Community 6]]
- [[_COMMUNITY_Community 7|Community 7]]
- [[_COMMUNITY_Community 8|Community 8]]
- [[_COMMUNITY_Community 9|Community 9]]
- [[_COMMUNITY_Community 10|Community 10]]
- [[_COMMUNITY_Community 11|Community 11]]
- [[_COMMUNITY_Community 12|Community 12]]
- [[_COMMUNITY_Community 13|Community 13]]
- [[_COMMUNITY_Community 14|Community 14]]
- [[_COMMUNITY_Community 15|Community 15]]
- [[_COMMUNITY_Community 16|Community 16]]
- [[_COMMUNITY_Community 17|Community 17]]
- [[_COMMUNITY_Community 18|Community 18]]
- [[_COMMUNITY_Community 19|Community 19]]
- [[_COMMUNITY_Community 20|Community 20]]
- [[_COMMUNITY_Community 21|Community 21]]
- [[_COMMUNITY_Community 22|Community 22]]
- [[_COMMUNITY_Community 23|Community 23]]
- [[_COMMUNITY_Community 24|Community 24]]
- [[_COMMUNITY_Community 25|Community 25]]
- [[_COMMUNITY_Community 27|Community 27]]
- [[_COMMUNITY_Community 28|Community 28]]
- [[_COMMUNITY_Community 29|Community 29]]
- [[_COMMUNITY_Community 30|Community 30]]
- [[_COMMUNITY_Community 31|Community 31]]
- [[_COMMUNITY_Community 32|Community 32]]
- [[_COMMUNITY_Community 33|Community 33]]
- [[_COMMUNITY_Community 34|Community 34]]
- [[_COMMUNITY_Community 35|Community 35]]
- [[_COMMUNITY_Community 36|Community 36]]
- [[_COMMUNITY_Community 37|Community 37]]
- [[_COMMUNITY_Community 39|Community 39]]
- [[_COMMUNITY_Community 40|Community 40]]
- [[_COMMUNITY_Community 41|Community 41]]
- [[_COMMUNITY_Community 45|Community 45]]
- [[_COMMUNITY_Community 50|Community 50]]
- [[_COMMUNITY_Community 51|Community 51]]
- [[_COMMUNITY_Community 52|Community 52]]
- [[_COMMUNITY_Community 69|Community 69]]
- [[_COMMUNITY_Community 70|Community 70]]
- [[_COMMUNITY_Community 71|Community 71]]
- [[_COMMUNITY_Community 72|Community 72]]
- [[_COMMUNITY_Community 73|Community 73]]
- [[_COMMUNITY_Community 74|Community 74]]
- [[_COMMUNITY_Community 75|Community 75]]
- [[_COMMUNITY_Community 76|Community 76]]
- [[_COMMUNITY_Community 77|Community 77]]
- [[_COMMUNITY_Community 78|Community 78]]
- [[_COMMUNITY_Community 79|Community 79]]
- [[_COMMUNITY_Community 80|Community 80]]
- [[_COMMUNITY_Community 81|Community 81]]
- [[_COMMUNITY_Community 82|Community 82]]
- [[_COMMUNITY_Community 83|Community 83]]
- [[_COMMUNITY_Community 84|Community 84]]
- [[_COMMUNITY_Community 85|Community 85]]
- [[_COMMUNITY_Community 86|Community 86]]
- [[_COMMUNITY_Community 87|Community 87]]
- [[_COMMUNITY_Community 88|Community 88]]
- [[_COMMUNITY_Community 89|Community 89]]
- [[_COMMUNITY_Community 90|Community 90]]
- [[_COMMUNITY_Community 91|Community 91]]
- [[_COMMUNITY_Community 92|Community 92]]
- [[_COMMUNITY_Community 93|Community 93]]
- [[_COMMUNITY_Community 94|Community 94]]
- [[_COMMUNITY_Community 95|Community 95]]
- [[_COMMUNITY_Community 96|Community 96]]
- [[_COMMUNITY_Community 97|Community 97]]
- [[_COMMUNITY_Community 98|Community 98]]

## God Nodes (most connected - your core abstractions)
1. `auth()` - 95 edges
2. `cn()` - 41 edges
3. `get()` - 33 edges
4. `canAccessTicket()` - 23 edges
5. `Badge()` - 21 edges
6. `patch()` - 20 edges
7. `PATCH()` - 17 edges
8. `Label()` - 17 edges
9. `post()` - 17 edges
10. `del()` - 17 edges

## Surprising Connections (you probably didn't know these)
- `createNotification()` --conceptually_related_to--> `Real-time Notifications`  [INFERRED]
  src/lib/dal/notifications.ts → README.md
- `NexTicket Application` --references--> `Next.js Template SVG Icons`  [INFERRED]
  README.md → public/next.svg
- `NexTicket Platform` --conceptually_related_to--> `AppSidebar Component`  [INFERRED]
  README.md → src/components/layout/sidebar.tsx
- `NextAuth.js v4` --conceptually_related_to--> `AppProvider Context`  [INFERRED]
  README.md → src/lib/context.tsx
- `Supabase Realtime` --conceptually_related_to--> `useRealtime Hook`  [INFERRED]
  README.md → src/hooks/use-realtime.ts

## Hyperedges (group relationships)
- **Role-Based Access Control Enforcement** — route_post_clientproducts, route_post_clientmodules, route_patch_product, route_delete_product, route_post_productmodules, route_patch_productmodule, route_delete_productmodule, route_patch_profile, route_delete_profile, route_patch_profieemail [INFERRED 0.95]
- **Client-Product-Module Assignment Flow** — page_clientdetailpage, route_get_clientproducts, route_post_clientproducts, route_delete_clientproducts, route_get_clientmodules, route_post_clientmodules, route_delete_clientmodules, page_newticketdialog [INFERRED 0.85]
- **Profile Self-Service (Edit + Email + Password)** — page_profilopage, page_profiletab, page_securitytab, page_savebar, route_get_profile, route_patch_profile, route_patch_profieemail [EXTRACTED 1.00]
- **Notification Delivery Pipeline** — dal_notifications_createnotification, dal_notifications_createnotificationsafe, dal_notifications_sendemailnotification [INFERRED 0.85]
- **Ticket Mutation Triggers Notification** — dal_tickets_createticketcomment, dal_tickets_updateticketstatus, dal_tickets_updateticket, dal_notifications_createnotificationsafe [INFERRED 0.85]

## Communities (99 total, 39 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.08
Nodes (37): GET(), DAL Barrel Export, AppNotification Interface, createNotification(), createNotificationSafe(), deleteAllReadNotifications(), deleteNotification(), getNotifications() (+29 more)

### Community 1 - "Community 1"
Cohesion: 0.08
Nodes (46): Activity Log Table, App Settings Table, Auto Code Generation Pattern, Auto updated_at Trigger Pattern, Budget Warning System, check_budget_warning Trigger, Clients Table, Commessa Assignments Table (+38 more)

### Community 2 - "Community 2"
Cohesion: 0.14
Nodes (39): AppTicket Interface, addClientModule(), addClientProduct(), apiFetch(), createAssignment(), createCommessa(), createDefaultAppSettings(), createDevelopmentCategory() (+31 more)

### Community 3 - "Community 3"
Cohesion: 0.1
Nodes (29): addClientProduct(), getClientProducts(), removeClientProduct(), setClientProducts(), AppProduct Interface, addEditTag(), addModule(), cancelEdit() (+21 more)

### Community 4 - "Community 4"
Cohesion: 0.12
Nodes (23): AppProvider Context, playNotificationSound, sessionUserToAppUser Converter, AppUser Interface, getCurrentUserProfile(), getProfileById(), profileToAppUser(), createProfile() (+15 more)

### Community 5 - "Community 5"
Cohesion: 0.1
Nodes (13): approveTimesheetEntry(), getAllTicketTimeEntries(), getAppSettings(), getCommesse(), getLeaveRequests(), getTickets(), getTimesheetEntries(), updateAppSettings() (+5 more)

### Community 6 - "Community 6"
Cohesion: 0.14
Nodes (18): addTag(), clearFilters(), ColumnFilter(), format(), formatFileSize(), getColumnDisplayValue(), handleFileSelection(), handleSort() (+10 more)

### Community 7 - "Community 7"
Cohesion: 0.09
Nodes (26): Middleware Route Matcher, Protected Route Paths, Proxy Middleware, ClientDetailPage, ClientiPage (Client Listing), ColumnFilter (Header Filter Popover), CreateUserDialog, EditUserDialog (+18 more)

### Community 8 - "Community 8"
Cohesion: 0.12
Nodes (17): getAllAssignments(), getClients(), getProducts(), getProfileById(), getProfiles(), getTeams(), updateProfile(), updateProfileEmail() (+9 more)

### Community 9 - "Community 9"
Cohesion: 0.15
Nodes (17): DELETE(), GET(), POST(), createTicketAttachment(), deleteTicketAttachment(), getTicketAttachments(), mapRow(), storeTicketAttachment() (+9 more)

### Community 10 - "Community 10"
Cohesion: 0.16
Nodes (14): GET(), POST(), deleteTicketTimeEntry(), DELETE(), entryBelongsToTicket(), PATCH(), canAccessTicket(), canDeleteTicket() (+6 more)

### Community 11 - "Community 11"
Cohesion: 0.2
Nodes (19): getInboundBotProfileId(), appendComment(), claimInboundEmail(), detectSkipReason(), extractBody(), extractEmailFromSmtpFrom(), findThreadTicketId(), notifyOperators() (+11 more)

### Community 12 - "Community 12"
Cohesion: 0.15
Nodes (13): GET(), POST(), GET(), POST(), getCommesse(), GET(), GET(), auth() (+5 more)

### Community 14 - "Community 14"
Cohesion: 0.12
Nodes (14): get(), getAssignmentsByCommessa(), getClientById(), getClientModules(), getClientProducts(), getCommessaById(), getDashboardData(), getNotifications() (+6 more)

### Community 15 - "Community 15"
Cohesion: 0.16
Nodes (15): GET(), POST(), createAssignment(), createCommessa(), deleteAssignment(), deleteCommessa(), getAllAssignments(), getAssignmentsByCommessa() (+7 more)

### Community 16 - "Community 16"
Cohesion: 0.19
Nodes (15): apiKey(), downloadAttachments(), extractReceivedEmailId(), fetchNormalizedEmail(), normalizeHeaders(), normalizeMessageId(), parseAddress(), parseMessageIdList() (+7 more)

### Community 17 - "Community 17"
Cohesion: 0.15
Nodes (10): GET(), POST(), createStandaloneActivity(), createTicketTimeEntry(), getAllTicketTimeEntries(), getTicketTimeEntries(), getTimeEntrySummaryByOperator(), updateTicketTimeEntry() (+2 more)

### Community 18 - "Community 18"
Cohesion: 0.19
Nodes (11): createClientCompany(), deleteClientCompany(), getClientById(), getClients(), rowToClient(), updateClientCompany(), deleteStandaloneActivity(), updateStandaloneActivity() (+3 more)

### Community 19 - "Community 19"
Cohesion: 0.16
Nodes (8): getDevelopmentCategories(), getProductModules(), updateTicketStatus(), uploadTicketAttachment(), addTag(), reset(), submit(), update()

### Community 20 - "Community 20"
Cohesion: 0.2
Nodes (6): useNotifications(), useRealtime(), AppProvider(), initAudio(), playNotificationSound(), sessionUserToAppUser()

### Community 21 - "Community 21"
Cohesion: 0.29
Nodes (8): approveTimesheetEntry(), createTimesheetEntry(), dateStr(), deleteTimesheetEntry(), getTimesheetEntries(), getTimesheetEntryById(), updateTimesheetEntry(), POST()

### Community 22 - "Community 22"
Cohesion: 0.3
Nodes (6): addClientModule(), getClientModules(), removeClientModule(), DELETE(), GET(), POST()

### Community 23 - "Community 23"
Cohesion: 0.25
Nodes (10): async(), handleDeleteAttachment(), handleFileUpload(), handleStatusChange(), deleteTicketAttachment(), getTicketAttachments(), getTicketById(), getTicketComments() (+2 more)

### Community 24 - "Community 24"
Cohesion: 0.33
Nodes (7): createProductModule(), deleteProductModule(), getProductModules(), mapModuleRow(), updateProductModule(), DELETE(), PATCH()

### Community 25 - "Community 25"
Cohesion: 0.2
Nodes (4): useIsMobile(), SidebarMenuButton(), useSidebar(), Skeleton()

### Community 27 - "Community 27"
Cohesion: 0.38
Nodes (7): getNotificationPreferences(), getOrCreateNotificationPreferences(), mapPreference(), updateAllNotificationPreferences(), updateNotificationPreference(), GET(), PUT()

### Community 28 - "Community 28"
Cohesion: 0.5
Nodes (6): createProduct(), deleteProduct(), getProductById(), getProducts(), mapProductRow(), updateProduct()

### Community 29 - "Community 29"
Cohesion: 0.39
Nodes (7): getClientCommesse(), getClientUsers(), handleDelete(), handleSubmit(), set(), createClientCompany(), deleteClientCompany()

### Community 30 - "Community 30"
Cohesion: 0.39
Nodes (6): calculateHours(), handleEndTimeChange(), handleOpenDialog(), handleSave(), handleStartTimeChange(), resetForm()

### Community 31 - "Community 31"
Cohesion: 0.43
Nodes (6): createDefaultAppSettings(), getAppSettings(), mapRow(), updateAppSettings(), GET(), POST()

### Community 32 - "Community 32"
Cohesion: 0.29
Nodes (5): GET(), POST(), createDevelopmentCategory(), getDevelopmentCategories(), updateDevelopmentCategory()

### Community 34 - "Community 34"
Cohesion: 0.52
Nodes (3): DELETE(), GET(), POST()

### Community 36 - "Community 36"
Cohesion: 0.4
Nodes (3): handleLogout(), TooltipContent(), TooltipProvider()

### Community 40 - "Community 40"
Cohesion: 0.5
Nodes (4): CreateProductDialog, ProdottiPage (Product Catalog), ProductDetailPage, GET /api/products/[id]/modules

### Community 45 - "Community 45"
Cohesion: 0.67
Nodes (3): useApp Hook, NexTicket Platform, AppSidebar Component

## Knowledge Gaps
- **70 isolated node(s):** `SkipInboundError`, `ResendApiError`, `Activity Log Table`, `App Settings Table`, `Ticket Attachments Table` (+65 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **39 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `auth()` connect `Community 12` to `Community 32`, `Community 34`, `Community 4`, `Community 37`, `Community 9`, `Community 10`, `Community 15`, `Community 17`, `Community 18`, `Community 21`, `Community 22`, `Community 24`, `Community 28`, `Community 31`?**
  _High betweenness centrality (0.264) - this node is a cross-community bridge._
- **Why does `AppUser Interface` connect `Community 4` to `Community 2`, `Community 20`?**
  _High betweenness centrality (0.147) - this node is a cross-community bridge._
- **Are the 50 inferred relationships involving `auth()` (e.g. with `DevelopmentLayout()` and `GET()`) actually correct?**
  _`auth()` has 50 INFERRED edges - model-reasoned connections that need verification._
- **Are the 12 inferred relationships involving `canAccessTicket()` (e.g. with `GET()` and `PATCH()`) actually correct?**
  _`canAccessTicket()` has 12 INFERRED edges - model-reasoned connections that need verification._
- **What connects `SkipInboundError`, `ResendApiError`, `Activity Log Table` to the rest of the system?**
  _70 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.08 - nodes in this community are weakly interconnected._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.08 - nodes in this community are weakly interconnected._