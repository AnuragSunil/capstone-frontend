// components/Composer/ModeTabs.tsx
import React from 'react';
import Nav from 'react-bootstrap/Nav';

export type ComposerMode = 'reply' | 'note';

interface Props {
  activeMode: ComposerMode;
  onChange: (mode: ComposerMode) => void;
  disabled?: boolean;
}

const ModeTabs: React.FC<Props> = ({ activeMode, onChange, disabled = false }) => (
  <Nav
    variant="tabs"
    className="composer-tabs"
    role="tablist"
    aria-label="Composer mode"
  >
    <Nav.Item>
      <Nav.Link
        eventKey="reply"
        active={activeMode === 'reply'}
        disabled={disabled}
        onClick={() => onChange('reply')}
        role="tab"
        aria-selected={activeMode === 'reply'}
        aria-controls="composer-panel"
        id="tab-reply"
      >
        <i className="bi bi-reply me-1" aria-hidden="true" />
        Reply
      </Nav.Link>
    </Nav.Item>
    <Nav.Item>
      <Nav.Link
        eventKey="note"
        active={activeMode === 'note'}
        disabled={disabled}
        onClick={() => onChange('note')}
        role="tab"
        aria-selected={activeMode === 'note'}
        aria-controls="composer-panel"
        id="tab-note"
      >
        <i className="bi bi-lock me-1" aria-hidden="true" />
        Private Note
      </Nav.Link>
    </Nav.Item>
  </Nav>
);

export default ModeTabs;
