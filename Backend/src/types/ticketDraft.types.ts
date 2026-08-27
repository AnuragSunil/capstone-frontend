import { DraftMode } from "../models/ticketDraft.model";

export interface UpsertDraftDto {
    tenantId: string;
    userId: string;
    mode: DraftMode;
    bodyText?: string;
    bodyHtml?: string;
    attachmentIds?: string[];
}
