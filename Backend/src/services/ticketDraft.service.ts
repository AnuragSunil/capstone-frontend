import { Types } from "mongoose";
import { TicketDraftModel, DraftMode } from "../models/ticketDraft.model";

export interface UpsertDraftDto {
    tenantId: string;
    ticketId: string;
    userId: string;
    mode: DraftMode;
    bodyText?: string;
    bodyHtml?: string;
    attachmentIds?: string[];
}

async function upsertDraft(dto: UpsertDraftDto) {
    const filter = {
        tenantId: new Types.ObjectId(dto.tenantId),
        ticketId: new Types.ObjectId(dto.ticketId),
        userId:   new Types.ObjectId(dto.userId),
    };

    const update = {
        mode:          dto.mode,
        bodyText:      dto.bodyText,
        bodyHtml:      dto.bodyHtml,
        attachmentIds: (dto.attachmentIds ?? []).map((id) => new Types.ObjectId(id)),
    };

    return TicketDraftModel.findOneAndUpdate(filter, { $set: update }, { upsert: true, new: true }).lean();
}

async function getDraft(tenantId: string, ticketId: string, userId: string) {
    return TicketDraftModel.findOne({
        tenantId: new Types.ObjectId(tenantId),
        ticketId: new Types.ObjectId(ticketId),
        userId:   new Types.ObjectId(userId),
    }).lean();
}

async function deleteDraft(tenantId: string, ticketId: string, userId: string) {
    return TicketDraftModel.findOneAndDelete({
        tenantId: new Types.ObjectId(tenantId),
        ticketId: new Types.ObjectId(ticketId),
        userId:   new Types.ObjectId(userId),
    });
}

const ticketDraftService = { upsertDraft, getDraft, deleteDraft };
export default ticketDraftService;
