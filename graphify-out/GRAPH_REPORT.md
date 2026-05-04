# Graph Report - .  (2026-05-04)

## Corpus Check
- 140 files · ~73,405 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 470 nodes · 497 edges · 21 communities detected
- Extraction: 94% EXTRACTED · 6% INFERRED · 0% AMBIGUOUS · INFERRED: 29 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- [[_COMMUNITY_Lib Api|Lib Api]]
- [[_COMMUNITY_Activities Route|Activities Route]]
- [[_COMMUNITY_Dal Auth|Dal Auth]]
- [[_COMMUNITY_Id Page|Id Page]]
- [[_COMMUNITY_Callback Route|Callback Route]]
- [[_COMMUNITY_Dal Notifications|Dal Notifications]]
- [[_COMMUNITY_Src App|Src App]]
- [[_COMMUNITY_Dal Commesse|Dal Commesse]]
- [[_COMMUNITY_Dal Notification|Dal Notification]]
- [[_COMMUNITY_Hooks Use|Hooks Use]]
- [[_COMMUNITY_Dal Timesheet|Dal Timesheet]]
- [[_COMMUNITY_Attivita Page|Attivita Page]]
- [[_COMMUNITY_Src Components|Src Components]]
- [[_COMMUNITY_Dal Clients|Dal Clients]]
- [[_COMMUNITY_Attachments Route|Attachments Route]]
- [[_COMMUNITY_Hooks Use|Hooks Use]]
- [[_COMMUNITY_Dal Settings|Dal Settings]]
- [[_COMMUNITY_Assignments Route|Assignments Route]]
- [[_COMMUNITY_Src App|Src App]]
- [[_COMMUNITY_Src App|Src App]]
- [[_COMMUNITY_Nexticket Test|Nexticket Test]]

## God Nodes (most connected - your core abstractions)
1. `get()` - 26 edges
2. `patch()` - 15 edges
3. `del()` - 12 edges
4. `DELETE()` - 11 edges
5. `post()` - 11 edges
6. `PATCH()` - 10 edges
7. `apiFetch()` - 6 edges
8. `createNotification()` - 6 edges
9. `GET()` - 5 edges
10. `profileToAppUser()` - 5 edges

## Surprising Connections (you probably didn't know these)
- `async()` --calls--> `getTicketTimeEntrySummary()`  [INFERRED]
  src\app\(app)\tickets\[id]\page.tsx → src\lib\api.ts
- `PATCH()` --calls--> `updateStandaloneActivity()`  [INFERRED]
  src\app\api\timesheet\[id]\route.ts → src\lib\dal\ticket-time-entries.ts
- `DELETE()` --calls--> `deleteStandaloneActivity()`  [INFERRED]
  src\app\api\timesheet\[id]\route.ts → src\lib\dal\ticket-time-entries.ts
- `DELETE()` --calls--> `deleteProfile()`  [INFERRED]
  src\app\api\timesheet\[id]\route.ts → src\lib\dal\profiles.ts
- `sendEmailNotification()` --calls--> `logEmailSent()`  [INFERRED]
  src\lib\dal\notifications.ts → src\lib\email.ts

## Communities

### Community 0 - "Lib Api"
Cohesion: 0.06
Nodes (62): apiFetch(), approveTimesheetEntry(), createAssignment(), createClientCompany(), createCommessa(), createDefaultAppSettings(), createTeam(), createTicket() (+54 more)

### Community 1 - "Activities Route"
Cohesion: 0.08
Nodes (9): POST(), createStandaloneActivity(), deleteStandaloneActivity(), getTimeEntrySummaryByOperator(), updateStandaloneActivity(), DELETE(), GET(), PATCH() (+1 more)

### Community 2 - "Dal Auth"
Cohesion: 0.13
Nodes (10): getCurrentUserProfile(), getProfileById(), profileToAppUser(), createProfile(), deleteProfile(), getProfileById(), updateProfile(), POST() (+2 more)

### Community 3 - "Id Page"
Cohesion: 0.12
Nodes (5): async(), handleDelete(), handleStatusChange(), saveEdit(), startEdit()

### Community 4 - "Callback Route"
Cohesion: 0.15
Nodes (11): GET(), createNotification(), createTicket(), createTicketComment(), getNextTicketCode(), getTicketById(), mapTicketRow(), updateTicket() (+3 more)

