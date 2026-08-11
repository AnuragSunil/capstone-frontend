// pages/MessagesHome.tsx
// Team 05 — Messages module home page (SCR-5.1 through SCR-5.5)
//
// ─── BACKEND INTEGRATION CHECKLIST ───────────────────────────────────────────
// TODO [Team 1 — Auth]:
//   Replace CURRENT_USER constant with the real authenticated user from Team 1's
//   auth context/hook, e.g.: const currentUser = useCurrentUser();
//
// TODO [Team 4 — Queues]:
//   Replace MOCK_TICKET_ID with the ticketId passed from the queue/ticket list
//   view. This page will receive it as a route param or via navigation state.
//
// TODO [Backend — Messages]:
//   Replace mockMessages initial state with:
//     GET /tickets/:id/replies  (fetched in a useMessages hook)
//   On ReplyComposer onSend:
//     POST /tickets/:id/replies        for type='reply'
//     POST /tickets/:id/private-notes  for type='private_note'
//   On success, server returns the saved Message — append to messages state.
//   WRK-US-001 acceptance: "send status is visible" — show 'sending' → 'sent' / 'failed'
//
// TODO [Backend — Activities]:
//   Replace mockActivities with a fetch:
//     GET /tickets/:id/activities
//   When a new reply/note is sent, the server creates a matching ActivityEvent.
//   Append optimistic ActivityEvents locally on send; reconcile with server response.
//   WRK-US-005 acceptance: "activity is audited" — the server owns the activity log.
//
// TODO [Backend — Attachments]:
//   Replace mockAttachments with:
//     GET /attachments?ticketId=:id
//   Visibility change: PATCH /attachments/:id  { visibility }
//   Remove: DELETE /attachments/:id
//   scanStatus is server-updated asynchronously; poll or use WebSocket.
//
// TODO [Backend — Ticket metadata]:
//   TicketSidePanel onUpdate calls PATCH /tickets/:id with the changed fields.
//   Assign button: POST /tickets/:id/assign  { agentId }
//   Resolve button: POST /tickets/:id/transition  { status: 'resolved' }
//
// TODO [Team 7 — Notifications]:
//   Mentions in private notes trigger notifications via Team 7's notification API.
//   The mentions[] array in the sent message contains the mentioned user IDs.
//   Team 7 listens for POST /tickets/:id/private-notes events and sends alerts.
//
// TODO [Team 6 — Workflow / Automation]:
//   Automation events in ActivityTimeline come from Team 6's workflow engine.
//   Subscribe to WebSocket channel 'ticket:TCK-xxxxx:activities' for live updates.
// ─────────────────────────────────────────────────────────────────────────────
import React, { useRef, useState } from 'react';
import { useTicketDetail } from '../hooks/useTicketDetail';
import { mockMessages } from '../mocks/mockMessages';
import { mockActivities } from '../mocks/mockActivities';
import { mockAttachments } from '../mocks/mockAttachments';
import ConversationTimeline from '../components/ConversationTimeline/ConversationTimeline';
import ReplyComposer from '../components/Composer/ReplyComposer';
import TicketSidePanel from '../components/TicketSidePanel/TicketSidePanel';
import ActivityTimeline from '../components/ActivityTimeline/ActivityTimeline';
import AttachmentPreview from '../components/AttachmentPanel/AttachmentPreview';
import type { ActivityEvent, ActivityEventType, Message, TicketDetail, Attachment } from '../types/workspace.types';

// TODO [Team 1 — Auth]: replace with useCurrentUser() from Team 1's auth context
const MOCK_TICKET_ID = 'TCK-10432';
const CURRENT_USER = { id: 'agent-07', name: 'Anurag Sunil' };

const MessagesHome: React.FC = () => {
  // TODO [Backend]: replace with real ticket fetch — see useTicketDetail.ts
  const { data: ticket, status } = useTicketDetail(MOCK_TICKET_ID);

  // TODO [Backend]: replace initial values with API fetches
  const [messages, setMessages] = useState<Message[]>(mockMessages);
  const [activities, setActivities] = useState<ActivityEvent[]>(mockActivities);
  const [attachments, setAttachments] = useState<Attachment[]>(mockAttachments);
  const [ticketOverrides, setTicketOverrides] = useState<Partial<TicketDetail>>({});
  const [focusedAttachmentId, setFocusedAttachmentId] = useState<string | null>(null);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const attachmentPanelRef = useRef<HTMLDivElement>(null);

  const handleAttachmentClick = (id: string) => {
    setFocusedAttachmentId(id);
    attachmentPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // WRK-US-001 / WRK-US-002: send reply or private note
  const handleSend = (partial: Omit<Message, 'id' | 'createdAt' | 'status'>) => {
    const now = new Date().toISOString();
    const newMsg: Message = {
      ...partial,
      id: `msg-${Date.now()}`,
      createdAt: now,
      status: 'sent',
    };
    setMessages((prev) => [...prev, newMsg]);

    // WRK-US-001 / WRK-US-005: audit the send as an activity event
    // TODO [Backend integration]: remove this optimistic event once the server
    //   pushes real ActivityEvents via GET /tickets/:id/activities or WebSocket.
    const eventType: ActivityEventType = partial.type === 'private_note' ? 'note' : 'reply';
    const auditEvent: ActivityEvent = {
      id: `act-local-${Date.now()}`,
      type: eventType,
      actor: CURRENT_USER,
      timestamp: now,
      correlationId: `corr-local-${Date.now()}`,
    };
    setActivities((prev) => [...prev, auditEvent]);

    // WRK-US-006: merge any attachments from the new message into the panel list
    // TODO [Backend integration]: remove this merge once attachments come from
    //   GET /attachments?ticketId=:id in real-time after upload.
    if (newMsg.attachments.length > 0) {
      setAttachments((prev) => {
        const existingIds = new Set(prev.map((a) => a.id));
        const fresh = newMsg.attachments.filter((a) => !existingIds.has(a.id));
        return [...prev, ...fresh];
      });
    }
  };

  // WRK-US-001: resolve ticket (optimistic — sets status locally)
  // TODO [Backend integration]: call POST /tickets/:id/transition { status: 'resolved' }
  const handleResolve = () => {
    setTicketOverrides((prev) => ({ ...prev, status: 'resolved' as const }));
    const now = new Date().toISOString();
    setActivities((prev) => [
      ...prev,
      {
        id: `act-resolve-${Date.now()}`,
        type: 'field_change' as const,
        actor: CURRENT_USER,
        timestamp: now,
        before: 'open',
        after: 'resolved',
        correlationId: `corr-resolve-${Date.now()}`,
      },
    ]);
  };

  // WRK-US-006: toggle attachment visibility
  // TODO [Backend integration]: call PATCH /attachments/:id { visibility } here
  const handleVisibilityChange = (id: string, visibility: 'public' | 'private') => {
    setAttachments((prev) =>
      prev.map((a) => (a.id === id ? { ...a, visibility } : a))
    );
  };

  // WRK-US-006: remove attachment
  // TODO [Backend integration]: call DELETE /attachments/:id here
  const handleRemoveAttachment = (id: string) => {
    setAttachments((prev) => prev.filter((a) => a.id !== id));
  };

  // ── Loading skeleton (Design checklist item 2) ─────────────────────────────
  if (status === 'loading') {
    return (
      <div className="ticket-workspace">
        <div className="border-bottom pb-3 mb-3">
          <div className="placeholder-glow">
            <span className="placeholder col-5 rounded" style={{ height: 28 }} />
          </div>
          <div className="placeholder-glow mt-2 d-flex gap-2">
            <span className="placeholder col-1 rounded-pill" style={{ height: 20 }} />
            <span className="placeholder col-1 rounded-pill" style={{ height: 20 }} />
          </div>
        </div>
        <div className="row g-3">
          <div className="col-12 col-lg-8">
            <ConversationTimeline messages={[]} currentUserId={CURRENT_USER.id} isLoading />
          </div>
        </div>
      </div>
    );
  }

  // ── Error state (Design checklist item 4) ─────────────────────────────────
  if (status === 'error' || !ticket) {
    return (
      <div className="text-center py-5">
        <i className="bi bi-exclamation-circle display-4 text-danger" aria-hidden="true" />
        <p className="mt-3 text-muted">
          Couldn't load ticket <strong>{MOCK_TICKET_ID}</strong>.
        </p>
        {/* TODO [Backend integration]: add a Retry button that re-calls the fetch */}
      </div>
    );
  }

  // Merge server ticket data with any local field edits from the side panel
  // TODO [Backend integration]: remove ticketOverrides once PATCH /tickets/:id
  //   is wired; the updated ticket will come back in the API response.
  const mergedTicket = { ...ticket, ...ticketOverrides };

  // ── Main workspace ─────────────────────────────────────────────────────────
  return (
    <div className="ticket-workspace">

      {/* SCR-5.1 Header: subject, status/priority badges, quick actions */}
      <header className="d-flex align-items-start flex-wrap gap-2 border-bottom pb-3 mb-3">
        <div className="flex-grow-1">
          <h1 className="h5 mb-1">{mergedTicket.subject}</h1>
          <div className="d-flex flex-wrap gap-2 align-items-center">
            <span className={`badge ${
              mergedTicket.status === 'open'     ? 'bg-success' :
              mergedTicket.status === 'pending'  ? 'bg-warning text-dark' :
              mergedTicket.status === 'resolved' ? 'bg-info text-dark' :
                                                   'bg-secondary'
            }`}>
              {mergedTicket.status}
            </span>
            <span className={`badge ${
              mergedTicket.priority === 'urgent' ? 'bg-danger' :
              mergedTicket.priority === 'high'   ? 'bg-warning text-dark' :
              mergedTicket.priority === 'medium' ? 'bg-primary' :
                                                   'bg-secondary'
            }`}>
              {mergedTicket.priority}
            </span>
            <span className="text-muted small">{mergedTicket.id}</span>
          </div>
        </div>

        {/* Quick actions */}
        <div className="d-flex gap-2 flex-wrap">
          {/* TODO [Backend integration]: POST /tickets/:id/assign { agentId }
              Replace the alert below with a proper agent-picker modal/dropdown */}
          <button
            type="button"
            className="btn btn-sm btn-outline-secondary"
            onClick={() => setShowAssignModal(true)}
          >
            <i className="bi bi-person-plus me-1" aria-hidden="true" />
            Assign
          </button>
          {/* TODO [Backend integration]: POST /tickets/:id/transition { status: 'resolved' } */}
          <button
            type="button"
            className="btn btn-sm btn-outline-success"
            disabled={mergedTicket.status === 'resolved' || mergedTicket.status === 'closed'}
            onClick={handleResolve}
          >
            <i className="bi bi-check2-circle me-1" aria-hidden="true" />
            {mergedTicket.status === 'resolved' ? 'Resolved' : 'Resolve'}
          </button>
          {/* TODO: overflow menu — link record, follow, change category */}
          <button type="button" className="btn btn-sm btn-outline-secondary">
            <i className="bi bi-three-dots" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Two-column body: main (8/12) + side panel (4/12) */}
      <div className="row g-3">
        <div className="col-12 col-lg-8 d-flex flex-column gap-3">

          {/* SCR-5.1 Conversation timeline (WRK-US-001, WRK-US-002) */}
          <div className="card border">
            <div className="card-body p-0" style={{ maxHeight: 480, overflowY: 'auto' }}>
              {/*
                viewerRole: pass 'customer' here when this is rendered in the
                customer portal — private notes will be filtered out (WRK-US-002).
                TODO [Team 2 — Customers]: pass viewerRole="customer" in portal view.
              */}
              <ConversationTimeline
                messages={messages}
                currentUserId={CURRENT_USER.id}
                onAttachmentClick={handleAttachmentClick}
              />
            </div>
          </div>

          {/* SCR-5.2 Reply / Private Note Composer (WRK-US-001, WRK-US-002, WRK-US-003, WRK-US-004) */}
          {/*
            disabled prop: pass true when mergedTicket.status === 'closed'
            to prevent replies on a closed ticket (permission-limited state).
          */}
          <ReplyComposer
            ticketId={mergedTicket.id}
            onSend={handleSend}
            onResolve={handleResolve}
            currentUser={CURRENT_USER}
            disabled={mergedTicket.status === 'closed'}
          />

          {/* SCR-5.3 Activity timeline (WRK-US-005) */}
          {/*
            TODO [Backend integration]: replace `activities` state initial value with
            GET /tickets/:id/activities. Append new ActivityEvents optimistically on
            send (handleSend above does this) and reconcile after server confirms.
          */}
          <div className="card border">
            <div className="card-body" style={{ maxHeight: 360, overflowY: 'auto' }}>
              <ActivityTimeline events={activities} />
            </div>
          </div>

          {/* SCR-5.4 Attachment preview & management (WRK-US-006) */}
          {/*
            focusedId: set when the user clicks an attachment chip in the chat
            (handleAttachmentClick). The panel snaps to that file automatically.
            TODO [Backend integration]: replace `attachments` state with real fetch.
          */}
          <div className="card border" ref={attachmentPanelRef}>
            <div className="card-body">
              <AttachmentPreview
                attachments={attachments}
                focusedId={focusedAttachmentId}
                onVisibilityChange={handleVisibilityChange}
                onRemove={handleRemoveAttachment}
              />
            </div>
          </div>
        </div>

        {/* SCR-5.5 Ticket information side panel (WRK-US-001, WRK-US-005) */}
        {/*
          onUpdate: currently stores changes in ticketOverrides (local state).
          TODO [Backend integration]: inside onUpdate, call PATCH /tickets/:id
          with the changed partial. On success, invalidate the ticket query so
          useTicketDetail re-fetches fresh data.
        */}
        {/* SCR-5.5 — position: sticky only on lg+ (col-lg-4); stacks normally on mobile */}
        <div className="col-12 col-lg-4">
          <div className="card border d-lg-block" style={{ position: 'sticky', top: 16 }}>
            <div className="card-body" style={{ overflowY: 'auto', maxHeight: 'calc(100vh - 180px)' }}>
              <TicketSidePanel
                ticket={mergedTicket}
                onUpdate={(partial) => setTicketOverrides((prev) => ({ ...prev, ...partial }))}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Assign modal stub — TODO [Backend integration]: replace with a proper agent-picker */}
      {showAssignModal && (
        <div
          className="modal d-block"
          role="dialog"
          aria-modal="true"
          aria-label="Assign ticket"
          style={{ background: 'rgba(0,0,0,0.4)' }}
        >
          <div className="modal-dialog modal-sm modal-dialog-centered">
            <div className="modal-content">
              <div className="modal-header py-2">
                <h5 className="modal-title h6">Assign Ticket</h5>
                <button
                  type="button"
                  className="btn-close btn-sm"
                  aria-label="Close"
                  onClick={() => setShowAssignModal(false)}
                />
              </div>
              <div className="modal-body small text-muted text-center py-3">
                <i className="bi bi-people display-6 d-block mb-2" aria-hidden="true" />
                {/* TODO [Backend integration]: render agent list from GET /agents?available=true */}
                Agent picker not yet connected. Wire to <code>GET /agents</code> and{' '}
                <code>POST /tickets/:id/assign</code>.
              </div>
              <div className="modal-footer py-2">
                <button
                  type="button"
                  className="btn btn-sm btn-secondary"
                  onClick={() => setShowAssignModal(false)}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MessagesHome;
