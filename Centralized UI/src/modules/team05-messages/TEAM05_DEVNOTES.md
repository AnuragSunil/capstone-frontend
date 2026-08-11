# Team 05 — Messages Module: Developer Notes

> **Audience:** Anyone joining this module mid-sprint, reviewing the code, or extending it.
> **Covers:** Technologies used, file structure, how every file interacts, bugs encountered during build, decisions made post-initial-build, and the full backend integration map.

> **Last updated:** Sprint 2 — reflects all changes through the attachment interactivity, private-note visibility, activity audit, and mock-data enrichment sessions.

---

## 1. Technology Stack

### 1.1 React 19 (with TypeScript)

React is the UI library. Every visual piece is a **component** — a function that takes props and returns JSX (HTML-like syntax compiled by TypeScript).

```tsx
// A minimal React component
const Greeting: React.FC<{ name: string }> = ({ name }) => {
  return <h1>Hello, {name}</h1>;
};
```

**TypeScript** adds static types on top of JavaScript. The `.tsx` extension means "TypeScript + JSX". This catches mistakes at compile time instead of runtime — for example, trying to pass a `number` where a `string` is expected fails the build immediately.

**React 19** is used here. Key concepts you will see throughout this module:

| Concept | What it does | Where used |
|---|---|---|
| `useState` | Stores values that, when changed, cause the component to re-render | `ReplyComposer`, `MessagesHome`, `TicketSidePanel` |
| `useEffect` | Runs side effects (timers, subscriptions) after render | `useDraftAutosave` |
| `useRef` | Stores a mutable value that does NOT cause re-renders | `ReplyComposer` (textarea cursor, mention index) |
| `useCallback` | Memoises a function so it isn't re-created on every render | `useDraftAutosave`, `ReplyComposer` |
| `useMemo` | Memoises a computed value | `useMentions` |
| `key` prop | Forces React to fully unmount + remount a component | `ReplyComposer` outer wrapper |

---

### 1.2 React Router v7

Handles URL-based navigation. The app is a Single Page Application (SPA) — there is no full page reload. The URL changes and React swaps out which component is rendered.

```
URL: /messages           → MessagesHome renders
URL: /messages/TCK-10432 → TicketWorkspace renders (useParams reads 'TCK-10432')
```

**`useParams`** is used in `TicketWorkspace.tsx` to read the ticket ID directly from the URL segment.

```tsx
const { ticketId = 'TCK-10432' } = useParams();
//          ↑ fallback default if the param is missing
```

Routes are defined in `src/routes/AppRoutes.tsx` and driven by `src/config/navigation.config.ts` — you do not hardcode routes anywhere else.

---

### 1.3 Bootstrap 5 + React-Bootstrap

**Bootstrap 5** is a CSS utility framework. Instead of writing custom CSS for every layout decision, you add class names to HTML elements:

```html
<!-- Bootstrap utility classes -->
<div class="d-flex gap-3 align-items-center">
  <span class="badge bg-success">open</span>
</div>
```

Common Bootstrap patterns seen in this module:

| Class | Effect |
|---|---|
| `d-flex` | `display: flex` |
| `gap-2` | 8px gap between flex children |
| `col-12 col-lg-8` | Full width on mobile, 8/12 columns on large screens |
| `card`, `card-body`, `card-footer` | Bordered content box |
| `badge bg-success` | Small pill label |
| `btn btn-sm btn-primary` | Small primary button |
| `placeholder-glow` / `placeholder` | Skeleton loading animation |
| `list-unstyled` | Removes bullet points from `<ul>` |
| `position-relative` / `position-absolute` | CSS positioning helpers |

**React-Bootstrap** is Bootstrap wrapped as React components (`<Spinner>`, `<Offcanvas>`, `<Breadcrumb>` etc.) and is used in the shell/layout. Inside team05 components, raw Bootstrap class names are used directly for simplicity.

---

### 1.4 SCSS Modules

One file uses CSS Modules: `MessageBubble.module.scss`. The `.module.scss` suffix tells Vite to scope all class names locally to that file — so `.bubble` in that file does not clash with a `.bubble` class anywhere else in the app.

```tsx
// Import the module
import styles from './MessageBubble.module.scss';

// Use it — styles.bubble becomes something like "MessageBubble_bubble__xK2lp" at runtime
<div className={styles.bubble}>
```

CSS Modules with hyphenated names require bracket notation:
```tsx
// .bubble__note-badge in the SCSS file becomes:
styles['bubble__note-badge']   // ✅ correct
styles.bubble__note-badge      // ❌ invalid JS identifier
```

---

### 1.5 Vite

Vite is the build tool and dev server. Key things to know:

- `npm run dev` starts the hot-reload dev server at `localhost:5173`
- `npm run build` compiles everything to static files in `dist/`
- Vite handles `.scss`, `.tsx`, `.ts`, CSS Modules, and lazy imports automatically

---

### 1.6 LocalStorage (Browser API)

Used for draft autosave. `localStorage` is a simple key-value store in the browser that persists across page reloads but stays on the user's device.

