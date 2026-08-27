import { Types } from "mongoose";
import TicketModel, { TicketStatus, TicketPriority, ICustomField } from "../models/ticket.model";
import ticketActivityService from "./ticketActivity.service";

export interface UpdateTicketDto {
    actorUserId: string;
    subject?: string;
    status?: TicketStatus;
    priority?: TicketPriority;
    assigneeId?: string;
    teamId?: string;
    categoryId?: string;
    tags?: string[];
    customFields?: ICustomField[];
}

export interface AssignTransitionDto {
    actorUserId: string;
    assigneeId?: string;
    status?: TicketStatus;
}

export interface ListTicketsFilter {
    status?: TicketStatus;
    priority?: TicketPriority;
    assigneeId?: string;
    page?: number;
    limit?: number;
}

async function listTickets(tenantId: string, filter: ListTicketsFilter = {}) {
    const page  = Math.max(1, filter.page  ?? 1);
    const limit = Math.min(100, Math.max(1, filter.limit ?? 20));
    const skip  = (page - 1) * limit;

    const query: Record<string, unknown> = {
        tenantId:  new Types.ObjectId(tenantId),
        isDeleted: false,
    };
    if (filter.status)     query["status"]     = filter.status;
    if (filter.priority)   query["priority"]   = filter.priority;
    if (filter.assigneeId) query["assigneeId"] = new Types.ObjectId(filter.assigneeId);

    const [items, total] = await Promise.all([
        TicketModel.find(query)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean(),
        TicketModel.countDocuments(query),
    ]);

    return { items, total, page, limit, pages: Math.ceil(total / limit) };
}

async function getTicketById(tenantId: string, ticketId: string) {
    return TicketModel.findOne({
        _id:       new Types.ObjectId(ticketId),
        tenantId:  new Types.ObjectId(tenantId),
        isDeleted: false,
    }).lean();
}

async function updateTicket(tenantId: string, ticketId: string, dto: UpdateTicketDto) {
    const existing = await TicketModel.findOne({
        _id:       new Types.ObjectId(ticketId),
        tenantId:  new Types.ObjectId(tenantId),
        isDeleted: false,
    });

    if (!existing) return null;

    // Detect field-level changes for audit
    const changeableFields: (keyof UpdateTicketDto)[] = ["status", "priority", "assigneeId", "teamId", "categoryId", "tags", "subject"];
    const changes: { field: string; oldValue: unknown; newValue: unknown }[] = [];

    for (const field of changeableFields) {
        if (dto[field] === undefined) continue;
        const oldVal = existing.get(field);
        const newVal = field === "assigneeId" || field === "teamId" || field === "categoryId"
            ? dto[field]
            : dto[field];
        if (String(oldVal) !== String(newVal)) {
            changes.push({ field, oldValue: oldVal, newValue: newVal });
        }
    }

    const updateSet: Record<string, unknown> = { updatedBy: new Types.ObjectId(dto.actorUserId) };
    if (dto.subject    !== undefined) updateSet["subject"]    = dto.subject;
    if (dto.status     !== undefined) updateSet["status"]     = dto.status;
    if (dto.priority   !== undefined) updateSet["priority"]   = dto.priority;
    if (dto.tags       !== undefined) updateSet["tags"]       = dto.tags;
    if (dto.customFields !== undefined) updateSet["customFields"] = dto.customFields;
    if (dto.assigneeId !== undefined) updateSet["assigneeId"] = new Types.ObjectId(dto.assigneeId);
    if (dto.teamId     !== undefined) updateSet["teamId"]     = new Types.ObjectId(dto.teamId);
    if (dto.categoryId !== undefined) updateSet["categoryId"] = new Types.ObjectId(dto.categoryId);

    const updated = await TicketModel.findOneAndUpdate(
        { _id: new Types.ObjectId(ticketId), tenantId: new Types.ObjectId(tenantId) },
        { $set: updateSet },
        { new: true },
    );

    if (changes.length > 0) {
        await ticketActivityService.createActivity({
            tenantId,
            ticketId,
            eventType:   "FIELD_CHANGED",
            actorUserId: dto.actorUserId,
            source:      "USER",
            changes,
        });
    }

    return updated;
}

async function assignAndTransition(tenantId: string, ticketId: string, dto: AssignTransitionDto) {
    const existing = await TicketModel.findOne({
        _id:       new Types.ObjectId(ticketId),
        tenantId:  new Types.ObjectId(tenantId),
        isDeleted: false,
    });
    if (!existing) return null;

    const updateSet: Record<string, unknown> = { updatedBy: new Types.ObjectId(dto.actorUserId) };
    const changes: { field: string; oldValue: unknown; newValue: unknown }[] = [];

    if (dto.assigneeId !== undefined) {
        changes.push({ field: "assigneeId", oldValue: existing.assigneeId?.toString(), newValue: dto.assigneeId });
        updateSet["assigneeId"] = new Types.ObjectId(dto.assigneeId);
    }
    if (dto.status !== undefined) {
        changes.push({ field: "status", oldValue: existing.status, newValue: dto.status });
        updateSet["status"] = dto.status;
    }

    const updated = await TicketModel.findOneAndUpdate(
        { _id: new Types.ObjectId(ticketId), tenantId: new Types.ObjectId(tenantId) },
        { $set: updateSet },
        { new: true },
    );

    if (changes.length > 0) {
        const eventType = dto.status !== undefined ? "STATUS_CHANGED" as const : "ASSIGNMENT_CHANGED" as const;
        await ticketActivityService.createActivity({
            tenantId,
            ticketId,
            eventType,
            actorUserId: dto.actorUserId,
            source:      "USER",
            changes,
        });
    }

    return updated;
}

const ticketService = { listTickets, getTicketById, updateTicket, assignAndTransition };
export default ticketService;
