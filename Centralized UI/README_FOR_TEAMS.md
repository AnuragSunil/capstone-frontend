# How to Plug Your Module into the Shared Shell

> **Written by Team 10 (Reports, Dashboards & Audit) — the App Shell owners.**  
> Last updated: v1.0

---

## Overview

The App Shell lives in these four files — **do not edit them**:

| File | Purpose |
|------|---------|
| `src/layouts/AppShell.tsx` | Top-level layout (navbar + sidebar + router outlet) |
| `src/components/nav/TopNavbar.tsx` | Application top bar |
| `src/components/nav/Sidebar.tsx` | Left navigation panel |
| `src/routes/AppRoutes.tsx` | React Router v6 route tree |

Everything is generated from a single registry:

```
src/config/navigation.config.ts   ← THE ONLY FILE YOU SEND IN YOUR PR
```

---

## Integration Steps (do these once)

### Step 1 — Create your module folder

Your folder must follow the naming convention exactly:

```
src/modules/team<NN>-<domain>/
  pages/
    <YourMainPage>.tsx      ← entry point lazy-imported by the config
    <OtherPage>.tsx         ← any extra pages you need
  components/               ← your own components (not shared)
  hooks/                    ← your own hooks
  types/                    ← types specific to your module
```

Example for Team 3:

```
src/modules/team03-tickets/
  pages/
    TicketsHome.tsx
    TicketDetail.tsx
  components/
    TicketCard.tsx
  hooks/
    useTickets.ts
```

Your placeholder file is already there — replace its contents with your real page.

---

### Step 2 — Build your main page

Your top-level page receives no special props from the shell.  
Use React Router's `useParams`, `useNavigate`, etc. for routing needs.

```tsx
// src/modules/team03-tickets/pages/TicketsHome.tsx
import React from "react";

const TicketsHome: React.FC = () => {
  return (
    <div>
      <h1>Tickets</h1>
      {/* your real implementation */}
    </div>
  );
};

export default TicketsHome;
```

---

### Step 3 — Register your route(s) in `navigation.config.ts`

Find your existing entry in `src/config/navigation.config.ts` and update it.  
Swap the placeholder lazy import path for your real page(s).  
If you need sub-routes, add entries to the `children` array.

```ts
// src/config/navigation.config.ts  ← THE ONLY SHARED FILE YOU TOUCH

{
  id: "tickets",
  label: "Tickets",
  icon: "bi-ticket-detailed-fill",
  path: "/tickets",
  teamOwner: 3,
  // 👇 Replace this with your real page
  element: lazy(() => import("../modules/team03-tickets/pages/TicketsHome")),
  requiredPermission: { module: "tickets", action: "READ" },
  children: [
    {
      id: "tickets-all",
      label: "All Tickets",
      icon: "bi-ticket",
      path: "/tickets/all",
      teamOwner: 3,
      element: lazy(() => import("../modules/team03-tickets/pages/TicketsHome")),
      requiredPermission: { module: "tickets", action: "READ" },
    },
    // Add more sub-pages here as needed
  ],
},
```

**Rules:**
- `id` must be globally unique (kebab-case).
- `path` must start with `/` and be unique across all modules.
- `icon` is a Bootstrap Icons class without the leading dot, e.g. `bi-ticket`.
- `element` must be a `React.lazy(...)` call — no static imports.
- `requiredPermission.module` must match the module string in the backend Role model.
- `teamOwner` is your team number (1–11) — do not change other teams' values.

---

### Step 4 — Open your PR

Your PR should contain **exactly**:

```
src/config/navigation.config.ts          ← updated entry
src/modules/team<NN>-<domain>/pages/     ← your page file(s)
src/modules/team<NN>-<domain>/components/ (optional)
src/modules/team<NN>-<domain>/hooks/     (optional)
src/modules/team<NN>-<domain>/types/     (optional)
```

**Your PR must NOT contain changes to:**
- `src/layouts/AppShell.tsx`
- `src/components/nav/TopNavbar.tsx`
- `src/components/nav/Sidebar.tsx`
- `src/routes/AppRoutes.tsx`
- `src/types/auth.types.ts`
- Any other team's module folder

PRs that touch shell files will be rejected until reviewed and approved by Team 10.

---

## Permission / Visibility Rules

The sidebar automatically hides your module's nav link if the logged-in user does not have `READ` permission on your `requiredPermission.module` value.

- Users with any role that has `dataScope: "ALL"` (admins) see everything.
- To make a link visible to **all** authenticated users, omit `requiredPermission`.
- The `module` string in your config entry must **exactly match** the module string stored in the backend `Role.permissions[].module` field — coordinate with Team 1.

---

## Accessing the Current User

The shell does not inject the current user into page props. Use a React context or a global state store (coordinate with Team 1 for the auth context shape). The `CurrentUser` type is exported from `src/types/auth.types.ts` — import it for type safety:

```ts
import type { CurrentUser } from "../../../types/auth.types";
```

---

## TypeScript Conventions

- No `any` types without a `// eslint-disable` comment explaining why.
- Functional components only — no class components.
- Strict null checks are on — handle undefined/null explicitly.
- Do not import from other teams' module folders — only import from `src/types/`, `src/components/shared/`, and `src/config/`.

---

## Questions?

Reach out to Team 10 on the project Slack channel `#shell-and-platform`.
