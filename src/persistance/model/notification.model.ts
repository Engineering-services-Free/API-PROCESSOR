import { type Model, model } from "mongoose";
import type { CareerApplicationNotification } from "../typings/notification.typings.js";
import { careerApplicationNotificationSchema } from "../schema/notification.schema.js";

export const CareerApplicationNotificationModel: Model<CareerApplicationNotification> =
  model<CareerApplicationNotification>(
    "CareerApplicationNotification",
    careerApplicationNotificationSchema,
  );
