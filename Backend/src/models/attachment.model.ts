import { Schema, model, Document, Types } from "mongoose";
import { baseFields, baseSchemaOptions } from "../shared/base-fields";

export type StorageProvider = "S3" | "AZURE_BLOB" | "LOCAL";
export type AttachmentVisibility = "PUBLIC" | "INTERNAL";
export type ScanStatus = "PENDING" | "SAFE" | "INFECTED" | "FAILED";

export interface IAttachment extends Document {
    tenantId: Types.ObjectId;
    ticketId?: Types.ObjectId;
    messageId?: Types.ObjectId;
    fileName: string;
    mimeType?: string;
    size?: number;
    storageProvider: StorageProvider;
    storageKey: string;
    checksum?: string;
    visibility: AttachmentVisibility;
    scanStatus: ScanStatus;
    uploadedByUserId?: Types.ObjectId;
    uploadedByCustomerId?: Types.ObjectId;
    isDeleted: boolean;
    createdBy?: Types.ObjectId;
    updatedBy?: Types.ObjectId;
    createdAt: Date;
    updatedAt: Date;
}

const attachmentSchema = new Schema<IAttachment>(
    {
        ...baseFields,
        ticketId:  { type: Schema.Types.ObjectId, ref: "Ticket", index: true },
        messageId: { type: Schema.Types.ObjectId, ref: "TicketMessage" },
        fileName:  { type: String, required: true },
        mimeType:  { type: String },
        size:      { type: Number },
        storageProvider: { type: String, enum: ["S3","AZURE_BLOB","LOCAL"], default: "S3" },
        storageKey: { type: String, required: true },
        checksum:   { type: String },
        visibility: { type: String, enum: ["PUBLIC","INTERNAL"], default: "PUBLIC" },
        scanStatus: { type: String, enum: ["PENDING","SAFE","INFECTED","FAILED"], default: "PENDING" },
        uploadedByUserId:     { type: Schema.Types.ObjectId, ref: "User" },
        uploadedByCustomerId: { type: Schema.Types.ObjectId, ref: "Customer" },
    },
    baseSchemaOptions,
);

export const AttachmentModel = model<IAttachment>("Attachment", attachmentSchema);
export default AttachmentModel;
