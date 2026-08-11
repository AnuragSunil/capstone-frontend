// components/Composer/AttachmentUploader.tsx
// WRK-US-006 — file picker + staged attachment list for the composer
import React, { useRef } from 'react';

export interface StagedFile {
  id: string;
  file: File;
  visibility: 'public' | 'private';
}

interface AttachmentUploaderProps {
  staged: StagedFile[];
  onAdd: (files: File[]) => void;
  onRemove: (id: string) => void;
  onToggleVisibility: (id: string) => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const AttachmentUploader: React.FC<AttachmentUploaderProps> = ({
  staged,
  onAdd,
  onRemove,
  onToggleVisibility,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length) onAdd(files);
    // reset so the same file can be re-added after removal
    e.target.value = '';
  };

  return (
    <div className="mt-2">
      <button
        type="button"
        className="btn btn-sm btn-outline-secondary"
        onClick={() => inputRef.current?.click()}
        aria-label="Attach files"
      >
        <i className="bi bi-paperclip me-1" aria-hidden="true" />
        Attach
      </button>
      <input
        ref={inputRef}
        type="file"
        multiple
        className="d-none"
        aria-hidden="true"
        onChange={handleFiles}
      />

      {staged.length > 0 && (
        <ul className="list-unstyled mt-2 mb-0 d-flex flex-wrap gap-2">
          {staged.map((sf) => (
            <li
              key={sf.id}
              className="d-flex align-items-center gap-1 border rounded px-2 py-1 bg-light small"
            >
              <i className="bi bi-file-earmark text-muted" aria-hidden="true" />
              <span className="text-truncate" style={{ maxWidth: 140 }} title={sf.file.name}>
                {sf.file.name}
              </span>
              <span className="text-muted">({formatBytes(sf.file.size)})</span>
              <button
                type="button"
                className={`btn btn-link btn-sm p-0 ms-1 text-decoration-none ${
                  sf.visibility === 'public' ? 'text-success' : 'text-warning'
                }`}
                title={`Visibility: ${sf.visibility}. Click to toggle.`}
                onClick={() => onToggleVisibility(sf.id)}
                aria-label={`Toggle visibility for ${sf.file.name}, currently ${sf.visibility}`}
              >
                <i
                  className={`bi ${sf.visibility === 'public' ? 'bi-eye' : 'bi-eye-slash'}`}
                  aria-hidden="true"
                />
              </button>
              <button
                type="button"
                className="btn btn-link btn-sm p-0 ms-1 text-danger text-decoration-none"
                onClick={() => onRemove(sf.id)}
                aria-label={`Remove ${sf.file.name}`}
              >
                <i className="bi bi-x" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default AttachmentUploader;
