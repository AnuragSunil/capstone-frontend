import { Router } from "express";
import asyncHandler from "../utils/asyncHandler";
import ticketWatcherController from "../controllers/ticketWatcher.controller";
import { AuthenticatedRequest } from "../types/auth.types";

const router = Router({ mergeParams: true });

// POST   /tickets/:ticketId/watchers
router.post("/", asyncHandler((req, res, next) =>
    ticketWatcherController.addWatcher(req as AuthenticatedRequest, res)
));

// GET    /tickets/:ticketId/watchers
router.get("/", asyncHandler((req, res, next) =>
    ticketWatcherController.listWatchers(req as AuthenticatedRequest, res)
));

// PATCH  /tickets/:ticketId/watchers/:userId
router.patch("/:userId", asyncHandler((req, res, next) =>
    ticketWatcherController.updateWatcher(req as AuthenticatedRequest, res)
));

// DELETE /tickets/:ticketId/watchers/:userId
router.delete("/:userId", asyncHandler((req, res, next) =>
    ticketWatcherController.removeWatcher(req as AuthenticatedRequest, res)
));

export default router;
