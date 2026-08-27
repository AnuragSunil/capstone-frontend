import { Types } from "mongoose";
import { TicketActivityModel, ActivityEventType, ActivitySource, IActivityChange } from "../models/ticketActivity.model";

export interface CreateActivityDto {
    tenantId: string | Types.ObjectId;
    ticketId: string | Types.ObjectId;
    eventType: ActivityEventType;
    actorUserId?: string | Types.ObjectId;
    actorCustomerId?: string | Types.ObjectId;
    source?: ActivitySource;
    message?: string;
    changes?: IActivityChange[];
    metadata?: Record<string, unknown>;
    correlationId?: string;
}

export interface GetActivitiesFilter {
    tenantId: string;
    ticketId: string;
    eventType?: string;
    source?: string;
    page?: number;
    limit?: number;
}

async function createActivity(dto: CreateActivityDto) {
    const doc = await TicketActivityModel.create({
        tenantId:        new Types.ObjectId(dto.tenantId.toString()),
        ticketId:        new Types.ObjectId(dto.ticketId.toString()),
        eventType:       dto.eventType,
        actorUserId:     dto.actorUserId     ? new Types.ObjectId(dto.actorUserId.toString())     : undefined,
        actorCustomerId: dto.actorCustomerId ? new Types.ObjectId(dto.actorCustomerId.toString()) : undefined,
        source:          dto.source ?? "USER",
        message:         dto.message,
        changes:         dto.changes ?? [],
        metadata:        dto.metadata,
        correlationId:   dto.correlationId,
    });
    return doc;
}

async function getActivities(filter: GetActivitiesFilter) {
    const page  = Math.max(1, filter.page  ?? 1);
    const limit = Math.min(100, Math.max(1, filter.limit ?? 20));
    const skip  = (page - 1) * limit;

    const query: Record<string, unknown> = {
        tenantId: new Types.ObjectId(filter.tenantId),
        ticketId: new Types.ObjectId(filter.ticketId),
    };

    if (filter.eventType) query["eventType"] = filter.eventType;
    if (filter.source)    query["source"]    = filter.source;

    const [items, total] = await Promise.all([
        TicketActivityModel.find(query)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean(),
        TicketActivityModel.countDocuments(query),
    ]);

    return {
        items,
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
    };
}

const ticketActivityService = { createActivity, getActivities };
export default ticketActivityService;
