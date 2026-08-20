// components/shared/ScanBadge.tsx
// Reusable scan-status badge exported from AttachmentPreview so it can be
// used in MessageBubble attachment lists as well.

import React from 'react';
import Badge from 'react-bootstrap/Badge';
import type { Attachment } from '../../types/workspace.types';

interface Props {
  status: Attachment['scanStatus'];
}

const ScanBadge: React.FC<Props> = ({ status }) => {
  if (status === 'clean')
    return (
      <Badge bg="success" className="ms-2">
        <i className="bi bi-shield-check me-1" aria-hidden="true" />
        Clean
      </Badge>
    );
  if (status === 'infected')
    return (
      <Badge bg="danger" className="ms-2">
        <i className="bi bi-bug-fill me-1" aria-hidden="true" />
        Malware detected
      </Badge>
    );
  return (
    <Badge bg="secondary" className="ms-2">
      <i className="bi bi-hourglass-split me-1" aria-hidden="true" />
      Scanning…
    </Badge>
  );
};

export default ScanBadge;
