// ─── MOCK DATA — replace with real API ───────────────────────────────────────
// TODO [Backend integration]:
//   Replace with: GET /tickets/:id/replies
//   This array should be fetched on page load and updated in real-time
//   (WebSocket or polling) as new replies/notes arrive from other agents.
//   New messages sent via ReplyComposer should go to:
//     POST /tickets/:id/replies        (type: 'reply')
//     POST /tickets/:id/private-notes  (type: 'private_note')
//   On success the server returns the saved Message object; append it to state.
// ─────────────────────────────────────────────────────────────────────────────
import type { Message } from '../types/workspace.types';

export const mockMessages: Message[] = [
  // Customer opens the ticket with a message (WRK-US-001: public reply)
  {
    id: 'msg-1',
    ticketId: 'TCK-10432',
    type: 'reply',
    author: { id: 'cust-201', name: 'Priya Raman' },
    body: 'I keep getting an error when I try to reset my password through the SSO portal.',
    mentions: [],
    attachments: [
      // This attachment is seeded so the attachment panel has something to show on load.
      // TODO: real attachments come from GET /attachments?ticketId=TCK-10432
      {
        id: 'att-1',
        fileName: 'error_screenshot.png',
        fileType: 'image/png',
        size: 245_000,
        uploader: { id: 'cust-201', name: 'Priya Raman' },
        uploadedAt: '2026-08-10T09:16:00Z',
        visibility: 'public',
        scanStatus: 'clean',
      },
    ],
    createdAt: '2026-08-10T09:15:00Z',
    status: 'sent',
  },
  // Agent writes a private note mentioning a colleague (WRK-US-002, WRK-US-003)
  {
    id: 'msg-2',
    ticketId: 'TCK-10432',
    type: 'private_note',
    author: { id: 'agent-07', name: 'Anurag Sunil' },
    body: '@Divya Menon can you check if this is related to the IdP outage this morning?',
    mentions: ['agent-12'], // WRK-US-003: mention triggers notification to agent-12
    attachments: [],
    createdAt: '2026-08-10T09:20:00Z',
    status: 'sent',
  },
  // Agent sends a public reply (WRK-US-001)
  {
    id: 'msg-3',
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
