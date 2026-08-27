// api/apiClient.ts
//
// ═══════════════════════════════════════════════════════════════════════════
// TEAM 5 — Backend API client
// ═══════════════════════════════════════════════════════════════════════════
//
// PURPOSE:
//   Typed fetch wrapper that adds the JWT Authorization header, handles
//   non-200 responses, and provides a single place to change the base URL
//   when swapping from mock data to the live Express backend.
//
// HOW TO ENABLE:
//   1. Start the Express backend:   cd Backend && npm run dev
//   2. Set VITE_API_BASE in Centralized UI/.env.local:
//        VITE_API_BASE=http://localhost:5000/api
//   3. Set VITE_AUTH_TOKEN in the same file (or implement proper JWT auth):
//        VITE_AUTH_TOKEN=<token from Backend/src/scripts/generate-token.ts>
//   4. In each hook (useTicketDetail, etc.) replace the mock setTimeout with
//      the corresponding typed function exported from this file.
//
// CORS NOTE:
//   The backend's app.ts currently allows only http://localhost:3000.
//   Add http://localhost:5173 (Vite dev server) to the CORS allowlist before
//   making real calls:
//     cors({ origin: ['http://localhost:3000', 'http://localhost:5173'] })
//
// AUTHENTICATION:
//   JWT payload shape: { userId: string; tenantId: string; role: string }
//   The token is stored in localStorage under the key 'auth_token'.
//   The getToken() helper reads it — swap for your auth context/store when
//   the shell team implements SSO/OpenID Connect.
//
// ───────────────────────────────────────────────────────────────────────────

const API_BASE =
  (import.meta as unknown as { env: Record<string, string> }).env.VITE_API_BASE ??
  'http://localhost:5000/api';

// ── Auth token retrieval ───────────────────────────────────────────────────
// Replace this with your auth context once the shell provides it.
function getToken(): string {
  const envToken = (import.meta as unknown as { env: Record<string, string> }).env.VITE_AUTH_TOKEN;
  if (envToken) return envToken;
  return localStorage.getItem('auth_token') ?? '';
}

// ── Typed error class ─────────────────────────────────────────────────────
export class ApiError extends Error {
  readonly status: number;
  readonly body: unknown;

  constructor(status: number, body: unknown, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.body = body;
  }
}

// ── API envelope shape ────────────────────────────────────────────────────
// Every backend response is wrapped by successResponse() in apiResponse.ts:
//   { success: boolean; message: string; data: T }
// The helpers below always unwrap .data before returning to callers.
interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
}

// ── Core request helper ───────────────────────────────────────────────────
async function request<T>(
  method: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE',
  path: string,
  body?: unknown
): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (!res.ok) {
    let errorBody: unknown;
    try { errorBody = await res.json(); } catch { errorBody = null; }
    throw new ApiError(res.status, errorBody, `${method} ${path} → ${res.status}`);
  }

  // 204 No Content — return empty object cast to T
  if (res.status === 204) return {} as T;
  return res.json() as Promise<T>;
}

// ═══════════════════════════════════════════════════════════════════════════
// TYPED API FUNCTIONS
// Each function maps directly to a backend endpoint.
// See docs/BACKEND_INTEGRATION_GUIDE.md for full DTO reference.
// ═══════════════════════════════════════════════════════════════════════════

// ── Tickets ────────────────────────────────────────────────────────────────

/**
 * GET /tickets
 *
 * Returns a paginated list of ticket summaries for the current tenant.
 */
export async function fetchTicketList(params: {
  status?: string;
  priority?: string;
  page?: number;
  limit?: number;
} = {}): Promise<{ items: RawTicket[]; total: number; page: number; pages: number }> {
  const qs = new URLSearchParams();
  if (params.status)            qs.set('status',   params.status);
  if (params.priority)          qs.set('priority', params.priority);
  if (params.page !== undefined) qs.set('page',    String(params.page));
  if (params.limit !== undefined) qs.set('limit',  String(params.limit));
  const query = qs.toString() ? `?${qs.toString()}` : '';
  const res = await request<ApiEnvelope<{ items: RawTicket[]; total: number; page: number; pages: number }>>(
    'GET', `/tickets${query}`
  );
  return res.data;
}

