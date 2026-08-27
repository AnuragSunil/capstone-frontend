import { Router } from "express";
import asyncHandler from "../utils/asyncHandler";
import ticketActivityController from "../controllers/ticketActivity.controller";
import { AuthenticatedRequest } from "../types/auth.types";

const router = Router({ mergeParams: true });

// GET /tickets/:ticketId/activities
router.get("/", asyncHandler((req, res, next) =>
    ticketActivityController.getActivities(req as AuthenticatedRequest, res)
));

export default router;
