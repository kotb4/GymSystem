import { beforeEach, describe, expect, it } from "vitest";
import { buildActor, setup } from "@/core/services/auth.service";
import { createEmployee, paySalary, recordSalary } from "@/core/services/employees.service";
import {
  addAdvance,
  addDeduction,
  ensureSalariesForMonth,
  monthlySalarySummary,
} from "@/core/services/employees-hr.service";
import {
  closeCashSession,
  computeSessionCash,
  getOpenSessionTotals,
  openCashSession,
  resolveInterShiftGap,
} from "@/core/services/cash-session.service";
import type { Db } from "@/db/engine";
import { createTestDb } from "./helpers/test-db";

let db: Db;
let owner: ReturnType<typeof buildActor>;

beforeEach(async () => {
  db = createTestDb();
  const ownerUser = await setup(db, {
    gymName: "Audit11 Gym",
    ownerFullName: "المالك",
    username: "owner",
    password: "Owner@2026",
  });
  owner = buildActor(ownerUser);
});

async function seedEmployee(name: string, baseMinor: number) {
  return createEmployee(db, owner, {
    fullName: name,
    roleTitle: "موظف",
    department: "general",
    salaryType: "monthly",
    salaryBaseMinor: baseMinor,
  });
}

describe("audit11-A: deductions exceeding salary must not sink the whole month", () => {
  it("generates net-zero for the over-deducted employee and pays everyone else", async () => {
    const over = await seedEmployee("موظف خصوماته كبيرة", 100_000); // 1000 EGP
    const normal = await seedEmployee("موظف عادي", 200_000); // 2000 EGP
    await addDeduction(db, owner, {
      employeeId: over.id,
      amountMinor: 150_000, // 1500 EGP > salary
      reason: "جزاء كبير",
      dateKey: "2026-08-05",
    });

    const summary = monthlySalarySummary(db, owner, { employeeId: over.id, periodMonth: "2026-08" });
    expect(summary.netMinor).toBe(0);
    expect(summary.excessDeductionMinor).toBe(50_000);

    const gen = await ensureSalariesForMonth(db, owner, { periodMonth: "2026-08" });
    expect(gen.created).toBe(2);

    const rows = db.all<{
      employee_id: string;
      deduction_minor: number;
      net_amount_minor: number;
      notes: string | null;
    }>("SELECT employee_id, deduction_minor, net_amount_minor, notes FROM salaries WHERE period_month = '2026-08'");
    const overRow = rows.find((r) => r.employee_id === over.id)!;
    const normalRow = rows.find((r) => r.employee_id === normal.id)!;
    // Applied deduction capped at what was due; excess documented, not silently dropped.
    expect(overRow.net_amount_minor).toBe(0);
    expect(overRow.deduction_minor).toBe(100_000);
    expect(overRow.notes).toContain("50000");
    expect(normalRow.net_amount_minor).toBe(200_000);

    // Paying the net-zero salary must succeed without a zero-amount expense/ledger row.
    const overSalary = db.first<{ id: string }>(
      "SELECT id FROM salaries WHERE employee_id = ? AND period_month = '2026-08'",
      [over.id],
    )!;
    const paid = await paySalary(db, owner, overSalary.id);
    expect(paid.status).toBe("paid");
    expect(paid.netMinor).toBe(0);
    expect(
      db.count("SELECT COUNT(*) FROM financial_ledger WHERE ref_table = 'salaries' AND ref_id = ?", [overSalary.id]),
    ).toBe(0);
    expect(db.count("SELECT COUNT(*) FROM expenses WHERE amount_minor <= 0")).toBe(0);
  });

  it("carries the unpaid remainder of an over-sized advance into the next month", async () => {
    const emp = await seedEmployee("موظف سلفة كبيرة", 100_000);
    const adv = await addAdvance(db, owner, {
      employeeId: emp.id,
      amountMinor: 150_000,
      deductionMonth: "2026-08",
    });

    await ensureSalariesForMonth(db, owner, { periodMonth: "2026-08" });
    const aug = db.first<{ id: string; net_amount_minor: number }>(
      "SELECT id, net_amount_minor FROM salaries WHERE employee_id = ? AND period_month = '2026-08'",
      [emp.id],
    )!;
    expect(aug.net_amount_minor).toBe(0);
    await paySalary(db, owner, aug.id);

    const advAfter = db.first<{ status: string; repaid_minor: number }>(
      "SELECT status, repaid_minor FROM employee_advances WHERE id = ?",
      [adv.id],
    )!;
    expect(advAfter.repaid_minor).toBe(100_000);
    expect(advAfter.status).toBe("open"); // remaining 50_000 not silently settled

    await ensureSalariesForMonth(db, owner, { periodMonth: "2026-09" });
    const sep = db.first<{ deduction_minor: number; net_amount_minor: number }>(
      "SELECT deduction_minor, net_amount_minor FROM salaries WHERE employee_id = ? AND period_month = '2026-09'",
      [emp.id],
    )!;
    expect(sep.deduction_minor).toBe(50_000);
    expect(sep.net_amount_minor).toBe(50_000);
  });

  it("manual recordSalary also caps at zero and documents the excess", async () => {
    const emp = await seedEmployee("موظف يدوي", 100_000);
    const salary = await recordSalary(db, owner, {
      employeeId: emp.id,
      periodMonth: "2026-08",
      deductionMinor: 130_000,
    });
    expect(salary.netMinor).toBe(0);
    expect(salary.deductionMinor).toBe(100_000);
    expect(salary.notes).toContain("30000");
  });
});

