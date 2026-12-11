import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { buildActor, setup } from "@/core/services/auth.service";
import {
  createUser,
  listUsers,
  resetPassword,
  setUserActive,
  updateUser,
} from "@/core/services/users.service";
import {
  roleHasPermission,
  setDbGrants,
  type Permission,
  type RoleId,
  type ServiceActor,
} from "@/core/permissions";
import { createPlan, getPlan, updatePlan } from "@/core/services/plans.service";
import {
  createMember,
  getMember,
  listMembers,
  purgeMember,
  restoreMember,
  trashMember,
  updateMember,
} from "@/core/services/members.service";
import {
  createSubscription,
  freezeSubscription,
  listMemberSubscriptions,
  listSubscriptions,
  purgeSubscription,
  renewSubscription,
  setSubscriptionStatus,
} from "@/core/services/subscriptions.service";
import {
  getPaymentById,
  recordPayment,
  refundPayment,
  voidPayment,
} from "@/core/services/payments.service";
import {
  adjustStock,
  createProduct,
  createSale,
  getDailySalesReport,
  getProductSalesReport,
  getSale,
  getStockValue,
  getStoreStats,
  listProducts,
  listStockMovements,
  purgeProduct,
  returnStoreSale,
  updateProduct,
  voidStoreSale,
} from "@/core/services/store.service";
import {
  closeCashSession,
  deleteCashSession,
  openCashSession,
  withdrawByOwner,
} from "@/core/services/cash-session.service";
import {
  readAllSettings,
  updateSetting,
  writeSettingInternal,
} from "@/core/services/settings.service";
import { getBranchConfig } from "@/core/services/sync.service";
import { getPeriodReport } from "@/core/services/financial-report.service";
import {
  createEmployee,
  listEmployees,
  listSalaries,
  paySalary,
  purgeEmployee,
  recordSalary,
} from "@/core/services/employees.service";
import { createExpense, listExpenses } from "@/core/services/expenses.service";
import { listAuditLogs } from "@/core/services/audit.service";
import { collectDiagnostics, listBackupEntries } from "@/core/services/backup.service";
import {
  getRolePermissions,
  loadPermissionsCache,
  setRolePermissions,
} from "@/core/services/permissions.service";
import {
  listAttendanceForMember,
  listRecentCheckIns,
  recordCheckIn,
  recordCheckOut,
} from "@/core/services/attendance.service";
import {
  assignCardByBarcode,
  listCards,
  listMemberCards,
} from "@/core/services/cards.service";
import { todayKey } from "@/core/dates";
import { REGISTRY, RPC_PERMISSION_GUARDS } from "../server/rpc/registry";
import { importDatabaseBytes, readSnapshotBytes } from "../server/backups";
import type { Db } from "@/db/engine";
import { createTestDb } from "./helpers/test-db";

/**
 * Intensive permission matrix (path B): every role x sensitive operation,
 * department (men/women) isolation, reception daily work, trainer limits,
 * manager-vs-owner escalation, and the RPC registry layer incl. public p()
 * entries. Expected allow/deny follows ROLE_GRANTS in src/core/permissions.ts
 * plus the extra owner-only gates (owner withdrawal, snapshot download).
 *
 * Known holes are written as it.fails(...) asserting the DESIRED behaviour:
 * the suite stays green, the test reproduces the hole, and it will start
 * failing (demanding removal of .fails) once the hole is fixed.
 */

let db: Db;
let owner: ServiceActor;
let manager: ServiceActor;
let reception: ServiceActor;
let trainer: ServiceActor;
let menRecep: ServiceActor;
let womenRecep: ServiceActor;
let phoneSeq = 0;

const ALL: Record<RoleId, () => ServiceActor> = {
  owner: () => owner,
  manager: () => manager,
  reception: () => reception,
  trainer: () => trainer,
};

async function forbidden(fn: () => unknown): Promise<void> {
  let err: unknown = null;
  try {
    await fn();
  } catch (e) {
    err = e;
  }
  expect(err, "expected FORBIDDEN, call succeeded").toMatchObject({ code: "FORBIDDEN" });
}

function rpc(service: string, fn: string, actor: ServiceActor, ...args: unknown[]) {
  const exposed = REGISTRY[service][fn];
  expect(exposed, `${service}.${fn} not in REGISTRY`).toBeTruthy();
  expect(exposed.actor, `${service}.${fn} should be actor-aware a()`).toBe(true);
  return exposed.fn(...([db, actor, ...args] as never[]));
}

async function mkUser(
  username: string,
  roleId: RoleId,
  department?: "general" | "men" | "women",
): Promise<ServiceActor> {
  return buildActor(
    await createUser(db, owner, {
      username,
      password: "Pass@2026x",
      fullName: username,
      roleId,
      department,
    }),
  );
}

