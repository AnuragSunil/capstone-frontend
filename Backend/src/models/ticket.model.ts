import { Schema, model, Document, Types } from "mongoose";
import { baseFields, baseSchemaOptions } from "../shared/base-fields";

export type TicketStatus = "OPEN" | "IN_PROGRESS" | "PENDING_CUSTOMER" | "RESOLVED" | "CLOSED";
export type TicketPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";
export type TicketChannel = "PORTAL" | "EMAIL" | "PHONE" | "CHAT" | "API";

export interface ITicketSLA {
    policyId?: Types.ObjectId;
    firstResponseDue?: Date;
    resolutionDue?: Date;
    firstResponseBreached: boolean;
    resolutionBreached: boolean;
}

export interface ICustomField {
    key: string;
    value: unknown;
}

export interface ITicket extends Document {
    tenantId: Types.ObjectId;
    subject: string;
    status: TicketStatus;
    priority: TicketPriority;
    channel: TicketChannel;
    customerId?: Types.ObjectId;
    assigneeId?: Types.ObjectId;
    teamId?: Types.ObjectId;
    categoryId?: Types.ObjectId;
    tags: string[];
    sla: ITicketSLA;
    customFields: ICustomField[];
    isDeleted: boolean;
    createdBy?: Types.ObjectId;
    updatedBy?: Types.ObjectId;
    createdAt: Date;
    updatedAt: Date;
}

const ticketSchema = new Schema<ITicket>(
    {
        ...baseFields,
        subject:   { type: String, required: true, trim: true },
        status:    { type: String, enum: ["OPEN","IN_PROGRESS","PENDING_CUSTOMER","RESOLVED","CLOSED"], default: "OPEN" },
        priority:  { type: String, enum: ["LOW","MEDIUM","HIGH","URGENT"], default: "MEDIUM" },
        channel:   { type: String, enum: ["PORTAL","EMAIL","PHONE","CHAT","API"], default: "PORTAL" },
        customerId:  { type: Schema.Types.ObjectId, ref: "Customer" },
        assigneeId:  { type: Schema.Types.ObjectId, ref: "User" },
        teamId:      { type: Schema.Types.ObjectId, ref: "Team" },
        categoryId:  { type: Schema.Types.ObjectId, ref: "Category" },
        tags: { type: [String], default: [] },
        sla: {
            policyId:              { type: Schema.Types.ObjectId, ref: "SLAPolicy" },
            firstResponseDue:      { type: Date },
            resolutionDue:         { type: Date },
            firstResponseBreached: { type: Boolean, default: false },
            resolutionBreached:    { type: Boolean, default: false },
        },
        customFields: [{ key: { type: String }, value: { type: Schema.Types.Mixed } }],
    },
    baseSchemaOptions,
);

ticketSchema.index({ tenantId: 1, status: 1 });
ticketSchema.index({ tenantId: 1, assigneeId: 1 });
ticketSchema.index({ tenantId: 1, customerId: 1 });
ticketSchema.index({ tenantId: 1, createdAt: -1 });

export const TicketModel = model<ITicket>("Ticket", ticketSchema);
export default TicketModel;
