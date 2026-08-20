import type { ActivityEvent } from '../types/workspace.types';

// ── TCK-10432 — SSO / password reset ─────────────────────────────────────────
const activities10432: ActivityEvent[] = [
  {
    id: 'act-10432-1',
    type: 'field_change',
    actor: { id: 'agent-07', name: 'Anurag Sunil' },
    timestamp: '2026-08-10T09:10:00Z',
    before: 'Status: New',
    after: 'Status: Open',
    correlationId: 'corr-10432-a1',
  },
  {
    id: 'act-10432-2',
    type: 'assignment',
    actor: { id: 'agent-07', name: 'Anurag Sunil' },
    timestamp: '2026-08-10T09:10:30Z',
    before: 'Unassigned',
    after: 'Anurag Sunil',
    correlationId: 'corr-10432-a2',
  },
  {
    id: 'act-10432-3',
    type: 'reply',
    actor: { id: 'cust-201', name: 'Priya Raman' },
    timestamp: '2026-08-10T09:15:00Z',
    correlationId: 'corr-10432-a3',
  },
  {
    id: 'act-10432-4',
    type: 'sla_event',
    actor: null,
    timestamp: '2026-08-10T09:16:00Z',
    before: 'Within SLA',
    after: 'SLA due in 4h',
    correlationId: 'corr-10432-a4',
  },
];

// ── TCK-10433 — Invoice missing ───────────────────────────────────────────────
const activities10433: ActivityEvent[] = [
  {
    id: 'act-10433-1',
    type: 'assignment',
    actor: { id: 'agent-12', name: 'Divya Krishnan' },
    timestamp: '2026-08-09T14:02:00Z',
    before: 'Unassigned',
    after: 'Divya Krishnan',
    correlationId: 'corr-10433-a1',
  },
  {
    id: 'act-10433-2',
    type: 'reply',
    actor: { id: 'cust-202', name: 'Arun Kapoor' },
    timestamp: '2026-08-09T14:05:00Z',
    correlationId: 'corr-10433-a2',
  },
  {
    id: 'act-10433-3',
    type: 'field_change',
    actor: { id: 'agent-12', name: 'Divya Krishnan' },
    timestamp: '2026-08-09T15:00:00Z',
    before: 'Status: Open',
    after: 'Status: Pending',
    correlationId: 'corr-10433-a3',
  },
  {
    id: 'act-10433-4',
    type: 'automation',
    actor: null,
    timestamp: '2026-08-09T15:01:00Z',
    before: 'SLA: 48h',
    after: 'SLA: recalculated for Pending',
    correlationId: 'corr-10433-a4',
  },
];

// ── TCK-10434 — App crash (urgent / SLA breached) ─────────────────────────────
const activities10434: ActivityEvent[] = [
  {
    id: 'act-10434-1',
    type: 'sla_event',
    actor: null,
    timestamp: '2026-08-10T07:31:00Z',
    before: 'Within SLA',
    after: 'SLA Breached',
    correlationId: 'corr-10434-a1',
  },
  {
    id: 'act-10434-2',
    type: 'reply',
    actor: { id: 'cust-203', name: 'Neha Sharma' },
    timestamp: '2026-08-10T07:35:00Z',
    correlationId: 'corr-10434-a2',
  },
  {
    id: 'act-10434-3',
    type: 'field_change',
    actor: { id: 'agent-07', name: 'Anurag Sunil' },
    timestamp: '2026-08-10T07:52:00Z',
    before: 'Priority: High',
    after: 'Priority: Urgent',
    correlationId: 'corr-10434-a3',
  },
];

// ── TCK-10435 — CSV export (resolved) ────────────────────────────────────────
const activities10435: ActivityEvent[] = [
  {
    id: 'act-10435-1',
    type: 'assignment',
    actor: { id: 'agent-03', name: 'Rahul Mehra' },
    timestamp: '2026-08-08T11:02:00Z',
    before: 'Unassigned',
    after: 'Rahul Mehra',
    correlationId: 'corr-10435-a1',
  },
  {
    id: 'act-10435-2',
    type: 'reply',
    actor: { id: 'agent-03', name: 'Rahul Mehra' },
    timestamp: '2026-08-09T09:40:00Z',
    correlationId: 'corr-10435-a2',
  },
  {
    id: 'act-10435-3',
    type: 'field_change',
    actor: { id: 'agent-03', name: 'Rahul Mehra' },
    timestamp: '2026-08-09T09:44:00Z',
    before: 'Status: Open',
    after: 'Status: Resolved',
    correlationId: 'corr-10435-a3',
  },
];

// ── Named export kept for backward-compat ─────────────────────────────────────
export const mockActivities: ActivityEvent[] = activities10432;

// ── Keyed map — consumed by TicketWorkspace ───────────────────────────────────
export const mockActivitiesByTicketId: Record<string, ActivityEvent[]> = {
  'TCK-10432': activities10432,
  'TCK-10433': activities10433,
  'TCK-10434': activities10434,
  'TCK-10435': activities10435,
};
