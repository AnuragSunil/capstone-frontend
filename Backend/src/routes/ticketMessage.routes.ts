import { Router } from "express";
import asyncHandler from "../utils/asyncHandler";
import ticketMessageController from "../controllers/ticketMessage.controller";
import { AuthenticatedRequest } from "../types/auth.types";

const router = Router({ mergeParams: true });

// POST   /tickets/:ticketId/messages
router.post("/", asyncHandler((req, res, next) =>
    ticketMessageController.createReplyOrNote(req as AuthenticatedRequest, res)
));

// GET    /tickets/:ticketId/messages
router.get("/", asyncHandler((req, res, next) =>
    ticketMessageController.listMessages(req as AuthenticatedRequest, res)
));

// GET    /tickets/:ticketId/messages/:messageId
router.get("/:messageId", asyncHandler((req, res, next) =>
    ticketMessageController.getMessageById(req as AuthenticatedRequest, res)
));

// DELETE /tickets/:ticketId/messages/:messageId
router.delete("/:messageId", asyncHandler((req, res, next) =>
    ticketMessageController.deleteMessage(req as AuthenticatedRequest, res)
));

export default router;
