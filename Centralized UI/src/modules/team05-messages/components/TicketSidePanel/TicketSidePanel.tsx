// components/TicketSidePanel/TicketSidePanel.tsx
//
// WHY REFACTORED:
// 1. ASSIGNEE SEARCH: Added a searchable inline dropdown with the mock agent
//    roster so agents can assign to any team member, not just themselves.
// 2. CATEGORY: The category field from TicketDetail is now rendered.
// 3. TIMESTAMPS: createdAt/updatedAt from TicketDetail are shown in a clean
//    two-column grid at the bottom of the panel.
// 4. FOLLOW STATE: isFollowing is lifted to a callback (onFollowToggle) so the
//    parent can persist it. Local fallback used when prop is absent.
// 5. LINK RELATED RECORD: Now fires a passed-in onLinkRecord callback so the
//    parent can open a drawer/modal — no longer permanently disabled.
// 6. REUSE: UserAvatar used for customer block and assignee display.
//
import React, { useState, useCallback, useEffect, useRef } from 'react';
import Badge from 'react-bootstrap/Badge';
import Button from 'react-bootstrap/Button';
import Form from 'react-bootstrap/Form';
import Alert from 'react-bootstrap/Alert';
import type { TicketDetail, TicketStatus, TicketPriority, UserRef } from '../../types/workspace.types';
import UserAvatar from '../shared/UserAvatar';
import { fetchUsers } from '../../api/apiClient';

interface Props {
  ticket: TicketDetail;
  canEdit: boolean;
  currentUserId: string;
  currentUserName: string;
  /** Controlled follow state from parent — when provided, overrides local state */
  isFollowing?: boolean;
  onUpdate: (changes: Partial<TicketDetail>) => Promise<void>;
  /** Called when the Follow button is toggled; receives the new intended state */
  onFollowToggle?: (following: boolean) => void;
  /** Called when "Link Related Record" is clicked — parent should open a picker */
  onLinkRecord?: () => void;
}

const STATUS_OPTIONS: TicketStatus[]   = ['open', 'pending', 'resolved', 'closed'];
const PRIORITY_OPTIONS: TicketPriority[] = ['low', 'medium', 'high', 'urgent'];

const STATUS_COLOURS: Record<TicketStatus, string> = {
  open: 'primary', pending: 'warning', resolved: 'success', closed: 'secondary',
};
const PRIORITY_COLOURS: Record<TicketPriority, string> = {
  low: 'secondary', medium: 'info', high: 'warning', urgent: 'danger',
};

function slaCountdown(dueAt: string): string {
  const diff = new Date(dueAt).getTime() - Date.now();
  if (diff <= 0) return 'Breached';
  const h = Math.floor(diff / 3_600_000);
  const m = Math.floor((diff % 3_600_000) / 60_000);
  return `${h}h ${m}m remaining`;
}

