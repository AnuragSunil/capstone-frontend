// src/routes/AppRoutes.tsx
//
// Generates the full React Router v6 route tree purely from navigation.config.ts.
// No routes are hardcoded here — adding an entry to the config is all that's
// needed to register a new route.
//
// Tree structure:
//   /              → redirects to /tickets (sensible landing for agents)
//   <AppShell>     → wraps every authenticated route
//     /<module>    → parent module routes
//       /<child>   → child routes
//   *              → 404 catch-all

import React, { Suspense } from "react";
import {
  createBrowserRouter,
  Navigate,
  RouterProvider,
  type RouteObject,
} from "react-router-dom";
import Spinner from "react-bootstrap/Spinner";

import AppShell, { type AppShellProps } from "../layouts/AppShell";
import {
  navigationModules,
  type NavModule,
} from "../config/navigation.config";

// ---------------------------------------------------------------------------
// Loading fallback (shown while lazy chunks are fetching)
// ---------------------------------------------------------------------------

const PageLoader: React.FC = () => (
  <div
    className="d-flex align-items-center justify-content-center"
    style={{ minHeight: "60vh" }}
    role="status"
    aria-label="Loading page"
  >
    <Spinner animation="border" variant="primary" />
  </div>
);

// ---------------------------------------------------------------------------
// 404 page
// ---------------------------------------------------------------------------

const NotFound: React.FC = () => (
  <div className="text-center py-5">
    <i className="bi bi-exclamation-circle display-1 text-muted" aria-hidden="true" />
    <h1 className="h3 mt-3">404 — Page not found</h1>
    <p className="text-muted">
      The page you're looking for doesn't exist or has been moved.
    </p>
    <a href="/" className="btn btn-primary mt-2">
      Go home
    </a>
  </div>
);

// ---------------------------------------------------------------------------
// Route builder
// ---------------------------------------------------------------------------

function buildRoute(mod: NavModule): RouteObject {
  // Strip the leading slash to get the relative segment
  const segment = mod.path.replace(/^\//, "");

  const element = (
    <Suspense fallback={<PageLoader />}>
      <mod.element />
    </Suspense>
  );

  if (mod.children?.length) {
    return {
      path: segment,
      element,
      children: mod.children.map(buildRoute),
    };
  }

  return {
    path: segment,
    element,
  };
}

// ---------------------------------------------------------------------------
// Router factory
// ---------------------------------------------------------------------------

/**
 * Call this once in App.tsx, passing the AppShell props (currentUser, etc.)
 * so the shell can be properly initialised.
 *
 * Example:
 *   const router = createAppRouter({ currentUser, notificationCount, onLogout });
 *   return <RouterProvider router={router} />;
 */
export function createAppRouter(shellProps: AppShellProps) {
  const moduleRoutes: RouteObject[] = navigationModules.map(buildRoute);

  return createBrowserRouter(
    [
    {
      path: "/",
      element: <AppShell {...shellProps} />,
      children: [
        // Redirect root to the tickets module (adjust if desired)
        { index: true, element: <Navigate to="/tickets" replace /> },
        ...moduleRoutes,
        // 404 catch-all inside the shell so chrome (navbar/sidebar) stays visible
        { path: "*", element: <NotFound /> },
      ],
    },
    ],
    {
      future: {
        v7_relativeSplatPath: true,
      },
    }
  );
}

// ---------------------------------------------------------------------------
// Convenience wrapper component
// ---------------------------------------------------------------------------

/**
 * Drop-in component for App.tsx.
 *
 * Usage:
 *   <AppRoutes currentUser={user} notificationCount={3} onLogout={handleLogout} />
 */
const AppRoutes: React.FC<AppShellProps> = (shellProps) => {
  const router = React.useMemo(
    () => createAppRouter(shellProps),
    // Re-create only when the user identity changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [shellProps.currentUser.id]
  );

  return <RouterProvider router={router} />;
};

export default AppRoutes;
