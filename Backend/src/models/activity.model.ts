import { Schema, model, Document } from "mongoose";

export type ActivityType =
    | "REPLY_ADDED"
    | "REPLY_UPDATED"
    | "REPLY_DELETED"
    | "PRIVATE_NOTE_ADDED"
    | "ATTACHMENT_UPLOADED"
    | "STATUS_CHANGED"
    | "ASSIGNMENT_CHANGED"
    | "SLA_UPDATED";

export type ActorType = "AGENT" | "CUSTOMER" | "SYSTEM";

export interface IActivity extends Document {
    ticketId: string;
    actorId: string;
    actorType: ActorType;

    activityType: ActivityType;

    description: string;

    metadata?: Record<string, unknown>;

    createdAt: Date;
    updatedAt: Date;
}

const activitySchema = new Schema<IActivity>(
    {
        ticketId: {
            type: String,
            required: true,
            trim: true,
        },

        actorId: {
            type: String,
            required: true,
            trim: true,
        },

        actorType: {
            type: String,
            enum: ["AGENT", "CUSTOMER", "SYSTEM"],
            required: true,
        },

        activityType: {
            type: String,
            enum: [
                "REPLY_ADDED",
                "REPLY_UPDATED",
                "REPLY_DELETED",
                "PRIVATE_NOTE_ADDED",
                "ATTACHMENT_UPLOADED",
                "STATUS_CHANGED",
                "ASSIGNMENT_CHANGED",
                "SLA_UPDATED",
            ],
            required: true,
        },

        description: {
            type: String,
            required: true,
            trim: true,
        },

        metadata: {
            type: Schema.Types.Mixed,
            default: {},
        },
    },
    {
        timestamps: true,
    }
);

const Activity = model<IActivity>(
    "Activity",
    activitySchema
);

export default Activity;