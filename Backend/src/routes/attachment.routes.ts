import multer from "multer";
import { Router } from "express";
import asyncHandler from "../utils/asyncHandler";
import attachmentController from "../controllers/attachment.controller";
import { AuthenticatedRequest } from "../types/auth.types";
import { successResponse, errorResponse } from "../utils/apiResponse";
import attachmentService from "../services/attachment.service";

const router = Router({ mergeParams: true });

// ── Multer — memory storage (files never touch disk; suited for dev / MVP) ──
const ALLOWED_MIME_TYPES = new Set([
    "image/png",
    "image/jpeg",
    "image/gif",
    "image/webp",
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_FILE_SIZE },
    fileFilter: (_req, file, cb) => {
        if (ALLOWED_MIME_TYPES.has(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error(`Unsupported file type: ${file.mimetype}`));
        }
    },
});

/**
 * POST /attachments/upload
 *
 * Multipart upload endpoint — accepts a single file plus optional JSON fields:
 *   ticketId  (required)  — the ticket this attachment belongs to
 *   messageId (optional)  — links to a specific message
 *   visibility (optional) — "PUBLIC" | "INTERNAL" (default "PUBLIC")
 *
 * NOTE: In this implementation the file is received into memory and a
 * placeholder storageKey is generated (no real blob storage is configured).
 * When S3/GCS is wired, replace the storageKey derivation with an actual
 * presigned-PUT or SDK upload call before calling attachmentService.
 */
router.post(
    "/upload",
    upload.single("file"),
    asyncHandler(async (req, res) => {
        const auth = req as AuthenticatedRequest;
        const { tenantId, userId } = auth.user;

        const file = (req as Express.Request & { file?: Express.Multer.File }).file;
        if (!file) {
            errorResponse(res, "No file provided", 400);
            return;
        }

        const ticketId   = (req.body as Record<string, string>)["ticketId"];
        const messageId  = (req.body as Record<string, string>)["messageId"];
        const visibility = (req.body as Record<string, string>)["visibility"] as "PUBLIC" | "INTERNAL" | undefined;

        if (!ticketId) {
            errorResponse(res, "ticketId is required", 400);
            return;
        }

        // Sanitize filename — strip path separators to prevent traversal attacks
        const safeFileName = file.originalname.replace(/[/\\]/g, "_").replace(/\.\./g, "_");
        // Build a logical storage key (real implementation would upload to S3 first)
        const storageKey = `tenants/${tenantId}/tickets/${ticketId}/${Date.now()}-${safeFileName}`;

        const att = await attachmentService.createAttachment({
            tenantId,
            actorUserId: userId,
            ticketId,
            messageId,
            fileName:   file.originalname,
            mimeType:   file.mimetype,
            size:       file.size,
            storageKey,
            visibility: visibility ?? "PUBLIC",
        });

        successResponse(res, "Attachment uploaded", att, 201);
    }),
);

// POST   /attachments  (ticketId + messageId supplied in body)
router.post("/", asyncHandler((req, res, next) =>
    attachmentController.createAttachment(req as AuthenticatedRequest, res)
));

// GET    /tickets/:ticketId/attachments
router.get("/tickets/:ticketId", asyncHandler((req, res, next) =>
    attachmentController.listAttachments(req as AuthenticatedRequest, res)
));

// GET    /attachments/:attachmentId
router.get("/:attachmentId", asyncHandler((req, res, next) =>
    attachmentController.getAttachmentById(req as AuthenticatedRequest, res)
));

// PATCH  /attachments/:attachmentId
router.patch("/:attachmentId", asyncHandler((req, res, next) =>
    attachmentController.updateAttachment(req as AuthenticatedRequest, res)
));

// DELETE /attachments/:attachmentId
router.delete("/:attachmentId", asyncHandler((req, res, next) =>
    attachmentController.deleteAttachment(req as AuthenticatedRequest, res)
));

export default router;
