import type { Types } from "mongoose";

export interface PushSubscriptionKeys {
  p256dh: string;
  auth: string;
}

export interface AdminPushSubscription {
  adminUserId: Types.ObjectId;
  endpoint: string;
  expirationTime: number | null;
  keys: PushSubscriptionKeys;
  createdAt: Date;
  updatedAt: Date;
}
