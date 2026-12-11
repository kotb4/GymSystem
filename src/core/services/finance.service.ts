import { nowStamp, todayKey } from "@/core/dates";
import { errValidation } from "@/core/errors";
import { requirePermission, type ServiceActor } from "@/core/permissions";
import type { Db } from "@/db/engine";
import { assertDepartmentAccess, memberDepartmentById } from "./department";

/** Outstanding balances for one member across gym subscriptions + store debts. */
export interface OutstandingSubscriptionItem {
  subscriptionId: string;
  planName: string;
  startDate: string;
  endDate: string;
  priceMinor: number;
  paidMinor: number;
  discountMinor: number;
  remainingMinor: number;
}

export interface OutstandingStoreDebtItem {
  debtId: string;
  saleId: string;
  saleNo: string;
  createdAt: string;
  originalMinor: number;
  paidMinor: number;
  remainingMinor: number;
}

export interface MemberOutstanding {
  subscriptionsMinor: number;
  storeMinor: number;
  totalMinor: number;
  subscriptions: OutstandingSubscriptionItem[];
  storeDebts: OutstandingStoreDebtItem[];
}

export function getMemberOutstanding(
  db: Db,
  actor: ServiceActor,
  memberId: string,
): MemberOutstanding {
  requirePermission(actor, "members.view");
  assertDepartmentAccess(actor, memberDepartmentById(db, memberId));

  const subRows = db.all<{
    id: string;
    plan_name: string | null;
    start_date: string;
    end_date: string;
    price: number;
    paid: number | null;
    disc: number | null;
  }>(
    `WITH paid AS (
      SELECT subscription_id, SUM(paid_amount_minor - COALESCE(refunded_amount_minor, 0)) AS p, SUM(discount_amount_minor) AS d
      FROM payments
      WHERE status IN ('partial', 'paid')
      GROUP BY subscription_id
    )
    SELECT
      s.id,
      p.name AS plan_name,
      s.start_date,
      s.end_date,
      s.price,
      paid.p AS paid,
      paid.d AS disc
    FROM member_subscriptions s
    JOIN membership_plans p ON p.id = s.plan_id
    LEFT JOIN paid ON paid.subscription_id = s.id
    WHERE s.member_id = ? AND s.status = 'active'`,
    [memberId],
  );

  const subscriptions: OutstandingSubscriptionItem[] = [];
  let subsTotal = 0;

  for (const row of subRows) {
    const priceMinor = Math.round(Number(row.price) * 100);
    const paidMinor = Number(row.paid ?? 0);
    const discountMinor = Number(row.disc ?? 0);
    const remainingMinor = Math.max(0, priceMinor - paidMinor - discountMinor);
    if (remainingMinor > 0) {
      subsTotal += remainingMinor;
      subscriptions.push({
        subscriptionId: row.id,
        planName: row.plan_name ?? "—",
        startDate: row.start_date,
        endDate: row.end_date,
        priceMinor,
        paidMinor,
        discountMinor,
        remainingMinor,
      });
    }
  }

  const debtRows = db.all<{
    id: string;
    sale_id: string;
    sale_no: string | null;
    created_at: string;
    original_minor: number;
    paid_minor: number;
  }>(
    `SELECT d.id, d.sale_id, s.sale_no, d.created_at, d.original_minor, d.paid_minor
    FROM store_debts d
    JOIN store_sales s ON s.id = d.sale_id
    WHERE d.member_id = ? AND d.status = 'open'
    ORDER BY d.created_at ASC`,
    [memberId],
  );

  const storeDebts: OutstandingStoreDebtItem[] = [];
  let storeTotal = 0;

  for (const row of debtRows) {
    const orig = Number(row.original_minor);
    const paid = Number(row.paid_minor);
    const remainingMinor = Math.max(0, orig - paid);
    if (remainingMinor > 0) {
      storeTotal += remainingMinor;
      storeDebts.push({
        debtId: row.id,
        saleId: row.sale_id,
        saleNo: row.sale_no ?? "—",
        createdAt: row.created_at,
        originalMinor: orig,
        paidMinor: paid,
        remainingMinor,
      });
    }
  }

  return {
    subscriptionsMinor: subsTotal,
    storeMinor: storeTotal,
    totalMinor: subsTotal + storeTotal,
    subscriptions,
    storeDebts,
  };
}

