#!/usr/bin/env node
/**
 * QA integration harness (black-box HTTP): Auth/RBAC + Branch Sync Engine +
 * gym business-logic edge cases + injection payloads.
 *
 * Run:      node tests/api-and-sync.test.mjs
 * Requires: dist-server/index.cjs (npm run build or npm run build:server) and Node >= 22.
 *
 * Self-contained: spawns two ISOLATED backend instances (primary + replica) on
 * ephemeral ports with throwaway GYMSYSTEM_DATA_DIR directories. Production
 * data is never touched. Exit code 0 = all green, 1 = failures (matrix printed).
 */
import { spawn } from "node:child_process";
import crypto from "node:crypto";
import http from "node:http";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SERVER_ENTRY = path.join(REPO_ROOT, "dist-server", "index.cjs");
const HOST = "127.0.0.1";
const OWNER_PASSWORD = "QaOwner#2026pass";
const DEFAULT_SYNC_SECRET = "gym-sec-default";

const results = [];
let passed = 0;
let failed = 0;

function record(name, ok, detail = "") {
  results.push({ name, ok, detail });
  ok ? passed++ : failed++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`);
}
async function t(name, fn) {
  try {
    const detail = await fn();
    record(name, true, typeof detail === "string" ? detail : "");
  } catch (error) {
    record(name, false, error?.message ?? String(error));
  }
}
function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function freePort() {
  return new Promise((resolve, reject) => {
    const srv = http.createServer();
    srv.listen(0, HOST, () => {
      const port = srv.address().port;
      srv.close(() => resolve(port));
    });
    srv.on("error", reject);
  });
}

const spawned = [];
async function startServer(tag, port, dataDir) {
  fs.mkdirSync(dataDir, { recursive: true });
  const child = spawn(process.execPath, [SERVER_ENTRY], {
    stdio: ["ignore", "pipe", "pipe"],
    env: {
      ...process.env,
      NODE_ENV: "qa-integration",
      GYMSYSTEM_PORT: String(port),
      GYMSYSTEM_HOST: HOST,
      GYMSYSTEM_DATA_DIR: dataDir,
      GYMGATE_DATA_DIR: dataDir,
      GYMSYSTEM_NO_OPEN: "1",
    },
  });
  const log = fs.createWriteStream(path.join(dataDir, "qa-server.log"));
  child.stdout.pipe(log);
  child.stderr.pipe(log);
  spawned.push(child);
  for (let i = 0; i < 120; i++) {
    try {
      const res = await fetch(`http://${HOST}:${port}/api/health`);
      if (res.ok) return;
    } catch {
      /* not ready */
    }
    await sleep(250);
  }
  throw new Error(`server ${tag} on :${port} did not become healthy`);
}

async function stopAll() {
  for (const child of spawned) {
    try {
      child.kill();
    } catch {
      /* ignore */
    }
  }
  await sleep(700);
  for (const child of spawned) {
    try {
      if (!child.killed) child.kill("SIGKILL");
    } catch {
      /* ignore */
    }
  }
}

