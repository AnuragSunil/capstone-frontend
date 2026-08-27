import { NotificationLevel } from "../models/ticketWatcher.model";

export interface AddWatcherDto {
    tenantId: string;
    userId: string;
    notificationLevel?: NotificationLevel;
}

export interface UpdateWatcherDto {
    notificationLevel: NotificationLevel;
}
