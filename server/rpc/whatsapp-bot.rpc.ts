import * as whatsappBotService from "../../src/core/services/whatsapp-bot.service";
import { requirePermission, type ServiceActor } from "../../src/core/permissions";
import type { Db } from "../../src/db/engine";
import { a, defineService, type Fn } from "./helpers";

export const whatsappBot = defineService({
  getConfig: a(whatsappBotService.getWhatsAppBotConfig as Fn),
  saveConfig: a(whatsappBotService.saveWhatsAppBotConfig as Fn),
  simulate: a(whatsappBotService.simulateWhatsAppBot as Fn),
  listHandovers: a(whatsappBotService.listBotHandovers as Fn),
  resolveHandover: a(whatsappBotService.resolveBotHandover as Fn),
  countPendingHandovers: a(((db: Db, actor: ServiceActor) => {
    requirePermission(actor, "messages.view");
    return whatsappBotService.countPendingBotHandovers(db);
  }) as Fn),
});
