// components/Composer/ModeTabs.tsx
// SCR-5.2 — toggle between Reply (public) and Private Note modes
import React from 'react';

export type ComposerMode = 'reply' | 'note';

interface ModeTabsProps {
  mode: ComposerMode;
  onChange: (mode: ComposerMode) => void;
}

const ModeTabs: React.FC<ModeTabsProps> = ({ mode, onChange }) => (
  <div className="d-flex gap-0 border-bottom mb-2" role="tablist" aria-label="Composer mode">
    <button
      role="tab"
      type="button"
      aria-selected={mode === 'reply'}
      className={[
        'btn btn-sm px-3 py-2 rounded-0 border-0 border-bottom',
        mode === 'reply'
          ? 'fw-semibold text-primary border-primary border-2'
          : 'text-muted',
      ].join(' ')}
      style={{ borderBottomWidth: mode === 'reply' ? '2px' : '0', borderBottomStyle: 'solid' }}
      onClick={() => onChange('reply')}
    >
      <i className="bi bi-reply me-1" aria-hidden="true" />
      Reply
    </button>
    <button
      role="tab"
      type="button"
      aria-selected={mode === 'note'}
      className={[
        'btn btn-sm px-3 py-2 rounded-0 border-0',
        mode === 'note'
          ? 'fw-semibold text-warning border-warning border-2'
          : 'text-muted',
      ].join(' ')}
      style={{ borderBottomWidth: mode === 'note' ? '2px' : '0', borderBottomStyle: 'solid' }}
      onClick={() => onChange('note')}
    >
      <i className="bi bi-lock me-1" aria-hidden="true" />
      Private Note
    </button>
  </div>
);

export default ModeTabs;
