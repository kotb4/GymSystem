import crypto from "node:crypto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { buildActor, changeOwnPassword, setup } from "@/core/services/auth.service";
import {
  createUser,
  resetPassword,
  setUserActive,
  updateUser,
} from "@/core/services/users.service";
import {
  setManagerOverridePin,
  verifyManagerOverride,
} from "@/core/services/manager-override.service";
import { setDbGrants, type Permission, type ServiceActor } from "@/core/permissions";
import { REGISTRY } from "../server/rpc/registry";
import * as registryModule from "../server/rpc/registry";
import { createSessionToken, resolveSessionUser } from "../server/sessions";
import type { Db } from "@/db/engine";
import { createTestDb } from "./helpers/test-db";

/**
 * Audit item 10: RPC permission gaps, manager-override PIN guessing,
 * users.manage privilege escalation, and session lifetime / invalidation.
 */

let db: Db;
let owner: ServiceActor;
let manager: ServiceActor;
let reception: ServiceActor;
let trainer: ServiceActor;

beforeEach(async () => {
  db = createTestDb();
  owner = buildActor(
    await setup(db, {
      gymName: "GymGate Test",
      ownerFullName: "المالك",
      username: "gymowner",
      password: "Owner@2026",
    }),
  );
  manager = buildActor(
    await createUser(db, owner, {
      username: "gymmanager",
      password: "Manager@2026",
      fullName: "المدير",
      roleId: "manager",
    }),
  );
  reception = buildActor(
    await createUser(db, owner, {
      username: "recep1",
      password: "Recep@2026",
      fullName: "الاستقبال",
      roleId: "reception",
    }),
  );
  trainer = buildActor(
    await createUser(db, owner, {
      username: "trainer1",
      password: "Trainer@2026",
      fullName: "المدرب",
      roleId: "trainer",
    }),
  );
});

afterEach(() => {
  // Empty grants object => roleHasPermission falls back to static ROLE_GRANTS.
  setDbGrants({});
});

function callRpc(service: string, fn: string, actor: ServiceActor, ...args: unknown[]) {
  const exposed = REGISTRY[service][fn];
  return exposed.fn(...([db, actor, ...args] as never[]));
}

describe("A) RPC operations that had no permission check", () => {
  it("formerly-public (p) sensitive reads now require an actor", () => {
    // p() entries are callable WITHOUT a login (server/index.ts), so these
    // must be actor-aware now.
    expect(REGISTRY.announcements.getById.actor).toBe(true);
    expect(REGISTRY.announcements.listActive.actor).toBe(true);
    expect(REGISTRY.cards.nextBarcodePreview.actor).toBe(true);
    expect(REGISTRY.subscriptions.countActiveSubscriptions.actor).toBe(true);
    expect(REGISTRY.expenses.listCategories.actor).toBe(true);
    expect(REGISTRY.managerOverride.hasPin.actor).toBe(true);
  });

  it("announcements require announcements.view (trainer denied, reception ok)", () => {
    expect(() => callRpc("announcements", "listActive", trainer)).toThrow(
      expect.objectContaining({ code: "FORBIDDEN" }),
    );
    expect(callRpc("announcements", "listActive", reception)).toEqual([]);
  });

  it("nextBarcodePreview requires cards.view", () => {
    expect(() => callRpc("cards", "nextBarcodePreview", trainer)).toThrow(
      expect.objectContaining({ code: "FORBIDDEN" }),
    );
    expect(typeof callRpc("cards", "nextBarcodePreview", reception)).toBe("string");
  });

  it("countActiveSubscriptions requires subscriptions.view", () => {
    expect(() => callRpc("subscriptions", "countActiveSubscriptions", trainer)).toThrow(
      expect.objectContaining({ code: "FORBIDDEN" }),
    );
    expect(callRpc("subscriptions", "countActiveSubscriptions", reception)).toBe(0);
  });

  it("expense categories require expenses.view", () => {
    expect(() => callRpc("expenses", "listCategories", reception)).toThrow(
      expect.objectContaining({ code: "FORBIDDEN" }),
    );
    expect(Array.isArray(callRpc("expenses", "listCategories", manager))).toBe(true);
  });

  it("sync.listBranches (financial totals per branch) requires settings.view", () => {
    expect(() => callRpc("sync", "listBranches", trainer)).toThrow(
      expect.objectContaining({ code: "FORBIDDEN" }),
    );
    expect(() => callRpc("sync", "listBranches", reception)).toThrow(
      expect.objectContaining({ code: "FORBIDDEN" }),
    );
    expect(Array.isArray(callRpc("sync", "listBranches", manager))).toBe(true);
  });

  it("whatsappBot.countPendingHandovers requires messages.view", () => {
    expect(() => callRpc("whatsappBot", "countPendingHandovers", trainer)).toThrow(
      expect.objectContaining({ code: "FORBIDDEN" }),
    );
    expect(callRpc("whatsappBot", "countPendingHandovers", reception)).toBe(0);
  });

  it("promo.validatePromoCode cannot be probed by a trainer, reception can validate", () => {
    expect(() =>
      callRpc("promo", "validatePromoCode", trainer, { code: "NOPE" }),
    ).toThrow(expect.objectContaining({ code: "FORBIDDEN" }));
    const res = callRpc("promo", "validatePromoCode", reception, {
      code: "NOPE",
    }) as { valid: boolean };
    expect(res.valid).toBe(false);
  });

  it("attendance stats are guarded at the registry (attendance files untouched)", () => {
    const guards = (
      registryModule as unknown as {
        RPC_PERMISSION_GUARDS?: Record<string, Permission>;
      }
    ).RPC_PERMISSION_GUARDS;
    expect(guards?.["attendance.countCheckInsOnDate"]).toBe("checkin.view_history");
    expect(guards?.["attendance.attendanceSeries"]).toBe("checkin.view_history");
  });
});

