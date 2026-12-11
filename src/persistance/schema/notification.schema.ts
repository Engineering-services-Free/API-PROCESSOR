import { Schema } from "mongoose";
import type { CareerApplicationNotification } from "../typings/notification.typings.js";

export const careerApplicationNotificationSchema =
  new Schema<CareerApplicationNotification>(
    {
      applicationId: {
        type: Schema.Types.ObjectId,
        ref: "CareerApply",
        required: true,
        unique: true,
      },
      applicantName: {
        type: String,
        required: true,
        trim: true,
      },
      jobTitle: {
        type: String,
        required: true,
        trim: true,
      },
      readAt: {
        type: Date,
        default: null,
      },
      clearedAt: {
        type: Date,
        default: null,
      },
    },
    {
      timestamps: { createdAt: true, updatedAt: false },
      versionKey: false,
    },
  );

careerApplicationNotificationSchema.index({ createdAt: -1 });
careerApplicationNotificationSchema.index({ readAt: 1, createdAt: -1 });
