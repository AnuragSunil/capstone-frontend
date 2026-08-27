# Team 5 — Implementation Changelog

> Complete record of architectural decisions and changes made during the Team 5
> SupportSphere implementation on the `common_ui` branch.

---

## v0.1 — Initial Audit (Pre-implementation)

**State inherited:**
- Single `MessagesHome.tsx` stub that directly rendered `TicketWorkspace` with a hardcoded ticket ID
- `TicketWorkspace` was a 700-line monolith with inline styles and hardcoded user identity
- All state was tied to a single static mock ticket (`TCK-10432`)
- No ticket list — opening `/conversations` immediately showed one fixed workspace
- `MessageBubble` used `dangerouslySetInnerHTML` — XSS vulnerability
- `AttachmentUploader` had an off-by-one bug — `onFilesReady` fired inside individual file callbacks
- `MentionPicker` had no keyboard navigation — mouse-only
- All mock data was a single flat array with no per-ticket separation
- Single monolithic `ticket-workspace.scss` (~700 lines)
- No reusable shared components — `UserAvatar` initials logic duplicated 3× across files
- Routing used `children[]` in `navigation.config.ts`, which produced wrong paths via `buildRoute()`

---

## v0.2 — Security Fix: XSS in MessageBubble

**File:** `components/ConversationTimeline/MessageBubble.tsx`

**Change:** Removed `dangerouslySetInnerHTML`. Message body now renders as plain `pre-wrap`
text, preventing any embedded HTML from executing.

**Rationale:** Agent-sent content is plain text in the current implementation. When rich-text
support is added later, a `DOMPurify.sanitize()` pass must be inserted at that point.

---

## v0.3 — Shared Component Extraction

**Files created:**
- `components/shared/UserAvatar.tsx`
- `components/shared/StatusBadge.tsx`
- `components/shared/PriorityBadge.tsx`
- `components/shared/ScanBadge.tsx`
- `components/shared/WorkspaceCard.tsx`

**Rationale:** `UserAvatar` initials logic was duplicated in `MessageBubble`, `MentionPicker`,
and `TicketSidePanel`. `ScanBadge` was duplicated in `AttachmentPreview` and later `MessageBubble`.
Extracted into shared components; all consumers updated to import from `components/shared/`.

> **Note:** A local `ScanBadge` definition still exists at line 30 of `AttachmentPreview.tsx`
> as a leftover. It should be removed and the shared import used exclusively.

---

## v0.4 — SCSS Split

**Files created:**
- `styles/_variables.scss` — design tokens (colors, radii, shadows, spacing, avatar size)
- `styles/conversation-timeline.scss`
- `styles/reply-composer.scss`
- `styles/attachment-panel.scss`
- `styles/activity-timeline.scss`
- `styles/side-panel.scss`
- `styles/ticket-list.scss`
- `styles/workspace-overlays.scss`

**Change:** `ticket-workspace.scss` reduced to a root orchestrator that `@use`s all partials.

**Rationale:** The original monolith made it impossible to find component styles quickly.
Per-component files match the component tree structure.

---

## v0.5 — Routing Fix

**File:** `Centralized UI/src/config/navigation.config.ts`

**Change:** Removed `children[]` entries from the conversations nav item. Kept `/conversations`
as a single leaf route. Rewrote `MessagesHome.tsx` as an internal state router.

**Rationale:** `buildRoute()` in `AppRoutes.tsx` strips the leading slash and nests children
under the parent, producing `/conversations/conversations/:ticketId` (404). Adding an `<Outlet>`
would require modifying `AppShell.tsx` (shell-owned). Internal state routing was the safe solution.

---

## v0.6 — Accessibility Improvements

**File:** `components/Composer/MentionPicker.tsx`

**Changes:**
- Added full keyboard navigation: ArrowUp/Down/Enter/Escape on `document` listener
- Added `aria-activedescendant` on the listbox container
- Active item auto-scrolls into view via `itemRefs`
- Outside-click closes the picker

**File:** `components/Composer/ReplyComposer.tsx`

