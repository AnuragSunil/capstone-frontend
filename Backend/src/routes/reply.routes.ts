import { Router } from "express";

import replyController from "../controllers/reply.controller";
import asyncHandler from "../utils/asyncHandler";

const router = Router();

/**
 * WRK-US-001
 */

router.post(
  "/tickets/:ticketId/replies",
  asyncHandler(
    replyController.createPublicReply.bind(replyController)
  )
);

router.get(
  "/tickets/:ticketId/replies",
  asyncHandler(
    replyController.getPublicReplies.bind(replyController)
  )
);

export default router;