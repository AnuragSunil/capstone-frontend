import { Response } from "express";
import { AuthenticatedRequest } from "../types/auth.types";
import ticketWatcherService from "../services/ticketWatcher.service";
import { successResponse, errorResponse } from "../utils/apiResponse";
import { NotificationLevel } from "../models/ticketWatcher.model";

async function addWatcher(req: AuthenticatedRequest, res: Response): Promise<void> {
    const ticketId = req.params["ticketId"] as string;
    const { tenantId, userId } = req.user;
    const body = req.body as Record<string, unknown>;

    const targetUserId        = (body["userId"] as string | undefined) ?? userId;
    const notificationLevel   = (body["notificationLevel"] as NotificationLevel | undefined) ?? "ALL";

    const watcher = await ticketWatcherService.addWatcher(tenantId, ticketId, targetUserId, notificationLevel);
    successResponse(res, "Watcher added", watcher, 201);
}

async function listWatchers(req: AuthenticatedRequest, res: Response): Promise<void> {
    const ticketId     = req.params["ticketId"] as string;
    const { tenantId } = req.user;

    const watchers = await ticketWatcherService.listWatchers(tenantId, ticketId);
    successResponse(res, "Watchers retrieved", watchers);
}

async function updateWatcher(req: AuthenticatedRequest, res: Response): Promise<void> {
    const ticketId     = req.params["ticketId"] as string;
    const watcherUserId = req.params["userId"]  as string;
    const { tenantId } = req.user;
    const body = req.body as Record<string, unknown>;

    const notificationLevel = (body["notificationLevel"] as NotificationLevel | undefined) ?? "ALL";
    const watcher = await ticketWatcherService.updateWatcher(tenantId, ticketId, watcherUserId, notificationLevel);
    if (!watcher) { errorResponse(res, "Watcher not found", 404); return; }
    successResponse(res, "Watcher updated", watcher);
}

async function removeWatcher(req: AuthenticatedRequest, res: Response): Promise<void> {
    const ticketId      = req.params["ticketId"] as string;
    const watcherUserId = req.params["userId"]   as string;
    const { tenantId }  = req.user;

    await ticketWatcherService.removeWatcher(tenantId, ticketId, watcherUserId);
    successResponse(res, "Watcher removed");
}

const ticketWatcherController = { addWatcher, listWatchers, updateWatcher, removeWatcher };
export default ticketWatcherController;
