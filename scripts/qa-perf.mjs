#!/usr/bin/env node
/**
 * QA Phase 4: Performance & large-dataset check.
 * Seeds 5,000 members / 5,000 active subscriptions / 20,000 attendance logs /
 * 10,000 payments + ledger entries into an ISOLATED throwaway DB (never
 * production data), then measures API latency (median of 3) + UI render
 * responsiveness + verifies expected SQLite indexes exist.
 *
 * Run from repo root: node scripts/qa-perf.mjs
 */
import { spawn } from "node:child_process";
import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import { chromium } from "playwright";
import { setTimeout as wait } from "node:timers/promises";

const HOST = "127.0.0.1";
const OWNER_PASSWORD = "PerfOwner#2026";
const results = [];
let passed = 0;
let failed = 0;
function record(name, ok, detail = "") {
  results.push({ name, ok });
  ok ? passed++ : failed++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`);
}
async function t(name, fn) {
  try {
    const d = await fn();
    record(name, true, typeof d === "string" ? d : "");
  } catch (e) {
    record(name, false, String(e?.message ?? e).slice(0, 400));
  }
}
function assert_(c, m) {
  if (!c) throw new Error(m);
}
const sleep = (ms) => wait(ms);

const PORT = await new Promise((resolve, reject) => {
  const srv = http.createServer();
  srv.listen(0, HOST, () => { const p = srv.address().port; srv.close(() => resolve(p)); });
  srv.on("error", reject);
});
const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "gym-perf-"));
const BASE = `http://${HOST}:${PORT}`;

function spawnServer() {
  const child = spawn(process.execPath, ["dist-server/index.cjs"], {
    stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env, GYMSYSTEM_PORT: String(PORT), GYMSYSTEM_HOST: HOST, GYMSYSTEM_DATA_DIR: dataDir, GYMGATE_DATA_DIR: dataDir, GYMSYSTEM_NO_OPEN: "1" },
  });
  child.stdout.on("data", () => {});
  child.stderr.on("data", () => {});
  return child;
}
async function waitHealthy() {
  for (let i = 0; i < 240; i++) {
    try { if ((await fetch(`${BASE}/api/health`)).ok) return; } catch {}
    await sleep(250);
  }
  throw new Error("server did not become healthy");
}

let cookie = "";
async function rpc(service, fn, args = []) {
  const res = await fetch(`${BASE}/api/rpc`, {
    method: "POST",
    headers: { "content-type": "application/json", cookie: cookie ? `gymsystem_session=${cookie}` : "" },
    body: JSON.stringify({ service, fn, args }),
  });
  const json = await res.json().catch(() => null);
  return { status: res.status, ok: json?.ok === true, result: json?.result, error: json?.error ?? null };
}
const median = (arr) => {
  const s = [...arr].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
};
async function measure(label, fn, runs = 3) {
  const samples = [];
  let lastResult = null;
  for (let i = 0; i < runs; i++) {
    const t0 = Date.now();
    lastResult = await fn();
    samples.push(Date.now() - t0);
  }
  const p50 = median(samples);
  console.log(`      ${label}: median ${p50}ms (samples ${samples.join(", ")})`);
  return { ms: p50, result: lastResult };
}

// ---------------------------------------------------------------- boot #1 ----
let child = spawnServer();
await waitHealthy();

const setupRes = await fetch(`${BASE}/api/auth/setup`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ input: { gymName: "جيم الأداء", ownerFullName: "مالك الأداء", username: "perfowner", password: OWNER_PASSWORD, phone: "01000000001" } }),
});
assert_((await setupRes.json())?.ok === true, "owner setup failed");
const loginRes = await fetch(`${BASE}/api/auth/login`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ input: { username: "perfowner", password: OWNER_PASSWORD } }),
});
for (const sc of loginRes.headers.getSetCookie?.() ?? []) {
  const [pair] = sc.split(";");
  if (pair.startsWith("gymsystem_session")) cookie = pair.slice(pair.indexOf("=") + 1);
}
assert_(cookie, "no session cookie after login");