export interface MethodBreakdownRow {
  methodCode: string;
  methodLabel: string;
  inflowMinor: number;
  outflowMinor: number;
}

export interface FinanceOverview {
  todayInMinor: number;
  todayOutMinor: number;
  todayRefundsMinor: number;
  todayNetMinor: number;
  todayPaymentsCount: number;
  monthInMinor: number;
  monthOutMinor: number;
  monthRefundsMinor: number;
  monthNetMinor: number;
  monthPaymentsCount: number;
  byMethodToday: MethodBreakdownRow[];
}

function rangeCondition(fromStamp: string, toStamp: string): { where: string; params: string[] } {
  return {
    where: "occurred_at > ? AND occurred_at <= ?",
    params: [fromStamp, toStamp],
  };
}

function dayStartStamp(dateKey: string): string {
  return `${dateKey} 00:00:00`;
}

function sumBetween(
  db: Db,
  fromStamp: string,
  toStamp: string,
): { inMinor: number; outMinor: number; refunds: number; payments: number } {
  const row = db.first<{ inflow: number; outflow: number; refunds: number; pay_count: number }>(
    `SELECT
      COALESCE(SUM(CASE WHEN l.direction = 1 AND l.ref_table != 'cash_sessions' AND l.entry_type NOT IN ('refund', 'reversal_payment') THEN l.amount_minor ELSE 0 END), 0) AS inflow,
      COALESCE(SUM(CASE WHEN l.direction = -1 AND l.ref_table != 'cash_sessions' AND l.entry_type NOT IN ('refund', 'reversal_expense') THEN l.amount_minor ELSE 0 END), 0) AS outflow,
      COALESCE(SUM(CASE WHEN l.entry_type = 'refund' THEN l.amount_minor ELSE 0 END), 0) AS refunds,
      COALESCE(SUM(CASE WHEN l.entry_type = 'payment' AND l.ref_table != 'cash_sessions' THEN 1 ELSE 0 END), 0) AS pay_count
    FROM financial_ledger l
    LEFT JOIN payments _lp ON l.ref_table = 'payments' AND l.ref_id IN (_lp.id, 'void:' || _lp.id, 'cancel:' || _lp.id)
    LEFT JOIN member_subscriptions _ls ON _lp.subscription_id = _ls.id AND _ls.status = 'cancelled'
    LEFT JOIN payment_refunds _lr ON l.ref_table = 'payment_refunds' AND l.ref_id = _lr.id
    LEFT JOIN payments _lpr ON _lr.payment_id = _lpr.id
    LEFT JOIN member_subscriptions _lsr ON _lpr.subscription_id = _lsr.id AND _lsr.status = 'cancelled'
    WHERE ${rangeCondition(fromStamp, toStamp).where} AND _ls.id IS NULL AND _lsr.id IS NULL`,
    [fromStamp, toStamp],
  );
  return {
    inMinor: Number(row?.inflow ?? 0),
    outMinor: Number(row?.outflow ?? 0),
    refunds: Number(row?.refunds ?? 0),
    payments: Number(row?.pay_count ?? 0),
  };
}

