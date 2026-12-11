import { Schema } from "mongoose";
import type { AdminPushSubscription } from "../typings/push-subscription.typings.js";

const pushSubscriptionKeysSchema = new Schema(
  {
    p256dh: { type: String, required: true },
    auth: { type: String, required: true },
  },
  { _id: false },
);

export const adminPushSubscriptionSchema = new Schema<AdminPushSubscription>(
  {
    adminUserId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    endpoint: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      maxlength: 2048,
    },
    expirationTime: {
      type: Number,
      default: null,
    },
    keys: {
      type: pushSubscriptionKeysSchema,
      required: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

adminPushSubscriptionSchema.index({ adminUserId: 1, updatedAt: -1 });
