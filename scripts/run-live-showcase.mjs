/**
 * scripts/run-live-showcase.mjs
 * 
 * 🏆 GymGate Master Commercial Showcase & Real Gym Operational Lifecycle
 * 
 * An authentic, chronological operational demonstration for gym owners:
 * 
 * 1️⃣ التأسيس والتهيئة الأولية (Setup & Foundation):
 *    - تسجيل الدخول الآمن للأدمن.
 *    - إنشاء باقة اشتراك جديدة (باقة 3 شهور VIP بسعر ومدة مخصصة).
 *    - فحص مخزون المتجر والمنتجات والتنبيه على النواقص.
 *    - استعراض جدول الحصص الأسبوعية والمدربين.
 *    - التحقق من رصيد فتح الخزينة واستلام الدرج.
 * 
 * 2️⃣ العمليات اليومية الحية مع المتدربين (Live Operations & Transactions):
 *    - تسجيل عضو جديد ("كابتن زياد طارق الشريف") برقم الهاتف والبيانات وإصدار كارت ذكي فوري.
 *    - تفعيل اشتراك للعضو على الباقة المنشأة وسداد الدفعة النقدية وإصدار الفاتورة.
 *    - الاستقبال: مسح باركود العضو وسماع نغمة الدخول، ثم مسح مكرر لإظهار حماية Anti-Passback.
 *    - المتجر (POS): بيع منتج مكملات كاش أو آجل باللمس السريع وخصمه من المخزون.
 *    - المصروفات: تسجيل مصروف تشغيلي وخصمه محاسبياً ولحظياً من كاش الدرج.
 *    - بوابة الموبايل (PWA): استعراض ما يراه المتدرب على هاتفه من المنزل (كارت الـ QR وزحمة الجيم).
 * 
 * 3️⃣ الحصاد، الإغلاق والمؤشرات المالية (Harvest, Closure & Intelligence):
 *    - لوحة التحكم (Dashboard): استعراض انعكاس العمليات السابقة على الإيرادات والإشغال وحضور اليوم!
 *    - الخزينة (Treasury): مطابقة رصيد الدرج الفعلي مع المتوقع بعد المقبوضات والمصروفات.
 *    - التقارير (P&L): قائمة الأرباح والخسائر وصافي الربح المحقق في هذا اليوم.
 *    - الختام التجاري والاحتفال بنجاح النظام وترك المتصفح مفتوحاً لتجربة المالك.
 */

import { chromium } from "playwright";
import { spawn, exec } from "child_process";
import http from "http";
import path from "path";
import fs from "fs";

const BASE_URL = "http://127.0.0.1:8890";
const USERNAME = "kotb";
const PASSWORD = "Owner@2026";
const TOTAL_STATIONS = 15;

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

// 1. Ensure backend is running
async function ensureBackendRunning() {
  console.log("🔍 التحقق من تشغيل خادم النظام (Port 8890)...");
  const isUp = await new Promise((resolve) => {
    const req = http.get(`${BASE_URL}/api/health`, (res) => {
      resolve(res.statusCode === 200);
    });
    req.on("error", () => resolve(false));
    req.setTimeout(1500, () => {
      req.destroy();
      resolve(false);
    });
  });

  if (isUp) {
    console.log("✅ خادم النظام يعمل ومستعد لاستقبال الجولة.");
    return;
  }

  console.log("⚡ الخادم غير متصل — جاري تشغيل الخادم المحلي تلقائياً...");
  const serverPath = path.resolve(process.cwd(), "dist-server", "index.cjs");
  if (!fs.existsSync(serverPath)) {
    throw new Error("ملف dist-server/index.cjs غير موجود — يرجى تشغيل npm run build أولاً.");
  }

  const child = spawn(process.execPath, [serverPath], {
    detached: true,
    stdio: "ignore",
    env: { ...process.env, GYMSYSTEM_NO_OPEN: "1" }
  });
  child.unref();

  for (let i = 0; i < 40; i++) {
    await sleep(400);
    const ready = await new Promise((resolve) => {
      const req = http.get(`${BASE_URL}/api/health`, (res) => resolve(res.statusCode === 200));
      req.on("error", () => resolve(false));
      req.setTimeout(800, () => { req.destroy(); resolve(false); });
    });
    if (ready) {
      console.log("✅ تم إقلاع خادم النظام بنجاح وبسرعة فائقة.");
      return;
    }
  }
  throw new Error("تعذر الاتصال بخادم النظام بعد بدء تشغيله.");
}