const planRes = await rpc("plans", "createPlan", [{ name: "باقة الأداء 30 يوم", durationDays: 30, price: 100, kind: "time" }]);
assert_(planRes.ok, `createPlan failed: ${JSON.stringify(planRes.error)}`);
const planId = planRes.result.id;

// stop server so we can seed the SQLite file directly
child.kill();
await wait(1200);

// ---------------------------------------------------------------- seeding ----
const N_MEMBERS = 5000;
const N_ATT = 20000;
const N_PAY = 10000;
const dbPath = path.join(dataDir, "Database", "gym.db");
assert_(fs.existsSync(dbPath), `DB missing at ${dbPath}`);
console.log(`# seeding ${N_MEMBERS} members, ${N_ATT} attendance, ${N_PAY} payments into ${dbPath}`);

const { DatabaseSync } = await import("node:sqlite");
const db = new DatabaseSync(dbPath);
db.exec("PRAGMA journal_mode = WAL");
db.exec("PRAGMA synchronous = OFF");
db.exec("PRAGMA foreign_keys = ON");

// verify every NOT NULL column without default is covered by the INSERT statements
function reqCols(table) {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all();
  return cols.filter((c) => c.notnull && !c.pk && (c.dflt_value === null || c.dflt_value === undefined)).map((c) => c.name);
}
function colsOf(insertSql) {
  const m = insertSql.match(/^\s*INSERT INTO \w+ \(([^)]+)\)/);
  if (!m) throw new Error("cannot parse insert columns");
  return m[1].split(",").map((s) => s.trim());
}
function checkCols(table, insertSql) {
  const covered = new Set(colsOf(insertSql));
  const missing = reqCols(table).filter((c) => !covered.has(c));
  assert_(missing.length === 0, `${table} has unhandled NOT NULL columns: ${missing.join(",")}`);
}
const ownerRow = db.prepare("SELECT id FROM users WHERE username = 'perfowner'").get();
assert_(ownerRow, "owner row missing");
const ownerId = ownerRow.id;
const now = new Date();
const stamp = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}:${String(d.getSeconds()).padStart(2, "0")}`;
const daysAgoStamp = (days, hour = 10, min = 0) => {
  const d = new Date(now.getTime() - days * 86400000);
  d.setHours(hour, min, 0, 0);
  return stamp(d);
};
const dateKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const memberInsert = db.prepare(
  "INSERT INTO members (id, member_code, full_name, phone, gender, registration_date, status, department, created_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, 'active', ?, ?, ?, ?)",
);
const cardInsert = db.prepare(
  "INSERT INTO cards (id, barcode_value, status, member_id, assigned_at, created_at, updated_at) VALUES (?, ?, 'assigned', ?, ?, ?, ?)",
);
const subInsert = db.prepare(
  "INSERT INTO member_subscriptions (id, member_id, plan_id, start_date, end_date, price, status, created_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, 100, 'active', ?, ?, ?)",
);
checkCols("attendance", "INSERT INTO attendance (id, member_id, card_id, subscription_id, checkin_at, created_by) VALUES (?, ?, ?, ?, ?, ?)");
checkCols("payments", "INSERT INTO payments (id, member_id, subscription_id, base_amount_minor, discount_kind, discount_input, discount_amount_minor, net_amount_minor, paid_amount_minor, refunded_amount_minor, remaining_amount_minor, method_code, status, paid_at, created_by, created_at, updated_at) VALUES (?, ?, ?, 10000, 'none', 0, 0, 10000, 10000, 0, 0, 'cash', 'paid', ?, ?, ?, ?)");
checkCols("financial_ledger", "INSERT INTO financial_ledger (entry_type, ref_table, ref_id, member_id, method_code, direction, amount_minor, occurred_at, created_by, created_at) VALUES ('payment', 'payments', ?, ?, 'cash', 1, 10000, ?, ?, ?)");
const attInsert = db.prepare(
  "INSERT INTO attendance (id, member_id, card_id, subscription_id, checkin_at, created_by) VALUES (?, ?, ?, ?, ?, ?)",
);
const payInsert = db.prepare(
  "INSERT INTO payments (id, member_id, subscription_id, base_amount_minor, discount_kind, discount_input, discount_amount_minor, net_amount_minor, paid_amount_minor, refunded_amount_minor, remaining_amount_minor, method_code, status, paid_at, created_by, created_at, updated_at) VALUES (?, ?, ?, 10000, 'none', 0, 0, 10000, 10000, 0, 0, 'cash', 'paid', ?, ?, ?, ?)",
);
const ledgerInsert = db.prepare(
  "INSERT INTO financial_ledger (entry_type, ref_table, ref_id, member_id, method_code, direction, amount_minor, occurred_at, created_by, created_at) VALUES ('payment', 'payments', ?, ?, 'cash', 1, 10000, ?, ?, ?)",
);

const t0 = Date.now();
db.exec("BEGIN");
const memberIds = [];
const memberCards = [];
const subIds = [];
const today = dateKey(now);
const startD = dateKey(new Date(now.getTime() - 15 * 86400000));
const endD = dateKey(new Date(now.getTime() + 15 * 86400000));
for (let i = 1; i <= N_MEMBERS; i++) {
  const id = crypto.randomUUID();
  const code = `B1-MEM-${String(i).padStart(6, "0")}`;
  // every 5th member shares a realistic first name for LIKE-search stress
  const name = i % 5 === 0 ? `أحمد الأداء ${i}` : `عضو الأداء ${i}`;
  const phone = `0109${String(1000000 + i).slice(-7)}`;
  const gender = i % 2 === 0 ? "male" : "female";
  const department = ["general", "men", "women"][i % 3];
  const reg = dateKey(new Date(now.getTime() - (20 + (i % 10)) * 86400000));
  memberInsert.run(id, code, name, phone, gender, reg, department, ownerId, daysAgoStamp(20), daysAgoStamp(1));
  const cardId = crypto.randomUUID();
  cardInsert.run(cardId, code, id, daysAgoStamp(20), daysAgoStamp(20), daysAgoStamp(1));
  const subId = crypto.randomUUID();
  subInsert.run(subId, id, planId, startD, endD, ownerId, daysAgoStamp(15), daysAgoStamp(1));
  memberIds.push(id);
  memberCards.push(cardId);
  subIds.push(subId);
}
for (let i = 0; i < N_ATT; i++) {
  const memberId = memberIds[i % 4000];
  const days = 1 + Math.floor((i / 4000) * 45); // 1..45 days ago, never today
  attInsert.run(crypto.randomUUID(), memberId, memberCards[i % 4000], subIds[i % 4000], daysAgoStamp(days, 8 + (i % 12), i % 60), ownerId);
}
for (let i = 0; i < N_PAY; i++) {
  const idx = i % N_MEMBERS;
  const days = 1 + Math.floor((i / N_MEMBERS) * 45);
  const paidAt = daysAgoStamp(days, 9 + (i % 12), i % 60);
  const pid = crypto.randomUUID();
  payInsert.run(pid, memberIds[idx], subIds[idx], paidAt, ownerId, paidAt, paidAt);
  ledgerInsert.run(pid, memberIds[idx], paidAt, ownerId, paidAt);
}
db.exec("COMMIT");
db.prepare("UPDATE counters SET value = ? WHERE name = 'member_code'").run(N_MEMBERS);
db.exec("PRAGMA wal_checkpoint(TRUNCATE)");
db.close();
console.log(`# seeding done in ${((Date.now() - t0) / 1000).toFixed(1)}s`);

