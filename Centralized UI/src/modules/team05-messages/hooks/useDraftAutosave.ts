// hooks/useDraftAutosave.ts
// WRK-US-004: auto-save unfinished responses to localStorage
// Key: `draft:<ticketId>:<mode>`
//
// ─── FUTURE BACKEND INTEGRATION ──────────────────────────────────────────────
// TODO [Backend integration]:
//   When the real API is available, replace the localStorage.setItem call
//   with a debounced PUT /tickets/:id/draft  { body, mode }
//   Keep localStorage as a fast optimistic fallback for offline/tab-crash cases.
//   The server-side draft should be fetched on ticket open:
//     GET /tickets/:id/draft → { body, mode } → pre-fill the composer
//   Draft endpoint: PUT /tickets/:id/draft  (Teams 5 owns this)
// ─────────────────────────────────────────────────────────────────────────────
import { useCallback, useEffect, useRef } from 'react';

const AUTOSAVE_DELAY_MS = 1500;

function storageKey(ticketId: string, mode: 'reply' | 'note') {
  return `draft:${ticketId}:${mode}`;
}

export interface DraftAutosaveOptions {
  ticketId: string;
  mode: 'reply' | 'note';
  value: string;
  onSaveFailure?: () => void;
}

/** Returns helpers for loading and clearing the stored draft. */
export function useDraftAutosave({
  ticketId,
  mode,
  value,
  onSaveFailure,
}: DraftAutosaveOptions) {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Debounced auto-save: fires 1.5 s after the user stops typing
  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      try {
        if (value.trim()) {
          // TODO [Backend integration]: also call PUT /tickets/:id/draft here
          localStorage.setItem(storageKey(ticketId, mode), value);
        } else {
          // TODO [Backend integration]: also call DELETE /tickets/:id/draft here
          localStorage.removeItem(storageKey(ticketId, mode));
        }
      } catch {
        onSaveFailure?.();
      }
    }, AUTOSAVE_DELAY_MS);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [ticketId, mode, value, onSaveFailure]);

  const loadDraft = useCallback((): string => {
    try {
      // TODO [Backend integration]: also check server-side draft if localStorage is empty
      return localStorage.getItem(storageKey(ticketId, mode)) ?? '';
    } catch {
      return '';
    }
  }, [ticketId, mode]);

  const clearDraft = useCallback(() => {
    try {
      // TODO [Backend integration]: also call DELETE /tickets/:id/draft here
      localStorage.removeItem(storageKey(ticketId, mode));
    } catch {
      // ignore
    }
  }, [ticketId, mode]);

  return { loadDraft, clearDraft };
}
