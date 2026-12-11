import { toObjectId } from "../common/database/object-id.js";
import { AdminPushSubscriptionModel } from "../persistance/model/index.js";
import type { AdminPushSubscription } from "../persistance/typings/push-subscription.typings.js";
import type { PushSubscriptionInput } from "../common/validators/push-subscription.validator.js";

export class PushSubscriptionDao {
  public async upsert(
    adminUserId: string,
    subscription: PushSubscriptionInput,
  ): Promise<void> {
    await AdminPushSubscriptionModel.findOneAndUpdate(
      { endpoint: subscription.endpoint },
      {
        $set: {
          adminUserId: toObjectId(adminUserId),
          endpoint: subscription.endpoint,
          expirationTime: subscription.expirationTime ?? null,
          keys: subscription.keys,
        },
      },
      {
        upsert: true,
        returnDocument: "after",
        runValidators: true,
        setDefaultsOnInsert: true,
      },
    ).exec();
  }

  public async findAll(): Promise<AdminPushSubscription[]> {
    return AdminPushSubscriptionModel.find()
      .lean<AdminPushSubscription[]>()
      .exec();
  }

  public async removeForAdmin(
    adminUserId: string,
    endpoint: string,
  ): Promise<void> {
    await AdminPushSubscriptionModel.deleteOne({
      adminUserId: toObjectId(adminUserId),
      endpoint,
    }).exec();
  }

  public async removeByEndpoint(endpoint: string): Promise<void> {
    await AdminPushSubscriptionModel.deleteOne({ endpoint }).exec();
  }
}

export const pushSubscriptionDao = new PushSubscriptionDao();
