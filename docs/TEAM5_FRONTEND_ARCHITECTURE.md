# Team 5 — Frontend Architecture

> **Module:** `Centralized UI/src/modules/team05-messages/`
> **Route:** `/conversations`
> **Stack:** React 19 · TypeScript · React Bootstrap 2 · Bootstrap 5 · Sass

---

## Routing Strategy

Team 5 uses **internal state-based routing** instead of URL sub-routes. This is a deliberate
architectural decision caused by a shell constraint:

```
AppRoutes.tsx  →  buildRoute()  →  registers /conversations as a single leaf route
```

`buildRoute()` strips the leading slash and nests children under the parent path, which would
produce `/conversations/conversations/:ticketId` — a broken URL. Adding an `<Outlet>` would
require modifying `AppShell.tsx` which is shell-owned and off-limits.

**Solution:** `MessagesHome.tsx` acts as an internal module router via `useState`:

```
MessagesHome
  ├── selectedTicketId === null  →  renders TicketListPage
  └── selectedTicketId !== null  →  renders TicketWorkspace
```

This keeps the shell route tree stable at `/conversations` while giving Team 5 full control
of internal view transitions.

---

## Screen Composition (Wireframe Hierarchy)

```
SCR-5.0  TicketListPage        — searchable, filterable ticket table
  └─► row click → SCR-5.1

SCR-5.1  TicketWorkspace       — primary operational workspace (always visible)
  ├── Header   : subject · status · priority · SLA · ticket ID · Details trigger
  ├── MetaStrip: assignee · category · SLA countdown · attachments count · activity count
  ├── ConversationTimeline: scrollable thread (fills available height)
  ├── ActivityPreviewStrip: last 3 events inline
  └── ActionToolbar: Reply · Note · Attachments · Activity · Details

SCR-5.2  ComposerModal         — Bootstrap Modal (Reply / Private Note)
SCR-5.3  ActivityDrawer        — Bootstrap Offcanvas end (full timeline)
SCR-5.4  AttachmentsModal      — Bootstrap Modal (attachment management)
SCR-5.5  DetailsDrawer         — Bootstrap Offcanvas end (ticket side panel)
```

SCR-5.2 through 5.5 are **not permanently visible**. They are triggered contextually from
the action toolbar or meta strip and rendered in the DOM only while open.

---

## State Ownership

`TicketWorkspace` is the **single state owner** for everything within the workspace view.
No global state, no context beyond `CurrentUserContext`.

```
TicketWorkspace
  ├── messages        : Message[]        (local useState, seeded per ticketId)
  ├── attachments     : Attachment[]     (local useState, seeded per ticketId)
  ├── activities      : ActivityEvent[]  (local useState, seeded per ticketId)
  ├── localTicket     : TicketDetail|null (optimistic override of useTicketDetail result)
  ├── blobUrlsRef     : useRef<Set<string>> (blob URL lifecycle registry)
  ├── composerOpen    : boolean
  ├── composerMode    : 'reply'|'note'
  ├── activityOpen    : boolean
  ├── attachmentsOpen : boolean
  └── detailsOpen     : boolean
```

All overlay components receive data via **props** and communicate upward via
**callback props** (`onSend`, `onUpdate`, `onVisibilityToggle`, `onDelete`, `onHide`).

---

## Component Tree

```
MessagesHome
├── TicketListPage (when selectedTicketId === null)
│   ├── StatusBadge (shared)
│   └── PriorityBadge (shared)
│
└── TicketWorkspace (when selectedTicketId !== null)
    ├── useTicketDetail (hook)
    ├── ConversationTimeline
    │   └── MessageBubble
    │       ├── UserAvatar (shared)
    │       └── ScanBadge (shared)
    ├── ComposerModal (SCR-5.2)
    │   └── ReplyComposer
    │       ├── ModeTabs
    │       ├── AttachmentUploader
    │       ├── MentionPicker (uses useMentions hook)
    │       └── useDraftAutosave (hook)
    ├── ActivityDrawer (SCR-5.3)
    │   └── ActivityTimeline
    ├── AttachmentsModal (SCR-5.4)
    │   └── AttachmentPreview
    │       └── ScanBadge (shared)
    └── DetailsDrawer (SCR-5.5)
        └── TicketSidePanel
            └── UserAvatar (shared)
```

---

## Reusable Shared Components (`components/shared/`)

| Component | Purpose | Used By |
|-----------|---------|---------|
| `UserAvatar` | Initials or image avatar, configurable size | MessageBubble, MentionPicker, TicketSidePanel, TicketWorkspace |
| `StatusBadge` | Typed status pill (open/pending/resolved/closed) | TicketWorkspace, TicketListPage, TicketSidePanel |
| `PriorityBadge` | Typed priority pill with flag icon | TicketWorkspace, TicketListPage |
| `ScanBadge` | AV scan status badge (clean/pending/infected) | AttachmentPreview, MessageBubble |
| `WorkspaceCard` | Card chrome (surface + header + body) | TicketWorkspace |

