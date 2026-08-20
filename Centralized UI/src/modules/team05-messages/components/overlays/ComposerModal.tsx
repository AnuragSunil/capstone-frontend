// components/overlays/ComposerModal.tsx  — SCR-5.2
//
// Wraps ReplyComposer in a Bootstrap Modal.
// Triggered from the TicketWorkspace action toolbar (Reply / Private Note).
// Initial mode is set by the caller so the correct tab activates immediately.
//
// The modal uses size="lg" and scrollable=false so the composer always has
// full visual weight matching the enterprise helpdesk pattern.
//
import React from 'react';
import Modal from 'react-bootstrap/Modal';
import ReplyComposer from '../Composer/ReplyComposer';
import type { ComposerMode } from '../Composer/ModeTabs';

interface Props {
  show: boolean;
  ticketId: string;
  initialMode: ComposerMode;
  canReply: boolean;
  onSend: (mode: ComposerMode, body: string, files: File[]) => Promise<void>;
  onHide: () => void;
}

const ComposerModal: React.FC<Props> = ({
  show,
  ticketId,
  initialMode,
  canReply,
  onSend,
  onHide,
}) => {
  const handleSend: typeof onSend = async (mode, body, files) => {
    await onSend(mode, body, files);
    onHide();
  };

  return (
    <Modal
      show={show}
      onHide={onHide}
      size="lg"
      centered
      className="composer-modal"
      aria-labelledby="composer-modal-title"
      // Keep focus inside the modal for accessibility
      enforceFocus
    >
      <Modal.Header closeButton>
        <Modal.Title id="composer-modal-title" style={{ fontSize: '0.9rem', fontWeight: 700 }}>
          <i
            className={`bi ${initialMode === 'note' ? 'bi-lock me-2 text-warning' : 'bi-reply me-2 text-primary'}`}
            aria-hidden="true"
          />
          {initialMode === 'note' ? 'Add Private Note' : 'Reply to Customer'}
        </Modal.Title>
      </Modal.Header>

      <Modal.Body>
        {/* ReplyComposer is reused unchanged — the modal provides the SCR-5.2 context */}
        <ReplyComposer
          ticketId={ticketId}
          canReply={canReply}
          onSend={handleSend}
          initialMode={initialMode}
        />
      </Modal.Body>
    </Modal>
  );
};

export default ComposerModal;
