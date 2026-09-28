# Graph Report - nexticket  (2026-09-28)

## Corpus Check
- 231 files · ~139,246 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 1171 nodes · 2717 edges · 90 communities detected
- Extraction: 90% EXTRACTED · 10% INFERRED · 0% AMBIGUOUS · INFERRED: 276 edges (avg confidence: 0.81)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `0aac8146`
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
- [[_COMMUNITY_Community 26|Community 26]]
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
- [[_COMMUNITY_Community 38|Community 38]]
- [[_COMMUNITY_Community 39|Community 39]]
- [[_COMMUNITY_Community 40|Community 40]]
- [[_COMMUNITY_Community 41|Community 41]]
- [[_COMMUNITY_Community 42|Community 42]]
- [[_COMMUNITY_Community 43|Community 43]]
- [[_COMMUNITY_Community 44|Community 44]]
- [[_COMMUNITY_Community 45|Community 45]]
- [[_COMMUNITY_Community 46|Community 46]]
- [[_COMMUNITY_Community 47|Community 47]]
- [[_COMMUNITY_Community 48|Community 48]]
- [[_COMMUNITY_Community 49|Community 49]]
- [[_COMMUNITY_Community 50|Community 50]]
- [[_COMMUNITY_Community 51|Community 51]]
- [[_COMMUNITY_Community 52|Community 52]]
- [[_COMMUNITY_Community 53|Community 53]]
- [[_COMMUNITY_Community 54|Community 54]]
- [[_COMMUNITY_Community 55|Community 55]]
- [[_COMMUNITY_Community 56|Community 56]]
- [[_COMMUNITY_Community 60|Community 60]]
- [[_COMMUNITY_Community 61|Community 61]]
- [[_COMMUNITY_Community 62|Community 62]]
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

## God Nodes (most connected - your core abstractions)
1. `auth()` - 138 edges
2. `cn()` - 76 edges
3. `get()` - 39 edges
4. `isInternalRole()` - 37 edges
5. `Badge()` - 30 edges
6. `PATCH()` - 29 edges
7. `DELETE()` - 24 edges
8. `Label()` - 24 edges
9. `post()` - 24 edges
10. `patch()` - 24 edges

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

## Communities (117 total, 41 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.05
Nodes (62): GET(), notificationEmailHeaders(), DAL Barrel Export, AppNotification Interface, createNotification(), createNotificationSafe(), deleteAllReadNotifications(), deleteNotification() (+54 more)

### Community 1 - "Community 1"
Cohesion: 0.06
Nodes (49): DELETE(), errorResponse(), GET(), POST(), dayIndex(), ganttWindow(), canManageTask(), averageTaskProgress() (+41 more)

### Community 2 - "Community 2"
Cohesion: 0.08
Nodes (46): Activity Log Table, App Settings Table, Auto Code Generation Pattern, Auto updated_at Trigger Pattern, Budget Warning System, check_budget_warning Trigger, Clients Table, Commessa Assignments Table (+38 more)

### Community 3 - "Community 3"
Cohesion: 0.11
Nodes (30): changeClientText(), changeCommessaText(), emptyForm(), load(), save(), validActivityFields(), changeActivityClientSelection(), changeActivityCommessaSelection() (+22 more)

### Community 4 - "Community 4"
Cohesion: 0.13
Nodes (21): getCurrentUserProfile(), getProfileById(), profileToAppUser(), createProfile(), createTeam(), deleteProfile(), deleteTeam(), getProfileById() (+13 more)

### Community 5 - "Community 5"
Cohesion: 0.09
Nodes (23): Boolean(), createLeave(), createOnDay(), format(), validateCommessaInput(), hasPendingRequest(), apiKey(), downloadAttachments() (+15 more)

### Community 6 - "Community 6"
Cohesion: 0.11
Nodes (23): GET(), POST(), clientCommessaWhere(), dateOnly(), presentCommessaToClient(), canManageCommessa(), GET(), POST() (+15 more)

