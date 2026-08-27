// hooks/useTicketDetail.ts
import { useEffect, useState } from 'react';
import type { TicketDetail } from '../types/workspace.types';
import { fetchTicket } from '../api/apiClient';
import { adaptTicket } from '../api/adapters';
import { ApiError } from '../api/apiClient';

export type TicketDetailStatus = 'loading' | 'success' | 'error' | 'not_found';

interface Result {
  data: TicketDetail | null;
  status: TicketDetailStatus;
}

/**
 * Fetches a ticket from the live Express backend by its MongoDB ObjectId.
 *
 * Integration path:
 *   GET /tickets/:ticketId  →  apiClient.fetchTicket()
 *                           →  adapters.adaptTicket()
 *                           →  TicketDetail (workspace.types.ts)
 *
 * Status lifecycle:
 *   'loading'   — fetch in-flight; TicketWorkspace shows spinner
 *   'success'   — ticket found and adapted; workspace renders
 *   'not_found' — backend returned 404; workspace shows not-found banner
 *   'error'     — network failure or unexpected status; workspace shows retry
 *
 * Note: ticketId must be a MongoDB ObjectId string (e.g. "665000000000000000000010").
 * The seeded ticket ID is available in Backend/src/scripts/seed.ts TICKET_ID.
 */
export function useTicketDetail(ticketId: string): Result {
  const [result, setResult] = useState<Result>({ data: null, status: 'loading' });

  useEffect(() => {
    if (!ticketId) return;

    // Reset to loading whenever ticketId changes
    setResult({ data: null, status: 'loading' });

    let cancelled = false;

    (async () => {
      try {
        const raw = await fetchTicket(ticketId);
        if (cancelled) return;
        setResult({ data: adaptTicket(raw), status: 'success' });
      } catch (err) {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 404) {
          setResult({ data: null, status: 'not_found' });
        } else {
          setResult({ data: null, status: 'error' });
        }
      }
    })();

    return () => { cancelled = true; };
  }, [ticketId]);

  if (!ticketId) {
    return { data: null, status: 'error' };
  }

  return result;
}
