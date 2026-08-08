# HelpDesk — Common UI Shell (`common_ui` branch)

> **Branch:** `common_ui`
> **Owned by:** Team 10 — Reports, Dashboards & Audit (App Shell owners)
> **Stack:** React 19 · TypeScript · Vite · React Bootstrap 2 · Bootstrap 5 · React Router 7 · Sass

---

## What is this?

This branch contains the **centralised UI shell** shared across all 11 teams.

You do **not** need to build your own navbar, sidebar, layout, or routing — it's already done. Pull this branch, drop your pages into your module folder, and you're running inside the full app.

---

## Getting Started

### 1 — Clone and check out the branch

```bash
git clone <repo-url>
cd <repo-folder>
git checkout common_ui
```

### 2 — Install dependencies

```bash
npm install
```

### 3 — Start the dev server

```bash
npm run dev
```

Open `http://localhost:5173` — you will see the full shell with navbar, sidebar, breadcrumbs, and placeholder pages for every team.

---

## Project Structure

```
src/
├── App.tsx                          ← Entry point (mock user lives here for dev)
├── main.tsx                         ← React root mount
├── layouts/
│   └── AppShell.tsx                 ← Top-level layout (navbar + sidebar + outlet) ⛔ do not edit
├── components/
│   ├── nav/
│   │   ├── TopNavbar.tsx            ← Application top bar                         ⛔ do not edit
│   │   └── Sidebar.tsx              ← Left navigation panel                       ⛔ do not edit
│   └── shared/
│       └── PlaceholderPage.tsx      ← Placeholder used by unbuilt modules         ⛔ do not edit
├── routes/
│   └── AppRoutes.tsx                ← React Router route tree                     ⛔ do not edit
├── config/
│   └── navigation.config.ts         ← THE ONLY SHARED FILE YOU TOUCH ✅
├── types/
│   └── auth.types.ts                ← CurrentUser / Permission types              ⛔ do not edit
├── styles/
│   └── shell.scss                   ← Shell-level styles                         ⛔ do not edit
└── modules/
    ├── team01-auth/                 ← Team 1
    ├── team02-customers/            ← Team 2
    ├── team03-tickets/              ← Team 3
    ├── team04-queues/               ← Team 4
    ├── team05-messages/             ← Team 5
    ├── team06-workflow/             ← Team 6
    ├── team07-notifications/        ← Team 7
    ├── team08-knowledge/            ← Team 8
    ├── team09-incidents/            ← Team 9
    ├── team10-reports/               ← Team 10
    └── team11-config/                ← Team 11
```

---

## How to Plug In Your Module (4 steps)

### Step 1 — Find your folder

Your placeholder is already created at:

```
src/modules/team<NN>-<domain>/pages/<YourPage>.tsx
```

Replace the placeholder content with your real implementation.

### Step 2 — Build your page

Your page receives no special props from the shell. Use React Router hooks for navigation.

```tsx
const TicketsHome: React.FC = () => (
  <div>
    <h1>Tickets</h1>
    {/* your real implementation */}
  </div>
);

export default TicketsHome;
```

### Step 3 — Update `navigation.config.ts`

Find your entry in `src/config/navigation.config.ts` and point the `element` at your real page.

**Rules:**

| Field | Rule |
|---|---|
| `id` | Globally unique, kebab-case |
| `path` | Starts with `/`, unique across all modules |
| `icon` | Bootstrap Icons class, e.g. `bi-ticket` |
| `element` | Must be `React.lazy(...)`, never a static import |
| `requiredPermission.module` | Must exactly match the backend Role model string (coordinate with Team 1) |
| `teamOwner` | Your team number — never change another team's value |

### Step 4 — Open your PR

Your PR must contain **only**:

```
src/config/navigation.config.ts
src/modules/team<NN>-<domain>/pages/
src/modules/team<NN>-<domain>/components/   (optional)
src/modules/team<NN>-<domain>/hooks/        (optional)
src/modules/team<NN>-<domain>/types/        (optional)
```

Your PR must **not** touch:

- `src/layouts/AppShell.tsx` → shared layout, affects all teams
- `src/components/nav/TopNavbar.tsx` → shared navbar
- `src/components/nav/Sidebar.tsx` → shared sidebar
- `src/routes/AppRoutes.tsx` → shared router
- `src/types/auth.types.ts` → shared types
- Any other team's `modules/` folder — you don't own it

> ⚠️ **PRs that touch shell files will be rejected** until reviewed by Team 10.

---

## Permissions & Sidebar Visibility

- `dataScope: "ALL"` on any role = admin bypass, sees every link
- Omitting `requiredPermission` entirely = visible to all authenticated users
- The `module` string must match exactly what the backend stores in `Role.permissions[].module` (coordinate with Team 1)

## Accessing the Current User

The shell does not inject the current user via props. Use a React context (Team 1 owns this). The type is exported for you:

```ts
import type { CurrentUser } from "../../../types/auth.types";
```

---

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start dev server at `localhost:5173` |
| `npm run build` | TypeScript check + production build |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint |
