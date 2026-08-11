// pages/TicketWorkspace.tsx
// SCR-5.1 — Ticket workspace rendered at /messages/:ticketId
//
// ─── BACKEND INTEGRATION CHECKLIST ───────────────────────────────────────────
// TODO [Team 1 — Auth]:
//   Replace CURRENT_USER constant with: const currentUser = useCurrentUser();
//
// TODO [Backend — Messages]:
//   Replace mockMessages initial state with GET /tickets/:id/replies
//   On send: POST /tickets/:id/replies  |  POST /tickets/:id/private-notes
//
// TODO [Backend — Activities]:
//   Replace mockActivities initial state with GET /tickets/:id/activities
//   Append optimistic ActivityEvents on send (see handleSend below).
//
// TODO [Backend — Attachments]:
//   Replace mockAttachments with GET /attachments?ticketId=:id
//   Visibility: PATCH /attachments/:id  { visibility }
//   Remove: DELETE /attachments/:id
//
// TODO [Backend — Ticket metadata]:
//   TicketSidePanel onUpdate → PATCH /tickets/:id
//   Assign: POST /tickets/:id/assign { agentId }
//   Resolve: POST /tickets/:id/transition { status: 'resolved' }
//
// TODO [Team 7 — Notifications]:
//   Mentions in notes → trigger notifications via Team 7 after note is saved.
//
// TODO [Team 6 — Workflow / Automation]:
//   Automation ActivityEvents come from Team 6's engine via WebSocket.
// ─────────────────────────────────────────────────────────────────────────────
import React, { useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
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
const CURRENT_USER = { id: 'agent-07', name: 'Anurag Sunil' };

const TicketWorkspace: React.FC = () => {
  // ticketId comes from the URL: /messages/:ticketId
  // TODO [Team 4 — Queues]: ticketId may also be passed via navigation state
  const { ticketId = 'TCK-10432' } = useParams();

  // TODO [Backend]: replace with real fetch — see useTicketDetail.ts
  const { data: ticket, status } = useTicketDetail(ticketId);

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

    // WRK-US-006: merge attachments from the new message into the panel list
    // TODO [Backend integration]: remove once GET /attachments provides real-time data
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
          <div className="col-12 col-lg-4">
            <div className="placeholder-glow border rounded p-3">
              <span className="placeholder col-12" style={{ height: 200 }} />
            </div>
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
          Couldn't load ticket <strong>{ticketId}</strong>.
        </p>
        {/* TODO [Backend integration]: add a Retry button that re-calls the fetch */}
      </div>
    );
  }

  // Merge server data with local side-panel edits
  // TODO [Backend integration]: remove ticketOverrides once PATCH /tickets/:id is wired
  const mergedTicket = { ...ticket, ...ticketOverrides };

  // ── Main workspace layout ──────────────────────────────────────────────────
  return (
    <div className="ticket-workspace">

      {/* SCR-5.1 Header */}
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
              Replace the stub modal below with a proper agent-picker */}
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
                viewerRole defaults to 'agent' — private notes are visible.
                TODO [Team 2 — Customers]: pass viewerRole="customer" in portal view.
              */}
              <ConversationTimeline
                messages={messages}
                currentUserId={CURRENT_USER.id}
                onAttachmentClick={handleAttachmentClick}
              />
            </div>
          </div>

          {/* SCR-5.2 Composer (WRK-US-001, WRK-US-002, WRK-US-003, WRK-US-004) */}
          <ReplyComposer
            ticketId={mergedTicket.id}
            onSend={handleSend}
            onResolve={handleResolve}
            currentUser={CURRENT_USER}
            disabled={mergedTicket.status === 'closed'}
          />

          {/* SCR-5.3 Activity timeline (WRK-US-005) */}
          {/*
            TODO [Backend integration]: replace `activities` with GET /tickets/:id/activities
            handleSend appends an optimistic ActivityEvent on each send (see above).
          */}
          <div className="card border">
            <div className="card-body" style={{ maxHeight: 360, overflowY: 'auto' }}>
              <ActivityTimeline events={activities} />
            </div>
          </div>

          {/* SCR-5.4 Attachment preview & management (WRK-US-006) */}
          {/*
            focusedId drives the panel to highlight the attachment clicked in chat.
            TODO [Backend integration]: replace `attachments` with GET /attachments?ticketId=:id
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
          TODO [Backend integration]: onUpdate should call PATCH /tickets/:id
          and then re-fetch ticket data to replace ticketOverrides.
        */}
        {/* SCR-5.5 — position: sticky only on lg+; stacks normally on mobile */}
        <div className="col-12 col-lg-4">
          <div className="card border" style={{ position: 'sticky', top: 16 }}>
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

export default TicketWorkspace;
