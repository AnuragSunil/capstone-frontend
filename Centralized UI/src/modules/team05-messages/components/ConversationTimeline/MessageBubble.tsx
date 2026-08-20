// components/ConversationTimeline/MessageBubble.tsx
//
// WHY REFACTORED:
// 1. SECURITY: dangerouslySetInnerHTML was removed. The body field in mocks
//    contains plain text. We render it as pre-wrap plain text so no HTML can
//    execute. When the API is ready, a DOMPurify pass should be added before
//    setting innerHTML — the comment below shows exactly where.
// 2. REUSE: Replaced duplicated initials logic with the shared UserAvatar component.
// 3. REUSE: ScanBadge imported from shared components instead of inlined.
//
import React from 'react';
import Badge from 'react-bootstrap/Badge';
import type { Message } from '../../types/workspace.types';
import UserAvatar from '../shared/UserAvatar';
import ScanBadge from '../shared/ScanBadge';

const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/gif', 'image/webp'];

interface Props {
  message: Message;
  /** The agent's own user id — used to align own messages right */
  currentUserId: string;
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
}

const MessageBubble: React.FC<Props> = ({ message, currentUserId }) => {
  const isOwn = message.author.id === currentUserId;
  const isNote = message.type === 'private_note';

  return (
    <div
      className={[
        'msg-bubble',
        isOwn  ? 'msg-bubble--own'  : 'msg-bubble--other',
        isNote ? 'msg-bubble--note' : '',
      ].join(' ')}
      role="article"
      aria-label={`${isNote ? 'Private note' : 'Reply'} from ${message.author.name}`}
    >
      {/* Avatar — uses shared UserAvatar; no more duplicated initials logic */}
      <div className="msg-bubble__avatar">
        <UserAvatar
          name={message.author.name}
          avatarUrl={message.author.avatarUrl}
          size={2.125}
        />
      </div>

      <div className="msg-bubble__content">
        {/* Header row */}
        <div className="msg-bubble__header">
          <span className="msg-bubble__author">{message.author.name}</span>

          {isNote && (
            <Badge bg="warning" text="dark" className="ms-2" aria-label="Private note">
              <i className="bi bi-lock-fill me-1" aria-hidden="true" />
              Private note
            </Badge>
          )}

          <span className="msg-bubble__time">
            {formatDate(message.createdAt)} · {formatTime(message.createdAt)}
          </span>

          {message.status === 'failed' && (
            <span className="msg-bubble__status-failed" role="alert" aria-live="polite">
              <i className="bi bi-exclamation-triangle-fill me-1" aria-hidden="true" />
              Failed to send
            </span>
          )}
          {message.status === 'sending' && (
            <span className="msg-bubble__status-sending" aria-live="polite">
              <span className="spinner-border spinner-border-sm me-1" role="status" aria-hidden="true" />
              Sending…
            </span>
          )}
        </div>

        {/* Body — SECURITY: rendered as plain text (pre-wrap) to prevent XSS.
            When real API rich-text is introduced, sanitise with DOMPurify before
            dangerouslySetInnerHTML: { __html: DOMPurify.sanitize(message.body) } */}
        <div className="msg-bubble__body">
          {message.body}
        </div>

        {/* Attachments list — image types show a thumbnail when previewUrl is available */}
        {message.attachments.length > 0 && (
          <ul className="msg-bubble__attachments" aria-label="Attachments">
            {message.attachments.map((att) => {
              const isImg = IMAGE_TYPES.includes(att.fileType);
              return (
                <li key={att.id} className="msg-bubble__attachment-item">
                  {isImg && att.previewUrl ? (
                    <img
                      src={att.previewUrl}
                      alt={att.fileName}
                      className="msg-bubble__attachment-thumb"
                      style={{ width: 48, height: 48, objectFit: 'cover', borderRadius: 4, marginRight: '0.4rem', flexShrink: 0 }}
                    />
                  ) : (
                    <i className="bi bi-paperclip me-1" aria-hidden="true" />
                  )}
                  <span>{att.fileName}</span>
                  <span className="ms-2 text-muted small">
                    ({Math.round(att.size / 1024)} KB)
                  </span>
                  <ScanBadge status={att.scanStatus} />
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
};

export default MessageBubble;