describe("B) manager-override PIN guessing limits", () => {
  it("locks PIN verification after 5 wrong attempts, even for the correct PIN", async () => {
    setManagerOverridePin(db, owner, "5678");
    for (let i = 0; i < 4; i++) {
      await expect(
        verifyManagerOverride(db, reception, { pin: "0000" }),
      ).rejects.toMatchObject({ messageKey: "errors.managerOverrideInvalidPin" });
    }
    await expect(
      verifyManagerOverride(db, reception, { pin: "0000" }),
    ).rejects.toMatchObject({ code: "LOCKED" });
    // Correct PIN is refused while locked.
    await expect(
      verifyManagerOverride(db, reception, { pin: "5678" }),
    ).rejects.toMatchObject({ code: "LOCKED" });
  });

  it("a successful PIN resets the failure counter", async () => {
    setManagerOverridePin(db, owner, "5678");
    for (let i = 0; i < 4; i++) {
      await expect(
        verifyManagerOverride(db, reception, { pin: "0000" }),
      ).rejects.toMatchObject({ messageKey: "errors.managerOverrideInvalidPin" });
    }
    const ok = await verifyManagerOverride(db, reception, { pin: "5678" });
    expect(ok.success).toBe(true);
    for (let i = 0; i < 4; i++) {
      await expect(
        verifyManagerOverride(db, reception, { pin: "0000" }),
      ).rejects.toMatchObject({ messageKey: "errors.managerOverrideInvalidPin" });
    }
    const ok2 = await verifyManagerOverride(db, reception, { pin: "5678" });
    expect(ok2.success).toBe(true);
  });

  it("setting a new PIN clears an active lockout", async () => {
    setManagerOverridePin(db, owner, "5678");
    for (let i = 0; i < 5; i++) {
      await expect(
        verifyManagerOverride(db, reception, { pin: "0000" }),
      ).rejects.toBeTruthy();
    }
    setManagerOverridePin(db, owner, "9876");
    const ok = await verifyManagerOverride(db, reception, { pin: "9876" });
    expect(ok.success).toBe(true);
  });

  it("username+password override shares the login lockout (no guessing bypass)", async () => {
    for (let i = 0; i < 5; i++) {
      await expect(
        verifyManagerOverride(db, reception, {
          username: "gymmanager",
          password: "Wrong@2026",
        }),
      ).rejects.toBeTruthy();
    }
    await expect(
      verifyManagerOverride(db, reception, {
        username: "gymmanager",
        password: "Manager@2026",
      }),
    ).rejects.toMatchObject({ code: "LOCKED" });
    const row = db.first<{ locked_until: string | null }>(
      "SELECT locked_until FROM users WHERE username = 'gymmanager'",
    );
    expect(row?.locked_until).toBeTruthy();
  });
});

