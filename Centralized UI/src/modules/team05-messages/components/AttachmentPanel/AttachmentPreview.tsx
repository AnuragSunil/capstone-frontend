// components/AttachmentPanel/AttachmentPreview.tsx
// SCR-5.4 — preview files, manage visibility, show scan status
// WRK-US-006
import React, { useState } from 'react';
import type { Attachment } from '../../types/workspace.types';

interface AttachmentPreviewProps {
  attachments: Attachment[];
  /** When set, the panel opens pre-selected to this attachment id (e.g. clicked from chat bubble). */
  focusedId?: string | null;
  onVisibilityChange?: (id: string, visibility: 'public' | 'private') => void;
  onRemove?: (id: string) => void;
}

const SCAN_BADGES: Record<Attachment['scanStatus'], { label: string; cls: string; icon: string }> = {
  clean: { label: 'Clean', cls: 'bg-success', icon: 'bi-shield-check' },
  pending: { label: 'Scanning…', cls: 'bg-warning text-dark', icon: 'bi-shield' },
  infected: { label: 'Threat Detected', cls: 'bg-danger', icon: 'bi-shield-x' },
};

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString([], { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'image/svg+xml'];

const AttachmentPreview: React.FC<AttachmentPreviewProps> = ({
  attachments,
  focusedId,
  onVisibilityChange,
  onRemove,
}) => {
  // Local selection for when the user clicks within the list
  const [localSelected, setLocalSelected] = useState<Attachment | null>(
    attachments.length > 0 ? attachments[0] : null
  );

  // focusedId (from a chat bubble click) takes precedence over local selection
  const focusedAttachment = focusedId ? (attachments.find((a) => a.id === focusedId) ?? null) : null;
  const selected = focusedAttachment ?? localSelected;
  const setSelected = setLocalSelected;

  if (attachments.length === 0) {
    return (
      <section aria-label="Attachments" className="mt-4">
        <h2 className="h6 fw-semibold mb-2">
          <i className="bi bi-paperclip me-1" aria-hidden="true" />
          Attachments
        </h2>
        <p className="text-muted small text-center py-3">No attachments on this ticket.</p>
      </section>
    );
  }

  const scan = selected ? SCAN_BADGES[selected.scanStatus] : null;
  const isImage = selected && IMAGE_TYPES.includes(selected.fileType);
  const isRestricted = selected?.scanStatus === 'infected';

  return (
    <section aria-label="Attachments" className="mt-4">
      <h2 className="h6 fw-semibold mb-3">
        <i className="bi bi-paperclip me-1" aria-hidden="true" />
        Attachments
        <span className="badge bg-secondary bg-opacity-25 text-dark ms-2 fw-normal">{attachments.length}</span>
      </h2>

      <div className="row g-3">
        {/* File list */}
        <div className="col-12 col-md-5">
          <ul className="list-group list-group-flush border rounded">
            {attachments.map((att) => (
              <li
                key={att.id}
                className={`list-group-item list-group-item-action d-flex align-items-center gap-2 small py-2 ${selected?.id === att.id ? 'active' : ''}`}
                role="button"
                tabIndex={0}
                onClick={() => setSelected(att)}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setSelected(att); }}
                aria-current={selected?.id === att.id ? 'true' : undefined}
                aria-label={`${att.fileName}, ${att.visibility}, ${att.scanStatus}`}
              >
                <i
                  className={`bi ${IMAGE_TYPES.includes(att.fileType) ? 'bi-file-image' : 'bi-file-earmark'} flex-shrink-0`}
                  aria-hidden="true"
                />
                <span className="text-truncate flex-grow-1" title={att.fileName}>{att.fileName}</span>
                <span className={`badge ${SCAN_BADGES[att.scanStatus].cls} ms-auto`} style={{ fontSize: '0.65rem' }}>
                  <i className={`bi ${SCAN_BADGES[att.scanStatus].icon} me-1`} aria-hidden="true" />
                  {SCAN_BADGES[att.scanStatus].label}
                </span>
              </li>
            ))}
          </ul>
        </div>

        {/* Detail / preview pane */}
        {selected && (
          <div className="col-12 col-md-7">
            <div className="border rounded p-3 h-100 d-flex flex-column gap-3">
              {/* Preview area */}
              <div
                className="border rounded d-flex align-items-center justify-content-center bg-light"
                style={{ minHeight: 160 }}
                aria-label={`Preview of ${selected.fileName}`}
              >
                {isRestricted ? (
                  <div className="text-center text-danger">
                    <i className="bi bi-shield-x display-5" aria-hidden="true" />
                    <p className="small mt-2 mb-0 fw-semibold">Threat detected — preview unavailable</p>
                  </div>
                ) : isImage ? (
                  <p className="text-muted small mb-0">
                    <i className="bi bi-image me-1" aria-hidden="true" />
                    Image preview (connect real URL to display)
                  </p>
                ) : (
                  <div className="text-center text-muted">
                    <i className="bi bi-file-earmark display-5" aria-hidden="true" />
                    <p className="small mt-2 mb-0">{selected.fileType}</p>
                  </div>
                )}
              </div>

              {/* Metadata */}
              <dl className="row g-1 small mb-0">
                <dt className="col-5 text-muted fw-normal">File name</dt>
                <dd className="col-7 mb-0 text-break">{selected.fileName}</dd>

                <dt className="col-5 text-muted fw-normal">Size</dt>
                <dd className="col-7 mb-0">{formatBytes(selected.size)}</dd>

                <dt className="col-5 text-muted fw-normal">Uploaded by</dt>
                <dd className="col-7 mb-0">{selected.uploader.name}</dd>

                <dt className="col-5 text-muted fw-normal">Uploaded at</dt>
                <dd className="col-7 mb-0">{formatDate(selected.uploadedAt)}</dd>

                <dt className="col-5 text-muted fw-normal">Visibility</dt>
                <dd className="col-7 mb-0">
                  <span className={`badge ${selected.visibility === 'public' ? 'bg-success' : 'bg-warning text-dark'}`}>
                    <i className={`bi ${selected.visibility === 'public' ? 'bi-eye' : 'bi-eye-slash'} me-1`} aria-hidden="true" />
                    {selected.visibility === 'public' ? 'Public' : 'Private'}
                  </span>
                </dd>

                <dt className="col-5 text-muted fw-normal">Scan status</dt>
                <dd className="col-7 mb-0">
                  {scan && (
                    <span className={`badge ${scan.cls}`}>
                      <i className={`bi ${scan.icon} me-1`} aria-hidden="true" />
                      {scan.label}
                    </span>
                  )}
                </dd>
              </dl>

              {/* Actions */}
              <div className="d-flex flex-wrap gap-2 mt-auto">
                {!isRestricted && (
                  <button type="button" className="btn btn-sm btn-outline-primary" disabled>
                    <i className="bi bi-download me-1" aria-hidden="true" />
                    Download
                  </button>
                )}
                {onVisibilityChange && (
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-secondary"
                    onClick={() =>
                      onVisibilityChange(
                        selected.id,
                        selected.visibility === 'public' ? 'private' : 'public'
                      )
                    }
                  >
                    <i className={`bi ${selected.visibility === 'public' ? 'bi-eye-slash' : 'bi-eye'} me-1`} aria-hidden="true" />
                    Make {selected.visibility === 'public' ? 'Private' : 'Public'}
                  </button>
                )}
                {onRemove && (
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-danger"
                    onClick={() => {
                      onRemove(selected.id);
                      setSelected(attachments.find((a) => a.id !== selected.id) ?? null);
                    }}
                  >
                    <i className="bi bi-trash me-1" aria-hidden="true" />
                    Remove
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export default AttachmentPreview;
