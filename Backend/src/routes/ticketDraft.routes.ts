import { Router } from "express";
import asyncHandler from "../utils/asyncHandler";
import ticketDraftController from "../controllers/ticketDraft.controller";
import { AuthenticatedRequest } from "../types/auth.types";

const router = Router({ mergeParams: true });

// PUT    /tickets/:ticketId/draft
router.put("/", asyncHandler((req, res, next) =>
    ticketDraftController.upsertDraft(req as AuthenticatedRequest, res)
));

// GET    /tickets/:ticketId/draft
router.get("/", asyncHandler((req, res, next) =>
    ticketDraftController.getDraft(req as AuthenticatedRequest, res)
));

// DELETE /tickets/:ticketId/draft
router.delete("/", asyncHandler((req, res, next) =>
    ticketDraftController.deleteDraft(req as AuthenticatedRequest, res)
));

export default router;
