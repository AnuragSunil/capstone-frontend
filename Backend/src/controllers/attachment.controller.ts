import { Response } from "express";
import { AuthenticatedRequest } from "../types/auth.types";
import attachmentService, { CreateAttachmentDto, UpdateAttachmentDto } from "../services/attachment.service";
import { successResponse, errorResponse } from "../utils/apiResponse";

async function createAttachment(req: AuthenticatedRequest, res: Response): Promise<void> {
    const { tenantId, userId } = req.user;
    const body = req.body as Record<string, unknown>;

    const dto: CreateAttachmentDto = {
        tenantId,
        actorUserId:     userId,
        ticketId:        body["ticketId"]        as string | undefined,
        messageId:       body["messageId"]       as string | undefined,
        fileName:        body["fileName"]        as string,
        mimeType:        body["mimeType"]        as string | undefined,
        size:            typeof body["size"] === "number" ? body["size"] : undefined,
        storageProvider: body["storageProvider"] as CreateAttachmentDto["storageProvider"],
        storageKey:      body["storageKey"]      as string,
        checksum:        body["checksum"]        as string | undefined,
        visibility:      body["visibility"]      as CreateAttachmentDto["visibility"],
    };

    if (!dto.fileName || !dto.storageKey) {
        errorResponse(res, "fileName and storageKey are required", 400);
        return;
    }

    const att = await attachmentService.createAttachment(dto);
    successResponse(res, "Attachment created", att, 201);
}

async function listAttachments(req: AuthenticatedRequest, res: Response): Promise<void> {
    const ticketId     = req.params["ticketId"] as string;
    const { tenantId } = req.user;

    const attachments = await attachmentService.listAttachments(tenantId, ticketId);
    successResponse(res, "Attachments retrieved", attachments);
}

async function getAttachmentById(req: AuthenticatedRequest, res: Response): Promise<void> {
    const attachmentId = req.params["attachmentId"] as string;
    const { tenantId } = req.user;

    const att = await attachmentService.getAttachmentById(tenantId, attachmentId);
    if (!att) { errorResponse(res, "Attachment not found", 404); return; }
    successResponse(res, "Attachment retrieved", att);
}

async function updateAttachment(req: AuthenticatedRequest, res: Response): Promise<void> {
    const attachmentId = req.params["attachmentId"] as string;
    const { tenantId, userId } = req.user;
    const body = req.body as UpdateAttachmentDto;

    const att = await attachmentService.updateAttachment(tenantId, attachmentId, userId, body);
    if (!att) { errorResponse(res, "Attachment not found", 404); return; }
    successResponse(res, "Attachment updated", att);
}

async function deleteAttachment(req: AuthenticatedRequest, res: Response): Promise<void> {
    const attachmentId = req.params["attachmentId"] as string;
    const { tenantId, userId } = req.user;

    const att = await attachmentService.deleteAttachment(tenantId, attachmentId, userId);
    if (!att) { errorResponse(res, "Attachment not found", 404); return; }
    successResponse(res, "Attachment deleted");
}

const attachmentController = { createAttachment, listAttachments, getAttachmentById, updateAttachment, deleteAttachment };
export default attachmentController;
