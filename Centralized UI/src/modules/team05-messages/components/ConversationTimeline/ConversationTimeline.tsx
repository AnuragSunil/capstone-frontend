// components/ConversationTimeline/ConversationTimeline.tsx
// SCR-5.1 — chronological list of messages (replies + private notes)
// WRK-US-001, WRK-US-002
import React from 'react';
import type { Message } from '../../types/workspace.types';
import MessageBubble from './MessageBubble';

interface ConversationTimelineProps {
  messages: Message[];
  currentUserId: string;
  /** 'agent' sees everything including private notes.
   *  'customer' never sees private_note messages (WRK-US-002). */
  viewerRole?: 'agent' | 'customer';
  /** Passed down to MessageBubble — called when a file chip is clicked. */
  onAttachmentClick?: (attachmentId: string) => void;
  isLoading?: boolean;
}

const SkeletonBubble: React.FC<{ align: 'start' | 'end' }> = ({ align }) => (
  <li className={`d-flex ${align === 'end' ? 'justify-content-end' : 'justify-content-start'} mb-3`}>
    <div
      className="rounded-3 bg-secondary bg-opacity-10"
      style={{ width: '60%', height: 72 }}
      aria-hidden="true"
    />
  </li>
);

const ConversationTimeline: React.FC<ConversationTimelineProps> = ({
  messages,
  currentUserId,
  viewerRole = 'agent',
  onAttachmentClick,
  isLoading = false,
}) => {
  // WRK-US-002: private notes must never be visible to customers
  const visibleMessages =
    viewerRole === 'customer'
      ? messages.filter((m) => m.type !== 'private_note')
      : messages;

  if (isLoading) {
    return (
      <section aria-label="Loading conversation" aria-busy="true">
        <ul className="list-unstyled px-3 py-2 mb-0">
          <SkeletonBubble align="start" />
          <SkeletonBubble align="end" />
          <SkeletonBubble align="start" />
        </ul>
      </section>
    );
  }

  if (visibleMessages.length === 0) {
    return (
      <section aria-label="Conversation timeline">
        <div className="text-center text-muted py-5">
          <i className="bi bi-chat-text display-5" aria-hidden="true" />
          <p className="mt-2 mb-0 small">No messages yet. Start the conversation below.</p>
        </div>
      </section>
    );
  }

  return (
    <section aria-label="Conversation timeline">
      <ul className="list-unstyled px-2 py-3 mb-0">
        {visibleMessages.map((msg) => (
          <MessageBubble
            key={msg.id}
            message={msg}
            currentUserId={currentUserId}
            onAttachmentClick={onAttachmentClick}
          />
        ))}
      </ul>
    </section>
  );
};

export default ConversationTimeline;
