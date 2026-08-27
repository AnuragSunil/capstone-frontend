import { Request, Response } from "express";
import replyService from "../services/reply.service";
import { successResponse } from "../utils/apiResponse";
import { CreateReplyDto } from "../types/reply.types";

class ReplyController {
    /**
     * WRK-US-001
     * Create Public Reply
     */
    async createPublicReply(
        req: Request,
        res: Response
    ): Promise<void> {
        const ticketId = req.params["ticketId"] as string;

        const reply = await replyService.createPublicReply(
            ticketId,
            req.body as CreateReplyDto
        );

        successResponse(
            res,
            "Public reply created successfully",
            reply,
            201
        );
    }

    /**
     * WRK-US-001
     * Get Public Replies
     */
    async getPublicReplies(
        req: Request,
        res: Response
    ): Promise<void> {
        const ticketId = req.params["ticketId"] as string;

        const replies = await replyService.getPublicReplies(
            ticketId
        );

        successResponse(
            res,
            "Replies fetched successfully",
            replies
        );
    }
}

export default new ReplyController();