```ts
localStorage.setItem('draft:TCK-10432:reply', 'Hello customer…');
localStorage.getItem('draft:TCK-10432:reply'); // → 'Hello customer…'
localStorage.removeItem('draft:TCK-10432:reply');
```

The key pattern used is `draft:<ticketId>:<mode>` — so reply and note drafts are stored separately, and different tickets never overwrite each other.

---

## 2. File Structure

```
src/modules/team05-messages/
│
├── types/
│   └── workspace.types.ts          ← All shared TypeScript types/interfaces
│
├── mocks/                          ← ALL replaced by real API calls at integration time
│   ├── mockTicket.ts               ← 1 TicketDetail (TCK-10432) → GET /tickets/:id
│   ├── mockMessages.ts             ← 3 messages (reply, private note, reply with attachment)
│   ├── mockActivities.ts           ← 7 events covering ALL 6 ActivityEventType values
│   └── mockAttachments.ts          ← 4 attachments: clean×2, pending×1, infected×1
│
├── hooks/
│   ├── useTicketDetail.ts          ← Simulates async ticket fetch → replace with real fetch
│   ├── useDraftAutosave.ts         ← Debounced localStorage save/load/clear
│   └── useMentions.ts              ← @mention query → user suggestions → replace with API
│
├── components/
│   ├── Composer/
│   │   ├── ModeTabs.tsx            ← Reply / Private Note tab switcher
│   │   ├── MentionPicker.tsx       ← Floating @mention dropdown
│   │   ├── AttachmentUploader.tsx  ← File picker + staged list with visibility toggle
│   │   └── ReplyComposer.tsx       ← Full composer: InnerComposer + outer key-wrapper
│   │
│   ├── ConversationTimeline/
│   │   ├── MessageBubble.tsx       ← One message; attachment chips are clickable buttons
│   │   ├── MessageBubble.module.scss ← Scoped styles: reply-left, reply-right, note-amber
│   │   └── ConversationTimeline.tsx  ← Filters private notes for viewerRole='customer'
│   │
│   ├── ActivityTimeline/
│   │   └── ActivityTimeline.tsx    ← Filterable audit log; scrollable at maxHeight 360px
│   │
│   ├── AttachmentPanel/
│   │   └── AttachmentPreview.tsx   ← File list + preview pane; focusedId drives selection
│   │
│   └── TicketSidePanel/
│       └── TicketSidePanel.tsx     ← Inline-editable status/priority/tags/custom fields
│
└── pages/
    ├── MessagesHome.tsx            ← /messages — hardcoded mock ID; owns all state
    └── TicketWorkspace.tsx         ← /messages/:ticketId — reads URL param; owns all state
```

---

## 3. How the Files Interact (Data Flow Diagram)

```
 Browser URL
     │
     ▼
AppRoutes.tsx  ──────────────────────────────────────────────┐
     │  (reads navigation.config.ts, lazy-loads pages)       │
     ▼                                                        │
MessagesHome.tsx  OR  TicketWorkspace.tsx                     │
     │                                                        │
     │  calls useTicketDetail(ticketId)                       │
     │      └── reads mockTicket.ts → returns TicketDetail    │
     │                                                        │
     │  owns useState for:                                    │
     │      messages[]         ← seeded from mockMessages.ts │
     │      activities[]       ← seeded from mockActivities  │
     │      attachments[]      ← seeded from mockAttachments │
     │      ticketOverrides{}  ← partial edits from SidePanel│
     │      focusedAttachmentId← set when bubble chip clicked │
     │                                                        │
     │  renders:                                              │
     │  ┌───────────────────────────┬──────────────────────┐ │
     │  │ LEFT COLUMN (col-lg-8)    │ RIGHT COLUMN (col-lg-4)││
     │  │                           │                       │ │
     │  │  ConversationTimeline     │  TicketSidePanel      │ │
     │  │    └── MessageBubble ×N  │    calls onUpdate()   │ │
     │  │        attachment chips   │    → ticketOverrides  │ │
     │  │        are <button>s that │                       │ │
     │  │        call onAttachment- │                       │ │
     │  │        Click(id)          │                       │ │
     │  │                           │                       │ │
     │  │  ReplyComposer            │                       │ │
     │  │    ├── ModeTabs           │                       │ │
     │  │    ├── MentionPicker      │                       │ │
     │  │    ├── AttachmentUploader │                       │ │
     │  │    └── calls onSend()     │                       │ │
     │  │        → appends message  │                       │ │
     │  │        → appends activity │                       │ │
     │  │        → merges attachmts │                       │ │
     │  │                           │                       │ │
     │  │  ActivityTimeline         │                       │ │
     │  │    (reads activities[])   │                       │ │
     │  │    scrollable at 360px    │                       │ │
     │  │                           │                       │ │
     │  │  AttachmentPreview        │                       │ │
     │  │    focusedId snaps panel  │                       │ │
     │  │    to clicked file        │                       │ │
     │  │    calls onVisibility/    │                       │ │
     │  │    onRemove → updates     │                       │ │
     │  │    attachments[]          │                       │ │
     │  └───────────────────────────┴──────────────────────┘ │
     └────────────────────────────────────────────────────────┘
```

