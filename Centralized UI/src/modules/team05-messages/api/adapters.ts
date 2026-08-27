// api/adapters.ts
//
// ═══════════════════════════════════════════════════════════════════════════
// TEAM 5 — Backend ↔ Frontend field adapters
// ═══════════════════════════════════════════════════════════════════════════
//
// PURPOSE:
//   The Express backend uses different field names, value casing, and ref
//   shapes from what the React components expect. These pure adapter functions
//   convert each raw backend DTO into a typed FE model WITHOUT modifying the
//   backend or adding business logic to components.
//
// USAGE:
//   import { adaptTicket, adaptMessage, adaptActivity, adaptAttachment } from '../api/adapters';
//
//   // In useTicketDetail — after fetching from API:
//   const ticket = adaptTicket(rawTicket, populatedAssignee, populatedCustomer);
//
// BACKEND GAP REMINDERS:
//   - assigneeId / customerId / actorUserId are ObjectId refs in the DB.
//     The backend service query MUST call .populate() to get name fields.
//     Until populate is added, adapt* functions receive the raw ObjectId string
//     and fall back to showing the ID as the display name.
//   - storageKey in RawAttachment is NOT a download URL.
//     Generate a signed URL server-side and return it as `downloadUrl`.
//
// ───────────────────────────────────────────────────────────────────────────

import type {
  TicketDetail, TicketStatus, TicketPriority,
  Message, Attachment, ActivityEvent, ActivityEventType,
  UserRef,
} from '../types/workspace.types';
import type {
  RawTicket, RawMessage, RawActivity, RawAttachment,
} from './apiClient';

// ── Helpers ───────────────────────────────────────────────────────────────

/**
 * Normalises a backend status string (UPPERCASE) to the FE union type
 * (lowercase). Unrecognised values default to 'open'.
 */
function adaptStatus(raw: RawTicket['status']): TicketStatus {
  const map: Record<string, TicketStatus> = {
    OPEN: 'open',
    IN_PROGRESS: 'open',       // mapped to open until FE adds 'in_progress'
    PENDING_CUSTOMER: 'pending',
    RESOLVED: 'resolved',
    CLOSED: 'closed',
  };
  return map[raw] ?? 'open';
}

/**
 * Normalises a backend priority string (UPPERCASE) to the FE union type.
 */
function adaptPriority(raw: RawTicket['priority']): TicketPriority {
  return raw.toLowerCase() as TicketPriority;
}

/**
 * Safely extracts a UserRef from a field that may be either a populated
 * sub-document { _id, name?, firstName?, lastName? } or a bare ObjectId string.
 *
 * This handles the common gap where .populate() has not yet been added to a
 * service query — the component still gets a valid UserRef instead of crashing.
 */
function extractUserRef(
  raw: string | { _id: string; name?: string; firstName?: string; lastName?: string } | null | undefined
): UserRef | null {
  if (!raw) return null;
  if (typeof raw === 'string') {
    // Bare ObjectId — no name available yet; use ID as fallback display value
    return { id: raw, name: raw };
  }
  const composed = [raw.firstName, raw.lastName].filter(Boolean).join(' ');
  const name = raw.name ?? (composed || raw._id);
  return { id: raw._id, name };
}

// ── Ticket adapter ────────────────────────────────────────────────────────

/**
 * adaptTicket — converts a RawTicket + optional populated sub-documents into
 * the TicketDetail shape expected by TicketWorkspace and TicketSidePanel.
 *
 * @param raw         The raw API response from GET /tickets/:id
 * @param assignee    Optional populated assignee sub-document
 * @param customer    Required populated customer sub-document
 */
