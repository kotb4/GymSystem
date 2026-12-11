import * as cardsService from "../../src/core/services/cards.service";
import * as cardDeliveryService from "../../src/core/services/card-delivery.service";
import { requirePermission, type ServiceActor } from "../../src/core/permissions";
import type { Db } from "../../src/db/engine";
import { a, defineService, type Fn } from "./helpers";

export const cards = defineService({
  getCardStats: a(cardsService.getCardStats as Fn),
  autoGenerateCards: a(cardsService.autoGenerateCards as Fn),
  // Was p() (no login): leaked the next sequential card barcode.
  nextBarcodePreview: a(((db: Db, actor: ServiceActor) => {
    requirePermission(actor, "cards.view");
    return cardsService.nextBarcodePreview(db);
  }) as Fn),
  registerCard: a(cardsService.registerCard as Fn),
  assignCardByBarcode: a(cardsService.assignCardByBarcode as Fn),
  unassignCard: a(cardsService.unassignCard as Fn),
  reportCardLost: a(cardsService.reportCardLost as Fn),
  setCardBlocked: a(cardsService.setCardBlocked as Fn),
  listCards: a(cardsService.listCards as Fn),
  listMemberCards: a(cardsService.listMemberCards as Fn),
  registerCardsBulk: a(cardsService.registerCardsBulk as Fn),
  deleteCard: a(cardsService.deleteCard as Fn),
  createVirtualCard: a(cardsService.createVirtualCard as Fn),
  queueCardDelivery: a(cardDeliveryService.queueCardDelivery as Fn),
  sendPendingCardDeliveries: a(cardDeliveryService.sendPendingCardDeliveries as Fn),
  listCardDeliveries: a(cardDeliveryService.listCardDeliveries as Fn),
  countPendingCardDeliveries: a(cardDeliveryService.countPendingCardDeliveries as Fn),
});
