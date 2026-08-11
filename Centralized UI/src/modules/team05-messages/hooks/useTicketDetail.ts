// hooks/useTicketDetail.ts
// ─── MOCK HOOK — replace with real API fetch ────────────────────────────────
// TODO [Backend integration]:
//   Replace the setTimeout block below with a real fetch:
//
//   const res = await fetch(`/api/tickets/${ticketId}`, {
//     headers: { Authorization: `Bearer ${token}` }, // Token from Team 1's auth context
//   });
//   if (!res.ok) throw new Error('Failed to load ticket');
//   const data: TicketDetail = await res.json();
//   setAsyncResult({ data, status: 'success' });
//
//   Dependencies on other teams:
//   - Team 1: auth token / session for the Authorization header
//   - Team 4: queue context may supply the initial ticketId
//   API: GET /tickets/:id
// ─────────────────────────────────────────────────────────────────────────────
import { useEffect, useState } from 'react';
import type { TicketDetail } from '../types/workspace.types';
import { mockTicket } from '../mocks/mockTicket';

interface Result {
  data: TicketDetail | null;
  status: 'loading' | 'success' | 'error';
}

export function useTicketDetail(ticketId: string): Result {
  const [asyncResult, setAsyncResult] = useState<Result>({ data: null, status: 'loading' });

  useEffect(() => {
    if (!ticketId) return;

    let cancelled = false;

    // TODO [Backend integration]: replace the timeout below with a real fetch
    const timer = setTimeout(() => {
      if (!cancelled) {
        setAsyncResult({ data: mockTicket, status: 'success' });
      }
    }, 400);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [ticketId]);

  if (!ticketId) {
    return { data: null, status: 'error' };
  }

  return asyncResult;
}
