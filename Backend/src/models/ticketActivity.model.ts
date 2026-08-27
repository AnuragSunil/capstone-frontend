import { Schema, model, Document, Types } from "mongoose";

export type ActivityEventType =
    | "REPLY_ADDED" | "PRIVATE_NOTE_ADDED" | "REPLY_UPDATED" | "REPLY_DELETED"
    | "ATTACHMENT_UPLOADED" | "ATTACHMENT_VISIBILITY_CHANGED"
    | "STATUS_CHANGED" | "ASSIGNMENT_CHANGED" | "PRIORITY_CHANGED" | "FIELD_CHANGED"
    | "SLA_UPDATED" | "SLA_BREACHED" | "AUTOMATION_TRIGGERED"
    | "WATCHER_ADDED" | "WATCHER_REMOVED"
    | "TICKET_CREATED" | "TICKET_RESOLVED" | "TICKET_REOPENED";

export type ActivitySource = "USER" | "CUSTOMER" | "SYSTEM" | "AUTOMATION" | "INTEGRATION";

export interface IActivityChange { field: string; oldValue?: unknown; newValue?: unknown; }

export interface ITicketActivity extends Document {
    tenantId: Types.ObjectId;
    ticketId: Types.ObjectId;
    eventType: ActivityEventType;
    actorUserId?: Types.ObjectId;
    actorCustomerId?: Types.ObjectId;
    source?: ActivitySource;
    message?: string;
    changes: IActivityChange[];
    metadata?: Record<string, unknown>;
    correlationId?: string;
    createdAt: Date;
}

const ticketActivitySchema = new Schema<ITicketActivity>(
    {
        tenantId:  { type: Schema.Types.ObjectId, ref: "Tenant",   required: true, index: true },
        ticketId:  { type: Schema.Types.ObjectId, ref: "Ticket",   required: true, index: true },
        eventType: { type: String, required: true },
        actorUserId:     { type: Schema.Types.ObjectId, ref: "User" },
        actorCustomerId: { type: Schema.Types.ObjectId, ref: "Customer" },
        source: { type: String, enum: ["USER","CUSTOMER","SYSTEM","AUTOMATION","INTEGRATION"] },
        message: { type: String },
        changes: [{ field: { type: String }, oldValue: { type: Schema.Types.Mixed }, newValue: { type: Schema.Types.Mixed } }],
        metadata:      { type: Schema.Types.Mixed },
        correlationId: { type: String },
    },
    { timestamps: { createdAt: true, updatedAt: false } },
);

ticketActivitySchema.index({ tenantId: 1, ticketId: 1, createdAt: -1 });

export const TicketActivityModel = model<ITicketActivity>("TicketActivity", ticketActivitySchema);
export default TicketActivityModel;
