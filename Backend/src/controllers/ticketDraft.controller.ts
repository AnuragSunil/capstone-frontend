import { Response } from "express";
import { AuthenticatedRequest } from "../types/auth.types";
import ticketDraftService, { UpsertDraftDto } from "../services/ticketDraft.service";
import { successResponse, errorResponse } from "../utils/apiResponse";
import { DraftMode } from "../models/ticketDraft.model";

async function upsertDraft(req: AuthenticatedRequest, res: Response): Promise<void> {
    const ticketId = req.params["ticketId"] as string;
    const { tenantId, userId } = req.user;
    const body = req.body as Record<string, unknown>;

    const dto: UpsertDraftDto = {
        tenantId,
        ticketId,
        userId,
        mode:          (body["mode"] as DraftMode | undefined) ?? "REPLY",
        bodyText:      body["bodyText"] as string | undefined,
        bodyHtml:      body["bodyHtml"] as string | undefined,
        attachmentIds: Array.isArray(body["attachmentIds"]) ? body["attachmentIds"] as string[] : [],
    };

    const draft = await ticketDraftService.upsertDraft(dto);
    successResponse(res, "Draft saved", draft);
}

async function getDraft(req: AuthenticatedRequest, res: Response): Promise<void> {
    const ticketId = req.params["ticketId"] as string;
    const { tenantId, userId } = req.user;

    const draft = await ticketDraftService.getDraft(tenantId, ticketId, userId);
    // Return 200 with null data when no draft exists — absence of a draft is a
    // normal state (most agents haven't typed anything yet), not an error.
    successResponse(res, draft ? "Draft retrieved" : "No draft", draft ?? null);
}

async function deleteDraft(req: AuthenticatedRequest, res: Response): Promise<void> {
    const ticketId = req.params["ticketId"] as string;
    const { tenantId, userId } = req.user;

    await ticketDraftService.deleteDraft(tenantId, ticketId, userId);
    successResponse(res, "Draft discarded");
}

const ticketDraftController = { upsertDraft, getDraft, deleteDraft };
export default ticketDraftController;