**Changes:**
- Selection-aware formatting (Bold/Italic/List wrap selected text rather than appending)
- Character counter with 80% warn + hard limit states (`aria-live="polite"`)
- `Ctrl+Enter` to send shortcut documented in UI
- `initialMode` prop added for pre-selecting Reply vs Note tab

---

## v0.7 — TicketWorkspace Refactor to SCR-5.1 Spec

**File:** `pages/TicketWorkspace.tsx`

**Changes:**
- Removed hardcoded `CURRENT_USER` — reads from `CurrentUserContext` with dev fallback
- Replaced permanently-visible side panel with contextual overlay model
- Added dense meta strip with SLA countdown, attachment count, activity count triggers
- Added activity preview strip (last 3 events inline, "View all" → opens ActivityDrawer)
- Added action toolbar: Reply · Private Note | Attachments · Activity | Details

**Rationale:** The original two-column layout wasted horizontal space on a permanently visible
side panel. Enterprise helpdesk tools (Freshservice/ServiceNow style) use contextual panels.

---

## v0.8 — Overlay Architecture (SCR-5.2 → SCR-5.5)

**Files created:**
- `components/overlays/ComposerModal.tsx` — SCR-5.2
- `components/overlays/ActivityDrawer.tsx` — SCR-5.3
- `components/overlays/AttachmentsModal.tsx` — SCR-5.4
- `components/overlays/DetailsDrawer.tsx` — SCR-5.5

**Rationale:** Each overlay wraps an existing component (`ReplyComposer`, `ActivityTimeline`,
`AttachmentPreview`, `TicketSidePanel`) in a Bootstrap Modal or Offcanvas. This separates
the overlay chrome from the component content — content components remain independently usable.

---

## v0.9 — TicketListPage + Internal Router

**File created:** `pages/TicketListPage.tsx`

**Changes to `pages/MessagesHome.tsx`:** Rewritten as internal state router.

**Features:**
- Searchable by subject, ID, customer name
- Status filter chips (open/pending/resolved/closed)
- Priority filter chips (low/medium/high/urgent)
- SLA indicator per row (ok/warn/breached states)
- Loading skeleton, error state, no-access state, empty-filter state
- Keyboard accessible rows (`tabIndex=0`, Enter/Space to open)

---

## v0.10 — AttachmentUploader Bug Fix

**File:** `components/Composer/AttachmentUploader.tsx`

**Bug:** `onFilesReady` was called inside individual file progress callbacks. With multiple
files, it fired multiple times — once per completed file — passing only that file's entry
rather than the full completed set.

**Fix:** Each valid file is registered in `validFilesRef` (Map). A shared `completedRef` (Set)
accumulates finished IDs. `onFilesReady` fires exactly once when
`completedRef.size === validFilesRef.size`.

---

## v0.11 — Reactive Activity Timeline

**Change:** `mockActivities` moved from a static import to `useState` seeded in `TicketWorkspace`.
Three event generators added:
- `makeReplyEvent()` — appended on every send (reply or note)
- `makeFieldChangeEvent()` — appended on status/priority update
- Assignment event — appended on assignee change

**Result:** The activity timeline updates in real-time as the agent works, without requiring
a page reload or manual refresh.

---

## v0.12 — TicketSidePanel Improvements

**File:** `components/TicketSidePanel/TicketSidePanel.tsx`

**Changes:**
- Assignee search dropdown with `AGENT_ROSTER` (keyboard + outside-click dismiss)
- "Assign to me" shortcut button
- Category field rendered
- `createdAt`/`updatedAt` timestamps displayed
- SLA countdown refreshes every 60 s via `setInterval`
- Follow button fires `onFollowToggle` callback (upstream can persist via notification API)
- Link Related Record button fires `onLinkRecord` callback (cross-team placeholder)

---

## v0.13 — Per-Ticket Mock Routing

