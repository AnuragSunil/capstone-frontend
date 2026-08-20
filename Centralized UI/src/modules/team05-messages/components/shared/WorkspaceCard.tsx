// components/shared/WorkspaceCard.tsx
// Wrapper that renders the standard workspace-card chrome (surface, border,
// shadow, header strip, body padding). Replaces the repeated inline JSX in
// TicketWorkspace for the Conversation, Attachments, and Activity sections.

import React from 'react';

interface Props {
  /** Icon class string, e.g. "bi bi-chat-left-dots" */
  icon?: string;
  title?: React.ReactNode;
  /** Optional badge/count shown in the header right slot */
  badge?: React.ReactNode;
  /** Extra content injected into the header row right side */
  headerActions?: React.ReactNode;
  /** When true the body has no padding (e.g. ConversationTimeline manages its own) */
  noPad?: boolean;
  children: React.ReactNode;
  className?: string;
}

const WorkspaceCard: React.FC<Props> = ({
  icon,
  title,
  badge,
  headerActions,
  noPad = false,
  children,
  className = '',
}) => (
  <div className={`workspace-card ${className}`}>
    {(title || badge || headerActions) && (
      <div className="workspace-card__header">
        {title && (
          <h2>
            {icon && <i className={`${icon}`} aria-hidden="true" />}
            {title}
          </h2>
        )}
        <div className="workspace-card__header-right">
          {badge}
          {headerActions}
        </div>
      </div>
    )}
    {noPad ? children : <div className="workspace-card__body">{children}</div>}
  </div>
);

export default WorkspaceCard;
