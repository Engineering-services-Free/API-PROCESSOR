import { z } from "zod";

const pushEndpointSchema = z
  .string()
  .url()
  .max(2048)
  .refine((value) => new URL(value).protocol === "https:", {
    message: "Push subscription endpoints must use HTTPS",
  });

export const pushSubscriptionSchema = z.strictObject({
  endpoint: pushEndpointSchema,
  expirationTime: z.number().int().positive().nullable().optional(),
  keys: z.strictObject({
    p256dh: z.string().min(1).max(256),
    auth: z.string().min(1).max(256),
  }),
});

export const removePushSubscriptionSchema = z.strictObject({
  endpoint: pushEndpointSchema,
});

export type PushSubscriptionInput = z.infer<typeof pushSubscriptionSchema>;
