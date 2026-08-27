# SupportSphere — Team 5: Ticket Workspace & Collaboration

> **Branch:** `team05-integration`
> **Team:** Team 5
> **Stack:** React 19 · TypeScript · Vite · Bootstrap 5 · Node.js · Express 5 · MongoDB · Mongoose · JWT

---

## What is this?

Team 5 owns the **Ticket Workspace & Collaboration** module — the core agent experience inside SupportSphere. This branch contains the full implementation including:

- Ticket list with live filtering and pagination
- Relational ticket workspace (messages, activities, attachments)
- Reply / private-note composer with draft autosave
- Attachment manager with upload, preview, and delete
- Ticket side panel (status, priority, assignee, tags, SLA, follow)
- Activity timeline audit log
- Contextual overlays: Composer modal, Attachments modal, Activity drawer, Details drawer
- `@mention` user search
- Full frontend ↔ backend integration via a typed adapter layer

---

## Project Structure

```
Capstone_2026/
├── Centralized UI/                          ← React frontend (Vite)
│   └── src/modules/team05-messages/
│       ├── api/
│       │   ├── apiClient.ts                 ← Typed fetch wrapper + raw DTOs
│       │   └── adapters.ts                  ← Backend → frontend field adapters
│       ├── components/
│       │   ├── AttachmentPanel/
│       │   ├── Composer/
│       │   ├── TicketSidePanel/
│       │   ├── Timeline/
│       │   └── overlays/
│       ├── hooks/
│       │   ├── useTicketDetail.ts
│       │   ├── useMentions.ts
│       │   └── ...
│       ├── pages/
│       │   ├── TicketListPage.tsx
│       │   └── TicketWorkspace.tsx          ← Primary state owner
│       ├── styles/
│       └── types/
│
├── Backend/                                 ← Express 5 + TypeScript API
│   └── src/
│       ├── app.ts                           ← Express app + route registration
│       ├── server.ts                        ← HTTP server entry point
│       ├── config/database.ts               ← MongoDB connection
│       ├── controllers/                     ← Request handlers
│       ├── services/                        ← Business logic
│       ├── models/                          ← Mongoose schemas
│       ├── routes/                          ← Express routers
│       ├── middleware/                      ← Auth + error handling
│       ├── types/                           ← Shared TypeScript types
│       ├── utils/                           ← apiResponse, asyncHandler
│       └── scripts/
│           ├── seed.ts                      ← Seed MongoDB with demo data
│           └── generate-token.ts            ← Generate dev JWT
│
├── docs/                                    ← Integration + architecture docs
│   ├── team5-integration.md                 ← Full handoff package (530+ lines)
│   ├── TEAM5_FRONTEND_ARCHITECTURE.md
│   ├── BACKEND_INTEGRATION_GUIDE.md
│   └── TEAM5_CHANGELOG.md
│
└── Mock Data/                               ← Static JSON datasets + Postman collection
```

---

## Prerequisites

| Tool | Min version | Check |
|------|-------------|-------|
| Node.js | 18 LTS | `node -v` |
| npm | 9 | `npm -v` |
| MongoDB | 6 (local) or Atlas free tier | `mongod --version` |

---

## How to Run

Both the backend and frontend run as separate processes. Open two terminals.

### Terminal 1 — Backend

```bash
# 1. Enter the backend directory
cd Backend

# 2. Install dependencies
npm install

# 3. Create your environment file
copy .env.example .env       # Windows
# cp .env.example .env       # macOS / Linux

# 4. Edit .env — fill in your values:
#    MONGO_URI=mongodb://127.0.0.1:27017/supportsphere
#    JWT_SECRET=<generate with the command below>
#    PORT=5000   (optional, defaults to 5000)

# 5. Generate a strong JWT secret
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"

# 6. Seed the database with demo data (first run only)
npx tsx src/scripts/seed.ts

# 7. Generate a dev auth token (needed for the frontend)
npx tsx src/scripts/generate-token.ts

# 8. Start the dev server
npm run dev
```

The backend is running at `http://localhost:5000`.
Health check: `GET http://localhost:5000/` → `{ "success": true, "message": "Team 5 Backend Running 🚀" }`

---

### Terminal 2 — Frontend

```bash
# 1. Enter the frontend directory
cd "Centralized UI"

# 2. Install dependencies
npm install

# 3. Create your environment file
copy .env.example .env.local     # Windows
# cp .env.example .env.local     # macOS / Linux

# 4. Edit .env.local — paste the token generated in step 7 above:
#    VITE_API_BASE=http://localhost:5000/api
#    VITE_AUTH_TOKEN=<token from generate-token.ts>

# 5. Start the dev server
npm run dev
```

Open `http://localhost:5173` — navigate to **Messages** in the sidebar.

