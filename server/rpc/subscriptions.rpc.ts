import * as subscriptionsService from "../../src/core/services/subscriptions.service";
import { requirePermission, type ServiceActor } from "../../src/core/permissions";
import type { Db } from "../../src/db/engine";
import { a, defineService, type Fn } from "./helpers";

export const subscriptions = defineService({
  createSubscription: a(subscriptionsService.createSubscription as Fn),
  updateSubscription: a(subscriptionsService.updateSubscription as Fn),
  setSubscriptionStatus: a(subscriptionsService.setSubscriptionStatus as Fn),
  undoCancelSubscription: a(subscriptionsService.undoCancelSubscription as Fn),
  listMemberSubscriptions: a(subscriptionsService.listMemberSubscriptions as Fn),
  listSubscriptions: a(subscriptionsService.listSubscriptions as Fn),
  listExpiringSubscriptions: a(subscriptionsService.listExpiringSubscriptions as Fn),
  // Was p() (no login): leaked the active-subscription count.
  countActiveSubscriptions: a(((db: Db, actor: ServiceActor) => {
    requirePermission(actor, "subscriptions.view");
    return subscriptionsService.countActiveSubscriptions(db);
  }) as Fn),
  listSubscriptionFreezes: a(subscriptionsService.listSubscriptionFreezes as Fn),
  freezeSubscription: a(subscriptionsService.freezeSubscription as Fn),
  unfreezeSubscription: a(subscriptionsService.unfreezeSubscription as Fn),
  renewSubscription: a(subscriptionsService.renewSubscription as Fn),
  purgeSubscription: a(subscriptionsService.purgeSubscription as Fn),
  getSubscriptionStats: a(subscriptionsService.getSubscriptionStats as Fn),
});