// ---------------------------------------------------------------- boot #2 ----
child = spawnServer();
await waitHealthy();
const relogin = await fetch(`${BASE}/api/auth/login`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ input: { username: "perfowner", password: OWNER_PASSWORD } }),
});
for (const sc of relogin.headers.getSetCookie?.() ?? []) {
  const [pair] = sc.split(";");
  if (pair.startsWith("gymsystem_session")) cookie = pair.slice(pair.indexOf("=") + 1);
}
assert_(cookie, "no session cookie after restart");

// ------------------------------------------------------- API measurements ----
const TH = { list: 300, deep: 600, search: 900, smart: 1500, att: 500, report: 2500, dash: 2500, checkin: 500 };
let checkinCode = "";

await t("P1 members.listMembers page1 latency", async () => {
  const m = await measure("listMembers page1", async () => {
    const r = await rpc("members", "listMembers", [{}]);
    assert_(r.ok, JSON.stringify(r.error));
    return r;
  });
  assert_(m.result.result?.total >= N_MEMBERS, `total ${m.result.result?.total}`);
  assert_(m.ms < TH.list, `median ${m.ms}ms > ${TH.list}ms`);
  return `${m.ms}ms`;
});

await t("P2 members.listMembers deep page (page=50, size=50)", async () => {
  const m = await measure("listMembers deep", async () => {
    const r = await rpc("members", "listMembers", [{ page: 50, pageSize: 50 }]);
    assert_(r.ok, JSON.stringify(r.error));
    return r;
  });
  assert_(m.ms < TH.deep, `median ${m.ms}ms > ${TH.deep}ms`);
  return `${m.ms}ms`;
});