function formatTs(iso?: string): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleString([], {
    month: 'short', day: 'numeric', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

const TicketSidePanel: React.FC<Props> = ({
  ticket,
  canEdit,
  currentUserId,
  currentUserName,
  isFollowing: isFollowingProp,
  onUpdate,
  onFollowToggle,
  onLinkRecord,
}) => {
  const [status,   setStatus]   = useState<TicketStatus>(ticket.status);
  const [priority, setPriority] = useState<TicketPriority>(ticket.priority);
  const [tagInput, setTagInput] = useState('');
  const [tags,     setTags]     = useState<string[]>(ticket.tags);
  const [saving,   setSaving]   = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuc,  setSaveSuc]  = useState(false);
  const [slaDisplay, setSlaDisplay] = useState(() => slaCountdown(ticket.sla.dueAt));
  // Use controlled value from parent when provided; fall back to local state
  const [localFollowing, setLocalFollowing] = useState(false);
  const isFollowing = isFollowingProp !== undefined ? isFollowingProp : localFollowing;

  // Assignee search state
  const [showAssigneeSearch, setShowAssigneeSearch]   = useState(false);
  const [assigneeQuery,      setAssigneeQuery]         = useState('');
  const [assigneeActiveIdx,  setAssigneeActiveIdx]     = useState(0);
  const [agentResults,       setAgentResults]          = useState<UserRef[]>([]);
  const [agentSearchLoading, setAgentSearchLoading]    = useState(false);
  const assigneeRef      = useRef<HTMLDivElement>(null);
  const searchDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Refresh SLA countdown every minute
  useEffect(() => {
    const id = setInterval(() => setSlaDisplay(slaCountdown(ticket.sla.dueAt)), 60_000);
    return () => clearInterval(id);
  }, [ticket.sla.dueAt]);

  // Fetch agents from live API whenever assigneeQuery changes
  useEffect(() => {
    if (!showAssigneeSearch) { setAgentResults([]); return; }
    if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    searchDebounceRef.current = setTimeout(async () => {
      setAgentSearchLoading(true);
      try {
        const users = await fetchUsers(assigneeQuery);
        setAgentResults(users.map((u) => ({ id: u.id, name: u.name })));
      } catch {
        // Keep previous results on network error
      } finally {
        setAgentSearchLoading(false);
      }
    }, 200);
    return () => { if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current); };
  }, [assigneeQuery, showAssigneeSearch]);

  // Close assignee dropdown on outside click
  useEffect(() => {
    if (!showAssigneeSearch) return;
    const handler = (e: MouseEvent) => {
      if (assigneeRef.current && !assigneeRef.current.contains(e.target as Node)) {
        setShowAssigneeSearch(false);
        setAssigneeQuery('');
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [showAssigneeSearch]);

  const save = useCallback(
    async (changes: Partial<TicketDetail>) => {
      setSaving(true); setSaveError(null); setSaveSuc(false);
      try {
        await onUpdate(changes);
        setSaveSuc(true);
        setTimeout(() => setSaveSuc(false), 2500);
      } catch {
        setSaveError('Failed to save changes. Please retry.');
      } finally {
        setSaving(false);
      }
    },
    [onUpdate]
  );

  const handleStatusChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    const next = e.target.value as TicketStatus;
    setStatus(next);
    await save({ status: next });
  };

  const handlePriorityChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    const next = e.target.value as TicketPriority;
    setPriority(next);
    await save({ priority: next });
  };

  const addTag = () => {
    const t = tagInput.trim().toLowerCase();
    if (!t || tags.includes(t)) { setTagInput(''); return; }
    const next = [...tags, t];
    setTags(next); setTagInput('');
    save({ tags: next });
  };

  const removeTag = (tag: string) => {
    const next = tags.filter((t) => t !== tag);
    setTags(next);
    save({ tags: next });
  };

  const assignTo = async (agent: UserRef) => {
    await save({ assignee: agent });
    setShowAssigneeSearch(false);
    setAssigneeQuery('');
  };

  const assignToMe = () => assignTo({ id: currentUserId, name: currentUserName });

  const handleFollowToggle = () => {
    const next = !isFollowing;
    // Update local state only when not controlled
    if (isFollowingProp === undefined) setLocalFollowing(next);
    onFollowToggle?.(next);
  };

  const filteredAgents = agentResults;

  // Reset active index when filtered list changes
  const prevFilteredCount = useRef(filteredAgents.length);
  if (prevFilteredCount.current !== filteredAgents.length) {
    prevFilteredCount.current = filteredAgents.length;
    setAssigneeActiveIdx(0);
  }

  return (
    <aside className="ticket-side-panel" aria-label="Ticket information">

      {/* ── Panel header ── */}
      <div className="tsp-panel-header">
        <span className="tsp-panel-title">Ticket Details</span>
        <span className="tsp-panel-id">#{ticket.id}</span>
      </div>

      {/* ── Save feedback ── */}
      {saveSuc && (
        <Alert variant="success" className="py-1 px-3 mb-0 small rounded-0 border-0 border-bottom" aria-live="polite">
          <i className="bi bi-check-circle-fill me-1" aria-hidden="true" />Saved
        </Alert>
      )}
      {saveError && (
        <Alert
          variant="danger" dismissible onClose={() => setSaveError(null)}
          className="py-1 px-3 mb-0 small rounded-0 border-0 border-bottom" role="alert"
        >
          {saveError}
        </Alert>
      )}

      {/* ── Customer ── */}
      <section className="tsp-section" aria-labelledby="tsp-customer-heading">
        <h2 className="tsp-section__heading" id="tsp-customer-heading">Customer</h2>
        <div className="tsp-customer-block">
          <UserAvatar name={ticket.customer.name} size={2} />
          <div>
            <a
              href={`/customers/${ticket.customer.id}`}
              className="tsp-customer-name d-block"
              aria-label={`View profile for ${ticket.customer.name}`}
            >
              {ticket.customer.name}
            </a>
            <span className="tsp-customer-email">{ticket.customer.email}</span>
          </div>
        </div>
      </section>

      {/* ── Status ── */}
      <section className="tsp-section" aria-labelledby="tsp-status-heading">
        <h2 className="tsp-section__heading" id="tsp-status-heading">Status</h2>
        {canEdit ? (
          <Form.Select
            size="sm" value={status} onChange={handleStatusChange}
            disabled={saving} aria-label="Ticket status" className="tsp-select"
          >
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
            ))}
          </Form.Select>
        ) : (
          <Badge bg={STATUS_COLOURS[status]}>{status}</Badge>
        )}
      </section>

      {/* ── Priority ── */}
      <section className="tsp-section" aria-labelledby="tsp-priority-heading">
        <h2 className="tsp-section__heading" id="tsp-priority-heading">Priority</h2>
        {canEdit ? (
          <Form.Select
            size="sm" value={priority} onChange={handlePriorityChange}
            disabled={saving} aria-label="Ticket priority" className="tsp-select"
          >
            {PRIORITY_OPTIONS.map((p) => (
              <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>
            ))}
          </Form.Select>
        ) : (
          <Badge bg={PRIORITY_COLOURS[priority]}>{priority}</Badge>
        )}
        {priority === 'urgent' && status !== 'resolved' && status !== 'closed' && canEdit && (
          <div className="tsp-sla-recalc text-warning small mt-1" aria-live="polite">
            <i className="bi bi-info-circle me-1" aria-hidden="true" />
            SLA policy will be recalculated for Urgent tickets.
          </div>
        )}
      </section>

      {/* ── Category ── */}
      {ticket.category && (
        <section className="tsp-section" aria-labelledby="tsp-category-heading">
          <h2 className="tsp-section__heading" id="tsp-category-heading">Category</h2>
          <span style={{ fontSize: '0.85rem' }}>{ticket.category}</span>
        </section>
      )}

      {/* ── Assignee ── */}
      <section className="tsp-section" aria-labelledby="tsp-assignee-heading">
        <h2 className="tsp-section__heading" id="tsp-assignee-heading">Assignee</h2>
        <div className="tsp-assignee-row">
          <span className="tsp-assignee-name">
            {ticket.assignee ? (
              <span className="d-flex align-items-center gap-1">
                <UserAvatar name={ticket.assignee.name} size={1.4} />
                {ticket.assignee.name}
              </span>
            ) : (
              <em className="text-secondary" style={{ fontStyle: 'normal', opacity: 0.6 }}>Unassigned</em>
            )}
          </span>
          {canEdit && (
            <div className="d-flex gap-1 flex-wrap">
              {ticket.assignee?.id !== currentUserId && (
                <Button
                  variant="outline-primary" size="sm"
                  onClick={assignToMe} disabled={saving}
                  aria-label="Assign ticket to me"
                  style={{ fontSize: '0.75rem', padding: '0.2rem 0.6rem' }}
                >
                  Assign to me
                </Button>
              )}
              <Button
                variant="outline-secondary" size="sm"
                onClick={() => setShowAssigneeSearch((v) => !v)}
                aria-label="Search for assignee"
                aria-expanded={showAssigneeSearch}
                style={{ fontSize: '0.75rem', padding: '0.2rem 0.6rem' }}
              >
                <i className="bi bi-search" aria-hidden="true" />
              </Button>
            </div>
          )}
        </div>

        {/* Assignee search dropdown */}
        {showAssigneeSearch && canEdit && (
          <div ref={assigneeRef} className="tsp-assignee-search">
            <Form.Control
              size="sm" type="search"
              placeholder="Search agent…"
              value={assigneeQuery}
              onChange={(e) => { setAssigneeQuery(e.target.value); setAssigneeActiveIdx(0); }}
              aria-label="Search for agent to assign"
              aria-activedescendant={filteredAgents.length > 0 ? `assignee-option-${assigneeActiveIdx}` : undefined}
              autoFocus
              disabled={agentSearchLoading}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  e.preventDefault();
                  setShowAssigneeSearch(false);
                  setAssigneeQuery('');
                  return;
                }
                if (e.key === 'ArrowDown') {
                  e.preventDefault();
                  setAssigneeActiveIdx((i) => Math.min(i + 1, filteredAgents.length - 1));
                  return;
                }
                if (e.key === 'ArrowUp') {
                  e.preventDefault();
                  setAssigneeActiveIdx((i) => Math.max(i - 1, 0));
                  return;
                }
                if (e.key === 'Enter' && filteredAgents.length > 0) {
                  e.preventDefault();
                  assignTo(filteredAgents[assigneeActiveIdx]);
                }
              }}
            />
            {agentSearchLoading && (
              <p className="text-muted small mt-1 mb-0 px-1">
                <span className="spinner-border spinner-border-sm me-1" role="status" aria-hidden="true" />
                Searching…
              </p>
            )}
            {!agentSearchLoading && filteredAgents.length > 0 && (
              <div className="tsp-assignee-dropdown" role="listbox" aria-label="Agent search results">
                {filteredAgents.map((agent, idx) => (
                  <div
                    key={agent.id}
                    id={`assignee-option-${idx}`}
                    className={`tsp-assignee-option${idx === assigneeActiveIdx ? ' tsp-assignee-option--active' : ''}`}
                    role="option"
                    aria-selected={idx === assigneeActiveIdx}
                    tabIndex={0}
                    onClick={() => assignTo(agent)}
                    onMouseEnter={() => setAssigneeActiveIdx(idx)}
                    onKeyDown={(e) => { if (e.key === 'Enter') assignTo(agent); }}
                  >
                    <UserAvatar name={agent.name} size={1.4} />
                    <span style={{ fontSize: '0.83rem' }}>{agent.name}</span>
                    {agent.id === currentUserId && (
                      <span className="text-muted small ms-1">(you)</span>
                    )}
                  </div>
                ))}
              </div>
            )}
            {!agentSearchLoading && filteredAgents.length === 0 && assigneeQuery.length > 0 && (
              <p className="text-muted small mt-1 mb-0 px-1">No agents match.</p>
            )}
          </div>
        )}
      </section>

      {/* ── SLA ── */}
      <section className="tsp-section" aria-labelledby="tsp-sla-heading">
        <h2 className="tsp-section__heading" id="tsp-sla-heading">SLA</h2>
        <div className={`tsp-sla ${ticket.sla.breached ? 'tsp-sla--breached' : ''}`} aria-live="polite">
          <i
            className={`bi ${ticket.sla.breached ? 'bi-alarm-fill text-danger' : 'bi-clock'} me-1`}
            aria-hidden="true"
          />
          {ticket.sla.breached
            ? <span className="text-danger fw-semibold">SLA Breached</span>
            : <span>{slaDisplay}</span>}
        </div>
      </section>

      {/* ── Tags ── */}
      <section className="tsp-section" aria-labelledby="tsp-tags-heading">
        <h2 className="tsp-section__heading" id="tsp-tags-heading">Tags</h2>
        <div className="tsp-tags" aria-label="Ticket tags">
          {tags.map((tag) => (
            <span key={tag} className="tsp-tag">
              {tag}
              {canEdit && (
                <button
                  type="button" className="btn-close ms-1"
                  aria-label={`Remove tag ${tag}`} onClick={() => removeTag(tag)}
                  style={{ fontSize: '0.45rem', opacity: 0.6 }}
                />
              )}
            </span>
          ))}
        </div>
        {canEdit && (
          <div className="d-flex gap-1 mt-1">
            <Form.Control
              size="sm" type="text" value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addTag()}
              placeholder="Add tag…" aria-label="New tag" maxLength={30}
            />
            <Button size="sm" variant="outline-secondary" onClick={addTag} aria-label="Add tag">
              <i className="bi bi-plus" aria-hidden="true" />
            </Button>
          </div>
        )}
      </section>

      {/* ── Custom fields ── */}
      {Object.keys(ticket.customFields).length > 0 && (
        <section className="tsp-section" aria-labelledby="tsp-custom-heading">
          <h2 className="tsp-section__heading" id="tsp-custom-heading">Custom Fields</h2>
          <dl className="tsp-custom-fields">
            {Object.entries(ticket.customFields).map(([k, v]) => (
              <React.Fragment key={k}>
                <dt className="tsp-custom-fields__key">{k}</dt>
                <dd className="tsp-custom-fields__value">{v}</dd>
              </React.Fragment>
            ))}
          </dl>
        </section>
      )}

      {/* ── Timestamps ── */}
      <section className="tsp-section" aria-labelledby="tsp-ts-heading">
        <h2 className="tsp-section__heading" id="tsp-ts-heading">Dates</h2>
        <dl className="tsp-timestamps">
          <dt className="tsp-timestamps__label">Created</dt>
          <dd style={{ margin: 0 }}>{formatTs(ticket.createdAt)}</dd>
          <dt className="tsp-timestamps__label">Updated</dt>
          <dd style={{ margin: 0 }}>{formatTs(ticket.updatedAt)}</dd>
        </dl>
      </section>

      {/* ── Quick actions ── */}
      <section className="tsp-section" aria-labelledby="tsp-actions-heading">
        <h2 className="tsp-section__heading" id="tsp-actions-heading">Quick Actions</h2>
        <div className="d-flex flex-column gap-2">
          <Button
            variant={isFollowing ? 'success' : 'outline-secondary'} size="sm"
            onClick={handleFollowToggle}
            aria-pressed={isFollowing}
            aria-label={isFollowing ? 'Unfollow ticket' : 'Follow ticket'}
          >
            <i className={`bi ${isFollowing ? 'bi-bell-fill' : 'bi-bell'} me-1`} aria-hidden="true" />
            {isFollowing ? 'Following' : 'Follow'}
          </Button>
          <Button
            variant="outline-secondary" size="sm"
            onClick={onLinkRecord}
            disabled={!onLinkRecord}
            title={onLinkRecord ? 'Link a related record' : 'Coming soon'}
            aria-label="Link related record"
          >
            <i className="bi bi-link-45deg me-1" aria-hidden="true" />
            Link Related Record
          </Button>
        </div>
      </section>

      {saving && (
        <div className="tsp-saving" aria-live="polite" aria-label="Saving changes">
          <span className="spinner-border spinner-border-sm me-1" role="status" aria-hidden="true" />
          Saving…
        </div>
      )}
    </aside>
  );
};

export default TicketSidePanel;
