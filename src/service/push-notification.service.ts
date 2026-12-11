import * as webpush from "web-push";

import { ApplicationError } from "../common/errors/application.error.js";
import type { PushSubscriptionInput } from "../common/validators/push-subscription.validator.js";
import {
  PushSubscriptionDao,
  pushSubscriptionDao,
} from "../daos/push-subscription.dao.js";

type PushSubscriptionDaoPort = Pick<
  PushSubscriptionDao,
  "upsert" | "findAll" | "removeForAdmin" | "removeByEndpoint"
>;

interface VapidConfiguration {
  publicKey: string;
  privateKey: string;
  subject: string;
}

function getPushStatusCode(error: unknown): number | undefined {
  if (
    typeof error === "object" &&
    error !== null &&
    "statusCode" in error &&
    typeof error.statusCode === "number"
  ) {
    return error.statusCode;
  }
}

export class PushNotificationService {
  constructor(
    private readonly dao: PushSubscriptionDaoPort = pushSubscriptionDao,
  ) {}

  public getPublicKey(): string {
    return this.getVapidConfiguration().publicKey;
  }

  public async saveSubscription(
    adminUserId: string,
    subscription: PushSubscriptionInput,
  ): Promise<void> {
    await this.dao.upsert(adminUserId, subscription);
  }

  public async removeSubscription(
    adminUserId: string,
    endpoint: string,
  ): Promise<void> {
    await this.dao.removeForAdmin(adminUserId, endpoint);
  }

  public async notifyNewCareerApplication(
    applicationId: string,
  ): Promise<void> {
    const subscriptions = await this.dao.findAll();
    if (subscriptions.length === 0) {
      return;
    }

    const vapid = this.getVapidConfiguration();
    webpush.setVapidDetails(
      vapid.subject,
      vapid.publicKey,
      vapid.privateKey,
    );

    const payload = JSON.stringify({
      title: "New career application",
      body: "A new application is ready for review in the Admin Panel.",
      url: "/applicants",
      tag: `career-application-${applicationId}`,
    });
    let failedDeliveries = 0;

    for (const subscription of subscriptions) {
      if (
        subscription.expirationTime !== null &&
        subscription.expirationTime <= Date.now()
      ) {
        await this.dao.removeByEndpoint(subscription.endpoint);
        continue;
      }

      try {
        await webpush.sendNotification(
          {
            endpoint: subscription.endpoint,
            expirationTime: subscription.expirationTime,
            keys: subscription.keys,
          },
          payload,
          { TTL: 3600, urgency: "high" },
        );
      } catch (error) {
        const statusCode = getPushStatusCode(error);
        if (statusCode === 404 || statusCode === 410) {
          await this.dao.removeByEndpoint(subscription.endpoint);
          continue;
        }

        failedDeliveries += 1;
      }
    }

    if (failedDeliveries > 0) {
      throw new Error(
        `Web Push delivery failed for ${failedDeliveries} subscription(s).`,
      );
    }
  }

  private getVapidConfiguration(): VapidConfiguration {
    const publicKey = process.env.WEB_PUSH_VAPID_PUBLIC_KEY;
    const privateKey = process.env.WEB_PUSH_VAPID_PRIVATE_KEY;
    const subject = process.env.WEB_PUSH_VAPID_SUBJECT;

    if (!publicKey || !privateKey || !subject) {
      throw new ApplicationError(
        "Web Push is not configured on the server",
        503,
        "PUSH_NOT_CONFIGURED",
      );
    }

    return { publicKey, privateKey, subject };
  }
}

export const pushNotificationService = new PushNotificationService();