### Community 7 - "Community 7"
Cohesion: 0.07
Nodes (8): cn(), cn(), cn(), Checkbox(), cn(), cn(), PopoverDescription(), cn()

### Community 8 - "Community 8"
Cohesion: 0.12
Nodes (21): buildActivityTiming(), canMutateActivity(), canReadAllActivities(), cleanEmail(), localInstant(), normalizeTravelDetails(), resolveReportRecipient(), validateActivityRelations() (+13 more)

### Community 9 - "Community 9"
Cohesion: 0.08
Nodes (21): ClientCommessaDetail(), TaskPanel(), refreshPlanProgress(), deleteAssignment(), get(), getAllAssignments(), getAllTicketTimeEntries(), getAssignmentsByCommessa() (+13 more)

### Community 10 - "Community 10"
Cohesion: 0.14
Nodes (25): confirm(), addClientModule(), addClientProduct(), addTaskComment(), apiFetch(), createActivity(), createActivityReportRequest(), createAssignment() (+17 more)

### Community 11 - "Community 11"
Cohesion: 0.09
Nodes (26): Middleware Route Matcher, Protected Route Paths, Proxy Middleware, ClientDetailPage, ClientiPage (Client Listing), ColumnFilter (Header Filter Popover), CreateUserDialog, EditUserDialog (+18 more)

### Community 12 - "Community 12"
Cohesion: 0.15
Nodes (17): GET(), POST(), createTicketAttachment(), deleteTicketAttachment(), getTicketAttachments(), mapRow(), storeTicketAttachment(), getSupabaseBrowserClient() (+9 more)

### Community 13 - "Community 13"
Cohesion: 0.12
Nodes (12): GET(), POST(), GET(), deleteAssignment(), getTimesheetByCommessa(), createDevelopmentCategory(), getDevelopmentCategories(), updateDevelopmentCategory() (+4 more)

### Community 14 - "Community 14"
Cohesion: 0.13
Nodes (18): setClientProducts(), cancelEdit(), handleAddModule(), handleAddProduct(), handleRemoveModule(), handleRemoveProduct(), handleTabChange(), handleToggleActive() (+10 more)

### Community 15 - "Community 15"
Cohesion: 0.14
Nodes (21): addEditTag(), async(), formatFileSize(), getFileIcon(), handleDeleteAttachment(), handleFileUpload(), handleStatusChange(), handleSubmitComment() (+13 more)

### Community 16 - "Community 16"
Cohesion: 0.16
Nodes (13): addClientModule(), getClientModules(), removeClientModule(), createProductModule(), deleteProductModule(), getProductModules(), mapModuleRow(), updateProductModule() (+5 more)

### Community 17 - "Community 17"
Cohesion: 0.14
Nodes (13): AppLayoutInner(), DashboardLayout(), AppProvider Context, playNotificationSound, sessionUserToAppUser Converter, AppUser Interface, useNotifications(), useRealtime() (+5 more)

### Community 18 - "Community 18"
Cohesion: 0.18
Nodes (15): GET(), POST(), DELETE(), createActivity(), listActivities(), createStandaloneActivity(), getAllTicketTimeEntries(), getTimeEntrySummaryByOperator() (+7 more)

### Community 19 - "Community 19"
Cohesion: 0.2
Nodes (10): deleteActivity(), deleteStandaloneActivity(), updateStandaloneActivity(), AppTicket Interface, activityError(), DELETE(), GET(), PATCH() (+2 more)

### Community 20 - "Community 20"
Cohesion: 0.17
Nodes (19): approveTimesheetEntry(), getProfileById(), markAllNotificationsRead(), markNotificationAsRead(), patch(), updateActivity(), updateAppSettings(), updateCommessa() (+11 more)

### Community 21 - "Community 21"
Cohesion: 0.16
Nodes (11): useIsMobile(), handleLogout(), cn(), handleKeyDown(), SidebarMenu(), SidebarMenuButton(), SidebarMenuItem(), useSidebar() (+3 more)

### Community 22 - "Community 22"
Cohesion: 0.19
Nodes (13): addClientProduct(), getClientProducts(), removeClientProduct(), AppProduct Interface, createProduct(), deleteProduct(), getProductById(), getProducts() (+5 more)

