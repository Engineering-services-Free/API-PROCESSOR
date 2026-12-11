import { toObjectId } from "../common/database/object-id.js";
import { CareerApplicationNotificationModel } from "../persistance/model";
import type { CareerApplicationNotification } from "../persistance/typings/notification.typings.js";

export class NotificationDao {
  public async findRecent(limit: number): Promise<CareerApplicationNotification[]> {
    return CareerApplicationNotificationModel.find({ clearedAt: null })
      .sort({ createdAt: -1, _id: -1 })
      .limit(limit)
      .lean<CareerApplicationNotification[]>()
      .exec();
  }

  public async countUnread(): Promise<number> {
    return CareerApplicationNotificationModel.countDocuments({
      readAt: null,
      clearedAt: null,
    }).exec();
  }

  public async markRead(
    id: string,
  ): Promise<CareerApplicationNotification | null> {
    const notificationId = toObjectId(id);
    await CareerApplicationNotificationModel.updateOne(
      { _id: notificationId, readAt: null },
      { $set: { readAt: new Date() } },
    ).exec();

    return CareerApplicationNotificationModel.findById(notificationId)
      .lean<CareerApplicationNotification>()
      .exec();
  }

  public async clear(id: string): Promise<boolean> {
    const result = await CareerApplicationNotificationModel.updateOne(
      { _id: toObjectId(id), clearedAt: null },
      { $set: { clearedAt: new Date() } },
    ).exec();
    return result.matchedCount > 0;
  }

  public async clearAll(): Promise<number> {
    const result = await CareerApplicationNotificationModel.updateMany(
      { clearedAt: null },
      { $set: { clearedAt: new Date() } },
    ).exec();
    return result.modifiedCount;
  }
}

export const notificationDao = new NotificationDao();
