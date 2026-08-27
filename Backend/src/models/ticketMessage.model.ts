import { Schema, model, Document, Types } from "mongoose";
import { baseFields, baseSchemaOptions } from "../shared/base-fields";

export type MessageType = "CUSTOMER_MESSAGE" | "AGENT_REPLY" | "PRIVATE_NOTE" | "FORWARDED_MESSAGE" | "SYSTEM_MESSAGE";
export type MessageVisibility = "PUBLIC" | "INTERNAL";
export type MessageChannel = "PORTAL" | "EMAIL" | "PHONE" | "CHAT" | "API" | "SYSTEM";
export type DeliveryStatus = "DRAFT" | "QUEUED" | "SENT" | "DELIVERED" | "FAILED";

export interface ITicketMessage extends Document {
    tenantId: Types.ObjectId;
    ticketId: Types.ObjectId;
    messageType: MessageType;
    visibility: MessageVisibility;
    channel?: MessageChannel;
    senderUserId?: Types.ObjectId;
    senderCustomerId?: Types.ObjectId;
    senderEmail?: string;
    recipientEmails: string[];
    ccEmails: string[];
    bccEmails: string[];
    subject?: string;
    bodyText?: string;
    bodyHtml?: string;
    attachmentIds: Types.ObjectId[];
    mentionedUserIds: Types.ObjectId[];
    externalMessageId?: string;
    externalThreadId?: string;
    replyToMessageId?: Types.ObjectId;
    deliveryStatus: DeliveryStatus;
    isDeleted: boolean;
    createdBy?: Types.ObjectId;
    updatedBy?: Types.ObjectId;
    createdAt: Date;
    updatedAt: Date;
}

const ticketMessageSchema = new Schema<ITicketMessage>(
    {
        ...baseFields,
        ticketId:    { type: Schema.Types.ObjectId, ref: "Ticket", required: true, index: true },
        messageType: { type: String, enum: ["CUSTOMER_MESSAGE","AGENT_REPLY","PRIVATE_NOTE","FORWARDED_MESSAGE","SYSTEM_MESSAGE"], required: true },
        visibility:  { type: String, enum: ["PUBLIC","INTERNAL"], required: true },
        channel:     { type: String, enum: ["PORTAL","EMAIL","PHONE","CHAT","API","SYSTEM"] },
        senderUserId:     { type: Schema.Types.ObjectId, ref: "User" },
        senderCustomerId: { type: Schema.Types.ObjectId, ref: "Customer" },
        senderEmail:      { type: String },
        recipientEmails:  { type: [String], default: [] },
        ccEmails:         { type: [String], default: [] },
        bccEmails:        { type: [String], default: [] },
        subject:   { type: String },
        bodyText:  { type: String },
        bodyHtml:  { type: String },
        attachmentIds:    [{ type: Schema.Types.ObjectId, ref: "Attachment" }],
        mentionedUserIds: [{ type: Schema.Types.ObjectId, ref: "User" }],
        externalMessageId: { type: String },
        externalThreadId:  { type: String },
        replyToMessageId:  { type: Schema.Types.ObjectId, ref: "TicketMessage" },
        deliveryStatus: { type: String, enum: ["DRAFT","QUEUED","SENT","DELIVERED","FAILED"], default: "SENT" },
    },
    baseSchemaOptions,
);

ticketMessageSchema.index({ tenantId: 1, ticketId: 1, createdAt: 1 });
ticketMessageSchema.index({ tenantId: 1, externalMessageId: 1 });

export const TicketMessageModel = model<ITicketMessage>("TicketMessage", ticketMessageSchema);
export default TicketMessageModel;
