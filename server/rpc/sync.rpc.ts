import * as syncService from "../../src/core/services/sync.service";
import { requirePermission, type ServiceActor } from "../../src/core/permissions";
import type { Db } from "../../src/db/engine";
import { a, defineService, type Fn } from "./helpers";

export const sync = defineService({
  getConfig: a(syncService.getBranchConfig as Fn),
  updateConfig: a(syncService.updateBranchConfig as Fn),
  // getStatus stays authenticated-only (no permission): the layout sync
  // indicator is shown to every staff role and it carries no secret/financials.
  getStatus: a(syncService.getSyncStatus as Fn),
  triggerSync: a(syncService.performSyncCycle as Fn),
  testConnection: a(syncService.testRemoteConnection as Fn),
  // Per-branch member/subscription/payment totals: was callable by any
  // logged-in role (e.g. trainer) with no permission check in the service.
  listBranches: a(((db: Db, actor: ServiceActor) => {
    requirePermission(actor, "settings.view");
    return syncService.listRegisteredBranches(db);
  }) as Fn),
});
