import { beforeEach, describe, expect, it } from "vitest";
import { createTestDb } from "./helpers/test-db";
import { buildActor, setup } from "@/core/services/auth.service";
import { createMember } from "@/core/services/members.service";
import { createPlan } from "@/core/services/plans.service";
import {
  createSubscription,
  renewSubscription,
} from "@/core/services/subscriptions.service";
import { countCheckInsOnDate, recordCheckIn } from "@/core/services/attendance.service";
import { assignCardByBarcode } from "@/core/services/cards.service";
import { todayKey } from "@/core/dates";
import type { Db } from "@/db/engine";

let db: Db;
let owner: ReturnType<typeof buildActor>;

beforeEach(async () => {
  db = createTestDb();
  const ownerUser = await setup(db, {
    gymName: "GymGate Fitness Club",
    ownerFullName: "ياسين محمد قطب",
    username: "owner",
    password: "Owner@2026",
  });
  owner = buildActor(ownerUser);
});

describe("audit-fixes-task285: verification of audit fixes", () => {
  it("BUG-005: renewSubscription and createSubscription reject negative prices with validation error", async () => {
    const member = await createMember(db, owner, {
      fullName: "عضو اختبار التجديد",
      department: "general",
    });

    const plan = await createPlan(db, owner, {
      name: "باقة 30 يوم اختبارية",
      durationDays: 30,
      price: 400,
      kind: "time",
    });

    // 1. Negative price in createSubscription must be rejected
    await expect(
      createSubscription(db, owner, {
        memberId: member.id,
        planId: plan.id,
        price: -400,
      }),
    ).rejects.toThrow("errors.planPriceInvalid");

    // 2. Valid subscription creation
    const sub = await createSubscription(db, owner, {
      memberId: member.id,
      planId: plan.id,
      price: 400,
    });
    expect(sub.price).toBe(400);

    // 3. Negative price in renewSubscription must be rejected
    await expect(
      renewSubscription(db, owner, sub.id, {
        price: -400,
      }),
    ).rejects.toThrow("errors.planPriceInvalid");

    // 4. NaN or non-finite price in renewSubscription must also be rejected
    await expect(
      renewSubscription(db, owner, sub.id, {
        price: Number.NaN,
      }),
    ).rejects.toThrow("errors.planPriceInvalid");

    // 5. Positive custom price in renewSubscription works cleanly
    const renewal = await renewSubscription(db, owner, sub.id, {
      price: 350,
      notes: "خصم خاص",
    });
    expect(renewal.next.price).toBe(350);
    expect(renewal.next.notes).toBe("خصم خاص");
  });

  it("countCheckInsOnDate validates dateKey input and throws validation error instead of 500 TypeError", async () => {
    const today = todayKey();

    // 1. Invalid or malformed dateKey inputs throw validation error cleanly
    expect(() => countCheckInsOnDate(db, "" as never)).toThrow("errors.invalidDate");
    expect(() => countCheckInsOnDate(db, null as never)).toThrow("errors.invalidDate");
    expect(() => countCheckInsOnDate(db, undefined as never)).toThrow("errors.invalidDate");
    expect(() => countCheckInsOnDate(db, { wrongArg: true } as never)).toThrow("errors.invalidDate");
    expect(() => countCheckInsOnDate(db, "not-a-date" as never)).toThrow("errors.invalidDate");
    expect(() => countCheckInsOnDate(db, "2026/11/06" as never)).toThrow("errors.invalidDate");

    // 2. Valid dateKey returns 0 when no check-ins exist
    const countBefore = countCheckInsOnDate(db, today);
    expect(countBefore).toBe(0);

    // 3. Record attendance and verify count increments correctly
    const member = await createMember(db, owner, {
      fullName: "عضو فحص الحضور",
      department: "general",
    });
    const plan = await createPlan(db, owner, {
      name: "باقة حضور",
      durationDays: 30,
      price: 100,
    });
    await createSubscription(db, owner, {
      memberId: member.id,
      planId: plan.id,
    });
    await assignCardByBarcode(db, owner, {
      barcodeValue: "ATT-TEST-001",
      memberId: member.id,
    });

    const checkIn = await recordCheckIn(db, owner, { barcode: "ATT-TEST-001" });
    expect(checkIn.kind).toBe("success");

    const countAfter = countCheckInsOnDate(db, today);
    expect(countAfter).toBe(1);
  });
});
