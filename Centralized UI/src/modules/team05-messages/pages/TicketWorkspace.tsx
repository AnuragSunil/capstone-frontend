// pages/TicketWorkspace.tsx  — SCR-5.1  PRIMARY WORKSPACE
//
// ═══════════════════════════════════════════════════════════════════════════
// SCREEN COMPOSITION — Original Team 5 Wireframe Flow
// ═══════════════════════════════════════════════════════════════════════════
//
// SCR-5.1  THIS FILE — dense, operational ticket workspace
//           ├── Header   — subject · status · priority · SLA · ticket ID
//           │              + "Details" trigger button (→ SCR-5.5)
//           ├── Meta strip — assignee · category · SLA countdown
//           │               + "Attachments" count (→ SCR-5.4)
//           │               + "Activity" count    (→ SCR-5.3)
//           ├── Conversation thread  (always visible, fills remaining height)
//           ├── Activity preview     (last 3 events, expandable → SCR-5.3)
//           └── Action toolbar
//                 [Reply]            → SCR-5.2 ComposerModal (mode=reply)
//                 [Private Note]     → SCR-5.2 ComposerModal (mode=note)
//                 [Attachments]      → SCR-5.4 AttachmentsModal
//                 [View Activity]    → SCR-5.3 ActivityDrawer
//                 [Details]          → SCR-5.5 DetailsDrawer
//
// SCR-5.2  ComposerModal   — Bootstrap Modal (Reply / Private Note)
// SCR-5.3  ActivityDrawer  — Bootstrap Offcanvas end (full timeline + filters)
// SCR-5.4  AttachmentsModal— Bootstrap Modal (manage / preview attachments)
// SCR-5.5  DetailsDrawer   — Bootstrap Offcanvas end (ticket info side panel)
//
// Preserved from prior implementation:
//   • currentUser from CurrentUserContext (no hardcoded identity)
//   • reactive activities state — sends / status changes append new events
//   • all reusable shared components (UserAvatar, StatusBadge, etc.)
//   • all existing handlers (handleSend, handleTicketUpdate, handleVisibilityToggle)
//
import React, { useState, useCallback, useContext, useEffect, useRef } from 'react';

import { useTicketDetail }       from '../hooks/useTicketDetail';
import ConversationTimeline      from '../components/ConversationTimeline/ConversationTimeline';
import StatusBadge               from '../components/shared/StatusBadge';
import PriorityBadge             from '../components/shared/PriorityBadge';
import UserAvatar                from '../components/shared/UserAvatar';

// ── Contextual overlay panels ─────────────────────────────────────────────────
import ComposerModal    from '../components/overlays/ComposerModal';
import ActivityDrawer   from '../components/overlays/ActivityDrawer';
import AttachmentsModal from '../components/overlays/AttachmentsModal';
import DetailsDrawer    from '../components/overlays/DetailsDrawer';

import {
  fetchMessages, createMessage, fetchActivities, fetchAttachments,
  updateTicket as apiUpdateTicket, deleteAttachment as apiDeleteAttachment,
  followTicket as apiFollowTicket, unfollowTicket as apiUnfollowTicket,
  ApiError,
} from '../api/apiClient';
import type { RawMessageCreate } from '../api/apiClient';
import { adaptMessages, adaptActivities, adaptAttachments, adaptTicket } from '../api/adapters';

import type { Message, Attachment, TicketDetail, ActivityEvent } from '../types/workspace.types';
import type { ComposerMode } from '../components/Composer/ModeTabs';
import type { CurrentUser } from '../../../types/auth.types';

import '../styles/ticket-workspace.scss';

// ── Shared current-user context (same as before) ──────────────────────────────
export const CurrentUserContext = React.createContext<CurrentUser | null>(null);
const FALLBACK_USER = { id: 'dev-user', name: 'Developer' };

// ── Utility helpers ───────────────────────────────────────────────────────────
function makeId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
}
function nowIso(): string {
  return new Date().toISOString();
}

function makeReplyEvent(actor: { id: string; name: string }, type: 'reply' | 'note'): ActivityEvent {
  return { id: makeId('act'), type, actor, timestamp: nowIso(), correlationId: makeId('corr') };
}