**Key principle:** The pages own all state. Components receive data as props and report changes via callback props (`onSend`, `onUpdate`, `onRemove`, `onAttachmentClick`). Components never talk directly to each other — everything goes through the page.

---

## 4. Types — workspace.types.ts

This file is the single source of truth for all data shapes. Every component imports from here. This means if you rename a field, TypeScript will immediately flag every component that uses it.

```ts
// The main ticket object
interface TicketDetail {
  id: string;                          // "TCK-10432"
  subject: string;                     // "Unable to reset password via SSO"
  status: TicketStatus;                // 'open' | 'pending' | 'resolved' | 'closed'
  priority: TicketPriority;            // 'low' | 'medium' | 'high' | 'urgent'
  customer: { id; name; email };
  assignee: UserRef | null;            // null = unassigned
  sla: { dueAt: string; breached: boolean };
  tags: string[];
  customFields: Record<string, string>; // arbitrary key-value pairs
}
```

**`UserRef`** is used in many places (message author, assignee, activity actor, mention suggestions). It is intentionally minimal — just enough to display a name and initial.

**`Omit<Message, 'id' | 'createdAt' | 'status'>`** appears in `ReplyComposer`'s `onSend` prop type. This is a TypeScript utility that creates a new type with those 3 fields removed — because the page creates those fields, not the composer.

---

## 5. Hooks Deep Dive

### 5.1 useTicketDetail

```
useTicketDetail(ticketId)
  → { data: TicketDetail | null, status: 'loading' | 'success' | 'error' }
```

Simulates a 400ms network delay with `setTimeout`, then returns `mockTicket`. The delay triggers the loading skeleton in the pages. When you wire in a real API, replace the `setTimeout` block with a `fetch` call.

```ts
// The cleanup function cancels the timer if the component unmounts
// before the 400ms is up — prevents setState on an unmounted component
return () => { cancelled = true; clearTimeout(timer); };
```

---

### 5.2 useDraftAutosave

```
useDraftAutosave({ ticketId, mode, value, onSaveFailure })
  → { loadDraft, clearDraft }
```

**How debouncing works:** Instead of writing to localStorage on every single keystroke (which would be slow), a timer is set on each change. If another change arrives before the timer fires, the old timer is cancelled and a new one starts. After 1.5 seconds of no typing, the save happens.

```
User types "H"     → clearTimeout, setTimeout(1500ms)
User types "He"    → clearTimeout, setTimeout(1500ms)
User types "Hel"   → clearTimeout, setTimeout(1500ms)
... 1.5 seconds of silence ...
                   → localStorage.setItem("draft:TCK-10432:reply", "Hel")
```

**`useRef` for the timer:** The timer ID is stored in a `useRef`, not `useState`, because changing it should NOT trigger a re-render. Refs are "escape hatches" for values that need to persist across renders but aren't part of the visual output.

**`useCallback` for `loadDraft` and `clearDraft`:** These functions are wrapped in `useCallback` with `[ticketId, mode]` as dependencies. This means the function object stays the same reference between renders as long as those two values don't change — preventing unnecessary re-renders in components that receive these as props.

---

### 5.3 useMentions

```
useMentions(query)
  → { suggestions: UserRef[], open: boolean, setOpen }
```

`useMemo` recalculates `suggestions` only when `query` changes. If the component re-renders for an unrelated reason (e.g. `sendState` changes), the filter does not re-run — it returns the cached result.

```ts
const suggestions = useMemo(() => {
  if (!query) return [];
  return MOCK_USERS.filter(u => u.name.toLowerCase().includes(query.toLowerCase()));
}, [query]);  // ← only re-runs when query changes
```

---

## 6. ReplyComposer — The Two-Component Pattern

`ReplyComposer.tsx` contains **two components** in one file. This was necessary to work around a strict ESLint rule. Here's the full story:

### The Problem

When a user switches between "Reply" and "Private Note" tabs, the draft body in the textarea needs to reset (load from the relevant localStorage slot). The natural React way to do this is:

```ts
// NAIVE APPROACH — triggers "setState in effect" ESLint error
useEffect(() => {
  setBody(loadDraft());
}, [mode, ticketId]);
```

The project's custom ESLint rule `react-hooks/set-state-in-effect` **forbids** calling `setState` synchronously inside `useEffect`. This rule exists because setting state inside an effect causes an extra render cycle — the component renders once (showing stale body), the effect fires, state updates, then it renders again. For a text editor this can cause a visible flash.

### The Fix — React `key` Remount Pattern

The solution is to use React's built-in unmount/remount mechanism. When a component's `key` prop changes, React **destroys** the old component instance and creates a completely fresh one. All `useState` initializers run again from scratch.

```tsx
// OUTER wrapper — only holds mode state
const ReplyComposer: React.FC<ReplyComposerProps> = (props) => {
  const [mode, setMode] = useState<ComposerMode>('reply');
  const slotKey = `${props.ticketId}:${mode}`;  // e.g. "TCK-10432:reply"

  return (
    <InnerComposer
      key={slotKey}   // ← When this changes, InnerComposer is fully rebuilt
      {...props}
      mode={mode}
      onModeChange={setMode}
    />
  );
};

// INNER component — its useState runs fresh every time key changes
const InnerComposer: React.FC<InnerComposerProps> = ({ ticketId, mode, ... }) => {
  // This lazy initializer runs once on mount — reads the correct draft slot
  const [body, setBody] = useState<string>(() => readDraft(ticketId, mode));
  ...
};
```

