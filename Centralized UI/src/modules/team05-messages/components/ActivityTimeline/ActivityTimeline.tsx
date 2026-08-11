// components/ActivityTimeline/ActivityTimeline.tsx
// SCR-5.3 — chronological audit log of all ticket events
// WRK-US-005
import React, { useState } from 'react';
import type { ActivityEvent, ActivityEventType } from '../../types/workspace.types';

function copyToClipboard(text: string, onCopied: () => void) {
  navigator.clipboard.writeText(text).then(onCopied).catch(() => undefined);
}

const EVENT_LABELS: Record<ActivityEventType, string> = {
  reply: 'Reply',
  note: 'Private Note',
  assignment: 'Assignment',
  field_change: 'Field Change',
  sla_event: 'SLA Event',
  automation: 'Automation',
};

const EVENT_ICONS: Record<ActivityEventType, string> = {
  reply: 'bi-reply',
  note: 'bi-lock',
  assignment: 'bi-person-check',
  field_change: 'bi-pencil',
  sla_event: 'bi-clock',
  automation: 'bi-gear',
};

const EVENT_COLORS: Record<ActivityEventType, string> = {
  reply: 'text-primary',
  note: 'text-warning',
  assignment: 'text-success',
  field_change: 'text-secondary',
  sla_event: 'text-danger',
  automation: 'text-info',
};

const ALL_FILTER = '__all__';

function formatTimestamp(iso: string): string {
  return new Date(iso).toLocaleString([], {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZoneName: 'short',
  });
}

interface ActivityTimelineProps {
  events: ActivityEvent[];
  isLoading?: boolean;
}

const ActivityTimeline: React.FC<ActivityTimelineProps> = ({ events, isLoading = false }) => {
  const [filter, setFilter] = useState<ActivityEventType | typeof ALL_FILTER>(ALL_FILTER);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  // tracks which correlation IDs were just copied (to show a brief "Copied!" tick)
  const [copiedIds, setCopiedIds] = useState<Set<string>>(new Set());

  const toggleExpand = (id: string) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });

  const allTypes = Array.from(new Set(events.map((e) => e.type)));
  const visible = filter === ALL_FILTER ? events : events.filter((e) => e.type === filter);

  return (
    <section aria-label="Activity timeline" className="mt-4">
      <div className="d-flex align-items-center justify-content-between mb-2 flex-wrap gap-2">
        <h2 className="h6 mb-0 fw-semibold">
          <i className="bi bi-clock-history me-1" aria-hidden="true" />
          Activity
        </h2>

        {/* Filter chips */}
        <div className="d-flex flex-wrap gap-1" role="group" aria-label="Filter by event type">
          <button
            type="button"
            className={`btn btn-sm ${filter === ALL_FILTER ? 'btn-dark' : 'btn-outline-secondary'}`}
            onClick={() => setFilter(ALL_FILTER)}
          >
            All
          </button>
          {allTypes.map((t) => (
            <button
              key={t}
              type="button"
              className={`btn btn-sm ${filter === t ? 'btn-dark' : 'btn-outline-secondary'}`}
              onClick={() => setFilter(t)}
            >
              {EVENT_LABELS[t]}
            </button>
          ))}
        </div>
      </div>

      {isLoading && (
        <div className="text-center text-muted py-4" aria-busy="true">
          <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />
          Loading activity…
        </div>
      )}

      {!isLoading && visible.length === 0 && (
        <p className="text-muted small text-center py-3">No events match this filter.</p>
      )}

      {!isLoading && visible.length > 0 && (
        <ol className="list-unstyled border-start border-2 ms-2 ps-3">
          {visible.map((event) => {
            const isExpanded = expanded.has(event.id);
            const hasDetail = event.before !== undefined || event.after !== undefined;

            return (
              <li key={event.id} className="mb-3 position-relative">
                {/* Timeline dot */}
                <span
                  className={`position-absolute ${EVENT_COLORS[event.type]}`}
                  style={{ left: -21, top: 3, fontSize: 14 }}
                  aria-hidden="true"
                >
                  <i className={`bi ${EVENT_ICONS[event.type]}`} />
                </span>

                <div className="d-flex align-items-start justify-content-between gap-2 flex-wrap">
                  <div>
                    <span className={`fw-semibold small ${EVENT_COLORS[event.type]}`}>
                      {EVENT_LABELS[event.type]}
                    </span>
                    {event.actor && (
                      <span className="text-muted small ms-1">
                        by{' '}
                        <span className="fw-medium text-dark">{event.actor.name}</span>
                      </span>
                    )}
                  </div>
                  <div className="d-flex align-items-center gap-2">
                    <time
                      dateTime={event.timestamp}
                      className="text-muted small"
                      title={formatTimestamp(event.timestamp)}
                    >
                      {formatTimestamp(event.timestamp)}
                    </time>
                    {hasDetail && (
                      <button
                        type="button"
                        className="btn btn-link btn-sm p-0 text-muted text-decoration-none"
                        onClick={() => toggleExpand(event.id)}
                        aria-expanded={isExpanded}
                        aria-label={isExpanded ? 'Collapse detail' : 'Expand detail'}
                      >
                        <i className={`bi ${isExpanded ? 'bi-chevron-up' : 'bi-chevron-down'}`} aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Before / After + Copy event ID (SCR-5.3 primary action) */}
                {isExpanded && hasDetail && (
                  <div className="mt-1 border rounded p-2 bg-light small">
                    {event.before !== undefined && (
                      <div>
                        <span className="text-muted me-1">Before:</span>
                        <span className="badge bg-secondary bg-opacity-25 text-dark">{event.before}</span>
                      </div>
                    )}
                    {event.after !== undefined && (
                      <div className="mt-1">
                        <span className="text-muted me-1">After:</span>
                        <span className="badge bg-success bg-opacity-25 text-dark">{event.after}</span>
                      </div>
                    )}
                    <div className="mt-1 d-flex align-items-center gap-2 flex-wrap">
                      <span className="text-muted">Correlation ID:</span>
                      <code className="user-select-all">{event.correlationId}</code>
                      <button
                        type="button"
                        className="btn btn-link btn-sm p-0 text-decoration-none small"
                        onClick={() => {
                          copyToClipboard(event.correlationId, () => {
                            setCopiedIds((prev) => {
                              const next = new Set(prev);
                              next.add(event.correlationId);
                              return next;
                            });
                            setTimeout(() => {
                              setCopiedIds((prev) => {
                                const next = new Set(prev);
                                next.delete(event.correlationId);
                                return next;
                              });
                            }, 1800);
                          });
                        }}
                        aria-label="Copy correlation ID to clipboard"
                      >
                        {copiedIds.has(event.correlationId) ? (
                          <><i className="bi bi-check2 text-success me-1" aria-hidden="true" />Copied!</>
                        ) : (
                          <><i className="bi bi-clipboard me-1" aria-hidden="true" />Copy</>
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
};

export default ActivityTimeline;
