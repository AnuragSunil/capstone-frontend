import { Types } from "mongoose";
import { AttachmentModel, StorageProvider, AttachmentVisibility } from "../models/attachment.model";
import ticketActivityService from "./ticketActivity.service";

export interface CreateAttachmentDto {
    tenantId: string;
    ticketId?: string;
    messageId?: string;
    actorUserId: string;
    fileName: string;
    mimeType?: string;
    size?: number;
    storageProvider?: StorageProvider;
    storageKey: string;
    checksum?: string;
    visibility?: AttachmentVisibility;
}

export interface UpdateAttachmentDto {
    visibility?: AttachmentVisibility;
    scanStatus?: "PENDING" | "SAFE" | "INFECTED" | "FAILED";
}

async function createAttachment(dto: CreateAttachmentDto) {
    const att = await AttachmentModel.create({
        tenantId:         new Types.ObjectId(dto.tenantId),
        createdBy:        new Types.ObjectId(dto.actorUserId),
        updatedBy:        new Types.ObjectId(dto.actorUserId),
        ticketId:         dto.ticketId  ? new Types.ObjectId(dto.ticketId)  : undefined,
        messageId:        dto.messageId ? new Types.ObjectId(dto.messageId) : undefined,
        uploadedByUserId: new Types.ObjectId(dto.actorUserId),
        fileName:         dto.fileName,
        mimeType:         dto.mimeType,
        size:             dto.size,
        storageProvider:  dto.storageProvider ?? "S3",
        storageKey:       dto.storageKey,
        checksum:         dto.checksum,
        visibility:       dto.visibility ?? "PUBLIC",
        scanStatus:       "PENDING",
    });

    if (dto.ticketId) {
        await ticketActivityService.createActivity({
            tenantId:    dto.tenantId,
            ticketId:    dto.ticketId,
            eventType:   "ATTACHMENT_UPLOADED",
            actorUserId: dto.actorUserId,
            source:      "USER",
            message:     `Attachment uploaded: ${dto.fileName}`,
            metadata:    { attachmentId: att._id.toString(), fileName: dto.fileName },
        });
    }

    return att;
}

async function listAttachments(tenantId: string, ticketId: string) {
    return AttachmentModel.find({
        tenantId:  new Types.ObjectId(tenantId),
        ticketId:  new Types.ObjectId(ticketId),
        isDeleted: false,
    }).sort({ createdAt: -1 }).lean();
}

async function getAttachmentById(tenantId: string, attachmentId: string) {
    return AttachmentModel.findOne({
        _id:       new Types.ObjectId(attachmentId),
        tenantId:  new Types.ObjectId(tenantId),
        isDeleted: false,
    }).lean();
}

async function updateAttachment(
    tenantId: string,
    attachmentId: string,
    actorUserId: string,
    dto: UpdateAttachmentDto,
) {
    const att = await AttachmentModel.findOneAndUpdate(
        { _id: new Types.ObjectId(attachmentId), tenantId: new Types.ObjectId(tenantId), isDeleted: false },
        { $set: { ...dto, updatedBy: new Types.ObjectId(actorUserId) } },
        { new: true },
    );
    if (!att) return null;

    if (dto.visibility && att.ticketId) {
        await ticketActivityService.createActivity({
            tenantId,
            ticketId:    att.ticketId.toString(),
            eventType:   "ATTACHMENT_VISIBILITY_CHANGED",
            actorUserId,
            source:      "USER",
            changes:     [{ field: "visibility", newValue: dto.visibility }],
            metadata:    { attachmentId },
        });
    }
    return att;
}

async function deleteAttachment(tenantId: string, attachmentId: string, actorUserId: string) {
    return AttachmentModel.findOneAndUpdate(
        { _id: new Types.ObjectId(attachmentId), tenantId: new Types.ObjectId(tenantId), isDeleted: false },
        { $set: { isDeleted: true, updatedBy: new Types.ObjectId(actorUserId) } },
        { new: true },
    );
}

const attachmentService = { createAttachment, listAttachments, getAttachmentById, updateAttachment, deleteAttachment };
export default attachmentService;
