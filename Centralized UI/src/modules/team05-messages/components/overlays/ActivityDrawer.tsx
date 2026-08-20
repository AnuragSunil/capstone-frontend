// components/overlays/ActivityDrawer.tsx  — SCR-5.3
//
// Wraps ActivityTimeline in a Bootstrap Offcanvas that slides in from the right.
// Triggered from:
//   • "View Activity" button in the workspace action bar
//   • "N events" count link in the activity preview strip
//
// The drawer does NOT replace the workspace — it overlays it, so agents can
// cross-reference the conversation and the audit log simultaneously.
//
import React from 'react';
import Offcanvas from 'react-bootstrap/Offcanvas';
import ActivityTimeline from '../ActivityTimeline/ActivityTimeline';
import type { ActivityEvent } from '../../types/workspace.types';

interface Props {
  show: boolean;
  events: ActivityEvent[];
  onHide: () => void;
}

const ActivityDrawer: React.FC<Props> = ({ show, events, onHide }) => (
  <Offcanvas
    show={show}
    onHide={onHide}
    placement="end"
    className="activity-offcanvas"
    aria-labelledby="activity-drawer-title"
    scroll
    backdrop
  >
    <Offcanvas.Header closeButton>
      <Offcanvas.Title id="activity-drawer-title">
        <i className="bi bi-clock-history me-2" aria-hidden="true" />
        Activity Timeline
        <span className="badge bg-secondary ms-2" style={{ fontSize: '0.7rem' }}>
          {events.length}
        </span>
      </Offcanvas.Title>
    </Offcanvas.Header>
    <Offcanvas.Body>
      <ActivityTimeline events={events} status={events.length === 0 ? 'empty' : 'success'} />
    </Offcanvas.Body>
  </Offcanvas>
);

export default ActivityDrawer;
