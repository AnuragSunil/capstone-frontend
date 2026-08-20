// components/shared/StatusBadge.tsx
// Typed pill badge for ticket status values. Replaces the inline .tw-pill--*
// class usage scattered across TicketWorkspace and TicketSidePanel.

import React from 'react';
import type { TicketStatus } from '../../types/workspace.types';

interface Props {
  status: TicketStatus;
  className?: string;
}

const StatusBadge: React.FC<Props> = ({ status, className = '' }) => (
  <span className={`tw-pill tw-pill--${status} ${className}`}>
    {status.charAt(0).toUpperCase() + status.slice(1)}
  </span>
);

export default StatusBadge;
