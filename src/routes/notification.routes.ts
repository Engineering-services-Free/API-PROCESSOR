import { Router } from "express";
import { authenticate } from "../common/middleware/auth.middleware.js";
import { authorize } from "../common/middleware/authorization.middleware.js";
import { notificationController } from "../controller/notification.controller.js";

const router = Router();
const adminOnly = [authenticate, authorize("admin")];

router.get("/push/public-key", ...adminOnly, (req, res, next) =>
  notificationController.getPushPublicKey(req, res, next),
);

router.post("/push/subscription", ...adminOnly, (req, res, next) =>
  notificationController.savePushSubscription(req, res, next),
);

router.delete("/push/subscription", ...adminOnly, (req, res, next) =>
  notificationController.removePushSubscription(req, res, next),
);

router.get("/", ...adminOnly, (req, res, next) =>
  notificationController.getNotifications(req, res, next),
);

router.patch("/clear-all", ...adminOnly, (req, res, next) =>
  notificationController.clearAllNotifications(req, res, next),
);

router.patch("/:id/clear", ...adminOnly, (req, res, next) =>
  notificationController.clearNotification(req, res, next),
);

router.patch("/:id/read", ...adminOnly, (req, res, next) =>
  notificationController.markNotificationRead(req, res, next),
);

export default router;
