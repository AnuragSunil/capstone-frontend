import { Schema, model, Document, Types } from "mongoose";

export type DraftMode = "REPLY" | "PRIVATE_NOTE";

export interface ITicketDraft extends Document {
    tenantId: Types.ObjectId;
    ticketId: Types.ObjectId;
    userId: Types.ObjectId;
    mode: DraftMode;
    bodyText?: string;
    bodyHtml?: string;
    attachmentIds: Types.ObjectId[];
    updatedAt: Date;
}

const ticketDraftSchema = new Schema<ITicketDraft>(
    {
        tenantId: { type: Schema.Types.ObjectId, ref: "Tenant", required: true, index: true },
        ticketId: { type: Schema.Types.ObjectId, ref: "Ticket", required: true },
        userId:   { type: Schema.Types.ObjectId, ref: "User",   required: true },
        mode: { type: String, enum: ["REPLY","PRIVATE_NOTE"], required: true },
        bodyText: { type: String },
        bodyHtml: { type: String },
        attachmentIds: [{ type: Schema.Types.ObjectId, ref: "Attachment" }],
    },
    { timestamps: { createdAt: false, updatedAt: true } },
);

ticketDraftSchema.index({ tenantId: 1, ticketId: 1, userId: 1 }, { unique: true });

export const TicketDraftModel = model<ITicketDraft>("TicketDraft", ticketDraftSchema);
export default TicketDraftModel;
