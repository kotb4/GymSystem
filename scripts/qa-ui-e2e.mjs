#!/usr/bin/env node
/**
 * QA UI E2E (headless Edge, accessibility-tree snapshots only — NO screenshots).
 * Journey: license activation → first-run setup → member create (double-submit
 * guard) → plan → subscription → kiosk check-in → offline resilience → branch
 * filter → console/network hygiene.
 *
 * Run from repo root: node scripts/qa-ui-e2e.mjs
 */
import { spawn } from "node:child_process";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import { chromium } from "playwright";
import { setTimeout as wait } from "node:timers/promises";

const HOST = "127.0.0.1";
const OWNER_PASSWORD = "QaOwner#2026pass";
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
const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "gym-ui-qa-"));
const child = spawn(process.execPath, ["dist-server/index.cjs"], {
  stdio: ["ignore", "pipe", "pipe"],
  env: { ...process.env, GYMSYSTEM_PORT: String(PORT), GYMSYSTEM_HOST: HOST, GYMSYSTEM_DATA_DIR: dataDir, GYMGATE_DATA_DIR: dataDir, GYMSYSTEM_NO_OPEN: "1" },
});
const logStream = fs.createWriteStream(path.join(dataDir, "ui-qa-server.log"));
child.stdout.pipe(logStream);
child.stderr.pipe(logStream);
const BASE = `http://${HOST}:${PORT}`;
for (let i = 0; i < 120; i++) { try { if ((await fetch(`${BASE}/api/health`)).ok) break; } catch {} await sleep(250); }

const licPath = path.join(dataDir, "qa-license.lic");
execFileSync(process.execPath, ["license-cli/license-tool.mjs", "issue-here", "--gym", "QA Gym", "--days", "30", "--out", licPath], { stdio: "pipe" });
const licenseContent = fs.readFileSync(licPath, "utf8");

const consoleErrors = [];
const failedHttp = [];
let offlineWindowStart = Number.MAX_SAFE_INTEGER;
const rpcCalls = { createMember: 0 };
const browser = await chromium.launch({ channel: "msedge", headless: true });
const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
const page = await context.newPage();
page.setDefaultTimeout(9000);
page.on("console", (msg) => { if (msg.type() === "error") consoleErrors.push(msg.text().slice(0, 180)); });
page.on("response", (res) => {
  if (res.url().includes("/api/") && res.status() >= 400) failedHttp.push(`${res.status()} ${new URL(res.url()).pathname}`);
});
page.on("request", (req) => {
  if (req.method() === "POST" && req.url().endsWith("/api/rpc")) {
    const body = req.postData() ?? "";
    if (body.includes("createMember")) rpcCalls.createMember++;
  }
});
const snap = async () => page.locator("body").ariaSnapshot();
const gotoHash = async (hash) => {
  await page.goto(`${BASE}/#${hash}`, { waitUntil: "domcontentloaded" });
  await sleep(2200);
};

await t("U1 license activation screen accepts pasted signed license", async () => {
  await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded" });
  await sleep(1800);
  const s = await snap();
  assert_(s.includes("تفعيل رخصة النظام"), "license gate missing");
  await page.locator("textarea, input[type='text']").last().fill(licenseContent);
  await page.getByRole("button", { name: "تفعيل الترخيص" }).click({ timeout: 9000 });
  await sleep(2200);
  const s2 = await snap();
  assert_(!s2.includes("تفعيل رخصة النظام"), "license gate still shown after activation");
  assert_(s2.includes("تهيئة النظام"), "setup wizard not reached after activation");
});

