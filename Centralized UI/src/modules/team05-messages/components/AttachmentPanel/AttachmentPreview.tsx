// components/AttachmentPanel/AttachmentPreview.tsx
import React, { useState } from 'react';
import Modal from 'react-bootstrap/Modal';
import Badge from 'react-bootstrap/Badge';
import Button from 'react-bootstrap/Button';
import Alert from 'react-bootstrap/Alert';
import Form from 'react-bootstrap/Form';
import type { Attachment } from '../../types/workspace.types';

interface Props {
  attachments: Attachment[];
  /** Agent can toggle public/private, customer cannot */
  canManage: boolean;
  onVisibilityToggle?: (attachmentId: string, visibility: 'public' | 'private') => void;
  /** Called when the agent removes an attachment. Triggers blob URL revocation upstream. */
  onDelete?: (attachmentId: string) => void;
}

const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/gif', 'image/webp'];
const PDF_TYPE = 'application/pdf';

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
}

const ScanBadge: React.FC<{ status: Attachment['scanStatus'] }> = ({ status }) => {
  if (status === 'clean')
    return <Badge bg="success" className="ms-2"><i className="bi bi-shield-check me-1" aria-hidden="true" />Clean</Badge>;
  if (status === 'infected')
    return <Badge bg="danger" className="ms-2"><i className="bi bi-bug-fill me-1" aria-hidden="true" />Malware detected</Badge>;
  return <Badge bg="secondary" className="ms-2"><i className="bi bi-hourglass-split me-1" aria-hidden="true" />Scanning…</Badge>;
};

