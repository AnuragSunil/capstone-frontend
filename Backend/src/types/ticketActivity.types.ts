import { ActivityEventType, ActivitySource } from "../models/ticketActivity.model";

export interface CreateTicketActivityDto {
    tenantId: string;
    ticketId: string;
    eventType: ActivityEventType;
    actorUserId?: string;
    actorCustomerId?: string;
    source?: ActivitySource;
    message?: string;
    changes?: Array<{ field: string; oldValue?: unknown; newValue?: unknown }>;
    metadata?: Record<string, unknown>;
    correlationId?: string;
}

export interface ListTicketActivitiesDto {
    eventType?: ActivityEventType;
    source?: ActivitySource;
    from?: string;
    to?: string;
    page?: number;
    limit?: number;
}