**When mode changes:** `slotKey` becomes `"TCK-10432:note"`. React sees a new key → destroys the old `InnerComposer` → mounts a new one → `useState(() => readDraft(...))` reads the note draft from localStorage. No effect, no extra render, no flash.

---

## 7. Bugs and Errors Encountered

### Bug 1 — CSS Module Hyphenated Class Name

**File:** `MessageBubble.tsx`  
**Error:** TypeScript / runtime: `styles.bubble__note_badge` was `undefined`

**Root cause:** The SCSS file defined `.bubble__note-badge` (hyphenated). CSS Modules transform hyphenated names to camelCase, so `bubble__note-badge` becomes `bubble__noteBadge`. But even bracket notation `styles['bubble__note-badge']` works correctly.

```ts
// ❌ Wrong — underscore access doesn't match the transformed key
styles.bubble__note_badge

// ✅ Correct — bracket notation with the original hyphenated name
styles['bubble__note-badge']
```

**Fix:** Changed to bracket notation.

---

### Bug 2 — Duplicate `useState` Declaration

**File:** `ReplyComposer.tsx`  
**Error:** TypeScript: `Cannot redeclare block-scoped variable 'body'`

**Root cause:** During the refactor to fix Bug 3 (below), a new `const [body, setBody] = useState(...)` was added without removing the original `const [body, setBody] = useState('')` earlier in the same function scope.

**Fix:** Removed the original declaration, kept only the lazy-initializer version.

---

### Bug 3 — `setState` Called Inside `useEffect`

**File:** `ReplyComposer.tsx`  
**ESLint Rule:** `react-hooks/set-state-in-effect`  
**Error:**
```
Error: Calling setState synchronously within an effect can trigger cascading renders
```

**Root cause:** The original draft-restore logic used `useEffect(() => { setBody(loadDraft()); }, [mode])`. The custom ESLint rule forbids this because it causes double renders.

**Fix:** Replaced with the outer/inner component split + `key` remount pattern (see Section 6 above).

---

### Bug 4 — `ref.current` Accessed During Render

**File:** `ReplyComposer.tsx` (intermediate failed attempt)  
**ESLint Rule:** `react-hooks/refs`  
**Error:**
```
Error: Cannot access refs during render
```

**Root cause:** An attempted fix for Bug 3 used `useRef` to track the "previous slot" and compared it during render:

```ts
// ❌ ESLint forbids this — reading/writing ref.current during render
if (prevSlotRef.current !== slot) {
  prevSlotRef.current = slot;
  setBody(readDraft());
}
```

The rule exists because refs are not tracked by React's rendering system — reading them during render can produce inconsistent UI.

**Fix:** Abandoned this approach in favour of the `key` remount pattern (Section 6).

---

### Bug 5 — `no-unused-expressions` in ActivityTimeline

**File:** `ActivityTimeline.tsx`  
**ESLint Rule:** `@typescript-eslint/no-unused-expressions`  
**Error:**
```
Expected an assignment or function call and instead saw an expression
```

**Root cause:** A ternary expression was used as a statement (not assigned to anything):

```ts
// ❌ This is an expression used as a statement — ESLint flags it
next.has(id) ? next.delete(id) : next.add(id);
```

This works at runtime but ESLint flags it because ternaries are for choosing values, not for side effects.

**Fix:** Replaced with an explicit `if/else`:

```ts
// ✅ Clear intent, no lint error
if (next.has(id)) {
  next.delete(id);
} else {
  next.add(id);
}
```

---

### Bug 6 — Unused Variable `field` in TicketSidePanel

**File:** `TicketSidePanel.tsx`  
**ESLint Rule:** `@typescript-eslint/no-unused-vars`  
**Error:**
```
'field' is defined but never used
```

**Root cause:** `commitEdit` was declared with a `field: string` parameter that was never used in the body.

```ts
// ❌ Parameter declared but never read
const commitEdit = (field: string) => { setEditingField(null); };

// Called as:
commitEdit('status');
```

**Fix:** Removed the parameter since it served no purpose.

```ts
// ✅ No unused parameter
const commitEdit = () => { setEditingField(null); };
```

---

### Issue 7 — ActivityTimeline Not Scrollable

**Files:** `MessagesHome.tsx`, `TicketWorkspace.tsx`
**Symptom:** As events accumulate, the Activity card grows infinitely and pushes content down the page.

**Root cause:** The `card-body` wrapping `ActivityTimeline` had no height constraint, unlike the ConversationTimeline card which had `maxHeight: 480`.

**Fix:** Added `style={{ maxHeight: 360, overflowY: 'auto' }}` to both page wrappers. `maxHeight` (not `height`) is used so that when there are only 1-2 events, the card still collapses to fit — it only grows up to 360px and then scrolls.

---

### Bug 8 — Attachments Not Showing in Chat After Send