const AttachmentPreview: React.FC<Props> = ({ attachments, canManage, onVisibilityToggle, onDelete }) => {
  const [previewId, setPreviewId] = useState<string | null>(null);

  const previewTarget = attachments.find((a) => a.id === previewId);
  // An attachment is previewable only when it has a blob URL available.
  // Mock attachments (no previewUrl) fall through to the unsupported-type state.
  const hasUrl  = !!previewTarget?.previewUrl;
  const isImage = hasUrl && previewTarget ? IMAGE_TYPES.includes(previewTarget.fileType) : false;
  const isPdf   = hasUrl && previewTarget?.fileType === PDF_TYPE;

  const handleVisibilityChange = (att: Attachment) => {
    const next: 'public' | 'private' = att.visibility === 'public' ? 'private' : 'public';
    onVisibilityToggle?.(att.id, next);
  };

  if (attachments.length === 0) {
    return (
      <div className="attachment-panel attachment-panel--empty">
        <i className="bi bi-paperclip text-muted" aria-hidden="true" />
        <span className="text-muted ms-2">No attachments</span>
      </div>
    );
  }

  return (
    <div className="attachment-panel" aria-label="Attachments">
      <ul className="attachment-panel__list">
        {attachments.map((att) => {
          const isImg = IMAGE_TYPES.includes(att.fileType);

          return (
            <li key={att.id} className="attachment-panel__item">
              {/* Thumbnail / icon */}
              <div className="attachment-panel__thumb" aria-hidden="true">
                {isImg ? (
                  <i className="bi bi-image text-info display-6" />
                ) : att.fileType === PDF_TYPE ? (
                  <i className="bi bi-file-pdf text-danger display-6" />
                ) : (
                  <i className="bi bi-file-earmark text-secondary display-6" />
                )}
              </div>

              {/* Metadata */}
              <div className="attachment-panel__meta">
                <div className="attachment-panel__filename fw-semibold">
                  {att.fileName}
                  <ScanBadge status={att.scanStatus} />
                </div>
                <div className="attachment-panel__details text-muted small">
                  {formatSize(att.size)} · Uploaded by {att.uploader.name} on {formatDate(att.uploadedAt)}
                </div>
                <div className="attachment-panel__visibility mt-1">
                  {att.visibility === 'public' ? (
                    <Badge bg="light" text="dark" className="border">
                      <i className="bi bi-eye me-1" aria-hidden="true" />Public
                    </Badge>
                  ) : (
                    <Badge bg="dark">
                      <i className="bi bi-eye-slash me-1" aria-hidden="true" />Private
                    </Badge>
                  )}
                  {canManage && att.scanStatus !== 'infected' && (
                    <Form.Check
                      type="switch"
                      id={`vis-switch-${att.id}`}
                      label={att.visibility === 'public' ? 'Make private' : 'Make public'}
                      className="ms-3 d-inline-flex align-items-center"
                      checked={att.visibility === 'public'}
                      onChange={() => handleVisibilityChange(att)}
                      aria-label={`Toggle visibility for ${att.fileName}`}
                    />
                  )}
                </div>

                {att.scanStatus === 'infected' && (
                  <Alert variant="danger" className="py-1 px-2 mt-1 mb-0 small" role="alert">
                    <i className="bi bi-exclamation-octagon-fill me-1" aria-hidden="true" />
                    This file has been flagged by the virus scanner and cannot be downloaded.
                  </Alert>
                )}
              </div>

              {/* Actions */}
              <div className="attachment-panel__actions">
                {att.scanStatus !== 'infected' && (
                  <>
                    {/* Preview — enabled only for image/PDF with a local blob URL */}
                    <Button
                      variant="link"
                      size="sm"
                      className="p-0 me-2"
                      onClick={() => setPreviewId(att.id)}
                      disabled={!att.previewUrl || (!isImg && att.fileType !== PDF_TYPE)}
                      title={!att.previewUrl ? 'Preview not available (no local file)' : (!isImg && att.fileType !== PDF_TYPE) ? 'No preview for this file type' : 'Preview'}
                      aria-label={`Preview ${att.fileName}`}
                    >
                      <i className="bi bi-eye" aria-hidden="true" />
                    </Button>
                    {/* Download — uses blob URL when available, otherwise disabled */}
                    {att.previewUrl ? (
                      <Button
                        variant="link"
                        size="sm"
                        className="p-0 me-2"
                        as="a"
                        href={att.previewUrl}
                        download={att.fileName}
                        aria-label={`Download ${att.fileName}`}
                        title="Download"
                      >
                        <i className="bi bi-download" aria-hidden="true" />
                      </Button>
                    ) : (
                      <Button
                        variant="link"
                        size="sm"
                        className="p-0 me-2"
                        disabled
                        title="Download not available (no local file)"
                        aria-label={`Download not available for ${att.fileName}`}
                      >
                        <i className="bi bi-download" aria-hidden="true" />
                      </Button>
                    )}
                  </>
                )}
                {/* Delete — only for agents who can manage; revokes blob URL upstream */}
                {canManage && onDelete && (
                  <Button
                    variant="link"
                    size="sm"
                    className="p-0 text-danger"
                    onClick={() => onDelete(att.id)}
                    aria-label={`Remove ${att.fileName}`}
                    title="Remove attachment"
                  >
                    <i className="bi bi-trash3" aria-hidden="true" />
                  </Button>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      {/* Preview Modal */}
      <Modal
        show={!!previewId}
        onHide={() => setPreviewId(null)}
        size="lg"
        centered
        aria-labelledby="attachment-preview-title"
      >
        <Modal.Header closeButton>
          <Modal.Title id="attachment-preview-title">
            {previewTarget?.fileName ?? 'Preview'}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body className="text-center">
          {previewTarget?.scanStatus === 'infected' && (
            <Alert variant="danger">This file cannot be previewed.</Alert>
          )}
          {isImage && (
            <div className="attachment-preview__image-wrap">
              <img
                src={previewTarget!.previewUrl}
                alt={previewTarget?.fileName}
                className="img-fluid attachment-preview__image"
                style={{ maxHeight: '70vh' }}
              />
            </div>
          )}
          {isPdf && (
            <iframe
              title={previewTarget?.fileName}
              src={previewTarget!.previewUrl}
              className="attachment-preview__pdf"
              style={{ width: '100%', height: '70vh', border: 'none' }}
              aria-label={`PDF preview of ${previewTarget?.fileName}`}
            />
          )}
          {!isImage && !isPdf && (
            <div className="attachment-preview__unsupported py-5">
              <i className="bi bi-file-earmark-x display-3 text-muted" aria-hidden="true" />
              <p className="mt-3 text-muted">
                {previewTarget?.previewUrl
                  ? 'Preview is not available for this file type.'
                  : 'No local file available — preview requires an uploaded file.'}
                <br />
                {previewTarget?.previewUrl && (
                  <a
                    href={previewTarget.previewUrl}
                    download={previewTarget.fileName}
                    className="btn btn-sm btn-outline-secondary mt-2"
                  >
                    <i className="bi bi-download me-1" aria-hidden="true" />
                    Download instead
                  </a>
                )}
              </p>
            </div>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setPreviewId(null)}>Close</Button>
          {previewTarget?.scanStatus !== 'infected' && previewTarget?.previewUrl && (
            <Button
              as="a"
              variant="primary"
              href={previewTarget.previewUrl}
              download={previewTarget.fileName}
              aria-label={`Download ${previewTarget?.fileName}`}
            >
              <i className="bi bi-download me-1" aria-hidden="true" />
              Download
            </Button>
          )}
        </Modal.Footer>
      </Modal>
    </div>
  );
};

export default AttachmentPreview;
