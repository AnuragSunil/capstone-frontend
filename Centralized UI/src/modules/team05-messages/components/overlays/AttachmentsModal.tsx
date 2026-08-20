// components/overlays/AttachmentsModal.tsx  — SCR-5.4
//
// Wraps AttachmentPreview in a Bootstrap Modal.
// Triggered from:
//   • "N attachments" button in the workspace meta strip
//   • Attachment clip icon on any message bubble
//   • "Manage Attachments" in the action bar
//
// The modal provides the full attachment management experience (preview,
// metadata, scan status, visibility toggle, download) without permanently
// consuming workspace vertical space.
//
import React from 'react';
import Modal from 'react-bootstrap/Modal';
import AttachmentPreview from '../AttachmentPanel/AttachmentPreview';
import type { Attachment } from '../../types/workspace.types';

interface Props {
  show: boolean;
  attachments: Attachment[];
  canManage: boolean;
  onVisibilityToggle: (id: string, visibility: 'public' | 'private') => void;
  onDelete?: (id: string) => void;
  onHide: () => void;
}

const AttachmentsModal: React.FC<Props> = ({
  show,
  attachments,
  canManage,
  onVisibilityToggle,
  onDelete,
  onHide,
}) => (
  <Modal
    show={show}
    onHide={onHide}
    size="lg"
    centered
    className="attachments-modal"
    aria-labelledby="attachments-modal-title"
  >
    <Modal.Header closeButton>
      <Modal.Title id="attachments-modal-title" style={{ fontSize: '0.9rem', fontWeight: 700 }}>
        <i className="bi bi-paperclip me-2" aria-hidden="true" />
        Attachments
        <span className="badge bg-secondary ms-2" style={{ fontSize: '0.7rem' }}>
          {attachments.length}
        </span>
      </Modal.Title>
    </Modal.Header>
    <Modal.Body>
      <AttachmentPreview
        attachments={attachments}
        canManage={canManage}
        onVisibilityToggle={onVisibilityToggle}
        onDelete={onDelete}
      />
    </Modal.Body>
  </Modal>
);

export default AttachmentsModal;
