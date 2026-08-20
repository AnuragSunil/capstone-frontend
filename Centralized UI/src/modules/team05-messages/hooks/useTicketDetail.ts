// hooks/useTicketDetail.ts
import { useEffect, useState } from 'react';
import type { TicketDetail } from '../types/workspace.types';
import { mockTicketsById } from '../mocks/mockTicket';

export type TicketDetailStatus = 'loading' | 'success' | 'error' | 'not_found';

interface Result {
  data: TicketDetail | null;
  status: TicketDetailStatus;
}

/**
 * Simulates an async ticket fetch keyed by ticketId.
 *
 * - Returns `status: 'loading'` for 400 ms (simulates network round-trip).
 * - Returns `status: 'success'` with the matching TicketDetail when found.
 * - Returns `status: 'not_found'` for IDs not present in the mock dataset.
 * - Returns `status: 'error'` immediately when ticketId is empty.
 *
 * BACKEND SWAP: replace the setTimeout body with a real fetch call:
 *   const res = await fetch(`/api/tickets/${ticketId}`);
 *   if (res.status === 404) return { data: null, status: 'not_found' };
 *   if (!res.ok)            return { data: null, status: 'error' };
 *   return { data: await res.json(), status: 'success' };
 */
export function useTicketDetail(ticketId: string): Result {
  const [result, setResult] = useState<Result>({ data: null, status: 'loading' });

  useEffect(() => {
    if (!ticketId) return;

    // Reset to loading whenever ticketId changes
    setResult({ data: null, status: 'loading' });

    let cancelled = false;
    const timer = setTimeout(() => {
      if (cancelled) return;
      const ticket = mockTicketsById[ticketId] ?? null;
      setResult(
        ticket
          ? { data: ticket, status: 'success' }
          : { data: null, status: 'not_found' }
      );
    }, 400);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [ticketId]);

  if (!ticketId) {
    return { data: null, status: 'error' };
  }

  return result;
}
