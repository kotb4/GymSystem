import { beforeEach, describe, expect, it } from "vitest";
import { buildActor, setup } from "@/core/services/auth.service";
import { createUser } from "@/core/services/users.service";
import { createMember } from "@/core/services/members.service";
import {
  createProductCategory,
  listProductCategories,
  createProduct,
  getProduct,
  updateProduct,
  listProducts,
  adjustStock,
  listStockMovements,
  createSale,
  getSale,
  listSales,
  voidStoreSale,
  repayStoreDebt,
  returnStoreSale,
  getStoreReturn,
  listStoreReturns,
  getStoreStats,
  getDailySalesReport,
  getProductSalesReport,
  getStockValue,
  listLowStockProducts,
  getMemberStoreDebtTotal,
} from "@/core/services/store.service";
import { writeSettingInternal, SETTING_KEYS } from "@/core/services/settings.service";
import { todayKey, addDaysKey } from "@/core/dates";
import type { Db } from "@/db/engine";
import { createTestDb } from "./helpers/test-db";

let db: Db;
let owner: ReturnType<typeof buildActor>;
let reception: ReturnType<typeof buildActor>;

beforeEach(async () => {
  db = createTestDb();
  const ownerUser = await setup(db, {
    gymName: "Yassen Mohamed Kotb | 01288536381",
    ownerFullName: "المالك",
    username: "owner",
    password: "Owner@2026",
  });
  owner = buildActor(ownerUser);
  reception = buildActor(
    await createUser(db, owner, {
      username: "reception",
      password: "Recep@2026",
      fullName: "استقبال",
      roleId: "reception",
    }),
  );
});

async function member() {
  return createMember(db, owner, {
    fullName: "عضو متجر",
    phone: `010${String(Math.floor(Math.random() * 1e8)).padStart(8, "0")}`,
  });
}

async function seedProduct(overrides: { stockQty?: number; priceMinor?: number; costMinor?: number; minStockQty?: number } = {}) {
  return createProduct(db, owner, {
    name: `منتج ${Math.random().toString(36).slice(2, 8)}`,
    costMinor: overrides.costMinor ?? 5000,
    priceMinor: overrides.priceMinor ?? 10000,
    stockQty: overrides.stockQty ?? 20,
    minStockQty: overrides.minStockQty ?? 5,
  });
}

describe("store categories", () => {
  it("lists seeded categories", () => {
    const cats = listProductCategories(db, owner);
    expect(cats.length).toBeGreaterThanOrEqual(5);
  });

  it("creates a new category", () => {
    const cat = createProductCategory(db, owner, "مكملات جديدة");
    expect(cat.nameAr).toBe("مكملات جديدة");
    expect(listProductCategories(db, owner).length).toBeGreaterThanOrEqual(6);
  });

  it("rejects duplicate category name", () => {
    createProductCategory(db, owner, "فئة فريدة");
    expect(() => createProductCategory(db, owner, "فئة فريدة")).toThrow();
  });

  it("denies reception user from creating categories", () => {
    expect(() => createProductCategory(db, reception, "ممنوع")).toThrow();
  });
});

describe("store products", () => {
  it("creates product with opening stock movement", async () => {
    const p = await seedProduct({ stockQty: 10 });
    expect(p.name).toBeTruthy();
    expect(p.stockQty).toBe(10);
    expect(p.barcode).toBeNull();
  });

  it("creates product with explicit barcode", async () => {
    const withBarcode = await createProduct(db, owner, {
      name: "باركود",
      costMinor: 3000,
      priceMinor: 6000,
      barcode: "123456789",
    });
    expect(withBarcode.barcode).toBe("123456789");
  });

  it("updates product name and price", async () => {
    const p = await seedProduct({ priceMinor: 10000 });
    const updated = await updateProduct(db, owner, p.id, { name: "الاسم الجديد", priceMinor: 15000 });
    expect(updated.name).toBe("الاسم الجديد");
    expect(updated.priceMinor).toBe(15000);
  });

  it("lists products with search", async () => {
    await createProduct(db, owner, { name: "بروتين واي", costMinor: 5000, priceMinor: 10000 });
    await createProduct(db, owner, { name: "كرياتين", costMinor: 3000, priceMinor: 7000 });
    expect(listProducts(db, owner, { search: "بروتين" }).total).toBe(1);
    expect(listProducts(db, owner, {}).total).toBe(2);
  });
});

