// components/Composer/ReplyComposer.tsx
// SCR-5.2 — full composer: reply / private note, mentions, attachments, autosave
// WRK-US-001, WRK-US-002, WRK-US-003, WRK-US-004
import React, { useCallback, useRef, useState } from 'react';
import ModeTabs, { type ComposerMode } from './ModeTabs';
import MentionPicker from './MentionPicker';
import AttachmentUploader, { type StagedFile } from './AttachmentUploader';
import { useDraftAutosave } from '../../hooks/useDraftAutosave';
import { useMentions } from '../../hooks/useMentions';
import type { Message, UserRef } from '../../types/workspace.types';

interface ReplyComposerProps {
  ticketId: string;
  onSend: (message: Omit<Message, 'id' | 'createdAt' | 'status'>) => void;
  /** Current agent acting as author */
  currentUser: UserRef;
  /** Disable sending (e.g. ticket is closed) */
  disabled?: boolean;
  /** Called after a successful send when sendAndResolve is checked */
  onResolve?: () => void;
}

// ─── Inner composer (keyed by mode+ticketId so state resets on slot change) ───

interface InnerComposerProps extends ReplyComposerProps {
  mode: ComposerMode;
  onModeChange: (mode: ComposerMode) => void;
}

function readDraft(ticketId: string, mode: ComposerMode): string {
  try { return localStorage.getItem(`draft:${ticketId}:${mode}`) ?? ''; } catch { return ''; }
}