function insertCashLedger(refId: string, direction: 1 | -1, amountMinor: number, occurredAt: string, createdAt: string) {
  db.run(
    "INSERT INTO financial_ledger (entry_type, ref_table, ref_id, member_id, method_code, direction, amount_minor, occurred_at, created_by, created_at, box) VALUES (?, 'expenses', ?, NULL, 'cash', ?, ?, ?, ?, ?, 'gym')",
    [direction === 1 ? "payment" : "expense", refId, direction, amountMinor, occurredAt, owner.userId, createdAt],
  );
}

describe("audit11-B: backdated / between-shifts cash must not vanish from treasury closing", () => {
  it("counts between-shifts and backdated-recorded-now movements in the current session only", async () => {
    const s1 = await openCashSession(db, owner, { openingBalanceMinor: 50_000 });
    await closeCashSession(db, owner, s1.id, 50_000);
    // Pin session 1 to a fixed past window (as if it closed yesterday evening).
    db.run(
      "UPDATE cash_sessions SET opened_at = '2026-08-01 08:00:00', closed_at = '2026-08-01 20:00:00', expected_closing_minor = 50000, counted_closing_minor = 50000, difference_minor = 0 WHERE id = ?",
      [s1.id],
    );

    // Cash received between the two shifts (occurred + recorded after s1 closed, before s2 opens).
    insertCashLedger("between-shifts", 1, 7_000, "2026-08-01 21:00:00", "2026-08-01 21:00:00");
    // Backdated expense dated before s1, but only recorded during s2.
    insertCashLedger("backdated", -1, 3_000, "2026-07-15 10:00:00", "2026-08-02 09:00:00");
    // Ordinary movement inside s2.
    insertCashLedger("normal", 1, 2_000, "2026-08-02 10:00:00", "2026-08-02 10:00:00");

    const s2 = await openCashSession(db, owner, { openingBalanceMinor: 50_000 });
    db.run("UPDATE cash_sessions SET opened_at = '2026-08-02 08:00:00' WHERE id = ?", [s2.id]);

    const totals = computeSessionCash(db, "2026-08-02 08:00:00", "2026-08-02 23:59:59", "gym");
    expect(totals.cashInMinor).toBe(9_000); // 7000 between-shifts + 2000 normal
    expect(totals.cashOutMinor).toBe(3_000); // backdated, recorded now

    const open = getOpenSessionTotals(db, owner, "gym")!;
    expect(open.expectedMinor).toBe(56_000); // 50000 + 9000 - 3000

    // The already-closed session is untouched and does not double-count them.
    const s1Totals = computeSessionCash(db, "2026-08-01 08:00:00", "2026-08-01 20:00:00", "gym");
    expect(s1Totals).toEqual({ cashInMinor: 0, cashOutMinor: 0 });
    const s1Row = db.first<{ expected_closing_minor: number; counted_closing_minor: number }>(
      "SELECT expected_closing_minor, counted_closing_minor FROM cash_sessions WHERE id = ?",
      [s1.id],
    )!;
    expect(s1Row.expected_closing_minor).toBe(50_000);
    expect(s1Row.counted_closing_minor).toBe(50_000);
  });

  it("still does not double-deduct a resolved inter-shift gap from the new session", async () => {
    const s1 = await openCashSession(db, owner, { openingBalanceMinor: 50_000 });
    await closeCashSession(db, owner, s1.id, 50_000);
    const s2 = await openCashSession(db, owner, { openingBalanceMinor: 45_000, gapReason: "عجز تسليم" });
    await resolveInterShiftGap(db, owner, { sessionId: s2.id, note: "تسوية عجز التسليم" });

    const open = getOpenSessionTotals(db, owner, "gym")!;
    expect(open.cashOutMinor).toBe(0);
    expect(open.expectedMinor).toBe(45_000);
  });
});