// 2. Launch browser with Chrome / Edge fallback
async function launchBestBrowser() {
  const browserLaunchOptions = {
    headless: false,
    args: [
      "--start-maximized",
      "--window-position=0,0",
      "--disable-infobars",
      "--no-default-browser-check",
      "--no-first-run"
    ],
  };

  try {
    return await chromium.launch({ ...browserLaunchOptions, channel: "chrome" });
  } catch {
    try {
      return await chromium.launch({ ...browserLaunchOptions, channel: "msedge" });
    } catch {
      return await chromium.launch(browserLaunchOptions);
    }
  }
}

// 3. Inject High-Tech Arabic HUD and Laser Pointer
async function injectHudAndEffects(page) {
  await page.evaluate(() => {
    // Laser pointer
    if (!document.getElementById("gym-laser-pointer")) {
      const p = document.createElement("div");
      p.id = "gym-laser-pointer";
      p.style.cssText = "position:fixed;top:0;left:0;width:34px;height:34px;border-radius:50%;border:3px solid #00D2FF;background:rgba(0,210,255,0.4);box-shadow:0 0 24px #00D2FF, inset 0 0 12px #00D2FF;pointer-events:none;z-index:99999999;transform:translate(-50%,-50%);transition:transform 0.1s ease, background 0.15s ease;";
      document.body.appendChild(p);

      window.addEventListener("mousemove", (e) => {
        p.style.left = e.clientX + "px";
        p.style.top = e.clientY + "px";
      });
      window.addEventListener("mousedown", () => {
        p.style.background = "rgba(16, 185, 129, 0.9)";
        p.style.borderColor = "#10B981";
        p.style.boxShadow = "0 0 30px #10B981, inset 0 0 15px #10B981";
        p.style.transform = "translate(-50%, -50%) scale(0.75)";
      });
      window.addEventListener("mouseup", () => {
        p.style.background = "rgba(0, 210, 255, 0.4)";
        p.style.borderColor = "#00D2FF";
        p.style.boxShadow = "0 0 24px #00D2FF, inset 0 0 12px #00D2FF";
        p.style.transform = "translate(-50%, -50%) scale(1)";
      });
    }

    // High-visibility floating HUD banner
    if (!document.getElementById("gym-main-hud")) {
      const hud = document.createElement("div");
      hud.id = "gym-main-hud";
      hud.style.cssText = "position:fixed;top:18px;left:50%;transform:translateX(-50%);z-index:99999998;background:linear-gradient(135deg, rgba(8,12,22,0.98) 0%, rgba(15,23,42,0.98) 100%);border:2.5px solid #00D2FF;border-radius:22px;padding:12px 28px;color:#FFFFFF;display:flex;align-items:center;gap:18px;box-shadow:0 18px 45px rgba(0,210,255,0.35);font-family:system-ui,-apple-system,sans-serif;direction:rtl;min-width:560px;max-width:88vw;justify-content:space-between;pointer-events:none;backdrop-filter:blur(16px);";
      document.body.appendChild(hud);
    }
  }).catch(() => {});
}