---

## Attachment Lifecycle

```
1. User selects/drops files in AttachmentUploader
2. Each file: validation (type + size) → simulated progress bar → onFilesReady([File])
3. TicketWorkspace.handleSend:
   - URL.createObjectURL(f) → previewUrl
   - blobUrlsRef.current.add(previewUrl)
   - Builds Attachment object with previewUrl
4. AttachmentPreview renders:
   - Eye icon → disabled if !previewUrl (mock attachments without local file)
   - <img src={previewUrl}> or <iframe src={previewUrl}> for image/PDF
   - <a href={previewUrl} download={fileName}> for real browser download
5. Cleanup:
   - handleAttachmentDelete → URL.revokeObjectURL(previewUrl) + remove from Set
   - useEffect unmount cleanup → revokeObjectURL all remaining URLs in Set
```

**Backend swap point:** Replace `URL.createObjectURL` with the server-returned signed
download URL from `POST /attachments`. Store it in `previewUrl` — all downstream
components already use this field.

---

## Mock Integration Points

All mock data lives in `src/modules/team05-messages/mocks/`.
Every file exports both a backward-compat named export AND a keyed map:

| File | Named export | Keyed map | Consumed by |
|------|-------------|-----------|-------------|
| `mockTicket.ts` | `mockTicket`, `mockTicketList` | `mockTicketsById` | `useTicketDetail`, `TicketListPage` |
| `mockMessages.ts` | `mockMessages` | `mockMessagesByTicketId` | `TicketWorkspace` |
| `mockActivities.ts` | `mockActivities` | `mockActivitiesByTicketId` | `TicketWorkspace` |
| `mockAttachments.ts` | `mockAttachments` | `mockAttachmentsByTicketId` | `TicketWorkspace` |

Each keyed map is indexed by ticket ID (`TCK-10432`, etc.) so opening a different ticket
from the list always renders that ticket's own data.

---

## Adapter Strategy (for Backend Integration)

When the backend API is connected, a single `src/modules/team05-messages/api/` folder
should be created containing:

- `apiClient.ts` — fetch wrapper that attaches `Authorization: Bearer <token>` to all requests
- `adapters.ts` — pure mapping functions (backend DTO → frontend type):
  - `toTicketDetail(beDoc)` — maps `ITicket` lean doc → `TicketDetail`
  - `toMessage(beDoc)` — maps `ITicketMessage` lean doc → `Message`
  - `toActivityEvent(beDoc)` — maps `ITicketActivity` lean doc → `ActivityEvent`
  - `toAttachment(beDoc)` — maps `IAttachment` lean doc → `Attachment`
- `ticketApi.ts`, `messageApi.ts`, etc. — typed fetch functions

No component or hook needs to change — only the mock data source is swapped.

---

## SCSS Organisation

All styles live in `src/modules/team05-messages/styles/`.
`ticket-workspace.scss` is the root orchestrator imported once in `TicketWorkspace.tsx`.
All other files are partials imported via `@use`.

| File | Covers |
|------|--------|
| `_variables.scss` | Design tokens (colours, radii, shadows, spacing) |
| `ticket-workspace.scss` | Root orchestrator + header + pills + workspace cards |
| `workspace-overlays.scss` | Meta-strip, action toolbar, all overlay panels (SCR-5.2→5.5) |
| `conversation-timeline.scss` | Thread container, message bubbles, date separators, skeletons |
| `reply-composer.scss` | Composer tabs, toolbar, textarea, char counter, canned responses, mention picker |
| `attachment-panel.scss` | Attachment list items, preview modal |
| `activity-timeline.scss` | Event list, filter chips, expand/collapse |
| `side-panel.scss` | Ticket side panel sections, assignee search, timestamps |
| `ticket-list.scss` | Ticket list table, toolbar, filter chips, SLA indicators |

---

## Frontend Rules and Restrictions

1. **Do NOT modify shell files** — `AppShell.tsx`, `TopNavbar.tsx`, `Sidebar.tsx`, `AppRoutes.tsx`, `auth.types.ts`
2. **Do NOT introduce Redux or Zustand** — local `useState` + callbacks only
3. **Do NOT convert to Tailwind** — Bootstrap 5 + Sass only
4. **Do NOT add URL sub-routes** — use internal state routing (shell constraint)
5. **TypeScript must pass** `npx tsc --noEmit --project tsconfig.app.json` with zero errors
6. All new components must be added inside `src/modules/team05-messages/` only
