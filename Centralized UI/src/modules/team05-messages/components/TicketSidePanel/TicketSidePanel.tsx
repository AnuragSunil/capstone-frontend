// components/TicketSidePanel/TicketSidePanel.tsx
// SCR-5.5 — editable ticket metadata sidebar
// WRK-US-001, WRK-US-005
import React, { useState } from 'react';
import type { TicketDetail } from '../../types/workspace.types';

interface TicketSidePanelProps {
  ticket: TicketDetail;
  onUpdate?: (partial: Partial<TicketDetail>) => void;
}

const STATUS_COLORS: Record<TicketDetail['status'], string> = {
  open: 'bg-success',
  pending: 'bg-warning text-dark',
  resolved: 'bg-info text-dark',
  closed: 'bg-secondary',
};

const PRIORITY_COLORS: Record<TicketDetail['priority'], string> = {
  low: 'bg-secondary',
  medium: 'bg-primary',
  high: 'bg-warning text-dark',
  urgent: 'bg-danger',
};

const STATUSES: TicketDetail['status'][] = ['open', 'pending', 'resolved', 'closed'];
const PRIORITIES: TicketDetail['priority'][] = ['low', 'medium', 'high', 'urgent'];

const TicketSidePanel: React.FC<TicketSidePanelProps> = ({ ticket, onUpdate }) => {
  const [editingField, setEditingField] = useState<string | null>(null);

  const slaDate = new Date(ticket.sla.dueAt);
  const slaLabel = slaDate.toLocaleString([], {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });

  const commitEdit = () => {
    setEditingField(null);
    // onUpdate called by individual handlers below
  };

  return (
    <aside aria-label="Ticket information panel" className="h-100">
      {/* Header */}
      <div className="border-bottom pb-2 mb-3">
        <div className="d-flex align-items-center justify-content-between">
          <span className="small fw-semibold text-muted text-uppercase tracking-wide">Ticket</span>
          <span className="small text-muted">{ticket.id}</span>
        </div>
        <h2 className="h6 mt-1 mb-0 text-truncate" title={ticket.subject}>{ticket.subject}</h2>
      </div>

      {/* Status */}
      <div className="mb-3">
        <label className="form-label small text-muted fw-semibold mb-1" htmlFor="panel-status">
          Status
        </label>
        {editingField === 'status' ? (
          <select
            id="panel-status"
            className="form-select form-select-sm"
            defaultValue={ticket.status}
            onBlur={(e) => {
              onUpdate?.({ status: e.target.value as TicketDetail['status'] });
              commitEdit();
            }}
            autoFocus
          >
            {STATUSES.map((s) => (
              <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
            ))}
          </select>
        ) : (
          <div
            role="button"
            tabIndex={0}
            className="d-inline-flex align-items-center gap-2"
            onClick={() => setEditingField('status')}
            onKeyDown={(e) => { if (e.key === 'Enter') setEditingField('status'); }}
            aria-label={`Status: ${ticket.status}. Click to edit.`}
          >
            <span className={`badge ${STATUS_COLORS[ticket.status]}`}>
              {ticket.status.charAt(0).toUpperCase() + ticket.status.slice(1)}
            </span>
            <i className="bi bi-pencil text-muted small" aria-hidden="true" />
          </div>
        )}
      </div>

      {/* Priority */}
      <div className="mb-3">
        <label className="form-label small text-muted fw-semibold mb-1" htmlFor="panel-priority">
          Priority
        </label>
        {editingField === 'priority' ? (
          <select
            id="panel-priority"
            className="form-select form-select-sm"
            defaultValue={ticket.priority}
            onBlur={(e) => {
              onUpdate?.({ priority: e.target.value as TicketDetail['priority'] });
              commitEdit();
            }}
            autoFocus
          >
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>
            ))}
          </select>
        ) : (
          <div
            role="button"
            tabIndex={0}
            className="d-inline-flex align-items-center gap-2"
            onClick={() => setEditingField('priority')}
            onKeyDown={(e) => { if (e.key === 'Enter') setEditingField('priority'); }}
            aria-label={`Priority: ${ticket.priority}. Click to edit.`}
          >
            <span className={`badge ${PRIORITY_COLORS[ticket.priority]}`}>
              {ticket.priority.charAt(0).toUpperCase() + ticket.priority.slice(1)}
            </span>
            <i className="bi bi-pencil text-muted small" aria-hidden="true" />
          </div>
        )}
      </div>

      {/* Customer */}
      <div className="mb-3">
        <div className="small text-muted fw-semibold mb-1">Customer</div>
        <div className="d-flex align-items-center gap-2">
          <span
            className="rounded-circle d-flex align-items-center justify-content-center bg-primary text-white flex-shrink-0 small"
            style={{ width: 28, height: 28, fontSize: 12 }}
            aria-hidden="true"
          >
            {ticket.customer.name.charAt(0)}
          </span>
          <div>
            <div className="small fw-medium">{ticket.customer.name}</div>
            <div className="text-muted" style={{ fontSize: '0.75rem' }}>{ticket.customer.email}</div>
          </div>
        </div>
      </div>

      {/* Assignee */}
      <div className="mb-3">
        <div className="small text-muted fw-semibold mb-1">Assigned to</div>
        {ticket.assignee ? (
          <div className="d-flex align-items-center gap-2">
            <span
              className="rounded-circle d-flex align-items-center justify-content-center bg-success text-white flex-shrink-0 small"
              style={{ width: 28, height: 28, fontSize: 12 }}
              aria-hidden="true"
            >
              {ticket.assignee.name.charAt(0)}
            </span>
            <span className="small">{ticket.assignee.name}</span>
          </div>
        ) : (
          <span className="small text-muted">Unassigned</span>
        )}
      </div>

      {/* SLA */}
      <div className="mb-3">
        <div className="small text-muted fw-semibold mb-1">SLA Due</div>
        <div className="d-flex align-items-center gap-2">
          <i
            className={`bi ${ticket.sla.breached ? 'bi-exclamation-circle text-danger' : 'bi-clock text-success'}`}
            aria-hidden="true"
          />
          <span className={`small ${ticket.sla.breached ? 'text-danger fw-semibold' : ''}`}>
            {slaLabel}
            {ticket.sla.breached && <span className="ms-1 badge bg-danger">Breached</span>}
          </span>
        </div>
      </div>

      {/* Category */}
      <div className="mb-3">
        <div className="small text-muted fw-semibold mb-1">Category</div>
        <span className="small">{ticket.category}</span>
      </div>

      {/* Tags */}
      <div className="mb-3">
        <div className="small text-muted fw-semibold mb-1">Tags</div>
        <div className="d-flex flex-wrap gap-1">
          {ticket.tags.map((tag) => (
            <span key={tag} className="badge bg-light text-dark border small">{tag}</span>
          ))}
        </div>
      </div>

      {/* Custom fields */}
      {Object.keys(ticket.customFields).length > 0 && (
        <div className="mb-3">
          <div className="small text-muted fw-semibold mb-1">Custom Fields</div>
          <dl className="row g-1 mb-0 small">
            {Object.entries(ticket.customFields).map(([key, val]) => (
              <React.Fragment key={key}>
                <dt className="col-5 fw-normal text-muted">{key}</dt>
                <dd className="col-7 mb-0">{val}</dd>
              </React.Fragment>
            ))}
          </dl>
        </div>
      )}
    </aside>
  );
};

export default TicketSidePanel;
