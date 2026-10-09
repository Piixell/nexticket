# Graph Report - nexticket  (2026-10-09)

## Corpus Check
- 242 files · ~144,989 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 1206 nodes · 2795 edges · 91 communities detected
- Extraction: 90% EXTRACTED · 10% INFERRED · 0% AMBIGUOUS · INFERRED: 287 edges (avg confidence: 0.81)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `8535a572`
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
- [[_COMMUNITY_Community 58|Community 58]]
- [[_COMMUNITY_Community 62|Community 62]]
- [[_COMMUNITY_Community 63|Community 63]]
- [[_COMMUNITY_Community 64|Community 64]]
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
- [[_COMMUNITY_Community 117|Community 117]]
- [[_COMMUNITY_Community 118|Community 118]]
- [[_COMMUNITY_Community 119|Community 119]]

## God Nodes (most connected - your core abstractions)
1. `auth()` - 139 edges
2. `cn()` - 76 edges
3. `get()` - 39 edges
4. `isInternalRole()` - 37 edges
5. `Badge()` - 30 edges
6. `PATCH()` - 29 edges
7. `canAccessTicket()` - 25 edges
8. `DELETE()` - 24 edges
9. `Label()` - 24 edges
10. `post()` - 24 edges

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

## Communities (120 total, 43 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.05
Nodes (67): GET(), DAL Barrel Export, AppNotification Interface, createNotification(), createNotificationSafe(), deleteAllReadNotifications(), deleteNotification(), getNotifications() (+59 more)

### Community 1 - "Community 1"
Cohesion: 0.06
Nodes (52): DELETE(), errorResponse(), GET(), POST(), dayIndex(), ganttWindow(), canManageTask(), averageTaskProgress() (+44 more)

### Community 2 - "Community 2"
Cohesion: 0.05
Nodes (42): buildActivityTiming(), canMutateActivity(), canReadAllActivities(), cleanEmail(), localInstant(), normalizeTravelDetails(), resolveReportRecipient(), validateActivityRelations() (+34 more)

### Community 3 - "Community 3"
Cohesion: 0.1
Nodes (45): TaskComments(), addClientModule(), addClientProduct(), addTaskComment(), apiFetch(), createActivity(), createAssignment(), createClientContact() (+37 more)

### Community 4 - "Community 4"
Cohesion: 0.08
Nodes (30): GET(), POST(), createTicketAttachment(), deleteTicketAttachment(), getTicketAttachmentById(), getTicketAttachments(), mapRow(), storeTicketAttachment() (+22 more)

### Community 5 - "Community 5"
Cohesion: 0.08
Nodes (46): Activity Log Table, App Settings Table, Auto Code Generation Pattern, Auto updated_at Trigger Pattern, Budget Warning System, check_budget_warning Trigger, Clients Table, Commessa Assignments Table (+38 more)

### Community 6 - "Community 6"
Cohesion: 0.06
Nodes (8): cn(), cn(), cn(), Checkbox(), cn(), cn(), PopoverDescription(), cn()

### Community 7 - "Community 7"
Cohesion: 0.12
Nodes (30): changeClientText(), changeCommessaText(), emptyForm(), load(), save(), validActivityFields(), changeActivityClientSelection(), changeActivityCommessaSelection() (+22 more)

### Community 8 - "Community 8"
Cohesion: 0.11
Nodes (23): groupActivitiesByDay(), CompanyTab(), createDefaultAppSettings(), createTeam(), deleteTeam(), getActivities(), getAllTicketTimeEntries(), getAppSettings() (+15 more)

### Community 9 - "Community 9"
Cohesion: 0.09
Nodes (19): ClientCommessaDetail(), ClientCommessePage(), TaskPanel(), refreshPlanProgress(), get(), getAssignmentsByCommessa(), getClientCommessaById(), getClientCommesse() (+11 more)

### Community 10 - "Community 10"
Cohesion: 0.12
Nodes (17): AppLayoutInner(), DashboardLayout(), AppProvider Context, playNotificationSound, sessionUserToAppUser Converter, AppUser Interface, useNotifications(), useRealtime() (+9 more)

### Community 11 - "Community 11"
Cohesion: 0.18
Nodes (16): DELETE(), GET(), AppTicket Interface, canAccessTicket(), canDeleteTicket(), canReadCommessa(), isClientRole(), isInternalRole() (+8 more)

### Community 12 - "Community 12"
Cohesion: 0.09
Nodes (26): Middleware Route Matcher, Protected Route Paths, Proxy Middleware, ClientDetailPage, ClientiPage (Client Listing), ColumnFilter (Header Filter Popover), CreateUserDialog, EditUserDialog (+18 more)

### Community 13 - "Community 13"
Cohesion: 0.15
Nodes (19): emptyForm(), submit(), userLabel(), assertSmartFieldsValid(), approveTimesheetEntry(), createTimesheetEntry(), deleteTimesheetEntry(), getAllAssignments() (+11 more)

