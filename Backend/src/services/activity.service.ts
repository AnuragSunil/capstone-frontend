import Activity, { IActivity } from "../models/activity.model";
import { CreateActivityDto } from "../types/activity.types";

class ActivityService {
  /**
   * Create an activity
   */
  async createActivity(
    activityData: CreateActivityDto
  ): Promise<IActivity> {
    return Activity.create(activityData);
  }

  /**
   * Get activity timeline for a ticket
   */
  async getActivitiesByTicket(
    ticketId: string
  ): Promise<IActivity[]> {
    return Activity.find({ ticketId }).sort({
      createdAt: -1,
    });
  }
}

export default new ActivityService();