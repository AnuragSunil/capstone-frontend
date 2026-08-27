// components/Composer/AttachmentUploader.tsx
//
// WHY REFACTORED:
// 1. BUG FIX: The previous off-by-one called onFilesReady only inside the
//    last file's interval tick. Now all valid files complete their progress
//    independently; a shared counter fires onFilesReady once all are at 100%.
// 2. UX: Added "Clear all" button and a summary count of ready files.
// 3. UX: Drop zone shows a visual prompt even when files are pending.
// 4. STATE: Each file's progress is tracked independently via a Map ID key,
//    so removing one file doesn't disturb others.
//
import React, { useRef, useState, useCallback } from 'react';
import ProgressBar from 'react-bootstrap/ProgressBar';
import Alert from 'react-bootstrap/Alert';
import { uploadAttachment } from '../../api/apiClient';

const MAX_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
const ALLOWED_TYPES = [
  'image/png', 'image/jpeg', 'image/gif', 'image/webp',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];

interface PendingFile {
  id: string;
  file: File;
  name: string;
  size: number;
  progress: number; // 0–100
  error?: string;
}

interface Props {
  onFilesReady: (files: File[]) => void;
  /** When provided, files are immediately uploaded to the backend on selection */
  ticketId?: string;
}

function makeId(): string {
  return Math.random().toString(36).slice(2, 10);
}

const AttachmentUploader: React.FC<Props> = ({ onFilesReady, ticketId }) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<PendingFile[]>([]);
  const [dragOver, setDragOver] = useState(false);

  // Track which file IDs have finished uploading so we can fire onFilesReady
  // only once — after ALL valid files reach 100%.
  const completedRef = useRef<Set<string>>(new Set());
  const validFilesRef = useRef<Map<string, File>>(new Map());

  const processFiles = useCallback(
    (rawFiles: FileList | null) => {
      if (!rawFiles || rawFiles.length === 0) return;

      const newItems: PendingFile[] = [];
      const validEntries: { id: string; file: File }[] = [];

      Array.from(rawFiles).forEach((file) => {
        const id = makeId();
        if (!ALLOWED_TYPES.includes(file.type)) {
          newItems.push({ id, file, name: file.name, size: file.size, progress: 0, error: 'Unsupported file type' });
          return;
        }
        if (file.size > MAX_SIZE_BYTES) {
          newItems.push({ id, file, name: file.name, size: file.size, progress: 0, error: 'File exceeds 10 MB limit' });
          return;
        }
        newItems.push({ id, file, name: file.name, size: file.size, progress: 0 });
        validEntries.push({ id, file });
      });

      // Register valid files in the ref before kicking off progress tracking
      validEntries.forEach(({ id, file }) => validFilesRef.current.set(id, file));

      setPending((prev) => [...prev, ...newItems]);

      if (ticketId) {
        // ── Real upload to backend ──────────────────────────────────────────
        // Drive progress: 0 → 40 (sending) → 100 (done) or error
        validEntries.forEach(({ id, file }) => {
          // Show partial progress immediately
          setPending((prev) => prev.map((p) => (p.id === id ? { ...p, progress: 40 } : p)));

          uploadAttachment(file, ticketId)
            .then(() => {
              setPending((prev) => prev.map((p) => (p.id === id ? { ...p, progress: 100 } : p)));
              completedRef.current.add(id);
              if (completedRef.current.size === validFilesRef.current.size) {
                onFilesReady(Array.from(validFilesRef.current.values()));
              }
            })
            .catch(() => {
              setPending((prev) =>
                prev.map((p) => (p.id === id ? { ...p, progress: 0, error: 'Upload failed — please retry' } : p))
              );
              validFilesRef.current.delete(id);
            });
        });
      } else {
        // ── Simulated progress (no ticketId available yet, e.g. new ticket) ─
        validEntries.forEach(({ id }) => {
          let prog = 0;
          const interval = setInterval(() => {
            prog = Math.min(prog + 20, 100);
            setPending((prev) =>
              prev.map((p) => (p.id === id ? { ...p, progress: prog } : p))
            );
            if (prog === 100) {
              clearInterval(interval);
              completedRef.current.add(id);
              if (completedRef.current.size === validFilesRef.current.size) {
                onFilesReady(Array.from(validFilesRef.current.values()));
              }
            }
          }, 200);
        });
      }
    },
    [onFilesReady, ticketId]
  );

  const removeFile = (id: string) => {
    setPending((prev) => prev.filter((p) => p.id !== id));
    completedRef.current.delete(id);
    validFilesRef.current.delete(id);
  };

  const clearAll = () => {
    setPending([]);
    completedRef.current.clear();
    validFilesRef.current.clear();
    onFilesReady([]);
    if (inputRef.current) inputRef.current.value = '';
  };

  const readyCount = pending.filter((p) => !p.error && p.progress === 100).length;
  const hasAny = pending.length > 0;

  return (
    <div
      className={`attachment-uploader ${dragOver ? 'attachment-uploader--drag-over' : ''}`}
      onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => { e.preventDefault(); setDragOver(false); processFiles(e.dataTransfer.files); }}
      aria-label="Attachment drop zone"
    >
      <input
        ref={inputRef}
        type="file"
        multiple
        accept={ALLOWED_TYPES.join(',')}
        className="d-none"
        aria-hidden="true"
        onChange={(e) => processFiles(e.target.files)}
      />

      {/* Trigger row — always visible so users can add more files */}
      <div className="d-flex align-items-center gap-2 flex-wrap">
        <button
          type="button"
          className="attachment-uploader__trigger btn btn-sm btn-outline-secondary"
          onClick={() => inputRef.current?.click()}
          aria-label="Attach files"
        >
          <i className="bi bi-paperclip me-1" aria-hidden="true" />
          {hasAny ? 'Add more' : 'Attach files'}
        </button>

        {hasAny && (
          <>
            {readyCount > 0 && (
              <span className="text-muted small">
                {readyCount} file{readyCount !== 1 ? 's' : ''} ready
              </span>
            )}
            <button
              type="button"
              className="attachment-uploader__clear-btn"
              onClick={clearAll}
              aria-label="Clear all attachments"
            >
              Clear all
            </button>
          </>
        )}
      </div>

      {hasAny && (
        <ul className="attachment-uploader__list mt-2" aria-label="Pending uploads">
          {pending.map((p) => (
            <li key={p.id} className="attachment-uploader__item">
              <span className="attachment-uploader__filename" title={p.name}>
                {p.name}
              </span>
              {p.error ? (
                <Alert
                  variant="danger"
                  className="attachment-uploader__error py-0 px-2 mb-0 ms-2"
                  role="alert"
                >
                  {p.error}
                </Alert>
              ) : (
                <ProgressBar
                  now={p.progress}
                  className="attachment-uploader__progress ms-2"
                  aria-label={`Uploading ${p.name}: ${p.progress}%`}
                  variant={p.progress === 100 ? 'success' : 'primary'}
                />
              )}
              <button
                type="button"
                className="btn-close btn-close-sm ms-2"
                aria-label={`Remove ${p.name}`}
                onClick={() => removeFile(p.id)}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default AttachmentUploader;
