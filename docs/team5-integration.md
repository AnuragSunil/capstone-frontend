# Team 5 — SupportSphere Integration Handoff

**Module:** Ticket Workspace & Collaboration  
**Branch:** `common_ui`  
**Status:** ✅ Mostly Integrated — Demo Ready  
**Last validated:** 2026-08-27

---

## Table of Contents

1. [Quick Start](#1-quick-start)
2. [Owned Screens & Components](#2-owned-screens--components)
3. [API Route Contract](#3-api-route-contract)
4. [Enum & DTO Contracts](#4-enum--dto-contracts)
5. [Adapter Architecture](#5-adapter-architecture)
6. [Cross-Team Dependencies](#6-cross-team-dependencies)
7. [Environment Variables](#7-environment-variables)
8. [Seed & Test Data](#8-seed--test-data)
9. [Integration Readiness Audit](#9-integration-readiness-audit)
10. [Known Limitations](#10-known-limitations)
11. [FAQ](#11-faq)

---

## 1. Quick Start

### Backend

```bash
cd Backend
cp .env.example .env          # fill in MONGO_URI and JWT_SECRET
npm install
npm run dev                   # starts on http://localhost:5000
```

Seed the database (first time, or after wiping):

```bash
cd Backend
npx tsx src/scripts/seed.ts
```

Generate a dev JWT:

```bash
cd Backend
npx tsx src/scripts/generate-token.ts
# Copy Alice's token into Centralized UI/.env.local as VITE_AUTH_TOKEN
```

### Frontend

```bash
cd "Centralized UI"
cp .env.example .env.local    # fill in VITE_API_BASE and VITE_AUTH_TOKEN
npm install
npm run dev                   # starts on http://localhost:5173
```

> **Important:** Vite bakes `VITE_AUTH_TOKEN` into the bundle at **dev-server start**.
> If you rotate the token, restart the dev server (`npm run dev`) to pick up the new value.

### Build verification

```bash
cd Backend        && npx tsc --noEmit   # must exit 0
cd "Centralized UI" && npx tsc --noEmit  # must exit 0
cd "Centralized UI" && npx vite build    # must complete with 0 errors
```

---

## 2. Owned Screens & Components

| Screen | Code Ref | Description |
|--------|----------|-------------|
| SCR-5.1 | `pages/TicketListPage.tsx` | Paginated, searchable ticket list |
| SCR-5.1 | `pages/TicketWorkspace.tsx` | Primary ticket workspace — state owner |
| SCR-5.2 | `components/Composer/ReplyComposer.tsx` | Reply / Private Note composer with draft autosave |
| SCR-5.3 | `components/overlays/ActivityDrawer.tsx` | Full activity timeline offcanvas |
| SCR-5.4 | `components/overlays/AttachmentsModal.tsx` | Attachment preview & management modal |
| SCR-5.5 | `components/overlays/DetailsDrawer.tsx` | Ticket info side panel offcanvas |
| SCR-5.5 | `components/TicketSidePanel/TicketSidePanel.tsx` | Assignee search, status/priority, SLA, tags, follow |

All components live under:
```
Centralized UI/src/modules/team05-messages/
```

**Do not modify** the shell files listed below — they are shared with all teams:
- `src/layouts/AppShell.tsx`
- `src/components/nav/TopNavbar.tsx`
- `src/components/nav/Sidebar.tsx`
- `src/routes/AppRoutes.tsx`
- `src/types/auth.types.ts`

---

## 3. API Route Contract

All routes require a valid JWT: `Authorization: Bearer <token>`

Base URL (dev): `http://localhost:5000/api`  
Base URL env var: `VITE_API_BASE`

### 3.1 Ticket Routes

| Method | Path | Description | Response shape |
|--------|------|-------------|----------------|
| `GET` | `/api/tickets` | Paginated ticket list | `Paginated<RawTicket>` |
| `GET` | `/api/tickets/:ticketId` | Single ticket | `RawTicket` |
| `PATCH` | `/api/tickets/:ticketId` | Update status, priority, tags, assigneeId | `RawTicket` |

Query params for `GET /api/tickets`:

| Param | Type | Default | Notes |
|-------|------|---------|-------|
| `page` | number | 1 | 1-based |
| `limit` | number | 20 | max 100 |
| `status` | string | — | backend enum value e.g. `OPEN` |
| `priority` | string | — | backend enum value e.g. `HIGH` |

### 3.2 Message Routes

| Method | Path | Description | Response shape |
|--------|------|-------------|----------------|
| `GET` | `/api/tickets/:ticketId/messages` | List all messages | `Paginated<RawMessage>` |
| `POST` | `/api/tickets/:ticketId/messages` | Create reply or private note | `RawMessage` |
| `GET` | `/api/tickets/:ticketId/messages/:messageId` | Single message | `RawMessage` |
| `DELETE` | `/api/tickets/:ticketId/messages/:messageId` | Soft-delete message | `204` |

**POST body** (`RawMessageCreate`):

```jsonc
{
  "messageType": "REPLY",          // "REPLY" | "INTERNAL_NOTE"  ← frontend aliases
  "bodyText": "string",
  "mentionedUserIds": []           // optional array of user ObjectIds
}
```

> ⚠️ The controller maps `"REPLY"` → `"AGENT_REPLY"` and `"INTERNAL_NOTE"` → `"PRIVATE_NOTE"`
> before passing to Mongoose. Never send the backend enum values directly from the frontend.

### 3.3 Activity Routes

| Method | Path | Description | Response shape |
|--------|------|-------------|----------------|
| `GET` | `/api/tickets/:ticketId/activities` | All audit log events | `Paginated<RawActivity>` |

### 3.4 Attachment Routes

| Method | Path | Description | Response shape |
|--------|------|-------------|----------------|
| `GET` | `/api/attachments/tickets/:ticketId` | List attachments for ticket | `RawAttachment[]` |
| `POST` | `/api/attachments/upload` | Multipart file upload | `RawAttachment` |
| `PATCH` | `/api/attachments/:attachmentId` | Update visibility / scanStatus | `RawAttachment` |
| `DELETE` | `/api/attachments/:attachmentId` | Soft-delete attachment | `204` |

**POST /api/attachments/upload** — `multipart/form-data`:

| Field | Required | Notes |
|-------|----------|-------|
| `file` | ✅ | Max 10 MB. Allowed: png, jpg, gif, webp, pdf, doc, docx |
| `ticketId` | ✅ | MongoDB ObjectId |
| `messageId` | — | Optional, links to a specific message |
| `visibility` | — | `PUBLIC` (default) or `INTERNAL` |

### 3.5 Draft Routes

| Method | Path | Description | Response shape |
|--------|------|-------------|----------------|
| `GET` | `/api/tickets/:ticketId/draft` | Get agent's current draft | `RawDraft \| null` |
| `PUT` | `/api/tickets/:ticketId/draft` | Upsert (create or replace) draft | `RawDraft` |
| `DELETE` | `/api/tickets/:ticketId/draft` | Discard draft | `204` |

**GET response contract:**

```jsonc
// Draft exists:
{ "success": true, "message": "Draft retrieved", "data": { ...RawDraft } }

// No draft yet (normal state — not an error):
{ "success": true, "message": "No draft", "data": null }
```

> This endpoint always returns `200`. A `null` data payload means the agent
> hasn't saved a draft yet — treat it as an empty composer, not an error.

**PUT body**:

```jsonc
{
  "bodyText": "string",
  "mode": "REPLY"   // "REPLY" | "PRIVATE_NOTE"  ← backend enum (not frontend alias)
}
```

### 3.6 Watcher Routes

| Method | Path | Description | Response shape |
|--------|------|-------------|----------------|
| `POST` | `/api/tickets/:ticketId/watchers` | Follow (subscribe) current user | `RawWatcher` |
| `GET` | `/api/tickets/:ticketId/watchers` | List all watchers | `RawWatcher[]` |
| `PATCH` | `/api/tickets/:ticketId/watchers/:userId` | Update notification level | `RawWatcher` |
| `DELETE` | `/api/tickets/:ticketId/watchers/:userId` | Unfollow (unsubscribe) | `204` |

> The DELETE route **requires** the `:userId` path segment.
> The frontend passes the authenticated user's own ID from the JWT payload.

### 3.7 User Search Route

| Method | Path | Description | Response shape |
|--------|------|-------------|----------------|
| `GET` | `/api/users?q=<query>` | Search agents by name or email | `RawUserRef[]` |

Powers the `@mention` picker and the assignee search dropdown.
Currently returns hardcoded seed agents (no User model). Full DB-backed lookup
requires a User collection — see [Section 10](#10-known-limitations).

### 3.8 Response Envelope

Every backend response is wrapped:

```typescript
interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
}
```

Paginated endpoints wrap the items inside `data`:

```typescript
interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}
```

The `apiClient.ts` layer unwraps `.data` before returning to callers.
Components never see the raw envelope.

---

## 4. Enum & DTO Contracts

### 4.1 Message Type Mapping

The frontend uses simplified aliases. The backend Mongoose enum is the canonical set.
The controller performs the translation so neither side leaks into the other.

```
Frontend alias (sent in POST body)    Backend enum (stored in MongoDB)
─────────────────────────────────    ────────────────────────────────
REPLY                           →    AGENT_REPLY
INTERNAL_NOTE                   →    PRIVATE_NOTE
─────────────────────────────────    ────────────────────────────────
(returned by GET, never sent)        CUSTOMER_MESSAGE
(returned by GET, never sent)        FORWARDED_MESSAGE
(returned by GET, never sent)        SYSTEM_MESSAGE
```

**Rule:** Frontend always sends `REPLY` or `INTERNAL_NOTE`.
The backend always stores `AGENT_REPLY` or `PRIVATE_NOTE`.
The adapter maps both backend values to the frontend `Message.type`:

```
AGENT_REPLY      → Message.type = 'reply'
PRIVATE_NOTE     → Message.type = 'private_note'
CUSTOMER_MESSAGE → Message.type = 'reply'   (rendered same as agent reply)
```

### 4.2 Ticket Status Mapping

```
Backend enum         Frontend type (workspace.types.ts)
────────────────     ──────────────────────────────────
OPEN             →   'open'
IN_PROGRESS      →   'open'   (no FE equivalent yet)
PENDING_CUSTOMER →   'pending'
RESOLVED         →   'resolved'
CLOSED           →   'closed'
```

### 4.3 Ticket Priority Mapping

Backend uses `UPPERCASE`; frontend uses `lowercase`. Adapter: `raw.toLowerCase()`.

```
LOW → 'low' | MEDIUM → 'medium' | HIGH → 'high' | URGENT → 'urgent'
```

### 4.4 Attachment Visibility & Scan Status

```
Backend            Frontend
──────────────     ──────────────
PUBLIC         →   'public'
INTERNAL       →   'private'

PENDING        →   'pending'
SAFE           →   'clean'
INFECTED       →   'infected'
FAILED         →   'pending'   (treat as still-scanning in UI)
```

### 4.5 Draft Mode Mapping

```
Frontend payload field    Backend model field    Values
──────────────────────    ───────────────────    ──────────────────────────
messageType               mode                   REPLY | PRIVATE_NOTE
```

The `saveDraft()` function in `apiClient.ts` translates:
```
INTERNAL_NOTE → PRIVATE_NOTE
REPLY         → REPLY
```

### 4.6 Activity Event Type Mapping

Backend has 19 fine-grained event types; the frontend uses 6 display categories:

```
Backend eventType(s)                       Frontend ActivityEventType
──────────────────────────────────         ──────────────────────────
REPLY_ADDED                            →   'reply'
PRIVATE_NOTE_ADDED, NOTE_ADDED         →   'note'
ASSIGNMENT_CHANGED, ASSIGNED, UNASSIGNED → 'assignment'
STATUS_CHANGED, PRIORITY_CHANGED,      →   'field_change'
  FIELD_CHANGED, TAG_ADDED/REMOVED,
  TICKET_CREATED, TICKET_RESOLVED,
  ATTACHMENT_*, WATCHER_*, MERGED, SPLIT
SLA_BREACHED, SLA_UPDATED              →   'sla_event'
AUTOMATION_TRIGGERED, AUTOMATION_APPLIED → 'automation'
```

### 4.7 SLA Field Name Mapping

```
Backend model field        Frontend TicketDetail field
───────────────────        ───────────────────────────
sla.resolutionDue      →   sla.dueAt
sla.resolutionBreached →   sla.breached
```

---

## 5. Adapter Architecture

### The Rule

> **UI components must never consume `RawTicket`, `RawMessage`, `RawActivity`,
> `RawAttachment`, or `RawDraft` directly.**
>
> All backend-to-frontend transformation happens exclusively in:
> ```
> Centralized UI/src/modules/team05-messages/api/adapters.ts
> ```

### Why

Backend DTOs and frontend model types diverge on:
- Field names (`sla.resolutionDue` vs `sla.dueAt`)
- Value casing (`OPEN` vs `'open'`)
- Enum vocabulary (`AGENT_REPLY` vs `'reply'`)
- Reference shapes (`customerId` = ObjectId string or populated sub-document)
- Structural differences (`customFields` array vs `Record<string, string>`)

Putting all translation in one file means:
1. Backend schema changes require editing only `adapters.ts` — zero component changes
2. Components are testable with typed `TicketDetail` / `Message` / etc. mocks
3. New teams can consume the frontend types without knowing backend shapes

### Adapter function map

| Adapter function | Input | Output |
|-----------------|-------|--------|
| `adaptTicket(raw)` | `RawTicket` | `TicketDetail` |
| `adaptMessage(raw)` | `RawMessage` | `Message` |
| `adaptActivity(raw)` | `RawActivity` | `ActivityEvent` |
| `adaptAttachment(raw)` | `RawAttachment` | `Attachment` |
| `adaptMessages(raws)` | `RawMessage[]` | `Message[]` |
| `adaptActivities(raws)` | `RawActivity[]` | `ActivityEvent[]` |
| `adaptAttachments(raws)` | `RawAttachment[]` | `Attachment[]` |

### Data flow

```
Backend MongoDB
      │
      ▼
Express controller → successResponse({ data: RawTicket })
      │
      ▼  (HTTP + JWT auth)
apiClient.ts  fetchTicket() → unwraps envelope → returns RawTicket
      │
      ▼
adapters.ts   adaptTicket(raw) → returns TicketDetail
      │
      ▼
React component  useTicketDetail() → TicketWorkspace → TicketSidePanel
```

---

## 6. Cross-Team Dependencies

### 6.1 Upstream — what Team 5 consumes

| Team | Data / Service | Current status | Integration point |
|------|---------------|----------------|-------------------|
| **Team 1** | Auth context — `CurrentUser` type, `auth_token` in localStorage | ⚠️ Partial | `getToken()` in `apiClient.ts` reads `localStorage['auth_token']`; swap for Team 1 auth context when available |
| **Team 2** | Customer name & email for ticket customer block | ⚠️ Pending | `adaptTicket()` falls back to ObjectId string; requires `customerId` populate or a `/customers/:id` lookup |
| **Team 4** | Queue routing context on ticket | ❌ Not started | `TicketDetail.queue` field reserved; populate via PATCH or GET enrichment |
| **Team 6** | SLA policy metadata | ⚠️ Partial | SLA due dates stored; policy name/type not fetched |
| **Team 7** | Notification channel for watcher mentions | ❌ Not started | `POST /api/tickets/:id/watchers` persists subscription; Team 7 listens for events |
| **Team 8** | Canned response library | ❌ Not started | `ReplyComposer` has hardcoded CANNED_RESPONSES array; replace with `GET /api/canned-responses` |
| **Team 9** | Related records | ❌ Not started | `onLinkRecord` callback placeholder in `DetailsDrawer` |

### 6.2 Downstream — what other teams consume from Team 5

| Team | What they need | How to get it |
|------|---------------|---------------|
| **Team 6** | Ticket status change events (workflow triggers) | Subscribe to `STATUS_CHANGED` activity events or listen for `PATCH /tickets/:id` |
| **Team 7** | Message created events (notification dispatch) | `REPLY_ADDED` / `PRIVATE_NOTE_ADDED` events written to `TicketActivity` on every `POST /tickets/:id/messages` |
| **Team 7** | Watcher list for a ticket | `GET /api/tickets/:ticketId/watchers` |
| **Team 8** | Activity stream for knowledge insertion | `GET /api/tickets/:ticketId/activities` |
| **Team 9** | Ticket relationships | Not yet exposed; raise with Team 5 to add a relationships endpoint |
| **Team 10** | Full activity audit log | `GET /api/tickets/:ticketId/activities` — all events, paginated |
| **Team 11** | Custom field schema for ticket detail panel | `TicketDetail.customFields: Record<string, string>` — keys and values from `PATCH /tickets/:id` |

### 6.3 Auth integration point

When Team 1 delivers the shared auth context:

1. In `apiClient.ts`, replace the `getToken()` body with a call to the shared auth hook/context
2. The JWT payload shape is fixed: `{ userId: string; tenantId: string; role: string }`
3. The `CurrentUser` type lives in `src/types/auth.types.ts` — do not modify it

---

## 7. Environment Variables

### Backend (`Backend/.env`)

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `MONGO_URI` | ✅ | — | Full MongoDB connection string |
| `JWT_SECRET` | ✅ | — | HS256 signing secret, minimum 32 chars |
| `PORT` | — | `5000` | HTTP server port |
| `CORS_ORIGIN` | — | *(dev origins)* | Comma-separated production origins |

Generate `JWT_SECRET`:
```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

### Frontend (`Centralized UI/.env.local`)

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `VITE_API_BASE` | — | `http://localhost:5000/api` | Backend base URL |
| `VITE_AUTH_TOKEN` | dev only | — | Pre-generated JWT for local dev; never commit |

> `.env.local` is excluded from git by Vite's default `.gitignore` rules.  
> `.env.example` files are committed as templates — copy and fill in real values.

---

## 8. Seed & Test Data

Run once after cloning or wiping the database:

```bash
cd Backend && npx tsx src/scripts/seed.ts
```

### Fixed ObjectIds

These IDs are stable across seed runs — use them in Postman, curl, and test fixtures:

| Entity | ObjectId | Notes |
|--------|----------|-------|
| Tenant | `665000000000000000000001` | All documents belong to this tenant |
| Ticket | `665000000000000000000010` | "Cannot access customer portal after password reset" |
| Agent Alice | `665000000000000000000020` | `alice@company.com` · AGENT role |
| Agent Bob | `665000000000000000000021` | `bob@company.com` · AGENT role |
| Customer | `665000000000000000000030` | `customer@example.com` |

### Seeded documents

| Collection | Count | Notes |
|-----------|-------|-------|
| Tickets | 1 | OPEN / HIGH / EMAIL channel |
| Messages | 3 | CUSTOMER_MESSAGE + AGENT_REPLY + PRIVATE_NOTE |
| Activities | 5 | TICKET_CREATED, REPLY_ADDED, PRIVATE_NOTE_ADDED, ATTACHMENT_UPLOADED, ASSIGNMENT_CHANGED |
| Attachments | 1 | `screenshot-error.png` · SAFE scan status |
| Drafts | 1 | **Owned by Bob** (`665…0021`), not Alice |
| Watchers | 2 | Alice (ALL) + Bob (MENTIONS_ONLY) |

### Draft null scenario (explained)

The seeded draft belongs to **Bob**, not **Alice**. When Alice authenticates and
opens the composer, `GET /api/tickets/:ticketId/draft` returns:

```json
{ "success": true, "message": "No draft", "data": null }
```

This is **not an error**. The backend was updated to always return `200` with
`data: null` when no draft exists (previously returned `404`, which required
frontend error suppression — that workaround has been removed).

Alice's draft will be created and persisted the first time she types in the
composer and the autosave fires (~2 seconds after typing stops).

### JWT tokens

Generate fresh tokens (expire after 24 hours):

```bash
cd Backend && npx tsx src/scripts/generate-token.ts
```

The script prints tokens for Alice, Bob, Admin, and Auditor.
Paste Alice's token into `Centralized UI/.env.local` as `VITE_AUTH_TOKEN`.

---

## 9. Integration Readiness Audit

| Check | Status | Notes |
|-------|--------|-------|
| `tsc --noEmit` — Backend | ✅ 0 errors | |
| `tsc --noEmit` — Frontend | ✅ 0 errors | |
| `vite build` | ✅ 307 modules, 0 warnings | |
| All routes under `/api` | ✅ | `app.use("/api", api)` |
| Route ordering (nested before generic) | ✅ | Fixed: `messages/activities/draft/watchers` before `tickets` |
| JWT auth on all API routes | ✅ | `app.use(authenticate)` before all `/api` mounts |
| CORS for `localhost:5173` | ✅ | Dev origins hardcoded + `CORS_ORIGIN` env override |
| No mock data overriding live API | ✅ | All mock imports removed from `TicketWorkspace` and `TicketListPage` |
| Draft save/restore works | ✅ | Autosave via `useDraftAutosave` + `PUT /draft`; restore on mount via `GET /draft` |
| Draft null returns 200 (not 404) | ✅ | `getDraft` controller fixed |
| Message send works | ✅ | `REPLY`→`AGENT_REPLY` mapping in controller |
| Private note send works | ✅ | `INTERNAL_NOTE`→`PRIVATE_NOTE` mapping in controller |
| Attachment upload creates DB record | ✅ | `multer` memoryStorage + `POST /attachments/upload` |
| Attachment uploader field name | ✅ | `uploadedByUserId` (was incorrectly `uploadedBy`) |
| Attachment download | ⚠️ | No signed URL — `storageKey` is logical path only |
| Follow / unfollow | ✅ | `POST /watchers` + `DELETE /watchers/:userId` |
| @mention user search | ✅ | `GET /users?q=` + debounced hook |
| Assignee search in side panel | ✅ | Live `/users` API replaces MOCK_AGENTS |
| Customer name resolution | ⚠️ | Shows ObjectId — no Customer model; fallback display |
| Assignee name resolution | ⚠️ | Shows ObjectId when unpopulated — no User model |
| Deep-link routing | ✅ | URL-driven `ticketId` param in `MessagesHome` |
| JWT expiry handled | ✅ | `getToken()` reads env var; falls back to `localStorage['auth_token']` |
| React StrictMode double-invoke | ✅ | Effects are cleanup-safe (cancelled flag pattern) |
| Blob URL memory leak prevention | ✅ | `blobUrlsRef` + `URL.revokeObjectURL` on unmount |

---

## 10. Known Limitations

### L1 — No User or Customer Mongoose model

The backend has no `User` or `Customer` collection. `assigneeId` and `customerId`
on tickets are stored as bare ObjectIds. Without `.populate()`, the adapter falls
back to displaying the ObjectId string as the name.

**Impact:** Agent and customer names show as ObjectId in ticket list and workspace.

**Resolution path:**
1. Add a `User` model (or consume Team 1's user service)
2. Add `.populate("assigneeId", "name firstName lastName")` to `ticket.service.ts` queries
3. The adapter's `extractUserRef()` already handles populated sub-documents — zero adapter changes needed

### L2 — No blob storage

The `POST /attachments/upload` route uses `multer.memoryStorage()`. The file
bytes are received, a DB record is created with a logical `storageKey`, and then
the bytes are discarded. There is no S3/GCS write.

**Impact:** Uploads are acknowledged but files cannot be downloaded.

**Resolution path:**
1. Add an S3 client (or use Azure Blob)
2. In `attachment.routes.ts`, upload the `req.file.buffer` to storage before calling `attachmentService.createAttachment()`
3. Store the resulting public/signed URL as `downloadUrl` on the attachment document
4. Add `downloadUrl` to `RawAttachment` DTO and `adaptAttachment()` output

### L3 — Canned responses are hardcoded

`ReplyComposer.tsx` has a static `CANNED_RESPONSES` array. Replace with a call
to Team 8's canned response API when it is available.

### L4 — Draft persists across tab close only if autosave has fired

The `useDraftAutosave` hook debounces at 2 seconds. If an agent types and
immediately closes the tab, the last keystrokes may not be saved.

---

## 11. FAQ

**Q: Why does `GET /api/tickets/:id/draft` return `200` with `null` instead of `404`?**

A draft not existing is a normal state — most agents haven't typed anything yet.
Returning `404` required the frontend to suppress the error explicitly (a try/catch
anti-pattern). `200` with `data: null` is the correct REST contract for
"resource was queried, result is empty".

**Q: Why are nested routes registered before `ticketRoutes` in `app.ts`?**

Express `router.use()` does prefix matching. If `ticketRoutes` is mounted at
`/tickets` first, a request to `/tickets/:id/draft` matches that prefix and enters
`ticketRoutes`. The `/:ticketId` param handler inside `ticketRoutes` only matches a
single segment, not `/id/draft`, so the request falls through with no match — Express
returns 404 before the `draftRoutes` handler is ever evaluated. The fix: register
all specific sub-routes first.

**Q: Why does the frontend send `REPLY` when the backend stores `AGENT_REPLY`?**

The frontend simplified the vocabulary to `REPLY` / `INTERNAL_NOTE` to match
what agents conceptually do ("reply to customer" / "add internal note"). The
backend Mongoose enum (`AGENT_REPLY`, `PRIVATE_NOTE`, `CUSTOMER_MESSAGE`, etc.)
is richer and distinguishes message origin. The controller maps between the two
vocabularies so neither layer needs to know about the other's naming.

**Q: How do I test without the seeded draft for Alice?**

Open the composer, type something, wait 2 seconds, then refresh. Alice will now
have a draft. Alternatively, log in as Bob (generate a Bob token) — the seeded
draft belongs to Bob.

**Q: Where does the auth token come from in production?**

In production, `getToken()` should read from the shared auth context provided
by Team 1 (SSO/OIDC). The current implementation reads `import.meta.env.VITE_AUTH_TOKEN`
(dev only) and falls back to `localStorage['auth_token']` (what Team 1's auth
flow will set). No code change is needed when Team 1 delivers auth — just remove
`VITE_AUTH_TOKEN` from `.env.local`.
