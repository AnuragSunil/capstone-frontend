// src/modules/team10-reports/pages/ReportsHome.tsx
// ──────────────────────────────────────────────────────────────────────────
// TEAM 10 — Reports, Dashboards & Audit  (THIS IS OUR MODULE 🏠)
// This is our own module — build out dashboards and audit log views here.
// ──────────────────────────────────────────────────────────────────────────
import React from "react";
import Card from "react-bootstrap/Card";
import Col from "react-bootstrap/Col";
import Row from "react-bootstrap/Row";

const ReportsHome: React.FC = () => (
  <div>
    <div className="d-flex align-items-center justify-content-between mb-4">
      <h1 className="h3 mb-0">Reports &amp; Dashboards</h1>
      <span className="badge bg-primary">Team 10</span>
    </div>

    <Row className="g-3">
      {[
        { label: "Open Tickets", value: "—", icon: "bi-ticket", color: "primary" },
        { label: "Resolved Today", value: "—", icon: "bi-check-circle", color: "success" },
        { label: "SLA Breached", value: "—", icon: "bi-clock", color: "danger" },
        { label: "Avg. Resolution", value: "—", icon: "bi-hourglass-split", color: "warning" },
      ].map((stat) => (
        <Col key={stat.label} xs={12} sm={6} xl={3}>
          <Card className="h-100">
            <Card.Body className="d-flex align-items-center gap-3">
              <div
                className={`rounded-circle d-flex align-items-center justify-content-center text-${stat.color} bg-${stat.color} bg-opacity-10`}
                style={{ width: 48, height: 48 }}
              >
                <i className={`bi ${stat.icon} fs-4`} aria-hidden="true" />
              </div>
              <div>
                <div className="text-muted small">{stat.label}</div>
                <div className="h4 mb-0 fw-bold">{stat.value}</div>
              </div>
            </Card.Body>
          </Card>
        </Col>
      ))}
    </Row>

    <Card className="mt-4">
      <Card.Body className="text-center py-5 text-muted">
        <i className="bi bi-bar-chart-line display-4 d-block mb-3" aria-hidden="true" />
        <p className="mb-0">
          Chart widgets go here — wire up your reporting API to populate these
          metric cards.
        </p>
      </Card.Body>
    </Card>
  </div>
);

export default ReportsHome;
