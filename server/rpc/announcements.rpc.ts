import * as announcementsService from "../../src/core/services/announcements.service";
import { requirePermission, type ServiceActor } from "../../src/core/permissions";
import type { Db } from "../../src/db/engine";
import { a, defineService, type Fn } from "./helpers";

export const announcements = defineService({
  create: a(announcementsService.createAnnouncement as Fn),
  update: a(announcementsService.updateAnnouncement as Fn),
  delete: a(announcementsService.deleteAnnouncement as Fn),
  // Internal staff announcements: were p() (callable without a login).
  getById: a(((db: Db, actor: ServiceActor, id: string) => {
    requirePermission(actor, "announcements.view");
    return announcementsService.getAnnouncementById(db, id);
  }) as Fn),
  listActive: a(((db: Db, actor: ServiceActor) => {
    requirePermission(actor, "announcements.view");
    return announcementsService.listActiveAnnouncements(db);
  }) as Fn),
  listAll: a(announcementsService.listAllAnnouncements as Fn),
});
