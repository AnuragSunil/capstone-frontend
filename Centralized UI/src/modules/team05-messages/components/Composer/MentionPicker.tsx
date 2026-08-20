// components/Composer/MentionPicker.tsx
//
// WHY REFACTORED:
// 1. ACCESSIBILITY: Added full keyboard navigation:
//    - ArrowDown moves focus to next suggestion
//    - ArrowUp moves focus to previous suggestion
//    - Enter selects the active item
//    - Escape closes the picker
//    ARIA: role="listbox" + aria-activedescendant on the container so screen
//    readers announce the highlighted item without moving DOM focus away from
//    the textarea.
// 2. UX: Active item scrolls into view automatically.
// 3. REUSE: Uses UserAvatar instead of duplicated inline initials logic.
//
import React, { useEffect, useRef, useState } from 'react';
import type { UserRef } from '../../types/workspace.types';
import UserAvatar from '../shared/UserAvatar';

interface Props {
  suggestions: UserRef[];
  onSelect: (user: UserRef) => void;
  onClose: () => void;
}

const MentionPicker: React.FC<Props> = ({ suggestions, onSelect, onClose }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [activeIdx, setActiveIdx] = useState(0);

  // Reset active index whenever the suggestion list changes
  useEffect(() => { setActiveIdx(0); }, [suggestions]);

  // Scroll active item into view
  useEffect(() => {
    itemRefs.current[activeIdx]?.scrollIntoView({ block: 'nearest' });
  }, [activeIdx]);

  // Close on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [onClose]);

  // Keyboard navigation — listen on the document so the textarea keeps focus
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIdx((i) => Math.min(i + 1, suggestions.length - 1));
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIdx((i) => Math.max(i - 1, 0));
        return;
      }
      if (e.key === 'Enter' && suggestions.length > 0) {
        e.preventDefault();
        onSelect(suggestions[activeIdx]);
      }
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [activeIdx, suggestions, onSelect, onClose]);

  if (suggestions.length === 0) return null;

  return (
    <div
      ref={containerRef}
      className="mention-picker"
      role="listbox"
      aria-label="Mention suggestions"
      // aria-activedescendant lets screen readers track the highlighted option
      // while keyboard focus stays on the textarea
      aria-activedescendant={`mention-option-${activeIdx}`}
    >
      {suggestions.map((user, idx) => (
        <div
          key={user.id}
          id={`mention-option-${idx}`}
          ref={(el) => { itemRefs.current[idx] = el; }}
          className={`mention-picker__item ${idx === activeIdx ? 'mention-picker__item--active' : ''}`}
          role="option"
          aria-selected={idx === activeIdx}
          onMouseEnter={() => setActiveIdx(idx)}
          onClick={() => onSelect(user)}
        >
          <UserAvatar name={user.name} avatarUrl={user.avatarUrl} size={1.5} />
          <span className="mention-picker__name">{user.name}</span>
        </div>
      ))}
    </div>
  );
};

export default MentionPicker;