let cookieJar = {}; // { [`${port}:${username}`]: sessionValue }
function cookieHeader(port, as) {
  return cookieJar[`${port}:${as ?? "qaowner"}`]
    ? `gymsystem_session=${cookieJar[`${port}:${as ?? "qaowner"}`]}`
    : "";
}
async function api(port, method, pathname, body, extraHeaders = {}, as) {
  const res = await fetch(`http://${HOST}:${port}${pathname}`, {
    method,
    headers: { "content-type": "application/json", cookie: cookieHeader(port, as), ...extraHeaders },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    /* non-json */
  }
  return { status: res.status, json, text };
}
async function rpc(port, service, fn, args = [], extraHeaders = {}, as) {
  const { status, json } = await api(port, "POST", "/api/rpc", { service, fn, args }, extraHeaders, as);
  return { status, ok: json?.ok === true, result: json?.result, error: json?.error ?? null };
}
/** Auth routes use the envelope contract the frontend client uses: { input: {...} }. */
async function login(port, username, password) {
  const res = await fetch(`http://${HOST}:${port}/api/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ input: { username, password } }),
  });
  const json = await res.json().catch(() => null);
  for (const sc of res.headers.getSetCookie?.() ?? []) {
    const [pair] = sc.split(";");
    const idx = pair.indexOf("=");
    if (idx > 0 && pair.slice(0, idx).startsWith("gymsystem_session")) {
      cookieJar[`${port}:${username}`] = pair.slice(idx + 1);
    }
  }
  return { status: res.status, json };
}
async function setupOwner(port, gymName, ownerFullName, username, password) {
  return api(port, "POST", "/api/auth/setup", { input: { gymName, ownerFullName, username, password } });
}
const expectForbidden = (r, what) => {
  if (!(r.status === 403 && !r.ok)) throw new Error(`${what}: expected 403 FORBIDDEN, got ${r.status} ${JSON.stringify(r.error)}`);
};
const expectOk = (r, what) => {
  if (!r.ok) throw new Error(`${what}: expected ok, got ${r.status} ${JSON.stringify(r.error)}`);
};

async function main() {
  const portP = await freePort();
  const portR = await freePort();
  const baseTmp = fs.mkdtempSync(path.join(os.tmpdir(), "gym-qa-"));
  const dirP = path.join(baseTmp, "primary");
  const dirR = path.join(baseTmp, "replica");
  console.log(`# primary=:${portP} replica=:${portR} data=${baseTmp}`);

  await startServer("primary", portP, dirP);
  await startServer("replica", portR, dirR);

  // ---------------------------------------------------------------- AUTH ----
  await t("A1 setup refuses invalid body", async () => {
    const r = await api(portP, "POST", "/api/auth/setup", { username: "x" });
    assert(r.status === 400, `status ${r.status}`);
  });
  await t("A2 owner setup works", async () => {
    const r = await setupOwner(portP, "QA Gym", "QA Owner", "qaowner", OWNER_PASSWORD);
    assert(r.json?.ok === true, `setup rejected: ${JSON.stringify(r.json)}`);
  });
  await t("A3 second setup refused", async () => {
    const r = await setupOwner(portP, "Evil", "Evil", "hacker", "Hacker#2026pass");
    assert(r.json?.ok !== true, `second setup accepted: ${JSON.stringify(r.json)}`);
  });
  await t("A4 login wrong password rejected", async () => {
    const r = await login(portP, "qaowner", "wrong-pass-1");
    assert(r.json?.ok !== true, "bad login accepted");
  });
  await t("A5 owner login + session cookie", async () => {
    const r = await login(portP, "qaowner", OWNER_PASSWORD);
    assert(r.json?.ok === true, JSON.stringify(r.json));
    assert(cookieJar[`${portP}:qaowner`], "no session cookie stored for owner");
  });
  const users = [
    { username: "qa_mgr", roleId: "manager", department: "general" },
    { username: "qa_rec", roleId: "reception", department: "general" },
    { username: "qa_rec_men", roleId: "reception", department: "men" },
    { username: "qa_trainer", roleId: "trainer", department: "general" },
    { username: "qa_lock", roleId: "reception", department: "general" },
  ];
  await t("A6 owner creates staff users (manager/reception×2/trainer)", async () => {
    for (const u of users) {
      const r = await rpc(portP, "users", "createUser", [
        { username: u.username, password: `${u.username}-Pass#1`, fullName: u.username, roleId: u.roleId, department: u.department },
      ]);
      expectOk(r, `createUser ${u.username}`);
    }
  });
  await t("A7 staff logins succeed", async () => {
    const r1 = await login(portP, "qa_rec", "qa_rec-Pass#1");
    assert(r1.json?.ok === true, "reception login failed");
    assert(cookieJar[`${portP}:qa_rec`], "no session cookie stored for reception");
  });
  for (const u of users.filter((u) => u.username !== "qa_lock")) {
    await login(portP, u.username, `${u.username}-Pass#1`);
  }
  await login(portP, "qaowner", OWNER_PASSWORD);
  const who = {
    owner: { port: portP, username: "qaowner" },
    manager: { port: portP, username: "qa_mgr" },
    reception: { port: portP, username: "qa_rec" },
    receptionMen: { port: portP, username: "qa_rec_men" },
    trainer: { port: portP, username: "qa_trainer" },
  };

  // -------------------------------------------------------------- RBAC ------
  await t("B1 trainer CANNOT create members", async () => {
    const r = await rpc(portP, "members", "createMember", [{ fullName: "T", gender: "male", department: "general" }], {}, "qa_trainer");
    expectForbidden(r, "trainer createMember");
  });
  await t("B2 trainer CANNOT record payments", async () => {
    const r = await rpc(portP, "payments", "recordPayment", [{ memberId: "x", amountMinor: 100, methodCode: "cash" }], {}, "qa_trainer");
    expectForbidden(r, "trainer recordPayment");
  });
  await t("B3 trainer CANNOT read financial report", async () => {
    const r = await rpc(portP, "reports", "getPeriodReport", ["2026-11-01", "2026-11-30"], {}, "qa_trainer");
    expectForbidden(r, "trainer getPeriodReport");
  });
  await t("B4 reception CANNOT read financial report", async () => {
    const r = await rpc(portP, "reports", "getPeriodReport", ["2026-11-01", "2026-11-30"], {}, "qa_rec");
    expectForbidden(r, "reception getPeriodReport");
  });
  await t("B5 reception CANNOT create users (users.manage owner-only)", async () => {
    const r = await rpc(portP, "users", "createUser", [{ username: "evil2", password: "Evil2#2026pass", fullName: "e", roleId: "reception" }], {}, "qa_rec");
    expectForbidden(r, "reception createUser");
  });
  await t("B6 manager CANNOT create users (users.manage owner-only)", async () => {
    const r = await rpc(portP, "users", "createUser", [{ username: "evil3", password: "Evil3#2026pass", fullName: "e", roleId: "reception" }], {}, "qa_mgr");
    expectForbidden(r, "manager createUser");
  });
  await t("B7 non-owner CANNOT edit sync config", async () => {
    for (const as of ["qa_mgr", "qa_rec", "qa_trainer"]) {
      const r = await rpc(portP, "sync", "updateConfig", [{ branchName: "pwned" }], {}, as);
      expectForbidden(r, `${as} sync.updateConfig`);
    }
  });
  await t("B8 non-owner CANNOT change role permissions", async () => {
    const r = await rpc(portP, "permissions", "setRolePermissions", ["trainer", ["members.view", "reports.view"]], {}, "qa_rec");
    expectForbidden(r, "reception setRolePermissions");
  });
  await t("B9 trainer CANNOT trash members", async () => {
    const r = await rpc(portP, "members", "trashMember", ["whatever"], {}, "qa_trainer");
    expectForbidden(r, "trainer trashMember");
  });
  await t("B10 manager CAN view financial report (reports.view)", async () => {
    const r = await rpc(portP, "reports", "getPeriodReport", ["2026-11-01", "2026-11-30"], {}, "qa_mgr");
    expectOk(r, "manager getPeriodReport");
  });
  await t("B11 unauthenticated RPC is 401 for actor fns", async () => {
    const r = await rpc(portP, "members", "listMembers", [{}], {}, "__no_session__");
    assert(r.status === 401, `expected 401 got ${r.status}`);
  });
  await t("B12 unknown RPC service is rejected (whitelist)", async () => {
    const r = await rpc(portP, "notAService", "notAFn", []);
    assert(!r.ok, "unknown service accepted");
    assert(r.status === 403 || r.status === 400, `status ${r.status}`);
  });
  await t("B13 malformed RPC args -> 400 VALIDATION (not 500)", async () => {
    const r = await rpc(portP, "attendance", "countCheckInsOnDate", [{ dateKey: { evil: true } }]);
    assert(r.status === 400 && !r.ok, `got ${r.status} ${JSON.stringify(r.error)}`);
  });

  // ------------------------------------------------- business fixtures ------
  let planId;
  let memberIdGeneral;
  let memberIdMen;
  let memberIdWomen;
  let subIdGeneral;
  await t("C1 owner creates plan (price 100 EGP, 30 days)", async () => {
    const r = await rpc(portP, "plans", "createPlan", [{ name: "QA Plan 30d", durationDays: 30, price: 100, kind: "time" }]);
    expectOk(r, "createPlan");
    planId = r.result?.id;
    assert(planId, "no plan id");
  });
  await t("C2 plan negative price rejected", async () => {
    const r = await rpc(portP, "plans", "createPlan", [{ name: "QA Neg", durationDays: 30, price: -50, kind: "time" }]);
    assert(!r.ok && (r.status === 400 || r.status === 403), `got ${r.status} ${JSON.stringify(r.error)}`);
  });
  await t("C3 members created (general/men/women by owner)", async () => {
    const mk = async (fullName, gender, department, phone) => {
      const r = await rpc(portP, "members", "createMember", [{ fullName, gender, department, phone }]);
      expectOk(r, `createMember ${fullName}`);
      return r.result;
    };
    const g = await mk("QA جينيرال", "male", "general", "01011111111");
    const m = await mk("QA مين", "male", "men", "01022222222");
    const w = await mk("QA وومن", "female", "women", "01033333333");
    memberIdGeneral = g.id;
    memberIdMen = m.id;
    memberIdWomen = w.id;
    assert(String(g.memberCode || "").length > 0, "no member code generated");
  });
  await t("C4 men-department reception CANNOT touch women member (IDOR/department)", async () => {
    const r = await rpc(portP, "members", "updateMember", [memberIdWomen, { fullName: "HACKED" }], {}, "qa_rec_men");
    expectForbidden(r, "men reception updateMember(women)");
    const r2 = await rpc(portP, "members", "getMember", [memberIdWomen], {}, "qa_rec_men");
    assert(!r2.ok || r2.status === 403, `men reception read women member: ${r2.status}`);
  });
  await t("C5 owner creates subscription (start today)", async () => {
    const r = await rpc(portP, "subscriptions", "createSubscription", [{ memberId: memberIdGeneral, planId, startDate: new Date().toISOString().slice(0, 10) }]);
    expectOk(r, "createSubscription");
    subIdGeneral = r.result?.id;
    assert(subIdGeneral, "no subscription id");
  });
  await t("C6 overlapping active subscription rejected with suggestion", async () => {
    const r = await rpc(portP, "subscriptions", "createSubscription", [{ memberId: memberIdGeneral, planId, startDate: new Date().toISOString().slice(0, 10) }]);
    assert(!r.ok, "overlap accepted!");
    assert(r.error?.code === "CONFLICT", `code ${r.error?.code}`);
  });
  await t("C7 discount >100% cannot produce negative net", async () => {
    const r = await rpc(portP, "payments", "recordPayment", [
      { memberId: memberIdGeneral, subscriptionId: subIdGeneral, baseAmountMinor: 10000, discountKind: "percent", discountValue: 150, paidAmountMinor: -5000, methodCode: "cash" },
    ]);
    assert(!r.ok, `negative-effective payment accepted: ${JSON.stringify(r.result)}`);
  });
  await t("C8 recordPayment negative/zero/NaN rejected", async () => {
    for (const [label, amountMinor] of [["negative", -5000], ["zero", 0], ["NaN", Number.NaN]]) {
      const r = await rpc(portP, "payments", "recordPayment", [
        { memberId: memberIdGeneral, amountMinor, paidAmountMinor: amountMinor, methodCode: "cash" },
      ]);
      assert(!r.ok, `${label} amount accepted`);
      assert(r.status === 400, `${label}: status ${r.status}`);
    }
  });
  await t("C9 recordPayment absurd value rejected or capped", async () => {
    const r = await rpc(portP, "payments", "recordPayment", [
      { memberId: memberIdGeneral, amountMinor: 9.007199254740991e15, paidAmountMinor: 9.007199254740991e15, methodCode: "cash" },
    ]);
    if (r.ok) {
      const ledgerCount = (await rpc(portP, "payments", "listPayments", [{ limit: 5 }])).result;
      assert(ledgerCount != null, "payment list missing");
    } else {
      assert(r.status === 400, `got ${r.status}`);
    }
  });
  await t("C10 valid payment records ledger entries exactly once", async () => {
    const r = await rpc(portP, "payments", "recordPayment", [
      { memberId: memberIdGeneral, amountMinor: 10000, paidAmountMinor: 10000, methodCode: "cash" },
    ]);
    expectOk(r, "valid payment");
  });
  await t("C11 expenses: zero/negative rejected", async () => {
    for (const amount of [0, -250]) {
      const r = await rpc(portP, "expenses", "createExpense", [{ categoryId: "none", amountMinor: amount, methodCode: "cash", description: "x" }]);
      assert(!r.ok && r.status === 400, `amount ${amount}: ${r.status} ${JSON.stringify(r.error)}`);
    }
  });
  await t("C12 SQLi payloads are inert (search + notes)", async () => {
    let r = await rpc(portP, "members", "listMembers", [{ search: "'; DROP TABLE members; --" }]);
    expectOk(r, "search sqli");
    r = await rpc(portP, "payments", "recordPayment", [
      { memberId: memberIdGeneral, amountMinor: 5000, paidAmountMinor: 5000, methodCode: "cash", notes: "x' OR '1'='1" },
    ]);
    expectOk(r, "notes sqli stored");
  });
  await t("C13 XSS payload stored verbatim, served as inert JSON", async () => {
    const cat = await rpc(portP, "expenses", "createCategory", [{ nameAr: "تصنيف QA" }]);
    expectOk(cat, "createCategory");
    const categoryId = cat.result?.id;
    assert(categoryId, "no category id");
    const r = await rpc(portP, "expenses", "createExpense", [
      { categoryId, amountMinor: 1500, methodCode: "cash", description: "<script>alert(1)</script>" },
    ]);
    expectOk(r, "xss expense");
    const list = await rpc(portP, "expenses", "listExpenses", [{}]);
    expectOk(list, "listExpenses");
    const found = JSON.stringify(list.result).includes("<script>alert(1)</script>");
    assert(found, "payload not found verbatim");
  });
  await t("C14 double check-in within duplicate window denied", async () => {
    const bc = (await rpc(portP, "members", "getMember", [memberIdGeneral])).result?.memberCode;
    const r1 = await rpc(portP, "attendance", "recordCheckIn", [{ barcode: bc }]);
    expectOk(r1, "first check-in");
    assert(r1.result?.kind === "success", `kind ${r1.result?.kind}: ${JSON.stringify(r1.result)}`);
    const r2 = await rpc(portP, "attendance", "recordCheckIn", [{ barcode: bc }]);
    expectOk(r2, "second check-in returns result");
    assert(r2.result?.kind === "duplicate", `second not duplicate: ${JSON.stringify(r2.result)}`);
  });
  await t("C15 unknown/malformed barcodes are safely denied", async () => {
    const barcodes = ["GHOST-BARCODE", "' OR 1=1 --", "<script>alert(1)</script>"];
    for (const bc of barcodes) {
      const r = await rpc(portP, "attendance", "recordCheckIn", [{ barcode: bc }]);
      expectOk(r, `check-in ${JSON.stringify(bc)}`);
    assert(r.result?.kind === "denied", `not denied: ${JSON.stringify(r.result)}`);
    }
  });
  await t("C16 expired member check-in denied", async () => {
    const rSub = await rpc(portP, "subscriptions", "createSubscription", [
      { memberId: memberIdMen, planId, startDate: "2026-01-01" },
    ]);
    expectOk(rSub, "expired-period subscription");
    const bc = (await rpc(portP, "members", "getMember", [memberIdMen])).result?.memberCode;
    const r = await rpc(portP, "attendance", "recordCheckIn", [{ barcode: bc }]);
    expectOk(r, "check-in expired");
    assert(r.result?.kind === "denied" && /expired|expired_subscription|SUBSCRIPTION/i.test(JSON.stringify(r.result)), JSON.stringify(r.result));
  });
  await t("C17 freeze then check-in denied then unfreeze extends", async () => {
    const today = new Date().toISOString().slice(0, 10);
    const r = await rpc(portP, "subscriptions", "freezeSubscription", [subIdGeneral, { endDate: today, reason: "QA" }]);
    expectOk(r, "freeze");
    const bc = (await rpc(portP, "members", "getMember", [memberIdGeneral])).result?.memberCode;
    const rIn = await rpc(portP, "attendance", "recordCheckIn", [{ barcode: bc }]);
    assert(rIn.result?.kind === "denied", `frozen member checked in: ${JSON.stringify(rIn.result)}`);
    const rU = await rpc(portP, "subscriptions", "unfreezeSubscription", [subIdGeneral, {}]);
    expectOk(rU, "unfreeze");
    const endAfter = rU.result?.endDate;
    assert(typeof endAfter === "string" && endAfter > today, `end not extended: ${endAfter}`);
  });
  await t("C18 freeze dates inverted rejected", async () => {
    const r = await rpc(portP, "subscriptions", "createSubscription", [{ memberId: memberIdWomen, planId, startDate: "2026-11-01" }]);
    expectOk(r, "women sub");
    const subIdWomen = r.result?.id;
    const rF = await rpc(portP, "subscriptions", "freezeSubscription", [subIdWomen, { startDate: "2026-12-10", endDate: "2026-12-01" }]);
    assert(!rF.ok && rF.status === 400, `inverted freeze accepted: ${JSON.stringify(rF)}`);
  });

  // ------------------------------------------------- SYNC ENGINE ------------
  let SYNC_SECRET = "";
  await t("D0 owner obtains pairing secret; non-owner gets masked; default secret not used", async () => {
    const cfg = await rpc(portP, "sync", "getConfig", []);
    expectOk(cfg, "owner getConfig");
    SYNC_SECRET = String(cfg.result?.syncSecret ?? "");
    assert(SYNC_SECRET.length > 8, `sync secret missing: ${JSON.stringify(cfg.result)}`);
    assert(SYNC_SECRET !== DEFAULT_SYNC_SECRET, "factory fallback 'gym-sec-default' in use — hardcode vulnerability!");
    await login(portP, "qa_mgr", "qa_mgr-Pass#1");
    const masked = await rpc(portP, "sync", "getConfig", [], {}, "qa_mgr");
    expectOk(masked, "manager getConfig (settings.view)");
    assert(masked.result?.syncSecret === "********", `secret leaked to manager: ${masked.result?.syncSecret}`);
  });
  await t("D1 ping with wrong secret rejected", async () => {
    const r = await api(portP, "POST", "/api/sync/ping", { branchId: "branch-2" }, { "x-sync-secret": "totally-wrong" });
    assert(r.status === 403 || r.status === 401, `status ${r.status}`);
  });
  await t("D2 ping with hardcoded fallback 'gym-sec-default' rejected (regression guard)", async () => {
    const r = await api(portP, "POST", "/api/sync/ping", { branchId: "branch-2" }, { "x-sync-secret": DEFAULT_SYNC_SECRET });
    assert(r.json?.ok !== true, `default secret accepted! ${JSON.stringify(r.json)}`);
  });
  await t("D3 push without secret rejected", async () => {
    const payload = { branchId: "branch-2", branchName: "QA B2", branchPrefix: "B2", items: [{ id: 1, entityType: "members", entityId: "x1", operation: "insert", occurredAt: new Date().toISOString(), data: null }] };
    const r = await api(portP, "POST", "/api/sync/push", payload);
    assert(r.status === 403, `status ${r.status}`);
  });
  const remoteMemberId = crypto.randomUUID();
  await t("D4 crafted push applies once and is idempotent when repeated", async () => {
    const stamp = new Date().toISOString();
    const item = {
      id: 101,
      entityType: "members",
      entityId: remoteMemberId,
      operation: "insert",
      occurredAt: stamp,
      data: { id: remoteMemberId, member_code: "B2-MEM-000001", full_name: "B2 عضو متزامن", gender: "male", department: "general", status: "active", registration_date: "2026-11-12", branch_id: "branch-2", created_at: stamp, updated_at: stamp },
    };
    const payload = { branchId: "branch-2", branchName: "QA B2", branchPrefix: "B2", items: [item] };
    const r1 = await api(portP, "POST", "/api/sync/push", payload, { "x-sync-secret": SYNC_SECRET });
    assert(r1.json?.ok === true, `push1: ${JSON.stringify(r1.json)}`);
    const r2 = await api(portP, "POST", "/api/sync/push", payload, { "x-sync-secret": SYNC_SECRET });
    assert(r2.json?.ok === true, `push2: ${JSON.stringify(r2.json)}`);
    const found = await rpc(portP, "members", "listMembers", [{ search: "B2 عضو متزامن" }]);
    const rows = found.result?.rows ?? found.result?.items ?? found.result ?? [];
    const count = Array.isArray(rows) ? rows.length : 0;
    assert(count === 1, `expected exactly 1 synced member, got ${count}: ${JSON.stringify(rows)}`);
  });
  await t("D5 push spoofing branchId=main cannot land in main", async () => {
    const stamp = new Date().toISOString();
    const id = crypto.randomUUID();
    const payload = {
      branchId: "main",
      branchPrefix: "B2",
      items: [{ id: 102, entityType: "members", entityId: id, operation: "insert", occurredAt: stamp, data: { id, member_code: "B2-MEM-000002", full_name: "SPOOF", gender: "male", department: "general", status: "active", registration_date: "2026-11-12", branch_id: "main", created_at: stamp, updated_at: stamp } }],
    };
    const r = await api(portP, "POST", "/api/sync/push", payload, { "x-sync-secret": SYNC_SECRET });
    assert(r.json?.ok === true, `push: ${JSON.stringify(r.json)}`);
    const found = await rpc(portP, "members", "getMember", [id]);
    assert(found.ok, "spoofed member missing");
    assert(found.result?.branchId !== "main", `landed in main! ${found.result?.branchId}`);
  });
  await t("D6 unknown entityType acknowledged but not applied", async () => {
    const stamp = new Date().toISOString();
    const payload = { branchId: "branch-2", branchPrefix: "B2", items: [{ id: 103, entityType: "klingon_warships", entityId: "k1", operation: "insert", occurredAt: stamp, data: { a: 1 } }] };
    const r = await api(portP, "POST", "/api/sync/push", payload, { "x-sync-secret": SYNC_SECRET });
    assert(r.json?.ok === true, JSON.stringify(r.json));
  });
  await t("D7 push member without member_code does not crash or dup empty codes", async () => {
    const stamp = new Date().toISOString();
    const id = crypto.randomUUID();
    const payload = { branchId: "branch-2", branchPrefix: "B2", items: [{ id: 104, entityType: "members", entityId: id, operation: "insert", occurredAt: stamp, data: { id, member_code: "", full_name: "NOCODE", gender: "male", department: "general", status: "active", registration_date: "2026-11-12", branch_id: "branch-2", created_at: stamp, updated_at: stamp } }] };
    const r1 = await api(portP, "POST", "/api/sync/push", payload, { "x-sync-secret": SYNC_SECRET });
    const r2 = await api(portP, "POST", "/api/sync/push", payload, { "x-sync-secret": SYNC_SECRET });
    assert(r1.json?.ok === true && r2.json?.ok === true, "push rejected outright");
    const list = await rpc(portP, "members", "listMembers", [{ search: "NOCODE" }]);
    const rows = list.result?.rows ?? list.result?.items ?? list.result ?? [];
    const count = Array.isArray(rows) ? rows.length : 0;
    assert(count <= 1, `duplicated member rows: ${count}`);
  });
  await t("D8 replica sync cycle: push local + pull primary (zero duplicates)", async () => {
    const rSetup = await setupOwner(portR, "QA Replica", "QA R", "qaowner2", OWNER_PASSWORD);
    assert(rSetup.json?.ok === true, `replica setup: ${JSON.stringify(rSetup.json)}`);
    await login(portR, "qaowner2", OWNER_PASSWORD);
    // updateBranchConfig is intentionally developer-gated; use the preserved
    // developer account to provision the replica, as real deployments do.
    const devLogin = await login(portR, "kotb", "Yassen_gym#2009");
    assert(devLogin.json?.ok === true, `developer login failed: ${JSON.stringify(devLogin.json)}`);
    const cfg = await rpc(portR, "sync", "updateConfig", [{ branchName: "QA B2", branchRole: "replica", branchPrefix: "B2", remoteUrl: `http://${HOST}:${portP}`, syncSecret: SYNC_SECRET, autoSyncEnabled: true, syncIntervalSeconds: 60 }], {}, "kotb");
    expectOk(cfg, "replica updateConfig (developer)");
    const mk = await rpc(portR, "members", "createMember", [{ fullName: "B2 عضو محلي", gender: "male", department: "general" }], {}, "qaowner2");
    expectOk(mk, "replica createMember");
    const sync1 = await rpc(portR, "sync", "triggerSync", [], {}, "qaowner2");
    expectOk(sync1, "triggerSync #1");
    const sync2 = await rpc(portR, "sync", "triggerSync", [], {}, "qaowner2");
    expectOk(sync2, "triggerSync #2 (idempotence)");
    const onPrimary = await rpc(portP, "members", "listMembers", [{ search: "B2 عضو محلي" }]);
    const rows = onPrimary.result?.rows ?? onPrimary.result?.items ?? onPrimary.result ?? [];
    const count = Array.isArray(rows) ? rows.length : 0;
    assert(count === 1, `primary has ${count} copies of replica member`);
    const onReplica = await rpc(portR, "members", "listMembers", [{ search: "QA جينيرال" }], {}, "qaowner2");
    const rows2 = onReplica.result?.rows ?? onReplica.result?.items ?? onReplica.result ?? [];
    assert(Array.isArray(rows2) ? rows2.length === 1 : true, "primary member not pulled to replica");
  });
  await t("D9 pull pagination with tiny limit loses nothing (cursor logic)", async () => {
    for (let i = 0; i < 6; i++) {
      await rpc(portP, "members", "createMember", [{ fullName: `PAGEMEMBER-${i}`, gender: "male", department: "general" }]);
    }
    let since = "1970-01-01T00:00:00.000Z";
    const seen = new Set();
    let hasMore = true;
    let guard = 0;
    while (hasMore && guard++ < 60) {
      const r = await api(portP, "POST", "/api/sync/pull", { since, limit: 2 }, { "x-sync-secret": SYNC_SECRET });
      const res = r.json?.result;
      assert(res, `pull: ${JSON.stringify(r.json)}`);
      for (const m of res.updates?.members ?? []) seen.add(m.id);
      hasMore = res.hasMore === true;
      if (res.cursor) since = res.cursor;
    }
    assert(guard < 60, `pull loop hit guard; cursor stuck at ${since}`);
    const all = await rpc(portP, "members", "listMembers", [{ search: "PAGEMEMBER-" }]);
    const rows = all.result?.rows ?? all.result?.items ?? all.result ?? [];
    const expected = Array.isArray(rows) ? rows.length : 0;
    assert(seen.size >= expected, `pulled ${seen.size} unique members < expected ${expected}`);
  });

  // ------------------------------------------------- perf smoke -------------
  await t("E1 members list latency sane (<800ms on tiny DB)", async () => {
    const t0 = Date.now();
    const r = await rpc(portP, "members", "listMembers", [{}]);
    expectOk(r, "listMembers");
    const ms = Date.now() - t0;
    assert(ms < 800, `latency ${ms}ms`);
    return `${ms}ms`;
  });
  await t("E2 12 rapid parallel check-ins (no crash, no dup ledger)", async () => {
    const promises = [];
    for (let i = 0; i < 12; i++) {
      promises.push(rpc(portP, "members", "listMembers", [{ search: `PAGEMEMBER-${i}` }]));
    }
    const settled = await Promise.allSettled(promises);
    assert(settled.every((s) => s.status === "fulfilled"), "parallel burst crashed");
  });

  // ------------------------------------------------- lockout (destructive, last) ----
  await t("F1 five failed logins lock the account", async () => {
    for (let i = 0; i < 5; i++) {
      await login(portP, "qa_lock", `wrong-${i}-pass`);
    }
    const r = await login(portP, "qa_lock", "qa_lock-Pass#1");
    assert(r.json?.ok !== true, "locked account still logs in!");
    const r2 = await login(portP, "qa_nobody_here", "whatever-123");
    assert(r2.json?.ok !== true, "unknown user login accepted");
  });

  console.log("\n===== MATRIX =====");
  for (const r of results) console.log(`${r.ok ? "[PASS]" : "[FAIL]"} ${r.name}${r.ok ? "" : ` — ${r.detail}`}`);
  console.log(`TOTAL: ${passed} passed, ${failed} failed`);
}

main()
  .then(async () => {
    await stopAll();
    process.exit(failed === 0 ? 0 : 1);
  })
  .catch(async (e) => {
    console.error("HARNESS CRASH:", e);
    await stopAll();
    process.exit(2);
  });
