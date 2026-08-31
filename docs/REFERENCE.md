# Team 5 — SupportSphere: Ticket Workspace & Collaboration

**Stack:** React 19 · TypeScript · Vite · Bootstrap 5 · Express 5 · MongoDB Atlas · JWT

---

## Project Structure

```
Capstone_2026/
├── Centralized UI/src/modules/team05-messages/
│   ├── api/
│   │   ├── apiClient.ts        ← all fetch calls + raw DTOs
│   │   └── adapters.ts         ← backend → frontend field mapping
│   ├── components/             ← AttachmentPanel, Composer, TicketSidePanel, overlays, shared
│   ├── hooks/                  ← useTicketDetail, useMentions, useDraftAutosave
│   ├── pages/
│   │   ├── TicketListPage.tsx
│   │   └── TicketWorkspace.tsx ← sole state owner
│   ├── styles/                 ← per-component SCSS partials
│   └── types/workspace.types.ts
│
├── Backend/src/
│   ├── app.ts                  ← Express setup, CORS, route registration
│   ├── server.ts               ← entry point (port 5000)
│   ├── config/database.ts      ← MongoDB Atlas connection
│   ├── controllers/            ← request handlers
│   ├── services/               ← business logic
│   ├── models/                 ← Mongoose schemas
│   ├── routes/                 ← Express routers
│   ├── middleware/             ← JWT auth + error handler
│   ├── utils/                  ← apiResponse, asyncHandler
│   └── scripts/
│       ├── seed.ts             ← seed demo data
│       └── generate-token.ts   ← generate dev JWT
│
├── Mock Data/
│   └── postman_collection.json ← Postman collection for all endpoints
│
└── docs/REFERENCE.md           ← this file
```

---

## Architecture Rules

- **`TicketWorkspace`** is the only state owner — no Redux, no Zustand, no context beyond `CurrentUserContext`
- **`api/apiClient.ts`** is the only file that calls `fetch` — never call fetch directly from a component
- **`api/adapters.ts`** must always sit between a raw API response and component state — never skip it
- Do not modify shell files: `AppShell.tsx`, `TopNavbar.tsx`, `Sidebar.tsx`, `AppRoutes.tsx`, `auth.types.ts`
- All Team 5 code lives inside `src/modules/team05-messages/` only

---

## API Routes

All routes require `Authorization: Bearer <token>`. Base URL: `http://localhost:5000/api`

| Method | Path | Description |
|--------|------|-------------|
| GET | `/tickets` | Paginated ticket list (`?status=&priority=&page=&limit=`) |
| GET | `/tickets/:id` | Single ticket |
| PATCH | `/tickets/:id` | Update status / priority / assigneeId / tags |
| GET | `/tickets/:id/messages` | All messages (`?page=&limit=`) |
| POST | `/tickets/:id/messages` | Create reply or private note |
| GET | `/tickets/:id/activities` | Audit log |
| GET | `/tickets/:id/draft` | Current agent draft — returns `null` if none (always 200) |
| PUT | `/tickets/:id/draft` | Save / replace draft |
| DELETE | `/tickets/:id/draft` | Discard draft |
| POST | `/tickets/:id/watchers` | Follow ticket |
| DELETE | `/tickets/:id/watchers/:userId` | Unfollow ticket |
| GET | `/attachments/tickets/:id` | List attachments for ticket |
| POST | `/attachments/upload` | Upload file (multipart/form-data: `file`, `ticketId`) |
| DELETE | `/attachments/:id` | Delete attachment |
| GET | `/users?q=` | Agent search for mentions / assignee |

### Response envelope

Every response is wrapped:
```json
{ "success": true, "message": "...", "data": <payload> }
```

---

## Enum Mappings

### Message type — frontend sends → backend stores

| Frontend (`RawMessageCreate.messageType`) | Backend (`MessageType` enum) |
|-------------------------------------------|------------------------------|
| `REPLY` | `AGENT_REPLY` |
| `INTERNAL_NOTE` | `PRIVATE_NOTE` |

The `TYPE_MAP` in `ticketMessage.controller.ts` handles this translation.

### Ticket status

| Backend | Frontend |
|---------|----------|
| `OPEN` | `open` |
| `IN_PROGRESS` | `open` |
| `PENDING_CUSTOMER` | `pending` |
| `RESOLVED` | `resolved` |
| `CLOSED` | `closed` |

### Ticket priority — backend `UPPERCASE` → frontend `.toLowerCase()`

### Draft mode

| Frontend (`saveDraft` payload) | Backend (`DraftMode`) |
|--------------------------------|----------------------|
| `INTERNAL_NOTE` | `PRIVATE_NOTE` |
| `REPLY` | `REPLY` |

Draft model stores `mode` (not `messageType`) and `userId` (not `agentUserId`).

### Attachment visibility / scan status

| Backend | Frontend |
|---------|----------|
| `PUBLIC` | `public` |
| `INTERNAL` | `private` |
| `SAFE` | `clean` |
| `PENDING` / `FAILED` | `pending` |
| `INFECTED` | `infected` |

---

## Environment Variables

### `Backend/.env`

```env
MONGO_URI=mongodb+srv://<user>:<pass>@<cluster>.mongodb.net/supportsphere
JWT_SECRET=<48-byte hex — generate with node -e "console.log(require('crypto').randomBytes(48).toString('hex'))">
PORT=5000
CORS_ORIGIN=          # optional — production origin(s), comma-separated
```

### `Centralized UI/.env.local`

```env
VITE_API_BASE=http://localhost:5000/api
VITE_AUTH_TOKEN=      # paste output of: cd Backend && npx tsx src/scripts/generate-token.ts
```

> Restart `npm run dev` in the frontend terminal after editing `.env.local`.

---

## Seed Data IDs (for Postman)

```
TENANT_ID   = 665000000000000000000001
TICKET_ID   = 665000000000000000000010
AGENT_A_ID  = 665000000000000000000020   alice@company.com
AGENT_B_ID  = 665000000000000000000021   bob@company.com   (owns seeded draft)
CUSTOMER_ID = 665000000000000000000030
```

Import `Mock Data/postman_collection.json`, paste a generated JWT into the `accessToken` variable.

---

## Known Limitations

| # | Limitation | Impact |
|---|-----------|--------|
| L1 | No `User` or `Customer` Mongoose model — `.populate()` not used | Assignee/customer shows as ObjectId string until a user model is added |
| L2 | No blob storage — uploaded files stored in memory only | Attachments lost on server restart; integrate S3/GCS for persistence |
| L3 | `GET /me` endpoint not implemented | Current user identity falls back to JWT payload fields only |

---

## Postman Quick Test

```bash
# 1. Seed the database
cd Backend && npx tsx src/scripts/seed.ts

# 2. Generate a token
npx tsx src/scripts/generate-token.ts

# 3. Import Mock Data/postman_collection.json into Postman
# 4. Set accessToken variable to the generated token
# 5. Run requests — GET /api/tickets is a good first test
```
