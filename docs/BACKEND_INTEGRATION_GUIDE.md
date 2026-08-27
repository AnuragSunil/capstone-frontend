# Team 5 — Backend Integration Guide

> **Backend location:** `Backend/`
> **Stack:** Node.js · TypeScript · Express 5 · Mongoose 9 · MongoDB · JWT HS256
> **Port:** `5000`

---

## Quick Start

```bash
# 1. Install dependencies
cd Backend
npm install

# 2. Create .env from example (set MONGO_URI and JWT_SECRET)
cp .env.example .env    # edit as needed

# 3. Seed test data (once, requires MongoDB running)
npx tsx src/scripts/seed.ts

# 4. Generate dev JWT tokens for Postman
npx tsx src/scripts/generate-token.ts

# 5. Start dev server
npm run dev             # tsx watch — auto-restarts on file changes
```

---

## Authentication

Every route except `GET /` requires a valid JWT in the Authorization header:

```
Authorization: Bearer <token>
```

The JWT payload must contain:
```json
{ "userId": "<ObjectId>", "tenantId": "<ObjectId>", "role": "AGENT|ADMIN|AUDITOR|CUSTOMER" }
```

The auth middleware (`src/middleware/auth.middleware.ts`) verifies the token against
`JWT_SECRET` from `.env` and attaches `req.user = { userId, tenantId, role }`.

**CORS:** The backend currently allows only `http://localhost:3000`. Before connecting
the frontend (Vite dev server on port `5173`), either:
- Add `http://localhost:5173` to the CORS `origin` array in `src/app.ts`, OR
- Add a Vite proxy in `Centralized UI/vite.config.ts` to forward `/api` → `http://localhost:5000`

---

## API Reference

### Tickets

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/tickets/:ticketId` | Get single ticket by ID |
| PATCH | `/tickets/:ticketId` | Update ticket (status, priority, tags, subject, assigneeId, categoryId) |
| POST | `/tickets/:ticketId/assign` | Assign to agent and/or transition status |

**⚠️ Missing: `GET /tickets`** — No list endpoint exists. Must be added before `TicketListPage` can integrate.

### Messages

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/tickets/:ticketId/messages` | List messages (paginated). Query: `visibility`, `messageType`, `page`, `limit` |
| POST | `/tickets/:ticketId/messages` | Create reply or private note |
| GET | `/tickets/:ticketId/messages/:messageId` | Get single message |
| DELETE | `/tickets/:ticketId/messages/:messageId` | Soft-delete message |

**POST body:**
```json
{
  "messageType": "AGENT_REPLY",
  "bodyText": "Your reply text here",
  "attachmentIds": [],
  "mentionedUserIds": []
}
```
`messageType` values: `AGENT_REPLY`, `PRIVATE_NOTE`, `CUSTOMER_MESSAGE`, `FORWARDED_MESSAGE`, `SYSTEM_MESSAGE`

### Activities

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/tickets/:ticketId/activities` | Get activity timeline (paginated). Query: `eventType`, `source`, `page`, `limit` |

Activities are created automatically by services (message creation, ticket update, attachment upload).
There is no POST endpoint — activities are write-only via service logic.

### Drafts

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/tickets/:ticketId/draft` | Get current user's draft for this ticket |
| PUT | `/tickets/:ticketId/draft` | Upsert (create or update) draft |
| DELETE | `/tickets/:ticketId/draft` | Discard draft |

**PUT body:**
```json
{ "mode": "REPLY", "bodyText": "Draft content…", "attachmentIds": [] }
```
`mode` values: `REPLY`, `PRIVATE_NOTE`

