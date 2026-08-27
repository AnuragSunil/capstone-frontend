import { Types } from "mongoose";
import { TicketMessageModel, MessageType, MessageVisibility, MessageChannel } from "../models/ticketMessage.model";
import ticketActivityService from "./ticketActivity.service";

export interface CreateMessageDto {
    tenantId: string;
    ticketId: string;
    actorUserId: string;
    messageType: MessageType;
    visibility: MessageVisibility;
    channel?: MessageChannel;
    bodyText?: string;
    bodyHtml?: string;
    recipientEmails?: string[];
    ccEmails?: string[];
    bccEmails?: string[];
    subject?: string;
    attachmentIds?: string[];
    mentionedUserIds?: string[];
    replyToMessageId?: string;
}

export interface ListMessagesFilter {
    tenantId: string;
    ticketId: string;
    visibility?: MessageVisibility;
    messageType?: MessageType;
    page?: number;
    limit?: number;
}

async function createMessage(dto: CreateMessageDto) {
    const eventType = dto.messageType === "PRIVATE_NOTE" ? "PRIVATE_NOTE_ADDED" as const : "REPLY_ADDED" as const;

    const msg = await TicketMessageModel.create({
        tenantId:    new Types.ObjectId(dto.tenantId),
        ticketId:    new Types.ObjectId(dto.ticketId),
        createdBy:   new Types.ObjectId(dto.actorUserId),
        updatedBy:   new Types.ObjectId(dto.actorUserId),
        messageType: dto.messageType,
        visibility:  dto.visibility,
        channel:     dto.channel ?? "PORTAL",
        senderUserId: new Types.ObjectId(dto.actorUserId),
        bodyText:    dto.bodyText,
        bodyHtml:    dto.bodyHtml,
        recipientEmails: dto.recipientEmails ?? [],
        ccEmails:        dto.ccEmails        ?? [],
        bccEmails:       dto.bccEmails       ?? [],
        subject:     dto.subject,
        attachmentIds:    (dto.attachmentIds    ?? []).map((id) => new Types.ObjectId(id)),
        mentionedUserIds: (dto.mentionedUserIds ?? []).map((id) => new Types.ObjectId(id)),
        replyToMessageId: dto.replyToMessageId ? new Types.ObjectId(dto.replyToMessageId) : undefined,
        deliveryStatus: "SENT",
    });

    await ticketActivityService.createActivity({
        tenantId:    dto.tenantId,
        ticketId:    dto.ticketId,
        eventType,
        actorUserId: dto.actorUserId,
        source:      "USER",
        message:     dto.messageType === "PRIVATE_NOTE" ? "Private note added" : "Agent reply sent",
        metadata:    { messageId: msg._id.toString() },
    });

    return msg;
}

async function listMessages(filter: ListMessagesFilter) {
    const page  = Math.max(1, filter.page  ?? 1);
    const limit = Math.min(100, Math.max(1, filter.limit ?? 20));
    const skip  = (page - 1) * limit;

    const query: Record<string, unknown> = {
        tenantId:  new Types.ObjectId(filter.tenantId),
        ticketId:  new Types.ObjectId(filter.ticketId),
        isDeleted: false,
    };
    if (filter.visibility)   query["visibility"]   = filter.visibility;
    if (filter.messageType)  query["messageType"]  = filter.messageType;

    const [items, total] = await Promise.all([
        TicketMessageModel.find(query).sort({ createdAt: 1 }).skip(skip).limit(limit).lean(),
        TicketMessageModel.countDocuments(query),
    ]);

    return { items, total, page, limit, pages: Math.ceil(total / limit) };
}

async function getMessageById(tenantId: string, messageId: string) {
    return TicketMessageModel.findOne({
        _id:       new Types.ObjectId(messageId),
        tenantId:  new Types.ObjectId(tenantId),
        isDeleted: false,
    }).lean();
}

async function deleteMessage(tenantId: string, messageId: string, actorUserId: string) {
    const msg = await TicketMessageModel.findOneAndUpdate(
        { _id: new Types.ObjectId(messageId), tenantId: new Types.ObjectId(tenantId), isDeleted: false },
        { $set: { isDeleted: true, updatedBy: new Types.ObjectId(actorUserId) } },
        { new: true },
    );
    if (!msg) return null;

    await ticketActivityService.createActivity({
        tenantId,
        ticketId: msg.ticketId.toString(),
        eventType: "REPLY_DELETED",
        actorUserId,
        source: "USER",
        metadata: { messageId },
    });
    return msg;
}

const ticketMessageService = { createMessage, listMessages, getMessageById, deleteMessage };
export default ticketMessageService;
