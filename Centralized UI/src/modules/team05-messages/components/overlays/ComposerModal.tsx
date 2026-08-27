// components/overlays/ComposerModal.tsx  — SCR-5.2
//
// Wraps ReplyComposer in a Bootstrap Modal.
// Triggered from the TicketWorkspace action toolbar (Reply / Private Note).
// Initial mode is set by the caller so the correct tab activates immediately.
//
// FIX: The modal header title now tracks the *active* composer mode in real
// time. Previously it only reflected `initialMode` from props, so switching
// tabs inside the modal left the header showing the wrong title.
// Solution: maintain local `activeMode` state that starts from `initialMode`
// and is updated via the `onModeChange` callback passed to ReplyComposer.
//
import React, { useState, useEffect } from 'react';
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
  // Track the active mode so the header icon/title updates when the user
  // switches tabs inside the composer.
  const [activeMode, setActiveMode] = useState<ComposerMode>(initialMode);

  // Re-sync whenever the modal is (re-)opened with a different initialMode.
  useEffect(() => {
    if (show) setActiveMode(initialMode);
  }, [show, initialMode]);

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
            className={`bi ${activeMode === 'note' ? 'bi-lock me-2 text-warning' : 'bi-reply me-2 text-primary'}`}
            aria-hidden="true"
          />
          {activeMode === 'note' ? 'Add Private Note' : 'Reply to Customer'}
        </Modal.Title>
      </Modal.Header>

      <Modal.Body>
        {/* ReplyComposer reports mode changes back via onModeChange so the
            header icon and title stay in sync with the active tab. */}
        <ReplyComposer
          ticketId={ticketId}
          canReply={canReply}
          onSend={handleSend}
          initialMode={initialMode}
          onModeChange={setActiveMode}
        />
      </Modal.Body>
    </Modal>
  );
};

export default ComposerModal;