await t("P3 members.listMembers search (LIKE '%...%' over 5k)", async () => {
  const m = await measure("search 'الأداء'", async () => {
    const r = await rpc("members", "listMembers", [{ search: "الأداء" }]);
    assert_(r.ok, JSON.stringify(r.error));
    return r;
  });
  assert_(m.result.result?.total >= N_MEMBERS, `search total ${m.result.result?.total}`);
  assert_(m.ms < TH.search, `median ${m.ms}ms > ${TH.search}ms`);
  return `${m.ms}ms total=${m.result.result?.total}`;
});

await t("P4 members.listMembers smart=active (EXISTS per member)", async () => {
  const m = await measure("smart=active", async () => {
    const r = await rpc("members", "listMembers", [{ smart: "active" }]);
    assert_(r.ok, JSON.stringify(r.error));
    return r;
  });
  assert_(m.result.result?.total >= N_MEMBERS, `active total ${m.result.result?.total}`);
  assert_(m.ms < TH.smart, `median ${m.ms}ms > ${TH.smart}ms`);
  return `${m.ms}ms`;
});

await t("P5 attendance.listRecentCheckIns latency", async () => {
  const m = await measure("listRecentCheckIns", async () => {
    const r = await rpc("attendance", "listRecentCheckIns", [50]);
    assert_(r.ok, JSON.stringify(r.error));
    return r;
  });
  assert_(m.ms < TH.att, `median ${m.ms}ms > ${TH.att}ms`);
  return `${m.ms}ms`;
});

await t("P6 reports.getPeriodReport 30 days (10k payments + ledger)", async () => {
  const from = dateKey(new Date(now.getTime() - 30 * 86400000));
  const to = today;
  const m = await measure("getPeriodReport", async () => {
    const r = await rpc("reports", "getPeriodReport", [from, to]);
    assert_(r.ok, JSON.stringify(r.error));
    return r;
  });
  assert_(m.ms < TH.report, `median ${m.ms}ms > ${TH.report}ms`);
  return `${m.ms}ms`;
});

await t("P7 dashboard.getDashboardOverview latency", async () => {
  const m = await measure("getDashboardOverview", async () => {
    const r = await rpc("dashboard", "getDashboardOverview", []);
    assert_(r.ok, JSON.stringify(r.error));
    return r;
  });
  assert_(m.ms < TH.dash, `median ${m.ms}ms > ${TH.dash}ms`);
  return `${m.ms}ms`;
});

