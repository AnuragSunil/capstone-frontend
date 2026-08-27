import { Response } from "express";
import { AuthenticatedRequest } from "../types/auth.types";
import ticketMessageService, { CreateMessageDto } from "../services/ticketMessage.service";
import { successResponse, errorResponse } from "../utils/apiResponse";
import { MessageType, MessageVisibility } from "../models/ticketMessage.model";

// Helper: safely extract a string query param
function qs(val: unknown): string | undefined {
    return typeof val === "string" ? val : undefined;
}

async function createReplyOrNote(req: AuthenticatedRequest, res: Response): Promise<void> {
    const ticketId = req.params["ticketId"] as string;
    const { tenantId, userId } = req.user;

    const body = req.body as Record<string, unknown>;
    const rawType = (body["messageType"] as string | undefined) ?? "AGENT_REPLY";

    // Frontend sends 'REPLY' or 'INTERNAL_NOTE'; backend enum uses 'AGENT_REPLY' / 'PRIVATE_NOTE'.
    // Map here so the Mongoose validator never sees the frontend-only values.
    const TYPE_MAP: Record<string, MessageType> = {
        REPLY:         "AGENT_REPLY",
        INTERNAL_NOTE: "PRIVATE_NOTE",
        AGENT_REPLY:   "AGENT_REPLY",
        PRIVATE_NOTE:  "PRIVATE_NOTE",
    };
    const messageType: MessageType = TYPE_MAP[rawType] ?? "AGENT_REPLY";
    const visibility: MessageVisibility = messageType === "PRIVATE_NOTE" ? "INTERNAL" : "PUBLIC";

    const dto: CreateMessageDto = {
        tenantId,
        ticketId,
        actorUserId:      userId,
        messageType,
        visibility,
        channel:          body["channel"] as CreateMessageDto["channel"],
        bodyText:         body["bodyText"] as string | undefined,
        bodyHtml:         body["bodyHtml"] as string | undefined,
        subject:          body["subject"]  as string | undefined,
        recipientEmails:  Array.isArray(body["recipientEmails"]) ? body["recipientEmails"] as string[] : [],
        ccEmails:         Array.isArray(body["ccEmails"])        ? body["ccEmails"]        as string[] : [],
        bccEmails:        Array.isArray(body["bccEmails"])       ? body["bccEmails"]       as string[] : [],
        attachmentIds:    Array.isArray(body["attachmentIds"])   ? body["attachmentIds"]   as string[] : [],
        mentionedUserIds: Array.isArray(body["mentionedUserIds"])? body["mentionedUserIds"]as string[] : [],
        replyToMessageId: body["replyToMessageId"] as string | undefined,
    };

    const msg = await ticketMessageService.createMessage(dto);
    successResponse(res, "Message created", msg, 201);
}

async function listMessages(req: AuthenticatedRequest, res: Response): Promise<void> {
    const ticketId  = req.params["ticketId"] as string;
    const { tenantId } = req.user;

    const page  = parseInt(qs(req.query["page"])  ?? "1",  10);
    const limit = parseInt(qs(req.query["limit"]) ?? "20", 10);

    const result = await ticketMessageService.listMessages({
        tenantId,
        ticketId,
        visibility:  qs(req.query["visibility"])  as MessageVisibility | undefined,
        messageType: qs(req.query["messageType"]) as MessageType       | undefined,
        page,
        limit,
    });
    successResponse(res, "Messages retrieved", result);
}

async function getMessageById(req: AuthenticatedRequest, res: Response): Promise<void> {
    const messageId = req.params["messageId"] as string;
    const { tenantId } = req.user;

    const msg = await ticketMessageService.getMessageById(tenantId, messageId);
    if (!msg) { errorResponse(res, "Message not found", 404); return; }
    successResponse(res, "Message retrieved", msg);
}

async function deleteMessage(req: AuthenticatedRequest, res: Response): Promise<void> {
    const messageId = req.params["messageId"] as string;
    const { tenantId, userId } = req.user;

    const msg = await ticketMessageService.deleteMessage(tenantId, messageId, userId);
    if (!msg) { errorResponse(res, "Message not found", 404); return; }
    successResponse(res, "Message deleted");
}

const ticketMessageController = { createReplyOrNote, listMessages, getMessageById, deleteMessage };
export default ticketMessageController;
