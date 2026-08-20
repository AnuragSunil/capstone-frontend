// components/shared/PriorityBadge.tsx
// Typed pill badge for ticket priority values — includes flag icon.

import React from 'react';
import type { TicketPriority } from '../../types/workspace.types';

interface Props {
  priority: TicketPriority;
  showIcon?: boolean;
  className?: string;
}

const PriorityBadge: React.FC<Props> = ({ priority, showIcon = true, className = '' }) => (
  <span className={`tw-pill tw-pill--${priority} ${className}`}>
    {showIcon && <i className="bi bi-flag-fill" aria-hidden="true" />}
    {priority.charAt(0).toUpperCase() + priority.slice(1)}
  </span>
);

export default PriorityBadge;
