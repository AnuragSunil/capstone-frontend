// src/config/navigation.config.ts
//
// ═══════════════════════════════════════════════════════════════════════════
// CENTRAL NAVIGATION REGISTRY
// ═══════════════════════════════════════════════════════════════════════════
// This is the ONLY file you (or any team) should edit when adding/changing a
// nav item. Navbar, Sidebar, and Router are all generated from this array.
//
// To add your module:
//   1. Drop your page component in  src/modules/teamXX-domain/pages/
//   2. Add ONE entry to the `navigationModules` array below.
//   3. Open a PR that touches ONLY this file + your module folder.
//
// See README_FOR_TEAMS.md for the full integration guide.
// ═══════════════════════════════════════════════════════════════════════════

import { lazy } from "react";
import type { PermissionAction } from "../types/auth.types";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface RequiredPermission {
  module: string;
  action: PermissionAction;
}

export interface NavModule {
  /** Unique stable identifier — used as React key and aria labels */
  id: string;
  /** Human-readable label shown in Sidebar & breadcrumbs */
  label: string;
  /**
   * Bootstrap Icons class name (no leading dot).
   * Browse available icons at https://icons.getbootstrap.com/
   */
  icon: string;
  /** Absolute path registered with React Router */
  path: string;
  /** Which team owns this module (1–11) — informational / for filtering */
  teamOwner: number;
  /**
   * Lazy-loaded page component.
   * Use React.lazy(() => import("../modules/...")) to keep bundle splitting.
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  element: React.LazyExoticComponent<React.ComponentType<any>>;
  /** Optional nested sub-routes rendered as collapsible sub-nav */
  children?: NavModule[];
  /**
   * If set, the sidebar will hide this item unless the current user has
   * the specified action on the specified module.
   * Omit for items visible to all authenticated users.
   */
  requiredPermission?: RequiredPermission;
}

// ---------------------------------------------------------------------------
// Module Registry
// ---------------------------------------------------------------------------

