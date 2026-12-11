import * as promoService from "../../src/core/services/promo.service";
import {
  requireAnyPermission,
  type ServiceActor,
} from "../../src/core/permissions";
import type { Db } from "../../src/db/engine";
import { a, defineService, type Fn } from "./helpers";

export const promo = defineService({
  createPromoCode: a(promoService.createPromoCode as Fn),
  listPromoCodes: a(promoService.listPromoCodes as Fn),
  // Validation had no permission check, so any logged-in role could probe
  // promo codes. Reception still needs it while selling, hence the any-of.
  validatePromoCode: a(((db: Db, actor: ServiceActor, input: unknown, spendMinor?: number) => {
    requireAnyPermission(actor, [
      "promo.view",
      "subscriptions.create",
      "store.sell",
      "payments.create",
    ]);
    return promoService.validatePromoCode(db, actor, input as never, spendMinor);
  }) as Fn),
  togglePromoCode: a(promoService.togglePromoCode as Fn),
});