beforeEach(async () => {
  db = createTestDb();
  setDbGrants({});
  owner = buildActor(
    await setup(db, {
      gymName: "GymGate Test",
      ownerFullName: "المالك",
      username: "gymowner",
      password: "Owner@2026",
    }),
  );
  manager = await mkUser("gymmanager", "manager");
  reception = await mkUser("recep1", "reception");
  trainer = await mkUser("trainer1", "trainer");
  menRecep = await mkUser("menrecep", "reception", "men");
  womenRecep = await mkUser("womenrecep", "reception", "women");
});

afterEach(() => {
  setDbGrants({});
});

async function member(department: "men" | "women" | "general", name = `عضو ${department}`) {
  phoneSeq += 1;
  return createMember(db, owner, {
    fullName: `${name} ${phoneSeq}`,
    department,
    phone: `010${String(10_000_000 + phoneSeq)}`,
  });
}

/** Real data: plan, men+women members with active subs, product, payments, sale. */
async function seed() {
  const plan = await createPlan(db, owner, { name: "شهري", durationDays: 30, price: 300 });
  const men = await member("men");
  const women = await member("women");
  const menSub = await createSubscription(db, owner, { memberId: men.id, planId: plan.id });
  const womenSub = await createSubscription(db, owner, { memberId: women.id, planId: plan.id });
  const product = await createProduct(db, owner, {
    name: "بروتين",
    costMinor: 6_000,
    priceMinor: 10_000,
    stockQty: 50,
  });
  const menPay = await recordPayment(db, owner, {
    memberId: men.id,
    subscriptionId: menSub.id,
    baseAmountMinor: 30_000,
    paidAmountMinor: 30_000,
    methodCode: "cash",
  });
  const womenPay = await recordPayment(db, owner, {
    memberId: women.id,
    subscriptionId: womenSub.id,
    baseAmountMinor: 30_000,
    paidAmountMinor: 30_000,
    methodCode: "cash",
  });
  const sale = await createSale(db, owner, {
    items: [{ productId: product.id, qty: 2 }],
    methodCode: "cash",
    memberId: men.id,
  });
  return { plan, men, women, menSub, womenSub, product, menPay, womenPay, sale };
}

describe("ROLE_GRANTS matrix (static design)", () => {
  it("key sensitive permissions per role match the design table", () => {
    // [perm, manager, reception, trainer] — owner always true.
    const table: Array<[Permission, boolean, boolean, boolean]> = [
      ["plans.edit", true, false, false],
      ["store.products", true, false, false],
      ["store.profit", true, false, false],
      ["store.return", true, false, false],
      ["store.void_sale", true, false, false],
      ["members.delete", true, false, false],
      ["members.purge", true, false, false],
      ["subscriptions.cancel", true, false, false],
      ["subscriptions.purge", false, false, false],
      ["cash.open", true, true, false],
      ["cash.close", true, true, false],
      ["cash.purge", false, false, false],
      ["settings.view", true, false, false],
      ["settings.edit", true, false, false],
      ["users.view", true, false, false],
      ["users.manage", false, false, false],
      ["reports.view", true, false, false],
      ["salaries.view", true, false, false],
      ["salaries.manage", true, false, false],
      ["expenses.view", true, false, false],
      ["payments.discount", true, false, false],
      ["payments.refund", true, false, false],
      ["payments.void", true, false, false],
      ["backup.create", true, false, false],
      ["backup.restore", true, false, false],
      ["audit.view", true, false, false],
      ["members.view_all_departments", true, false, false],
      // reception daily work
      ["members.create", true, true, false],
      ["subscriptions.create", true, true, false],
      ["subscriptions.freeze", true, true, false],
      ["payments.create", true, true, false],
      ["checkin.create", true, true, false],
      ["store.sell", true, true, false],
      // trainer is read-mostly
      ["members.view", true, true, true],
      ["classes.view", true, true, true],
      ["assessments.view", true, false, true],
    ];
    for (const [perm, m, r, t] of table) {
      expect(roleHasPermission("owner", perm), `owner ${perm}`).toBe(true);
      expect(roleHasPermission("manager", perm), `manager ${perm}`).toBe(m);
      expect(roleHasPermission("reception", perm), `reception ${perm}`).toBe(r);
      expect(roleHasPermission("trainer", perm), `trainer ${perm}`).toBe(t);
    }
    void ALL;
  });
});

