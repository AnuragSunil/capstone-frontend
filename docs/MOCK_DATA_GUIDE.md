# Team 5 — Mock Data Guide

> **Location:** `Mock Data/`
> **Purpose:** Static datasets and mock servers for frontend development without a live backend

---

## What Exists

### `Mock Data/db.json` — json-server flat file

Used by the json-server mock API (port 3001). Contains the broader platform dataset.

| Collection | Count | Key Fields |
|-----------|-------|-----------|
| `currentUser` | 1 | id, firstName, lastName, email, roleId |
| `users` | 4 | Vaibhav Prakash, Rahul Sharma, Priya Nair, Ankit Verma |
| `roles` | 4 | Administrator, Support Manager, Support Engineer, Customer |
| `supportTeams` | 4 | L1 Support, L2 Support, Infrastructure, Application Support |
| `organizations` | 2 | ABC Technologies (Gold), XYZ Manufacturing (Silver) |
| `customers` | 2 | John Doe (CUS001), Emily Carter (CUS002) |
| `contacts` | 2 | One per organization |
| `assets` | 2 | Dell Latitude, Dell PowerEdge |
| `tickets` | 3 | TKT001 (Open), TKT002 (In Progress), TKT003 (Pending) |

**Start command:** `npm start` inside `Mock Data/` → serves on `http://localhost:3001`

**Available routes** (from `routes.json`):
```
GET  /api/me                  → current user
GET  /api/users               → user list
GET  /api/users/:id           → single user
GET  /api/roles               → role list
GET  /api/support-teams       → team list
GET  /api/customers           → customer list
GET  /api/organizations       → org list
GET  /api/tickets             → ticket list (3 tickets)
GET  /api/tickets/:id         → single ticket
```

**Note:** This mock server does NOT include messages, activities, attachments, drafts, or watchers.
Those are only in the Express backend seed data.

---

### `Mock Data/postman_collection.json` — API test collection

Complete Postman collection for all Team 5 backend endpoints.

**Collection variables:**
```
baseUrl     = http://localhost:5000
accessToken = PASTE_YOUR_JWT_HERE
ticketId    = 665000000000000000000010
tenantId    = 665000000000000000000001
agentAId    = 665000000000000000000020
agentBId    = 665000000000000000000021
customerId  = 665000000000000000000030
messageId   = (auto-set by test script after first POST)
attachmentId= (set manually)
```

**To use:**
1. Import into Postman
2. Generate JWT: `cd Backend && npx tsx src/scripts/generate-token.ts`
3. Paste token into `accessToken` collection variable
4. Seed database: `cd Backend && npx tsx src/scripts/seed.ts`
5. Run requests — the test script auto-captures `messageId` from POST responses

---

### `Mock Data/ORIGINAL_README.md`

The original setup README from the `Ticket-Management/` repository. Contains
MongoDB connection instructions and seed script usage.

---

## Frontend Mock Files (in `Centralized UI/`)

These TypeScript mock files live inside the frontend module and are the primary
data source during frontend development:

| File | Path | Tickets Covered | Consumed By |
|------|------|----------------|-------------|
| `mockTicket.ts` | `mocks/mockTicket.ts` | TCK-10432/33/34/35 | `useTicketDetail`, `TicketListPage` |
| `mockMessages.ts` | `mocks/mockMessages.ts` | All 4 tickets, unique per ticket | `TicketWorkspace` init state |
| `mockActivities.ts` | `mocks/mockActivities.ts` | All 4 tickets, unique per ticket | `TicketWorkspace` init state |
| `mockAttachments.ts` | `mocks/mockAttachments.ts` | All 4 tickets, unique per ticket | `TicketWorkspace` init state |

### Mock Ticket Dataset