function makeFieldChangeEvent(
  actor: { id: string; name: string },
  field: string,
  before: string,
  after: string
): ActivityEvent {
  return {
    id: makeId('act'), type: 'field_change', actor,
    before: `${field}: ${before}`, after: `${field}: ${after}`,
    timestamp: nowIso(), correlationId: makeId('corr'),
  };
}

function slaCountdown(dueAt: string): { text: string; cls: string } {
  const diff = new Date(dueAt).getTime() - Date.now();
  if (diff <= 0) return { text: 'SLA Breached', cls: 'tw-meta-item--sla-breach' };
  const h = Math.floor(diff / 3_600_000);
  const m = Math.floor((diff % 3_600_000) / 60_000);
  if (h < 2) return { text: `SLA: ${h}h ${m}m`, cls: 'tw-meta-item--sla-warn' };
  return { text: `SLA: ${h}h ${m}m`, cls: '' };
}

function formatShort(iso: string): string {
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

// ─────────────────────────────────────────────────────────────────────────────

interface Props {
  ticketId: string;
  onBack: () => void;
}

const TicketWorkspace: React.FC<Props> = ({ ticketId, onBack }) => {
  // ── Auth ──────────────────────────────────────────────────────────────────
  const ctxUser = useContext(CurrentUserContext);
  const currentUser = ctxUser
    ? { id: ctxUser.id, name: `${ctxUser.firstName} ${ctxUser.lastName}`.trim() }
    : FALLBACK_USER;

  // ── Data ──────────────────────────────────────────────────────────────────
  const { data: ticket, status: ticketStatus } = useTicketDetail(ticketId);

  const [messages,    setMessages]    = useState<Message[]>([]);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [activities,  setActivities]  = useState<ActivityEvent[]>([]);
  const [localTicket, setLocalTicket] = useState<TicketDetail | null>(null);

  // Loading states for async collections
  const [msgStatus,  setMsgStatus]  = useState<'loading'|'success'|'error'>('loading');

  // ── Load per-ticket live data whenever ticketId or ticket-load status changes
  useEffect(() => {
    // Reset on every ticket change before the async fetches complete
    setMessages([]);
    setAttachments([]);
    setActivities([]);
    setLocalTicket(null);
    setMsgStatus('loading');

    if (!ticketId || ticketStatus === 'loading') return;
    // Don't fetch sub-resources if the ticket itself wasn't found or errored
    if (ticketStatus === 'not_found' || ticketStatus === 'error') {
      setMsgStatus('error');
      return;
    }

    let cancelled = false;

    // Fetch all three collections in parallel; each fails independently
    Promise.allSettled([
      fetchMessages(ticketId),
      fetchActivities(ticketId),
      fetchAttachments(ticketId),
    ]).then(([msgResult, actResult, attResult]) => {
      if (cancelled) return;

      if (msgResult.status === 'fulfilled') {
        setMessages(adaptMessages(msgResult.value));
        setMsgStatus('success');
      } else {
        setMsgStatus('error');
      }

      if (actResult.status === 'fulfilled') {
        setActivities(adaptActivities(actResult.value));
      }

      if (attResult.status === 'fulfilled') {
        setAttachments(adaptAttachments(attResult.value));
      }
    });

    return () => { cancelled = true; };
  }, [ticketId, ticketStatus]);

  const effectiveTicket = localTicket ?? ticket;
  const canReply = effectiveTicket?.status !== 'closed';
  const canEdit  = effectiveTicket?.status !== 'closed';
  const isClosed = effectiveTicket?.status === 'closed' || effectiveTicket?.status === 'resolved';

  // ── Follow / watcher state ─────────────────────────────────────────────────
  const [isFollowing, setIsFollowing] = useState(false);

  const handleFollowToggle = useCallback(
    async (following: boolean) => {
      setIsFollowing(following);
      try {
        if (following) {
          await apiFollowTicket(ticketId);
        } else {
          // unfollowTicket requires the user's backend ID in the path
          await apiUnfollowTicket(ticketId, currentUser.id);
        }
      } catch {
        // Roll back UI state on failure
        setIsFollowing(!following);
      }
    },
    [ticketId, currentUser.id]
  );

  // ── Overlay visibility state (SCR-5.2 → 5.5) ─────────────────────────────
  // Each overlay is independently toggled; only the triggered one opens.
  const [composerOpen,    setComposerOpen]    = useState(false);
  const [composerMode,    setComposerMode]    = useState<ComposerMode>('reply');
  const [activityOpen,    setActivityOpen]    = useState(false);
  const [attachmentsOpen, setAttachmentsOpen] = useState(false);
  const [detailsOpen,     setDetailsOpen]     = useState(false);

  // ── Overlay trigger helpers ───────────────────────────────────────────────
  const openReply = () => { setComposerMode('reply'); setComposerOpen(true); };
  const openNote  = () => { setComposerMode('note');  setComposerOpen(true); };

  // ── Blob URL tracking — revoke on removal to prevent memory leaks ─────────
  // We track only the URLs we created (locally uploaded files).
  const blobUrlsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    return () => {
      // Revoke all remaining blob URLs when the workspace unmounts
      blobUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      blobUrlsRef.current.clear();
    };
  }, []);

  // ── Send handler — optimistic append + backend persist ───────────────────
  const handleSend = useCallback(
    async (mode: ComposerMode, body: string, files: File[]) => {
      // Build local blob-URL attachments for instant preview
      const uploaded: Attachment[] = files.map((f) => {
        const previewUrl = URL.createObjectURL(f);
        blobUrlsRef.current.add(previewUrl);
        return {
          id: makeId('att'), fileName: f.name, fileType: f.type, size: f.size,
          uploader: currentUser, uploadedAt: nowIso(), visibility: 'public' as const,
          scanStatus: 'pending' as const, previewUrl,
        };
      });

      // Optimistic message for instant UI feedback
      const optimisticId = makeId('msg');
      const optimisticMsg: Message = {
        id: optimisticId, ticketId,
        type: mode === 'note' ? 'private_note' : 'reply',
        author: currentUser, body, mentions: [],
        attachments: uploaded, createdAt: nowIso(), status: 'sending',
      };

      setMessages((prev) => [...prev, optimisticMsg]);
      if (uploaded.length) setAttachments((prev) => [...prev, ...uploaded]);
      setActivities((prev) => [...prev, makeReplyEvent(currentUser, mode === 'note' ? 'note' : 'reply')]);

      // Persist to backend
      try {
        const payload: RawMessageCreate = {
          messageType: mode === 'note' ? 'INTERNAL_NOTE' : 'REPLY',
          bodyText: body,
        };
        const saved = await createMessage(ticketId, payload);
        // Replace optimistic entry with the confirmed server ID
        setMessages((prev) => prev.map((m) =>
          m.id === optimisticId
            ? { ...m, id: saved._id, status: 'sent' as const }
            : m
        ));
      } catch {
        // Mark the optimistic message as failed — agent can see it and retry
        setMessages((prev) => prev.map((m) =>
          m.id === optimisticId ? { ...m, status: 'failed' as const } : m
        ));
      }
    },
    [ticketId, currentUser]
  );

  // ── Ticket field update — optimistic + backend persist ────────────────────
  const handleTicketUpdate = useCallback(
    async (changes: Partial<TicketDetail>) => {
      const prev = localTicket ?? ticket;
      // Apply optimistically immediately
      setLocalTicket({ ...(prev!), ...changes });

      if (changes.status && prev?.status !== changes.status) {
        setActivities((a) => [...a, makeFieldChangeEvent(currentUser, 'Status', prev!.status, changes.status!)]);
      }
      if (changes.priority && prev?.priority !== changes.priority) {
        setActivities((a) => [...a, makeFieldChangeEvent(currentUser, 'Priority', prev!.priority, changes.priority!)]);
      }
      if (changes.assignee) {
        setActivities((a) => [...a, {
          id: makeId('act'), type: 'assignment' as const, actor: currentUser,
          before: prev?.assignee?.name ?? 'Unassigned', after: changes.assignee!.name,
          timestamp: nowIso(), correlationId: makeId('corr'),
        }]);
      }

      // Persist status / priority changes to backend
      try {
        const apiChanges: Record<string, string> = {};
        if (changes.status)   apiChanges['status']   = changes.status.toUpperCase();
        if (changes.priority) apiChanges['priority'] = changes.priority.toUpperCase();
        if (Object.keys(apiChanges).length > 0) {
          const raw = await apiUpdateTicket(ticketId, apiChanges);
          // Sync confirmed server state (keeps optimistic + server in agreement)
          setLocalTicket(adaptTicket(raw));
        }
      } catch {
        // On failure roll back to the last known good state
        setLocalTicket(prev ?? null);
      }
    },
    [ticket, localTicket, currentUser, ticketId]
  );

  const handleVisibilityToggle = useCallback(
    (attachmentId: string, visibility: 'public' | 'private') => {
      setAttachments((prev) => prev.map((a) => (a.id === attachmentId ? { ...a, visibility } : a)));
    },
    []
  );

  const handleAttachmentDelete = useCallback((attachmentId: string) => {
    setAttachments((prev) => {
      const removed = prev.find((a) => a.id === attachmentId);
      if (removed?.previewUrl) {
        URL.revokeObjectURL(removed.previewUrl);
        blobUrlsRef.current.delete(removed.previewUrl);
      }
      return prev.filter((a) => a.id !== attachmentId);
    });
    // Fire-and-forget backend delete (only for persisted attachments, not local blob-only)
    // Local attachments have IDs starting with 'att-'; skip those.
    if (!attachmentId.startsWith('att-')) {
      apiDeleteAttachment(attachmentId).catch(() => {
        // Backend delete failed silently — local state already reflects removal
      });
    }
  }, []);

  // ── Loading / error ───────────────────────────────────────────────────────
  if (ticketStatus === 'loading') {
    return (
      <div className="ticket-workspace ticket-workspace--loading" aria-busy="true">
        <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true" />
        Loading ticket…
      </div>
    );
  }

  if (ticketStatus === 'not_found') {
    return (
      <div className="ticket-workspace ticket-workspace--error" role="alert">
        <i className="bi bi-search me-2" aria-hidden="true" />
        Ticket <strong>{ticketId}</strong> was not found.{' '}
        <button type="button" className="btn btn-link p-0" onClick={onBack}>
          ← Return to conversations
        </button>
      </div>
    );
  }

  if (ticketStatus === 'error' || !effectiveTicket) {
    return (
      <div className="ticket-workspace ticket-workspace--error" role="alert">
        <i className="bi bi-exclamation-triangle-fill me-2" aria-hidden="true" />
        Couldn't load this ticket.{' '}
        <button type="button" className="btn btn-link p-0" onClick={onBack}>
          ← Return to conversations
        </button>
      </div>
    );
  }

  const sla = slaCountdown(effectiveTicket.sla.dueAt);
  // Show the three most recent activity events in the preview strip
  const recentActivity = [...activities]
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, 3);

  const EVENT_ICONS: Record<string, string> = {
    reply: 'bi-reply text-primary', note: 'bi-lock text-warning',
    assignment: 'bi-person-check text-info', field_change: 'bi-pencil-square text-secondary',
    sla_event: 'bi-clock-history text-danger', automation: 'bi-lightning-charge text-success',
  };

  return (
    <div className="ticket-workspace">

      {/* ══════════════════════════════════════════════════════════════════════
          HEADER — subject · status pill · priority pill · SLA · ticket ID
          Details trigger opens SCR-5.5
          ════════════════════════════════════════════════════════════════════ */}
      <header className="ticket-workspace__header">
        <button
          type="button"
          className="tw-back-btn"
          onClick={onBack}
          aria-label="Back to conversations"
        >
          <i className="bi bi-arrow-left" aria-hidden="true" />
        </button>

        <h1 title={effectiveTicket.subject}>{effectiveTicket.subject}</h1>

        <StatusBadge status={effectiveTicket.status} />
        <PriorityBadge priority={effectiveTicket.priority} />

        <span className={`tw-meta-item ${sla.cls}`} style={{ padding: '0.2rem 0', border: 'none', fontSize: '0.72rem' }}>
          <i className="bi bi-clock me-1" aria-hidden="true" />
          {sla.text}
        </span>

        <span className="tw-ticket-id">#{effectiveTicket.id}</span>

        {/* SCR-5.5 trigger */}
        <button
          type="button"
          className={`tw-action-btn ms-auto ${detailsOpen ? 'tw-action-btn--active' : ''}`}
          onClick={() => setDetailsOpen(true)}
          aria-label="Open ticket details"
          aria-expanded={detailsOpen}
        >
          <i className="bi bi-info-circle" aria-hidden="true" />
          Details
        </button>
      </header>

      {/* Closed-ticket notice — compact, non-blocking */}
      {isClosed && (
        <div className="tw-closed-banner" role="status">
          <i className="bi bi-lock-fill me-1" aria-hidden="true" />
          This ticket is <strong className="mx-1">{effectiveTicket.status}</strong> — replies are disabled.
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          META STRIP — assignee · category · SLA · attachment count · activity count
          Attachment and activity counts are inline triggers (SCR-5.3, SCR-5.4)
          ════════════════════════════════════════════════════════════════════ */}
      <div className="tw-meta-strip" role="complementary" aria-label="Ticket summary">

        {/* Assignee */}
        <div className="tw-meta-item">
          <i className="bi bi-person-circle" aria-hidden="true" />
          {effectiveTicket.assignee ? (
            <>
              <UserAvatar name={effectiveTicket.assignee.name} size={1.3} />
              <strong>{effectiveTicket.assignee.name}</strong>
            </>
          ) : (
            <span className="text-muted">Unassigned</span>
          )}
        </div>

        {/* Category */}
        {effectiveTicket.category && (
          <div className="tw-meta-item">
            <i className="bi bi-tag" aria-hidden="true" />
            <strong>{effectiveTicket.category}</strong>
          </div>
        )}

        {/* SLA countdown */}
        <div className={`tw-meta-item ${sla.cls}`}>
          <i className={`bi ${effectiveTicket.sla.breached ? 'bi-alarm-fill' : 'bi-clock-history'}`} aria-hidden="true" />
          <strong>{sla.text}</strong>
        </div>

        {/* SCR-5.4 trigger — attachment count */}
        <button
          type="button"
          className="tw-meta-btn"
          onClick={() => setAttachmentsOpen(true)}
          aria-label={`View ${attachments.length} attachments`}
        >
          <i className="bi bi-paperclip" aria-hidden="true" />
          {attachments.length} attachment{attachments.length !== 1 ? 's' : ''}
        </button>

        {/* SCR-5.3 trigger — activity count */}
        <button
          type="button"
          className="tw-meta-btn"
          onClick={() => setActivityOpen(true)}
          aria-label={`View ${activities.length} activity events`}
        >
          <i className="bi bi-clock-history" aria-hidden="true" />
          {activities.length} event{activities.length !== 1 ? 's' : ''}
        </button>

      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          CONVERSATION THREAD — fills available height
          MessageBubble attachment clips trigger SCR-5.4 (passed via ref/prop)
          ════════════════════════════════════════════════════════════════════ */}
      <div className="workspace-card" style={{ flex: '1 1 0', minHeight: 0 }}>
        <div className="workspace-card__header">
          <h2>
            <i className="bi bi-chat-left-dots" aria-hidden="true" />
            Conversation
          </h2>
          <div className="workspace-card__header-right">
            <span className="badge bg-secondary rounded-pill" style={{ fontSize: '0.7rem' }}>
              {messages.length} messages
            </span>
          </div>
        </div>
        <ConversationTimeline
          messages={messages}
          currentUserId={currentUser.id}
          status={msgStatus}
        />
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          ACTIVITY PREVIEW STRIP — last 3 events + "View all" → SCR-5.3
          Keeps agents situationally aware without opening the full drawer.
          ════════════════════════════════════════════════════════════════════ */}
      <div className="tw-activity-preview">
        <div className="tw-activity-preview__header">
          <span>
            <i className="bi bi-clock-history me-1" aria-hidden="true" />
            Recent Activity
          </span>
          {/* SCR-5.3 trigger */}
          <button
            type="button"
            className="tw-meta-btn"
            style={{ border: 'none', background: 'none', borderRight: 'none' }}
            onClick={() => setActivityOpen(true)}
            aria-label="View full activity timeline"
          >
            View all →
          </button>
        </div>

        {recentActivity.length === 0 ? (
          <p className="text-muted small px-3 py-2 mb-0">No activity yet.</p>
        ) : (
          <ul className="tw-activity-preview__list">
            {recentActivity.map((ev) => (
              <li key={ev.id} className="tw-activity-preview__item">
                <i
                  className={`bi ${EVENT_ICONS[ev.type] ?? 'bi-dot'} flex-shrink-0`}
                  aria-hidden="true"
                />
                <span>
                  <strong>{ev.actor?.name ?? 'System'}</strong>
                  {ev.before && ev.after && (
                    <span className="text-muted ms-1">
                      {ev.before} → {ev.after}
                    </span>
                  )}
                </span>
                <span className="tw-activity-preview__time">{formatShort(ev.timestamp)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          ACTION TOOLBAR — primary interaction triggers for the workspace
          [Reply]  [Private Note]  |  [Attachments]  [Activity]  |  [Details]
          ════════════════════════════════════════════════════════════════════ */}
      <div className="tw-action-bar" role="toolbar" aria-label="Ticket actions">

        {/* SCR-5.2 — Reply */}
        <button
          type="button"
          className={`tw-action-btn tw-action-btn--primary ${!canReply ? 'tw-action-btn--disabled' : ''}`}
          onClick={openReply}
          disabled={!canReply}
          aria-label="Reply to customer"
        >
          <i className="bi bi-reply-fill" aria-hidden="true" />
          Reply
        </button>

        {/* SCR-5.2 — Private Note */}
        <button
          type="button"
          className={`tw-action-btn tw-action-btn--warning ${!canReply ? 'tw-action-btn--disabled' : ''}`}
          onClick={openNote}
          disabled={!canReply}
          aria-label="Add private note"
        >
          <i className="bi bi-lock" aria-hidden="true" />
          Private Note
        </button>

        <div className="tw-action-divider" role="separator" />

        {/* SCR-5.4 — Attachments */}
        <button
          type="button"
          className="tw-action-btn"
          onClick={() => setAttachmentsOpen(true)}
          aria-label="Manage attachments"
        >
          <i className="bi bi-paperclip" aria-hidden="true" />
          Attachments
          {attachments.length > 0 && (
            <span className="badge bg-secondary ms-1" style={{ fontSize: '0.65rem' }}>
              {attachments.length}
            </span>
          )}
        </button>

        {/* SCR-5.3 — Activity */}
        <button
          type="button"
          className="tw-action-btn"
          onClick={() => setActivityOpen(true)}
          aria-label="View activity timeline"
        >
          <i className="bi bi-clock-history" aria-hidden="true" />
          Activity
          {activities.length > 0 && (
            <span className="badge bg-secondary ms-1" style={{ fontSize: '0.65rem' }}>
              {activities.length}
            </span>
          )}
        </button>

        <div className="tw-action-divider" role="separator" />

        {/* SCR-5.5 — Details */}
        <button
          type="button"
          className="tw-action-btn"
          onClick={() => setDetailsOpen(true)}
          aria-label="Open ticket details panel"
        >
          <i className="bi bi-info-circle" aria-hidden="true" />
          Details
        </button>

      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          CONTEXTUAL OVERLAYS — opened only when triggered
          All four screens are rendered in the DOM but hidden until activated.
          ════════════════════════════════════════════════════════════════════ */}

      {/* SCR-5.2 — Reply / Private Note Composer */}
      <ComposerModal
        show={composerOpen}
        ticketId={ticketId}
        initialMode={composerMode}
        canReply={canReply}
        onSend={handleSend}
        onHide={() => setComposerOpen(false)}
      />

      {/* SCR-5.3 — Activity Timeline */}
      <ActivityDrawer
        show={activityOpen}
        events={activities}
        onHide={() => setActivityOpen(false)}
      />

      {/* SCR-5.4 — Attachment Preview & Management */}
      <AttachmentsModal
        show={attachmentsOpen}
        attachments={attachments}
        canManage={canEdit}
        onVisibilityToggle={handleVisibilityToggle}
        onDelete={handleAttachmentDelete}
        onHide={() => setAttachmentsOpen(false)}
      />

      {/* SCR-5.5 — Ticket Information Side Panel */}
      <DetailsDrawer
        show={detailsOpen}
        ticket={effectiveTicket}
        canEdit={canEdit}
        currentUserId={currentUser.id}
        currentUserName={currentUser.name}
        isFollowing={isFollowing}
        onUpdate={handleTicketUpdate}
        onFollowToggle={handleFollowToggle}
        onLinkRecord={() => {
          // TODO: open a cross-module record picker — placeholder
        }}
        onHide={() => setDetailsOpen(false)}
      />

    </div>
  );
};

export default TicketWorkspace;