function methodBreakdown(db: Db, fromStamp: string, toStamp: string): MethodBreakdownRow[] {
  const rows = db.all<{
    method_code: string;
    label_ar: string | null;
    inflow: number;
    outflow: number;
  }>(
    `SELECT l.method_code, pm.label_ar AS label_ar,
      COALESCE(SUM(CASE WHEN l.direction = 1 AND l.ref_table != 'cash_sessions' AND l.entry_type NOT IN ('refund', 'reversal_payment') THEN l.amount_minor ELSE 0 END), 0) AS inflow,
      COALESCE(SUM(CASE WHEN l.direction = -1 AND l.ref_table != 'cash_sessions' AND l.entry_type NOT IN ('refund', 'reversal_expense') THEN l.amount_minor ELSE 0 END), 0) AS outflow
    FROM financial_ledger l
    LEFT JOIN payment_methods pm ON pm.code = l.method_code
    LEFT JOIN payments _lp ON l.ref_table = 'payments' AND l.ref_id IN (_lp.id, 'void:' || _lp.id, 'cancel:' || _lp.id)
    LEFT JOIN member_subscriptions _ls ON _lp.subscription_id = _ls.id AND _ls.status = 'cancelled'
    LEFT JOIN payment_refunds _lr ON l.ref_table = 'payment_refunds' AND l.ref_id = _lr.id
    LEFT JOIN payments _lpr ON _lr.payment_id = _lpr.id
    LEFT JOIN member_subscriptions _lsr ON _lpr.subscription_id = _lsr.id AND _lsr.status = 'cancelled'
    WHERE ${rangeCondition(fromStamp, toStamp).where} AND _ls.id IS NULL AND _lsr.id IS NULL
    GROUP BY l.method_code
    ORDER BY inflow DESC, outflow DESC`,
    [fromStamp, toStamp],
  );
  return rows.map((r) => ({
    methodCode: r.method_code,
    methodLabel: r.label_ar ?? r.method_code,
    inflowMinor: Number(r.inflow),
    outflowMinor: Number(r.outflow),
  }));
}

export interface PaymentMethodsQuery {
  fromKey?: string;
  toKey?: string;
  box?: "all" | "gym" | "store";
}

export interface PaymentMethodSummaryItem {
  code: string;
  labelAr: string;
  inflowMinor: number;
  outflowMinor: number;
  netMinor: number;
  count: number;
  percentage: number;
}

export interface PaymentMethodsBreakdownResult {
  methods: PaymentMethodSummaryItem[];
  totalInflowMinor: number;
  totalOutflowMinor: number;
  totalNetMinor: number;
  totalCount: number;
  fromKey: string;
  toKey: string;
  box: "all" | "gym" | "store";
}

export function getPaymentMethodsBreakdown(
  db: Db,
  actor: ServiceActor,
  query: PaymentMethodsQuery = {},
): PaymentMethodsBreakdownResult {
  requirePermission(actor, "payments.view");

  const today = todayKey();
  const fromKey = query.fromKey && query.fromKey.trim() !== "" ? query.fromKey.trim() : today;
  const toKey = query.toKey && query.toKey.trim() !== "" ? query.toKey.trim() : today;
  const box = query.box && query.box !== "all" ? query.box : "all";

  const fromStamp = `${fromKey} 00:00:00`;
  const toStamp = `${toKey} 23:59:59`;

  const boxClause = box !== "all" ? " AND l.box = ?" : "";
  const boxParams = box !== "all" ? [box] : [];

  const rows = db.all<{
    method_code: string;
    label_ar: string | null;
    inflow: number;
    outflow: number;
    cnt: number;
  }>(
    `SELECT
       l.method_code,
       pm.label_ar,
       COALESCE(SUM(CASE WHEN l.direction = 1 THEN l.amount_minor ELSE 0 END), 0) AS inflow,
       COALESCE(SUM(CASE WHEN l.direction = -1 THEN l.amount_minor ELSE 0 END), 0) AS outflow,
       COUNT(*) AS cnt
     FROM financial_ledger l
     LEFT JOIN payment_methods pm ON pm.code = l.method_code
     LEFT JOIN payments _lp ON l.ref_table = 'payments' AND l.ref_id IN (_lp.id, 'void:' || _lp.id, 'cancel:' || _lp.id)
     LEFT JOIN member_subscriptions _ls ON _lp.subscription_id = _ls.id AND _ls.status = 'cancelled'
     LEFT JOIN payment_refunds _lr ON l.ref_table = 'payment_refunds' AND l.ref_id = _lr.id
     LEFT JOIN payments _lpr ON _lr.payment_id = _lpr.id
     LEFT JOIN member_subscriptions _lsr ON _lpr.subscription_id = _lsr.id AND _lsr.status = 'cancelled'
     WHERE l.occurred_at >= ? AND l.occurred_at <= ?${boxClause} AND _ls.id IS NULL AND _lsr.id IS NULL
     GROUP BY l.method_code
     ORDER BY inflow DESC, cnt DESC`,
    [fromStamp, toStamp, ...boxParams],
  );

  const allMethods = db.all<{ code: string; label_ar: string }>(
    "SELECT code, label_ar FROM payment_methods WHERE is_active = 1 ORDER BY sort_order ASC",
  );

  let totalInflowMinor = 0;
  let totalOutflowMinor = 0;
  let totalCount = 0;

  for (const r of rows) {
    totalInflowMinor += Number(r.inflow ?? 0);
    totalOutflowMinor += Number(r.outflow ?? 0);
    totalCount += Number(r.cnt ?? 0);
  }

  const map = new Map<string, { labelAr: string; inflow: number; outflow: number; count: number }>();
  for (const m of allMethods) {
    map.set(m.code, { labelAr: m.label_ar, inflow: 0, outflow: 0, count: 0 });
  }

  for (const r of rows) {
    const existing = map.get(r.method_code);
    const inflow = Number(r.inflow ?? 0);
    const outflow = Number(r.outflow ?? 0);
    const count = Number(r.cnt ?? 0);
    if (existing) {
      existing.inflow = inflow;
      existing.outflow = outflow;
      existing.count = count;
      if (r.label_ar) existing.labelAr = r.label_ar;
    } else {
      map.set(r.method_code, {
        labelAr: r.label_ar ?? r.method_code,
        inflow,
        outflow,
        count,
      });
    }
  }

  const methods: PaymentMethodSummaryItem[] = Array.from(map.entries()).map(([code, data]) => {
    const netMinor = data.inflow - data.outflow;
    const percentage = totalInflowMinor > 0 ? Math.round((data.inflow / totalInflowMinor) * 1000) / 10 : 0;
    return {
      code,
      labelAr: data.labelAr,
      inflowMinor: data.inflow,
      outflowMinor: data.outflow,
      netMinor,
      count: data.count,
      percentage,
    };
  });

  return {
    methods,
    totalInflowMinor,
    totalOutflowMinor,
    totalNetMinor: totalInflowMinor - totalOutflowMinor,
    totalCount,
    fromKey,
    toKey,
    box,
  };
}