const InnerComposer: React.FC<InnerComposerProps> = ({
  ticketId,
  onSend,
  onResolve,
  currentUser,
  disabled = false,
  mode,
  onModeChange,
}) => {
  const [body, setBody] = useState<string>(() => readDraft(ticketId, mode));
  const [sendState, setSendState] = useState<'idle' | 'sending' | 'error'>('idle');
  const [autosaveError, setAutosaveError] = useState(false);
  const [mentionQuery, setMentionQuery] = useState('');
  const [staged, setStaged] = useState<StagedFile[]>([]);
  // WRK-US-001: "send and resolve" option (SCR-5.2 — send-and-transition)
  // TODO [Backend integration]: on send, if sendAndResolve=true also call
  //   POST /tickets/:id/transition { status: 'resolved' }
  const [sendAndResolve, setSendAndResolve] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const mentionCursorRef = useRef<number>(-1);

  const { clearDraft } = useDraftAutosave({
    ticketId,
    mode,
    value: body,
    onSaveFailure: () => setAutosaveError(true),
  });

  const { suggestions } = useMentions(mentionQuery);

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setBody(val);
    setAutosaveError(false);

    const cursor = e.target.selectionStart;
    const textBefore = val.slice(0, cursor);
    const atMatch = textBefore.match(/@(\w*)$/);
    if (atMatch) {
      mentionCursorRef.current = textBefore.lastIndexOf('@');
      setMentionQuery(atMatch[1]);
    } else {
      mentionCursorRef.current = -1;
      setMentionQuery('');
    }
  };

  const handleMentionSelect = useCallback(
    (user: UserRef) => {
      if (mentionCursorRef.current === -1) return;
      const atIdx = mentionCursorRef.current;
      const cursor = textareaRef.current?.selectionStart ?? body.length;
      const before = body.slice(0, atIdx);
      const after = body.slice(cursor);
      const inserted = `@${user.name} `;
      const next = before + inserted + after;
      setBody(next);
      setMentionQuery('');
      mentionCursorRef.current = -1;
      requestAnimationFrame(() => {
        if (textareaRef.current) {
          textareaRef.current.focus();
          const pos = (before + inserted).length;
          textareaRef.current.setSelectionRange(pos, pos);
        }
      });
    },
    [body]
  );

  const handleAddFiles = (files: File[]) => {
    const newItems: StagedFile[] = files.map((f) => ({
      id: `${Date.now()}-${f.name}`,
      file: f,
      visibility: mode === 'note' ? 'private' : 'public',
    }));
    setStaged((prev) => [...prev, ...newItems]);
  };

  const handleRemoveFile = (id: string) =>
    setStaged((prev) => prev.filter((s) => s.id !== id));

  const handleToggleVisibility = (id: string) =>
    setStaged((prev) =>
      prev.map((s) =>
        s.id === id
          ? { ...s, visibility: s.visibility === 'public' ? 'private' : 'public' }
          : s
      )
    );

  // Can send if there is text OR at least one staged attachment
  const canSend = body.trim().length > 0 || staged.length > 0;

  const handleSend = async () => {
    if (!canSend) return;
    setSendState('sending');
    try {
      await new Promise<void>((res) => setTimeout(res, 600));
      // Convert StagedFile (browser File objects) → Attachment shape
      const attachments = staged.map((sf) => ({
        id: sf.id,
        fileName: sf.file.name,
        fileType: sf.file.type || 'application/octet-stream',
        size: sf.file.size,
        uploader: currentUser,
        uploadedAt: new Date().toISOString(),
        visibility: sf.visibility,
        scanStatus: 'pending' as const,
      }));
      onSend({
        ticketId,
        type: mode === 'reply' ? 'reply' : 'private_note',
        author: currentUser,
        body: body.trim(),
        mentions: [...body.matchAll(/@(\w+)/g)].map((m) => m[1]),
        attachments,
      });
      // TODO [Backend integration]: if sendAndResolve, call
      //   POST /tickets/:id/transition { status: 'resolved' }
      if (sendAndResolve) {
        onResolve?.();
      }
      clearDraft();
      setBody('');
      setStaged([]);
      setSendState('idle');
    } catch {
      setSendState('error');
    }
  };

  const handleDiscard = () => {
    setBody('');
    setStaged([]);
    clearDraft();
    setSendState('idle');
  };

  const isNote = mode === 'note';

  // SCR-5.1: closed ticket read-only banner
  if (disabled) {
    return (
      <div
        className="card border border-secondary rounded-3 bg-light"
        aria-label="Message composer"
        aria-disabled="true"
      >
        <div className="card-body py-3 px-4 text-center text-muted">
          <i className="bi bi-lock-fill display-6 d-block mb-2" aria-hidden="true" />
          <p className="mb-0 small fw-semibold">This ticket is closed</p>
          <p className="mb-0 small">Reopen the ticket to send a reply or add a note.</p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`card border rounded-3 ${isNote ? 'border-warning' : 'border-primary'}`}
      aria-label="Message composer"
    >
      {/* Header / mode tabs */}
      <div className={`card-header py-0 px-3 ${isNote ? 'bg-warning bg-opacity-10' : 'bg-primary bg-opacity-10'}`}>
        <ModeTabs mode={mode} onChange={onModeChange} />
      </div>

      {/* Private note badge */}
      {isNote && (
        <div className="px-3 pt-2">
          <span className="badge bg-warning text-dark small">
            <i className="bi bi-lock-fill me-1" aria-hidden="true" />
            Private — only visible to agents
          </span>
        </div>
      )}

      {/* Text area */}
      <div className="card-body py-2 px-3 position-relative">
        <textarea
          ref={textareaRef}
          id={`composer-${ticketId}`}
          className="form-control border-0 shadow-none resize-none p-0"
          rows={4}
          placeholder={
            isNote
              ? 'Write an internal note… use @name to mention a colleague'
              : 'Write a reply to the customer…'
          }
          value={body}
          onChange={handleChange}
          disabled={sendState === 'sending'}
          aria-label={isNote ? 'Private note body' : 'Reply body'}
          aria-describedby={autosaveError ? `composer-save-err-${ticketId}` : undefined}
        />
        <div className="position-relative">
          <MentionPicker suggestions={suggestions} onSelect={handleMentionSelect} />
        </div>
      </div>

      {/* Toolbar */}
      <div className="card-footer bg-transparent border-top py-2 px-3">
        <AttachmentUploader
          staged={staged}
          onAdd={handleAddFiles}
          onRemove={handleRemoveFile}
          onToggleVisibility={handleToggleVisibility}
        />

        {autosaveError && (
          <div
            id={`composer-save-err-${ticketId}`}
            className="small text-danger mt-1"
            role="alert"
          >
            <i className="bi bi-exclamation-triangle me-1" aria-hidden="true" />
            Auto-save failed — your changes may not be saved.
          </div>
        )}
        {sendState === 'error' && (
          <div className="small text-danger mt-1" role="alert">
            <i className="bi bi-x-circle me-1" aria-hidden="true" />
            Send failed. Please try again.
          </div>
        )}
        {body && !autosaveError && sendState === 'idle' && (
          <div className="small text-muted mt-1" aria-live="polite">
            <i className="bi bi-cloud-check me-1" aria-hidden="true" />
            Draft auto-saved
          </div>
        )}

        {/* WRK-US-001 / SCR-5.2: send-and-transition option */}
        {!isNote && (
          <div className="form-check mt-2">
            <input
              className="form-check-input"
              type="checkbox"
              id={`send-resolve-${ticketId}`}
              checked={sendAndResolve}
              onChange={(e) => setSendAndResolve(e.target.checked)}
            />
            <label className="form-check-label small text-muted" htmlFor={`send-resolve-${ticketId}`}>
              Resolve ticket after sending
            </label>
          </div>
        )}

        <div className="d-flex justify-content-end gap-2 mt-2">
          <button
            type="button"
            className="btn btn-sm btn-outline-secondary"
            onClick={handleDiscard}
            disabled={sendState === 'sending'}
          >
            Discard
          </button>
          <button
            type="button"
            className={`btn btn-sm ${isNote ? 'btn-warning' : 'btn-primary'}`}
            onClick={handleSend}
            disabled={!canSend || sendState === 'sending'}
            aria-busy={sendState === 'sending'}
          >
            {sendState === 'sending' ? (
              <>
                <span className="spinner-border spinner-border-sm me-1" aria-hidden="true" />
                Sending…
              </>
            ) : isNote ? (
              <>
                <i className="bi bi-lock me-1" aria-hidden="true" />
                Save Note
              </>
            ) : sendAndResolve ? (
              <>
                <i className="bi bi-send-check me-1" aria-hidden="true" />
                Send &amp; Resolve
              </>
            ) : (
              <>
                <i className="bi bi-send me-1" aria-hidden="true" />
                Send Reply
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

// ─── Outer wrapper — holds mode state and remounts inner on slot change ────────

const ReplyComposer: React.FC<ReplyComposerProps> = (props) => {
  const [mode, setMode] = useState<ComposerMode>('reply');
  // Re-key the inner component when mode or ticketId changes so its state resets
  const slotKey = `${props.ticketId}:${mode}`;

  return (
    <InnerComposer
      key={slotKey}
      {...props}
      mode={mode}
      onModeChange={setMode}
    />
  );
};

export default ReplyComposer;
