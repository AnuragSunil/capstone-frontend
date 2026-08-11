// components/ConversationTimeline/MessageBubble.tsx
// SCR-5.1 — renders a single conversation message (reply or private note)
import React from 'react';
import type { Message } from '../../types/workspace.types';
import styles from './MessageBubble.module.scss';

interface MessageBubbleProps {
  message: Message;
  currentUserId: string;
  /** Called when an attachment chip is clicked — passes the attachment id up to the page. */
  onAttachmentClick?: (attachmentId: string) => void;
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' });
}

const MessageBubble: React.FC<MessageBubbleProps> = ({ message, currentUserId, onAttachmentClick }) => {
  const isOwn = message.author.id === currentUserId;
  const isNote = message.type === 'private_note';

  const bubbleClass = [
    styles.bubble,
    isNote
      ? styles['bubble--note']
      : isOwn
      ? styles['bubble--reply-own']
      : styles['bubble--reply'],
  ].join(' ');

  const avatarBg = isNote ? '#f0c040' : isOwn ? '#0d6efd' : '#6c757d';
  const avatarColor = isNote ? '#5a4000' : '#fff';

  return (
    <li className="d-flex flex-column mb-3" aria-label={`${message.author.name}: ${message.type === 'private_note' ? 'private note' : 'reply'}`}>
      <div className={`d-flex ${isOwn && !isNote ? 'flex-row-reverse' : 'flex-row'} align-items-start gap-2`}>
        {/* Avatar */}
        <span
          className={styles.bubble__avatar}
          style={{ background: avatarBg, color: avatarColor }}
          aria-hidden="true"
        >
          {message.author.name.charAt(0)}
        </span>

        {/* Bubble */}
        <div className={bubbleClass} style={{ flex: '1 1 auto' }}>
          {/* Meta */}
          <div className={styles.bubble__meta}>
            <span className={styles.bubble__author}>{message.author.name}</span>
            {isNote && (
              <span className={styles['bubble__note-badge'] ?? styles.bubble__author}>
                <i className="bi bi-lock-fill me-1" aria-hidden="true" />
                Private Note
              </span>
            )}
            <time
              dateTime={message.createdAt}
              title={`${formatDate(message.createdAt)} at ${formatTime(message.createdAt)}`}
            >
              {formatTime(message.createdAt)}
            </time>
          </div>

          {/* Body */}
          <p className={`mb-0 ${styles.bubble__body}`}>
            {message.body}
          </p>

          {/* Attachments — clickable chips that focus the AttachmentPreview panel */}
          {message.attachments.length > 0 && (
            <ul className="list-unstyled mt-2 mb-0 d-flex flex-wrap gap-2">
              {message.attachments.map((att) => (
                <li key={att.id}>
                  <button
                    type="button"
                    className="d-flex align-items-center gap-1 border rounded px-2 py-1 bg-white small btn btn-link text-dark text-decoration-none p-0"
                    style={{ fontSize: 'inherit' }}
                    onClick={() => onAttachmentClick?.(att.id)}
                    title={onAttachmentClick ? `View ${att.fileName}` : att.fileName}
                    aria-label={`Attachment: ${att.fileName}${onAttachmentClick ? ' — click to preview' : ''}`}
                  >
                    <i
                      className={`bi ${att.fileType?.startsWith('image/') ? 'bi-file-image' : 'bi-file-earmark'} text-muted`}
                      aria-hidden="true"
                    />
                    <span>{att.fileName}</span>
                    {onAttachmentClick && (
                      <i className="bi bi-box-arrow-up-right text-muted ms-1" style={{ fontSize: '0.65rem' }} aria-hidden="true" />
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}

          {/* Send status */}
          {isOwn && message.status !== 'sent' && (
            <div className={`${styles.bubble__status} ${message.status === 'failed' ? styles['bubble__status--failed'] : ''}`}>
              {message.status === 'sending' && (
                <><span className="spinner-border spinner-border-sm me-1" aria-hidden="true" />Sending…</>
              )}
              {message.status === 'failed' && (
                <><i className="bi bi-exclamation-circle me-1" aria-hidden="true" />Failed to send</>
              )}
            </div>
          )}
        </div>
      </div>
    </li>
  );
};

export default MessageBubble;
