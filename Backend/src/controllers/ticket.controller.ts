import { Response } from "express";
import { AuthenticatedRequest } from "../types/auth.types";
import ticketService from "../services/ticket.service";
import { successResponse, errorResponse } from "../utils/apiResponse";
import { TicketStatus, TicketPriority } from "../models/ticket.model";

function qs(val: unknown): string | undefined {
    return typeof val === "string" ? val : undefined;
}

async function listTickets(req: AuthenticatedRequest, res: Response): Promise<void> {
    const { tenantId } = req.user;

    const page     = parseInt(qs(req.query["page"])   ?? "1",  10);
    const limit    = parseInt(qs(req.query["limit"])  ?? "20", 10);
    const status   = qs(req.query["status"])   as TicketStatus  | undefined;
    const priority = qs(req.query["priority"]) as TicketPriority | undefined;

    const result = await ticketService.listTickets(tenantId, { status, priority, page, limit });
    successResponse(res, "Tickets retrieved", result);
}

async function getTicketById(req: AuthenticatedRequest, res: Response): Promise<void> {
    const ticketId = req.params["ticketId"] as string;
    const tenantId = req.user.tenantId;

    const ticket = await ticketService.getTicketById(tenantId, ticketId);
    if (!ticket) {
        errorResponse(res, "Ticket not found", 404);
        return;
    }
    successResponse(res, "Ticket retrieved", ticket);
}

async function updateTicket(req: AuthenticatedRequest, res: Response): Promise<void> {
    const ticketId = req.params["ticketId"] as string;
    const { tenantId, userId } = req.user;

    const ticket = await ticketService.updateTicket(tenantId, ticketId, {
        actorUserId: userId,
        ...req.body as Record<string, unknown>,
    });
    if (!ticket) {
        errorResponse(res, "Ticket not found", 404);
        return;
    }
    successResponse(res, "Ticket updated", ticket);
}

async function assignAndTransition(req: AuthenticatedRequest, res: Response): Promise<void> {
    const ticketId = req.params["ticketId"] as string;
    const { tenantId, userId } = req.user;

    const ticket = await ticketService.assignAndTransition(tenantId, ticketId, {
        actorUserId: userId,
        ...req.body as Record<string, unknown>,
    });
    if (!ticket) {
        errorResponse(res, "Ticket not found", 404);
        return;
    }
    successResponse(res, "Ticket assigned/transitioned", ticket);
}

const ticketController = { listTickets, getTicketById, updateTicket, assignAndTransition };
export default ticketController;