**Files changed:**
- `mocks/mockTicket.ts` — added `mockTicketsById: Record<string, TicketDetail>`
- `mocks/mockMessages.ts` — added `mockMessagesByTicketId` with unique messages per ticket
- `mocks/mockActivities.ts` — added `mockActivitiesByTicketId` with unique events per ticket
- `mocks/mockAttachments.ts` — added `mockAttachmentsByTicketId` with unique attachments per ticket
- `hooks/useTicketDetail.ts` — now looks up `mockTicketsById[ticketId]`; returns `not_found` for unknown IDs
- `pages/TicketWorkspace.tsx` — seeds `useState` from per-ticket maps; `useEffect` resets on `ticketId` change

**Rationale:** Previously every ticket row opened the same SSO/password workspace. Now each
of the 4 mock tickets has its own conversation, activity log, and attachments.

---

## v0.14 — Attachment Preview Fix (Blob URL Lifecycle)

**Files changed:**
- `types/workspace.types.ts` — added `previewUrl?: string` to `Attachment`
- `pages/TicketWorkspace.tsx` — `URL.createObjectURL()` on upload; `useRef<Set<string>>` registry; unmount cleanup + individual delete cleanup
- `components/AttachmentPanel/AttachmentPreview.tsx` — replaced `/api/attachments/:id/content` with `previewUrl`; real `download` attribute; delete button; graceful fallback for mock attachments without local file
- `components/overlays/AttachmentsModal.tsx` — added `onDelete` prop thread-through
- `components/ConversationTimeline/MessageBubble.tsx` — inline 48×48 thumbnail for image attachments with `previewUrl`

**Rationale:** Before this change, preview and download buttons pointed to `/api/...` URLs
that returned 404 with no backend running. Local file uploads now use `URL.createObjectURL`
for immediate preview, with proper cleanup to prevent memory leaks.

---

## v0.15 — Workspace Restructure

**Changes:**
- `Backend/` created — copy of `Ticket-Management/backend/` with `npm install` run
- `Mock Data/` created — copy of `Ticket-Management/mock-apis/` + `postman_collection.json`
- `docs/` created — PROJECT_STRUCTURE, TEAM5_FRONTEND_ARCHITECTURE, BACKEND_INTEGRATION_GUIDE, MOCK_DATA_GUIDE, TEAM5_CHANGELOG

**Rationale:** `Ticket-Management/` mixed backend source code with mock data in one repo.
Separating them makes the project easier to navigate for new contributors.

---

## Known Remaining Issues

| Issue | Severity | Location |
|-------|----------|---------|
| Duplicate `ScanBadge` local definition | Low | `AttachmentPreview.tsx:30` — remove and import from `components/shared/ScanBadge` |
| Duplicate agent roster arrays | Low | `useMentions.ts` + `TicketSidePanel.tsx` — consolidate to one `mockAgents.ts` |
| ComposerModal header title stale after tab switch | Low | `ComposerModal.tsx` — title shows `initialMode` only; doesn't react to tab change |
| Table overflow clipping | Cosmetic | `ticket-list.scss` — change `overflow:hidden` to `overflow-x:auto` |
| Canned response dropdown no Escape key | Low | `ReplyComposer.tsx` |
| Assignee dropdown no Arrow key nav | Low | `TicketSidePanel.tsx` |
| Dead CSS selectors | Cosmetic | `.ticket-workspace__body/main/side` + `.tsp-action-btn` never rendered |
| Muted text contrast borderline | Cosmetic | `$text-secondary: #6b7280` at <12px |

---

## Architecture Decisions Preserved for Backend Integration

1. **`useTicketDetail` hook interface** — returns `{ data, status }` and accepts `ticketId`. Replacing the mock body with a real fetch requires no consumer changes.
2. **`Attachment.previewUrl`** — already used everywhere. Backend must return a signed URL in this field.
3. **Optimistic state pattern** — `localTicket` overrides the API-fetched ticket for instant UI updates. Error rollback is the only missing piece.
4. **`useDraftAutosave` is side-effect free** — the `onSave` callback is the only integration point. Swap the `console`/`setSavedAt` with a real fetch.
5. **Activity events are optimistically appended** — backend `GET /activities` will provide historical events; client-side appends handle the current session.