export function getFinanceOverview(
  db: Db,
  actor: ServiceActor,
  todayKeyStr: string = todayKey(),
  monthStartKey: string = `${todayKey().slice(0, 7)}-01`,
): FinanceOverview {
  requirePermission(actor, "payments.view");
  const safeToday = todayKeyStr && todayKeyStr.trim() !== "" ? todayKeyStr.trim() : todayKey();
  const safeMonth = monthStartKey && monthStartKey.trim() !== "" ? monthStartKey.trim() : `${safeToday.slice(0, 7)}-01`;
  const endStamp = nowStamp();
  const today = sumBetween(db, dayStartStamp(safeToday), endStamp);
  const month = sumBetween(db, dayStartStamp(safeMonth), endStamp);
  return {
    todayInMinor: today.inMinor,
    todayOutMinor: today.outMinor,
    todayRefundsMinor: today.refunds,
    todayNetMinor: today.inMinor - today.refunds - today.outMinor,
    todayPaymentsCount: today.payments,
    monthInMinor: month.inMinor,
    monthOutMinor: month.outMinor,
    monthRefundsMinor: month.refunds,
    monthNetMinor: month.inMinor - month.refunds - month.outMinor,
    monthPaymentsCount: month.payments,
    byMethodToday: methodBreakdown(db, dayStartStamp(todayKeyStr), endStamp),
  };
}

export interface LedgerEntry {
  id: number;
  entryType: string;
  refTable: string;
  refId: string;
  memberId: string | null;
  memberName: string | null;
  memberCode: string | null;
  methodCode: string;
  methodLabel: string;
  direction: 1 | -1;
  amountMinor: number;
  box: "gym" | "store";
  createdById: string;
  createdByName: string;
  occurredAt: string;
}

export interface LedgerListQuery {
  page?: number;
  pageSize?: number;
  fromKey?: string;
  toKey?: string;
  createdBy?: string;
  box?: "gym" | "store" | "all";
  methodCode?: string;
  entryType?: string;
  direction?: 1 | -1 | "all";
  memberId?: string;
}