/**
 * GET /tickets/:id
 *
 * Returns the raw backend TicketDocument — pass through adaptTicket() before
 * putting it in component state.
 */
export async function fetchTicket(ticketId: string): Promise<RawTicket> {
  const res = await request<ApiEnvelope<RawTicket>>('GET', `/tickets/${ticketId}`);
  return res.data;
}

/**
 * PATCH /tickets/:id
 *
 * Updates status, priority, assigneeId, tags, or customFields.
 * Returns the updated ticket document.
 */
export async function updateTicket(
  ticketId: string,
  changes: Partial<RawTicketUpdate>
): Promise<RawTicket> {
  const res = await request<ApiEnvelope<RawTicket>>('PATCH', `/tickets/${ticketId}`, changes);
  return res.data;
}

// ── Messages ───────────────────────────────────────────────────────────────

/**
 * GET /tickets/:id/messages
 *
 * Returns all TicketMessage documents for the ticket, newest first.
 */
export async function fetchMessages(ticketId: string): Promise<RawMessage[]> {
  // Backend returns envelope → data → { items, total, page, limit, pages }
  const res = await request<ApiEnvelope<{ items: RawMessage[] }>>('GET', `/tickets/${ticketId}/messages`);
  return res.data.items;
}

/**
 * POST /tickets/:id/messages
 *
 * Creates a new reply or private note.
 * Backend model: TicketMessage (NOT the legacy Reply model).
 */
export async function createMessage(
  ticketId: string,
  payload: RawMessageCreate
): Promise<RawMessage> {
  const res = await request<ApiEnvelope<RawMessage>>('POST', `/tickets/${ticketId}/messages`, payload);
  return res.data;
}

/**
 * DELETE /messages/:messageId
 *
 * Soft-deletes a message. Only the original author or an admin can delete.
 */
export async function deleteMessage(messageId: string): Promise<void> {
  await request<void>('DELETE', `/messages/${messageId}`);
}

// ── Activities ─────────────────────────────────────────────────────────────

/**
 * GET /tickets/:id/activities
 *
 * Returns all TicketActivity audit log entries for the ticket.
 */
export async function fetchActivities(ticketId: string): Promise<RawActivity[]> {
  // Backend returns envelope → data → { items, total, page, limit, pages }
  const res = await request<ApiEnvelope<{ items: RawActivity[] }>>('GET', `/tickets/${ticketId}/activities`);
  return res.data.items;
}

// ── Attachments ────────────────────────────────────────────────────────────

/**
 * GET /tickets/:id/attachments
 *
 * Returns all Attachment documents linked to the ticket.
 */
export async function fetchAttachments(ticketId: string): Promise<RawAttachment[]> {
  // Attachment list endpoint returns array directly inside envelope.data
  const res = await request<ApiEnvelope<RawAttachment[]>>('GET', `/attachments/tickets/${ticketId}`);
  return res.data;
}

/**
 * DELETE /attachments/:attachmentId
 *
 * Removes an attachment record. Does NOT delete the file from storage —
 * storage cleanup is handled server-side via a background job.
 */
export async function deleteAttachment(attachmentId: string): Promise<void> {
  await request<void>('DELETE', `/attachments/${attachmentId}`);
}

/**
 * POST /attachments/upload  (multipart/form-data)
 *
 * Uploads a file to the backend. Accepts the file plus ticketId (required),
 * messageId (optional), and visibility (optional).
 * Returns the created RawAttachment document.
 */
export async function uploadAttachment(
  file: File,
  ticketId: string,
  options: { messageId?: string; visibility?: 'PUBLIC' | 'INTERNAL' } = {}
): Promise<RawAttachment> {
  const token = getToken();
  const form = new FormData();
  form.append('file', file);
  form.append('ticketId', ticketId);
  if (options.messageId)  form.append('messageId',  options.messageId);
  if (options.visibility) form.append('visibility', options.visibility);

  const res = await fetch(`${API_BASE}/attachments/upload`, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: form,
  });

  if (!res.ok) {
    let errorBody: unknown;
    try { errorBody = await res.json(); } catch { errorBody = null; }
    throw new ApiError(res.status, errorBody, `POST /attachments/upload → ${res.status}`);
  }

  const envelope = await res.json() as ApiEnvelope<RawAttachment>;
  return envelope.data;
}

