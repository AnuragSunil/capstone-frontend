// components/Composer/MentionPicker.tsx
// WRK-US-003 — dropdown showing user suggestions for @ mentions
import React from 'react';
import type { UserRef } from '../../types/workspace.types';

interface MentionPickerProps {
  suggestions: UserRef[];
  onSelect: (user: UserRef) => void;
}

const MentionPicker: React.FC<MentionPickerProps> = ({ suggestions, onSelect }) => {
  if (suggestions.length === 0) return null;

  return (
    <ul
      className="list-unstyled border rounded bg-white shadow-sm position-absolute mb-0"
      role="listbox"
      aria-label="User suggestions"
      style={{ zIndex: 1050, minWidth: '200px', bottom: '100%', left: 0 }}
    >
      {suggestions.map((user) => (
        <li key={user.id} role="option" aria-selected={false}>
          <button
            type="button"
            className="btn btn-sm btn-link text-dark text-decoration-none w-100 text-start px-3 py-2 d-flex align-items-center gap-2"
            onMouseDown={(e) => {
              // prevent blur on textarea before selection
              e.preventDefault();
              onSelect(user);
            }}
          >
            <span
              className="rounded-circle d-flex align-items-center justify-content-center bg-primary text-white flex-shrink-0"
              style={{ width: 24, height: 24, fontSize: 11 }}
              aria-hidden="true"
            >
              {user.name.charAt(0)}
            </span>
            <span className="small">{user.name}</span>
          </button>
        </li>
      ))}
    </ul>
  );
};

export default MentionPicker;
