import { model, type Model } from "mongoose";
import { adminPushSubscriptionSchema } from "../schema/push-subscription.schema.js";
import type { AdminPushSubscription } from "../typings/push-subscription.typings.js";

export const AdminPushSubscriptionModel: Model<AdminPushSubscription> =
  model<AdminPushSubscription>(
    "AdminPushSubscription",
    adminPushSubscriptionSchema,
  );