### Community 14 - "Community 14"
Cohesion: 0.16
Nodes (17): clientCommessaWhere(), dateOnly(), presentCommessaToClient(), GET(), createCommessa(), deleteCommessa(), getAssignmentsByCommessa(), getClientCommessaById() (+9 more)

### Community 15 - "Community 15"
Cohesion: 0.18
Nodes (14): createProfile(), createTeam(), deleteProfile(), deleteTeam(), getProfiles(), getProfilesForClient(), getTeams(), updateTeam() (+6 more)

### Community 16 - "Community 16"
Cohesion: 0.16
Nodes (16): addClientProduct(), getClientProducts(), removeClientProduct(), setClientProducts(), AppProduct Interface, createProduct(), deleteProduct(), getProductById() (+8 more)

### Community 17 - "Community 17"
Cohesion: 0.16
Nodes (13): addClientModule(), getClientModules(), removeClientModule(), createProductModule(), deleteProductModule(), getProductModules(), mapModuleRow(), updateProductModule() (+5 more)

### Community 18 - "Community 18"
Cohesion: 0.15
Nodes (14): GET(), POST(), canManageCommessa(), POST(), canManage(), GET(), POST(), createAssignment() (+6 more)

### Community 19 - "Community 19"
Cohesion: 0.16
Nodes (11): useIsMobile(), handleLogout(), cn(), handleKeyDown(), SidebarMenu(), SidebarMenuButton(), SidebarMenuItem(), useSidebar() (+3 more)

### Community 20 - "Community 20"
Cohesion: 0.18
Nodes (18): addEditTag(), async(), cancelEdit(), formatFileSize(), getFileIcon(), handleDeleteAttachment(), handleFileUpload(), handleImageUpload() (+10 more)

### Community 21 - "Community 21"
Cohesion: 0.19
Nodes (15): apiKey(), downloadAttachments(), extractReceivedEmailId(), fetchNormalizedEmail(), normalizeHeaders(), normalizeMessageId(), parseAddress(), parseMessageIdList() (+7 more)

### Community 22 - "Community 22"
Cohesion: 0.13
Nodes (10): getDevelopmentCategories(), getProductModules(), getProducts(), updateTicketStatus(), handleDelete(), handleSubmit(), addTag(), reset() (+2 more)

### Community 23 - "Community 23"
Cohesion: 0.16
Nodes (12): handleAddModule(), handleRemoveModule(), handleTabChange(), handleToggleActive(), loadModules(), set(), deactivateClientContact(), getClientById() (+4 more)

### Community 24 - "Community 24"
Cohesion: 0.2
Nodes (13): addModule(), cancelEditModule(), handleDelete(), handleDeleteModule(), handleSave(), saveModule(), startEditModule(), getProductById() (+5 more)

### Community 25 - "Community 25"
Cohesion: 0.21
Nodes (11): createLeaveRequest(), dateStr(), getLeaveRequests(), mapLeaveRequest(), canManageLeaveRequests(), isValidIsoDate(), normalizeLeaveRequestInput(), normalizeLeaveStatusUpdate() (+3 more)

### Community 26 - "Community 26"
Cohesion: 0.2
Nodes (6): deleteAssignment(), updateLeaveRequestStatus(), activityError(), DELETE(), GET(), PATCH()

### Community 27 - "Community 27"
Cohesion: 0.25
Nodes (14): addTag(), clearFilters(), ColumnFilter(), format(), formatFileSize(), getColumnDisplayValue(), handleFileSelection(), handleSort() (+6 more)

### Community 28 - "Community 28"
Cohesion: 0.27
Nodes (7): getCurrentUserProfile(), getProfileById(), profileToAppUser(), getProfileById(), updateProfile(), PATCH(), POST()

### Community 29 - "Community 29"
Cohesion: 0.32
Nodes (9): approveTimesheetEntry(), bulkApproveTimesheetEntries(), createTimesheetEntry(), dateStr(), deleteTimesheetEntry(), getTimesheetEntries(), getTimesheetEntryById(), updateTimesheetEntry() (+1 more)

### Community 30 - "Community 30"
Cohesion: 0.19
Nodes (7): calculateHours(), handleEndTimeChange(), handleOpenDialog(), handleSave(), handleStartTimeChange(), resetForm(), deleteActivity()

### Community 31 - "Community 31"
Cohesion: 0.33
Nodes (8): GET(), POST(), createClientCompany(), deleteClientCompany(), getClientById(), getClients(), rowToClient(), updateClientCompany()

### Community 32 - "Community 32"
Cohesion: 0.28
Nodes (11): canManage(), DELETE(), PATCH(), createClientContact(), deactivateClientContact(), getClientContacts(), mapContact(), normalizeEmail() (+3 more)