describe("C) users.manage cannot escalate over a higher account", () => {
  beforeEach(() => {
    setDbGrants({
      manager: new Set<Permission>(["users.manage", "settings.edit"]),
      reception: new Set<Permission>(["users.manage"]),
    });
  });

  it("manager with users.manage cannot reset the owner's password", async () => {
    await expect(
      resetPassword(db, manager, owner.userId, "Hacked@2026"),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("manager with users.manage cannot edit or deactivate the owner", async () => {
    await expect(
      updateUser(db, manager, owner.userId, { fullName: "مخترق" }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(
      setUserActive(db, manager, owner.userId, false),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("manager with users.manage can still manage subordinate accounts", async () => {
    await expect(
      resetPassword(db, manager, reception.userId, "NewRecep@2026"),
    ).resolves.toBeUndefined();
    const created = await createUser(db, manager, {
      username: "recep2",
      password: "Recep@2026",
      fullName: "استقبال ٢",
      roleId: "reception",
    });
    expect(created.username).toBe("recep2");
  });

  it("reception with users.manage cannot create/edit/promote into a higher role", async () => {
    await expect(
      createUser(db, reception, {
        username: "fakemanager",
        password: "Manager@2026",
        fullName: "مدير مزيف",
        roleId: "manager",
      }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(
      updateUser(db, reception, manager.userId, { fullName: "مخترق" }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(
      updateUser(db, reception, reception.userId, { roleId: "manager" }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(
      resetPassword(db, reception, manager.userId, "Hacked@2026"),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("owner can still reset a manager's password", async () => {
    await expect(
      resetPassword(db, owner, manager.userId, "NewManager@2026"),
    ).resolves.toBeUndefined();
  });
});

function stamp(date: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())} ${p(date.getHours())}:${p(date.getMinutes())}:${p(date.getSeconds())}`;
}

describe("D) session absolute cap + invalidation on password change", () => {
  it("a session older than the absolute cap is rejected even if recently used", () => {
    const token = createSessionToken(db, reception.userId);
    const eightDaysAgo = stamp(new Date(Date.now() - 8 * 24 * 3600 * 1000));
    const tomorrow = stamp(new Date(Date.now() + 24 * 3600 * 1000));
    db.run(
      "UPDATE auth_sessions SET created_at = ?, last_seen_at = ?, expires_at = ? WHERE user_id = ?",
      [eightDaysAgo, stamp(new Date()), tomorrow, reception.userId],
    );
    expect(resolveSessionUser(db, token)).toBeNull();
  });

  it("sliding refresh never extends past the absolute cap", () => {
    const token = createSessionToken(db, reception.userId);
    const created = new Date(Date.now() - (7 * 24 * 3600 - 3600) * 1000); // cap in 1h
    db.run(
      "UPDATE auth_sessions SET created_at = ?, expires_at = ? WHERE user_id = ?",
      [stamp(created), stamp(new Date(Date.now() + 3600 * 1000)), reception.userId],
    );
    expect(resolveSessionUser(db, token)).toEqual({ id: reception.userId });
    const row = db.first<{ expires_at: string }>(
      "SELECT expires_at FROM auth_sessions WHERE user_id = ?",
      [reception.userId],
    );
    const cap = stamp(new Date(created.getTime() + 7 * 24 * 3600 * 1000));
    expect(row!.expires_at <= cap).toBe(true);
  });

  it("changeOwnPassword kills other sessions but keeps the current one", async () => {
    const current = createSessionToken(db, reception.userId);
    const other = createSessionToken(db, reception.userId);
    const currentHash = crypto.createHash("sha256").update(current).digest("hex");
    await changeOwnPassword(
      db,
      { userId: reception.userId, username: reception.username },
      "Recep@2026",
      "NewRecep@2026",
      currentHash,
    );
    expect(resolveSessionUser(db, other)).toBeNull();
    expect(resolveSessionUser(db, current)).toEqual({ id: reception.userId });
  });

  it("admin resetPassword kills all of the target's sessions", async () => {
    const token = createSessionToken(db, reception.userId);
    await resetPassword(db, owner, reception.userId, "NewRecep@2026");
    expect(resolveSessionUser(db, token)).toBeNull();
  });
});