**File:** `ReplyComposer.tsx`
**Symptom:** Attaching a file and clicking Send showed the message in the timeline with no attachment chip.

**Root cause:** `handleSend` in `InnerComposer` had `attachments: []` hardcoded — the `staged` files were built but never passed to `onSend`.

```ts
// ❌ Before — staged files silently dropped
onSend({ ..., attachments: [] });

// ✅ After — staged StagedFile[] converted to Attachment[] shape
const attachments = staged.map((sf) => ({
  id: sf.id,
  fileName: sf.file.name,
  fileType: sf.file.type || 'application/octet-stream',
  size: sf.file.size,
  uploader: currentUser,
  uploadedAt: new Date().toISOString(),
  visibility: sf.visibility,
  scanStatus: 'pending' as const,
}));
onSend({ ..., attachments });
```

**Also fixed:** `canSend` previously required `body.trim().length > 0`, which blocked attachment-only sends. Changed to `body.trim().length > 0 || staged.length > 0`.

---

### Bug 9 — Attachment Chips in Chat Were Static (Not Clickable)

**File:** `MessageBubble.tsx`
**Symptom:** Attachment names appeared in messages but clicking them did nothing.

**Root cause:** The attachment list rendered a plain `<li>` with text — no button, no handler.

**Fix:** Each chip is now a `<button>` that calls `onAttachmentClick?(att.id)`. A small `↗` icon is shown when the handler is present. `onAttachmentClick` is threaded from the page → `ConversationTimeline` → `MessageBubble`.

When clicked, the page:
1. Sets `focusedAttachmentId` state
2. Calls `attachmentPanelRef.current.scrollIntoView()`
3. `AttachmentPreview` receives `focusedId` and derives `selected` from it (no `useEffect` — pure derived state to satisfy the `react-hooks/set-state-in-effect` rule)

---

### Bug 10 — Private Notes Visible to All Roles

**File:** `ConversationTimeline.tsx`
**Symptom:** Private notes were shown regardless of who was viewing the conversation.

**Root cause:** The component rendered all messages unconditionally. WRK-US-002 requires notes to be hidden from customers.

**Fix:** Added `viewerRole?: 'agent' | 'customer'` prop (defaults to `'agent'`). When `'customer'`, all `private_note` messages are filtered before render:

```ts
const visibleMessages =
  viewerRole === 'customer'
    ? messages.filter((m) => m.type !== 'private_note')
    : messages;
```

Agent workspace passes no prop (defaults to `'agent'` — sees everything). Customer portal passes `viewerRole="customer"`.

---

### Bug 11 — Sending a Message Never Updated the Activity Timeline

**Files:** `MessagesHome.tsx`, `TicketWorkspace.tsx`
**Symptom:** After sending a reply or note, the Activity Timeline stayed frozen showing only the initial mock events.

**Root cause:** Both pages used `mockActivities` (a static import constant) directly as the `events` prop — changes to it did nothing because it's not state. Also, `handleSend` never wrote a new activity event.

**Fix (two parts):**

1. `mockActivities` is now seeded into `useState`, not passed as a constant:
```ts
// ❌ Before — static, never updates
<ActivityTimeline events={mockActivities} />

// ✅ After — reactive state
const [activities, setActivities] = useState<ActivityEvent[]>(mockActivities);
<ActivityTimeline events={activities} />
```

2. `handleSend` now appends an optimistic `ActivityEvent` every time a message is sent:
```ts
const eventType: ActivityEventType =
  partial.type === 'private_note' ? 'note' : 'reply';
const auditEvent: ActivityEvent = {
  id: `act-local-${Date.now()}`,
  type: eventType,
  actor: CURRENT_USER,
  timestamp: now,
  correlationId: `corr-local-${Date.now()}`,
};
setActivities((prev) => [...prev, auditEvent]);
```

This satisfies WRK-US-001/WRK-US-005: "activity is audited". The `TODO` comment marks it for removal once the server pushes real `ActivityEvent`s.

---

### Bug 12 — Newly Sent Attachments Missing from the Attachment Panel

**Files:** `MessagesHome.tsx`, `TicketWorkspace.tsx`
**Symptom:** Sending a message with an attached file added it to the conversation bubble, but the Attachment Preview & Management panel below didn't show it.

**Root cause:** The attachment panel's `attachments` state was seeded only from `mockAttachments` and never updated when a new message with attachments was sent.

**Fix:** `handleSend` now merges attachment objects from the new message into the `attachments` state (deduped by ID):
```ts
if (newMsg.attachments.length > 0) {
  setAttachments((prev) => {
    const existingIds = new Set(prev.map((a) => a.id));
    const fresh = newMsg.attachments.filter((a) => !existingIds.has(a.id));
    return [...prev, ...fresh];
  });
}
```

---

### Bug 13 — `commitEdit()` Called With a Spurious String Argument

**File:** `TicketSidePanel.tsx`
**Error:** TypeScript pass (no error — extra args are silently ignored in JS), but semantically wrong and a latent source of confusion.

**Root cause:** `commitEdit` was declared as `() => void` (no parameters) but was called as `commitEdit('status')` and `commitEdit('priority')` at two onBlur sites. The string arg was never used.

