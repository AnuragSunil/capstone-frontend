import { ActivityType, ActorType } from "../models/activity.model";

export interface CreateActivityDto {
  ticketId: string;

  actorId: string;

  actorType: ActorType;

  activityType: ActivityType;

  description: string;

  metadata?: Record<string, unknown>;
}