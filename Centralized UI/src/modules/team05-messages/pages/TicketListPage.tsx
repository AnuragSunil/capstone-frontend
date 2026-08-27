// pages/TicketListPage.tsx
//
// WHY BUILT:
// MessagesHome was a dead stub that directly rendered TicketWorkspace with no
// way for the user to choose a ticket. This page replaces it with a proper
// entry point: a searchable, filterable ticket list.
//
// WHY onSelectTicket PROP INSTEAD OF useNavigate:
// The shell registers /conversations as a single leaf route. There is no
// /conversations/:ticketId route in the React Router tree, so calling
// navigate("/conversations/TCK-xxx") would hit the shell's * catch-all and
// show 404. Sub-routing is handled by MessagesHome via internal state.
// TicketListPage calls onSelectTicket(ticketId) and MessagesHome swaps views.
//
// States handled:
//   loading   — skeleton rows
//   error     — retry button
//   empty     — filtered empty state
//   no-access — permission-limited empty state
//   normal    — filterable table
//
import React, { useState, useMemo, useEffect, useCallback } from 'react';
import Form from 'react-bootstrap/Form';

import { fetchTicketList } from '../api/apiClient';
import { adaptTicket } from '../api/adapters';
import StatusBadge from '../components/shared/StatusBadge';
import PriorityBadge from '../components/shared/PriorityBadge';
import type { TicketStatus, TicketPriority, TicketDetail } from '../types/workspace.types';

import '../styles/ticket-workspace.scss';

// ── Helpers ─────────────────────────────────────────────────────────────────

function slaLabel(ticket: TicketDetail): { text: string; cls: string } {
  if (ticket.sla.breached) return { text: 'Breached', cls: 'ticket-list-page__sla--breach' };
  const diff = new Date(ticket.sla.dueAt).getTime() - Date.now();
  if (diff <= 0) return { text: 'Breached', cls: 'ticket-list-page__sla--breach' };
  const h = Math.floor(diff / 3_600_000);
  if (h < 2) return { text: `${h}h remaining`, cls: 'ticket-list-page__sla--warn' };
  return { text: `${h}h remaining`, cls: 'ticket-list-page__sla--ok' };
}

const ALL_STATUSES: TicketStatus[]   = ['open', 'pending', 'resolved', 'closed'];
const ALL_PRIORITIES: TicketPriority[] = ['low', 'medium', 'high', 'urgent'];

// ── Skeleton row ─────────────────────────────────────────────────────────────
const SkeletonRow: React.FC = () => (
  <tr className="ticket-list-page__skeleton-row">
    {[200, 120, 80, 80, 100, 100].map((w, i) => (
      <td key={i}>
        <div
          className={`ticket-list-page__skeleton-line${w <= 80 ? ' ticket-list-page__skeleton-line--sm' : w <= 120 ? ' ticket-list-page__skeleton-line--md' : ' ticket-list-page__skeleton-line--lg'}`}
          style={{ width: w }}
        />
      </td>
    ))}
  </tr>
);

// ── Component ────────────────────────────────────────────────────────────────

interface ListState {
  status: 'loading' | 'success' | 'error' | 'no-access';
  tickets: TicketDetail[];
}

interface Props {
  /** Called when the user selects a ticket row. MessagesHome swaps to TicketWorkspace. */
  onSelectTicket: (ticketId: string) => void;
}

