// ─── MOCK DATA — replace with real API ───────────────────────────────────────
// TODO [Backend integration]:
//   Replace with: GET /tickets/:id/activities
//   This list is append-only (audit log); never mutate existing events.
//   When an agent sends a reply, creates a note, changes a field, or the SLA
//   breaches, the server emits a new ActivityEvent — append it to this list.
//   Pagination: the API returns events newest-first with a cursor;
//   implement "load more" when event count exceeds ~50.
// ─────────────────────────────────────────────────────────────────────────────
import type { ActivityEvent } from '../types/workspace.types';

export const mockActivities: ActivityEvent[] = [
  // Ticket created and assigned (WRK-US-005: assignment event)
  {
    id: 'act-1',
    type: 'assignment',
    actor: { id: 'system', name: 'System' },
    timestamp: '2026-08-10T09:08:00Z',
    before: 'Unassigned',
    after: 'Anurag Sunil',
    correlationId: 'corr-a0',
  },
  // Priority changed (WRK-US-005: field_change event)
  {
    id: 'act-2',
    type: 'field_change',
    actor: { id: 'agent-07', name: 'Anurag Sunil' },
    timestamp: '2026-08-10T09:10:00Z',
    before: 'medium',
    after: 'high',
    correlationId: 'corr-a1',
  },
  // Customer sent first reply (WRK-US-005: reply event)
  {
    id: 'act-3',
    type: 'reply',
    actor: { id: 'cust-201', name: 'Priya Raman' },
    timestamp: '2026-08-10T09:15:00Z',
    correlationId: 'corr-a2',
  },
  // SLA warning triggered (WRK-US-005: sla_event)
  {
    id: 'act-4',
    type: 'sla_event',
    actor: null, // system-generated, no human actor
    timestamp: '2026-08-10T09:16:00Z',
    before: 'Within SLA',
    after: 'SLA due in 4h',
    correlationId: 'corr-a3',
  },
  // Agent wrote a private note mentioning a colleague (WRK-US-005: note event)
  {
    id: 'act-5',
    type: 'note',
    actor: { id: 'agent-07', name: 'Anurag Sunil' },
    timestamp: '2026-08-10T09:20:00Z',
    correlationId: 'corr-a4',
  },
  // Agent sent a public reply (WRK-US-005: reply event)
  {
    id: 'act-6',
    type: 'reply',
    actor: { id: 'agent-07', name: 'Anurag Sunil' },
    timestamp: '2026-08-10T09:25:00Z',
    correlationId: 'corr-a5',
  },
  // Automation routed to queue (WRK-US-005: automation event)
  {
    id: 'act-7',
    type: 'automation',
    actor: null,
    timestamp: '2026-08-10T09:26:00Z',
    before: 'Queue: General',
    after: 'Queue: Identity & Access',
    correlationId: 'corr-a6',
  },
];
