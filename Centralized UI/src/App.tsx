// src/App.tsx
//
// Application entry point.
// This is the ONLY place where mock/dev data lives.
// Replace the mockUser constant with real auth context data from Team 1.

import React from "react";

// Styles — order matters: Bootstrap vars first, then our overrides
import "bootstrap-icons/font/bootstrap-icons.css";
import "./styles/shell.scss";

import AppRoutes from "./routes/AppRoutes";
import type { CurrentUser } from "./types/auth.types";

// ── TODO (Team 1): replace this with your real auth context ─────────────────
const mockUser: CurrentUser = {
  id: "dev-user-001",
  firstName: "Alex",
  lastName: "Morgan",
  email: "alex.morgan@helpdesk.dev",
  roleIds: ["role-admin-001"],
  teamIds: ["team-001"],
  status: "ACTIVE",
  authenticationProvider: "LOCAL",
  mfa: { enabled: false },
  avatarUrl: undefined,
  roles: [
    {
      name: "Administrator",
      code: "ADMIN",
      permissions: [
        // dataScope ALL = sees every nav item — remove for scoped testing
        {
          module: "users",
          actions: ["CREATE", "READ", "UPDATE", "DELETE"],
          dataScope: "ALL",
        },
      ],
    },
  ],
};
// ────────────────────────────────────────────────────────────────────────────

const App: React.FC = () => (
  <AppRoutes
    currentUser={mockUser}
    // TODO (Team 7): replace with real unread count from your notification API
    notificationCount={4}
    onSearch={(q) => console.log("Search:", q)}
    onLogout={() => console.log("Logout")}
    onProfileClick={() => console.log("Profile")}
    onSettingsClick={() => console.log("Settings")}
  />
);

export default App;
