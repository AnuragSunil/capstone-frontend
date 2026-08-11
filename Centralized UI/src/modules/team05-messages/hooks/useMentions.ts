// hooks/useMentions.ts
// WRK-US-003: @mention autocomplete backed by mock user list
//
// ─── FUTURE BACKEND INTEGRATION ──────────────────────────────────────────────
// TODO [Backend integration]:
//   Replace MOCK_USERS and the useMemo filter with a debounced API call:
//     GET /users?search=<query>&tenantId=<tenantId>&active=true
//   - Only active users in the same tenant should appear (spec: "respects tenant/users")
//   - Inactive or deactivated users must not be selectable
//   - Team 1 provides the tenantId from the auth context
//   Dependency: Team 7 (notifications) is responsible for sending the in-app
//   notification to the mentioned user after the note is saved.
// ─────────────────────────────────────────────────────────────────────────────
import { useMemo, useState } from 'react';
import type { UserRef } from '../types/workspace.types';

// TODO [Backend integration]: remove this static list; fetch from GET /users?search=:query
const MOCK_USERS: UserRef[] = [
  { id: 'agent-07', name: 'Anurag Sunil' },
  { id: 'agent-12', name: 'Divya Menon' },
  { id: 'agent-15', name: 'Ravi Sharma' },
  { id: 'agent-22', name: 'Leila Hassan' },
  { id: 'agent-30', name: 'James Okafor' },
];

export function useMentions(query: string) {
  const [open, setOpen] = useState(false);

  const suggestions = useMemo(() => {
    if (!query) return [];
    const lower = query.toLowerCase();
    // TODO [Backend integration]: replace filter below with a debounced fetch
    return MOCK_USERS.filter((u) => u.name.toLowerCase().includes(lower)).slice(0, 6);
  }, [query]);

  return { suggestions, open, setOpen };
}
