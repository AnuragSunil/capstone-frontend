export interface CreateReplyDto {

  authorId: string;

  authorType: "AGENT" | "CUSTOMER";

  message: string;

  attachments?: string[];

  mentions?: string[];

}

export interface UpdateReplyDto {

  message?: string;

  attachments?: string[];

  mentions?: string[];

}