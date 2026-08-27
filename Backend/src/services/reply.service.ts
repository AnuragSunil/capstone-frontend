import Reply, { IReply } from "../models/reply.model";
import activityService from "./activity.service";

import {
  CreateReplyDto,
  UpdateReplyDto,
} from "../types/reply.types";

class ReplyService {

  /**
   * Public Reply
   */
  async createPublicReply(
    ticketId: string,
    replyData: CreateReplyDto
  ): Promise<IReply> {

    const reply = await Reply.create({
      ticketId,
      ...replyData,
      visibility: "PUBLIC",
    });

    await activityService.createActivity({
      ticketId: reply.ticketId,
      actorId: reply.authorId,
      actorType: reply.authorType,
      activityType: "REPLY_ADDED",
      description: "Public reply added",
      metadata: {
        replyId: reply._id,
      },
    });

    return reply;
  }

  /**
   * Private Note
   */
  async createPrivateNote(
    ticketId: string,
    replyData: CreateReplyDto
  ): Promise<IReply> {

    const note = await Reply.create({
      ticketId,
      ...replyData,
      visibility: "PRIVATE",
    });

    await activityService.createActivity({
      ticketId: note.ticketId,
      actorId: note.authorId,
      actorType: note.authorType,
      activityType: "PRIVATE_NOTE_ADDED",
      description: "Private note added",
      metadata: {
        replyId: note._id,
      },
    });

    return note;
  }

  async getPublicReplies(
    ticketId: string
  ): Promise<IReply[]> {

    return Reply.find({
      ticketId,
      visibility: "PUBLIC",
    }).sort({
      createdAt: 1,
    });
  }

  async getPrivateNotes(
    ticketId: string
  ): Promise<IReply[]> {

    return Reply.find({
      ticketId,
      visibility: "PRIVATE",
    }).sort({
      createdAt: 1,
    });
  }

  async updateReply(
    replyId: string,
    updateData: UpdateReplyDto
  ): Promise<IReply | null> {

    const reply = await Reply.findByIdAndUpdate(
      replyId,
      {
        ...updateData,
        isEdited: true,
        editedAt: new Date(),
      },
      {
        new: true,
      }
    );

    if (!reply) {
      return null;
    }

    await activityService.createActivity({
      ticketId: reply.ticketId,
      actorId: reply.authorId,
      actorType: reply.authorType,
      activityType: "REPLY_UPDATED",
      description: "Reply updated",
      metadata: {
        replyId: reply._id,
      },
    });

    return reply;
  }

  async deleteReply(
    replyId: string
  ): Promise<IReply | null> {

    const reply = await Reply.findByIdAndDelete(replyId);

    if (!reply) {
      return null;
    }

    await activityService.createActivity({
      ticketId: reply.ticketId,
      actorId: reply.authorId,
      actorType: reply.authorType,
      activityType: "REPLY_DELETED",
      description: "Reply deleted",
      metadata: {
        replyId: reply._id,
      },
    });

    return reply;
  }
}

export default new ReplyService();