**Fix:** Removed the argument from both call sites:
```ts
// ❌ Before — spurious argument
commitEdit('status');
commitEdit('priority');

// ✅ After — matches the actual signature
commitEdit();
```

---

### Fix 14 — Assign and Resolve Header Buttons Were Dead (No Action)

**Files:** `MessagesHome.tsx`, `TicketWorkspace.tsx`
**Symptom:** Both Assign and Resolve buttons in the header rendered but had no `onClick`. Clicking them did nothing.

**Fix (Resolve):**
`handleResolve` was added to both pages. It:
1. Sets `ticketOverrides.status = 'resolved'` (optimistic)
2. Appends a `field_change` `ActivityEvent` to `activities[]` so the timeline records the transition
3. Is passed as `onResolve` to `ReplyComposer` so the "Send & Resolve" checkbox can also trigger it

The Resolve button is now disabled when `status === 'resolved'` or `'closed'`, and its label changes to "Resolved" when already resolved.

**Fix (Assign):**
`showAssignModal` state was added. Clicking Assign opens a modal stub. The modal body explains that the agent-picker is not yet connected and shows the target API (`POST /tickets/:id/assign`). The modal is fully accessible (`role="dialog"`, `aria-modal`, `aria-label`, close button).

TODO: Replace modal body with real agent list from `GET /agents?available=true`.

---

### Fix 15 — Send-and-Resolve Was Missing From Composer (SCR-5.2)

**File:** `ReplyComposer.tsx`
**Symptom:** The spec (SCR-5.2) requires a "send-and-transition option" in the composer. There was no such control.

**Fix:** Added `sendAndResolve` boolean state inside `InnerComposer`. A checkbox labelled "Resolve ticket after sending" appears below the draft status indicator in Reply mode only (not in Private Note mode). When checked:
- The send button label changes to "Send & Resolve" (with a `bi-send-check` icon)
- After a successful send, `onResolve?.()` is called — which triggers `handleResolve` in the parent page
- A `TODO` comment marks the spot where a real `POST /tickets/:id/transition` call goes

---

### Fix 16 — Closed Ticket Had No Visible Banner (SCR-5.1)

**File:** `ReplyComposer.tsx`
**Symptom:** When `status === 'closed'`, the `disabled` prop was passed to `ReplyComposer` and the textarea was greyed out — but there was no explanation visible to the agent. Spec SCR-5.1 requires a "closed ticket" validation/UI state.

**Fix:** `InnerComposer` now returns a dedicated banner card when `disabled === true`:

```tsx
if (disabled) {
  return (
    <div className="card border border-secondary rounded-3 bg-light" aria-disabled="true">
      <div className="card-body py-3 px-4 text-center text-muted">
        <i className="bi bi-lock-fill display-6 d-block mb-2" />
        <p className="mb-0 small fw-semibold">This ticket is closed</p>
        <p className="mb-0 small">Reopen the ticket to send a reply or add a note.</p>
      </div>
    </div>
  );
}
```

Because the banner returns early, `canSend` and the textarea `disabled` prop no longer need `&& !disabled` — those conditions were removed for clarity.

---

### Fix 17 — Copy Event ID Button Missing From Activity Timeline (SCR-5.3)

**File:** `ActivityTimeline.tsx`
**Symptom:** The spec (SCR-5.3 primary actions) required a "copy event ID" action. The correlation ID was displayed but there was no copy button.

**Fix:**
- Added a `copyToClipboard(text, onCopied)` helper using `navigator.clipboard.writeText`
- Added `copiedIds: Set<string>` state to track which IDs were just copied
- In the expanded row, a `<button>` appears next to the correlation ID:
  - Default label: `📋 Copy`
  - After copying: switches to `✓ Copied!` for 1.8 seconds, then resets
- Fully keyboard-accessible (`aria-label="Copy correlation ID to clipboard"`)

---

### Fix 18 — Mobile Sticky Side Panel

**Files:** `MessagesHome.tsx`, `TicketWorkspace.tsx`
**Symptom:** `position: sticky` on the side panel worked on desktop but caused the panel to overlap or mis-position on mobile widths where the columns stack.

**Fix:** No CSS change needed — Bootstrap's `.col-12 .col-lg-4` layout already stacks the panel below the main content on < lg screens. The sticky behaviour is visually harmless when stacked but was the source of extra height consumption. Also removed `h-100` from the card in `TicketWorkspace` which was forcing full viewport height unnecessarily.

---

## 8. Component Interaction Reference

### How a new message appears after clicking "Send Reply"

```
1. User types in <textarea> inside InnerComposer
       handleChange() → setBody(val)

2. User clicks "Send Reply"
       handleSend() fires (inside InnerComposer)
           setSendState('sending')
           staged[] → converted to Attachment[] (Bug 8 fix)
           await 600ms delay (simulated network)
           calls props.onSend({ ticketId, type:'reply', body, attachments, ... })

3. onSend = handleSend in MessagesHome / TicketWorkspace:
       const now = new Date().toISOString()
       const newMsg = { ...partial, id: 'msg-123', createdAt: now, status: 'sent' }
       setMessages(prev => [...prev, newMsg])         ← conversation updates
       setActivities(prev => [...prev, auditEvent])   ← activity log updates (Bug 11 fix)
       if attachments: setAttachments(merge)           ← panel updates (Bug 12 fix)

4. All three state updates trigger re-renders:
       ConversationTimeline shows the new bubble
       ActivityTimeline shows a new Reply/Note event
       AttachmentPreview shows any new files
```

