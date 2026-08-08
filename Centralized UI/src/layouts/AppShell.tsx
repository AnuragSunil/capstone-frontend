// src/layouts/AppShell.tsx
//
// Top-level layout wrapper. Rendered as the parent route element in
// AppRoutes.tsx so every authenticated page shares this chrome.
//
// Sidebar collapse state is persisted in localStorage under the key
// "shell:sidebarCollapsed" so the user's preference survives a reload.

import React, { useCallback, useEffect, useState } from "react";
import { Link, Outlet, useLocation, useMatches } from "react-router-dom";
import Breadcrumb from "react-bootstrap/Breadcrumb";
import Container from "react-bootstrap/Container";
import Offcanvas from "react-bootstrap/Offcanvas";

import TopNavbar from "../components/nav/TopNavbar";
import Sidebar from "../components/nav/Sidebar";
import { navigationModules } from "../config/navigation.config";
import type { CurrentUser } from "../types/auth.types";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface AppShellProps {
  /** Currently authenticated user — provided by Team 1's auth context. */
  currentUser: CurrentUser;
  /**
   * Unread notification count fed from Team 7's notification API.
   * TODO (Team 7): replace the mock value in App.tsx with your real query.
   */
  notificationCount?: number;
  /** Callback fired when the user clicks the global search bar. */
  onSearch?: (query: string) => void;
  /** Callback fired when the user clicks "Log out". */
  onLogout?: () => void;
  /** Callback fired when "Profile" is clicked. */
  onProfileClick?: () => void;
  /** Callback fired when "Settings" is clicked. */
  onSettingsClick?: () => void;
}

const SIDEBAR_STORAGE_KEY = "shell:sidebarCollapsed";
const MOBILE_BREAKPOINT = 992; // Bootstrap lg

// ---------------------------------------------------------------------------
// Breadcrumb helper
// ---------------------------------------------------------------------------

function buildBreadcrumbs(
  pathname: string
): { label: string; path: string }[] {
  const crumbs: { label: string; path: string }[] = [
    { label: "Home", path: "/" },
  ];
  let accumulated = "";
  for (const segment of pathname.split("/").filter(Boolean)) {
    accumulated += `/${segment}`;
    // Find a matching nav entry for a human label
    const allMods = navigationModules.flatMap((m) => [m, ...(m.children ?? [])]);
    const match = allMods.find((m) => m.path === accumulated);
    crumbs.push({ label: match?.label ?? segment, path: accumulated });
  }
  return crumbs;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

const AppShell: React.FC<AppShellProps> = ({
  currentUser,
  notificationCount = 0,
  onSearch,
  onLogout,
  onProfileClick,
  onSettingsClick,
}) => {
  const location = useLocation();
  // unused matches kept for future per-route metadata (e.g. page titles)
  useMatches();

  // ── Sidebar collapsed state (desktop) ──────────────────────────────────
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(SIDEBAR_STORAGE_KEY) === "true";
    } catch {
      return false;
    }
  });

  const toggleSidebar = useCallback(() => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
      } catch {
        // localStorage unavailable — proceed silently
      }
      return next;
    });
  }, []);

  // ── Mobile off-canvas state ─────────────────────────────────────────────
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(
    () => window.innerWidth < MOBILE_BREAKPOINT
  );

  useEffect(() => {
    const handler = () =>
      setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
    window.addEventListener("resize", handler);
    return () => window.removeEventListener("resize", handler);
  }, []);

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  // ── Breadcrumbs ─────────────────────────────────────────────────────────
  const breadcrumbs = buildBreadcrumbs(location.pathname);

  // ── Permission array derived from resolved roles ────────────────────────
  const permissions = currentUser.roles.flatMap((r) => r.permissions);

  // ── Layout ──────────────────────────────────────────────────────────────
  return (
    <div className="d-flex flex-column vh-100 overflow-hidden">
      {/* ── Top Navbar ── */}
      <TopNavbar
        currentUser={currentUser}
        notificationCount={notificationCount}
        onSearch={onSearch}
        onLogout={onLogout}
        onProfileClick={onProfileClick}
        onSettingsClick={onSettingsClick}
        onMenuToggle={isMobile ? () => setMobileOpen(true) : toggleSidebar}
        sidebarCollapsed={sidebarCollapsed}
      />

      <div className="d-flex flex-grow-1 overflow-hidden">
        {/* ── Desktop Sidebar ── */}
        {!isMobile && (
          <aside
            className={`shell-sidebar bg-dark text-white flex-shrink-0 transition-width${
              sidebarCollapsed ? " shell-sidebar--collapsed" : ""
            }`}
            style={{ width: sidebarCollapsed ? "64px" : "240px", overflowX: "hidden", overflowY: "auto" }}
            aria-label="Main navigation"
          >
            <Sidebar
              permissions={permissions}
              collapsed={sidebarCollapsed}
            />
          </aside>
        )}

        {/* ── Mobile Off-Canvas Sidebar ── */}
        {isMobile && (
          <Offcanvas
            show={mobileOpen}
            onHide={() => setMobileOpen(false)}
            placement="start"
            className="bg-dark text-white"
            style={{ width: "240px" }}
            aria-labelledby="offcanvas-nav-title"
          >
            <Offcanvas.Header closeButton closeVariant="white">
              <Offcanvas.Title id="offcanvas-nav-title">
                Navigation
              </Offcanvas.Title>
            </Offcanvas.Header>
            <Offcanvas.Body className="p-0">
              <Sidebar permissions={permissions} collapsed={false} />
            </Offcanvas.Body>
          </Offcanvas>
        )}

        {/* ── Main Content ── */}
        <main className="flex-grow-1 overflow-auto bg-light">
          {/* Breadcrumb strip */}
          <div className="border-bottom bg-white px-3 py-2">
            <Breadcrumb>
              {breadcrumbs.map((crumb, idx) => {
                const isLast = idx === breadcrumbs.length - 1;
                return (
                  <Breadcrumb.Item
                    key={crumb.path}
                    active={isLast}
                    linkAs={isLast ? undefined : Link}
                    linkProps={isLast ? undefined : { to: crumb.path }}
                  >
                    {crumb.label}
                  </Breadcrumb.Item>
                );
              })}
            </Breadcrumb>
          </div>

          {/* Page content rendered by React Router */}
          <Container fluid className="py-4 px-3 px-md-4">
            <Outlet />
          </Container>
        </main>
      </div>
    </div>
  );
};

export default AppShell;
