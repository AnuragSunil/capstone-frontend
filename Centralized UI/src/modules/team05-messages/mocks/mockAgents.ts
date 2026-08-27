// mocks/mockAgents.ts
//
// Single source of truth for the mock agent roster.
// Used by:
//   - hooks/useMentions.ts  (@ mention suggestions)
//   - components/TicketSidePanel/TicketSidePanel.tsx (assignee search)
//
// BACKEND SWAP: replace this with a real GET /users?q=<query>&role=agent call.
// The API response will be an array of { id, name, avatarUrl? } objects.
//
import type { UserRef } from '../types/workspace.types';

export const MOCK_AGENTS: UserRef[] = [
  { id: 'agent-07', name: 'Anurag Sunil' },
  { id: 'agent-12', name: 'Divya Krishnan' },
  { id: 'agent-03', name: 'Rahul Mehra' },
  { id: 'agent-15', name: 'Sanya Kapoor' },
];
