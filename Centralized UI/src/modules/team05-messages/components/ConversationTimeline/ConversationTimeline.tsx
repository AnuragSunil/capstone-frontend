// components/ConversationTimeline/ConversationTimeline.tsx
//
// WHY REFACTORED:
// - Added date-separator rendering between messages from different calendar days.
// - Removed the hardcoded $conv-height dependency; the container now uses
//   flex-grow so the workspace layout controls height naturally.
// - Retry button now calls a passed-in onRetry callback instead of reloading
//   the page (window.location.reload was a bad pattern).
//
import React, { useEffect, useRef } from 'react';
import type { Message } from '../../types/workspace.types';
import MessageBubble from './MessageBubble';

interface Props {
  messages: Message[];
  currentUserId: string;
  status: 'loading' | 'success' | 'error' | 'empty';
  /** Called when the user clicks "Retry" in the error state */
  onRetry?: () => void;
}

function toDateKey(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
}

const ConversationTimeline: React.FC<Props> = ({ messages, currentUserId, status, onRetry }) => {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  if (status === 'loading') {
    return (
      <div className="conv-timeline conv-timeline--loading" aria-busy="true" aria-label="Loading messages">
        {[1, 2, 3].map((i) => (
          <div key={i} className="conv-timeline__skeleton">
            <div className="conv-timeline__skeleton-avatar" />
            <div className="conv-timeline__skeleton-body">
              <div className="conv-timeline__skeleton-line conv-timeline__skeleton-line--short" />
              <div className="conv-timeline__skeleton-line" />
              <div className="conv-timeline__skeleton-line conv-timeline__skeleton-line--medium" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="conv-timeline conv-timeline--error" role="alert">
        <i className="bi bi-wifi-off display-6 mb-2" aria-hidden="true" />
        <p>Couldn't load messages. Please try again.</p>
        {onRetry && (
          <button className="btn btn-sm btn-outline-secondary" onClick={onRetry}>
            Retry
          </button>
        )}
      </div>
    );
  }

  if (status === 'empty' || messages.length === 0) {
    return (
      <div className="conv-timeline conv-timeline--empty">
        <i className="bi bi-chat-dots display-6 mb-2 text-muted" aria-hidden="true" />
        <p className="text-muted">No messages yet. Start the conversation below.</p>
      </div>
    );
  }

  // Build a list of items with date separators injected between day boundaries
  const items: Array<{ type: 'separator'; label: string } | { type: 'message'; msg: Message }> = [];
  let lastDateKey = '';
  for (const msg of messages) {
    const dk = toDateKey(msg.createdAt);
    if (dk !== lastDateKey) {
      items.push({ type: 'separator', label: dk });
      lastDateKey = dk;
    }
    items.push({ type: 'message', msg });
  }

  return (
    <section
      className="conv-timeline"
      aria-label="Conversation thread"
      aria-live="polite"
      aria-relevant="additions"
    >
      {items.map((item, idx) =>
        item.type === 'separator' ? (
          <div key={`sep-${idx}`} className="conv-timeline__date-sep" aria-hidden="true">
            {item.label}
          </div>
        ) : (
          <MessageBubble
            key={item.msg.id}
            message={item.msg}
            currentUserId={currentUserId}
          />
        )
      )}
      <div ref={bottomRef} aria-hidden="true" />
    </section>
  );
};

export default ConversationTimeline;
