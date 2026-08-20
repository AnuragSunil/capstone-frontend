// components/ActivityTimeline/ActivityTimeline.tsx
import React, { useState, useMemo } from 'react';
import Badge from 'react-bootstrap/Badge';
import Button from 'react-bootstrap/Button';
import Form from 'react-bootstrap/Form';
import type { ActivityEvent, ActivityEventType } from '../../types/workspace.types';

interface Props {
  events: ActivityEvent[];
  status: 'loading' | 'success' | 'error' | 'empty';
}

const EVENT_LABELS: Record<ActivityEventType, { label: string; icon: string; badgeVariant: string }> = {
  reply:       { label: 'Reply',        icon: 'bi-reply',              badgeVariant: 'primary'   },
  note:        { label: 'Note',         icon: 'bi-lock',               badgeVariant: 'warning'   },
  assignment:  { label: 'Assignment',   icon: 'bi-person-check',       badgeVariant: 'info'      },
  field_change:{ label: 'Field Update', icon: 'bi-pencil-square',      badgeVariant: 'secondary' },
  sla_event:   { label: 'SLA',          icon: 'bi-clock-history',      badgeVariant: 'danger'    },
  automation:  { label: 'Automation',   icon: 'bi-lightning-charge',   badgeVariant: 'success'   },
};

const ALL_TYPES: ActivityEventType[] = ['reply', 'note', 'assignment', 'field_change', 'sla_event', 'automation'];

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString([], {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

const ActivityTimeline: React.FC<Props> = ({ events, status }) => {
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [selectedTypes, setSelectedTypes] = useState<Set<ActivityEventType>>(new Set(ALL_TYPES));
  const [correlationSearch, setCorrelationSearch] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const toggleExpand = (id: string) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) { next.delete(id); } else { next.add(id); }
      return next;
    });

  const toggleType = (type: ActivityEventType) =>
    setSelectedTypes((prev) => {
      const next = new Set(prev);
      if (next.has(type)) { next.delete(type); } else { next.add(type); }
      return next;
    });

  const copyCorrelationId = (id: string) => {
    navigator.clipboard.writeText(id).then(() => {
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    });
  };

  const filtered = useMemo(() => {
    return events
      .filter((e) => selectedTypes.has(e.type))
      .filter((e) =>
        correlationSearch
          ? e.correlationId.toLowerCase().includes(correlationSearch.toLowerCase())
          : true
      )
      // Newest first
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }, [events, selectedTypes, correlationSearch]);

  // ── Loading skeleton ──────────────────────────────────────────────────────
  if (status === 'loading') {
    return (
      <div className="activity-timeline activity-timeline--loading" aria-busy="true">
        {[1, 2, 3].map((i) => (
          <div key={i} className="activity-timeline__skeleton-row">
            <div className="activity-timeline__skeleton-dot" />
            <div className="activity-timeline__skeleton-line" />
          </div>
        ))}
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="activity-timeline activity-timeline--error" role="alert">
        <i className="bi bi-exclamation-triangle-fill me-2" aria-hidden="true" />
        Failed to load activity log.
      </div>
    );
  }

  return (
    <section className="activity-timeline" aria-label="Activity timeline">
      {/* ── Controls ── */}
      <div className="activity-timeline__controls">
        {/* Type filter */}
        <div className="activity-timeline__type-filters" role="group" aria-label="Filter by event type">
          {ALL_TYPES.map((type) => {
            const meta = EVENT_LABELS[type];
            const active = selectedTypes.has(type);
            return (
              <button
                key={type}
                type="button"
                className={`activity-timeline__type-chip ${active ? 'active' : ''}`}
                onClick={() => toggleType(type)}
                aria-pressed={active}
                aria-label={`${active ? 'Hide' : 'Show'} ${meta.label} events`}
              >
                <i className={`bi ${meta.icon} me-1`} aria-hidden="true" />
                {meta.label}
              </button>
            );
          })}
        </div>

        {/* Correlation ID search */}
        <Form.Control
          type="search"
          size="sm"
          placeholder="Search by correlation ID…"
          value={correlationSearch}
          onChange={(e) => setCorrelationSearch(e.target.value)}
          className="activity-timeline__corr-search mt-2"
          aria-label="Search by correlation ID"
        />
      </div>

      {/* ── Event list ── */}
      {filtered.length === 0 ? (
        <p className="text-muted text-center py-3">No events match the current filters.</p>
      ) : (
        <ol className="activity-timeline__list" aria-label="Activity events">
          {filtered.map((event) => {
            const meta = EVENT_LABELS[event.type];
            const isExpanded = expanded.has(event.id);

            return (
              <li key={event.id} className="activity-timeline__event">
                {/* Dot + connector */}
                <span className="activity-timeline__dot" aria-hidden="true" />

                <div className="activity-timeline__event-body">
                  {/* Summary row */}
                  <div className="activity-timeline__event-summary">
                    <Badge bg={meta.badgeVariant} className="me-2">
                      <i className={`bi ${meta.icon} me-1`} aria-hidden="true" />
                      {meta.label}
                    </Badge>
                    <span className="activity-timeline__actor">
                      {event.actor ? event.actor.name : <em className="text-muted">System</em>}
                    </span>
                    {event.before && event.after && (
                      <span className="activity-timeline__change ms-2">
                        <span className="activity-timeline__before">{event.before}</span>
                        <i className="bi bi-arrow-right mx-1" aria-hidden="true" />
                        <span className="activity-timeline__after">{event.after}</span>
                      </span>
                    )}
                    <span className="activity-timeline__time ms-auto">
                      {formatDateTime(event.timestamp)}
                    </span>
                    <Button
                      variant="link"
                      size="sm"
                      className="activity-timeline__expand-btn p-0 ms-2"
                      onClick={() => toggleExpand(event.id)}
                      aria-expanded={isExpanded}
                      aria-controls={`event-detail-${event.id}`}
                      aria-label={isExpanded ? 'Collapse event detail' : 'Expand event detail'}
                    >
                      <i className={`bi bi-chevron-${isExpanded ? 'up' : 'down'}`} aria-hidden="true" />
                    </Button>
                  </div>

                  {/* Expanded detail */}
                  {isExpanded && (
                    <div
                      id={`event-detail-${event.id}`}
                      className="activity-timeline__event-detail"
                    >
                      <code className="activity-timeline__corr-id">
                        corr: {event.correlationId}
                      </code>
                      <Button
                        variant="link"
                        size="sm"
                        className="p-0 ms-2"
                        onClick={() => copyCorrelationId(event.correlationId)}
                        aria-label="Copy correlation ID"
                      >
                        <i
                          className={`bi ${copiedId === event.correlationId ? 'bi-check-lg text-success' : 'bi-clipboard'}`}
                          aria-hidden="true"
                        />
                        {copiedId === event.correlationId ? ' Copied' : ' Copy'}
                      </Button>
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
};

export default ActivityTimeline;