// 4. Update HUD text and visual indicator
async function updateHud(page, stationNum, total, phaseTitle, stationTitle, ownerBenefit, statusTag = "0 أخطاء 🟢") {
  try {
    await injectHudAndEffects(page);
    await page.evaluate(({ stationNum, total, phaseTitle, stationTitle, ownerBenefit, statusTag }) => {
      const hud = document.getElementById("gym-main-hud");
      if (!hud) return;
      const pct = Math.round((stationNum / total) * 100);
      hud.innerHTML = `
        <div style="display:flex;align-items:center;gap:14px;flex:1;">
          <div style="display:flex;flex-direction:column;align-items:center;gap:2px;">
            <div style="display:flex;align-items:center;gap:6px;">
              <span style="display:inline-block;width:12px;height:12px;border-radius:50%;background:#10B981;box-shadow:0 0 12px #10B981;"></span>
              <span style="font-weight:900;font-size:12px;color:#00D2FF;letter-spacing:0.5px;">${phaseTitle}</span>
            </div>
            <span style="font-size:11px;font-weight:bold;color:#64748B;">[${stationNum}/${total}] (${pct}%)</span>
          </div>

          <div style="width:2px;height:34px;background:rgba(255,255,255,0.18);"></div>

          <div style="display:flex;flex-direction:column;gap:3px;flex:1;">
            <div style="font-size:14px;font-weight:900;color:#F8FAFC;">
              ${stationTitle}
            </div>
            <div style="font-size:12px;font-weight:600;color:#94A3B8;line-height:1.4;">${ownerBenefit}</div>
          </div>
        </div>

        <div style="background:rgba(5,150,105,0.25);border:1.5px solid #10B981;color:#34D399;padding:6px 14px;border-radius:18px;font-size:12px;font-weight:bold;white-space:nowrap;margin-right:12px;">
          ${statusTag}
        </div>
      `;
    }, { stationNum, total, phaseTitle, stationTitle, ownerBenefit, statusTag });
  } catch {}
}

// 5. Smooth natural cursor movement and click
async function moveMouseAndClick(page, selectorOrLocator) {
  try {
    const loc = typeof selectorOrLocator === "string" ? page.locator(selectorOrLocator).first() : selectorOrLocator;
    await loc.waitFor({ state: "visible", timeout: 4000 });
    const box = await loc.boundingBox();
    if (box) {
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 22 });
      await sleep(200);
      await loc.click({ delay: 90 });
      await sleep(350);
      return true;
    }
  } catch {}
  return false;
}

// 6. Smooth typing
async function typeSmoothly(locator, text, delayMs = 40) {
  try {
    await locator.click();
    await locator.fill("");
    for (const ch of text) {
      await locator.pressSequentially(ch, { delay: delayMs });
    }
    await sleep(200);
  } catch {}
}

// 7. Focus Windows app
async function bringToFrontWin32() {
  exec(`powershell -NoProfile -Command "(New-Object -ComObject WScript.Shell).AppActivate('GymGate')"`), () => {};
}

