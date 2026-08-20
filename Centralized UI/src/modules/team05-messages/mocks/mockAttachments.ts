import type { Attachment } from '../types/workspace.types';

// ── TCK-10432 — SSO / password reset — customer uploaded a screenshot ─────────
const attachments10432: Attachment[] = [
  {
    id: 'att-10432-1',
    fileName: 'sso_error_screenshot.png',
    fileType: 'image/png',
    size: 245_000,
    uploader: { id: 'cust-201', name: 'Priya Raman' },
    uploadedAt: '2026-08-10T09:16:00Z',
    visibility: 'public',
    scanStatus: 'clean',
  },
];

// ── TCK-10433 — Invoice — agent attached the resent invoice PDF ───────────────
const attachments10433: Attachment[] = [
  {
    id: 'att-10433-1',
    fileName: 'invoice_july_2026.pdf',
    fileType: 'application/pdf',
    size: 128_000,
    uploader: { id: 'agent-12', name: 'Divya Krishnan' },
    uploadedAt: '2026-08-09T15:18:00Z',
    visibility: 'public',
    scanStatus: 'clean',
  },
];

// ── TCK-10434 — App crash — customer uploaded crash log + screenshot ──────────
const attachments10434: Attachment[] = [
  {
    id: 'att-10434-1',
    fileName: 'crash_log_v4.2.1.txt',
    fileType: 'text/plain',
    size: 38_400,
    uploader: { id: 'cust-203', name: 'Neha Sharma' },
    uploadedAt: '2026-08-10T07:36:00Z',
    visibility: 'public',
    scanStatus: 'clean',
  },
  {
    id: 'att-10434-2',
    fileName: 'device_info.png',
    fileType: 'image/png',
    size: 92_000,
    uploader: { id: 'cust-203', name: 'Neha Sharma' },
    uploadedAt: '2026-08-10T07:37:00Z',
    visibility: 'public',
    scanStatus: 'pending',
  },
];

// ── TCK-10435 — CSV export — no attachments (data was sent via email) ─────────
const attachments10435: Attachment[] = [];

// ── Named export kept for backward-compat ─────────────────────────────────────
export const mockAttachments: Attachment[] = attachments10432;

// ── Keyed map — consumed by TicketWorkspace ───────────────────────────────────
export const mockAttachmentsByTicketId: Record<string, Attachment[]> = {
  'TCK-10432': attachments10432,
  'TCK-10433': attachments10433,
  'TCK-10434': attachments10434,
  'TCK-10435': attachments10435,
};