### Community 23 - "Community 23"
Cohesion: 0.22
Nodes (13): CompanyTab(), getAppSettings(), exportCSV(), handleApprove(), handleDelete(), handleSave(), openAddDialog(), openEditDialog() (+5 more)

### Community 24 - "Community 24"
Cohesion: 0.16
Nodes (6): ClientCommessePage(), Badge(), cn(), Table(), TableBody(), TableHeader()

### Community 25 - "Community 25"
Cohesion: 0.12
Nodes (16): TaskComments(), TaskForm(), deactivateClientContact(), del(), deleteActivity(), deleteAllReadNotifications(), deleteClientCompany(), deleteCommessa() (+8 more)

### Community 26 - "Community 26"
Cohesion: 0.18
Nodes (10): cn(), handleNotificationClick(), handleViewAll(), toggleTheme(), cn(), groupByDate(), cn(), DropdownMenuPortal() (+2 more)

### Community 27 - "Community 27"
Cohesion: 0.16
Nodes (9): calculateHours(), handleEndTimeChange(), handleOpenDialog(), handleSave(), handleStartTimeChange(), resetForm(), filterActivities(), getActivitySaveTarget() (+1 more)

### Community 28 - "Community 28"
Cohesion: 0.21
Nodes (11): createLeaveRequest(), dateStr(), getLeaveRequests(), mapLeaveRequest(), canManageLeaveRequests(), isValidIsoDate(), normalizeLeaveRequestInput(), normalizeLeaveStatusUpdate() (+3 more)

### Community 29 - "Community 29"
Cohesion: 0.23
Nodes (13): canManage(), DELETE(), PATCH(), canManage(), POST(), createClientContact(), deactivateClientContact(), getClientContacts() (+5 more)

### Community 30 - "Community 30"
Cohesion: 0.25
Nodes (14): addTag(), clearFilters(), ColumnFilter(), format(), formatFileSize(), getColumnDisplayValue(), handleFileSelection(), handleSort() (+6 more)

### Community 31 - "Community 31"
Cohesion: 0.2
Nodes (9): createTicketTimeEntry(), deleteTicketTimeEntry(), getTicketTimeEntries(), updateTicketTimeEntry(), activityBelongsToTicket(), DELETE(), entryBelongsToTicket(), mutationError() (+1 more)

### Community 32 - "Community 32"
Cohesion: 0.24
Nodes (10): createTeam(), deleteTeam(), getClients(), getProfiles(), getTeams(), updateTeam(), Tabs(), handleDeleteConfirm() (+2 more)

### Community 33 - "Community 33"
Cohesion: 0.19
Nodes (8): activityHoursFromMinutes(), getActivityReportTotals(), groupActivitiesByCommessa(), groupActivitiesByDay(), groupActivitiesByOperator(), groupActivitiesByTicket(), recalculateTicketHours(), getTickets()

### Community 34 - "Community 34"
Cohesion: 0.32
Nodes (9): approveTimesheetEntry(), bulkApproveTimesheetEntries(), createTimesheetEntry(), dateStr(), deleteTimesheetEntry(), getTimesheetEntries(), getTimesheetEntryById(), updateTimesheetEntry() (+1 more)

### Community 35 - "Community 35"
Cohesion: 0.33
Nodes (8): GET(), POST(), createClientCompany(), deleteClientCompany(), getClientById(), getClients(), rowToClient(), updateClientCompany()

### Community 36 - "Community 36"
Cohesion: 0.23
Nodes (11): addModule(), cancelEditModule(), handleDelete(), handleDeleteModule(), handleSave(), saveModule(), startEditModule(), deleteProduct() (+3 more)

### Community 37 - "Community 37"
Cohesion: 0.35
Nodes (6): createDefaultAppSettings(), getAppSettings(), mapRow(), updateAppSettings(), GET(), POST()