// ── Drafts ─────────────────────────────────────────────────────────────────

/**
 * GET /tickets/:id/draft
 *
 * Returns the current agent's draft for the ticket, or null when none exists.
 * Backend always returns 200 — data is null when no draft is saved yet.
 */
export async function fetchDraft(ticketId: string): Promise<RawDraft | null> {
  const res = await request<ApiEnvelope<RawDraft | null>>('GET', `/tickets/${ticketId}/draft`);
  return res.data;
}

/**
 * PUT /tickets/:id/draft
 *
 * Creates or replaces the draft. Called by useDraftAutosave after debounce.
 * Adapts frontend messageType ('INTERNAL_NOTE') to backend DraftMode ('PRIVATE_NOTE').
 */
export async function saveDraft(
  ticketId: string,
  payload: { bodyText: string; messageType: 'REPLY' | 'INTERNAL_NOTE' }
): Promise<void> {
  // Backend DraftMode enum uses "PRIVATE_NOTE", not "INTERNAL_NOTE"
  const backendMode = payload.messageType === 'INTERNAL_NOTE' ? 'PRIVATE_NOTE' : 'REPLY';
  await request<void>('PUT', `/tickets/${ticketId}/draft`, {
    bodyText: payload.bodyText,
    mode: backendMode,
  });
}

/**
 * DELETE /tickets/:id/draft
 *
 * Removes the draft after a message is sent.
 */
export async function deleteDraft(ticketId: string): Promise<void> {
  await request<void>('DELETE', `/tickets/${ticketId}/draft`);
}

// ── Users ──────────────────────────────────────────────────────────────────

/**
 * GET /users?q=<query>
 *
 * Returns agents whose name or email matches the query string.
 * Used by the @mention picker and the assignee search dropdown.
 */
export async function fetchUsers(query: string): Promise<RawUserRef[]> {
  const qs = query.trim() ? `?q=${encodeURIComponent(query.trim())}` : '';
  const res = await request<ApiEnvelope<RawUserRef[]>>('GET', `/users${qs}`);
  return res.data;
}

// ── Watchers (follow/unfollow) ─────────────────────────────────────────────

/**
 * POST /tickets/:id/watchers
 *
 * Subscribes the current user to ticket notifications.
 */
export async function followTicket(ticketId: string): Promise<void> {
  await request<void>('POST', `/tickets/${ticketId}/watchers`);
}

/**
 * DELETE /tickets/:id/watchers/:userId
 *
 * Unsubscribes the given user from ticket notifications.
 * The watcher DELETE route requires the userId path segment.
 */
export async function unfollowTicket(ticketId: string, userId: string): Promise<void> {
  await request<void>('DELETE', `/tickets/${ticketId}/watchers/${userId}`);
}

// ═══════════════════════════════════════════════════════════════════════════
// RAW BACKEND DTO TYPES
// These mirror the shapes returned by the Express backend.
// They differ from the FE workspace.types.ts — use adapters.ts to bridge.
// ═══════════════════════════════════════════════════════════════════════════

export interface RawTicket {
  _id: string;
  ticketId: string;      // e.g. "TCK-10432" — not present in current schema; falls back to _id
  subject: string;
  status: 'OPEN' | 'IN_PROGRESS' | 'PENDING_CUSTOMER' | 'RESOLVED' | 'CLOSED';
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  channel: 'EMAIL' | 'CHAT' | 'PHONE' | 'PORTAL';
  // May be a bare ObjectId string OR a populated sub-document after .populate()
  assigneeId: string | { _id: string; name?: string; firstName?: string; lastName?: string } | null;
  customerId:  string | { _id: string; name?: string; firstName?: string; lastName?: string; email?: string };
  categoryId?: string;                 // ObjectId ref
  tags: string[];
  // Actual backend shape: array of {key, value} objects (ICustomField[])
  customFields: Array<{ key: string; value: unknown }>;
  // Actual backend SLA field names from ITicketSLA / ticket.model.ts
  sla: {
    resolutionDue?: string;
    resolutionBreached: boolean;
    firstResponseDue?: string;
    firstResponseBreached: boolean;
  };
  createdAt: string;
  updatedAt: string;
}