await t("P8 live check-in (recordCheckIn) latency on 5k dataset", async () => {
  const probe = await rpc("members", "listMembers", [{ page: 1, pageSize: 1 }]);
  checkinCode = probe.result?.items?.[0]?.memberCode ?? "";
  assert_(checkinCode, "no member code for check-in probe");
  const m = await measure("recordCheckIn", async () => {
    const r = await rpc("attendance", "recordCheckIn", [{ barcode: checkinCode }]);
    assert_(r.ok, JSON.stringify(r.error));
    assert_(r.result?.kind === "success" || r.result?.kind === "duplicate", `kind ${r.result?.kind}`);
    return r;
  });
  assert_(m.ms < TH.checkin, `median ${m.ms}ms > ${TH.checkin}ms`);
  return `${m.ms}ms kind=${m.result.result?.kind}`;
});

await t("P9 expected SQLite indexes exist", async () => {
  const sqlite = new DatabaseSync(dbPath, { readOnly: true });
  const idx = sqlite.prepare("SELECT name FROM sqlite_master WHERE type='index'").all().map((r) => r.name);
  sqlite.close();
  const required = ["idx_members_phone", "idx_members_name", "idx_att_member_time", "idx_att_time", "idx_payments_paid_at", "idx_subs_member", "idx_ledger_occurred", "idx_members_deleted", "idx_members_department"];
  const missing = required.filter((r) => !idx.includes(r));
  assert_(missing.length === 0, `missing indexes: ${missing.join(", ")}`);
  return `${required.length} indexes verified`;
});

// ------------------------------------------------------ UI responsiveness ----
let browser;
try {
  browser = await chromium.launch({ channel: "msedge", headless: true });
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  page.setDefaultTimeout(20000);
  const snap = async () => page.locator("body").ariaSnapshot();

  await t("P10 UI members page first render on 5k dataset", async () => {
    await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded" });
    await sleep(1500);
    // fresh DB => unlicensed; activate by pasting a machine-bound license
    let s = await snap();
    if (s.includes("تفعيل رخصة النظام")) {
      const licPath = path.join(dataDir, "perf-license.lic");
      execFileSync(process.execPath, ["license-cli/license-tool.mjs", "issue-here", "--gym", "Perf Gym", "--days", "30", "--out", licPath], { stdio: "pipe" });
      await page.locator("textarea, input[type='text']").last().fill(fs.readFileSync(licPath, "utf8"));
      await page.getByRole("button", { name: "تفعيل الترخيص" }).click();
      await sleep(2500);
      s = await snap();
    }
    if (s.includes("تسجيل الدخول")) {
      await page.getByLabel("اسم المستخدم").first().fill("perfowner");
      await page.getByLabel("كلمة المرور").first().fill(OWNER_PASSWORD);
      await page.getByRole("button", { name: "تسجيل الدخول" }).click();
      await sleep(3000);
    }
    const t0 = Date.now();
    await page.goto(`${BASE}/#/members`, { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => document.body.innerText.includes("عضو الأداء") || document.body.innerText.includes("MEM-"), null, { timeout: 15000 });
    const ms = Date.now() - t0;
    assert_(ms < 6000, `first render ${ms}ms > 6000ms`);
    return `${ms}ms`;
  });

  await t("P11 UI members search responsiveness on 5k dataset", async () => {
    const input = page.getByPlaceholder(/ابحث/).first();
    assert_(await input.count(), "members search box missing");
    const t0 = Date.now();
    await input.fill("أحمد");
    await page.waitForFunction(() => document.body.innerText.includes("أحمد الأداء"), null, { timeout: 10000 });
    const ms = Date.now() - t0;
    assert_(ms < 4000, `search-to-render ${ms}ms > 4000ms`);
    return `${ms}ms`;
  });
} finally {
  if (browser) await browser.close();
}

console.log("\n===== PERF MATRIX =====");
for (const r of results) console.log(`${r.ok ? "[PASS]" : "[FAIL]"} ${r.name}`);
console.log(`TOTAL: ${passed} passed, ${failed} failed`);

child.kill();
await sleep(800);
fs.rmSync(dataDir, { recursive: true, force: true });
process.exit(failed === 0 ? 0 : 1);
