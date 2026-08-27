import { Types } from "mongoose";
import { TicketWatcherModel, NotificationLevel } from "../models/ticketWatcher.model";

async function addWatcher(tenantId: string, ticketId: string, userId: string, notificationLevel: NotificationLevel = "ALL") {
    return TicketWatcherModel.findOneAndUpdate(
        {
            tenantId: new Types.ObjectId(tenantId),
            ticketId: new Types.ObjectId(ticketId),
            userId:   new Types.ObjectId(userId),
        },
        { $set: { notificationLevel } },
        { upsert: true, new: true },
    ).lean();
}

async function listWatchers(tenantId: string, ticketId: string) {
    return TicketWatcherModel.find({
        tenantId: new Types.ObjectId(tenantId),
        ticketId: new Types.ObjectId(ticketId),
    }).sort({ createdAt: -1 }).lean();
}

async function updateWatcher(tenantId: string, ticketId: string, userId: string, notificationLevel: NotificationLevel) {
    return TicketWatcherModel.findOneAndUpdate(
        {
            tenantId: new Types.ObjectId(tenantId),
            ticketId: new Types.ObjectId(ticketId),
            userId:   new Types.ObjectId(userId),
        },
        { $set: { notificationLevel } },
        { new: true },
    ).lean();
}

async function removeWatcher(tenantId: string, ticketId: string, userId: string) {
    return TicketWatcherModel.findOneAndDelete({
        tenantId: new Types.ObjectId(tenantId),
        ticketId: new Types.ObjectId(ticketId),
        userId:   new Types.ObjectId(userId),
    });
}

const ticketWatcherService = { addWatcher, listWatchers, updateWatcher, removeWatcher };
export default ticketWatcherService;