await t("U2 first-run setup wizard creates owner and lands on dashboard", async () => {
  await page.getByLabel("اسم النادي").first().fill("جيم كيو أي");
  await page.getByLabel("اسم المالك الكامل").first().fill("مالك كيو أي");
  await page.getByLabel("رقم هاتف المالك").first().fill("01012345678");
  await page.getByLabel("اسم المستخدم").first().fill("uiowner");
  await page.getByLabel("كلمة المرور").first().fill(OWNER_PASSWORD);
  await page.getByRole("button", { name: "إنشاء النظام والدخول" }).click({ timeout: 9000 });
  await sleep(3200);
  const s = await snap();
  assert_(s.includes("لوحة التحكم") || s.includes("ملخص"), `dashboard not reached; url=${page.url()}`);
});

await t("U3 create member (double-click submit → exactly 1 RPC)", async () => {
  await gotoHash("/members");
  const s = await snap();
  assert_(s.includes("إضافة عضو"), "add-member button missing");
  await page.getByRole("button", { name: "إضافة عضو" }).first().click();
  await sleep(1000);
  const s2 = await snap();
  assert_(s2.includes("الاسم الكامل"), "member form not open");
  await page.getByLabel(/الاسم الكامل/).first().fill("عضو واجهة يو أي");
  const gender = page.getByLabel(/النوع/).first();
  if (await gender.count()) {
    await gender.click().catch(() => {});
    await sleep(300);
    await page.getByRole("option", { name: /ذكر/ }).first().click().catch(() => {});
    await sleep(300);
  }
  const saveBtn = page.getByRole("button", { name: /إضافة$|^حفظ$/ }).first();
  await saveBtn.click().catch(() => {});
  await saveBtn.click({ timeout: 1500 }).catch(() => {});
  await sleep(2600);
  assert_(rpcCalls.createMember === 1, `createMember RPC fired ${rpcCalls.createMember}×`);
});

await t("U4 member listed with auto member code", async () => {
  await gotoHash("/members");
  const s = await snap();
  assert_(s.includes("عضو واجهة يو أي"), "member row missing");
  assert_(/MEM-/.test(s), "member code not shown");
});

let barcode = "";
await t("U5 read member barcode from list", async () => {
  const s = await snap();
  const m = s.match(/B1-MEM-\d+|MEM-\d+/);
  assert_(m, "no member code found");
  barcode = m[0];
  return barcode;
});

await t("U6 create plan via subscriptions page", async () => {
  await gotoHash("/subscriptions");
  // real tab labels: "📋 سجل الاشتراكات" | "🏷️ باقات وخطط الأسعار"
  const plansTab = page.getByRole("tab", { name: /باقات وخطط/ }).first();
  assert_(await plansTab.count(), "plans tab missing");
  await plansTab.click();
  await sleep(1200);
  const addPlan = page.getByRole("button", { name: "إضافة باقة جديدة" }).first();
  assert_(await addPlan.count(), "add-plan button missing");
  await addPlan.click();
  await sleep(900);
  await page.getByLabel(/اسم الباقة/).first().fill("باقة يو أي");
  const dur = page.getByLabel(/المدة/).first();
  if (await dur.count()) await dur.fill("30");
  const price = page.getByLabel(/السعر/).first();
  if (await price.count()) await price.fill("100");
  await page.getByRole("button", { name: /إضافة$|^حفظ$/ }).last().click({ timeout: 9000 });
  await sleep(2200);
  const s = await snap();
  assert_(s.includes("باقة يو أي"), "plan row missing after save");
});

