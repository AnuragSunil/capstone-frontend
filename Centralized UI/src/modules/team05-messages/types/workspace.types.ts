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