### Community 33 - "Community 33"
Cohesion: 0.31
Nodes (6): chooseLegacyCommessa(), mapLegacyTimeEntry(), chunks(), matchesLegacyTimesheet(), migrateActivities(), summarizeMigration()

### Community 34 - "Community 34"
Cohesion: 0.33
Nodes (9): generateTimesheetEntries(), getCommessaById(), getLeavesByUser(), getNotificationsByUser(), getTicketsByCommessa(), getTimesheetByCommessa(), getTimesheetByUser(), getUnreadNotificationsCount() (+1 more)

### Community 35 - "Community 35"
Cohesion: 0.31
Nodes (8): GET(), POST(), createActivity(), listActivities(), createStandaloneActivity(), getAllTicketTimeEntries(), getTimeEntrySummaryByOperator(), GET()

### Community 36 - "Community 36"
Cohesion: 0.31
Nodes (6): cn(), handleNotificationClick(), handleViewAll(), toggleTheme(), ScrollArea(), ScrollBar()

### Community 37 - "Community 37"
Cohesion: 0.38
Nodes (7): getNotificationPreferences(), getOrCreateNotificationPreferences(), mapPreference(), updateAllNotificationPreferences(), updateNotificationPreference(), GET(), PUT()

### Community 38 - "Community 38"
Cohesion: 0.47
Nodes (6): createDefaultAppSettings(), getAppSettings(), mapRow(), updateAppSettings(), GET(), POST()

### Community 39 - "Community 39"
Cohesion: 0.33
Nodes (5): cn(), groupByDate(), cn(), DropdownMenuPortal(), DropdownMenuTrigger()

### Community 40 - "Community 40"
Cohesion: 0.28
Nodes (5): createLeave(), createOnDay(), format(), getLeaveRequests(), updateLeaveRequestStatus()

### Community 41 - "Community 41"
Cohesion: 0.43
Nodes (6): getClientCommesse(), getClientUsers(), handleDelete(), handleSubmit(), set(), createClientCompany()

### Community 42 - "Community 42"
Cohesion: 0.46
Nodes (4): filterEntityOptions(), normalize(), resolveEntityOption(), updateEntityAutocompleteText()

### Community 43 - "Community 43"
Cohesion: 0.29
Nodes (5): GET(), POST(), createDevelopmentCategory(), getDevelopmentCategories(), updateDevelopmentCategory()

### Community 44 - "Community 44"
Cohesion: 0.53
Nodes (4): SelectLabel(), SelectScrollDownButton(), SelectScrollUpButton(), SelectSeparator()

### Community 45 - "Community 45"
Cohesion: 0.6
Nodes (3): filterActivities(), getActivitySaveTarget(), getActivityTotals()

### Community 52 - "Community 52"
Cohesion: 0.5
Nodes (4): CreateProductDialog, ProdottiPage (Product Catalog), ProductDetailPage, GET /api/products/[id]/modules

### Community 58 - "Community 58"
Cohesion: 0.67
Nodes (3): useApp Hook, NexTicket Platform, AppSidebar Component

## Knowledge Gaps
- **69 isolated node(s):** `SkipInboundError`, `ResendApiError`, `Activity Log Table`, `App Settings Table`, `Ticket Attachments Table` (+64 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **43 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `auth()` connect `Community 18` to `Community 32`, `Community 1`, `Community 2`, `Community 35`, `Community 0`, `Community 4`, `Community 38`, `Community 11`, `Community 43`, `Community 14`, `Community 15`, `Community 16`, `Community 17`, `Community 25`, `Community 26`, `Community 28`, `Community 29`, `Community 31`?**
  _High betweenness centrality (0.253) - this node is a cross-community bridge._
- **Why does `cn()` connect `Community 6` to `Community 4`, `Community 7`, `Community 8`, `Community 10`, `Community 13`, `Community 19`, `Community 20`, `Community 22`, `Community 23`, `Community 24`, `Community 27`, `Community 30`, `Community 36`, `Community 39`, `Community 40`, `Community 41`, `Community 42`, `Community 44`, `Community 46`, `Community 47`, `Community 48`?**
  _High betweenness centrality (0.119) - this node is a cross-community bridge._
- **Why does `Boolean()` connect `Community 2` to `Community 40`, `Community 11`, `Community 21`?**
  _High betweenness centrality (0.115) - this node is a cross-community bridge._
- **Are the 64 inferred relationships involving `auth()` (e.g. with `DevelopmentLayout()` and `GET()`) actually correct?**
  _`auth()` has 64 INFERRED edges - model-reasoned connections that need verification._
- **Are the 15 inferred relationships involving `isInternalRole()` (e.g. with `DevelopmentLayout()` and `GET()`) actually correct?**
  _`isInternalRole()` has 15 INFERRED edges - model-reasoned connections that need verification._
- **What connects `SkipInboundError`, `ResendApiError`, `Activity Log Table` to the rest of the system?**
  _69 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.05 - nodes in this community are weakly interconnected._