describe("prices: plans & products", () => {
  it("only owner/manager edit plan & product prices; denied edits change nothing", async () => {
    const { plan, product } = await seed();
    for (const actor of [reception, trainer]) {
      await forbidden(() => updatePlan(db, actor, plan.id, { price: 1 }));
      await forbidden(() => createPlan(db, actor, { name: "x", durationDays: 7, price: 1 }));
      await forbidden(() => updateProduct(db, actor, product.id, { priceMinor: 1 }));
      await forbidden(() =>
        createProduct(db, actor, { name: "x", costMinor: 1, priceMinor: 1 }),
      );
      await forbidden(() =>
        adjustStock(db, actor, { productId: product.id, delta: 5, movementType: "stock_in" } as never),
      );
      await forbidden(() => purgeProduct(db, actor, product.id));
    }
    expect(getPlan(db, owner, plan.id)?.price).toBe(300);
    expect(listProducts(db, owner).items[0].priceMinor).toBe(10_000);
    // manager + owner can
    await updatePlan(db, manager, plan.id, { price: 350 });
    expect(getPlan(db, owner, plan.id)?.price).toBe(350);
    await updateProduct(db, manager, product.id, { priceMinor: 11_000 });
    expect(listProducts(db, owner).items[0].priceMinor).toBe(11_000);
    // manager has no store.purge (owner-only purge family)
    await forbidden(() => purgeProduct(db, manager, product.id));
  });
});