> **Note:** You must restart `npm run dev` after editing `.env.local`.
> Vite bakes environment variables into the bundle at startup.

---

## Environment Variables

### `Backend/.env`

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `MONGO_URI` | ✅ | — | MongoDB connection string |
| `JWT_SECRET` | ✅ | — | HS256 signing secret (min 32 chars) |
| `PORT` | optional | `5000` | Express server port |
| `CORS_ORIGIN` | optional | — | Production origin(s), comma-separated |

### `Centralized UI/.env.local`

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `VITE_API_BASE` | optional | `http://localhost:5000/api` | Backend base URL |
| `VITE_AUTH_TOKEN` | dev only | — | Pre-generated JWT for local dev |

---

## API Routes

All routes are mounted under `/api` and require a valid `Authorization: Bearer <token>` header.

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/tickets` | Paginated ticket list |
| `GET` | `/api/tickets/:id` | Single ticket |
| `PATCH` | `/api/tickets/:id` | Update status / priority / assignee / tags |
| `GET` | `/api/tickets/:id/messages` | All messages for a ticket |
| `POST` | `/api/tickets/:id/messages` | Create reply or private note |
| `GET` | `/api/tickets/:id/activities` | Audit log |
| `GET` | `/api/tickets/:id/draft` | Get current agent's draft (200 + null if none) |
| `PUT` | `/api/tickets/:id/draft` | Save / replace draft |
| `DELETE` | `/api/tickets/:id/draft` | Discard draft |
| `POST` | `/api/tickets/:id/watchers` | Follow ticket |
| `DELETE` | `/api/tickets/:id/watchers/:userId` | Unfollow ticket |
| `GET` | `/api/attachments/tickets/:id` | List attachments for ticket |
| `POST` | `/api/attachments/upload` | Upload file (multipart/form-data) |
| `DELETE` | `/api/attachments/:id` | Delete attachment |
| `GET` | `/api/users?q=` | Agent search (mentions / assignee) |

> Full DTO reference: [`docs/team5-integration.md`](docs/team5-integration.md)

---

## Key Enum Mappings

The frontend and backend use different casing. The adapter layer handles this automatically — do not bypass it.

| Frontend sends | Backend stores |
|----------------|---------------|
| `REPLY` | `AGENT_REPLY` |
| `INTERNAL_NOTE` | `PRIVATE_NOTE` |
| `open` | `OPEN` |
| `pending` | `PENDING_CUSTOMER` |
| `resolved` | `RESOLVED` |
| `closed` | `CLOSED` |

---

## Architecture Notes

- **`TicketWorkspace`** is the sole state owner — no Redux/Zustand
- **`api/apiClient.ts`** is the only file that calls `fetch` — all components go through it
- **`api/adapters.ts`** bridges backend field names/casing to frontend types — never skip the adapter
- Optimistic UI on send/update with automatic rollback on API error
- Draft autosave: debounced `PUT /draft` on keypress; deleted on send
- `.populate()` is intentionally absent — no `User`/`Customer` Mongoose model exists yet; `extractUserRef()` in adapters handles bare ObjectId strings gracefully

---

## Available Scripts

### Backend

| Command | Description |
|---------|-------------|
| `npm run dev` | Start with `tsx watch` (hot reload) |
| `npm run build` | Compile TypeScript to `dist/` |
| `npm start` | Run compiled `dist/server.js` |
| `npx tsx src/scripts/seed.ts` | Seed MongoDB with demo ticket/messages/attachments |
| `npx tsx src/scripts/generate-token.ts` | Generate a signed dev JWT |
| `npx tsc --noEmit` | TypeScript check (0 errors expected) |

### Frontend

| Command | Description |
|---------|-------------|
| `npm run dev` | Start Vite dev server at `localhost:5173` |
| `npm run build` | TypeScript check + production build |
| `npm run preview` | Preview production build locally |
| `npm run lint` | Run ESLint |
| `npx tsc --noEmit` | TypeScript check (0 errors expected) |

---

## Docs

| File | Description |
|------|-------------|
| [`docs/team5-integration.md`](docs/team5-integration.md) | Complete integration handoff — all routes, DTOs, enum maps, adapter guide, FAQ |
| [`docs/TEAM5_FRONTEND_ARCHITECTURE.md`](docs/TEAM5_FRONTEND_ARCHITECTURE.md) | Component tree, state ownership, overlay system |
| [`docs/BACKEND_INTEGRATION_GUIDE.md`](docs/BACKEND_INTEGRATION_GUIDE.md) | Backend setup and endpoint reference |
| [`docs/TEAM5_CHANGELOG.md`](docs/TEAM5_CHANGELOG.md) | Full change history |
| [`Mock Data/postman_collection.json`](Mock%20Data/postman_collection.json) | Postman collection for manual API testing |