---

### How draft autosave works end-to-end

```
1. User types "Hello" in InnerComposer textarea
       handleChange() → setBody('Hello')
       InnerComposer re-renders with new body value

2. useDraftAutosave receives updated value='Hello'
       useEffect fires (because value changed)
       clearTimeout(previous timer) — cancels any pending save
       setTimeout(1500ms) — schedules new save

3. 1.5 seconds of no typing...
       Timer fires:
       localStorage.setItem('draft:TCK-10432:reply', 'Hello')

4. User clicks "Send Reply"
       handleSend() succeeds
       clearDraft() → localStorage.removeItem('draft:TCK-10432:reply')
       setBody('')

5. User closes browser tab and reopens
       ReplyComposer mounts fresh
       InnerComposer: useState(() => readDraft('TCK-10432', 'reply'))
       readDraft reads localStorage → returns '' (because it was cleared)
       Body starts empty ✅

---- Scenario: user switches to Private Note tab instead ----

4b. User clicks "Private Note" tab
       ReplyComposer outer: setMode('note')
       slotKey changes from 'TCK-10432:reply' to 'TCK-10432:note'
       React sees new key → unmounts InnerComposer (reply) → mounts InnerComposer (note)
       useState(() => readDraft('TCK-10432', 'note')) → returns '' (no note draft yet)

5b. User switches back to Reply tab
       slotKey changes to 'TCK-10432:reply'
       New InnerComposer mounts
       useState(() => readDraft('TCK-10432', 'reply')) → returns 'Hello'
       The reply draft is restored ✅
```

---

### How @mention autocomplete works

```
1. User types "@D" in the textarea
       handleChange() fires
       cursor position = 2
       textBefore = '@D'
       atMatch = ['@D', 'D']  ← regex /@(\w*)$/ matches
       mentionCursorRef.current = 0  ← index of '@' in body string
       setMentionQuery('D')

2. useMentions('D') runs
       useMemo recomputes:
       MOCK_USERS.filter(u => u.name.toLowerCase().includes('d'))
       → [{ id:'agent-12', name:'Divya Menon' }]
       suggestions = [Divya Menon]

3. MentionPicker renders with suggestions=[Divya Menon]
       Shows dropdown button for Divya Menon

4. User clicks "Divya Menon" (onMouseDown to prevent textarea blur)
       handleMentionSelect({ id:'agent-12', name:'Divya Menon' }) fires
       atIdx = 0  (where '@' was)
       before = ''  (text before '@')
       after = ''   (text after cursor)
       inserted = '@Divya Menon '
       next = '' + '@Divya Menon ' + '' = '@Divya Menon '
       setBody('@Divya Menon ')
       setMentionQuery('')  ← closes the dropdown
       mentionCursorRef.current = -1

5. requestAnimationFrame moves cursor to after '@Divya Menon '
       textareaRef.current.setSelectionRange(13, 13)
```

---

## 9. Mock Data Reference

All four mock files are fully commented explaining what each entry exercises. Current state:

| Mock file | Entries | Purpose |
|---|---|---|
| `mockTicket.ts` | 1 ticket | Status=open, priority=high, SLA not breached, 2 custom fields |
| `mockMessages.ts` | 3 messages | msg-1 (customer reply + att-1 chip), msg-2 (private note with @mention), msg-3 (agent reply) |
| `mockActivities.ts` | 7 events | Covers all 6 `ActivityEventType` values: `assignment`, `field_change`, `reply`, `sla_event`, `note`, `automation`. Filter chips in the timeline show all types. |
| `mockAttachments.ts` | 4 attachments | att-1 public/clean (image), att-2 private/clean (log), att-3 public/pending (zip), att-4 public/infected (exe — download blocked) |

---

## 10. Replacing Mock Data with Real APIs

Every mock and every handler in both pages is annotated with a `// TODO [...]` comment. Here is the complete swap-out plan:

