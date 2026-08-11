// ─── MOCK DATA — replace with real API ───────────────────────────────────────
// TODO [Team 1 / Backend integration]:
//   Replace this entire file with a real fetch inside useTicketDetail.ts
//   API: GET /tickets/:id
//   Response shape must match the TicketDetail interface in workspace.types.ts
// ─────────────────────────────────────────────────────────────────────────────
import type { TicketDetail } from '../types/workspace.types';

export const mockTicket: TicketDetail = {
  id: 'TCK-10432',
  subject: 'Unable to reset password via SSO login',
  status: 'open',
  priority: 'high',
  customer: {
    id: 'cust-201',
    name: 'Priya Raman',
    email: 'priya.raman@example.com',
  },
  assignee: { id: 'agent-07', name: 'Anurag Sunil' },
  sla: { dueAt: '2026-08-12T14:00:00Z', breached: false },
  category: 'Account Access',
  tags: ['sso', 'password-reset', 'urgent'],
  customFields: {
    'Affected System': 'Customer Portal',
    'Region': 'APAC',
  },
};