### Community 5 - "Dal Notifications"
Cohesion: 0.15
Nodes (8): getUnreadCount(), sendEmailNotification(), checkRateLimit(), getEmailTemplate(), logEmailSent(), sendNotificationEmail(), shouldSendEmail(), GET()

### Community 6 - "Src App"
Cohesion: 0.15
Nodes (3): addTag(), removeTag(), updateField()

### Community 7 - "Dal Commesse"
Cohesion: 0.18
Nodes (7): createAssignment(), createCommessa(), getCommessaById(), getNextCommessaCode(), rowToAssignment(), rowToCommessa(), updateCommessa()

### Community 9 - "Dal Notification"
Cohesion: 0.31
Nodes (7): getNotificationPreferences(), getOrCreateNotificationPreferences(), mapPreference(), updateAllNotificationPreferences(), updateNotificationPreference(), GET(), PUT()

### Community 10 - "Hooks Use"
Cohesion: 0.22
Nodes (3): useNotifications(), useRealtime(), AppProvider()

### Community 11 - "Dal Timesheet"
Cohesion: 0.33
Nodes (5): approveTimesheetEntry(), createTimesheetEntry(), dateStr(), getTimesheetEntryById(), updateTimesheetEntry()

### Community 12 - "Attivita Page"
Cohesion: 0.39
Nodes (6): calculateHours(), handleEndTimeChange(), handleOpenDialog(), handleSave(), handleStartTimeChange(), resetForm()

### Community 15 - "Src Components"
Cohesion: 0.33
Nodes (2): SidebarMenuButton(), useSidebar()

### Community 16 - "Dal Clients"
Cohesion: 0.43
Nodes (4): createClientCompany(), getClientById(), rowToClient(), updateClientCompany()

### Community 17 - "Attachments Route"
Cohesion: 0.33
Nodes (3): GET(), POST(), createTicketAttachment()

### Community 21 - "Hooks Use"
Cohesion: 0.4
Nodes (2): getSupabaseBrowserClient(), createClient()

### Community 22 - "Dal Settings"
Cohesion: 0.7
Nodes (4): createDefaultAppSettings(), getAppSettings(), mapRow(), updateAppSettings()

### Community 24 - "Assignments Route"
Cohesion: 0.5
Nodes (1): GET()

### Community 25 - "Src App"
Cohesion: 0.5
Nodes (1): GET()

### Community 26 - "Src App"
Cohesion: 0.5
Nodes (1): GET()

### Community 30 - "Nexticket Test"
Cohesion: 0.67
Nodes (1): test()

## Knowledge Gaps
- **Thin community `Src Components`** (7 nodes): `sidebar.tsx`, `cn()`, `handleKeyDown()`, `SidebarMenu()`, `SidebarMenuButton()`, `SidebarMenuItem()`, `useSidebar()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Hooks Use`** (5 nodes): `getSupabaseBrowserClient()`, `useSupabaseQuery()`, `use-supabase-query.ts`, `client.ts`, `createClient()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Assignments Route`** (4 nodes): `GET()`, `POST()`, `route.ts`, `route.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Src App`** (4 nodes): `route.ts`, `route.ts`, `GET()`, `POST()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Src App`** (4 nodes): `route.ts`, `route.ts`, `GET()`, `POST()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Nexticket Test`** (3 nodes): `test()`, `test-notification.js`, `test-notification.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `getTicketTimeEntrySummary()` connect `Lib Api` to `Id Page`?**
  _High betweenness centrality (0.011) - this node is a cross-community bridge._
- **Why does `async()` connect `Id Page` to `Lib Api`?**
  _High betweenness centrality (0.011) - this node is a cross-community bridge._
- **Why does `DELETE()` connect `Activities Route` to `Dal Auth`?**
  _High betweenness centrality (0.008) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `DELETE()` (e.g. with `deleteStandaloneActivity()` and `deleteProfile()`) actually correct?**
  _`DELETE()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `Lib Api` be split into smaller, more focused modules?**
  _Cohesion score 0.06 - nodes in this community are weakly interconnected._
- **Should `Activities Route` be split into smaller, more focused modules?**
  _Cohesion score 0.08 - nodes in this community are weakly interconnected._
- **Should `Dal Auth` be split into smaller, more focused modules?**
  _Cohesion score 0.13 - nodes in this community are weakly interconnected._