describe("stock adjustments", () => {
  it("adds stock via adjustStock and records movement", async () => {
    const p = await seedProduct({ stockQty: 5 });
    const updated = await adjustStock(db, owner, {
      productId: p.id,
      movementType: "stock_in",
      delta: 10,
    });
    expect(updated.stockQty).toBe(15);

    const movements = listStockMovements(db, owner, { productId: p.id });
    expect(movements.some((m) => m.movementType === "stock_in" && m.delta === 10)).toBe(true);
  });

  it("rejects negative stock when setting is 0", async () => {
    writeSettingInternal(db, SETTING_KEYS.allowNegativeStock, "0");
    const p = await seedProduct({ stockQty: 3 });
    await expect(
      adjustStock(db, owner, { productId: p.id, movementType: "manual_adjust", delta: -5 }),
    ).rejects.toThrow();
  });
});

describe("sales", () => {
  it("creates a cash sale with stock deduction", async () => {
    const p = await seedProduct({ stockQty: 10, priceMinor: 10000 });
    const sale = await createSale(db, owner, {
      items: [{ productId: p.id, qty: 2 }],
      methodCode: "cash",
    });
    expect(sale.totalMinor).toBe(20000);
    expect(sale.methodCode).toBe("cash");
    expect(sale.items.length).toBe(1);

    const refreshed = getProduct(db, owner, p.id);
    expect(refreshed.stockQty).toBe(8);
  });

  it("rejects a cash sale linked to a member from another department, saving nothing", async () => {
    const menReception = buildActor(
      await createUser(db, owner, {
        username: "men-reception",
        password: "Men-Reception-123!",
        fullName: "استقبال رجال",
        roleId: "reception",
        department: "men",
      }),
    );
    const womenMember = await createMember(db, owner, {
      fullName: "عضوة سيدات",
      phone: "01099990001",
      gender: "female",
      department: "women",
    });
    const p = await seedProduct({ stockQty: 5, priceMinor: 10000 });
    const movementsBefore = db.count(
      "SELECT COUNT(*) FROM stock_movements WHERE product_id = ? AND movement_type = 'sale'",
      [p.id],
    );

    await expect(
      createSale(db, menReception, {
        items: [{ productId: p.id, qty: 1 }],
        methodCode: "cash",
        memberId: womenMember.id,
      }),
    ).rejects.toMatchObject({
      code: "FORBIDDEN",
      messageKey: "errors.departmentAccessDenied",
    });

    // Nothing was persisted: no sale, no stock movement, stock untouched.
    expect(db.count("SELECT COUNT(*) FROM store_sales WHERE member_id = ?", [womenMember.id])).toBe(0);
    expect(
      db.count(
        "SELECT COUNT(*) FROM stock_movements WHERE product_id = ? AND movement_type = 'sale'",
        [p.id],
      ),
    ).toBe(movementsBefore);
    expect(getProduct(db, owner, p.id).stockQty).toBe(5);
  });

  it("creates a credit sale with store debt", async () => {
    const m = await member();
    const p = await seedProduct({ stockQty: 5, priceMinor: 10000 });
    const sale = await createSale(db, owner, {
      items: [{ productId: p.id, qty: 1 }],
      methodCode: "cash",
      isCredit: true,
      memberId: m.id,
    });
    expect(sale.isCredit).toBe(true);

    const debt = getMemberStoreDebtTotal(db, owner, m.id);
    expect(debt).toBe(10000);
  });

  it("repays a store debt partially", async () => {
    const m = await member();
    const p = await seedProduct({ stockQty: 5, priceMinor: 10000 });
    const sale = await createSale(db, owner, {
      items: [{ productId: p.id, qty: 1 }],
      methodCode: "cash",
      isCredit: true,
      memberId: m.id,
    });

    const debtRow = db.first<{ id: string }>("SELECT id FROM store_debts WHERE sale_id = ?", [sale.id]);
    const result = await repayStoreDebt(db, owner, {
      debtId: debtRow!.id,
      amountMinor: 5000,
      methodCode: "cash",
    });
    expect(result.paidMinor).toBe(5000);
    expect(result.status).toBe("open");
  });
});

