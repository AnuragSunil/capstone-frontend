// ─── MOCK DATA — replace with real API ───────────────────────────────────────
// TODO [Backend integration]:
//   Replace with: GET /attachments?ticketId=:id
//   Upload new files via: POST /attachments  (multipart/form-data)
//   Toggle visibility via: PATCH /attachments/:id  { visibility: 'public'|'private' }
//   Remove via: DELETE /attachments/:id
//   The scanStatus field is updated asynchronously by the virus scanner;
//   poll GET /attachments/:id or subscribe to a WebSocket event for updates.
// ─────────────────────────────────────────────────────────────────────────────
import type { Attachment } from '../types/workspace.types';

export const mockAttachments: Attachment[] = [
  // Clean image uploaded by the customer (WRK-US-006: public, clean, previewable)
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
  // Internal log file uploaded by agent — private visibility (WRK-US-006)
  {
    id: 'att-2',
    fileName: 'idp_diagnostics.log',
    fileType: 'text/plain',
    size: 18_400,
    uploader: { id: 'agent-07', name: 'Anurag Sunil' },
    uploadedAt: '2026-08-10T09:22:00Z',
    visibility: 'private',
    scanStatus: 'clean',
  },
  // File still being scanned — shows 'Scanning…' badge (WRK-US-006 scan status)
  {
    id: 'att-3',
    fileName: 'system_export.zip',
    fileType: 'application/zip',
    size: 1_230_000,
    uploader: { id: 'cust-201', name: 'Priya Raman' },
    uploadedAt: '2026-08-10T09:30:00Z',
    visibility: 'public',
    scanStatus: 'pending',
  },
  // Infected file — download must be blocked (WRK-US-006: restricted file)
  {
    id: 'att-4',
    fileName: 'suspicious_patch.exe',
    fileType: 'application/octet-stream',
    size: 512_000,
    uploader: { id: 'cust-201', name: 'Priya Raman' },
    uploadedAt: '2026-08-10T09:31:00Z',
    visibility: 'public',
    scanStatus: 'infected',
  },
];
