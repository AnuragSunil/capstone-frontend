// components/Composer/ReplyComposer.tsx
//
// WHY REFACTORED:
// 1. SELECTION-AWARE FORMATTING: Bold, Italic, and List now use
//    textarea.selectionStart / selectionEnd to wrap only the selected text.
//    If nothing is selected, they insert a sample placeholder.
// 2. CHARACTER COUNTER: Shows remaining characters with colour warnings at
//    80% (yellow) and at the limit (red). Send is disabled at the limit.
// 3. MAX BODY LENGTH: Configurable via MAX_BODY_LENGTH constant.
// 4. AUTOSAVE ABSTRACTION: The onSave callback is isolated and documented so
//    teams can swap in real persistence without touching the component logic.
// 5. KEPT: ModeTabs, MentionPicker, AttachmentUploader, canned responses,
//    Ctrl+Enter shortcut — all preserved.
//
import React, { useState, useCallback, useRef, useEffect } from 'react';
import Alert from 'react-bootstrap/Alert';
import Button from 'react-bootstrap/Button';
import ModeTabs, { type ComposerMode } from './ModeTabs';
import MentionPicker from './MentionPicker';
import AttachmentUploader from './AttachmentUploader';
import { useDraftAutosave } from '../../hooks/useDraftAutosave';
import { useMentions } from '../../hooks/useMentions';
import type { UserRef } from '../../types/workspace.types';
import { fetchDraft, saveDraft, deleteDraft } from '../../api/apiClient';

const MAX_BODY_LENGTH = 5000;
const WARN_THRESHOLD  = 0.8; // show yellow warning at 80% of max

const CANNED_RESPONSES = [
  { id: 'cr-1', label: 'Acknowledge receipt',  body: 'Thank you for reaching out. We have received your request and will be in touch shortly.' },
  { id: 'cr-2', label: 'Request more info',    body: 'Could you please provide additional details so we can better assist you?' },
  { id: 'cr-3', label: 'Escalation notice',    body: 'We are escalating this issue to our specialist team. You will hear back within 4 business hours.' },
];

interface Props {
  ticketId: string;
  canReply: boolean;
  onSend: (mode: ComposerMode, body: string, attachments: File[]) => Promise<void>;
  /** Pre-selects the reply or note tab when the modal opens. Defaults to 'reply'. */
  initialMode?: ComposerMode;
  /**
   * Called whenever the user switches between Reply and Private Note tabs.
   * ComposerModal uses this to keep its header title in sync with the active mode.
   */
  onModeChange?: (mode: ComposerMode) => void;
}

// ── Selection-aware formatting helper ───────────────────────────────────────
function applyFormat(
  textarea: HTMLTextAreaElement,
  wrapper: (selected: string) => string,
  placeholder: string
): string {
  const { value, selectionStart, selectionEnd } = textarea;
  const selected = value.slice(selectionStart, selectionEnd);
  const replacement = selected
    ? wrapper(selected)
    : wrapper(placeholder);

  const next =
    value.slice(0, selectionStart) + replacement + value.slice(selectionEnd);

  // Restore selection around the replaced text
  const newStart = selectionStart;
  const newEnd   = selectionStart + replacement.length;
  // Schedule selection restore after React re-renders
  requestAnimationFrame(() => {
    textarea.setSelectionRange(newStart, newEnd);
    textarea.focus();
  });

  return next;
}

