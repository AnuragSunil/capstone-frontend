import { Response } from "express";
import { AuthenticatedRequest } from "../types/auth.types";
import ticketActivityService from "../services/ticketActivity.service";
import { successResponse } from "../utils/apiResponse";

function qs(val: unknown): string | undefined {
    return typeof val === "string" ? val : undefined;
}

async function getActivities(req: AuthenticatedRequest, res: Response): Promise<void> {
    const ticketId     = req.params["ticketId"] as string;
    const { tenantId } = req.user;

    const page      = parseInt(qs(req.query["page"])      ?? "1",  10);
    const limit     = parseInt(qs(req.query["limit"])     ?? "20", 10);
    const eventType = qs(req.query["eventType"]);
    const source    = qs(req.query["source"]);

    const result = await ticketActivityService.getActivities({ tenantId, ticketId, eventType, source, page, limit });
    successResponse(res, "Activities retrieved", result);
}

const ticketActivityController = { getActivities };
export default ticketActivityController;