describe("void sale", () => {
  it("voids a sale, reverses stock and marks status", async () => {
    const p = await seedProduct({ stockQty: 10, priceMinor: 10000 });
    const sale = await createSale(db, owner, {
      items: [{ productId: p.id, qty: 3 }],
      methodCode: "cash",
    });
    expect(sale.status).toBe("completed");

    await voidStoreSale(db, owner, sale.id, "إلغاء البيع بالخطأ");

    const getSaleResult = getSale(db, owner, sale.id);
    expect(getSaleResult.status).toBe("voided");

    const movements = listStockMovements(db, owner, { productId: p.id });
    const correction = movements.find((m) => m.movementType === "count_correction");
    expect(correction).toBeDefined();
    expect(correction!.delta).toBe(3);
  });
});

describe("store stats", () => {
  it("returns stats for owner", async () => {
    const stats = getStoreStats(db, owner, {
      fromKey: addDaysKey(todayKey(), -30),
      toKey: todayKey(),
    });
    expect(stats).toHaveProperty("salesCount");
    expect(stats).toHaveProperty("lowStockCount");
    expect(stats).toHaveProperty("revenueMinor");
  });

  it("allows reception to view basic stats and denies unauthorized roles (R8.1)", async () => {
    const stats = getStoreStats(db, reception, {
      fromKey: addDaysKey(todayKey(), -30),
      toKey: todayKey(),
    });
    expect(stats).toHaveProperty("salesCount");

    const trainerUser = await createUser(db, owner, {
      username: "trainer_stats",
      password: "TrainerPass@2026",
      fullName: "مدرب متجر",
      roleId: "trainer",
    });
    const trainer = buildActor(trainerUser);
    expect(() =>
      getStoreStats(db, trainer, {
        fromKey: addDaysKey(todayKey(), -30),
        toKey: todayKey(),
      }),
    ).toThrow();
  });
});

describe("permission denials", () => {
  it("reception cannot create products", async () => {
    await expect(
      createProduct(db, reception, { name: "ممنوع", costMinor: 1000, priceMinor: 2000 }),
    ).rejects.toThrow();
  });
});