### Community 38 - "Community 38"
Cohesion: 0.31
Nodes (6): chooseLegacyCommessa(), mapLegacyTimeEntry(), chunks(), matchesLegacyTimesheet(), migrateActivities(), summarizeMigration()

### Community 39 - "Community 39"
Cohesion: 0.33
Nodes (9): generateTimesheetEntries(), getCommessaById(), getLeavesByUser(), getNotificationsByUser(), getTicketsByCommessa(), getTimesheetByCommessa(), getTimesheetByUser(), getUnreadNotificationsCount() (+1 more)

### Community 40 - "Community 40"
Cohesion: 0.25
Nodes (7): emptyForm(), submit(), userLabel(), day(), initialValue(), assertSmartFieldsValid(), Label()

### Community 41 - "Community 41"
Cohesion: 0.38
Nodes (7): getNotificationPreferences(), getOrCreateNotificationPreferences(), mapPreference(), updateAllNotificationPreferences(), updateNotificationPreference(), GET(), PUT()

### Community 42 - "Community 42"
Cohesion: 0.24
Nodes (4): addTag(), reset(), submit(), update()

### Community 43 - "Community 43"
Cohesion: 0.42
Nodes (6): getTicketsByCommessa(), getTicketsForClient(), canReadCommessa(), isClientRole(), GET(), POST()

### Community 44 - "Community 44"
Cohesion: 0.46
Nodes (4): filterEntityOptions(), normalize(), resolveEntityOption(), updateEntityAutocompleteText()

### Community 45 - "Community 45"
Cohesion: 0.48
Nodes (5): getClientCommesse(), getClientUsers(), handleDelete(), handleSubmit(), set()

### Community 46 - "Community 46"
Cohesion: 0.53
Nodes (4): SelectLabel(), SelectScrollDownButton(), SelectScrollUpButton(), SelectSeparator()

### Community 53 - "Community 53"
Cohesion: 0.5
Nodes (4): CreateProductDialog, ProdottiPage (Product Catalog), ProductDetailPage, GET /api/products/[id]/modules

### Community 56 - "Community 56"
Cohesion: 0.67
Nodes (3): useApp Hook, NexTicket Platform, AppSidebar Component

## Knowledge Gaps
- **69 isolated node(s):** `SkipInboundError`, `ResendApiError`, `Activity Log Table`, `App Settings Table`, `Ticket Attachments Table` (+64 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **41 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `auth()` connect `Community 13` to `Community 0`, `Community 1`, `Community 34`, `Community 35`, `Community 4`, `Community 37`, `Community 6`, `Community 8`, `Community 43`, `Community 12`, `Community 16`, `Community 18`, `Community 19`, `Community 22`, `Community 28`, `Community 29`, `Community 31`?**
  _High betweenness centrality (0.222) - this node is a cross-community bridge._
- **Why does `Boolean()` connect `Community 5` to `Community 18`, `Community 31`?**
  _High betweenness centrality (0.158) - this node is a cross-community bridge._
- **Why does `cn()` connect `Community 7` to `Community 3`, `Community 5`, `Community 14`, `Community 15`, `Community 17`, `Community 21`, `Community 23`, `Community 24`, `Community 26`, `Community 27`, `Community 30`, `Community 32`, `Community 33`, `Community 40`, `Community 42`, `Community 44`, `Community 45`, `Community 46`, `Community 48`, `Community 49`, `Community 50`, `Community 51`, `Community 52`?**
  _High betweenness centrality (0.143) - this node is a cross-community bridge._
- **Are the 63 inferred relationships involving `auth()` (e.g. with `DevelopmentLayout()` and `GET()`) actually correct?**
  _`auth()` has 63 INFERRED edges - model-reasoned connections that need verification._
- **Are the 15 inferred relationships involving `isInternalRole()` (e.g. with `DevelopmentLayout()` and `GET()`) actually correct?**
  _`isInternalRole()` has 15 INFERRED edges - model-reasoned connections that need verification._
- **What connects `SkipInboundError`, `ResendApiError`, `Activity Log Table` to the rest of the system?**
  _69 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.05 - nodes in this community are weakly interconnected._