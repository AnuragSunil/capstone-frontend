import type { TicketDetail } from '../types/workspace.types';

// ── Individual ticket records ─────────────────────────────────────────────────

const tck10432: TicketDetail = {
  id: 'TCK-10432',
  subject: 'Unable to reset password via SSO login',
  status: 'open',
  priority: 'high',
  customer: { id: 'cust-201', name: 'Priya Raman', email: 'priya.raman@example.com' },
  assignee: { id: 'agent-07', name: 'Anurag Sunil' },
  sla: { dueAt: '2026-08-12T14:00:00Z', breached: false },
  category: 'Account Access',
  tags: ['sso', 'password-reset', 'urgent'],
  customFields: { 'Affected System': 'Customer Portal', Region: 'APAC' },
  createdAt: '2026-08-10T09:00:00Z',
  updatedAt: '2026-08-10T09:25:00Z',
  latestMessagePreview: 'Thanks for reaching out — we are looking into this now…',
  channel: 'email',
};

const tck10433: TicketDetail = {
  id: 'TCK-10433',
  subject: 'Invoice not received for last month',
  status: 'pending',
  priority: 'medium',
  customer: { id: 'cust-202', name: 'Arun Kapoor', email: 'arun.kapoor@example.com' },
  assignee: { id: 'agent-12', name: 'Divya Krishnan' },
  sla: { dueAt: '2026-08-14T10:00:00Z', breached: false },
  category: 'Billing',
  tags: ['invoice', 'billing'],
  customFields: { Region: 'EMEA' },
  createdAt: '2026-08-09T14:00:00Z',
  updatedAt: '2026-08-09T15:20:00Z',
  latestMessagePreview: "I still haven't received the invoice for July…",
  channel: 'email',
};

const tck10434: TicketDetail = {
  id: 'TCK-10434',
  subject: 'App crashes on startup after latest update',
  status: 'open',
  priority: 'urgent',
  customer: { id: 'cust-203', name: 'Neha Sharma', email: 'neha.sharma@example.com' },
  assignee: null,
  sla: { dueAt: '2026-08-11T08:00:00Z', breached: true },
  category: 'Technical',
  tags: ['crash', 'mobile', 'urgent'],
  customFields: { 'App Version': '4.2.1', Region: 'APAC' },
  createdAt: '2026-08-10T07:30:00Z',
  updatedAt: '2026-08-10T08:00:00Z',
  latestMessagePreview: 'After the update the app crashes immediately on open…',
  channel: 'chat',
};

const tck10435: TicketDetail = {
  id: 'TCK-10435',
  subject: 'Request for data export in CSV format',
  status: 'resolved',
  priority: 'low',
  customer: { id: 'cust-204', name: 'Vikram Joshi', email: 'vikram.joshi@example.com' },
  assignee: { id: 'agent-03', name: 'Rahul Mehra' },
  sla: { dueAt: '2026-08-20T00:00:00Z', breached: false },
  category: 'Data Request',
  tags: ['export', 'csv'],
  customFields: { Region: 'NA' },
  createdAt: '2026-08-08T11:00:00Z',
  updatedAt: '2026-08-09T09:45:00Z',
  latestMessagePreview: 'The CSV export has been sent to your email.',
  channel: 'email',
};

// ── Named export kept for backward-compat (TicketListPage still uses this) ────
export const mockTicket: TicketDetail = tck10432;

// ── Flat list used by TicketListPage ──────────────────────────────────────────
export const mockTicketList: TicketDetail[] = [tck10432, tck10433, tck10434, tck10435];

// ── Keyed map — consumed by useTicketDetail and TicketWorkspace ───────────────
export const mockTicketsById: Record<string, TicketDetail> = {
  [tck10432.id]: tck10432,
  [tck10433.id]: tck10433,
  [tck10434.id]: tck10434,
  [tck10435.id]: tck10435,
};