const TicketListPage: React.FC<Props> = ({ onSelectTicket }) => {
  const [listState, setListState] = useState<ListState>({ status: 'loading', tickets: [] });

  const loadTickets = useCallback(async () => {
    setListState({ status: 'loading', tickets: [] });
    try {
      const result = await fetchTicketList({ limit: 50 });
      const adapted = result.items.map((raw) => adaptTicket(raw));
      setListState({ status: 'success', tickets: adapted });
    } catch {
      setListState({ status: 'error', tickets: [] });
    }
  }, []);

  useEffect(() => { loadTickets(); }, [loadTickets]);

  const [search,          setSearch]          = useState('');
  const [statusFilters,   setStatusFilters]   = useState<Set<TicketStatus>>(new Set(ALL_STATUSES));
  const [priorityFilters, setPriorityFilters] = useState<Set<TicketPriority>>(new Set(ALL_PRIORITIES));

  const toggleStatus = (s: TicketStatus) =>
    setStatusFilters((prev) => {
      const next = new Set(prev);
      next.has(s) ? next.delete(s) : next.add(s);
      return next;
    });

  const togglePriority = (p: TicketPriority) =>
    setPriorityFilters((prev) => {
      const next = new Set(prev);
      next.has(p) ? next.delete(p) : next.add(p);
      return next;
    });

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return listState.tickets.filter((t) => {
      if (!statusFilters.has(t.status)) return false;
      if (!priorityFilters.has(t.priority)) return false;
      if (q && !t.subject.toLowerCase().includes(q) && !t.id.toLowerCase().includes(q) && !t.customer.name.toLowerCase().includes(q))
        return false;
      return true;
    });
  }, [listState.tickets, statusFilters, priorityFilters, search]);

  // ── Loading state ──────────────────────────────────────────────────────────
  if (listState.status === 'loading') {
    return (
      <div className="ticket-list-page">
        <div className="ticket-list-page__table-wrap">
          <table className="ticket-list-page__table">
            <thead className="ticket-list-page__thead">
              <tr>
                {['Ticket', 'Subject', 'Status', 'Priority', 'Assignee', 'SLA'].map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>{[1,2,3,4,5].map((i) => <SkeletonRow key={i} />)}</tbody>
          </table>
        </div>
      </div>
    );
  }

  // ── Error state ────────────────────────────────────────────────────────────
  if (listState.status === 'error') {
    return (
      <div className="ticket-list-page">
        <div className="ticket-list-page__error">
          <i className="bi bi-wifi-off display-4 text-muted" aria-hidden="true" />
          <p className="mb-2">Couldn't load conversations.</p>
          <button className="btn btn-sm btn-outline-secondary" onClick={loadTickets}>Retry</button>
        </div>
      </div>
    );
  }

  // ── No-access state ────────────────────────────────────────────────────────
  if (listState.status === 'no-access') {
    return (
      <div className="ticket-list-page">
        <div className="ticket-list-page__error">
          <i className="bi bi-shield-lock display-4 text-muted" aria-hidden="true" />
          <p>You don't have permission to view conversations.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="ticket-list-page" aria-label="Conversations list">

      {/* ── Toolbar ── */}
      <div className="ticket-list-page__toolbar">
        <Form.Control
          type="search"
          size="sm"
          placeholder="Search by subject, ID, or customer…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="ticket-list-page__search"
          aria-label="Search tickets"
        />

        <div className="ticket-list-page__filters" role="group" aria-label="Status filters">
          {ALL_STATUSES.map((s) => (
            <button
              key={s}
              type="button"
              className={`ticket-list-page__filter-chip ${statusFilters.has(s) ? 'ticket-list-page__filter-chip--active' : ''}`}
              onClick={() => toggleStatus(s)}
              aria-pressed={statusFilters.has(s)}
            >
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </button>
          ))}
        </div>

        <div className="ticket-list-page__filters" role="group" aria-label="Priority filters">
          {ALL_PRIORITIES.map((p) => (
            <button
              key={p}
              type="button"
              className={`ticket-list-page__filter-chip ${priorityFilters.has(p) ? 'ticket-list-page__filter-chip--active' : ''}`}
              onClick={() => togglePriority(p)}
              aria-pressed={priorityFilters.has(p)}
            >
              <i className="bi bi-flag-fill me-1" aria-hidden="true" />
              {p.charAt(0).toUpperCase() + p.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* ── Table ── */}
      {filtered.length === 0 ? (
        <div className="ticket-list-page__empty" role="status">
          <i className="bi bi-inbox display-4 text-muted" aria-hidden="true" />
          <p>No tickets match your current filters.</p>
          <button
            type="button"
            className="btn btn-sm btn-outline-secondary"
            onClick={() => {
              setSearch('');
              setStatusFilters(new Set(ALL_STATUSES));
              setPriorityFilters(new Set(ALL_PRIORITIES));
            }}
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="ticket-list-page__table-wrap">
          <table
            className="ticket-list-page__table"
            aria-label={`${filtered.length} ticket${filtered.length !== 1 ? 's' : ''}`}
          >
            <thead className="ticket-list-page__thead">
              <tr>
                <th scope="col">Ticket</th>
                <th scope="col">Subject &amp; Preview</th>
                <th scope="col">Customer</th>
                <th scope="col">Status</th>
                <th scope="col">Priority</th>
                <th scope="col">Assignee</th>
                <th scope="col">SLA</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((ticket) => {
                const sla = slaLabel(ticket);
                return (
                  <tr
                    key={ticket.id}
                    className="ticket-list-page__row"
                    onClick={() => onSelectTicket(ticket.id)}
                    role="button"
                    tabIndex={0}
                    aria-label={`Open ticket ${ticket.id}: ${ticket.subject}`}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectTicket(ticket.id);
                      }
                    }}
                  >
                    <td>
                      <code style={{ fontSize: '0.78rem' }}>{ticket.id}</code>
                    </td>
                    <td>
                      <div className="ticket-list-page__subject">{ticket.subject}</div>
                      {ticket.latestMessagePreview && (
                        <div className="ticket-list-page__preview">
                          {ticket.latestMessagePreview}
                        </div>
                      )}
                    </td>
                    <td style={{ fontSize: '0.8rem' }}>{ticket.customer.name}</td>
                    <td><StatusBadge status={ticket.status} /></td>
                    <td><PriorityBadge priority={ticket.priority} showIcon={false} /></td>
                    <td style={{ fontSize: '0.8rem' }}>
                      {ticket.assignee ? ticket.assignee.name : (
                        <em className="text-muted">Unassigned</em>
                      )}
                    </td>
                    <td>
                      <span className={`ticket-list-page__sla ${sla.cls}`}>
                        {sla.text}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default TicketListPage;