### Watchers (Follow/Unfollow)

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/tickets/:ticketId/watchers` | List all watchers |
| POST | `/tickets/:ticketId/watchers` | Add current user as watcher |
| PATCH | `/tickets/:ticketId/watchers/:userId` | Update notification level |
| DELETE | `/tickets/:ticketId/watchers/:userId` | Remove watcher (unfollow) |

### Attachments

| Method | Path | Purpose |
|--------|------|---------|
| POST | `/attachments` | Register attachment metadata (JSON only — no file upload yet) |
| GET | `/attachments/tickets/:ticketId` | List all attachments for a ticket |
| GET | `/attachments/:attachmentId` | Get single attachment |
| PATCH | `/attachments/:attachmentId` | Update visibility or scan status |
| DELETE | `/attachments/:attachmentId` | Soft-delete attachment |

**⚠️ Missing: file upload** — `POST /attachments` accepts JSON (fileName, storageKey) but not
multipart file streams. `multer` middleware must be added to support real uploads.

---

## DTO Mismatch Reference

### Ticket Detail

| Frontend expects | Backend returns | Fix |
|-----------------|----------------|-----|
| `id` (string) | `_id` (ObjectId) | `_id.toString()` in adapter |
| `status: 'open'\|'pending'\|'resolved'\|'closed'` | `status: 'OPEN'\|'IN_PROGRESS'\|'PENDING_CUSTOMER'\|'RESOLVED'\|'CLOSED'` | Map in `toTicketDetail()` |
| `priority: 'low'\|'high'...` | `priority: 'LOW'\|'HIGH'...` | `.toLowerCase()` |
| `customer: {id,name,email}` | `customerId` (ObjectId ref) | Populate in service query |
| `assignee: {id,name}` | `assigneeId` (ObjectId ref) | Populate in service query |
| `sla.dueAt` | `sla.resolutionDue` | Rename in adapter |
| `sla.breached` | `sla.resolutionBreached` | Rename in adapter |
| `category` (string name) | `categoryId` (ObjectId) | Populate category name |
| `customFields: Record<string,string>` | `customFields: [{key,value}]` | `.reduce()` in adapter |

### Message

| Frontend expects | Backend returns | Fix |
|-----------------|----------------|-----|
| `type: 'reply'\|'private_note'` | `messageType: 'AGENT_REPLY'\|'PRIVATE_NOTE'\|...` | Map in `toMessage()` |
| `author: {id,name}` | `senderUserId` (ObjectId) | Populate user name |
| `body` (string) | `bodyText` (string) | Rename in adapter |
| `mentions` (string[]) | `mentionedUserIds` (ObjectId[]) | `.toString()` each |
| `attachments: Attachment[]` | `attachmentIds` (ObjectId[]) | Populate or second fetch |
| `status: 'sent'\|'failed'` | `deliveryStatus: 'SENT'\|'DELIVERED'\|'FAILED'` | Map in adapter |

### Activity Event

| Frontend expects | Backend returns | Fix |
|-----------------|----------------|-----|
| `type: 'reply'\|'note'\|'assignment'\|'field_change'\|'sla_event'\|'automation'` | `eventType: 'REPLY_ADDED'\|'ASSIGNMENT_CHANGED'\|...` | Map enum values |
| `actor: {id,name}\|null` | `actorUserId` (ObjectId) | Populate; null when `source=SYSTEM` |
| `before`, `after` (strings) | `changes[].oldValue`, `changes[].newValue` | Take first change, format as string |
| `timestamp` | `createdAt` | Rename |

### Attachment

| Frontend expects | Backend returns | Fix |
|-----------------|----------------|-----|
| `fileType` | `mimeType` | Rename |
| `uploader: {id,name}` | `uploadedByUserId` (ObjectId) | Populate |
| `uploadedAt` | `createdAt` | Rename |
| `visibility: 'public'\|'private'` | `visibility: 'PUBLIC'\|'INTERNAL'` | Map (`INTERNAL`→`'private'`) |
| `scanStatus: 'clean'\|'infected'\|'pending'` | `scanStatus: 'SAFE'\|'INFECTED'\|'PENDING'\|'FAILED'` | Map (`SAFE`→`'clean'`) |
| `previewUrl` | Not stored — only `storageKey` | Generate signed URL server-side |

---

## Missing Backend Endpoints

| Endpoint | Required For | Priority |
|----------|-------------|----------|
| `GET /tickets` | `TicketListPage` | P0 — Critical |
| `GET /me` | `CurrentUserContext` (agent name) | P0 — Critical |
| `GET /users?q=` | `useMentions`, assignee search | P1 |
| Multipart upload on `POST /attachments` | `AttachmentUploader` | P1 |
| Signed download URL generation | `AttachmentPreview` | P1 |

---

## Recommended Integration Order

1. **Fix CORS** — add port 5173 to allowed origins in `Backend/src/app.ts`
2. **Add `GET /me`** — return `{ id, firstName, lastName, role }` from JWT userId lookup
3. **`GET /tickets/:id`** — first full integration; validates adapter pattern end-to-end
4. **`GET /tickets`** — add list endpoint + `latestMessagePreview` aggregation
5. **`GET /tickets/:id/messages`** — load conversation thread
6. **`POST /tickets/:id/messages`** — send reply / private note
7. **`PATCH /tickets/:id`** — update ticket fields
8. **`GET /tickets/:id/activities`** — load activity timeline
9. **`PUT /tickets/:id/draft`** — draft autosave
10. **`POST/DELETE /tickets/:id/watchers`** — follow/unfollow
11. **Multipart attachment upload** — requires multer addition

---

## Seed Data Reference (for Postman testing)

```
TENANT_ID   = 665000000000000000000001
TICKET_ID   = 665000000000000000000010   "Cannot access customer portal..."
AGENT_A_ID  = 665000000000000000000020   alice@company.com  (AGENT)
AGENT_B_ID  = 665000000000000000000021   bob@company.com    (AGENT)
CUSTOMER_ID = 665000000000000000000030   customer@example.com
```

Import `Mock Data/postman_collection.json` and paste a generated JWT into the
`accessToken` collection variable. All requests are pre-configured.

---

## Dual Model Warning

The backend contains **two parallel reply implementations**:

| System | Model | Routes | Status |
|--------|-------|--------|--------|
| `TicketMessage` | `ticketMessage.model.ts` | `/tickets/:id/messages` | ✅ Use this — multi-tenant, JWT-protected, full-featured |
| `Reply` | `reply.model.ts` | `/tickets/:id/replies` | ⚠️ Legacy — no tenantId, no JWT — do not use for new integration |

Always use the `TicketMessage` system for Team 5 integration.