describe("returns", () => {
  it("returns a partial quantity, restocks and records movement", async () => {
    const p = await seedProduct({ stockQty: 10, priceMinor: 10000, costMinor: 5000 });
    const sale = await createSale(db, owner, {
      items: [{ productId: p.id, qty: 4 }],
      methodCode: "cash",
    });
    const item = getSale(db, owner, sale.id).items[0];

    const ret = await returnStoreSale(db, owner, {
      saleId: sale.id,
      lines: [{ saleItemId: item.id, qty: 1 }],
      reason: "استبدال",
    });

    expect(ret.returnNo).toMatch(/^(?:[A-Z0-9]{1,6}-)+SRT-\d{4}-\d{6}$/);
    expect(ret.totalMinor).toBe(1 * 10000);
    expect(ret.items.length).toBe(1);
    expect(ret.items[0].productId).toBe(p.id);

    // stock restored by 1
    expect(getProduct(db, owner, p.id).stockQty).toBe(7); // 10 - 4 + 1

    // movement recorded as 'return'
    const movements = listStockMovements(db, owner, { productId: p.id });
    expect(movements.some((m) => m.movementType === "return" && m.delta === 1)).toBe(true);

    // listStoreReturns shows it
    const listed = listStoreReturns(db, owner, {});
    expect(listed.items.some((r) => r.id === ret.id)).toBe(true);
  });

  it("blocks returning more than the remaining quantity", async () => {
    const p = await seedProduct({ stockQty: 10, priceMinor: 10000 });
    const sale = await createSale(db, owner, {
      items: [{ productId: p.id, qty: 2 }],
      methodCode: "cash",
    });
    const item = getSale(db, owner, sale.id).items[0];

    await returnStoreSale(db, owner, {
      saleId: sale.id,
      lines: [{ saleItemId: item.id, qty: 1 }],
    });

    await expect(
      returnStoreSale(db, owner, {
        saleId: sale.id,
        lines: [{ saleItemId: item.id, qty: 2 }],
      }),
    ).rejects.toThrow();
  });

  it("return on a credit sale reduces the debt instead of paying cash", async () => {
    const m = await member();
    const p = await seedProduct({ stockQty: 5, priceMinor: 10000 });
    const sale = await createSale(db, owner, {
      items: [{ productId: p.id, qty: 1 }],
      methodCode: "cash",
      isCredit: true,
      memberId: m.id,
    });
    const item = getSale(db, owner, sale.id).items[0];
    const ret = await returnStoreSale(db, owner, {
      saleId: sale.id,
      lines: [{ saleItemId: item.id, qty: 1 }],
    });
    expect(ret.totalMinor).toBe(10000);
    const after = getSale(db, owner, sale.id);
    expect(after.debtStatus).toBe("settled");
    expect(after.debtRemainingMinor).toBe(0);
    expect(db.count("SELECT COUNT(*) FROM financial_ledger WHERE entry_type = 'refund'")).toBe(0);
  });

  it("voiding a sale after a return restocks only unreturned qty", async () => {
    const p = await seedProduct({ stockQty: 10, priceMinor: 10000 });
    const sale = await createSale(db, owner, {
      items: [{ productId: p.id, qty: 3 }],
      methodCode: "cash",
    });
    const item = getSale(db, owner, sale.id).items[0];
    await returnStoreSale(db, owner, {
      saleId: sale.id,
      lines: [{ saleItemId: item.id, qty: 1 }],
    });

    // stock: 10 - 3 + 1 = 8
    expect(getProduct(db, owner, p.id).stockQty).toBe(8);

    await voidStoreSale(db, owner, sale.id, "إلغاء");
    // void restocks the unreturned 2 => 10
    expect(getProduct(db, owner, p.id).stockQty).toBe(10);
  });

  it("denies reception from returning", async () => {
    const p = await seedProduct({ stockQty: 5, priceMinor: 10000 });
    const sale = await createSale(db, owner, {
      items: [{ productId: p.id, qty: 1 }],
      methodCode: "cash",
    });
    const item = getSale(db, owner, sale.id).items[0];
    await expect(
      returnStoreSale(db, reception, {
        saleId: sale.id,
        lines: [{ saleItemId: item.id, qty: 1 }],
      }),
    ).rejects.toThrow();
  });
});

describe("lost stock", () => {
  it("loses stock via adjustStock and records a lost movement", async () => {
    const p = await seedProduct({ stockQty: 10 });
    await adjustStock(db, owner, {
      productId: p.id,
      movementType: "lost",
      delta: -3,
      notes: "ضائع",
    });
    expect(getProduct(db, owner, p.id).stockQty).toBe(7);
    const movements = listStockMovements(db, owner, { productId: p.id });
    expect(movements.some((m) => m.movementType === "lost" && m.delta === -3)).toBe(true);
  });
});

