import { TicketStatus, TicketPriority, TicketChannel } from "../models/ticket.model";

export interface UpdateTicketDto {
    subject?: string;
    status?: TicketStatus;
    priority?: TicketPriority;
    channel?: TicketChannel;
    assigneeId?: string;
    teamId?: string;
    categoryId?: string;
    tags?: string[];
    customFields?: Array<{ key: string; value: unknown }>;
    updatedBy?: string;
}

export interface AssignAndTransitionDto {
    assigneeId: string;
    transitionTo: TicketStatus;
    note?: string;
    actorUserId?: string;
    tenantId: string;
}
