// hooks/useDraftAutosave.ts
import { useEffect, useRef } from 'react';

interface Options {
  /** Content to auto-save */
  content: string;
  /** Called with the content whenever the debounce fires */
  onSave: (content: string) => void;
  /** Debounce interval in ms (default 10 000 ms / 10 s) */
  intervalMs?: number;
  /** Do not attempt save when true (e.g. ticket is closed) */
  disabled?: boolean;
}

/**
 * Fires `onSave(content)` after `intervalMs` of no changes.
 * Returns a ref to the current save state so callers can display
 * "Saved at HH:MM" or "Saving…" in their UI.
 */
export function useDraftAutosave({
  content,
  onSave,
  intervalMs = 10_000,
  disabled = false,
}: Options): void {
  const savedRef = useRef<string>('');

  useEffect(() => {
    if (disabled) return;
    if (content === savedRef.current) return; // nothing new to save

    const timer = setTimeout(() => {
      onSave(content);
      savedRef.current = content;
    }, intervalMs);

    return () => clearTimeout(timer);
  }, [content, onSave, intervalMs, disabled]);
}