| What to replace | File | API call | Team dependency |
|---|---|---|---|
| `mockTicket` in `useTicketDetail` | `hooks/useTicketDetail.ts` | `GET /tickets/:id` | Team 1 (auth token) |
| `mockMessages` initial state | pages | `GET /tickets/:id/replies` | — |
| `handleSend` 600ms delay | pages | `POST /tickets/:id/replies` or `/private-notes` | Team 7 (mention notifications) |
| `mockActivities` initial state | pages | `GET /tickets/:id/activities` | Team 6 (automation events via WebSocket) |
| `mockAttachments` initial state | pages | `GET /attachments?ticketId=:id` | — |
| visibility toggle in `handleVisibilityChange` | pages | `PATCH /attachments/:id { visibility }` | — |
| remove in `handleRemoveAttachment` | pages | `DELETE /attachments/:id` | — |
| `MOCK_USERS` in `useMentions` | `hooks/useMentions.ts` | `GET /users?search=:query&active=true` | Team 1 (tenantId) |
| `TicketSidePanel.onUpdate` | pages | `PATCH /tickets/:id` | — |
| Assign button | pages | `POST /tickets/:id/assign { agentId }` | Team 2 (agent picker) |
| Resolve button | pages | `POST /tickets/:id/transition { status: 'resolved' }` | Team 6 (workflow) |
| `CURRENT_USER` constant | pages | `useCurrentUser()` hook | Team 1 (auth context) |
| Draft save in `useDraftAutosave` | `hooks/useDraftAutosave.ts` | `PUT /tickets/:id/draft` | — |
| `viewerRole` on `ConversationTimeline` | pages | Pass `"customer"` in portal view | Team 2 (customers portal) |

---

## 11. Accessibility (a11y) Decisions

Every interactive element in this module has explicit accessibility attributes. These are required by the IBM design standards.

| Pattern | Example in code |
|---|---|
| `aria-label` on icon-only buttons | `<button aria-label="Attach files">` |
| `aria-hidden="true"` on decorative icons | `<i class="bi bi-reply" aria-hidden="true">` |
| `role="tablist"` + `aria-selected` on mode tabs | `ModeTabs.tsx` |
| `role="alert"` on error messages | Error banners in `ReplyComposer` |
| `aria-live="polite"` on status updates | Draft auto-saved indicator |
| `aria-busy` on loading states | Send button while sending |
| `<time datetime="...">` for timestamps | `MessageBubble`, `ActivityTimeline` |
| `aria-label` on `<section>` landmarks | Every major section |
| Keyboard support on clickable divs | `onKeyDown` with Enter/Space in `TicketSidePanel` |
| Attachment chip `aria-label` | `"Attachment: filename — click to preview"` in `MessageBubble` |
| `viewerRole` filter | Private notes never reach the DOM for customer viewers (WRK-US-002) |

---

## 12. User Story Acceptance Criteria Status

| Story | Criteria | Status with mock data |
|---|---|---|
| **WRK-US-001** | Reply added chronologically | ✅ `setMessages` appends; timeline re-renders in order |
| **WRK-US-001** | Customer notified through configured channel | ⏳ TODO — requires real send API + Team 7 notification |
| **WRK-US-001** | Send status visible | ✅ Spinner during 'sending', error banner on failure |
| **WRK-US-001** | Activity audited | ✅ Optimistic `ActivityEvent` appended to `activities[]` on send |
| **WRK-US-001** | Transition after send (send-and-resolve) | ✅ Checkbox in composer; calls `handleResolve` on success |
| **WRK-US-001** | Closed ticket state | ✅ Banner shown in place of composer when `status === 'closed'` |
| **WRK-US-002** | Distinct visual treatment for private notes | ✅ Amber dashed border, lock badge, yellow header |
| **WRK-US-002** | Never appears in portal/email | ✅ `viewerRole="customer"` filters all `private_note` messages |
| **WRK-US-002** | Mentions trigger internal notifications | ⏳ TODO — `mentions[]` array is populated; Team 7 consumes it |
| **WRK-US-003** | Mention autocomplete respects tenant/users | ⏳ Mock user list; real: `GET /users?search=:q&active=true` |
| **WRK-US-003** | Mentioned user notified | ⏳ TODO — Team 7 dependency |
| **WRK-US-003** | Invalid/inactive user not selectable | ⏳ Mock has only valid users; enforce at API level |
| **WRK-US-004** | Draft auto-saved | ✅ localStorage debounced 1.5s; "Draft auto-saved" indicator shown |
| **WRK-US-004** | Reopening ticket restores draft | ✅ `useState(() => readDraft(...))` on mount |
| **WRK-US-004** | Sent reply clears draft | ✅ `clearDraft()` called in `handleSend` after success |
| **WRK-US-004** | Save failure shown | ✅ `onSaveFailure` sets `autosaveError` → red alert banner |
| **WRK-US-005** | All event types appear in order | ✅ 7 mock events cover all 6 types; new sends append |
| **WRK-US-005** | Events can be filtered | ✅ Filter chips by `ActivityEventType` |
| **WRK-US-005** | Copy correlation/event ID | ✅ Copy button in expanded row; "Copied!" feedback for 1.8s |
| **WRK-US-005** | Resolve action creates activity event | ✅ `handleResolve` appends `field_change` event to timeline |
| **WRK-US-006** | Supported files preview | ✅ Image placeholder shown; infected file blocked |
| **WRK-US-006** | Visibility public/private toggle | ✅ Toggle in panel and in staged uploader chips |
| **WRK-US-006** | Scan status appears | ✅ All 3 states: clean (green), pending (amber), infected (red) |
| **WRK-US-006** | Restricted files cannot be downloaded | ✅ Download button hidden when `scanStatus === 'infected'` |

---

*Last updated: Sprint 2 — Team 05 (post fix sessions: commitEdit arg, copy event ID, closed banner, send-and-resolve, Assign/Resolve wiring, mobile side panel)*
