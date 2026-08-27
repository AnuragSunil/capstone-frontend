import { Schema, model, Document } from "mongoose";

export type ReplyVisibility = "PUBLIC" | "PRIVATE";
export type AuthorType = "AGENT" | "CUSTOMER";

export interface IReply extends Document {
    ticketId: string;

    authorId: string;

    authorType: AuthorType;

    visibility: ReplyVisibility;

    message: string;

    attachments: string[];

    mentions: string[];

    isEdited: boolean;

    editedAt?: Date;

    createdAt: Date;

    updatedAt: Date;
}

const replySchema = new Schema<IReply>(
    {
        ticketId: {
            type: String,
            required: true,
            trim: true,
        },

        authorId: {
            type: String,
            required: true,
            trim: true,
        },

        authorType: {
            type: String,
            enum: ["AGENT", "CUSTOMER"],
            required: true,
        },

        visibility: {
            type: String,
            enum: ["PUBLIC", "PRIVATE"],
            required: true,
        },

        message: {
            type: String,
            required: true,
            trim: true,
        },

        attachments: {
            type: [String],
            default: [],
        },

        mentions: {
            type: [String],
            default: [],
        },

        isEdited: {
            type: Boolean,
            default: false,
        },

        editedAt: {
            type: Date,
        },
    },
    {
        timestamps: true,
    }
);

const Reply = model<IReply>("Reply", replySchema);

export default Reply;