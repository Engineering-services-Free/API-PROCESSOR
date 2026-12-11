import { ApplicationError } from "../common/errors/application.error.js";
import { NotificationDao, notificationDao } from "../daos/notification.dao.js";
import type { CareerApplicationNotification } from "../persistance/typings/notification.typings.js";

const RECENT_NOTIFICATION_LIMIT = 25;

type NotificationDaoPort = Pick<
  NotificationDao,
  "findRecent" | "countUnread" | "markRead" | "clear" | "clearAll"
>;

const serializeNotification = (notification: CareerApplicationNotification) => ({
  id: notification._id?.toString() ?? "",
  applicationId: notification.applicationId.toString(),
  applicantName: notification.applicantName,
  jobTitle: notification.jobTitle,
  readAt: notification.readAt?.toISOString() ?? null,
  createdAt: notification.createdAt.toISOString(),
});

export class NotificationService {
  constructor(private readonly dao: NotificationDaoPort = notificationDao) {}

  public async getNotifications() {
    const [notifications, unreadCount] = await Promise.all([
      this.dao.findRecent(RECENT_NOTIFICATION_LIMIT),
      this.dao.countUnread(),
    ]);

    return {
      notifications: notifications.map(serializeNotification),
      unreadCount,
    };
  }

  public async markNotificationRead(id: string) {
    const notification = await this.dao.markRead(id);
    if (!notification) {
      throw new ApplicationError(
        "Notification not found",
        404,
        "NOT_FOUND",
      );
    }

    return serializeNotification(notification);
  }

  public async clearNotification(id: string): Promise<void> {
    const cleared = await this.dao.clear(id);
    if (!cleared) {
      throw new ApplicationError(
        "Notification not found",
        404,
        "NOT_FOUND",
      );
    }
  }

  public async clearAllNotifications(): Promise<number> {
    return this.dao.clearAll();
  }
}

export const notificationService = new NotificationService();
