import { Router } from "express";
import asyncHandler from "../utils/asyncHandler";
import ticketController from "../controllers/ticket.controller";
import { AuthenticatedRequest } from "../types/auth.types";

const router = Router();

// GET  /tickets  (list with optional ?status=&priority=&page=&limit=)
router.get("/", asyncHandler((req, res, next) =>
    ticketController.listTickets(req as AuthenticatedRequest, res)
));

// GET  /tickets/:ticketId
router.get("/:ticketId", asyncHandler((req, res, next) =>
    ticketController.getTicketById(req as AuthenticatedRequest, res)
));

// PATCH /tickets/:ticketId
router.patch("/:ticketId", asyncHandler((req, res, next) =>
    ticketController.updateTicket(req as AuthenticatedRequest, res)
));

// POST  /tickets/:ticketId/assign
router.post("/:ticketId/assign", asyncHandler((req, res, next) =>
    ticketController.assignAndTransition(req as AuthenticatedRequest, res)
));

export default router;