export interface RawTicketUpdate {
  status?: RawTicket['status'];
  priority?: RawTicket['priority'];
  assigneeId?: string | null;
  tags?: string[];
  customFields?: Record<string, string>;
}

export interface RawMessage {
  _id: string;
  ticketId: string;
  // All values the backend Mongoose model actually stores (MessageType enum).
  // Frontend-only aliases ('REPLY', 'INTERNAL_NOTE') are also included so that
  // any locally-optimistic messages typed against this interface compile cleanly.
  messageType:
    | 'AGENT_REPLY' | 'PRIVATE_NOTE' | 'CUSTOMER_MESSAGE'
    | 'FORWARDED_MESSAGE' | 'SYSTEM_MESSAGE'
    | 'REPLY' | 'INTERNAL_NOTE';          // frontend aliases — never stored in DB
  bodyText: string;
  senderUserId: string | { _id: string; name?: string; firstName?: string; lastName?: string };
  attachmentIds: string[];
  mentionedUserIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface RawMessageCreate {
  // Frontend-only aliases; controller maps these to backend enum values.
  messageType: 'REPLY' | 'INTERNAL_NOTE';
  bodyText: string;
  mentionedUserIds?: string[];
}

export interface RawActivity {
  _id: string;
  ticketId: string;
  // All eventType values from ticketActivity.model.ts ActivityEventType union
  eventType:
    | 'REPLY_ADDED' | 'PRIVATE_NOTE_ADDED' | 'REPLY_UPDATED' | 'REPLY_DELETED'
    | 'ATTACHMENT_UPLOADED' | 'ATTACHMENT_VISIBILITY_CHANGED'
    | 'STATUS_CHANGED' | 'ASSIGNMENT_CHANGED' | 'PRIORITY_CHANGED' | 'FIELD_CHANGED'
    | 'SLA_UPDATED' | 'SLA_BREACHED' | 'AUTOMATION_TRIGGERED'
    | 'WATCHER_ADDED' | 'WATCHER_REMOVED'
    | 'TICKET_CREATED' | 'TICKET_RESOLVED' | 'TICKET_REOPENED'
    // legacy / extra keys present in existing code
    | 'ASSIGNED' | 'UNASSIGNED' | 'NOTE_ADDED'
    | 'ATTACHMENT_ADDED' | 'ATTACHMENT_REMOVED' | 'TAG_ADDED' | 'TAG_REMOVED'
    | 'FIELD_UPDATED' | 'SLA_BREACHED' | 'SLA_UPDATED' | 'MERGED' | 'SPLIT'
    | 'AUTOMATION_APPLIED';
  actorUserId: string | { _id: string; name?: string };
  changes: Array<{ field: string; oldValue?: string; newValue?: string }>;
  correlationId: string;
  createdAt: string;
}

export interface RawAttachment {
  _id: string;
  ticketId: string;
  fileName: string;
  mimeType: string;
  size: number;
  storageKey: string;          // path in blob storage — use to generate download URL
  // Actual model field name is uploadedByUserId (see attachment.model.ts).
  // May also be populated as a sub-document if .populate() is added later.
  uploadedByUserId: string | { _id: string; name?: string } | null;
  visibility: 'PUBLIC' | 'INTERNAL';
  scanStatus: 'PENDING' | 'SAFE' | 'INFECTED' | 'FAILED';
  createdAt: string;
}

export interface RawDraft {
  _id: string;
  ticketId: string;
  userId: string;              // actual field name in TicketDraftModel
  bodyText?: string;           // optional in schema
  // Backend DraftMode: "REPLY" | "PRIVATE_NOTE" (stored as `mode`, not `messageType`)
  mode: 'REPLY' | 'PRIVATE_NOTE';
  updatedAt: string;
}

export interface RawUserRef {
  id: string;
  name: string;
  email: string;
  role: string;
}
