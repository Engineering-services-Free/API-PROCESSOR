import type { NextFunction, Request, Response } from "express";
import { ApplicationError } from "../common/errors/application.error.js";
import type { AuthenticatedRequest } from "../common/middleware/auth.middleware.js";
import {
  pushSubscriptionSchema,
  removePushSubscriptionSchema,
} from "../common/validators/push-subscription.validator.js";
import { notificationService } from "../service/notification.service.js";
import { pushNotificationService } from "../service/push-notification.service.js";

export class NotificationController {
  public getPushPublicKey(
    _req: Request,
    res: Response,
    next: NextFunction,
  ): void {
    try {
      res.status(200).json({
        success: true,
        data: { publicKey: pushNotificationService.getPublicKey() },
      });
    } catch (error) {
      next(error);
    }
  }

  public async savePushSubscription(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const adminUserId = req.user?.id;
      if (!adminUserId) {
        throw new ApplicationError(
          "Authentication is required",
          401,
          "UNAUTHORIZED",
        );
      }

      const subscription = pushSubscriptionSchema.parse(req.body);
      await pushNotificationService.saveSubscription(adminUserId, subscription);
      res.status(201).json({
        success: true,
        data: { subscribed: true },
      });
    } catch (error) {
      next(error);
    }
  }

  public async removePushSubscription(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const adminUserId = req.user?.id;
      if (!adminUserId) {
        throw new ApplicationError(
          "Authentication is required",
          401,
          "UNAUTHORIZED",
        );
      }

      const { endpoint } = removePushSubscriptionSchema.parse(req.body);
      await pushNotificationService.removeSubscription(adminUserId, endpoint);
      res.status(200).json({
        success: true,
        data: { unsubscribed: true },
      });
    } catch (error) {
      next(error);
    }
  }

  public async getNotifications(
    _req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const result = await notificationService.getNotifications();
      res.status(200).json({
        success: true,
        data: result.notifications,
        unreadCount: result.unreadCount,
      });
    } catch (error) {
      next(error);
    }
  }

  public async markNotificationRead(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { id } = req.params;
      if (typeof id !== "string") {
        throw new ApplicationError("Invalid resource ID", 400, "INVALID_ID");
      }

      const notification = await notificationService.markNotificationRead(id);
      res.status(200).json({ success: true, data: notification });
    } catch (error) {
      next(error);
    }
  }

  public async clearNotification(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { id } = req.params;
      if (typeof id !== "string") {
        throw new ApplicationError("Invalid resource ID", 400, "INVALID_ID");
      }

      await notificationService.clearNotification(id);
      res.status(200).json({ success: true, data: { cleared: true } });
    } catch (error) {
      next(error);
    }
  }

  public async clearAllNotifications(
    _req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const clearedCount = await notificationService.clearAllNotifications();
      res.status(200).json({
        success: true,
        data: { clearedCount },
      });
    } catch (error) {
      next(error);
    }
  }
}

export const notificationController = new NotificationController();
