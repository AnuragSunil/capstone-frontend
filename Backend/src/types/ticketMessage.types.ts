import { MessageType, MessageVisibility, MessageChannel, DeliveryStatus } from "../models/ticketMessage.model";

export interface CreateTicketMessageDto {
    tenantId: string;
    messageType: MessageType;
    visibility: MessageVisibility;
    channel?: MessageChannel;
    senderUserId?: string;
    senderCustomerId?: string;
    senderEmail?: string;
    recipientEmails?: string[];
    ccEmails?: string[];
    bccEmails?: string[];
    subject?: string;
    bodyText?: string;
    bodyHtml?: string;
    attachmentIds?: string[];
    mentionedUserIds?: string[];
    externalMessageId?: string;
    externalThreadId?: string;
    replyToMessageId?: string;
    deliveryStatus?: DeliveryStatus;
}

export interface ListTicketMessagesDto {
    visibility?: MessageVisibility;
    messageType?: MessageType;
    page?: number;
    limit?: number;
}
