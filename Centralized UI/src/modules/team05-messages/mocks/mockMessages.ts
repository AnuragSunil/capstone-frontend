import type { Message } from '../types/workspace.types';

// ── TCK-10432 — SSO / password reset ─────────────────────────────────────────
const messages10432: Message[] = [
  {
    id: 'msg-10432-1',
    ticketId: 'TCK-10432',
    type: 'reply',
    author: { id: 'cust-201', name: 'Priya Raman' },
    body: 'I keep getting an error when I try to reset my password through the SSO portal. The page just spins and then shows a generic "Something went wrong" message.',
    mentions: [],
    attachments: [],
    createdAt: '2026-08-10T09:15:00Z',
    status: 'sent',
  },
  {
    id: 'msg-10432-2',
    ticketId: 'TCK-10432',
    type: 'private_note',
    author: { id: 'agent-07', name: 'Anurag Sunil' },
    body: '@Divya can you check if this is related to the IdP outage this morning? I saw a Slack alert around 09:00.',
    mentions: ['agent-12'],
    attachments: [],
    createdAt: '2026-08-10T09:20:00Z',
    status: 'sent',
  },
  {
    id: 'msg-10432-3',
    ticketId: 'TCK-10432',
    type: 'reply',
    author: { id: 'agent-07', name: 'Anurag Sunil' },
    body: 'Thanks for reaching out — we are looking into this now and will update you shortly.',
    mentions: [],
    attachments: [],
    createdAt: '2026-08-10T09:25:00Z',
    status: 'sent',
  },
];

// ── TCK-10433 — Invoice missing ───────────────────────────────────────────────
const messages10433: Message[] = [
  {
    id: 'msg-10433-1',
    ticketId: 'TCK-10433',
    type: 'reply',
    author: { id: 'cust-202', name: 'Arun Kapoor' },
    body: "Hi, I still haven't received the invoice for July. It's been over two weeks now. Can you please check what happened?",
    mentions: [],
    attachments: [],
    createdAt: '2026-08-09T14:05:00Z',
    status: 'sent',
  },
  {
    id: 'msg-10433-2',
    ticketId: 'TCK-10433',
    type: 'reply',
    author: { id: 'agent-12', name: 'Divya Krishnan' },
    body: "Hi Arun, I've raised this with the billing team. They're investigating why the invoice wasn't sent. We'll have an update for you by end of day.",
    mentions: [],
    attachments: [],
    createdAt: '2026-08-09T14:45:00Z',
    status: 'sent',
  },
  {
    id: 'msg-10433-3',
    ticketId: 'TCK-10433',
    type: 'private_note',
    author: { id: 'agent-12', name: 'Divya Krishnan' },
    body: 'Billing confirmed the invoice job failed due to a cron misconfiguration on 01-Aug. Resending manually now.',
    mentions: [],
    attachments: [],
    createdAt: '2026-08-09T15:10:00Z',
    status: 'sent',
  },
];

// ── TCK-10434 — App crash (urgent / SLA breached) ─────────────────────────────
const messages10434: Message[] = [
  {
    id: 'msg-10434-1',
    ticketId: 'TCK-10434',
    type: 'reply',
    author: { id: 'cust-203', name: 'Neha Sharma' },
    body: 'After the 4.2.1 update the app crashes immediately on open. I have tried reinstalling twice — same result every time. This is completely blocking my work.',
    mentions: [],
    attachments: [],
    createdAt: '2026-08-10T07:35:00Z',
    status: 'sent',
  },
  {
    id: 'msg-10434-2',
    ticketId: 'TCK-10434',
    type: 'private_note',
    author: { id: 'agent-07', name: 'Anurag Sunil' },
    body: 'Escalating to mobile engineering. Crash looks like the null-pointer issue filed in JIRA-4821. Assigning to mobile team.',
    mentions: ['agent-15'],
    attachments: [],
    createdAt: '2026-08-10T07:50:00Z',
    status: 'sent',
  },
];

// ── TCK-10435 — CSV export (resolved) ────────────────────────────────────────
const messages10435: Message[] = [
  {
    id: 'msg-10435-1',
    ticketId: 'TCK-10435',
    type: 'reply',
    author: { id: 'cust-204', name: 'Vikram Joshi' },
    body: 'Could you please send me a full data export in CSV format? I need all records from Q2 2026 for our quarterly audit.',
    mentions: [],
    attachments: [],
    createdAt: '2026-08-08T11:05:00Z',
    status: 'sent',
  },
  {
    id: 'msg-10435-2',
    ticketId: 'TCK-10435',
    type: 'reply',
    author: { id: 'agent-03', name: 'Rahul Mehra' },
    body: "Hi Vikram, I've generated the Q2 2026 export. The CSV has been sent to vikram.joshi@example.com. Please let us know if you need anything else.",
    mentions: [],
    attachments: [],
    createdAt: '2026-08-09T09:40:00Z',
    status: 'sent',
  },
  {
    id: 'msg-10435-3',
    ticketId: 'TCK-10435',
    type: 'reply',
    author: { id: 'cust-204', name: 'Vikram Joshi' },
    body: 'Received, thank you! Everything looks correct.',
    mentions: [],
    attachments: [],
    createdAt: '2026-08-09T09:45:00Z',
    status: 'sent',
  },
];

// ── Named export kept for backward-compat ─────────────────────────────────────
export const mockMessages: Message[] = messages10432;

// ── Keyed map — consumed by TicketWorkspace ───────────────────────────────────
export const mockMessagesByTicketId: Record<string, Message[]> = {
  'TCK-10432': messages10432,
  'TCK-10433': messages10433,
  'TCK-10434': messages10434,
  'TCK-10435': messages10435,
};