describe("members: trash / restore / purge", () => {
  it("reception & trainer cannot trash or purge; manager can trash+restore+purge", async () => {
    const victim = await member("general", "ضحية");
    for (const actor of [reception, trainer]) {
      await forbidden(() => trashMember(db, actor, victim.id));
      await forbidden(() => purgeMember(db, actor, victim.id));
      await forbidden(() => restoreMember(db, actor, victim.id));
    }
    await trashMember(db, manager, victim.id);
    await restoreMember(db, manager, victim.id);
    await trashMember(db, manager, victim.id);
    await purgeMember(db, manager, victim.id);
    await expect(
      (async () => getMember(db, owner, victim.id))(),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("subscription/employee/cash purges are owner-only (manager denied)", async () => {
    const { menSub } = await seed();
    const emp = await createEmployee(db, owner, { fullName: "موظف", salaryBaseMinor: 100_000 });
    for (const actor of [manager, reception, trainer]) {
      await forbidden(() => purgeSubscription(db, actor, menSub.id));
      await forbidden(() => purgeEmployee(db, actor, emp.id));
      await forbidden(() => deleteCashSession(db, actor, "any-id"));
    }
  });
});

describe("cash box / shifts", () => {
  it("trainer cannot open; reception & manager open+close; owner withdrawal is owner-only", async () => {
    await forbidden(() => openCashSession(db, trainer, { openingBalanceMinor: 10_000 }));
    const s1 = await openCashSession(db, reception, { openingBalanceMinor: 10_000 });
    // with a session open, non-owners still cannot withdraw owner money
    for (const actor of [manager, reception, trainer]) {
      await forbidden(() => withdrawByOwner(db, actor, { amountMinor: 1_000 }));
    }
    const w = await withdrawByOwner(db, owner, { amountMinor: 1_000 });
    expect(w.amountMinor).toBe(1_000);
    await forbidden(() => closeCashSession(db, trainer, s1.id, 9_000));
    await closeCashSession(db, reception, s1.id, 9_000);
    const s2 = await openCashSession(db, manager, { openingBalanceMinor: 5_000 });
    await closeCashSession(db, manager, s2.id, 5_000);
  });
});

describe("settings & secrets", () => {
  it("reception/trainer read nothing; manager reads masked secrets; owner reads real", async () => {
    writeSettingInternal(db, "portal_token_secret", "PORTAL-SECRET-1");
    writeSettingInternal(db, "tunnel_token", "TUNNEL-SECRET-1");
    writeSettingInternal(db, "manager_override_pin", "PIN-HASH-1");
    for (const actor of [reception, trainer]) {
      await forbidden(() => readAllSettings(db, actor));
      await forbidden(() => updateSetting(db, actor, "gym_name", "مخترق"));
      await forbidden(() => getBranchConfig(db, actor));
    }
    const mgr = readAllSettings(db, manager);
    expect(mgr["portal_token_secret"]).toBe("********");
    expect(mgr["tunnel_token"]).toBe("********");
    expect(mgr["manager_override_pin"]).toBe("********");
    expect(getBranchConfig(db, manager).syncSecret).toBe("********");
    const own = readAllSettings(db, owner);
    expect(own["portal_token_secret"]).toBe("PORTAL-SECRET-1");
    expect(getBranchConfig(db, owner).syncSecret).not.toBe("********");
    // manager may edit ordinary settings (settings.edit by design)…
    await updateSetting(db, manager, "gym_name", "جيم المدير");
    expect(readAllSettings(db, owner)["gym_name"]).toBe("جيم المدير");
    // …but the portal secret / PIN are not editable keys at all
    await expect(updateSetting(db, manager, "portal_token_secret", "x")).rejects.toMatchObject({
      code: "VALIDATION",
    });
    await expect(updateSetting(db, manager, "manager_override_pin", "0000")).rejects.toMatchObject({
      code: "VALIDATION",
    });
    // NOTE (current behaviour): tunnel_token IS an editable key, so a manager
    // who cannot read it can still overwrite it. Documented, not asserted as desired.
    await updateSetting(db, manager, "tunnel_token", "manager-set-token");
    expect(readAllSettings(db, owner)["tunnel_token"]).toBe("manager-set-token");
  });
});

describe("users management & escalation", () => {
  it("no non-owner role manages users by default; listUsers leaks no hashes", async () => {
    for (const actor of [manager, reception, trainer]) {
      await forbidden(() =>
        createUser(db, actor, {
          username: `evil-${actor.roleId}`,
          password: "Pass@2026x",
          fullName: "شرير",
          roleId: "reception",
        }),
      );
      await forbidden(() => resetPassword(db, actor, reception.userId, "Hacked@2026"));
      await forbidden(() => updateUser(db, actor, reception.userId, { fullName: "x" }));
      await forbidden(() => setUserActive(db, actor, reception.userId, false));
    }
    // listUsers: manager (users.view) and reception (cash.open fallback) can
    // list staff for pickers, trainer cannot; nobody gets password hashes.
    expect(listUsers(db, manager).length).toBeGreaterThanOrEqual(6);
    const recepList = listUsers(db, reception);
    expect(JSON.stringify(recepList)).not.toMatch(/password|hash/i);
    await forbidden(() => listUsers(db, trainer));
  });

  it("manager cannot touch the owner account nor grant roles at/above his own", async () => {
    // permissions editor: manager has settings.edit but rank guard applies
    await forbidden(() => setRolePermissions(db, manager, "manager", ["users.manage"]));
    await forbidden(() => setRolePermissions(db, reception, "trainer", ["members.view"]));
    await forbidden(() => setRolePermissions(db, trainer, "trainer", ["members.view"]));
    expect(() => getRolePermissions(db, reception)).toThrow(
      expect.objectContaining({ code: "FORBIDDEN" }),
    );
    // owner role edit by manager is a silent no-op (owner stays absolute)
    setRolePermissions(db, manager, "owner", []);
    expect(roleHasPermission("owner", "users.manage")).toBe(true);
    // manager CAN arm a subordinate role — but the rank guard in users.service
    // still stops that subordinate from creating/promoting/resetting above rank.
    setRolePermissions(db, manager, "reception", ["users.manage", "members.view"]);
    await forbidden(() =>
      createUser(db, reception, {
        username: "fakeowner",
        password: "Pass@2026x",
        fullName: "مالك مزيف",
        roleId: "owner",
      }),
    );
    await forbidden(() =>
      createUser(db, reception, {
        username: "fakemanager",
        password: "Pass@2026x",
        fullName: "مدير مزيف",
        roleId: "manager",
      }),
    );
    await forbidden(() => resetPassword(db, reception, owner.userId, "Hacked@2026"));
    await forbidden(() => resetPassword(db, reception, manager.userId, "Hacked@2026"));
    await forbidden(() => updateUser(db, reception, owner.userId, { roleId: "trainer" }));
    await forbidden(() => setUserActive(db, reception, owner.userId, false));
    // subordinate management still works for the armed reception account
    const sub = await createUser(db, reception, {
      username: "subtrainer",
      password: "Pass@2026x",
      fullName: "مدرب تابع",
      roleId: "trainer",
    });
    expect(sub.roleId).toBe("trainer");
  });
});

describe("financial reports, store profit, salaries, expenses", () => {
  it("reports/profit/salaries/expenses are manager+owner only (reception stats are profit-masked)", async () => {
    const { sale } = await seed();
    const today = todayKey();
    const emp = await createEmployee(db, owner, {
      fullName: "موظف مرتبات",
      salaryType: "monthly",
      salaryBaseMinor: 300_000,
    });
    for (const actor of [reception, trainer]) {
      await forbidden(() => getPeriodReport(db, actor, today, today));
      await forbidden(() => getDailySalesReport(db, actor, { fromKey: today, toKey: today }));
      await forbidden(() => getProductSalesReport(db, actor, { fromKey: today, toKey: today }));
      await forbidden(() => getStockValue(db, actor));
      await forbidden(() => listEmployees(db, actor, {}));
      await forbidden(() => listSalaries(db, actor, {}));
      await forbidden(() =>
        recordSalary(db, actor, { employeeId: emp.id, periodMonth: today.slice(0, 7) }),
      );
      await forbidden(() => listExpenses(db, actor, {}));
      await forbidden(() =>
        createExpense(db, actor, { categoryId: "rent_utilities", amountMinor: 1_000, methodCode: "cash", name: "كهرباء" }),
      );
    }
    // trainer cannot even see store stats; reception sees revenue, not profit
    await forbidden(() => getStoreStats(db, trainer, { fromKey: today, toKey: today }));
    const recepStats = getStoreStats(db, reception, { fromKey: today, toKey: today });
    expect(recepStats.revenueMinor).toBe(sale.totalMinor);
    expect(recepStats.costMinor).toBeNull();
    expect(recepStats.grossProfitMinor).toBeNull();
    const mgrStats = getStoreStats(db, manager, { fromKey: today, toKey: today });
    expect(mgrStats.grossProfitMinor).toBe(20_000 - 12_000);
    // manager happy paths
    expect(getPeriodReport(db, manager, today, today).subscriptionsRevenueMinor).toBe(60_000);
    const salary = await recordSalary(db, manager, {
      employeeId: emp.id,
      periodMonth: today.slice(0, 7),
      methodCode: "cash",
    });
    await forbidden(() => paySalary(db, reception, salary.id));
    await paySalary(db, manager, salary.id);
    await createExpense(db, manager, {
      categoryId: "rent_utilities",
      amountMinor: 5_000,
      methodCode: "cash",
      name: "كهرباء",
    });
    expect(listExpenses(db, manager, {}).total).toBeGreaterThan(0);
  });
});

describe("payments: discount / refund / void", () => {
  it("reception & trainer cannot discount, refund or void; manager can", async () => {
    const { men, menSub, menPay, women, womenPay } = await seed();
    await forbidden(() =>
      recordPayment(db, reception, {
        memberId: men.id,
        baseAmountMinor: 10_000,
        discountKind: "percent",
        discountValue: 50,
        paidAmountMinor: 5_000,
        methodCode: "cash",
      }),
    );
    await forbidden(() =>
      recordPayment(db, trainer, {
        memberId: men.id,
        baseAmountMinor: 10_000,
        paidAmountMinor: 10_000,
        methodCode: "cash",
      }),
    );
    for (const actor of [reception, trainer]) {
      await forbidden(() => refundPayment(db, actor, menPay.id, 1_000));
      await forbidden(() => voidPayment(db, actor, menPay.id, "سبب"));
    }
    const discounted = await recordPayment(db, manager, {
      memberId: women.id,
      baseAmountMinor: 10_000,
      discountKind: "percent",
      discountValue: 50,
      paidAmountMinor: 5_000,
      methodCode: "cash",
    });
    expect(discounted.discountAmountMinor).toBe(5_000);
    const refunded = await refundPayment(db, manager, menPay.id, 5_000, "استرداد اختبار");
    expect(refunded.refundedAmountMinor).toBe(5_000);
    const voided = await voidPayment(db, manager, womenPay.id, "إلغاء اختبار");
    expect(voided.status).toBe("voided");
    void menSub;
  });
});

describe("store: return / void sale", () => {
  it("reception sells but cannot return or void; manager can; trainer cannot sell", async () => {
    const { product, sale } = await seed();
    const detail = getSale(db, owner, sale.id);
    for (const actor of [reception, trainer]) {
      await forbidden(() =>
        returnStoreSale(db, actor, { saleId: sale.id, lines: [{ saleItemId: detail.items[0].id, qty: 1 }] }),
      );
      await forbidden(() => voidStoreSale(db, actor, sale.id, "سبب"));
    }
    await forbidden(() =>
      createSale(db, trainer, { items: [{ productId: product.id, qty: 1 }], methodCode: "cash" }),
    );
    const ret = await returnStoreSale(db, manager, {
      saleId: sale.id,
      lines: [{ saleItemId: detail.items[0].id, qty: 1 }],
    });
    expect(ret.totalMinor).toBe(10_000);
    const sale2 = await createSale(db, reception, {
      items: [{ productId: product.id, qty: 1 }],
      methodCode: "cash",
    });
    await voidStoreSale(db, manager, sale2.id, "إلغاء مدير");
    expect(getSale(db, owner, sale2.id).status).toBe("voided");
  });
});

describe("backup / restore / audit / diagnostics", () => {
  it("reception & trainer are shut out; manager creates+restores but cannot download snapshots", async () => {
    for (const actor of [reception, trainer]) {
      await forbidden(() => listBackupEntries(db, actor));
      await forbidden(() => collectDiagnostics(db, actor));
      await forbidden(() => listAuditLogs(db, actor, {}));
      await forbidden(() => rpc("backup", "createPrePurgeSnapshot", actor));
      await forbidden(() => rpc("backup", "setPassword", actor, { password: "Backup@2026" }));
      await forbidden(() => rpc("backup", "clearEncryption", actor, {}));
      await forbidden(() =>
        importDatabaseBytes(actor, new Uint8Array(200).fill(7), { kind: "restore" }),
      );
    }
    expect(Array.isArray(listBackupEntries(db, manager))).toBe(true);
    expect(collectDiagnostics(db, manager)).toBeTruthy();
    expect(listAuditLogs(db, manager, {}).total).toBeGreaterThan(0);
    // Manager holds backup.restore, so restore passes the permission gate and
    // only fails on the garbage file — i.e. a manager CAN restore a full DB.
    await expect(
      importDatabaseBytes(manager, new Uint8Array(200).fill(7), { kind: "restore" }),
    ).rejects.not.toMatchObject({ code: "FORBIDDEN" });
    // …but downloading an existing snapshot is owner-only despite the grant.
    await forbidden(() => readSnapshotBytes(manager, "whatever.gymbak"));
    await forbidden(() => readSnapshotBytes(reception, "whatever.gymbak"));
  });
});

describe("reception daily work & trainer limits", () => {
  it("reception: member → subscription → payment → check-in → sale → freeze", async () => {
    const plan = await createPlan(db, owner, { name: "يومي", durationDays: 30, price: 300 });
    const product = await createProduct(db, owner, {
      name: "مياه",
      costMinor: 500,
      priceMinor: 1_000,
      stockQty: 10,
    });
    const m = await createMember(db, reception, {
      fullName: "عضو استقبال",
      phone: "01099998888",
      department: "general",
    });
    const sub = await createSubscription(db, reception, { memberId: m.id, planId: plan.id });
    expect(sub.price).toBe(300);
    const pay = await recordPayment(db, reception, {
      memberId: m.id,
      subscriptionId: sub.id,
      baseAmountMinor: 30_000,
      paidAmountMinor: 30_000,
      methodCode: "cash",
    });
    expect(pay.paidAmountMinor).toBe(30_000);
    const card = listMemberCards(db, reception, m.id)[0];
    const checkin = await recordCheckIn(db, reception, { barcode: card.barcodeValue });
    expect(checkin.kind).toBe("success");
    const sale = await createSale(db, reception, {
      items: [{ productId: product.id, qty: 1 }],
      methodCode: "cash",
      memberId: m.id,
    });
    expect(sale.totalMinor).toBe(1_000);
    const today = todayKey();
    const frozen = await freezeSubscription(db, reception, sub.id, {
      startDate: today,
      endDate: today,
    });
    expect(frozen.status).toBe("suspended");
    // but cancelling a subscription is beyond reception
    await forbidden(() => setSubscriptionStatus(db, reception, sub.id, "cancelled"));
  });

  it("trainer: reads members only, every mutation denied", async () => {
    const { men, plan, product } = await seed();
    expect(getMember(db, trainer, men.id).id).toBe(men.id);
    expect(listMembers(db, trainer, {}).total).toBeGreaterThan(0);
    await forbidden(() => createMember(db, trainer, { fullName: "x" }));
    await forbidden(() => updateMember(db, trainer, men.id, { fullName: "x" }));
    await forbidden(() => createSubscription(db, trainer, { memberId: men.id, planId: plan.id }));
    await forbidden(() =>
      createSale(db, trainer, { items: [{ productId: product.id, qty: 1 }], methodCode: "cash" }),
    );
    const card = listMemberCards(db, owner, men.id)[0];
    await forbidden(() => recordCheckIn(db, trainer, { barcode: card.barcodeValue }));
    await forbidden(() => listSubscriptions(db, trainer, {}));
    await forbidden(() => listCards(db, trainer, {}));
  });
});

describe("department isolation (men vs women)", () => {
  it("cross-section member/subscription/payment/check-in/card access is FORBIDDEN both ways", async () => {
    const { plan, men, women, womenSub } = await seed();
    // men-section staff vs women member
    await forbidden(() => getMember(db, menRecep, women.id));
    await forbidden(() => updateMember(db, menRecep, women.id, { fullName: "x" }));
    await forbidden(() =>
      createMember(db, menRecep, { fullName: "عضوة جديدة", department: "women" }),
    );
    await forbidden(() => createSubscription(db, menRecep, { memberId: women.id, planId: plan.id }));
    await forbidden(() => listMemberSubscriptions(db, menRecep, women.id));
    await forbidden(() =>
      recordPayment(db, menRecep, {
        memberId: women.id,
        baseAmountMinor: 1_000,
        paidAmountMinor: 1_000,
        methodCode: "cash",
      }),
    );
    await forbidden(() => freezeSubscription(db, menRecep, womenSub.id, { endDate: todayKey() }));
    await forbidden(() => renewSubscription(db, menRecep, womenSub.id, {}));
    const womenCard = listMemberCards(db, owner, women.id)[0];
    await forbidden(() => recordCheckIn(db, menRecep, { barcode: womenCard.barcodeValue }));
    await forbidden(() => listMemberCards(db, menRecep, women.id));
    await forbidden(() =>
      assignCardByBarcode(db, menRecep, { barcodeValue: "GYM-XDEPT-1", memberId: women.id }),
    );
    // lists do not surface the other section
    expect(listMembers(db, menRecep, {}).items.some((m) => m.id === women.id)).toBe(false);
    expect(listMembers(db, menRecep, {}).items.some((m) => m.id === men.id)).toBe(true);
    expect(listSubscriptions(db, menRecep, {}).items.every((s) => s.memberId !== women.id)).toBe(true);
    expect(listCards(db, menRecep, { search: women.fullName }).total).toBe(0);
    // women-section staff vs men member (mirror)
    await forbidden(() => getMember(db, womenRecep, men.id));
    await forbidden(() => updateMember(db, womenRecep, men.id, { fullName: "x" }));
    await forbidden(() => listMemberSubscriptions(db, womenRecep, men.id));
    const menCard = listMemberCards(db, owner, men.id)[0];
    await forbidden(() => recordCheckIn(db, womenRecep, { barcode: menCard.barcodeValue }));
    expect(listMembers(db, womenRecep, {}).items.some((m) => m.id === men.id)).toBe(false);
    // own section works
    expect(getMember(db, menRecep, men.id).id).toBe(men.id);
    expect(getMember(db, womenRecep, women.id).id).toBe(women.id);
    // manager bypasses department via members.view_all_departments
    expect(getMember(db, manager, women.id).id).toBe(women.id);
  });

  it("financial report is section-scoped when reports.view is granted to reception", async () => {
    await seed();
    db.run(
      "INSERT OR IGNORE INTO role_permissions (role_id, permission_code) VALUES ('reception', 'reports.view')",
    );
    // role_permissions is the DB grant source; seed defaults for reception too
    for (const perm of ["members.view", "payments.view", "subscriptions.view"]) {
      db.run(
        "INSERT OR IGNORE INTO role_permissions (role_id, permission_code) VALUES ('reception', ?)",
        [perm],
      );
    }
    loadPermissionsCache(db);
    const today = todayKey();
    const menReport = getPeriodReport(db, menRecep, today, today);
    const womenReport = getPeriodReport(db, womenRecep, today, today);
    expect(menReport.subscriptionsRevenueMinor).toBe(30_000);
    expect(womenReport.subscriptionsRevenueMinor).toBe(30_000);
    expect(getPeriodReport(db, owner, today, today).subscriptionsRevenueMinor).toBe(60_000);
  });
});

describe("RPC registry layer", () => {
  it("sensitive RPC ops enforce the same denials as the services, per role", async () => {
    const { plan, men, product, menPay, sale } = await seed();
    const today = todayKey();
    const deniedCases: Array<[string, string, ServiceActor, unknown[]]> = [
      ["settings", "readAllSettings", reception, []],
      ["settings", "readAllSettings", trainer, []],
      ["settings", "updateSetting", reception, ["gym_name", "x"]],
      ["users", "createUser", manager, [{ username: "z1", password: "Pass@2026x", fullName: "z", roleId: "trainer" }]],
      ["users", "resetPassword", manager, [owner.userId, "Hacked@2026"]],
      ["reports", "getPeriodReport", reception, [today, today]],
      ["reports", "getPeriodReport", trainer, [today, today]],
      ["audit", "listAuditLogs", reception, [{}]],
      ["plans", "updatePlan", reception, [plan.id, { price: 1 }]],
      ["store", "updateProduct", reception, [product.id, { priceMinor: 1 }]],
      ["store", "getDailySalesReport", reception, [{ fromKey: today, toKey: today }]],
      ["store", "returnStoreSale", reception, [{ saleId: sale.id, lines: [] }]],
      ["payments", "refundPayment", reception, [menPay.id, 1_000]],
      ["payments", "voidPayment", trainer, [menPay.id, "x"]],
      ["expenses", "listExpenses", reception, [{}]],
      ["employees", "listSalaries", reception, [{}]],
      ["cash", "withdrawByOwner", manager, [{ amountMinor: 100 }]],
      ["members", "trashMember", reception, [men.id]],
      ["backup", "listBackupEntries", trainer, []],
    ];
    for (const [svc, fn, actor, args] of deniedCases) {
      await forbidden(() => rpc(svc, fn, actor, ...args));
    }
    // allowed samples per role through RPC
    expect(rpc("settings", "readAllSettings", manager)).toBeTruthy();
    expect(rpc("reports", "getPeriodReport", manager, today, today)).toBeTruthy();
    expect(rpc("members", "getMember", trainer, men.id)).toBeTruthy();
    expect(rpc("store", "listProducts", reception)).toBeTruthy();
  });

  it("public p() entries are exactly the known allowlist and leak nothing sensitive", async () => {
    const { women } = await seed();
    const publicOps: string[] = [];
    for (const [svc, fns] of Object.entries(REGISTRY)) {
      for (const [fn, exposed] of Object.entries(fns)) {
        if (!exposed.actor) publicOps.push(`${svc}.${fn}`);
      }
    }
    // Tripwire: any new p() entry must be reviewed and added here consciously.
    expect(publicOps.sort()).toEqual(
      [
        "attendance.attendanceSeries",
        "attendance.countCheckInsOnDate",
        "attendance.duplicateWindowSeconds",
        "auth.needsSetup",
        "beltGradings.buildParentAttendanceMessage",
        "dev.getOverrideDate",
        "license.activate",
        "license.executeDeveloperAction",
        "license.status",
        "memberPortal.getLiveOccupancy",
        "memberPortal.getProfile",
        "payments.listActiveMethods",
        "settings.freezeExtendsExpiry",
        "settings.getInactiveDays",
        "settings.getScannerConfig",
        "settings.getWorkingDays",
        "settings.isCheckoutEnabled",
        "settings.isSoundEnabled",
      ].sort(),
    );
    const callPublic = (svc: string, fn: string, ...args: unknown[]) =>
      REGISTRY[svc][fn].fn(...([db, ...args] as never[]));
    // benign config / counts only
    expect(callPublic("auth", "needsSetup")).toBe(false);
    expect(JSON.stringify(callPublic("settings", "getScannerConfig"))).not.toMatch(/secret|token|pin/i);
    expect(Array.isArray(callPublic("settings", "getWorkingDays"))).toBe(true);
    expect(callPublic("memberPortal", "getLiveOccupancy")).toMatchObject({ occupancyNow: expect.any(Number) });
    expect(JSON.stringify(callPublic("payments", "listActiveMethods"))).not.toMatch(/secret|token/i);
    // portal profile needs a signed token — bare member id/code is refused
    await forbidden(() => callPublic("memberPortal", "getProfile", women.id));
    await forbidden(() => callPublic("memberPortal", "getProfile", "garbage.token.x.y"));
    // attendance stats are p() but guarded in invokeRpc; the anonymous actor
    // (trainer role, server/index.ts) fails the guard permission.
    expect(RPC_PERMISSION_GUARDS["attendance.countCheckInsOnDate"]).toBe("checkin.view_history");
    expect(RPC_PERMISSION_GUARDS["attendance.attendanceSeries"]).toBe("checkin.view_history");
    expect(roleHasPermission("trainer", "checkin.view_history")).toBe(false);
    // license.activate / executeDeveloperAction are intentionally NOT called
    // here (developer/licensing surface, out of scope for this matrix).
  });
});

/* ------------------------------------------------------------------ */
/* Known holes — desired behaviour asserted, currently broken.        */
/* ------------------------------------------------------------------ */
describe("KNOWN HOLES (it.fails = reproduction)", () => {
  it(
    "HOLE-1 reception (no payments.discount / subscriptions.edit) must not set subscription price to 0",
    async () => {
      const plan = await createPlan(db, owner, { name: "غالي", durationDays: 30, price: 1_000 });
      const m = await member("general");
      // UI gates the price field behind payments.discount||subscriptions.edit
      // (subscription-form-modal / renew-modal); backend now enforces it too.
      await forbidden(() =>
        createSubscription(db, reception, { memberId: m.id, planId: plan.id, price: 0 }),
      );
    },
  );

  it("HOLE-1b reception must not renew at price 0 either", async () => {
    const { menSub } = await seed();
    await forbidden(() => renewSubscription(db, reception, menSub.id, { price: 0 }));
  });

  it(
    "HOLE-2 reception (no store.profit) must not see product cost / stock-movement unit cost",
    async () => {
      await seed();
      const items = listProducts(db, reception).items;
      expect(items[0].costMinor).not.toBe(6_000);
      const moves = listStockMovements(db, reception, {});
      expect(moves.every((mv) => mv.unitCostMinor == null || mv.unitCostMinor === 0)).toBe(true);
    },
  );

  it("HOLE-3 men-section reception must not read a women member's payment by id", async () => {
    const { womenPay } = await seed();
    await forbidden(() => getPaymentById(db, menRecep, womenPay.id));
  });

  it(
    "HOLE-4 men-section reception must not see/check-out women attendance",
    async () => {
      const { women } = await seed();
      const card = listMemberCards(db, owner, women.id)[0];
      await recordCheckIn(db, owner, { barcode: card.barcodeValue });
      await forbidden(() => listAttendanceForMember(db, menRecep, women.id));
      expect(listRecentCheckIns(db, menRecep, 20).some((r) => r.memberId === women.id)).toBe(false);
      const out = await recordCheckOut(db, menRecep, women.id);
      expect(out.kind).toBe("denied");
    },
  );

  it(
    "men-section reception cannot sell (cash, member-linked) to a women member",
    async () => {
      const { women, product } = await seed();
      // (verified: cash member-linked cross-section sale is refused)
      await forbidden(() =>
        createSale(db, menRecep, {
          items: [{ productId: product.id, qty: 1 }],
          methodCode: "cash",
          memberId: women.id,
        }),
      );
    },
  );

  it("HOLE-6 store stats must be department-scoped for section staff", async () => {
    const { women, product } = await seed();
    await createSale(db, owner, {
      items: [{ productId: product.id, qty: 1 }],
      methodCode: "cash",
      memberId: women.id,
    });
    const today = todayKey();
    // seed sale (men member) = 20_000; women sale = 10_000. Men staff should
    // see only their section, like listSales / financial report do.
    expect(getStoreStats(db, menRecep, { fromKey: today, toKey: today }).revenueMinor).toBe(20_000);
  });
});