describe("store reports", () => {
  it("daily sales report nets returns", async () => {
    const p = await seedProduct({ stockQty: 20, priceMinor: 10000, costMinor: 4000 });
    const sale = await createSale(db, owner, {
      items: [{ productId: p.id, qty: 2 }],
      methodCode: "cash",
    });
    const item = getSale(db, owner, sale.id).items[0];
    await returnStoreSale(db, owner, {
      saleId: sale.id,
      lines: [{ saleItemId: item.id, qty: 1 }],
    });

    const day = todayKey();
    const rows = getDailySalesReport(db, owner, { fromKey: day, toKey: day });
    const row = rows.find((r) => r.dateKey === day);
    expect(row).toBeDefined();
    expect(row!.salesCount).toBe(1);
    expect(row!.returnsCount).toBe(1);
    expect(row!.netMinor).toBe(10000); // 2*10000 - 1*10000
  });

  it("product sales report shows best-seller with net units", async () => {
    const p = await seedProduct({ stockQty: 20, priceMinor: 10000, costMinor: 4000 });
    const sale = await createSale(db, owner, {
      items: [{ productId: p.id, qty: 3 }],
      methodCode: "cash",
    });
    const item = getSale(db, owner, sale.id).items[0];
    await returnStoreSale(db, owner, {
      saleId: sale.id,
      lines: [{ saleItemId: item.id, qty: 1 }],
    });

    const day = todayKey();
    const rows = getProductSalesReport(db, owner, { fromKey: day, toKey: day });
    const row = rows.find((r) => r.productId === p.id);
    expect(row).toBeDefined();
    expect(row!.unitsSold).toBe(3);
    expect(row!.unitsReturned).toBe(1);
    expect(row!.netUnits).toBe(2);
  });

  it("stock value aggregates on-hand inventory", async () => {
    const p = await seedProduct({ stockQty: 10, priceMinor: 10000, costMinor: 4000 });
    const value = getStockValue(db, owner);
    expect(value.productCount).toBeGreaterThanOrEqual(1);
    expect(value.totalCostMinor).toBeGreaterThanOrEqual(10 * 4000);
    expect(value.potentialRetailMinor).toBeGreaterThanOrEqual(10 * 10000);
  });

  it("low-stock products flags stocked-at-or-below-min", async () => {
    await seedProduct({ stockQty: 3, minStockQty: 5 }); // below min
    await seedProduct({ stockQty: 5, minStockQty: 5 }); // at min
    await seedProduct({ stockQty: 50, minStockQty: 5 }); // fine
    const low = listLowStockProducts(db, owner, {});
    expect(low.length).toBeGreaterThanOrEqual(2);
  });

  it("denies reception from reports", () => {
    const day = todayKey();
    expect(() => getDailySalesReport(db, reception, { fromKey: day, toKey: day })).toThrow();
    expect(() => getProductSalesReport(db, reception, { fromKey: day, toKey: day })).toThrow();
    expect(() => getStockValue(db, reception)).toThrow();
    expect(() => listLowStockProducts(db, reception, {})).toThrow();
  });

  it("unsettled credit return reduces debt; settled credit return refunds cash", async () => {
    const m = await member();
    const p = await seedProduct({ stockQty: 10, priceMinor: 5000 });
    const sale = await createSale(db, owner, {
      items: [{ productId: p.id, qty: 2 }],
      methodCode: "cash",
      isCredit: true,
      memberId: m.id,
    });

    const item = getSale(db, owner, sale.id).items[0];

    // Unsettled credit return reduces the outstanding debt (100.00 -> 50.00)
    const firstReturn = await returnStoreSale(db, owner, {
      saleId: sale.id,
      lines: [{ saleItemId: item.id, qty: 1 }],
    });
    expect(firstReturn.totalMinor).toBe(5000);
    expect(getSale(db, owner, sale.id).debtRemainingMinor).toBe(5000);

    // Now repay the remaining debt
    const debtRow = db.first<{ id: string }>("SELECT id FROM store_debts WHERE sale_id = ?", [sale.id]);
    await repayStoreDebt(db, owner, {
      debtId: debtRow!.id,
      amountMinor: 5000,
      methodCode: "cash",
    });

    // Verify debt is now settled
    const updatedDebt = db.first<{ status: string }>("SELECT status FROM store_debts WHERE id = ?", [debtRow!.id]);
    expect(updatedDebt?.status).toBe("settled");

    // Returning the settled credit sale should now succeed!
    const returnRes = await returnStoreSale(db, owner, {
      saleId: sale.id,
      lines: [{ saleItemId: item.id, qty: 1 }],
    });
    expect(returnRes.totalMinor).toBe(5000);
    expect(returnRes.returnNo).toBeDefined();

    // Verify member sales filtering works
    const memberSales = listSales(db, owner, { memberId: m.id });
    expect(memberSales.items.some((s) => s.id === sale.id)).toBe(true);
    const found = memberSales.items.find((s) => s.id === sale.id);
    expect(found?.isCredit).toBe(true);
    expect(found?.debtStatus).toBe("settled");
  });
});

