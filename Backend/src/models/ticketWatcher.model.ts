import { Schema, model, Document, Types } from "mongoose";

export type NotificationLevel = "ALL" | "MENTIONS_ONLY" | "NONE";

export interface ITicketWatcher extends Document {
    tenantId: Types.ObjectId;
    ticketId: Types.ObjectId;
    userId: Types.ObjectId;
    notificationLevel: NotificationLevel;
    createdAt: Date;
}

const ticketWatcherSchema = new Schema<ITicketWatcher>(
    {
        tenantId: { type: Schema.Types.ObjectId, ref: "Tenant", required: true, index: true },
        ticketId: { type: Schema.Types.ObjectId, ref: "Ticket", required: true },
        userId:   { type: Schema.Types.ObjectId, ref: "User",   required: true },
        notificationLevel: { type: String, enum: ["ALL","MENTIONS_ONLY","NONE"], default: "ALL" },
    },
    { timestamps: { createdAt: true, updatedAt: false } },
);

ticketWatcherSchema.index({ tenantId: 1, ticketId: 1, userId: 1 }, { unique: true });

export const TicketWatcherModel = model<ITicketWatcher>("TicketWatcher", ticketWatcherSchema);
export default TicketWatcherModel;