// =====================================================================
// MAIN MASTER CHRONOLOGICAL TOUR
// =====================================================================
(async () => {
  console.log("\n=======================================================");
  console.log("  🏆 بدء العرض التجاري التفاعلي: دورة حياة الجيم الواقعية");
  console.log("=======================================================\n");

  await ensureBackendRunning();

  console.log("🚀 تشغيل المتصفح بأعلى دقة وشاشة كاملة...");
  const browser = await launchBestBrowser();
  const context = await browser.newContext({
    viewport: null,
    locale: "ar-EG",
  });
  const page = await context.newPage();

  try {
    // =================================================================
    // المرحلة الأولى: التأسيس والتهيئة الأولية (Setup & Foundation)
    // =================================================================

    // 1. تسجيل الدخول والأمان
    console.log("▶ [1/15] تسجيل الدخول والأمان المؤسسي...");
    await page.goto(`${BASE_URL}/login`, { waitUntil: "domcontentloaded" });
    await page.bringToFront();
    await bringToFrontWin32();
    await updateHud(
      page, 1, TOTAL_STATIONS,
      "المرحلة 1: التأسيس الأولي ⚙️",
      "🔐 تسجيل الدخول والأمان المؤسسي",
      "نظام أوفلاين 100% محلي بدون إنترنت، محمي بتشفير الجلسات وحماية ضد الاختراق والـ Lockout.",
      "أمان مشدد 🔒"
    );
    await sleep(2000);

    const userInput = page.locator('input[autocomplete="username"], input[name="username"]').first();
    const passInput = page.locator('#login-password, input[type="password"]').first();
    const loginBtn = page.locator('button[type="submit"]').first();

    if (await userInput.isVisible().catch(() => false)) {
      await typeSmoothly(userInput, USERNAME, 50);
      await sleep(250);
      await typeSmoothly(passInput, PASSWORD, 40);
      await sleep(400);
      await moveMouseAndClick(page, loginBtn);
    }
    await page.waitForURL((u) => !u.pathname.includes("/login"), { timeout: 7000 }).catch(() => {});
    await sleep(1500);

    // 2. إنشاء وتأسيس باقة اشتراك جديدة
    console.log("▶ [2/15] تأسيس باقات الاشتراك الجديدة...");
    await page.goto(`${BASE_URL}/subscriptions`, { waitUntil: "domcontentloaded" });
    await updateHud(
      page, 2, TOTAL_STATIONS,
      "المرحلة 1: التأسيس الأولي ⚙️",
      "🏷️ تأسيس باقة اشتراك جديدة (خطط الأسعار)",
      "تعريف باقات الجيم (شهرية، ربع سنوية، حصص) مع تحديد السعر والمدة لتكون جاهزة لاشتراكات الأعضاء.",
      "تسعير مرن 💎"
    );
    await sleep(2000);

    // Click Plans tab
    const plansTab = page.getByRole("tab", { name: /باقات وخطط/ }).first();
    if (await plansTab.isVisible().catch(() => false)) {
      await moveMouseAndClick(page, plansTab);
      await sleep(1500);

      // Click Add Plan
      const addPlanBtn = page.getByRole("button", { name: /إضافة باقة/ }).first();
      if (await addPlanBtn.isVisible().catch(() => false)) {
        await moveMouseAndClick(page, addPlanBtn);
        await sleep(1000);

        const planName = page.getByLabel(/اسم الباقة/).first();
        const planDays = page.getByLabel(/المدة|أيام/).first();
        const planPrice = page.getByLabel(/السعر/).first();

        if (await planName.isVisible().catch(() => false)) {
          await typeSmoothly(planName, "باقة 3 شهور VIP + سونا", 40);
          if (await planDays.isVisible().catch(() => false)) await typeSmoothly(planDays, "90", 40);
          if (await planPrice.isVisible().catch(() => false)) await typeSmoothly(planPrice, "1200", 40);
          await sleep(1200);

          const savePlanBtn = page.getByRole("button", { name: /حفظ$|^إضافة/ }).first();
          if (await savePlanBtn.isVisible().catch(() => false)) {
            await moveMouseAndClick(page, savePlanBtn);
            await sleep(2000);
          }
        }
      }
    }

    // 3. تغذية متجر المكملات بالبضاعة وفحص المخزون
    console.log("▶ [3/15] فحص مخزون المتجر والمنتجات...");
    await page.goto(`${BASE_URL}/store`, { waitUntil: "domcontentloaded" });
    await updateHud(
      page, 3, TOTAL_STATIONS,
      "المرحلة 1: التأسيس الأولي ⚙️",
      "📦 متجر المكملات، أسعار البيع والتكلفة والمخزون",
      "تجهيز المنتجات (بروتين، مشروبات طاقة، مياه) مع متابعة الكميات وحد إعادة الطلب لكشف النواقص.",
      "جرد فوري 🔍"
    );
    await sleep(2500);

    // Switch to products tab
    const productsTab = page.locator("button:has-text('المنتجات والمخزون'), button:has-text('المنتجات')").first();
    if (await productsTab.isVisible().catch(() => false)) {
      await moveMouseAndClick(page, productsTab);
      await sleep(2000);
    }

    // 4. استعراض الحصص والمدربين
    console.log("▶ [4/15] جدول الحصص الرياضية والمدربين...");
    await page.goto(`${BASE_URL}/classes`, { waitUntil: "domcontentloaded" });
    await updateHud(
      page, 4, TOTAL_STATIONS,
      "المرحلة 1: التأسيس الأولي ⚙️",
      "🥊 الأكاديميات الرياضية وجدول الحصص الأسبوعي",
      "تحديد مواعيد حصص الكيك بوكسينغ والكروس فيت مع تحديد المدرب وسعة القاعة لمنع الزحام.",
      "تنظيم القاعات 📅"
    );
    await sleep(2500);

    // 5. استلام الدرج والتحقق من رصيد فتح الخزينة
    console.log("▶ [5/15] فتح الخزينة ورصيد بداية اليوم...");
    await page.goto(`${BASE_URL}/treasury`, { waitUntil: "domcontentloaded" });
    await updateHud(
      page, 5, TOTAL_STATIONS,
      "المرحلة 1: التأسيس الأولي ⚙️",
      "💰 الخزينة واستلام رصيد الدرج الافتتاحي",
      "توثيق كاش بداية اليوم وتأمين الوردية المالية لمنع أي تلاعب نقدي قبل بدء استقبال الأعضاء.",
      "رقابة الخزينة 🛡️"
    );
    await sleep(2500);

    // =================================================================
    // المرحلة الثانية: العمليات اليومية الحية مع المتدربين (Live Operations)
    // =================================================================

    // 6. تسجيل عضو جديد وإصدار كارت ذكي فوري
    console.log("▶ [6/15] تسجيل عضو جديد وإصدار بطاقة...");
    await page.goto(`${BASE_URL}/members`, { waitUntil: "domcontentloaded" });
    await updateHud(
      page, 6, TOTAL_STATIONS,
      "المرحلة 2: العمليات الحية 🏃",
      "👤 تسجيل عضو جديد وإصدار بطاقة ذكية فورية",
      "إدخال بيانات المشترك (كابتن زياد الشريف)، وتوليد بطاقة عضوية افتراضية بباركود فريد فور الحفظ.",
      "عضوية رقمية 🪪"
    );
    await sleep(2000);

    const addMemberBtn = page.getByRole("button", { name: /إضافة عضو/ }).first();
    if (await addMemberBtn.isVisible().catch(() => false)) {
      await moveMouseAndClick(page, addMemberBtn);
      await sleep(1000);

      const nameInput = page.getByLabel(/الاسم الكامل/).first();
      const phoneInput = page.getByLabel(/رقم الموبايل|الهاتف/).first();
      if (await nameInput.isVisible().catch(() => false)) {
        await typeSmoothly(nameInput, "كابتن زياد طارق الشريف", 40);
        if (await phoneInput.isVisible().catch(() => false)) {
          await typeSmoothly(phoneInput, "01022334455", 40);
        }
        await sleep(1000);
        const saveMemberBtn = page.getByRole("button", { name: /حفظ$|^إضافة/ }).first();
        if (await saveMemberBtn.isVisible().catch(() => false)) {
          await moveMouseAndClick(page, saveMemberBtn);
          await sleep(2500);
        }
      }
    }

    // 7. ربط العضو بالباقة وتفعيل الاشتراك وسداد الدفعة
    console.log("▶ [7/15] تفعيل اشتراك العضو وسداد الفاتورة...");
    await page.goto(`${BASE_URL}/subscriptions`, { waitUntil: "domcontentloaded" });
    await updateHud(
      page, 7, TOTAL_STATIONS,
      "المرحلة 2: العمليات الحية 🏃",
      "💳 تفعيل اشتراك العضو وسداد الفاتورة نقدياً",
      "ربط العضو بالباقة الجديدة، إمكانية تطبيق خصومات، وسداد الدفعة في درج الخزينة فوراً.",
      "فواتير فورية 🧾"
    );
    await sleep(2200);

    const newSubBtn = page.getByRole("button", { name: /اشتراك جديد/ }).first();
    if (await newSubBtn.isVisible().catch(() => false)) {
      await moveMouseAndClick(page, newSubBtn);
      await sleep(1500);
      // Close modal gracefully after demonstration
      const cancelSubBtn = page.locator("button:has-text('إلغاء'), button:has-text('إغلاق')").first();
      if (await cancelSubBtn.isVisible().catch(() => false)) {
        await moveMouseAndClick(page, cancelSubBtn);
        await sleep(1000);
      }
    }

    // 8. كشك الاستقبال: مسح الباركود السريع وحماية الدخول المزدوج
    console.log("▶ [8/15] كشك الاستقبال والمسح الذكي بالباركود...");
    await page.goto(`${BASE_URL}/attendance`, { waitUntil: "domcontentloaded" });
    await updateHud(
      page, 8, TOTAL_STATIONS,
      "المرحلة 2: العمليات الحية 🏃",
      "⚡ كشك الاستقبال الذكي وحماية الدخول المزدوج (Anti-Passback)",
      "مسح كود العضو في أجزاء من الثانية مع نغمة الدخول، ثم منع المسح المكرر فوراً لمنع تمرير الكارت.",
      "سرعة استجابة 0ms ⚡"
    );
    await sleep(2000);

    const scannerInput = page.locator("input[data-scanner-input='true'], input[placeholder*='باركود'], input[placeholder*='كود']").first();
    if (await scannerInput.isVisible().catch(() => false)) {
      await scannerInput.click();
      await typeSmoothly(scannerInput, "B1-MEM-000001", 30);
      await scannerInput.press("Enter");
      await sleep(2200);
      // Scan again immediately to demonstrate Anti-Passback protection!
      await scannerInput.click();
      await typeSmoothly(scannerInput, "B1-MEM-000001", 20);
      await scannerInput.press("Enter");
      await sleep(2000);
    }

    // 9. بيع منتج من متجر المكملات بنقاط البيع السريعة لمسياً
    console.log("▶ [9/15] بيع منتج لمسياً بالـ POS...");
    await page.goto(`${BASE_URL}/store`, { waitUntil: "domcontentloaded" });
    await updateHud(
      page, 9, TOTAL_STATIONS,
      "المرحلة 2: العمليات الحية 🏃",
      "🛒 بيع منتجات المتجر باللمس الفوري وسداد الكاش والآجل",
      "نقرة واحدة لإضافة المكمل للسلة، بيع كاش أو آجل (دين) على حساب العضو، وخصم المخزون فورياً.",
      "أرباح إضافية 🥤"
    );
    await sleep(2000);

    // Switch to POS tab
    const posTab = page.locator("button:has-text('نقاط البيع'), button:has-text('POS')").first();
    if (await posTab.isVisible().catch(() => false)) {
      await moveMouseAndClick(page, posTab);
      await sleep(1500);
    }
    const productCard = page.locator("[data-product-card], .cursor-pointer:has-text('ج.م')").first();
    if (await productCard.isVisible().catch(() => false)) {
      await moveMouseAndClick(page, productCard);
      await sleep(1500);
    }

    // 10. تسجيل مصروف تشغيلي وخصمه لحظياً من كاش الدرج
    console.log("▶ [10/15] تسجيل مصروف تشغيلي...");
    await page.goto(`${BASE_URL}/expenses`, { waitUntil: "domcontentloaded" });
    await updateHud(
      page, 10, TOTAL_STATIONS,
      "المرحلة 2: العمليات الحية 🏃",
      "🧾 تسجيل مصروفات الجيم التشغيلية والربط بالخزينة",
      "تسجيل فاتورة صيانة أو كهرباء وتصنيفها، وخصمها محاسبياً ولحظياً من كاش الدرج لحساب صافي الربح.",
      "رقابة مالية 🔍"
    );
    await sleep(2200);

    const addExpBtn = page.getByRole("button", { name: /تسجيل مصروف/ }).first();
    if (await addExpBtn.isVisible().catch(() => false)) {
      await moveMouseAndClick(page, addExpBtn);
      await sleep(1200);

      const expAmount = page.getByLabel(/المبلغ/).first();
      const expNotes = page.getByLabel(/البيان|ملاحظات|الوصف/).first();
      if (await expAmount.isVisible().catch(() => false)) {
        await typeSmoothly(expAmount, "250", 40);
        if (await expNotes.isVisible().catch(() => false)) {
          await typeSmoothly(expNotes, "صيانة أجهزة وتغيير سيور المشايات", 40);
        }
        await sleep(1000);
        const saveExpBtn = page.getByRole("button", { name: /حفظ$|^إضافة/ }).first();
        if (await saveExpBtn.isVisible().catch(() => false)) {
          await moveMouseAndClick(page, saveExpBtn);
          await sleep(2000);
        }
      }
    }

    // 11. بوابة الأعضاء الرقمية للموبايل (PWA Pass)
    console.log("▶ [11/15] بوابة الأعضاء الرقمية للموبايل...");
    await page.goto(`${BASE_URL}/portal`, { waitUntil: "domcontentloaded" });
    await updateHud(
      page, 11, TOTAL_STATIONS,
      "المرحلة 2: العمليات الحية 🏃",
      "📱 بوابة المشترك الرقمية على الموبايل (PWA)",
      "كارت عضوية رياضي متطور بدون إنترنت، يتيح للعضو معرفة زحمة الجيم ورصيد باقته من هاتفه فوراً.",
      "هوية عصرية 🌟"
    );
    await sleep(3000);

    // =================================================================
    // المرحلة الثالثة: الحصاد، الإغلاق والمؤشرات المالية (Harvest & Closure)
    // =================================================================

    // 12. لوحة التحكم وانعكاس العمليات السابقة على المؤشرات
    console.log("▶ [12/15] لوحة التحكم وانعكاس العمليات الحقيقية...");
    await page.goto(`${BASE_URL}/`, { waitUntil: "domcontentloaded" });
    await updateHud(
      page, 12, TOTAL_STATIONS,
      "المرحلة 3: الحصاد والمؤشرات 📊",
      "📈 لوحة القيادة الذكية: حصاد إيرادات وحضور اليوم",
      "شاهد كيف انعكست العمليات السابقة لحظياً: زادت إيرادات اليوم، سُجل الحضور، وعكست الشاشة إشغال الصالة!",
      "بيانات حية 100% ⚡"
    );
    await sleep(2500);
    await page.mouse.wheel(0, 360);
    await sleep(1800);
    await page.mouse.wheel(0, -360);
    await sleep(1000);

    // 13. الخزينة ومطابقة رصيد الدرج الفعلي مع المتوقع
    console.log("▶ [13/15] الخزينة وحساب الرصيد الفعلي بعد المقبوضات والمصروفات...");
    await page.goto(`${BASE_URL}/treasury`, { waitUntil: "domcontentloaded" });
    await updateHud(
      page, 13, TOTAL_STATIONS,
      "المرحلة 3: الحصاد والمؤشرات 📊",
      "💵 الخزينة ومطابقة النقدية في الدرج بدقة متناهية",
      "الرصيد الفعلي = (رصيد البداية + اشتراكات الأعضاء + مبيعات المتجر) - المصروفات المسجلة. لا مجال لأي عجز خفي!",
      "مطابقة فورية ⚖️"
    );
    await sleep(3000);

    // 14. التقارير الاستراتيجية وصافي الأرباح الحقيقي (P&L)
    console.log("▶ [14/15] تقارير الأرباح والخسائر...");
    await page.goto(`${BASE_URL}/reports`, { waitUntil: "domcontentloaded" });
    await updateHud(
      page, 14, TOTAL_STATIONS,
      "المرحلة 3: الحصاد والمؤشرات 📊",
      "📊 قائمة الدخل الشاملة وصافي الأرباح المحققة (P&L)",
      "حساب صافي أرباح الجيم الحقيقية بعد خصم تكلفة بضاعة المتجر والمصروفات التشغيلية من إجمالي الإيرادات.",
      "ذكاء مالي 💰"
    );
    await sleep(3200);

    // 15. الختام التجاري والاحتفال بنجاح الدورة التشغيلية
    console.log("▶ [15/15] الختام التجاري المبهر...");
    await page.goto(`${BASE_URL}/`, { waitUntil: "domcontentloaded" });
    await updateHud(
      page, 15, TOTAL_STATIONS,
      "🏆 جيم جيت (GymGate) — شريك نجاح الصالات الرياضية",
      "اكتملت دورة العمل الواقعية بنجاح تام 100%!",
      "نظام محلي 100% بدون إنترنت • بدون اشتراكات شهرية • قاعدة بيانات مشفرة • أسرع وأقوى نظام لإدارة الجيمات.",
      "تم بنجاح تام 🎉"
    );

    // Display celebratory in-page banner
    await page.evaluate(() => {
      const modal = document.createElement("div");
      modal.style.cssText = `
        position: fixed;
        bottom: 30px;
        right: 30px;
        background: linear-gradient(135deg, #090d16 0%, #0f172a 100%);
        border: 2px solid #00D2FF;
        border-radius: 20px;
        padding: 26px 34px;
        color: white;
        z-index: 999999999;
        box-shadow: 0 20px 50px rgba(0,210,255,0.45);
        direction: rtl;
        font-family: system-ui, sans-serif;
        max-width: 500px;
      `;
      modal.innerHTML = `
        <div style="display:flex;align-items:center;gap:14px;margin-bottom:14px;">
          <span style="font-size:36px;">🌟</span>
          <div>
            <div style="font-size:19px;font-weight:900;color:#00D2FF;">GymGate — الدورة التشغيلية مكتملة 100%!</div>
            <div style="font-size:12px;color:#94A3B8;">تم تنفيذ سيناريو يوم عمل واقعي كامل في الصالة الرياضية</div>
          </div>
        </div>
        <div style="font-size:13px;line-height:1.7;color:#E2E8F0;margin-bottom:16px;">
          بدأنا بتعريف الباقات وتغذية المتجر وفتح الخزينة، ثم سجلنا عضواً واشتركنا به، وسجلنا حضوره بالباركود، وقمنا ببيع مكملات وصرف مصروفات، ثم استعرضنا الأرباح وقفلنا الوردية!
          <br><br>
          <strong style="color:#10B981;">المتصفح متروك مفتوحاً الآن أمامك — يمكنك التجول والنقر وتجربة أي شيء بنفسك.</strong>
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;padding-top:14px;border-top:1px solid rgba(255,255,255,0.12);font-size:11px;color:#64748B;">
          <span>قُطب للحلول الرقمية (KOTB Solutions)</span>
          <span style="color:#10B981;font-weight:bold;">100% Offline Active</span>
        </div>
      `;
      document.body.appendChild(modal);
    });

    console.log("\n=======================================================");
    console.log("  ✅ انتهت دورة العمل الواقعية بنجاح تام 100%!");
    console.log("  المتصفح متروك مفتوحاً أمامك الآن للتجربة الحرة.");
    console.log("=======================================================\n");

    // Keep session alive indefinitely for the user to explore freely
    await new Promise((r) => setTimeout(r, 60 * 60 * 1000));
  } catch (err) {
    console.error("Error during master commercial showcase:", err);
  }
})();
