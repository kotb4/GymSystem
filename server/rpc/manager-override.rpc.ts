import * as managerOverrideService from "../../src/core/services/manager-override.service";
import { a, defineService, type Fn } from "./helpers";

export const managerOverride = defineService({
  verify: a(managerOverrideService.verifyManagerOverride as Fn),
  setPin: a(managerOverrideService.setManagerOverridePin as Fn),
  // Was p() (no login); only the override modal (logged-in staff) needs it.
  hasPin: a(managerOverrideService.hasManagerOverridePin as Fn),
});