export function adaptTicket(
  raw: RawTicket,
  assignee?: UserRef | null,
  customer?: { id: string; name: string; email: string } | null
): TicketDetail {
  // SLA: backend uses resolutionDue / resolutionBreached; FE expects dueAt / breached.
  // Fall back to a 48-hour window when resolutionDue is absent (e.g. unseeded ticket).
  const sla = {
    dueAt: raw.sla?.resolutionDue
      ? new Date(raw.sla.resolutionDue).toISOString()
      : new Date(Date.now() + 48 * 3_600_000).toISOString(),
    breached: raw.sla?.resolutionBreached ?? false,
  };

  // customFields: backend stores [{key, value}] array; FE expects Record<string, string>.
  const customFields: Record<string, string> = (raw.customFields ?? []).reduce<Record<string, string>>(
    (acc, { key, value }) => {
      acc[key] = value != null ? String(value) : '';
      return acc;
    },
    {}
  );

  // customer: may be a bare ObjectId string or a populated sub-document
  const resolvedCustomer: { id: string; name: string; email: string } = customer ?? (() => {
    const ref = extractUserRef(
      raw.customerId as string | { _id: string; name?: string; firstName?: string; lastName?: string }
    );
    const emailField = typeof raw.customerId === 'object' && raw.customerId !== null
      ? (raw.customerId as { email?: string }).email ?? ''
      : '';
    return { id: ref?.id ?? String(raw.customerId), name: ref?.name ?? String(raw.customerId), email: emailField };
  })();

  return {
    id: raw.ticketId ?? raw._id,
    subject: raw.subject,
    status: adaptStatus(raw.status),
    priority: adaptPriority(raw.priority),
    channel: raw.channel?.toLowerCase(),
    customer: resolvedCustomer,
    assignee: assignee ?? extractUserRef(raw.assigneeId as string | { _id: string; name?: string; firstName?: string; lastName?: string } | null),
    sla,
    category: '',             // categoryId ref — needs populate + name field
    tags: raw.tags ?? [],
    customFields,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

// ── Message adapter ───────────────────────────────────────────────────────

/**
 * adaptMessage — converts a RawMessage into the Message type.
 *
 * Key mappings:
 *   messageType REPLY          → type 'reply'
 *   messageType INTERNAL_NOTE  → type 'private_note'
 *   bodyText                   → body
 *   senderUserId               → author (UserRef)
 *
 * Attachments embedded in a message are returned as stubs (no previewUrl).
 * Full attachment metadata should be fetched separately via fetchAttachments().
 */
export function adaptMessage(raw: RawMessage): Message {
  const author = extractUserRef(
    raw.senderUserId as string | { _id: string; name?: string }
  ) ?? { id: 'unknown', name: 'Unknown' };

  // Backend stores 'AGENT_REPLY', 'PRIVATE_NOTE', 'CUSTOMER_MESSAGE', etc.
  // Frontend uses 'private_note' | 'reply' (everything else maps to 'reply').
  const isNote =
    raw.messageType === 'PRIVATE_NOTE' ||
    raw.messageType === 'INTERNAL_NOTE';

  return {
    id: raw._id,
    ticketId: raw.ticketId,
    type: isNote ? 'private_note' : 'reply',
    author,
    body: raw.bodyText,
    mentions: raw.mentionedUserIds ?? [],
    attachments: [],           // populated separately from fetchAttachments()
    createdAt: raw.createdAt,
    status: 'sent',
  };
}

// ── Activity adapter ──────────────────────────────────────────────────────

/**
 * adaptActivity — maps RawActivity eventType to the FE ActivityEventType union.
 *
 * The backend has 17 eventType values; the FE uses 6 simplified categories.
 * The mapping below aggregates backend types into the nearest FE equivalent.
 *
 * Key mappings:
 *   eventType          → type
 *   actorUserId        → actor (UserRef | null)
 *   changes[0]         → before / after
 */
function adaptEventType(raw: RawActivity['eventType']): ActivityEventType {
  const map: Record<string, ActivityEventType> = {
    REPLY_ADDED:          'reply',
    NOTE_ADDED:           'note',
    // Actual backend eventType for private notes (ticketMessage.service.ts)
    PRIVATE_NOTE_ADDED:   'note',
    ASSIGNED:             'assignment',
    ASSIGNMENT_CHANGED:   'assignment',
    UNASSIGNED:           'assignment',
    STATUS_CHANGED:       'field_change',
    PRIORITY_CHANGED:     'field_change',
    FIELD_UPDATED:        'field_change',
    FIELD_CHANGED:        'field_change',
    TAG_ADDED:            'field_change',
    TAG_REMOVED:          'field_change',
    TICKET_CREATED:       'field_change',
    ATTACHMENT_ADDED:     'field_change',
    ATTACHMENT_UPLOADED:  'field_change',
    ATTACHMENT_REMOVED:   'field_change',
    ATTACHMENT_VISIBILITY_CHANGED: 'field_change',
    MERGED:               'field_change',
    SPLIT:                'field_change',
    SLA_BREACHED:         'sla_event',
    SLA_UPDATED:          'sla_event',
    AUTOMATION_APPLIED:   'automation',
    AUTOMATION_TRIGGERED: 'automation',
    TICKET_RESOLVED:      'field_change',
    TICKET_REOPENED:      'field_change',
    REPLY_DELETED:        'field_change',
    WATCHER_ADDED:        'field_change',
    WATCHER_REMOVED:      'field_change',
  };
  return map[raw] ?? 'field_change';
}

export function adaptActivity(raw: RawActivity): ActivityEvent {
  const actor = extractUserRef(
    raw.actorUserId as string | { _id: string; name?: string }
  );

  const firstChange = raw.changes?.[0];
  const before = firstChange?.oldValue !== undefined
    ? `${firstChange.field}: ${firstChange.oldValue}`
    : undefined;
  const after = firstChange?.newValue !== undefined
    ? `${firstChange.field}: ${firstChange.newValue}`
    : undefined;

  return {
    id: raw._id,
    type: adaptEventType(raw.eventType),
    actor,
    timestamp: raw.createdAt,
    before,
    after,
    correlationId: raw.correlationId ?? raw._id,
  };
}

// ── Attachment adapter ────────────────────────────────────────────────────

/**
 * adaptAttachment — converts a RawAttachment into the FE Attachment type.
 *
 * Key mappings:
 *   mimeType         → fileType
 *   createdAt        → uploadedAt
 *   visibility PUBLIC  → 'public'
 *   visibility INTERNAL → 'private'
 *   scanStatus SAFE  → 'clean'   (FE uses 'clean'; backend uses 'SAFE')
 *   scanStatus PENDING → 'pending'
 *   scanStatus INFECTED → 'infected'
 *   storageKey       → NOT included; the backend must return a signed `downloadUrl`
 *
 * NOTE: previewUrl is not set here — it is only populated when a file is
 * uploaded locally via AttachmentUploader (URL.createObjectURL). When the
 * backend provides a signed URL, put it in downloadUrl (a future field) and
 * update AttachmentPreview to use it for the download anchor.
 */
export function adaptAttachment(raw: RawAttachment): Attachment {
  // Backend field is uploadedByUserId (attachment.model.ts).
  const uploader = extractUserRef(
    raw.uploadedByUserId as string | { _id: string; name?: string } | null
  ) ?? { id: 'unknown', name: 'Unknown' };

  const visibilityMap: Record<string, 'public' | 'private'> = {
    PUBLIC: 'public',
    INTERNAL: 'private',
  };
  const scanMap: Record<string, Attachment['scanStatus']> = {
    PENDING: 'pending',
    SAFE: 'clean',
    INFECTED: 'infected',
    FAILED: 'pending',         // treat failed scans as still-pending in the UI
  };

  return {
    id: raw._id,
    fileName: raw.fileName,
    fileType: raw.mimeType,
    size: raw.size,
    uploader,
    uploadedAt: raw.createdAt,
    visibility: visibilityMap[raw.visibility] ?? 'public',
    scanStatus: scanMap[raw.scanStatus] ?? 'pending',
    // previewUrl: undefined — only set for locally uploaded files (blob URLs)
  };
}

// ── Batch adapters (convenience) ─────────────────────────────────────────

export const adaptMessages    = (raws: RawMessage[]):    Message[]       => raws.map(adaptMessage);
export const adaptActivities  = (raws: RawActivity[]):   ActivityEvent[] => raws.map(adaptActivity);
export const adaptAttachments = (raws: RawAttachment[]): Attachment[]    => raws.map(adaptAttachment);
