// components/overlays/DetailsDrawer.tsx  — SCR-5.5
//
// Wraps TicketSidePanel in a Bootstrap Offcanvas that slides in from the right.
// Triggered from:
//   • "Details" / "Ticket Info" button in the workspace header or meta strip
//   • Info icon (i) button in the action bar
//
// The drawer replaces the old permanently-visible right sidebar, recovering
// ~296 px of horizontal workspace space for the conversation thread.
//
import React from 'react';
import Offcanvas from 'react-bootstrap/Offcanvas';
import TicketSidePanel from '../TicketSidePanel/TicketSidePanel';
import type { TicketDetail } from '../../types/workspace.types';

interface Props {
  show: boolean;
  ticket: TicketDetail;
  canEdit: boolean;
  currentUserId: string;
  currentUserName: string;
  /** Controlled follow state — when provided, TicketSidePanel uses it */
  isFollowing?: boolean;
  onUpdate: (changes: Partial<TicketDetail>) => Promise<void>;
  onFollowToggle?: (following: boolean) => void;
  onLinkRecord?: () => void;
  onHide: () => void;
}

const DetailsDrawer: React.FC<Props> = ({
  show,
  ticket,
  canEdit,
  currentUserId,
  currentUserName,
  isFollowing,
  onUpdate,
  onFollowToggle,
  onLinkRecord,
  onHide,
}) => (
  <Offcanvas
    show={show}
    onHide={onHide}
    placement="end"
    className="details-offcanvas"
    aria-labelledby="details-drawer-title"
    scroll
    backdrop
  >
    <Offcanvas.Header closeButton closeVariant="white">
      <Offcanvas.Title id="details-drawer-title">
        <i className="bi bi-info-circle me-2" aria-hidden="true" />
        Ticket Details
      </Offcanvas.Title>
    </Offcanvas.Header>
    <Offcanvas.Body>
      {/* TicketSidePanel is reused unchanged; drawer provides the SCR-5.5 context */}
      <TicketSidePanel
        ticket={ticket}
        canEdit={canEdit}
        currentUserId={currentUserId}
        currentUserName={currentUserName}
        isFollowing={isFollowing}
        onUpdate={onUpdate}
        onFollowToggle={onFollowToggle}
        onLinkRecord={onLinkRecord}
      />
    </Offcanvas.Body>
  </Offcanvas>
);

export default DetailsDrawer;