export const navigationModules: NavModule[] = [
  // ── Team 1 · Authentication, Users, Roles & Support Teams ────────────────
  {
    id: "auth",
    label: "Users & Access",
    icon: "bi-people-fill",
    path: "/users",
    teamOwner: 1,
    element: lazy(
      () => import("../modules/team01-auth/pages/AuthHome")
    ),
    requiredPermission: { module: "users", action: "READ" },
    children: [
      {
        id: "auth-users",
        label: "Users",
        icon: "bi-person",
        path: "/users/list",
        teamOwner: 1,
        element: lazy(
          () => import("../modules/team01-auth/pages/AuthHome")
        ),
        requiredPermission: { module: "users", action: "READ" },
      },
      {
        id: "auth-roles",
        label: "Roles & Permissions",
        icon: "bi-shield-lock",
        path: "/users/roles",
        teamOwner: 1,
        element: lazy(
          () => import("../modules/team01-auth/pages/AuthHome")
        ),
        requiredPermission: { module: "roles", action: "READ" },
      },
      {
        id: "auth-teams",
        label: "Support Teams",
        icon: "bi-diagram-3",
        path: "/users/teams",
        teamOwner: 1,
        element: lazy(
          () => import("../modules/team01-auth/pages/AuthHome")
        ),
        requiredPermission: { module: "support_teams", action: "READ" },
      },
    ],
  },

  // ── Team 2 · Customers, Organizations, Contacts & Assets ─────────────────
  {
    id: "customers",
    label: "Customers",
    icon: "bi-building",
    path: "/customers",
    teamOwner: 2,
    element: lazy(
      () => import("../modules/team02-customers/pages/CustomersHome")
    ),
    requiredPermission: { module: "customers", action: "READ" },
    children: [
      {
        id: "customers-orgs",
        label: "Organizations",
        icon: "bi-buildings",
        path: "/customers/organizations",
        teamOwner: 2,
        element: lazy(
          () => import("../modules/team02-customers/pages/CustomersHome")
        ),
        requiredPermission: { module: "organizations", action: "READ" },
      },
      {
        id: "customers-contacts",
        label: "Contacts",
        icon: "bi-person-lines-fill",
        path: "/customers/contacts",
        teamOwner: 2,
        element: lazy(
          () => import("../modules/team02-customers/pages/CustomersHome")
        ),
        requiredPermission: { module: "contacts", action: "READ" },
      },
      {
        id: "customers-assets",
        label: "Assets",
        icon: "bi-pc-display",
        path: "/customers/assets",
        teamOwner: 2,
        element: lazy(
          () => import("../modules/team02-customers/pages/CustomersHome")
        ),
        requiredPermission: { module: "assets", action: "READ" },
      },
    ],
  },

  // ── Team 3 · Tickets, Service Catalogue & Request Forms ──────────────────
  {
    id: "tickets",
    label: "Tickets",
    icon: "bi-ticket-detailed-fill",
    path: "/tickets",
    teamOwner: 3,
    element: lazy(
      () => import("../modules/team03-tickets/pages/TicketsHome")
    ),
    requiredPermission: { module: "tickets", action: "READ" },
    children: [
      {
        id: "tickets-all",
        label: "All Tickets",
        icon: "bi-ticket",
        path: "/tickets/all",
        teamOwner: 3,
        element: lazy(
          () => import("../modules/team03-tickets/pages/TicketsHome")
        ),
        requiredPermission: { module: "tickets", action: "READ" },
      },
      {
        id: "tickets-catalogue",
        label: "Service Catalogue",
        icon: "bi-grid",
        path: "/tickets/catalogue",
        teamOwner: 3,
        element: lazy(
          () => import("../modules/team03-tickets/pages/TicketsHome")
        ),
        requiredPermission: { module: "service_catalogue", action: "READ" },
      },
      {
        id: "tickets-forms",
        label: "Request Forms",
        icon: "bi-ui-checks",
        path: "/tickets/forms",
        teamOwner: 3,
        element: lazy(
          () => import("../modules/team03-tickets/pages/TicketsHome")
        ),
        requiredPermission: { module: "request_forms", action: "READ" },
      },
    ],
  },

  // ── Team 4 · Ticket Queues, Filters & Saved Views ────────────────────────
  {
    id: "queues",
    label: "Queues & Views",
    icon: "bi-funnel-fill",
    path: "/queues",
    teamOwner: 4,
    element: lazy(
      () => import("../modules/team04-queues/pages/QueuesHome")
    ),
    requiredPermission: { module: "queues", action: "READ" },
    children: [
      {
        id: "queues-list",
        label: "Ticket Queues",
        icon: "bi-stack",
        path: "/queues/list",
        teamOwner: 4,
        element: lazy(
          () => import("../modules/team04-queues/pages/QueuesHome")
        ),
        requiredPermission: { module: "queues", action: "READ" },
      },
      {
        id: "queues-views",
        label: "Saved Views",
        icon: "bi-bookmark-star",
        path: "/queues/views",
        teamOwner: 4,
        element: lazy(
          () => import("../modules/team04-queues/pages/QueuesHome")
        ),
        requiredPermission: { module: "saved_views", action: "READ" },
      },
    ],
  },

  // ── Team 5 · Messages, Notes, Attachments & Activity ─────────────────────
  //
  // ROUTING NOTE — why no children[] and no wildcard:
  //
  // The shell's buildRoute() strips only the leading slash from mod.path and
  // nests child segments under the parent. A child path "/conversations/:ticketId"
  // becomes "conversations/:ticketId" nested under "conversations", which React
  // Router resolves as /conversations/conversations/:ticketId — a 404.
  //
  // Additionally, a parent route with children[] requires <Outlet/> in the
  // parent element for children to mount. MessagesHome renders content directly.
  //
  // SOLUTION: Sub-routing is handled entirely inside the Team 5 module.
  // MessagesHome renders either TicketListPage or TicketWorkspace based on a
  // selectedTicketId state — no URL param needed. The shell only needs to know
  // about /conversations as a single stable leaf route. The sidebar NavLink
  // navigates to /conversations and MessagesHome handles the rest internally.
  {
    id: "conversations",
    label: "Conversations",
    icon: "bi-chat-left-text-fill",
    path: "/conversations",
    teamOwner: 5,
    element: lazy(
      () => import("../modules/team05-messages/pages/MessagesHome")
    ),
    requiredPermission: { module: "messages", action: "READ" },
  },

  // ── Team 6 · Workflow, Assignment & SLA ──────────────────────────────────
  {
    id: "workflow",
    label: "Workflow & SLA",
    icon: "bi-diagram-2-fill",
    path: "/workflow",
    teamOwner: 6,
    element: lazy(
      () => import("../modules/team06-workflow/pages/WorkflowHome")
    ),
    requiredPermission: { module: "workflow", action: "READ" },
    children: [
      {
        id: "workflow-rules",
        label: "Automation Rules",
        icon: "bi-lightning-charge",
        path: "/workflow/rules",
        teamOwner: 6,
        element: lazy(
          () => import("../modules/team06-workflow/pages/WorkflowHome")
        ),
        requiredPermission: { module: "workflow", action: "READ" },
      },
      {
        id: "workflow-sla",
        label: "SLA Policies",
        icon: "bi-clock-history",
        path: "/workflow/sla",
        teamOwner: 6,
        element: lazy(
          () => import("../modules/team06-workflow/pages/WorkflowHome")
        ),
        requiredPermission: { module: "sla", action: "READ" },
      },
    ],
  },

  // ── Team 7 · Notifications & Communication Channels ──────────────────────
  {
    id: "notifications",
    label: "Notifications",
    icon: "bi-bell-fill",
    path: "/notifications",
    teamOwner: 7,
    element: lazy(
      () =>
        import("../modules/team07-notifications/pages/NotificationsHome")
    ),
    requiredPermission: { module: "notifications", action: "READ" },
    children: [
      {
        id: "notifications-inbox",
        label: "Inbox",
        icon: "bi-inbox",
        path: "/notifications/inbox",
        teamOwner: 7,
        element: lazy(
          () =>
            import(
              "../modules/team07-notifications/pages/NotificationsHome"
            )
        ),
        requiredPermission: { module: "notifications", action: "READ" },
      },
      {
        id: "notifications-channels",
        label: "Channels",
        icon: "bi-broadcast",
        path: "/notifications/channels",
        teamOwner: 7,
        element: lazy(
          () =>
            import(
              "../modules/team07-notifications/pages/NotificationsHome"
            )
        ),
        requiredPermission: { module: "channels", action: "READ" },
      },
    ],
  },

  // ── Team 8 · Knowledge Base & Canned Responses ───────────────────────────
  {
    id: "knowledge-base",
    label: "Knowledge Base",
    icon: "bi-book-half",
    path: "/knowledge-base",
    teamOwner: 8,
    element: lazy(
      () =>
        import("../modules/team08-knowledge/pages/KnowledgeHome")
    ),
    requiredPermission: { module: "knowledge_base", action: "READ" },
    children: [
      {
        id: "kb-articles",
        label: "Articles",
        icon: "bi-file-text",
        path: "/knowledge-base/articles",
        teamOwner: 8,
        element: lazy(
          () => import("../modules/team08-knowledge/pages/KnowledgeHome")
        ),
        requiredPermission: { module: "knowledge_base", action: "READ" },
      },
      {
        id: "kb-canned",
        label: "Canned Responses",
        icon: "bi-chat-square-quote",
        path: "/knowledge-base/canned",
        teamOwner: 8,
        element: lazy(
          () => import("../modules/team08-knowledge/pages/KnowledgeHome")
        ),
        requiredPermission: { module: "canned_responses", action: "READ" },
      },
    ],
  },

  // ── Team 9 · Incidents, Problems, Changes & Relationships (ITIL) ─────────
  {
    id: "incidents",
    label: "ITIL",
    icon: "bi-exclamation-triangle-fill",
    path: "/incidents",
    teamOwner: 9,
    element: lazy(
      () => import("../modules/team09-incidents/pages/IncidentsHome")
    ),
    requiredPermission: { module: "incidents", action: "READ" },
    children: [
      {
        id: "incidents-list",
        label: "Incidents",
        icon: "bi-fire",
        path: "/incidents/list",
        teamOwner: 9,
        element: lazy(
          () => import("../modules/team09-incidents/pages/IncidentsHome")
        ),
        requiredPermission: { module: "incidents", action: "READ" },
      },
      {
        id: "incidents-problems",
        label: "Problems",
        icon: "bi-bug",
        path: "/incidents/problems",
        teamOwner: 9,
        element: lazy(
          () => import("../modules/team09-incidents/pages/IncidentsHome")
        ),
        requiredPermission: { module: "problems", action: "READ" },
      },
      {
        id: "incidents-changes",
        label: "Changes",
        icon: "bi-arrow-left-right",
        path: "/incidents/changes",
        teamOwner: 9,
        element: lazy(
          () => import("../modules/team09-incidents/pages/IncidentsHome")
        ),
        requiredPermission: { module: "changes", action: "READ" },
      },
    ],
  },

  // ── Team 10 · Reports, Dashboards & Audit ────────────────────────────────
  {
    id: "reports",
    label: "Reports & Dashboards",
    icon: "bi-bar-chart-fill",
    path: "/reports",
    teamOwner: 10,
    element: lazy(
      () => import("../modules/team10-reports/pages/ReportsHome")
    ),
    requiredPermission: { module: "reports", action: "READ" },
    children: [
      {
        id: "reports-dashboards",
        label: "Dashboards",
        icon: "bi-speedometer2",
        path: "/reports/dashboards",
        teamOwner: 10,
        element: lazy(
          () => import("../modules/team10-reports/pages/ReportsHome")
        ),
        requiredPermission: { module: "reports", action: "READ" },
      },
      {
        id: "reports-audit",
        label: "Audit Log",
        icon: "bi-journal-text",
        path: "/reports/audit",
        teamOwner: 10,
        element: lazy(
          () => import("../modules/team10-reports/pages/ReportsHome")
        ),
        requiredPermission: { module: "audit", action: "READ" },
      },
    ],
  },

  // ── Team 11 · Configuration, Custom Fields & Integrations ────────────────
  {
    id: "config",
    label: "Configuration",
    icon: "bi-gear-wide-connected",
    path: "/config",
    teamOwner: 11,
    element: lazy(
      () => import("../modules/team11-config/pages/ConfigHome")
    ),
    requiredPermission: { module: "configuration", action: "READ" },
    children: [
      {
        id: "config-general",
        label: "General Settings",
        icon: "bi-sliders",
        path: "/config/general",
        teamOwner: 11,
        element: lazy(
          () => import("../modules/team11-config/pages/ConfigHome")
        ),
        requiredPermission: { module: "configuration", action: "READ" },
      },
      {
        id: "config-fields",
        label: "Custom Fields",
        icon: "bi-input-cursor-text",
        path: "/config/fields",
        teamOwner: 11,
        element: lazy(
          () => import("../modules/team11-config/pages/ConfigHome")
        ),
        requiredPermission: { module: "custom_fields", action: "READ" },
      },
      {
        id: "config-integrations",
        label: "Integrations",
        icon: "bi-plug",
        path: "/config/integrations",
        teamOwner: 11,
        element: lazy(
          () => import("../modules/team11-config/pages/ConfigHome")
        ),
        requiredPermission: { module: "integrations", action: "READ" },
      },
    ],
  },
];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Flatten the module tree into a single array (for route generation). */
export function flattenModules(modules: NavModule[]): NavModule[] {
  return modules.reduce<NavModule[]>((acc, mod) => {
    acc.push(mod);
    if (mod.children?.length) {
      acc.push(...flattenModules(mod.children));
    }
    return acc;
  }, []);
}