const ReplyComposer: React.FC<Props> = ({ ticketId, canReply, onSend, initialMode = 'reply', onModeChange }) => {
  const [mode, setMode]             = useState<ComposerMode>(initialMode);

  const handleModeChange = (next: ComposerMode) => {
    setMode(next);
    onModeChange?.(next);
  };
  const [body, setBody]             = useState('');
  const [attachments, setAttachments] = useState<File[]>([]);
  const [sending, setSending]       = useState(false);
  const [sendError, setSendError]   = useState<string | null>(null);
  const [savedAt, setSavedAt]       = useState<string | null>(null);
  const [showCanned, setShowCanned] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // ── Load existing draft on mount ──────────────────────────────────────────
  useEffect(() => {
    if (!canReply) return;
    fetchDraft(ticketId).then((draft) => {
      if (draft && draft.bodyText) {
        setBody(draft.bodyText);
        // Backend stores mode as "REPLY" | "PRIVATE_NOTE" (field name: `mode`)
        if (draft.mode === 'PRIVATE_NOTE') setMode('note');
      }
    }).catch(() => {
      // Ignore — draft is best-effort
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ticketId]);

  const { isOpen: mentionOpen, suggestions, handleTextChange, pickMention, closePicker } = useMentions();

  const remaining   = MAX_BODY_LENGTH - body.length;
  const isOverLimit = remaining < 0;
  const isNearLimit = !isOverLimit && body.length >= MAX_BODY_LENGTH * WARN_THRESHOLD;
  const counterClass = isOverLimit
    ? 'reply-composer__char-counter reply-composer__char-counter--limit'
    : isNearLimit
      ? 'reply-composer__char-counter reply-composer__char-counter--warn'
      : 'reply-composer__char-counter';

  const handleBodyChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setBody(e.target.value);
    handleTextChange(e.target.value);
    setSavedAt(null);
  };

  const handleMentionSelect = (user: UserRef) => {
    const next = pickMention(user, body);
    setBody(next);
    textareaRef.current?.focus();
  };

  // ── Draft autosave ──────────────────────────────────────────────────────────
  // Persists to PUT /tickets/:id/draft via the apiClient; updates the "Saved at"
  // indicator on success and silently discards errors (best-effort save).
  const handleSaveDraft = useCallback(
    (content: string) => {
      if (!content.trim()) return;
      // Backend DraftMode uses "PRIVATE_NOTE" where the composer uses "note"
      const backendMode: 'REPLY' | 'INTERNAL_NOTE' =
        mode === 'note' ? 'INTERNAL_NOTE' : 'REPLY';
      saveDraft(ticketId, { bodyText: content, messageType: backendMode })
        .then(() => {
          setSavedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
        })
        .catch(() => {
          // Silent failure — draft save is best-effort
        });
    },
    [ticketId, mode]
  );

  useDraftAutosave({ content: body, onSave: handleSaveDraft, disabled: !canReply });

  // ── Send ────────────────────────────────────────────────────────────────────
  const handleSend = async () => {
    if (!body.trim() || isOverLimit) {
      textareaRef.current?.focus();
      return;
    }
    setSending(true);
    setSendError(null);
    try {
      await onSend(mode, body, attachments);
      setBody('');
      setAttachments([]);
      setSavedAt(null);
      // Remove draft from backend after successful send — fire-and-forget
      deleteDraft(ticketId).catch(() => { /* best-effort */ });
    } catch {
      setSendError('Failed to send. Please try again.');
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      handleSend();
    }
  };

  // ── Formatting ──────────────────────────────────────────────────────────────
  const applyBold = () => {
    if (!textareaRef.current) return;
    setBody(applyFormat(textareaRef.current, (s) => `**${s}**`, 'bold text'));
  };

  const applyItalic = () => {
    if (!textareaRef.current) return;
    setBody(applyFormat(textareaRef.current, (s) => `_${s}_`, 'italic text'));
  };

  const applyList = () => {
    if (!textareaRef.current) return;
    const { value, selectionStart, selectionEnd } = textareaRef.current;
    const selected = value.slice(selectionStart, selectionEnd);
    // If multiple lines are selected, bullet each one; otherwise add a new item
    const lines = selected
      ? selected.split('\n').map((l) => `- ${l}`).join('\n')
      : '- list item';
    const next = value.slice(0, selectionStart) + lines + value.slice(selectionEnd);
    setBody(next);
    requestAnimationFrame(() => {
      textareaRef.current?.setSelectionRange(selectionStart, selectionStart + lines.length);
      textareaRef.current?.focus();
    });
  };

  // ── Canned responses ────────────────────────────────────────────────────────
  const insertCannedResponse = (text: string) => {
    setBody((prev) => (prev ? `${prev}\n\n${text}` : text));
    setShowCanned(false);
    textareaRef.current?.focus();
  };

  const isNote = mode === 'note';

  return (
    <div className={`reply-composer ${isNote ? 'reply-composer--note' : ''}`} aria-label="Message composer">
      <ModeTabs activeMode={mode} onChange={handleModeChange} disabled={!canReply} />

      <div
        className="reply-composer__panel"
        id="composer-panel"
        role="tabpanel"
        aria-labelledby={isNote ? 'tab-note' : 'tab-reply'}
      >
        {!canReply && (
          <Alert variant="secondary" className="mb-2 py-2">
            <i className="bi bi-lock-fill me-2" aria-hidden="true" />
            You don't have permission to reply to this ticket.
          </Alert>
        )}

        {sendError && (
          <Alert
            variant="danger"
            dismissible
            onClose={() => setSendError(null)}
            className="mb-2 py-2"
            role="alert"
          >
            <i className="bi bi-exclamation-triangle-fill me-2" aria-hidden="true" />
            {sendError}
          </Alert>
        )}

        {/* Toolbar */}
        <div className="reply-composer__toolbar" aria-label="Formatting toolbar">
          <button
            type="button" className="composer-tool-btn"
            aria-label="Bold selected text" title="Bold (wraps selection)"
            disabled={!canReply} onClick={applyBold}
          >
            <i className="bi bi-type-bold" aria-hidden="true" />
          </button>
          <button
            type="button" className="composer-tool-btn"
            aria-label="Italic selected text" title="Italic (wraps selection)"
            disabled={!canReply} onClick={applyItalic}
          >
            <i className="bi bi-type-italic" aria-hidden="true" />
          </button>
          <button
            type="button" className="composer-tool-btn"
            aria-label="Bulleted list" title="Bulleted list (wraps selection)"
            disabled={!canReply} onClick={applyList}
          >
            <i className="bi bi-list-ul" aria-hidden="true" />
          </button>

          <div className="composer-tool-divider" role="separator" />

          {/* Canned responses */}
          <div className="composer-canned-wrapper">
            <button
              type="button"
              className="composer-tool-btn"
              aria-label="Insert canned response"
              title="Canned responses"
              disabled={!canReply}
              onClick={() => setShowCanned((v) => !v)}
              aria-expanded={showCanned}
              aria-haspopup="listbox"
            >
              <i className="bi bi-chat-square-quote" aria-hidden="true" />
            </button>
            {showCanned && (
              <ul
                className="composer-canned-dropdown"
                role="listbox"
                aria-label="Canned responses"
                // Escape key closes the dropdown and returns focus to the button
                onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); setShowCanned(false); textareaRef.current?.focus(); } }}
              >
                {CANNED_RESPONSES.map((cr) => (
                  <li key={cr.id} role="option" aria-selected={false}>
                    <button
                      type="button"
                      className="composer-canned-item"
                      onClick={() => insertCannedResponse(cr.body)}
                    >
                      {cr.label}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Textarea + mention picker */}
        <div className="reply-composer__textarea-wrap position-relative">
          <textarea
            ref={textareaRef}
            className={`reply-composer__textarea form-control ${isNote ? 'reply-composer__textarea--note' : ''}`}
            value={body}
            onChange={handleBodyChange}
            onKeyDown={handleKeyDown}
            disabled={!canReply || sending}
            rows={5}
            maxLength={MAX_BODY_LENGTH + 50} // allow slight overshoot to show counter
            placeholder={
              isNote
                ? 'Write an internal note… (@mention a colleague)'
                : 'Write a reply to the customer… (@mention or use canned responses)'
            }
            aria-label={isNote ? 'Private note content' : 'Reply content'}
            aria-describedby="composer-hint"
          />
          {mentionOpen && (
            <MentionPicker
              suggestions={suggestions}
              onSelect={handleMentionSelect}
              onClose={closePicker}
            />
          )}
        </div>

        {/* Character counter */}
        <div className={counterClass} aria-live="polite" aria-atomic="true">
          {isOverLimit
            ? `${Math.abs(remaining)} characters over limit`
            : `${remaining} / ${MAX_BODY_LENGTH}`}
        </div>

        {/* Footer row */}
        <div className="reply-composer__footer">
          <div className="reply-composer__footer-left">
            <AttachmentUploader onFilesReady={setAttachments} ticketId={ticketId} />
          </div>

          <div className="reply-composer__footer-right">
            {savedAt && (
              <span
                className="reply-composer__saved-indicator"
                aria-live="polite"
                id="composer-hint"
              >
                <i className="bi bi-check-circle-fill me-1 text-success" aria-hidden="true" />
                Saved at {savedAt}
              </span>
            )}
            <span className="reply-composer__shortcut text-muted small me-2">
              Ctrl+Enter to send
            </span>
            <Button
              variant={isNote ? 'warning' : 'primary'}
              size="sm"
              disabled={!canReply || sending || !body.trim() || isOverLimit}
              onClick={handleSend}
              aria-label={sending ? 'Sending…' : (isNote ? 'Add private note' : 'Send reply')}
            >
              {sending ? (
                <>
                  <span className="spinner-border spinner-border-sm me-1" role="status" aria-hidden="true" />
                  Sending…
                </>
              ) : (
                <>
                  <i className={`bi ${isNote ? 'bi-lock' : 'bi-send'} me-1`} aria-hidden="true" />
                  {isNote ? 'Add Note' : 'Send Reply'}
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReplyComposer;
