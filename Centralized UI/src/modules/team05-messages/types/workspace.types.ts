export type TicketStatus = 'open' | 'pending' | 'resolved' | 'closed';
export type TicketPriority = 'low' | 'medium' | 'high' | 'urgent';

export interface UserRef {
  id: string;
  name: string;
  avatarUrl?: string;
}

export interface TicketDetail {
  id: string;
  subject: string;
  status: TicketStatus;
  priority: TicketPriority;
  customer: { id: string; name: string; email: string };
  assignee: UserRef | null;
  sla: { dueAt: string; breached: boolean };
  category: string;
  tags: string[];
  customFields: Record<string, string>;
  /** ISO timestamp — populated by API; optional for mock compatibility */
  createdAt?: string;
  updatedAt?: string;
  /** Latest message preview text — used in ticket list */
  latestMessagePreview?: string;
  /** Channel the ticket came from (email, chat, phone…) */
  channel?: string;
}

export interface Attachment {
  id: string;
  fileName: string;
  fileType: string;
  size: number;
  uploader: UserRef;
  uploadedAt: string;
  visibility: 'public' | 'private';
  scanStatus: 'pending' | 'clean' | 'infected';
  /**
   * Blob object URL generated via URL.createObjectURL() for locally uploaded
   * files. Undefined for attachments that came from the API (which will supply
   * a real download URL instead). The owner of the attachment list is
   * responsible for revoking this URL when the attachment is removed or the
   * component unmounts to prevent memory leaks.
   */
  previewUrl?: string;
}

export interface Message {
  id: string;
  ticketId: string;
  type: 'reply' | 'private_note';
  author: UserRef;
  body: string;
  mentions: string[];
  attachments: Attachment[];
  createdAt: string;
  status: 'sent' | 'sending' | 'failed';
}

export type ActivityEventType =
  | 'reply'
  | 'note'
  | 'assignment'
  | 'field_change'
  | 'sla_event'
  | 'automation';

export interface ActivityEvent {
  id: string;
  type: ActivityEventType;
  actor: UserRef | null;
  timestamp: string;
  before?: string;
  after?: string;
  correlationId: string;
}

export type AsyncStatus = 'loading' | 'success' | 'error' | 'empty';