await t("U7 subscribe member via subscriptions page", async () => {
  // U6 left us on the plans tab; explicitly switch back to the subscriptions tab
  const subsTab = page.getByRole("tab", { name: /سجل الاشتراكات/ }).first();
  if (await subsTab.count()) {
    await subsTab.click();
    await sleep(1200);
  } else {
    await gotoHash("/subscriptions");
  }
  const addSub = page.getByRole("button", { name: "إضافة اشتراك" }).first();
  assert_(await addSub.count(), "add-subscription button missing");
  await addSub.click();
  await sleep(1000);
  // member picker: button opens MemberPickerModal with a search box
  const pickMember = page.getByRole("button", { name: "اختر العضو" }).first();
  assert_(await pickMember.count(), "member picker button missing");
  await pickMember.click();
  await sleep(900);
  const search = page.getByPlaceholder(/ابحث/).first();
  await search.fill("عضو واجهة يو أي");
  await sleep(1200);
  const result = page.getByRole("button", { name: /عضو واجهة يو أي/ }).last();
  assert_(await result.count(), "member result row missing in picker");
  await result.click();
  await sleep(900);
  // native <select> for plan
  const planSel = page.getByLabel(/اختر باقة/).first();
  await planSel.selectOption({ label: "باقة يو أي" }).catch(async () => {
    await planSel.selectOption({ index: 1 });
  });
  await sleep(400);
  await page.getByRole("button", { name: /^حفظ$/ }).last().click({ timeout: 9000 });
  await sleep(2600);
  const s2 = await snap();
  assert_(/اشتراك نشط|باقة يو أي/.test(s2), "subscription flow incomplete");
});

await t("U8 kiosk manual scan checks member in", async () => {
  await gotoHash("/attendance");
  const s = await snap();
  assert_(s.includes("شاشة الاستقبال") || s.includes("مسح") || s.includes("امسح"), "reception screen not loaded");
  const input = page.locator("input[data-scanner-input='true']").first();
  assert_(await input.count(), "scanner input missing");
  await input.fill(barcode);
  await input.press("Enter");
  await sleep(2600);
  const s2 = await snap();
  assert_(s2.includes("عضو واجهة يو أي"), "member not shown as checked-in");
});

await t("U9 offline: UI degrades gracefully, no white screen; recovers after", async () => {
  offlineWindowStart = consoleErrors.length;
  try {
    await context.setOffline(true);
    await page.goto(`${BASE}/#/members`, { waitUntil: "domcontentloaded" }).catch(() => {});
    await sleep(2500);
    const s = await snap();
    assert_(s.length > 300, "white screen while offline");
  } finally {
    await context.setOffline(false);
  }
  // a failed boot leaves the SPA unusable; a reload must fully recover
  await page.reload({ waitUntil: "domcontentloaded" });
  await sleep(2600);
  const s2 = await snap();
  assert_(s2.includes("عضو واجهة يو أي"), "did not recover after offline reload");
});

await t("U10 branch filter shows primary branch", async () => {
  await gotoHash("/");
  const s = await snap();
  assert_(s.includes("الفرع") || s.includes("فرع"), "branch filter not rendered");
});

await t("U11 console/network hygiene: zero 4xx-5xx & no unexpected console errors", async () => {
  // only offline-window errors are expected (documented UX); anything before must be clean
  const offlineWindowErrors = consoleErrors.slice(offlineWindowStart);
  const preOffline = consoleErrors.slice(0, offlineWindowStart).filter((e) => !/favicon/i.test(e));
  const unexpectedOffline = offlineWindowErrors.filter((e) => !/ERR_INTERNET_DISCONNECTED|boot\.failed|Failed to fetch/i.test(e));
  assert_(failedHttp.length === 0, `HTTP errors: ${[...new Set(failedHttp)].slice(0, 8).join(", ")}`);
  assert_(preOffline.length === 0, `pre-offline console errors: ${[...new Set(preOffline)].slice(0, 5).join(" | ")}`);
  assert_(unexpectedOffline.length === 0, `unexpected offline-phase errors: ${[...new Set(unexpectedOffline)].slice(0, 5).join(" | ")}`);
});

console.log("\n===== UI MATRIX =====");
for (const r of results) console.log(`${r.ok ? "[PASS]" : "[FAIL]"} ${r.name}`);
console.log(`TOTAL: ${passed} passed, ${failed} failed`);

await browser.close();
child.kill();
await sleep(500);
fs.rmSync(dataDir, { recursive: true, force: true });
process.exit(failed === 0 ? 0 : 1);