export function listLedgerEntries(
  db: Db,
  actor: ServiceActor,
  query: LedgerListQuery = {},
): { items: LedgerEntry[]; total: number; totalInMinor: number; totalOutMinor: number } {
  requirePermission(actor, "reports.view");
  const page = Math.max(1, query.page ?? 1);
  const pageSize = Math.min(200, Math.max(1, query.pageSize ?? 50));
  const conditions: string[] = [];
  const params: Array<string | number> = [];

  if (query.fromKey && query.fromKey.trim() !== "") {
    conditions.push("l.occurred_at >= ?");
    params.push(dayStartStamp(query.fromKey));
  }
  if (query.toKey && query.toKey.trim() !== "") {
    conditions.push("l.occurred_at < ?");
    params.push(nextDayStart(query.toKey));
  }
  if (query.createdBy && query.createdBy.trim() !== "" && query.createdBy !== "all") {
    conditions.push("l.created_by = ?");
    params.push(query.createdBy);
  }
  if (query.box && query.box !== "all") {
    conditions.push("l.box = ?");
    params.push(query.box);
  }
  if (query.methodCode && query.methodCode.trim() !== "" && query.methodCode !== "all") {
    conditions.push("l.method_code = ?");
    params.push(query.methodCode);
  }
  if (query.entryType && query.entryType.trim() !== "" && query.entryType !== "all") {
    conditions.push("l.entry_type = ?");
    params.push(query.entryType);
  }
  if (query.direction !== undefined && query.direction !== "all") {
    conditions.push("l.direction = ?");
    params.push(Number(query.direction));
  }
  if (query.memberId && query.memberId.trim() !== "") {
    conditions.push("l.member_id = ?");
    params.push(query.memberId);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  // Aggregate totals for the filtered range
  const summaryRow = db.first<{ in_minor: number; out_minor: number; count_all: number }>(
    `SELECT
      COUNT(*) AS count_all,
      COALESCE(SUM(CASE WHEN l.direction = 1 THEN l.amount_minor ELSE 0 END), 0) AS in_minor,
      COALESCE(SUM(CASE WHEN l.direction = -1 THEN l.amount_minor ELSE 0 END), 0) AS out_minor
     FROM financial_ledger l
     ${where}`,
    params,
  );
  const total = Number(summaryRow?.count_all ?? 0);
  const totalInMinor = Number(summaryRow?.in_minor ?? 0);
  const totalOutMinor = Number(summaryRow?.out_minor ?? 0);

  const rows = db.all<{
    id: number;
    entry_type: string;
    ref_table: string;
    ref_id: string;
    member_id: string | null;
    member_name: string | null;
    member_code: string | null;
    method_code: string;
    method_label: string | null;
    direction: number;
    amount_minor: number;
    occurred_at: string;
    box: string;
    created_by: string;
    creator_name: string | null;
  }>(
    `SELECT
      l.*,
      u.full_name AS creator_name,
      m.full_name AS member_name,
      m.member_code AS member_code,
      pm.label_ar AS method_label
    FROM financial_ledger l
    LEFT JOIN users u ON u.id = l.created_by
    LEFT JOIN members m ON m.id = l.member_id
    LEFT JOIN payment_methods pm ON pm.code = l.method_code
    ${where}
    ORDER BY l.id DESC
    LIMIT ? OFFSET ?`,
    [...params, pageSize, (page - 1) * pageSize],
  );

  return {
    items: rows.map((r) => ({
      id: Number(r.id),
      entryType: r.entry_type,
      refTable: r.ref_table,
      refId: r.ref_id,
      memberId: r.member_id,
      memberName: r.member_name ?? null,
      memberCode: r.member_code ?? null,
      methodCode: r.method_code,
      methodLabel: r.method_label ?? r.method_code,
      direction: Number(r.direction) === -1 ? -1 : 1,
      amountMinor: Number(r.amount_minor),
      box: r.box === "store" ? "store" : "gym",
      createdById: r.created_by,
      createdByName: r.creator_name ?? r.created_by,
      occurredAt: r.occurred_at,
    })),
    total,
    totalInMinor,
    totalOutMinor,
  };
}

function nextDayStart(key: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) throw errValidation("errors.invalidDate");
  const date = new Date(`${key}T00:00:00`);
  date.setDate(date.getDate() + 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate(),
  ).padStart(2, "0")} 00:00:00`;
}