| ID | Subject | Status | Priority | Customer | SLA |
|----|---------|--------|----------|---------|-----|
| TCK-10432 | Unable to reset password via SSO login | open | high | Priya Raman | Normal |
| TCK-10433 | Invoice not received for last month | pending | medium | Arun Kapoor | Normal |
| TCK-10434 | App crashes on startup after latest update | open | urgent | Neha Sharma | **Breached** |
| TCK-10435 | Request for data export in CSV format | resolved | low | Vikram Joshi | Normal |

---

## Shape Comparison: json-server mock vs Express backend

| Field | json-server (`db.json`) | Express backend |
|-------|------------------------|----------------|
| Ticket ID format | String `"TKT001"` | MongoDB ObjectId |
| Status values | `"Open"`, `"In Progress"`, `"Pending"` | `"OPEN"`, `"IN_PROGRESS"`, `"PENDING_CUSTOMER"` |
| Priority values | `"High"`, `"Medium"`, `"Low"` | `"HIGH"`, `"MEDIUM"`, `"LOW"`, `"URGENT"` |
| Customer | Full object in ticket | `customerId` reference (needs populate) |
| Assignee | `assignedAgentId` string | `assigneeId` ObjectId reference |
| Messages | Not present | Full `TicketMessage` collection |
| Activities | Not present | Full `TicketActivity` collection |
| Auth required | None | JWT Bearer required for all routes |

The json-server mock is useful for:
- Testing the `GET /api/me` current-user shape
- Exploring the broader platform data model
- Running without MongoDB

The Express backend is required for:
- Full ticket workflow (messages, activities, drafts, watchers)
- Production integration testing
- Authentication flow testing

---

## Frontend Mock Agents (Hardcoded — Needs API)

Two places in the frontend hardcode a 4-agent roster:

| Location | Variable | Used For |
|----------|----------|---------|
| `hooks/useMentions.ts` | `MOCK_AGENTS` | @mention autocomplete |
| `components/TicketSidePanel/TicketSidePanel.tsx` | `AGENT_ROSTER` | Assignee search dropdown |

Both contain the same 4 entries:
```
agent-07  Anurag Sunil
agent-12  Divya Krishnan
agent-03  Rahul Mehra
agent-15  Sanya Kapoor
```

**Migration plan:** Replace both with a single `GET /users?q=&role=AGENT` API call
when the backend `/users` search endpoint is implemented.

---

## Migration Plan — Mock → Real API

| # | Mock Source | Replace With | When |
|---|------------|-------------|------|
| 1 | `mockTicketsById` in `useTicketDetail.ts` | `GET /tickets/:id` | Sprint 1 |
| 2 | `mockTicketList` in `TicketListPage.tsx` | `GET /tickets` (new endpoint) | Sprint 1 |
| 3 | `mockMessagesByTicketId` in `TicketWorkspace.tsx` | `GET /tickets/:id/messages` | Sprint 1 |
| 4 | `handleSend` local state in `TicketWorkspace.tsx` | `POST /tickets/:id/messages` | Sprint 1 |
| 5 | `mockActivitiesByTicketId` in `TicketWorkspace.tsx` | `GET /tickets/:id/activities` | Sprint 2 |
| 6 | `mockAttachmentsByTicketId` in `TicketWorkspace.tsx` | `GET /attachments/tickets/:id` | Sprint 2 |
| 7 | Draft autosave stub in `ReplyComposer.tsx` | `PUT /tickets/:id/draft` | Sprint 2 |
| 8 | `MOCK_AGENTS` in `useMentions.ts` | `GET /users?q=` | Sprint 3 |
| 9 | `AGENT_ROSTER` in `TicketSidePanel.tsx` | `GET /users?q=` | Sprint 3 |
| 10 | Progress simulation in `AttachmentUploader.tsx` | Multipart `POST /attachments` | Sprint 3 |
| 11 | Follow toggle stub in `TicketWorkspace.tsx` | `POST/DELETE /tickets/:id/watchers` | Sprint 3 |
| 12 | json-server `currentUser` | `GET /me` (new backend endpoint) | Sprint 1 |
