# SupportSphere Capstone 2026 — Project Structure

> **Branch:** `common_ui`
> **Last updated:** August 2026

---

## Top-Level Layout

```
Capstone_2026/
├── Centralized UI/     ← React frontend shared shell (all 11 teams)
├── Backend/            ← Team 5 Express + MongoDB API server
├── Mock Data/          ← Static datasets, json-server mock, Postman collection
├── docs/               ← Project documentation (this folder)
├── Ticket-Management/  ← Original combined repo (preserved for git history)
└── README.md           ← Shell onboarding guide
```

> **`Ticket-Management/`** is kept intact to preserve the upstream git history.
> `Backend/` and `Mock Data/` are extracted copies that are the active working versions.

---

## Folder Purposes

### `Centralized UI/`
The shared React application shell used by all 11 teams.

| Path | Purpose | Editable? |
|------|---------|-----------|
| `src/layouts/AppShell.tsx` | Top-level layout (navbar + sidebar + outlet) | ⛔ Shell — do not edit |
| `src/components/nav/` | TopNavbar and Sidebar | ⛔ Shell — do not edit |
| `src/routes/AppRoutes.tsx` | React Router route tree | ⛔ Shell — do not edit |
| `src/types/auth.types.ts` | CurrentUser / Permission types | ⛔ Shell — do not edit |
| `src/styles/shell.scss` | Shell-level styles | ⛔ Shell — do not edit |
| `src/config/navigation.config.ts` | Module route registration | ✅ Teams add their entries here |
| `src/modules/team05-messages/` | **Team 5 ownership boundary** | ✅ Team 5 only |

**Stack:** React 19 · TypeScript · Vite 8 · React Bootstrap 2 · Bootstrap 5 · React Router 7 · Sass

---

### `Backend/`
The Express + MongoDB API server for Team 5 ticket management.

| Path | Purpose |
|------|---------|
| `src/server.ts` | Entry point — connects MongoDB, starts HTTP listener on port 5000 |
| `src/app.ts` | Express app setup — CORS, middleware registration, route mounting |
| `src/controllers/` | Request handlers — validate input, delegate to services |
| `src/services/` | Business logic — database operations, activity logging |
| `src/models/` | Mongoose schemas and TypeScript interfaces |
| `src/routes/` | Express Router definitions |
| `src/middleware/` | auth (JWT verify) + error handler |
| `src/types/` | TypeScript DTOs and request/response interfaces |
| `src/shared/` | Shared schema fragments (baseFields) |
| `src/utils/` | apiResponse helpers, asyncHandler wrapper |
| `src/scripts/seed.ts` | One-time seed script — populates MongoDB with test data |
| `src/scripts/generate-token.ts` | Dev helper — generates JWT tokens for Postman testing |

**Stack:** Node.js · TypeScript · Express 5 · Mongoose 9 · MongoDB · JWT (HS256)
**Port:** `5000`
**Start:** `npm run dev` (uses `tsx watch`)

---

### `Mock Data/`
Static data used for frontend development without a running backend.

| File | Purpose |
|------|---------|
| `db.json` | json-server flat dataset — users, roles, organisations, customers, tickets |
| `routes.json` | json-server route aliases (e.g. `/api/tickets` → `/tickets`) |
| `package.json` | json-server dependency + `npm start` script |
| `postman_collection.json` | Complete Postman collection for testing all Team 5 API endpoints |
| `ORIGINAL_README.md` | Original `Ticket-Management/README.md` for setup context |

**Start mock server:** `npm start` inside `Mock Data/` — serves on port `3001`

---

### `docs/`
Project documentation for onboarding, architecture understanding, and integration planning.

| File | Purpose |
|------|---------|
| `PROJECT_STRUCTURE.md` | This file — overall structure and ownership |
| `TEAM5_FRONTEND_ARCHITECTURE.md` | Team 5 React module architecture |
| `BACKEND_INTEGRATION_GUIDE.md` | Backend API reference and integration strategy |
| `MOCK_DATA_GUIDE.md` | Mock data catalogue and migration plan |
| `TEAM5_CHANGELOG.md` | Full changelog of Team 5 implementation decisions |

---

## Ownership Boundaries

| Folder | Owner | Can Others Edit? |
|--------|-------|-----------------|
| `Centralized UI/src/modules/team05-messages/` | Team 5 | No |
| `Centralized UI/src/config/navigation.config.ts` | All teams (own entry only) | Own entry only |
| `Centralized UI/src/layouts/`, `routes/`, `types/`, `components/nav/` | Shell maintainer | No |
| `Backend/` | Team 5 | Yes (backend contributors) |
| `Mock Data/` | Team 5 | Yes |
| `docs/` | Team 5 | Yes |

---

## How Frontend and Backend Relate

```
Browser
  └─► Centralized UI (port 5173, Vite dev server)
        └─► fetch('/tickets/:id', ...)
              └─► [Vite proxy OR direct] Backend (port 5000, Express)
                    └─► MongoDB Atlas / local MongoDB
```

The frontend and backend are **decoupled projects** with no shared source code.
Data flows through HTTP (REST JSON). Authentication uses JWT Bearer tokens.
See `docs/BACKEND_INTEGRATION_GUIDE.md` for the full compatibility matrix.

---

## Shell Architecture Restrictions

These files **must never be modified** by any team module:

```
Centralized UI/src/layouts/AppShell.tsx
Centralized UI/src/components/nav/TopNavbar.tsx
Centralized UI/src/components/nav/Sidebar.tsx
Centralized UI/src/routes/AppRoutes.tsx
Centralized UI/src/types/auth.types.ts
Centralized UI/src/styles/shell.scss
```

Violations break the shell for all 11 teams simultaneously.
All Team 5 work lives exclusively inside `src/modules/team05-messages/`.
