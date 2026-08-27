import { AttachmentVisibility } from "../models/attachment.model";

export interface CreateAttachmentDto {
    tenantId: string;
    ticketId?: string;
    messageId?: string;
    fileName: string;
    mimeType?: string;
    size?: number;
    storageKey: string;
    checksum?: string;
    visibility?: AttachmentVisibility;
    uploadedByUserId?: string;
    uploadedByCustomerId?: string;
}

export interface UpdateAttachmentDto {
    visibility?: AttachmentVisibility;
    scanStatus?: "PENDING" | "SAFE" | "INFECTED" | "FAILED";
}

export interface ListAttachmentsDto {
    ticketId?: string;
    messageId?: string;
    visibility?: AttachmentVisibility;
}
