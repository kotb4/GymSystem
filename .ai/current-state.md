# Current Development State

> **Last Updated:** 2026-11-16  
> **Status:** TASK-300 مكتمل: تعميم مهارة `unslop` وهندسة الـ RTL العربية الاحترافية على كافة شاشات وموديولات النظام الـ 36 بدون استثناء — إزالة التوهجات والنيون والبهرجة المصطنعة والـ Emojis من جميع الجداول والبطاقات والتبويبات، واعتماد الأسطح الفحمية المطفية الفاخرة (Matte Obsidian) وشبكة الـ 4px والأرقام الجدولية `tabular-nums` وعزل نسب التغير داخل `<bdi dir="ltr">`، واجتياز 105/105 ملفات اختبار (1,152/1,152 اختباراً) وبناء النسخة التنفيذية `dist-exe/GymGate.exe` (100 MB).

---

## 1. Quick Agent Orientation

If you are a new AI agent continuing this project, **read this first**:
- **Application:** GymGate (جيم جيت) — Powered by KOTB Digital Solutions (قُطب للحلول الرقمية). Offline-first gym management application for Windows, fully Arabic (RTL-first).
- **Backend:** Node.js ≥24 with native `node:sqlite` (synchronous, WAL mode). Listens on `0.0.0.0:8890`. Single process owns the SQLite database.
- **Frontend:** React 19 + TypeScript + Tailwind CSS v4, built with Vite to `dist/`, served statically by the Node backend.
- **Single Source of Truth:** `%LOCALAPPDATA%\GymGate\Database\gym.db` (with automatic, seamless fallback to `%LOCALAPPDATA%\GymSystem\Database\gym.db` to protect existing user data). No business data in browser localStorage/IndexedDB.
- **Current Database Version:** Migration `v67` (`src/db/migrations.ts`). Append-only, never alter existing migrations.
- **Current Business Services:** 59 services in `src/core/services/` (backend-only). Frontend calls via `api.*` (`POST /api/rpc`).
- **Owner Mandate (Rule 16):** Always run `npm run build:exe` after completing tasks to produce the updated `dist-exe/GymGate.exe` and `dist-exe/GymSystem.exe`.

---

## 2. Recent Completed Milestones (TASK-224 .. TASK-300)

### TASK-300: تعميم مهارة Unslop وهندسة الـ RTL العربية على كامل شاشات النظام الـ 36 (Done — 2026-11-16)
- **ما تم إنجازه والتحقق منه على كافة حزم النظام:**
  1. **المرحلة 0 والداش بورد:** أسطح فحمية مطفية (`#07090e`, `#0f131c`)، تصفير الـ tracking على اللغة العربية، ضبط كروت الـ StatCard مع `<bdi dir="ltr">` للنسب والإشارات، وتنظيف الشريط الجانبي والداش بورد.
  2. **حزمة 1 (شاشات الدخول والبوابة):** تنظيف `login-page.tsx`, `setup-page.tsx`, `license-page.tsx` من دوائر التمويه اللوني الضبابية، وتنظيف `member-portal-page.tsx` من الـ Emojis في بطاقات الإشغال وتصريح المشترك الذكي.
  3. **حزمتي 2 و 3 (الاستقبال والأعضاء):** تنظيف `reception-tab.tsx` و `reception-kiosk-panel.tsx` من ليزر المسح الوهمي والـ `animate-pulse` و `animate-ping`، وتنقية `members-page.tsx` و `member-profile` (الرأس، الإحصائيات، وتبويب InBody) و `subscriptions-page.tsx` و `cards-page.tsx` من الـ Emojis والألوان الفاقعة وتوحيد شبكة الباقات.
  4. **حزمة 4 (المالية والخزينة):** تنظيف `treasury/index.tsx` و `payments-page.tsx` و `debts-page.tsx` و `expenses-page.tsx` من الوميض والتوهج النيوني وتوحيد دفتر اليومية وكروت الخزائن المزدوجة.
  5. **حزمة 5 (المتجر والمشتريات):** إزالة التوهجات والحدود الملونة في `store-page.tsx` و `purchases-page.tsx` وضبط كروت المؤشرات الخمسة والأزرار عالية التباين.
  6. **حزمة 6 (الأكاديميات والتدريب والمدربون):** تنظيف `classes-page.tsx` و `private-training-page.tsx` و `trainers-page.tsx` و `trainer-attendance-page.tsx`، وإزالة الـ Emojis من شارات التواجد في الصالة وحالات الحضور.
  7. **حزمة 7 (الموارد البشرية وكادر العمل):** تنظيف `employees-page.tsx` و `hr-page.tsx` و `employee-checkin-page.tsx` و `staff-page.tsx`، وإزالة وميض النقاط وأيقونات Sparkles واستبدالها برادارات حضور وأرقام منضبطة.
  8. **حزمة 8 (التسويق ونمو العملاء والرسائل):** تدقيق `crm-page.tsx` و `loyalty-page.tsx` و `referrals-page.tsx`، وتنظيف `messages-page.tsx` من 9 مواضع لـ `shadow-glow-sm` والـ Emojis في بوابة الواتساب.
  9. **حزمة 9 (التقارير والحوكمة والإعدادات):** تنظيف `audit-page.tsx` و `settings-page.tsx` (استبدال Sparkles بـ KeyRound وإزالة التوهجات وأشرطة الحفظ العائمة) و `developer-page.tsx` و `reports-page.tsx`.
- **التحقق الشامل:**
  - `npm run typecheck` و `npm run typecheck:server`: صفر أخطاء.
  - `npm test`: 105/105 ملفات اختبار ناجحة بنسبة 100% (1,152/1,152 اختباراً).
  - `npm run sync:docs`: متطابق تماماً بدون أي انحراف.
  - `npm run build:exe`: تم بناء الحزمة التنفيذية `dist-exe/GymGate.exe` بنجاح كامل (100 MB).

### TASK-299: تطبيق المرحلة 0 (نواة التصميم والمكونات والهيكل) والداش بورد وفق مهارة Unslop (Done — 2026-11-16)
- **ما تم إنجازه والتحقق منه:**
  1. **المرحلة 0: نواة التصميم ومكتبة المكونات المشتركة (`src/index.css` و `src/components/ui/*`):**
     - تهدئة ألوان الواجهة من التوهج السيبراني والنيون الصاخب إلى درجات فحمية مطفية راقية (Matte Obsidian: `--color-base: #07090e`, `--color-surface: #0a0d14`, `--color-panel: #0f131c`, `--color-raised: #151b26`).
     - استبدال الحدود الزرقاء المتوهجة (`--color-line-strong: rgba(0, 85, 255, 0.32)`) بحدود رمادية دقيقة وهادئة (`rgba(255, 255, 255, 0.13)`).
     - تصفير تباعد الأحرف (`letter-spacing: 0`) على كامل نصوص اللغة العربية لأن الـ tracking يشوه اتصال الحروف.
     - تنقيح `Card` و `StatCard` و `Button` و `Tabs`: إزالة الـ `hover:-translate-y-0.5` الاهتزازية والـ `shadow-glow-sm`، وتثبيت حواف nested radius متدرجة وأرقام جدولية `tabular-nums`، وعزل نسب التغير داخل `<bdi dir="ltr">` لمنع انقلاب إشارات `+` و `%` في الـ RTL.
  2. **الهيكل والشريط الجانبي (`src/components/layout/sidebar.tsx`):**
     - إزالة الألوان المتعددة (rainbow headers) عن أقسام القائمة وتوحيدها برمادي هادئ وأيقونات متناسقة.
     - إزالة التدرج والوهج الأزرق عن العنصر النشط (Active nav item) واستبداله بانتقال سطحي هادئ (`bg-white/[0.07] border-white/[0.12]`) مع شريط تمييزي عمودي كحلي بسيط.
     - تنظيف رأس الشريط الجانبي وشعار النظام من التوهجات والظلال المشوشة.
  3. **لوحة التحكم (`src/pages/dashboard-page.tsx` و `system-health-card.tsx`):**
     - استبدال الترحيب الصاخب "صباح الخير" ومؤشر النبض الأخضر الدائم بعنوان سياقي رصين "لوحة التحكم المركزية".
     - إزالة الـ Emojis من التبويبات الثلاثة (`⚡ نبض الجيم اليوم (الرئيسي)` -> `نبض اليوم`, `💰 المالية والأرباح` -> `المالية والأرباح`, `📈 حركة الصالة والنمو` -> `حركة الصالة والنمو`).
     - إعادة تصميم كروت المؤشرات الأربعة (KPIs) في وضع "نبض اليوم": استبدال التدرجات الفاقعة (الأخضر، السماوي، البنفسجي، الكهرماني) ببطاقات فحمية مطفية موحدة وأرقام بيضاء ساطعة عالية التباين.
     - استبدال بنر الوردية المفتوحة المتوهج (`animate-ping`) ببنر هادئ يحمل نقطة خضراء ثابتة وأرقام رصيد واضحة.
     - تنظيف بنك الإجراءات السريعة وحذف أيقونة الـ Sparkles والحدود الملونة الفاقعة.
     - إزالة كتل التوهج الضبابية (`blur-3xl blob`) في بطاقة المركز المالي، وتوحيد ألوان الرسوم البيانية في `SeriesChart` بلون قيادي كحلي `#0055ff` ومحاور رمادية هادئة.
  4. **التحقق الشامل وحزمة التشغيل:**
     - نجاح جميع اختبارات النظام: 105/105 ملفات اختبار (1,152/1,152 اختباراً).
     - نجاح `npm run typecheck` و `npm run typecheck:server` مع 0 أخطاء.
     - نجاح `npm run build` مع بناء كامل لـ Vite وحزمة الخادم `dist-server/index.cjs`.
     - بناء الحزمة التنفيذية `dist-exe/GymGate.exe` بنجاح (100 MB).

### TASK-297: تنظيف وهيكلة جذر المشروع وأرشفة الميديا وتحديث الحزمة التنفيذية (Done — 2026-11-14)
- **ما تم تنفيذه والتحقق منه:**
  1. **حذف مجلدات المخلفات المؤقتة:**
     - حذف `incoming-updates/` (توفير 12.6 MB و 572 ملف مكرر).
     - حذف `.playwright-cli/` (توفير 2.6 MB و 179 ملف سجلات و snapshots قديمة).
     - حذف `.agents/` (توفير 1.2 MB و 267 ملف لتكليفات فرق المساعدين السابقة).
     - حذف `.claude/` (توفير مهارات قديمة لأدوات خارجية).
  2. **تنظيف ملفات الجذر العشوائية:**
     - حذف `screenshot_attendance_fixed.png`.
     - حذف الإيصالات التجريبية `e2e-receipt.pdf` و `exe-receipt.pdf`.
     - حذف ملاحظات المستخدم القديمة المنتهية `User Problems.txt`.
  3. **نقل وتنظيم ملفات الميديا والتسويق:**
     - إنشاء مجلد `marketing/media/recordings/` ونقل كافة الفيديوهات الإعلانية المسجلة (`GymGate-Authentic-Demo.mp4`, `GymGate_Master_Commercial_Showcase.mp4` ... إلخ) والملف الصوتي `GymGate_voiceover.wav` إليه (~65 MB).
     - إبقاء مجلد `recordings/` فارغاً مع `.gitkeep` حتى لا تتعطل أي سكربتات تسجيل شاشة مؤتمتة عند استدعائها مستقبلاً.
  4. **تنظيم وثائق التدقيق والاختبارات:**
     - نقل `AUDIT_REPORT.md`, `TEST_INFRA.md`, `TEST_READY.md`, و `PROJECT.md` إلى `docs/audit/` ليبقى جذر المشروع فائق النظافة ويحتوي فقط على الوثائق الأساسية (`README.md`, `PROJECT_OVERVIEW.md`, `AGENTS.md`).
  5. **التحقق وتحديث الحزمة التنفيذية:**
     - نجاح جميع الاختبارات 105/105 ملفات (1,152/1,152) بنسبة 100%.
     - نجاح `npm run typecheck` و `npm run typecheck:server` مع صفر أخطاء.
     - نجاح `npm run sync:docs` بدون أي انحراف في الإحصائيات.
     - نجاح بناء النسخة التنفيذية الحديثة الكاملة عبر `npm run build:exe` وتوليد `dist-exe/GymGate.exe` (100 MB) مع مكتبات وقت التشغيل وحزمة الواتساب.

### TASK-296: تدقيق QA شامل للنظام (API + Sync + UI E2E + أداء 5 آلاف عضو) بقيادة Senior QA (Done — 2026-11-13)
- **ما تم تنفيذه والتحقق منه (صفر تعرض لبيانات الإنتاج — كل التشغيلات على مجلدات `GYMSYSTEM_DATA_DIR` مؤقتة ومنافذ عشوائية):**
  1. **المرحلة 2 — API/Sync (`tests/api-and-sync.test.mjs`، 51/51 PASS):** منصة اختبار HTTP صندوق-أسود تشغّل خادمين معزولين (Primary `B1` + Replica `B2`). تغطي: الإعداد مرة واحدة، قفل تسجيل الدخول، جلسات Cookie لكل مستخدم، مصفوفة RBAC للأدوار الأربعة (`owner|manager|reception|trainer`، بما فيها `users.manage` للمالك فقط و`sync` بحساب المطور `errors.developerOnly`)، IDOR الأقسام (استقبال رجال ضد عضوة قسم نساء)، رفض RPC خارج القائمة، 400 مقابل 500 للمدخلات المشوهة، تعارض تداخل الاشتراكات مع اقتراح تاريخ، حماية خصم>100% ورفض دفع سالب/صفر/NaN، خمول SQLi/XSS، نافذة المسح المزدوج، رفض حضور المنتهي/المجمّد، تمديد التجميد وإلغاؤه، التحقق من سر المزامنة (رفض سر خاطئ ورفض `gym-sec-default` الميت — migration v41 يولّد سراً عشوائياً)، Idempotency للـ Push، حماية انتحال `branchId=main`، Ack لعناصر غير معروفة، Push آمن بدون member_code، دورة Replica كاملة بلا تكرارات، ترقيم Pull (limit=2 لا يضيّع شيئاً)، واختبار اندفاع متوازٍ 12-way. التشغيل: `node tests/api-and-sync.test.mjs`.
  2. **المرحلة 3 — UI E2E (`scripts/qa-ui-e2e.mjs`، 11/11 PASS):** Playwright headless على Edge حصراً عبر a11y snapshots (بدون أي لقطات شاشة/رؤية): تفعيل الترخيص بلصق ملف صادر من `license-cli/license-tool.mjs issue-here`، معالج الإعداد الأول (يتطلب هاتف المالك)، إنشاء عضو مع النقر المزدوج على الزر (RPC `createMember` واحد بالضبط)، ظهور كود العضو `B1-MEM-000001`، قراءة الباركود من القائمة، إنشاء باقة من تبويب `🏷️ باقات وخطط الأسعار` بزر `إضافة باقة جديدة`، اشتراك عبر نافذة `اختر العضو` + `<select>` باقة + `حفظ`، تسجيل حضور من الكشك (`input[data-scanner-input='true']` + Enter)، مرونة عدم الاتصال (لا شاشة بيضاء؛ التعافي يتطلب `reload()` بعد `boot.failed`)، فلتر الفروع، ونظافة الكونسول/الشبكة (0 أخطاء خارج نافذة الأوفلاين). التشغيل: `node scripts/qa-ui-e2e.mjs`.
  3. **المرحلة 4 — الأداء (`scripts/qa-perf.mjs`، 11/11 PASS):** بذر مباشر في DB معزول (12 ثانية): 5,000 عضو + 5,000 اشتراك نشط + 20,000 حضور + 10,000 دفعة + 10,000 قيد دفتر مالي. وسيط زمن الاستجابة (median-of-3): `listMembers` صفحة1 23ms، صفحة عميقة 27ms، بحث LIKE 24ms، `smart=active` 28ms، `listRecentCheckIns` 29ms، `getPeriodReport`(30 يوم) 214ms، `getDashboardOverview` 189ms، `recordCheckIn` حي 32ms؛ التحقق من وجود 9 فهارس مطلوبة؛ الواجهة على بيانات 5 آلاف: أول عرض ~5.8s والبحث حتى العرض 33ms. لا كوارث N+1. التشغيل: `node scripts/qa-perf.mjs`.
- **الإصلاح:** **BUG-QA-01** في `tests/live-occupants.test.ts` — كان الطابع "قبل ساعة" يُبنى بـ `now.getHours() - 1` فينتج وقتاً غير صالح (`-1:07:00`) عند منتصف الليل محلياً (الوحيد الذي فشل يوماً في السوتة)؛ أُصلح بـ `new Date(Date.now() - 60*60*1000)` وتنسيقه. إعادة تشغيل السوتة كاملة: 105/105 ملفات، 1,152/1,152 اختباراً ناجحاً.
- **ملاحظات أمنية (بدون تغيير منتج):** fallback `gym-sec-default` الميت في `sync.service.ts` يُنصح باستبداله بسر عشوائي (دفاعاً إضافياً)؛ إعداد مزامنة الفروع محصور عمداً بحساب المطور `kotb`؛ `sync.getConfig` يخفي السر (`********`) لغير المطورين؛ فشل الإقلاع في الأوفلاين يحتاج إعادة تحميل يدوية للتعافي (موثق في الاختبار).
- **التحقق:** `npm test` 105/105 ملفات (1,152/1,152) ✓، `npm run typecheck` ✓، `npm run typecheck:server` ✓، `npm run sync:docs` بلا انحراف ✓، `npm run build:exe` ناجح (`dist-exe/GymGate.exe` محدّث) ✓. لم يتغير أي كود منتج — منصات اختبار QA + إصلاح خلل اختبار فقط (PROJECT_OVERVIEW.md بلا تغيير).

### TASK-295: تحسين النظام بالكامل وفق UI/UX Pro Max و Modern Web Guidance وإحكام مفاتيح الميزات والأمان وتحسين الحزمة (Done — 2026-11-12)
- **ما تم تنفيذه والتحقق منه:**
  1. **التصميم والألوان وحركة الواجهة (`index.html`, `src/index.css`, `src/components/layout/app-layout.tsx`):**
     - إضافة `<meta name="color-scheme" content="dark" />` في `index.html` لضبط عناصر المتصفح الأصلية (scrollbars/controls).
     - إضافة متغيرات `--color-foreground`, `--color-muted`, `--color-violet`, `--primary-rgb`, `--in-oklab`, `--in-oklch` مع دعم `@supports (linear-gradient(in oklab, white, black))`، وضبط `accent-color` و `scrollbar-color`/`scrollbar-width: thin` مع Fallback عبر `@supports not (scrollbar-color: auto)`، وتحويل `@keyframes pulse-dot` إلى `emerald`، وإضافة `@utility visually-hidden` و`@media (prefers-reduced-motion: reduce)` و`@media (forced-colors: active)`.
     - إضافة رابط تجاوز للمحتوى (`common.skipToContent`) و`h-dvh` و`overscroll-y-contain` و`[scrollbar-gutter:stable]` وsafe-area bottom padding في `AppLayout`، وتثبيت الشريط الإخباري المتحرك للشركة (`NewsTicker`) دائماً مع إزالة زر الإغلاق وتنظيف أي إخفاء سابق من `localStorage`.
  2. **المكونات المشتركة والرسوم البيانية وإتاحة الوصول (`modal.tsx`, `table.tsx`, `input.tsx`, `select.tsx`, `password-input.tsx`, `toast.tsx`, `sidebar.tsx`, `attendance-chart.tsx`, `series-chart.tsx`):**
     - إزالة مستمع `Escape` المكرر في `Modal` والاعتماد على `<dialog>` (`onCancel` / `closedby="any"`).
     - إصلاح تدرجات التمرير الأفقي في `DataTable` لتعمل بدقة في RTL/LTR وإزالة `uppercase tracking-wider` من العناوين العربية مع إضافة `ariaLabel`.
     - تحسين حقول الإدخال والاختيار (`min-h-12 text-base` لشاشات اللمس الخشنة، `:user-invalid`، `useId()` في `Select`، `aria-pressed` ووصف `screen-reader` في `PasswordInput`)، وتحويل `MobileBottomNav` إلى `<nav aria-label>`، وتزويد `AttendanceChart` و`SeriesChart` بـ `role="img"` + جداول `.visually-hidden`.
  3. **بوابة العضو وشاشات الدخول والإعداد (`member-portal.service.ts`, `member-portal-page.tsx`, `login-page.tsx`, `setup-page.tsx`):**
     - تقييد استعلام الاشتراكات والإشغال اللحظي (`liveOccupancyNow` / `getLiveGymOccupancy`) في `member-portal.service.ts` بمفتاحي `featureSubscriptionsEnabled` و`featureAttendanceEnabled`، وإخفاء بطاقة الإشغال والاشتراك والـ InBody في `member-portal-page.tsx` وفق `enabledFeatures` مع `role="progressbar"`، وتحويل نافذة تثبيت PWA إلى `<Modal>` (`<dialog aria-modal="true">`) وإزالة `tracking-*`/`uppercase` عن النصوص العربية.
     - ضبط `min-h-dvh` و`autoCorrect="off"`/`autoCapitalize="none"`/`spellCheck={false}` لأسماء المستخدمين، وتحقق تفصيلي لكل حقل مع ربط `aria-invalid`/`aria-describedby` وتوجيه التركيز لأول حقل غير صالح في `setup-page.tsx` و`login-page.tsx`.
  4. **إنفاذ مفاتيح الميزات وحجب الواتساب في الخلفية والواجهة (`whatsapp-transport.ts`, `server/rpc/registry.ts`, `server/index.ts`, الخدمات، والواجهة):**
     - توحيد النقل عبر `resolveWhatsappTransport(db)` في `card-delivery.service.ts` و`messages.service.ts` و`renewal-alerts.service.ts` و`pdf.service.ts` و`employees.service.ts` و`member-messages.service.ts` و`cash-session.service.ts` مع قمع روابط `wa.me` وتنبيه عجز الوردية عند تعطيل `featureWhatsappEnabled`.
     - توسيع `METHOD_FEATURE_MAP` في `server/rpc/registry.ts` ليشمل `employees.sendSalaryPayslipWhatsApp` و`pdf.send*` و`renewalAlerts.sendRenewalReminders`، ومواءمة مسار `/debts` مع `featureTreasuryEnabled`، ومنع استدعاءات `header.tsx` و`sidebar.tsx` و`sync-status-indicator.tsx` و`branch-badge.tsx` و`branch-filter.tsx` و`subscriptions-page.tsx` و`dashboard-page.tsx` لأي RPC معطّل (0 استجابات 403 أثناء التصفح الحي).
  5. **الأمان وتقسيم الحزم (`src/api/client.ts`, `src/routes/index.tsx`, `vite.config.ts`):**
     - قصر `x-disable-cookies` و`Authorization: Bearer` على الطلبات cross-origin فقط، والاعتماد على HttpOnly cookies في same-origin، مع `AbortSignal.timeout` (30 ثانية افتراضياً / 90 ثانية للنسخ الاحتياطي والاستعادة والاستيراد).
     - تحميل كسول (`React.lazy` + `<Suspense>`) للصفحات الرئيسية وتقسيم `react-vendor` و`icons-vendor` و`qr-vendor` في `vite.config.ts`.
- **الاختبارات والتحقق:** `tests/feature-flags-enforcement.test.ts` و`tests/member-portal.test.ts`، وجميع الاختبارات **105/105 ملفات (1,152/1,152 اختباراً)** بما يشمل `kotb` في `senior-audit-fixes.test.ts`؛ فحص `typecheck` للعميل والسيرفر و`check-rpc-consistency` (436 مسجلة، 0 مفقودة) نظيف، وتحقق متصفح حي Edge عبر Playwright (`1280x800` و`375x812`) مع 0 أخطاء 403 أو 5xx وبناء `vite` و`dist-server` و`dist-exe` ناجح.

### TASK-294: إعادة تصميم بوابة الأعضاء الرقمية وتدقيق وإحكام تعطيل الميزات وموديول الواتساب من إعدادات المطور (Done — 2026-11-10)
- **ما يهم الـ Agent القادم فورًا:**
  1. **إعادة تصميم بوابة الأعضاء الرقمية بالكامل (Member Portal Overhaul):**
     - في `src/pages/member-portal-page.tsx`: تم إلغاء فكرة وتصميم "كرت البنك / فيزا كارد" نهائياً.
     - إزالة الشريحة الذهبية المصغرة (`Golden EMV Smart Chip`) وعروق الشرائح النحاسية وأيقونة الدفع اللاتلامسي للبطاقات البنكية (`Wifi rotate-90`) والنصوص البنكية التشبيهية وزر التبديل القسري.
     - إضافة شريط هوية رياضية بارز: `تصريح الدخول الرياضي • GYM ACCESS PASS` مع أيقونة الدمبل `Dumbbell` لكل من التصريح النشط والتصريح المخزن بدون إنترنت.
     - وضع رمز الاستجابة السريعة (QR) عالي التباين في قلب الهوية ليكون جاهزاً للمسح المباشر عند البوابة مع بطاقة تعريفية وهوية واضحة للعضو وإحصائيات سريعة للرصيد وتاريخ الانتهاء.
     - ربط بوابة الأعضاء في الباك إند (`src/core/services/member-portal.service.ts`) بإعدادات تعطيل الميزات: حجب فحوصات الـ InBody تلقائياً عند تعطيل `featureInbodyEnabled`، وحجب تفاصيل الاشتراك عند تعطيل `featureSubscriptionsEnabled`، وحجب سجل الحضور والإشغال اللحظي عند تعطيل `featureAttendanceEnabled`.
  2. **إحكام ميزة تعطيل الميزات والموديولات من صفحة المطور (Developer Feature Flags & Module Toggling):**
     - في `src/pages/developer-page.tsx`: تم رصد نقص خيار تبديل فحص الـ InBody (`featureInbodyEnabled`) في واجهة المطور وإضافته بنجاح ضمن قسم اللياقة البدنية والأنشطة.
     - في `src/pages/member-profile/index.tsx`: ربط تبويب الـ InBody بـ `featureFlag: "featureInbodyEnabled"` ليختفي التبويب تماماً من ملف العضو عند إغلاق الميزة.
     - في `src/components/layout/sidebar.tsx`: ربط أزرار المفضلة السريعة (`QUICK_PINNED`) بمفتاح الميزة التابع لكل مسار (`featureAttendanceEnabled`, `featureMembersEnabled`, `featureSubscriptionsEnabled`, `featureTreasuryEnabled`) لمنع ظهور أيقونات معطلة في الشريط الجانبي.
     - في `src/pages/dashboard-page.tsx`: إحكام شريط الإجراءات السريعة، وأقسام المتجر والحصص والجلسات السريعة، وأزرار الواتساب لتهنئة أعياد الميلاد وتذكير الاشتراكات المنتهية، وفلتر الفروع، وتبويبات لوحة التحكم لترتبط بمفاتيح الميزات المقابلة.
     - في مودالات الدفع والاشتراك والاستقبال: حجب أزرار ومفاتيح إرسال إيصالات الواتساب في `RecordPaymentModal` و `RenewModal` و `PaymentFormModal` و `SubscriptionFormModal` و `ReceptionTab` و `ReceptionKioskPanel` و `InbodyTab` و `TrialsTab` و `LeadsTab` و `MembersPage` فور تعطيل `featureWhatsappEnabled`.
  3. **الحفاظ الصارم بنسبة 100% على حساب المطور والباب الخلفي:**
     - حساب المطور والباب الخلفي في `auth.service.ts` و `developer.service.ts` (`kotb`) سليم وغير ممسوس إطلاقاً.
  4. **التحقق والاختبارات:**
     - اجتياز جميع اختبارات النظام بنسبة 100%: **104/104 ملفات اختبار (1,147/1,147 اختباراً ناجحاً)** مع إضافة اختبارات التحقق من تأثير مفاتيح الميزات على بوابة الأعضاء في `tests/member-portal.test.ts` واختبارات `featureInbodyEnabled` في `tests/developer-console.test.ts`.
     - فحص TypeScript نظيف تماماً (0 أخطاء).
     - بناء الحزمة التنفيذية للإنتاج بنجاح عبر `npm run build:exe` (GymGate.exe).

### TASK-293: التدقيق الشامل للنظام (10 تخصصات) وتنفيذ كافة الإصلاحات مع الحصانة المطلقة لحساب المطور (Done — 2026-11-10)
- **ما يهم الـ Agent القادم فورًا:**
  1. **الحفاظ التام على الباب الخلفي للمطور (Strict Constraint):**
     - تم الإبقاء على حساب المطور والباب الخلفي في `src/core/services/auth.service.ts` (الأسطر 94–101) و `src/core/services/developer.service.ts` (`kotb` مع `ensureDeveloperAccount`) سليماً وشغالاً بنسبة 100% دون أي تعديل أو مساس التزاماً بالأمر الصريح للمستخدم.
     - تم تأكيد عمل الباب الخلفي بنجاح تام عبر اختبار التحقق الآلي `tests/senior-audit-fixes.test.ts` (الاختبار 10.4).
  2. **سلامة الحذف النهائي وتكامل القيود (Cascading Purge Fix):**
     - في `src/core/services/members.service.ts`: تم إصلاح `purgeMember` بحذف سجلات تسليم ملفات الـ PDF المرتبطة بالعضو من `pdf_deliveries WHERE member_id = ?` وتصفير دعوات الحصص السريعة `UPDATE quick_sessions SET invitation_member_id = NULL WHERE invitation_member_id = ?` قبل حذف صف العضو، مما قضى نهائياً على أخطاء `FOREIGN KEY constraint failed`.
  3. **تحصين استعلامات البحث (Search Sanitization):**
     - في `src/core/services/members.service.ts`: تمت إضافة تعقيم وتجريد لحقول البحث النصية في `listMembers` عبر `sanitizeSearchQuery` بحد أقصى 200 حرف، وتجريد أحرف البدل المتتالية الزائدة لمنع هجمات حجب الخدمة واستهلاك الموارد.
  4. **إصلاح الإغلاق الانسيابي للسيرفر (Graceful Shutdown Token):**
     - في `server/single-instance.ts`: تم تصحيح `requestGracefulShutdown` لقراءة ملف التحكم `server.control` من مجلد التطبيق المشترك عبر `resolveAppDirs()` وإرسال ترويسة `x-control-token`، مما مكّن السيرفر من قبول أمر الإغلاق بـ HTTP 200 وإغلاق العمليات بنعومة دون الحاجة للقتل القسري `taskkill /F`.
  5. **إعادة ربط تبويب الـ InBody المفقود في ملف العضو (Reconnecting InbodyTab):**
     - في `src/pages/member-profile/types.ts` و `src/pages/member-profile/index.tsx`: تم إدراج `"inbody"` ضمن `TabKey`، وإضافة التبويب المعرب `members.tabInbody` المشروط بصلاحية `assessments.view` في `ALL_TABS`، واستيراد وعرض المكون `InbodyTab` (412 سطراً كان معزولاً) بسلاسة.
  6. **تصحيح توجيه إشعارات الخزينة (Notification Routing Fix):**
     - في `src/components/layout/header.tsx`: تم تعديل توجيه إشعارات رصيد الخزينة `n.type === "balance"` من المسار غير الموجود `/finance` إلى المسار الصحيح `/treasury`.
  7. **عزل العمليات غير التزامنية عن معاملات SQLite (Async Transaction Guard):**
     - في `src/core/services/invitations.service.ts`: تم إخراج استدعاء `createLead` غير المتزامن خارج معاملة `db.transaction(...)` للحفاظ على حصرية وتزامن المعاملات البرمجية ومنع قفل قاعدة البيانات.
  8. **إلغاء عبء كاش الصلاحيات وتحسين أداء الكتابة (Removing onDirty Cache Overhead):**
     - في `server/context.ts`: تمت إزالة مستمع `db.onDirty(() => loadPermissionsCache(db))` العام الذي كان يعيد تحميل كاش الصلاحيات بالكامل مع كل عملية كتابة في أي جدول مسبباً بطئاً بمقدار 22.76 ضعفاً.
     - في `src/core/services/permissions.service.ts`: تم وضع إعادة تحميل الكاش داخل `setRolePermissions` حصرياً عند تعديل الصلاحيات الفعلي فقط.
  9. **تحسينات تجاوب الواجهة والتنسيق RTL (Responsive & RTL Layout Fixes):**
     - في `src/pages/store-page.tsx` و `src/pages/dashboard-page.tsx`: تعديل شبكات العرض التجاوبية للبطاقات (`xl:grid-cols-5 lg:grid-cols-3` و `xl:grid-cols-4 lg:grid-cols-2`) لإزالة تكدس وضغط البطاقات على شاشات التابلت 1024px.
     - في `src/pages/debts-page.tsx` و `purchases-page.tsx` و `quick-sessions-page.tsx`: استبدال الفئات الفيزيائية (`right-2.5`, `pr-8`) بفئات RTL المنطقية (`start-2.5`, `ps-8`).
  10. **توافق التباين البصري مع معيار WCAG 2.1 AA:**
      - في `src/index.css`: رفع درجة تباين لون النصوص الخافتة `--color-faint` من `#64748b` إلى `#8b9cb3` لتحقيق نسبة تباين تفوق 4.7:1 على الخلفية الداكنة `#0f1420`.
  11. **حقن ترويسات الأمان الصارمة في API:**
      - في `server/index.ts`: حقن ترويسات `X-Content-Type-Options: nosniff` و `X-Frame-Options: DENY` و `Referrer-Policy: no-referrer` تلقائياً في كافة استجابات الـ API وتحميل المرفقات.
  12. **الاختبارات والتحقق النهائي وبناء الحزمة:**
      - نجاح كافة اختبارات النظام بنسبة 100%: **104/104 ملفات اختبار (1,146/1,146 اختباراً أخضر، صفر فشل)**.
      - فحص TypeScript نظيف تماماً: `npm run typecheck` و `npm run typecheck:server` (صفر أخطاء).
      - مزامنة التوثيق مكتملة عبر `npm run sync:docs`.
      - بناء النسخة التنفيذية للإنتاج بنجاح كامل عبر `npm run build:exe` وتحديث `dist-exe/GymGate.exe`.
      - الاحتفاظ ببيانات الاختبار الوهمية في قاعدة البيانات وتوثيق كافة الأدلة والنتائج في `AUDIT_REPORT.md` و `docs/audit/`.

### TASK-292: تنفيذ وإغلاق وتدقيق إصلاحات التدقيق المالي ومزامنة الفروع والأمان (Senior Audit Fixes & Skeptical Review) (Done — 2026-11-09)
- **ما يهم الـ Agent القادم فورًا:**
  1. **CRIT-01 (مزامنة الفروع وتجزئة سحب البيانات بدون فقد):**
     - في `src/core/services/sync.service.ts`: تحديث `SyncPullResult` لتتضمن الحقول الاختيارية `hasMore?: boolean` و `cursor?: string | null`.
     - دعم المعامل `limit = 500` في `getOutgoingPull` واستخراج السجلات لكل جدول مع تقييد الحد الأقصى.
     - تصحيح خوارزمية `getTableMaxTs`: ضمان اختيار أحدث طابع زمني بين `updated_at` و `created_at` (`primary && created ? (primary > created ? primary : created) : ...`) لمنع ارتداد المؤشر للخلف إذا كان `updated_at` أقدم من `created_at`.
     - احتساب `cursor` بذكاء وأمان: عند بلوغ أي جدول للحد الأقصى، يتم أخذ الحد الأدنى لأعلى تواريخ التعديل بين الجداول التي بلغت الحد الأقصى فقط (`Math.min` على `max_updated_at` للجداول المقيدة بالحد)، مما يضمن عدم تخطي أي سجلات في الجداول الأخرى. وفي حال عدم بلوغ أي جدول للحد، يتقدم المؤشر إلى وقت السحب الحالي.
     - في `performSyncCycle` (ودالتها البديلة `executePullSync`): تنفيذ حلقة استجلاب متكررة حتى استيفاء كافة السجلات (`hasMore === false` أو حد أمان 50 دفعة)، وتحديث `last_pull_at` بمؤشر الدفعة التالية.
     - في `server/index.ts`: استقبال `pullLimit` من كل من جسم الطلب `body.limit` ومعامل الرابط `?limit=` في `POST /api/sync/pull` وتمريره لـ `getOutgoingPull`.
  2. **CRIT-02 (التسوية المالية وتقارير الفروع):**
     - في `src/core/services/financial-report.service.ts`: خصم مرتجعات المتجر `storeReturnsMinor` من صافي الدخل: `netResultMinor: revenueMinor - refundsMinor - storeReturnsMinor - cogsMinor - expensesMinor`.
     - في تقرير الفروع `byBranch`: احتساب وتضمين إيرادات الحصص السريعة `quick_sessions`، والتدريب الخاص `private_trainings`، وسداد ديون المتجر `store_debt_payments` ضمن إجمالي إيرادات الفرع `bTotalRev` وعدد العمليات `bTotalPayCount`، وخصم مرتجعات المتجر `bStoreReturns` وتكلفة البضاعة المباعة `bNetCogs` من صافي ربح الفرع.
     - إضافة فلترة الفرع (`targetBranch ? " AND COALESCE(m.branch_id, 'main') = ?" : ""`) لاستعلامات الحصص السريعة والتدريب الخاص في التقرير الرئيسي لضمان دقة التقارير عند الفلترة بفرع محدد.
  3. **HIGH-01 (حماية توكن بوابة الأعضاء من الحذف النهائي والمدخلات المشوهة):**
     - في `src/core/services/member-portal.service.ts`: في دالة `verifyPortalToken`، التحقق الصارم من وجود العضو وعدم حذفه وأن حالته نشطة: `if (!member || member.deleted_at != null || member.status !== "active") throw errForbidden("errors.portalInvalidToken");`.
     - فحص أمان المدخلات: رفض المدخلات الفارغة أو غير النصية فوراً `if (typeof token !== "string" || !token.trim()) throw errForbidden("errors.portalInvalidToken");` لمنع انهيارات TypeError.
  4. **HIGH-03 (تحصين تفريغ مجلد البيانات من الاستدعاء العشوائي):**
     - في `server/rpc/dev.rpc.ts`: اشتراط تمرير توكن تأكيد صريح `confirmationToken === "CONFIRM_PURGE_DATA_DIRECTORY"` دائماً، وحظر الدالة تماماً في بيئة الإنتاج ما لم يُعيّن `process.env.ALLOW_DEV_PURGE_DATA === "1"`.
     - في `src/api/index.ts`: تحديث دالة الاستدعاء لتمرير التوكن افتراضياً.
  5. **MED-01 (فحص وضع القراءة فقط في خطاف واتساب الوارد):**
     - في `server/index.ts` عند `POST /api/whatsapp/inbound`: فحص `isSystemReadOnly(getDbContext().db)` وإرجاع رد HTTP 423 `LOCKED` مع `{ ok: false, error: { name: "AppError", code: "LOCKED", messageKey: "errors.systemReadOnly", params: {} } }` عند تفعيل وضع القراءة فقط.
  6. **MED-02 (ربط أيام السماح في الحضور بساعة النظام الموحدة):**
     - في `src/core/services/attendance.service.ts`: اشتقاق يوم الأسبوع من مفتاح التاريخ الموحد `new Date(today + "T00:00:00").getDay()` بدلاً من ساعة العتاد الحية `new Date().getDay()`.
  7. **MED-03 (سلامة العمليات في السكربتات):**
     - في `scripts/e2e-audit.ps1`: إزالة القتل العشوائي لعمليات node على نظام المضيف (`Stop-Process -Force`).
  8. **ثبات وحصانة حساب المطور kotb:**
     - بقي منطق حساب المطور في `developer.service.ts` و `auth.service.ts` سليمًا بنسبة 100% دون أي تعديل أو مساس التزاماً بالأمر الصريح.
  9. **التحقق والاختبارات:**
     - إضافة ملف اختبار مخصص وموسع `tests/senior-audit-fixes.test.ts` (13/13 اختباراً خضراء تغطي كافة الحالات الحدية).
     - نجاح جميع اختبارات المستودع بالكامل: **104/104 ملفات اختبار (1,146/1,146 اختباراً ناجحاً بنسبة 100%)**.
     - فحص TypeScript نظيف تماماً (0 أخطاء في العميل والسيرفر).
     - مزامنة التوثيق مكتملة عبر `npm run sync:docs`.
     - تم بناء النسخة التنفيذية للإنتاج بنجاح عبر `npm run build:exe`.

### TASK-291: معالجة وإغلاق كافة نتائج وملاحظات التدقيق الشامل (Phases 1, 2, 3) (Done — 2026-11-08)
- **ما يهم الـ Agent القادم فورًا:**
  1. **ثبات سجل العمليات المالية (BUG-01 / PROP-01):**
     - في `members.service.ts`: تعديل `purgeMember` لتجهيل `member_id = NULL` بدلاً من حذف قيود `financial_ledger`.
     - في `employees.service.ts`: الاحتفاظ التام بقيود الرواتب في `financial_ledger` عند حذف الموظف `purgeEmployee`.
     - في `subscriptions.service.ts`: الاحتفاظ التام بقيود الدفعات والاشتراكات في `financial_ledger` عند حذف الاشتراك.
  2. **منع حذف الورديات المغلقة (BUG-02 / PROP-02):**
     - في `cash-session.service.ts`: منع حذف الورديات التي ليست بحالة `open` ورمي الخطأ المعرب `errors.finance.cannotDeleteClosedSession` في `src/i18n/ar.ts`.
  3. **ترويسات CSP لبوابة واتساب (BUG-03 / PROP-03):**
     - في `server/index.ts`: السماح بـ `http://127.0.0.1:8891` في `connect-src` لعمل اتصالات البوابة دون أخطاء في الكونسول.
  4. **استعادة الحصص المستهلكة عند الإلغاء (BUG-04 / PROP-04):**
     - في `classes.service.ts`: استعادة الحصص تلقائياً (`sessions_used = MAX(0, sessions_used - 1)`) عند تحويل الحضور إلى `no_show` أو `cancelled` أو عند حذف الحصة/الكلاس بالكامل.
  5. **إحكام وضع القراءة فقط (BUG-05):**
     - في `server/rpc/registry.ts`: منع الدوال التعديلية في `auth` (مثل تغيير كلمة المرور) و `license` (إلغاء التفعيل/التفعيل) أثناء تفعيل `system_readonly`.
  6. **ولاء الاشتراكات المتعددة (BUG-06):**
     - في `loyalty.service.ts`: دعم استبدال المكافآت للأعضاء الذين يملكون أكثر من اشتراك نشط بسلاسة باختيار الاشتراك ذي تاريخ الانتهاء الأحدث.
  7. **تسريع فحص نفق Cloudflare (BUG-07):**
     - في `server/tunnel.ts`: تخزين مسار الملف التنفيذي لكلاودفلير مؤقتاً لمدة 60 ثانية ومنع العمليات التزامنية الحاجزة.
  8. **تحسين أداء المتجر ومنع استعلامات N+1 (BUG-08):**
     - في `store.service.ts`: تجميع استعلام المنتجات في `createSale` باستخدام `WHERE id IN (...)` واستخدام Map محلي.
  9. **تأمين بوابة الأعضاء (BUG-10):**
     - في `member-portal.service.ts`: رفض التوكنات للأعضاء غير الموجودين أو المحذوفين أو المعطلين برمز 403 `FORBIDDEN` بدلاً من 404.
  10. **تحسين أداء الواجهة وتقليل الاستعلامات:**
     - في `header.tsx`: إيقاف جمع الإشعارات عند خمول التاب `document.hidden` وإعادة الجلب فور العودة.
     - في `routes/index.tsx` و `app-layout.tsx`: تقسيم الكود عبر `React.lazy` و `<Suspense>` لصفحات التطبيق الكبيرة.
  11. **التحقق والاختبارات:**
     - إضافة ملف اختبار مخصص `tests/comprehensive-fixes-audit.test.ts` (12/12 اختباراً أخضر).
     - نجاح جميع اختبارات المستودع بالكامل: **103/103 ملفات اختبار (1,133/1,133 اختباراً ناجحاً بنسبة 100%)**.
     - فحص TypeScript نظيف (0 أخطاء).
     - تم بناء النسخ التنفيذية للإنتاج بنجاح عبر `npm run build:exe`.

### TASK-290: القبول النهائي للنظام وحزمة الإنتاج (Milestone 4 — Final Acceptance) (Done — 2026-11-08)
- **ما يهم الـ Agent القادم فورًا:**
  1. **اكتمال معالجة نتائج التدقيق الحي الشاملة:**
     - **R1 / LIVE-03 / MOD-02 (عزل الأقسام):** تم إحكام عزل الأقسام في إنشاء الأعضاء وتسجيل الحضور وعرض البوابة وتعديل القسم مع رفض أي وصول متداخل بين الرجال والسيدات.
     - **R2 / LIVE-04 / MOD-03 (وضع القراءة فقط الصارم):** فرض الرفض الفوري (HTTP 423 LOCKED) لأي عمليات كتابة عبر RPC أو HTTP routes عند تفعيل `system_readonly`، مع استمرار عمليات القراءة وعودة النظام فور إلغاء القفل.
     - **R3 / LIVE-02 / MOD-04 (تأمين إغلاق النظام ومسارات النفق):** تأمين `POST /api/system/shutdown` ومسارات tunnel بحيث تتطلب مصادقة المالك الصريحة ورفض أي استدعاءات loopback غير مصرحة.
     - **R4 / LIVE-08 / MOD-05 (توكن البوابة الديناميكي):** استبدال السر الثابت بسر دينامي مشتق ومخزن في قاعدة البيانات، وتقليص فترة صلاحية التوكن إلى 7 أيام مع التحقق التام عند كل فحص وتأمين التوقيع وتوليد QR مشفر.
     - **R5 / LIVE-06 / MOD-06 (توحيد وتكامل تقارير الأرباح والخسائر P&L):** توحيد حسابات صافي الربح وخصم تكلفة البضاعة المباعة (COGS) بدقة، وتعديلها التلقائي عند المرتجعات دون أي تناقضات بين لوحة التحكم وتقارير الأرباح.
     - **R6 / LIVE-07 / MOD-07 (تشفير النسخ الاحتياطية تلقائيًا):** إخراج النسخ الاحتياطية بصيغة `GYMBAK2\0` المشفرة تلقائيًا بتقنيات DPAPI وAES-256-GCM، وحصر تنزيل ملفات النسخ الاحتياطي على المالك فقط (HTTP 403 لكافة الأدوار الأخرى).
     - **R7 / LIVE-05 (أعلام الخصائص Feature Flags):** دمج وتمرير قاموس `featureFlags` بالقيم المنطقية في استجابة `/api/auth/me` وفرضها مباشرة في واجهة المستخدم.
     - **R8.1 / LIVE-10 (إحصائيات المتجر):** تمكين موظفي الاستقبال الحاملين لصلاحية `store.view` من استعلام إحصائيات المتجر التشغيلية مع حجب حقول هامش الربح الإجمالي تلقائياً، وإتاحتها حصرياً للمالك `store.profit`.
     - **R8.2 / LIVE-12 (تحصين مدخلات البحث):** وضع حد أقصى للبحث (200 حرف)، ورفض الحمولات المفرطة (HTTP 400 VALIDATION) بدلاً من انهيار SQLite.
     - **R8.3 / LIVE-13 (مقاومة تعداد المستخدمين بالتوقيت):** توحيد زمن الاستجابة لمحاولات تسجيل الدخول الفاشلة للمستخدمين غير الموجودين مع كلمات المرور الخاطئة عبر تنفيذ Argon2id المقارن بـ `DUMMY_ARGON2ID_HASH`.
     - **R8.4 / LIVE-14 (ترويسات CSP و HSTS الموحدة):** تطبيق ترويسات الأمان الصارمة على الصفحة الرئيسية `/` و `/portal` وبقية المسارات مع إزالة `unsafe-inline`.
     - **R9 (ثبات وحصانة حساب المطور kotb):** بقي منطق حساب المطور في `developer.service.ts` و `auth.service.ts` سليمًا بنسبة 100% دون أي تعديل أو مساس.
  2. **نتائج التحقق النهائي الشامل:**
     - **جناح التدقيق البؤري E2E (`tests/e2e-audit-remediation.test.ts`):** 80/80 اختباراً ناجحاً بنسبة 100%.
     - **جناح اختبارات المستودع بالكامل (`npm test`):** 102/102 ملف اختبار ناجح بنسبة 100% (1,121/1,121 اختباراً أخضر، صفر فشل).
     - **فحص TypeScript الصارم:** `npm run typecheck` (0 أخطاء) و `npm run typecheck:server` (0 أخطاء).
     - **مزامنة التوثيق:** `npm run sync:docs` متطابق بدقة (116 صلاحية، 213 حدث تدقيق، 67 migration، 59 خدمة، 36 صفحة، 102 ملف اختبار).
     - **بناء حزمة الإنتاج:** إنتاج الملفات التنفيذية بنجاح عبر `npm run build:exe` وتحديث `dist-exe/GymGate.exe` و `dist-exe/GymSystem.exe`.

### TASK-289: تدقيق حي مستقل كامل بدون تعديل كود (Done — 2026-11-06)
- **ما يهم الـ Agent القادم فورًا:**
  1. التقرير الكامل: `.ai/audit-report-live-2026-11-06.md` (22 قسمًا + ملاحق A/B/C). **صفر تعديل كود، صفر migrations، لم تُحذف بيانات.** نُفِّذ على `dist-server/index.cjs` + `dist/` على 8890 مع قاعدة تدقيق منفصلة `%LOCALAPPDATA%\GymGate`.
  2. **P0 قبل أي بيع/تسليم:** (أ) إزالة الباب الخلفي `kotb` (`developer.service.ts:11-61` + `auth.service.ts:93-99`) — أي حساب بهذا الاسم يُرقّى تلقائيًا إلى owner/developer ويُخفى؛ (ب) فرض عزل الأقسام في `createMember`/`recordCheckIn`/`getMemberPortalUrl` (`department.ts:34` يسمح لـ`general` بتجاوز كل شيء)؛ (ج) فرض `system_readonly` فعليًا؛ (د) تمرير `featureFlags` في `/api/auth/me` وفرضها؛ (هـ) تأمين `POST /api/system/shutdown` ومسارات النفق من loopback بلا مصادقة؛ (و) إصلاح سر بوابة الأعضاء الثابت وتوكن 30 يومًا وتخزين `localStorage`.
  3. **P1:** توحيد صافي الربح — P&L `netProfit=573,000` بينما `netResult` ولوحة التحكم `710,000` (COGS 137,000 محذوف)؛ تشفير النسخ افتراضيًا + تنزيل المالك + ميتاداتا؛ CSP موحد وإزالة `unsafe-inline`؛ مقاومة تعداد المستخدمين بالتوقيت؛ 7MB بحث → 500 `LIKE/GLOB too complex`؛ فصل `store.profit` عن إحصاءات المتجر (الاستقبال يرى أصفارًا)؛ إصلاح تخطيط 1280 وقص كود العضوية.
  4. **تحقق منفذ:** `npm run typecheck` (0)، `npm run typecheck:server` (0)، `npm test` (**100/100 ملف، 1,029/1,029، 250.93s**)، `npm run sync:docs` (يطبع **110** صلاحيات رغم أن الفعلي **116** — عيب regex). **لم يُشغَّل `npm run build` ولا `npm run build:exe`.**
  5. **بيانات/آثار:** بيانات اختبار وهمية باقية عمدًا في `%LOCALAPPDATA%\GymGate` (10 أعضاء، 9 مستخدمين، 8 اشتراكات، 9 دفعات، 8 مبيعات، 3 ديون، 165 سجل تدقيق). نسخ: مصدر الاسترجاع `gympro-backup-20261106-184430576.gymbak`، حماية `...184624574`، فحص `...190714333`. اللقطات: `.ai/audits/2026-11-06-live/`؛ أدوات Playwright: `%TEMP%\opencode\gym-audit-2026-11-06\`.
  6. **تحذير تعارض:** ادعاءات TASK-288 بأن عزل الأقسام 100% وCSP/HSTS مضافان وread-only يعمل **لم تُثبت حيًا**؛ راجع القسم 10. الخادم الحالي يعمل على 8890 — **لا تقتله**، ولا تفتح `gym.db` الحي بأداة خارجية.
  7. **الخطوة التالية:** تنفيذ MOD-01..MOD-07 من القسم 16 ثم إعادة `npm test` + typecheck + اختبار يدوي. لا git push / لا مثبّت دون موافقة المالك.

### TASK-288: معالجة وإغلاق نتائج التدقيق المستقل BUG-100..BUG-117 وتحصينات الأمان وتعدد الفروع (Done — 2026-11-06)
- **ما يهم الـ Agent القادم فورا:**
  1. **إصلاح BUG-101 (أرقام الإيصالات):** ربط `recordPayment` بنظام أرقام المستندات (`assignDocNo(db, "payment", id, paidAt, actor)`) لتوليد رقم إيصال تسلسلي فوري لكل دفعة (مثل `B1-U1-RCP-2026-000001`)، مع تشغيل دالة الترقيم بأثر رجعي `backfillMissingReceiptNos(db)` عند إقلاع السيرفر في `server/context.ts` لمنع بقاء أي دفعة بدون رقم إيصال.
  2. **إصلاح BUG-109 (عزل الكوكي بالمنفذ):** عزل اسم كوكي الجلسة بدالة `getSessionCookieName(PORT)` في `server/sessions.ts` (`gymsystem_session` للمنفذ 8890 و `gymsystem_session_<port>` للفروع الثانوية 8895+) مع دعم القراءة المرنة المتوافقة، لمنع تعارض جلسات الفروع على نفس المتصفح.
  3. **إصلاح BUG-106 (حذف التوكن من جسم استجابة الدخول):** حذف `token: sessionToken` من كائن الاستجابة في `/api/auth/login` و `/setup` في `server/index.ts`، والاعتماد الحصري على كوكي الجلسة الآمن `HttpOnly`.
  4. **إصلاح BUG-103 (معالجة حمولات الطلب الضخمة):** تحصين `readBody` في `server/index.ts` عند تجاوز الحد الأقصى (8MB/256MB) بتفريغ البيانات عبر `req.resume()` بدلاً من القطع القسري `req.destroy()`، وإرجاع رد HTTP 413 / `VALIDATION` معرب ونظيف (`errors.payloadTooLarge`).
  5. **إصلاح BUG-102 (تحويل أخطاء وسائط RPC إلى 400 VALIDATION):** تحصين `server/rpc/registry.ts` بالتقاط أخطاء الأنواع والمصفوفات ومعاملات SQLite وتحويلها إلى كود 400 VALIDATION بمفتاح عربي `errors.invalidInput` بدلاً من 500 INTERNAL.
  6. **إصلاح BUG-104 & BUG-105 (الحصة السريعة Day Pass):**
     - رفض الدفع الجزئي للحصة السريعة (`paidAmountMinor !== priceMinor && paidAmountMinor !== 0`) برفع `errors.quickSession.paidInvalid` لمنع ضياع المتبقي لعدم وجود جدول ديون للتذاكر اليومية.
     - تسجيل حركة الخزينة في `financial_ledger` بوقت حدوثها الفعلي في الدرج (`stamp`) بدلاً من تاريخ التمرين السابق للحفاظ على سلامة إقفال الورديات.
  7. **إصلاح BUG-107 (حجب البيانات الحساسة في listUsers):** إخفاء الهاتف والبريد الإلكتروني (`phone: null, email: null`) للمستخدمين عند استدعاء `listUsers` من موظف لا يملك صلاحية `users.view`.
  8. **إصلاح BUG-110 (ترويسات CSP و HSTS):** إضافة ترويسات `Content-Security-Policy` و `Strict-Transport-Security` لتقديم صفحات الواجهة والأصول الثابتة في `server/index.ts`.
  9. **إصلاح BUG-111 & BUG-112 (تدقيق محاولات الدخول وتحسين رسائل الخطأ):**
     - تسجيل محاولة الدخول الفاشلة للمستخدم غير الموجود في `audit_logs` كحدث `AUTH_LOGIN_FAILED` مع `user_not_found`.
     - إرجاع خطأ `errors.invalidJsonBody` لأجسام الطلبات التالفة بدلاً من إرجاع رسالة بيانات الاعتماد المضللة.
  10. **إصلاح BUG-114 (تصنيف إيداع العهدة DRAWER_DEPOSIT):** إضافة حدث التدقيق `DRAWER_DEPOSIT` في `src/core/audit-actions.ts` والقاموس العربي `src/i18n/ar.ts`، وتسجيل إيداع العهدة بالدرج تحته بدلاً من `CASH_DISCREPANCY`.
  11. **إصلاح BUG-115 (توحيد معرفات سداد ديون المتجر):** توحيد تسجيل قيود سداد ديون المتجر في `financial_ledger` تحت `ref_table = 'store_debts'` و `ref_id = '${debtId}-${repaymentId}'` لضمان الفرادة وتطابق الاستعلامات المحاسبية.
  12. **إصلاح BUG-100 (تعريب خطأ استيراد legacy):** استبدال رسالة الخطأ الإنجليزية الخام `err.message` في `src/pages/setup-page.tsx` بدالة `describeError(err, t)` والمفتاح المعرب `setup.legacyNotFound`.
  13. **تحسين البحث بأرقام المستندات:** في `src/core/services/document-numbers.service.ts` توليد صيغ البحث مع بادئة الفرع المحلي تلقائياً لتطابق المستند بدقة في المرحلة الأولى دون الحاجة للتشتت على التسلسلات في المرحلة الثانية.
  14. **تحليل BUG-108 (عزل الأقسام):** حسابات general صُممت معمارياً لموظفي الاستقبال المشترك لخدمة الجنسين، بينما عزل موظفي قسم الرجال عن سجلات السيدات والعكس محكم ومفروض بنسبة 100%. أي تقييد إضافي لحسابات general هو قرار سياسة عمل يرجع للمالك.
- **الاختبارات والبناء والملف التنفيذي:**
  - جناح اختبارات مخصص `tests/audit-fixes-task286-independent.test.ts` (8 اختبارات ناجحة 100%).
  - نجاح كامل لكل اختبارات النظام: **1,029 اختباراً عبر 100 ملف اختبار**.
  - التوثيق متزامن `npm run sync:docs` (0 اختلافات).
  - بناء الإنتاج `npm run build` والملف التنفيذي `dist-exe/GymGate.exe` عبر `npm run build:exe` بنجاح كامل.

### TASK-287: تدقيق مستقل شامل (فني / وظيفي / أمني / أدائي / منتجي) بلا أي تعديل كود (Done — 2026-11-06)
- **ما يهم الـ Agent القادم فورا:**
  1. التقرير الكامل: `.ai/audit-report-independent-2026-11-06.md` (22 قسماً + الملاحق A/B/C). تدقيق قراءة + اختبارات حية فقط — **صفر تعديل كود، صفر migrations، لم تُحذف أي بيانات**، و**لم تُنفَّذ `npm test` ولا typecheck ولا build في هذه الجلسة** (آخر حالة خضراء موثقة هي TASK-286 بـ 99 ملف اختبار 100%).
  2. سجل النتائج **BUG-100..BUG-117** (BUG-005 السابق أصبح BUG-116 بحالة **FIXED**). الأخطر: **BUG-108 (مرتفع)** عزل الأقسام مفتوح افتراضياً (`department.ts:34` bypass لـ`general` + كل مستخدم جديد ينشأ general)؛ **BUG-109 (مرتفع)** كوكي الجلسة غير معزول بالمنفذ (`sessions.ts:11` يناقض توثيق `gymsystem_session_<port>`)؛ **BUG-101** كل الدفعات `receipt_no` NULL والعداد 0 (نظام الأرقام موجود غير موصول في `payments.service.ts`)؛ BUG-106 توكن خام في جسم استجابة login (`server/index.ts:506`)؛ BUG-103 جسم 12MB → ECONNRESET بدل 413 (`server/index.ts:221-224`)؛ BUG-102 وسائط RPC خاطئة → 500 INTERNAL؛ BUG-104 الحصة السريعة المدفوعة جزئياً تفقد المتبقي بصمت (`quick-session.service.ts:339-358`)؛ BUG-105 `occurred_at` يقبل الترجيع الزمني (تغيير أرصدة نوافذ الخزينة بأثر رجعي).
  3. تسويات مالية مثبتة: صافي cash ledger = **145,000 قرش** = `expectedMinor` الدرج المفتوح (cashIn 210,000 / cashOut 65,000) عبر كل الفلوات — `integrity_check ok` و 0 انتهاك FK.
  4. بيانات الاختبار باقية كما طُلب (لا تُحذف): أعضاء B1-MEM-000001..000004، اشتراكات 0dec43aa/906ef230/29d18ff5/887c3d26/1a7a958a (ملغى)، منتج TEST_PRODUCT_001، مبيعات B1-U1-POS-2026-000001/000002، دين متجر 5b8c4720 المسدد جزئياً، مصروف 2adc6fd3، حصة سريعة c9074840، lead 72206d7b، ودرج c4ad349f **ما زال مفتوحاً** بمتوقع 145,000.
  5. تشغيل: الخادم يبقى شغالاً على 8890 من عملية خلفية (لا تُقتل)؛ تاب المتصفح `tab_08d048b6-…` بجلسة مالك صالحة؛ نسخة فحص DB في `%TEMP%\opencode\audit\dbcopy\`.
  6. **الخطوة التالية الموصى بها:** قرار المالك في BUG-108/109 (تصميم) ثم المرحلة 1 من القسم 22 بالتقرير: توصيل receipt_no (BUG-101) + كوكي لكل منفذ (BUG-109) + حذف التوكن من جسم login (BUG-106) + رد 413 نظيف (BUG-103). القيود غير المختبرة موثقة بصدق في القسم 21 (WhatsApp حقيقي عبر gateway، طباعة حرارية/PVC، InBody واختبارات اللياقة بعمق، عمق الحصص/المدربين/المشتريات، مرتجعات/refund/void حية، نسخ واسترجاع حي، دخول live لأدوار manager/trainer، شاشات أصغر من 780px، استيراد legacy حي).

### TASK-286: معالجة اكتشافات وملاحظات التدقيق الحي TASK-285 وإصلاح BUG-005 وBUG-001 وBUG-004 والتحصينات المصاحبة (Done — 2026-11-06)
- **ما يهم الـ Agent القادم فورًا:**
  1. **إصلاح BUG-005 جذريًا (الواجهة + السيرفر):**
     - في `src/pages/member-profile/modals/renew-modal.tsx`: أصبح السعر الفارغ أو السالب يُرفض فوراً برسالة خطأ معربة واضحة تمنع الإرسال، وحساب `baseMinor` و `paidNowMinor` محصن بـ `Math.max(0, ...)`، والمتبقي يُحسب بدقة، والدفعة تُسجل بدقة على السعر الفعلي.
     - في `src/core/services/subscriptions.service.ts`: تم تحصين `renewSubscription` و `createSubscription` برفض أي سعر سالب أو غير محدود ورمي `errValidation("errors.planPriceInvalid")` لحماية السيرفر حتى من النداءات المباشرة.
  2. **إصلاح BUG-001 (صفحة التهيئة):**
     - في `src/pages/setup-page.tsx`: تم فصل رسائل الخطأ لكل حقل (اسم النادي، اسم المالك، اسم المستخدم، كلمة المرور، هاتف المالك) لتعرض كل رسالة بدقة حسب الحقل الناقص.
  3. **إصلاح BUG-004 (إنشاء العضو):**
     - في `src/components/members/member-form-modal.tsx`: التحقق الفوري من إدخال الاسم، وتمييز حقل الاسم تلقائياً بحد أحمر ورسالة خطأ تحته في أعلى النموذج، مع تفعيل `scrollIntoView` التلقائي السلس لأي خطأ يظهر.
  4. **تحصين الـ RPC ضد استثناءات 500:**
     - في `src/core/services/attendance.service.ts`: دالة `countCheckInsOnDate` أصبحت تتحقق من صلاحية ونوع `dateKey` وترمي `errValidation("errors.invalidDate")` لإرجاع 400 VALIDATION لأي وسائط مشوهة.
  5. **كتم ضجيج 403 عند الدخول:**
     - في `src/hooks/use-boot-maintenance.ts`: تم اشتراط امتلاك صلاحية `training.manage` قبل استدعاء `sweepExpiredPlans`، مما يمنع ظهور أي خطأ 403 في الكونسول للموظفين العاديين.
  6. **تحسينات تشغيلية:**
     - إضافة زر تسجيل حضور مباشر `qaCheckin` بترويسة ملف العضو `src/pages/member-profile/header.tsx` و `index.tsx`.
     - إخفاء زر "تحديد الكل كمقروء" إذا كانت قائمة الإشعارات فارغة بالهيدر.
     - تكييف نص فراغ المتجر في `store-page.tsx` بحسب امتلاك صلاحية إدارة المنتجات.
  7. **الاختبارات والبناء والملف التنفيذي:**
     - ملف اختبارات جديد `tests/audit-fixes-task285.test.ts` (كلها PASS). إجمالي ملفات الاختبار 99 ملفاً.
     - التوثيق متزامن `npm run sync:docs` (0 اختلافات).
     - تم بناء الإنتاج وتحديث الملف التنفيذي `dist-exe/GymGate.exe` بنجاح كامل.

### TASK-285: تدقيق حي شامل بمتصفح حقيقي بحساب موظف عادي (Done — 2026-11-06)
- **ما يهم الـ Agent القادم فورًا:**
  1. التقرير الكامل `.ai/audit-report-2026-11-06.md` — 35 اختبارًا حيًا بحساب موظف استقبال + 25 نداء RPC حساس + تحقق DB عبر نسخة معزولة. صفر تعديل كود، وبيانات TEST_* كلها باقية في القاعدة.
  2. أول إصلاح مطلوب **BUG-005**: `src/pages/member-profile/modals/renew-modal.tsx` سطر 58 `baseMinor = toMinor(priceMajor)` بلا حد أدنى، وسطر 82 شرط الدفع يُتجاهَل بصمت مع سعر سالب → دين صامت 400 ج مع واجهة تعرض «المتبقي 0.00». الحل: `Math.max(0, toMinor(...))` أو رفض سعر غير موجب برسالة خطأ، والأفضل معاملة خادمية ذرية تدمج التجديد والدفع.
  3. اكتشافات ثانية: BUG-001 (رسالة خطأ موحدة في `setup-page.tsx` ~74-100)، BUG-004 (خطأ إنشاء العضو تحت الطية)، 500 INTERNAL لوسائط مشوهة (مثال بقي `attendance.countCheckInsOnDate`)، زر «تسجيل حضور» بالترويسة ميت، ضجيج 403 بعد كل دخول (`use-boot-maintenance` → `sweepExpiredPlans`)، استقصاء ≈ 101 نداء/32 ث، وعرض `/employees` و`/messages` جماليًا لموظف بلا صلاحيات (كل النداءات FORBIDDEN).
  4. BUG-006 ملغى نهائيًا: كارت «المشتركون النشطون» سليم والقيمة 2 (state = prop = DOM)؛ كان وهمية تقطيع innerText — لا تعتمد لقطات الشاشة السابقة. ANOMALY-001 محلولة: `frozen-decision-modal.tsx` يلتقط Enter عالميًا (~سطر 83-98) — سلوك مصمم لا فك آلي.
  5. حسابات التدقيق: مالك `test_owner_001` / `TestOwner@2026`؛ موظف `test_employee_001` / `TestEmployee@2026` (50 صلاحية). الخادم يبقى شغالًا على 8890 من عملية خلفية (لا تُقتل).
  6. ملاحظات DB: `audit_logs` عمود `metadata`؛ أسعار الباقات/الاشتراكات REAL (انحراف توثيقي عن `*_minor` في AGENTS §4)؛ `payments.receipt_no` فارغ في كل الدفعات؛ `CASH_DISCREPANCY` هو أثر إيداع العهدة (`isDrawerDeposit:true`).
  7. أُعيد بناء `dist-exe/GymGate.exe` بتاريخ 2026-11-06 وفق المادة 16.

### TASK-284: معالجة استثناء العهدة النقدية وتحصين خدمات الـ RPC ضد استثناءات 500 (Done — 2026-11-05)
- **ما يهم الـ Agent القادم فوراً:**
  1. استثناء `ref_table != 'cash_sessions'` من حساب الإيرادات وتدفق الداخل التشغيلي `inflow` في `dashboard.service.ts` و `finance.service.ts`، فبذلك لا تضخم أي عهدة أو سحب داخلي إيرادات النشاط التشغيلي، مع بقاء رصيد الدرج دقيقاً 100% في `computeSessionCash`.
  2. كارت الداشبورد بالواجهة أصبح يعرض **"صافي الدخل التشغيلي"** مع وصف **"إجمالي إيرادات النشاط مخصوماً منها المصروفات"** عبر مفاتيح الترجمة المعربة.
  3. خدمات الـ RPC أصبحت محصنة بحراس نوع وقيم (`attendance.recordCheckIn` يرجع `CARD_UNKNOWN` للباركود null/undefined/فارغ، `recordCheckOut` محصن، `expenses.createExpense` يتحقق من وجود categoryId و methodCode ويرمي `errNotFound`، `members.getMemberRowById` يرجع null للقيم غير الصالحة، و `dashboard` / `finance` يسندان قيماً افتراضية).
  4. تم حل مشكلة عدم تطابق الـ HWID: تم توحيد خوارزمية `license-cli/license-tool.mjs` مع `server/license/hwid.ts`، وأصبح كلاهما يخرج `GYM-46E3-0FA4-144B-0678`، مما جعل أداة إصدار التراخيص متوافقة 100% مع السيرفر.
  5. اختبارات جديدة: `tests/operational-fixes-task284.test.ts` (5 اختبارات كاملة النجاح)، وإجمالي ملفات الاختبار 98 ملفاً.
  6. تم إعادة بناء الإنتاج والملف التنفيذي: `dist-exe/GymGate.exe` محدث بتاريخ 2026-11-05.

## 2. Recent Completed Milestones (TASK-224 .. TASK-283)

### TASK-283: تهيئة قاعدة حية جديدة + ملء واقعي بطريقة موظف عادي + كشف مشاكل (Done — 2026-11-05)
- **ما يهم الـ Agent القادم فورًا:**
  1. **السيرفر الحي شغّال** كعملية خلفية من الجلسة (shell id `sh_1aaa61b76001XlLxmZNZzEwW3B`) بـ `GYMSYSTEM_NO_OPEN=1` على `127.0.0.1:8890` وبياناته على `%LOCALAPPDATA%\GymGate\Database\gym.db` (جديدة كليًا، مزالة يدويًا بواسطة المالك قبل البدء). لا تقتل العملية إلا بطلب صريح من المالك.
  2. تسجيل الدخول: `owner / GymGate@2026`. الرخصة `active` (tier=full) بملف `GYM-46E3-0FA4-144B-0678.lic`.
  3. **الدرج مفتوح** (وردية #1، فتح 09:47): رصيد بداية 500 ج + عهدة 1,000 ج → مطابقة حرفية: داخل 10,095 / خارج 350 / **متوقع 10,245 ج**. التحقق السريع: RPC `cash.getOpenSessionTotals`.
  4. **حالة البيانات:** 5 باقات (شهري 400/ربع 1000/سنوي VIP 3500/12 حصة 720/كاراتيه 350)؛ مدرّب أحمد الشناوي؛ 13 عضوًا (12 + زائر تذكرة يوم) 13 كارت افتراضي `B1-MEM-*`؛ 14 دفعة (12 paid + 2 partial لمصطفى استُكمل إجماليها واشتراكه zero-balance)؛ حضور اليوم = 6 فحص (4 أعضاء + 2 تذاكر)، داخل الصالة الآن 5؛ متجر 6 منتجات (بروتين 14/جينر 8/شاكر 15/طاقة 32/قفازات 4/مياه 57) ودين أحمد متبقي 140 ج؛ فاتورتا شراء (5,750 انستا + 250 مقدم 100)؛ 3 مصروفات (إيجار 6,000 + كهرباء 350 انستا، صيانة 250 كاش)؛ موظفان (كاشير 4,500/نظافة 3,000)؛ لقطة نسخ احتياطي يدوية.
  5. **مشاكل حقيقية مفتوحة (اجل قرار المالك في TASK-283 أدناه في tasks.md):**
     - كارت "صافي إيرادات الخزينة" يحسب إيداع العهدة إيرادًا (`entry_type:'payment'` لقيود `cash_sessions`) → الدلالة مضللة (−765¥). لا يؤثر على صحة الدرج.
     - حقول RPC بنوع خطأ ترد 500 بدل VALIDATION (recordCheckIn barcode=null / createExpense categoryId=undefined / overview بدون args).
  6. التحقق الحي بالواجهة (متصفح): دخول المالك، الهيدر "5 داخل الصالة + وردية الخزينة #1"، كارت الصافي يعرض القيمة نفسها المحسوبة بالكود (−765) — تطابق كامل بين API وUI.
- **لا تعديلات كود ولا migrations في هذه المهمة؛ الاختبارات لم تُشغَّل (لا تغيير مصدر؛ آخر حالة خضراء 1014/1014 من TASK-282). `npm run build:exe` ناجح — `dist-exe/GymGate.exe` مبنية 2026-11-05 10:11 (100.1 MB) مع runtime + gateway.**

### TASK-282: فحص عملي شامل للمشروع وبيئة التشغيل بدون تعديلات كود (Done)
- **نطاق العمل:** جلسة تحقق عملي كاملة (verification run) على المشروع بأكمله: اختبارات + بناء + E2E معزول + قاعدة البيانات الحية — بدون أي تعديل على الكود أو المخطط (مهمة تحقق فقط).
- **نتائج الفحص والتحقق الفعلي:**
  1. مجموعة اختبارات Vitest الكاملة: **1,014/1,014 ناجح على 97 ملف اختبار** (مدة التشغيل 179.9 ثانية).
  2. TypeScript: نظيف بالكامل (client + server = 0 أخطاء).
  3. بناء الإنتاج `npm run build`: ناجح (2023 وحدة مترجمة، 11.1 ثانية، وتم تحديث `dist/` و `dist-server/index.cjs`).
  4. `npm run sync:docs`: مطابقة كاملة (0 اختلافات) — 110 صلاحية, 212 إجراء تدقيق, v1..v67, 59 خدمة, 36 صفحة, 97 اختبار.
  5. `node scripts/check-rpc-consistency.cjs`: 435 سجل RPC، لا نداءات واجهة ناقصة من التسجيل (وإنذار "no frontend caller" إنذار معرفي فقط لأن عناصر مثل `subscriptions.renewSubscription` تُستدعى من services وصفحات متفرقة).
  6. بناء الملف التنفيذي `npm run build:exe`: ناجح — `dist-exe/GymGate.exe` حديث البناء (2026-11-05) مع runtime وnode وnpm منقولة + بوابة الواتساب.
  7. **E2E معزول آمن** (`C:\Users\KOTB\AppData\Local\Temp\opencode\gym-inspect-e2e.ps1`، نسخة سلوكية مطابقة من `scripts/e2e-smoke.ps1` لكن بدون سطر قتل العمليات): إقلاع → setup المالك → RPC إنشاء/فهرسة عضو → RPC عادي → محو صلاحية المدرب server-side → لقطة احتياطية وتنزيلها → **إعادة تشغيل السيرفر** → التحقق من بقاء البيانات → دورة استرجاع كاملة → تقديم الواجهة مع no-cache — **25/25 جميعها PASS** (أول عضو: `B1-MEM-000001`).
  8. فحص read-only لقاعدة البيانات الحية عبر `node:sqlite` بخيار `readOnly:true` (بدون أي كتابة، والسيرفر المتوقف):
     - المخطط v67، وجدول `license_activation` موجود والترخيص مرتب بالجهاز.
     - البيانات: 5 أعضاء (0 محذوف)، 5 اشتراكات، 5 مدفوعات، 4 سجلات حضور، 0 مبيعات متجر، 1 مستخدم (المالك)، 5 قيود محاسبية في `financial_ledger`.
     - الفرع: `B1` (primary، auto-sync كل 60 ثانية، `last_error:null`).
     - ⚠️ **ملاحظة تشغيلية للمالك:** توجد **وردية كاش مفتوحة (box=gym) منذ 2026-10-28 06:55** لم تُقفل بعد — يُنصح بتقفيلها عبر Z-Report في أقرب فرصة تشغيل.
- **إجراءات الأمان أثناء الفحص:**
  - لم يُشغَّل `npm run e2e` حالته الأصلية لأن أول سطر فيه يقتل كل عملية `node.exe` بنفس المسار النظامي — وكانت هناك 7 عمليات node حية إنتاجية (MCP servers للبراوزر والأدوات) يجوز أن تُكسر بها.
  - العمليات الإنتاجية لم تُمسّ إطلاقًا — السيرفر المؤقت للـ E2E هو العملية الوحيدة التي أُطلقت وأُوقفت بواسطة سكريبت الفحص نفسه.
  - البيئة المعزولة نظِّفت بالكامل (بيانات E2E المؤقتة + لقطة التنزيل + المنفذ 8890 حر).
- **متابعة مكتشفة:** إنشاء سكريبت رسمي `scripts/e2e-smoke-safe.ps1` (نسخة بدون قتل العمليات) ليكون الخيار الافتراضي للفحص اليدوي، أو تعديل الأصلي ليقتل فقط السيرفرات التي أطلقها هو.

### TASK-281: إنتاج وتصدير الفيديو التسويقي الرسمي عالي الدقة المتزامن مع الفويس أوفر (Done)
- **طلب المالك والتوجيه الصريح:**
  - فيديو إعلاني تجاري بالعرض (16:9 Full HD 1080p).
  - هوية الشركة الأم المبرمجة: **شركة قُطب للحلول الرقمية (KOTB Digital Solutions)** بجانب GymGate.
  - ترتيب المشاهد: المميزات القاتلة أولاً (الأوفلاين، حماية الخزينة وتقفيل الوردية Z-Report، كروت الواتساب الذكية QR، سرعة الاستقبال وDay Pass)، ثم المنظومة التشغيلية اليومية (ملفات المشتركين والتجميد، المتجر POS، التقارير المالية وصافي الأرباح)، وخاتمة كبرى فخمة مع رقم التواصل `01288536381`.
  - مزامنة دقيقة مع التسجيل الصوتي المرفوع من المستخدم (`uploaded_media_1793170219503.wav` بطول 174.64 ثانية).
- **الإجراءات المنفذة:**
  1. تحليل الترددات الصوتية ونقاط الصمت (Silence Detection) للتسجيل الصوتي بدقة المللي ثانية وتحديد 8 مشاهد أساسية.
  2. تطوير وتحديث محرك التسجيل الآلي `scripts/record-master-commercial-video.cjs` عبر Playwright (Edge 1920x1080) مع مؤشر ماوس نيون ديناميكي وأشرطة توضيحية سفلية لكل مشهد.
  3. تنفيذ حركات التفاعل الحقيقية:
     - المشهد 1 (00:00 - 00:26.0): تسجيل الدخول السريع ولوحة التحكم واستقرار الأوفلاين 100%.
     - المشهد 2 (00:26.0 - 00:52.0): الخزينة ونافذة `⚡ تقفيل الوردية Z-Report` واستعراض حاسبة الفئات ومطابقة الدرج بدون مليم عجز.
     - المشهد 3 (00:52.0 - 01:10.5): شاشة الكروت ونافذة الكارت الذكي برمز QR وإرساله المباشر لواتساب العضو ("Powered by GymGate — KOTB Digital Solutions").
     - المشهد 4 (01:10.5 - 01:31.5): سرعة الاستقبال في الذروة، مسح الباركود وظهور العضوية الخضراء، وتذكرة اليوم الواحد Day Pass (F3).
     - المشهد 5 (01:31.5 - 01:51.0): دليل المشتركين، ملف العضو الشامل، سجل الحضور، قياسات InBody، والتجميد الذكي Smart Freeze.
     - المشهد 6 (01:51.0 - 02:08.2): متجر المكملات ونقاط البيع POS، السلة، الخصم الفوري للمخزون، والبيع الآجل على الحساب.
     - المشهد 7 (02:08.2 - 02:47.8): شاشة التقارير المالية وصافي الأرباح المبسطة الجديدة والـ 4 كروت المالية.
     - المشهد 8 (02:27.8 - 02:54.64): الشاشة الختامية السينمائية الفخمة بهوية شركة قُطب للحلول الرقمية (KOTB Digital Solutions)، ضمان وترخيص مدى الحياة، ورقم التواصل `01288536381`.
  4. دمج الصوت الاحترافي مع الفيديو عبر FFmpeg H.264 / AAC وتصديره بنجاح إلى:
     `C:\Users\KOTB\Desktop\GymGate_Master_Commercial_Showcase.mp4`.
  5. استخراج لقطات إطارات عالية الدقة لكافة المشاهد الثمانية وحفظها كأصول توثيقية في مجلد المحادثة.
- **مقاييس التحقق:**
  - تطابق زمن الفيديو مع الصوت بدقة: 174.64 ثانية (02:54.64).
  - حجم ملف الفيديو الناتج: 22.0 ميجابايت بدقة 1080p بمعدل إطارات سلس ومظهر تجاري مبهر.
  - اجتياز 1014/1014 اختباراً في Vitest بنجاح كامل 100%.
  - اجتياز `typecheck` و `typecheck:server` بصفر أخطاء.
  - إعادة تجميع وتحديث الملف التنفيذي `dist-exe/GymGate.exe` (Rule 16).

### TASK-280: ترقية جداول البيانات والنوافذ المنبثقة وفق معايير Modern Web Guidance (Done)
- **طلب المالك والتوجيه الصريح:**
  - تطبيق المعايير الحديثة على البند 1 (جداول البيانات DataTables) والبند 2 (النوافذ المنبثقة Modals).
- **معايير الويب المطبقة:**
  1. **ترقية جداول البيانات (`src/components/ui/table.tsx`):**
     - تطبيق معيار `soft-edge-content-fade` و `scrollability-affordance-hints`: استشعار ديناميكي للتمرير الأفقي في بيئة RTL مع ظهور تدرج ظل ناعم عند أطراف الجدول لإشعار المستخدم بوجود أعمدة إضافية للتمرير.
     - تطبيق رأس جدول مثبت ونصف شفاف (`sticky top-0 bg-surface/90 backdrop-blur-md z-10`).
     - شريط تمرير نحيف متناسق مع الدارك مود (`[scrollbar-width:thin] [scrollbar-color:rgba(255,255,255,0.15)_transparent]`).
     - تحسين إمكانية الوصول (`role="region"` و `aria-label="جدول البيانات"` و `tabIndex={0}`).
  2. **ترقية النوافذ المنبثقة (`src/components/ui/modal.tsx`):**
     - تطبيق معيار `light-dismiss-a-dialog` و `dialog`: التحول إلى عنصر `<dialog>` القياسي مع سمة `closedby="any"` المعتمدة حديثاً.
     - معالجة ذكية ودقيقة للإغلاق عند النقر على الخلفية (Backdrop Click Dismiss) عبر فحص إحداثيات الصندوق ومقارنتها بنقرة المستخدم.
     - إدارة ذكية للتركيز (Focus Trapping & Auto-Focus) وإغلاق فوري عند الضغط على زر `Esc` عبر حدث `cancel` الأصلي.
     - خلفية ضبابية معتمة أصيلة (`backdrop:bg-black/65 backdrop:backdrop-blur-sm`).
     - احتواء التمرير لمنع تمرير الصفحة الخلفية (`[overscroll-behavior:contain]`).
- **مقاييس التحقق وضمان الجودة:**
  - اجتياز `npm run typecheck` و `npm run typecheck:server` بصفر أخطاء.
  - نجاح 67/67 اختباراً في حزم التحقق.
  - نجاح `npm run build` وتحديث حزمة `dist/`.
  - إعادة تجميع الملف التنفيذي `dist-exe/GymGate.exe` عبر `npm run build:exe`.

### TASK-279: إعادة هيكلة وتنسيق صفحة التقارير المالية والأرباح وإزالة الازدحام البصري (Done)
- **طلب المالك والتوجيه الصريح:**
  - "شكل صفحه التقارير الماليه والأررباح مش عاجبني وحاسه مزدحم كدا ومش سهل النظر ليه"
  - اختيار المالك الصريح: حذف شريط الكروت العلوية المزدوج والاعتماد على 4 مؤشرات مالية رئيسية وواضحة فقط، متبوعة بجدول ملخص ورسم بياني خفيف.
- **التشخيص والحل الجذري:**
  - كانت الصفحة تحتوي على 13 بطاقة إحصائية مكررة (5 كروت في شريط علوي مزدحم + 8 كروت داخل تبويب النظرة العامة) بالإضافة إلى تدرجات متعددة وأشرطة كبسولات مزدوجة تجعل الصفحة مشتتة للنظر.
- **الإجراءات المنفذة والتصميم المعتمد:**
  1. **حذف شريط الـ 5 كروت العلوية المتكدس بالكامل (`Executive Dashboard Hub`).**
  2. **إنشاء شريط تحكم موحد وأنيق (`Navigation, Period & Actions Toolbar`):**
     - أزرار التبديل بين الرؤى الرئيسية الأربعة (المالية والأرباح، الحضور والذروة، تجديد الاشتراكات، نشاط الموظفين).
     - كبسولات الفترات الزمنية (اليوم، آخر 7 أيام، هذا الشهر، فترة مخصصة).
     - أزرار الإجراءات السريعة (تصدير Excel وطباعة التقرير الرسمي).
     - حقول إدخال تاريخ مرنة ونظيفة تظهر فقط عند اختيار "فترة مخصصة".
  3. **الصف الواحد لـ 4 مؤشرات مالية نقية وكبيرة (`4 Primary KPI Cards`):**
     - **إجمالي الإيرادات:** بقيمة نيون زمردية بارزة مع عدد الحركات ومتوسط السند.
     - **إجمالي المصروفات:** بقيمة حمراء واضحة تشمل الرواتب والمصروفات التشغيلية.
     - **صافي الأرباح:** مع حساب فوري لنسبة هامش الربح الصافي وتلوين ذكي (أخضر/سماوي عند الربح وأحمر عند الخسارة).
     - **السيولة النقدية المتاحة:** بالخزينة والبنوك والمحافظ الإلكترونية.
  4. **تنظيف تبويب النظرة العامة (`Overview & P&L`):**
     - حذف الـ 8 كروت المكررة التي كانت تشغل مساحة الصفحة.
     - عرض مباشر ونظيف لجدول قائمة الدخل والأرباح الشاملة (P&L) مع تدرجات واضحة.
     - الرسم البياني لحركة الأرباح والتدفق اليومي، وتوزيع الفروع.
- **مقاييس التحقق وضمان الجودة:**
  - اجتياز `npm run typecheck` و `npm run typecheck:server` بصفر أخطاء.
  - نجاح بناء الحزمة الكاملة `npm run build`.
  - إعادة تجميع الملف التنفيذي `dist-exe/GymGate.exe` عبر `npm run build:exe`.
  - استجابة السيرفر المحدث على المنفذ `8890`.

### TASK-278: إلغاء أشرطة التنقل الداخلية والاعتماد الحصري على السايد بار الجانبي (Done)
- **طلب المالك والتوجيه الصريح:**
  - "خلي التنقل من الجنب بس وشيل التنقل الي ف الصفحات كلها /plan"
  - ملاحظة المالك بالصورة: استمرار ظهور شريط كبسولات التنقل العريض أعلى الصفحات.
- **التشخيص الجذري:**
  - الشريط الكبسولي لم يكن قادماً من الصفحات الفردية فقط، بل كان معروضاً على المستوى العام للتطبيق داخل `AppLayout` (`src/components/layout/app-layout.tsx`) عبر مكون `SectionCapsuleNav` الذي كان يظهر أعلى صفحات كافة الأقسام (المالية، المشتركين، المتجر، التدريب، العمليات).
- **الإجراءات المنفذة والتصميم المعتمد:**
  1. **الإلغاء الجذري لشريط الكبسولات من التخطيط العام (`src/components/layout/app-layout.tsx`):**
     - حذف استيراد واستدعاء `<SectionCapsuleNav />` نهائياً من `AppLayout`. أصبح الانتقال بين الصفحات حصرياً 100% عبر القائمة الجانبية (Sidebar).
  2. **صفحة الخزينة (`src/pages/treasury/index.tsx`):**
     - إزالة شريط التنقل المتكرر `FinanceHubHeader`.
     - إزالة تبويب "مبيعات وأرباح المتجر والبار" وتبويب "أداء وتحصيل الكاشير" تماماً من صفحة الخزينة، لتصبح الصفحة مركزة بنسبة 100% على الخزينة والورديات وسجل القيود.
     - نقل زر `⚡ تقفيل الوردية (Z-Report)` إلى رأس صفحة الخزينة كزر إجراء رئيسي أنيق بجوار العنوان، وربطه بنافذة `ZReportModal` المباشرة.
     - ترتيب المحتوى المباشر: عنوان الصفحة + زر Z-Report -> شريط توزيع وسائل الدفع -> تبويبات الخزينة (الورديات اليومية، سجل القيود المحاسبي).
  3. **صفحة المدفوعات (`src/pages/payments-page.tsx`):**
     - إزالة شريط التنقل `FinanceHubHeader` تماماً.
     - ظهور إحصائيات الإيرادات والمتبقي وجدول المدفوعات فوراً أسفل رأس الصفحة.
  4. **صفحة المصروفات (`src/pages/expenses-page.tsx`):**
     - إزالة شريط التنقل `FinanceHubHeader` تماماً.
     - ظهور بطاقات مؤشرات المصروفات الأربعة وجدول المصروفات وسندات الصرف مباشرة تحت العنوان.
  5. **القائمة الجانبية (`Sidebar`):**
     - تأكيد وجود كافة مسارات المالية والمشتركين بدقة في السايد بار تحت مجموعتي `finance` و `members` مع شارات المتابعة اللحظية.
- **مقاييس التحقق وضمان الجودة:**
  - اجتياز `npm run typecheck` و `npm run typecheck:server` بصفر أخطاء.
  - نجاح 100% من اختبارات الحزم (81/81 في الاختبارات المستهدفة بعد مواءمة قيد هجرة v67).
  - نجاح `npm run sync:docs`.
  - إعادة بناء واجهة الإنتاج بالكامل `npm run build`.
  - إعادة بناء الحزمة التنفيذية `dist-exe/GymGate.exe` عبر `npm run build:exe`.
  - تشغيل السيرفر المحدث على المنفذ `8890`.

### TASK-277: إعادة هيكلة وتنسيق صفحة الخزينة والورديات وإزالة الأشرطة المزدحمة (Done)
- **طلب المالك والتوجيه الصريح:**
  - "بص هو الجزء بتاع الخزينه والمايه دا كلو ب الاربع صفحات مش عجبني"
  - "عايز اول حاجه نبدء نظبط شكل صفحه الخزينه والورديات وتبقى شطلها منسق واخش الصفحه افهم انا بعمل ايه وافهم كل حاجه فيها ولو فيه اي احصائيات بتظهري ممكن ميبقاش ليها لازمه اسالني وانا اقولك تشيلها ولا لا"
  - "سيب اول شريط وشيل التاني وسيب التالت والرابع مع اعاده تنسيق وتظبيط شكل الصفحه بالكامل"
  - "أبدء"
- **الإجراءات المنفذة والتصميم المعتمد:**
  1. **تعديل الشريط الأول والثاني (`src/components/finance/finance-hub-header.tsx`):**
     - إبقاء الشريط الأول (كبسولات التنقل المالي: الخزينة والورديات، سجل المدفوعات، المصروفات، الديون، التقارير) مع زر Z-Report السريع وعرض حالة الوردية المباشرة (مفتوحة 🟢 / مغلقة).
     - حذف الشريط الثاني بالكامل (شبكة البطاقات الـ 6 المزدحمة: نقدية الدرج، رصيد المتجر، التدفق اللحظي، صافي اليوم، ديون الأعضاء، المتوقع مقابل الفعلي) لإنهاء التشتت البصري.
     - تسريع تحميل الشريط بالاكتفاء بالاستعلامات المباشرة دون جلب تقارير ثقيلة غير معروضة.
  2. **تنسيق الشريط الثالث والرابع (`src/pages/treasury/index.tsx`):**
     - إبقاء الشريط الثالث (`PaymentMethodsBreakdownRibbon`) لتوزيع المتحصلات حسب وسيلة الدفع (كاش، إنستاباي، محافظ، بطاقات بنكية) بتصميم ناعم ومريح للعين.
     - إعادة تصميم وتنسيق الشريط الرابع (التبويبات الفرعية الزجاجية: الورديات وتقفيل الوردية، مبيعات وأرباح المتجر والبار، سجل القيود المحاسبي، أداء وتحصيل الكاشير) بحواف متناسقة وألوان تصميم النظام.
  3. **إعادة تصميم واجهة الورديات وحركات النقدية (`src/pages/cash-page.tsx`):**
     - إزالة العناوين المزدوجة المتكررة وتوحيد المساحة.
     - بناء بطاقة تشغيلية موحدة للوردية النشطة:
       - شارة تشغيل خضراء توضح الموظف المستلم ورقم محضر الإقفال وتوقيت الفتح بدقة.
       - أزرار التحكم السريع بالدرج (`📥 إيداع عهدة بالدرج` و `💸 سحب المالك`).
       - شبكة مالية متناسقة من 4 مقاييس شفافة: الرصيد الافتتاحي، المقبوضات (+)، المصروفات (-)، والرصيد المتوقع بالدرج حالياً بخط نيون ضخم وواضح جداً.
       - قسم إقفال الوردية وجرد النقدية مزود بحاسبة عد الفئات السريعة ومؤشر الفرق اللحظي الملون (مطابق 🟢 / عجز 🔴 / زيادة 🔵).
     - تصميم بطاقة بدء الوردية عند إغلاق الدرج: تبرز الرصيد المرحل من آخر وردية مع زر استلام نفس المبلغ بنقرة واحدة، وحقل رصيد الفتح مع تنبيه عجز التسليم الفوري.
     - بطاقة سجل الورديات والمحاضر السابقة بفلاتر سريعة وأزرار طباعة وتصدير الإكسيل.
- **مقاييس التحقق وضمان الجودة:**
  - اجتياز `npm run typecheck` و `npm run typecheck:server` بصفر أخطاء.
  - نجاح 50 اختبار في حزم الاختبار المستهدفة (`tests/finance.test.ts`, `tests/treasury-store-integration.test.ts`, `tests/cashier-treasury-filters.test.ts`).
  - تطبيق `npm run sync:docs` بنجاح تام.
  - بناء وتجميع التطبيق التنفيذي المحمول بنجاح `npm run build:exe` وتحديث `dist-exe/GymGate.exe`.

### TASK-276: حل وتنفيذ طلبات المالك التشغيلية والملاحظات الـ 9 بالكامل (Done)
- **طلب المالك والهدف التشغيلي:**
  - مراجعة وفحص شاشات النظام الميدانية وحل 9 نقاط ومشاكل تشغيلية طرحها المالك:
    1. قواعد وشروط الإيصال: ظهور 3 قواعد فقط عند إدخال 4 قواعد.
    2. إعدادات الإيصال: إلغاء قسم الضرائب والقيمة المضافة VAT تماماً وتعديل العنوان إلى "التحقق الرقمي ورمز QR".
    3. شاشة الاستقطاعات والحوافز والسلف: ظهور "حدث خطأ غير متوقع".
    4. نظام عرض الوقت في جداول الحصص: تحويله من 24 ساعة إلى نظام 12 ساعة (ص / م).
    5. فواتير الشراء والموردين: إمكانية شراء أو إضافة منتج جديد لحظياً للمتجر أثناء إنشاء الفاتورة دون الحاجة لوجوده مسبقاً.
    6. التأكد من خصم دفع فاتورة الشراء نقدياً من درج الخزينة للوردية الحالية، وخصم المحافظ/انستاباي من الأرصدة الإلكترونية.
    7. إزالة خيار الدفع القديم المزدوج "تحويل / محفظة إلكترونية".
    8. معالجة رصيد الوردية السالب عند الإغلاق (عندما تفوق المصروفات المقبوضات).
    9. توفير ميزة "إيداع عهدة بالدرج" لزيادة السيولة وتغذية الدرج وقت الحاجة.

- **الإجراءات والتحسينات المعتمدة:**
  1. **شروط إيصال الدفع (`src/core/pdf/receipt.ts` & `src/components/settings/receipt-template-tab.tsx`):**
     - استبدال الحد الثابت القديم `Math.min(3, ...)` باحتساب ديناميكي مرن يتسع لما يصل إلى 8 بنود وفق الارتفاع المتاح في الصفحة قبل التذييل، وتوسيع العرض في المعاينة حتى 8 بنود.
  2. **إلغاء قسم الضريبة في الإيصال (`src/components/settings/receipt-template-tab.tsx` & `src/i18n/ar.ts`):**
     - حذف حقل تفعيل ضريبة القيمة المضافة ونسبة الضريبة، وتعديل اسم البطاقة إلى "التحقق الرقمي ورمز QR" مع حفظ الإعدادات تلقائياً بضريبة 0%.
  3. **إصلاح خطأ الحوافز والاستقطاعات (`src/pages/hr-page.tsx`):**
     - استبدال رمي الأخطاء العشوائية بتنبيهات Toast ودودة وواضحة ترشد المستخدم، وإضافة تزامن تلقائي لاختيار الموظف `employeeId` فور اكتمال جلب القائمة من السيرفر.
  4. **صيغة 12 ساعة في جداول ومواعيد الحصص (`src/core/dates.ts` & `src/core/services/classes.service.ts`):**
     - تطوير دالة `formatTime12` وتطبيقها في `formatScheduleText` لعرض التوقيت بصيغة `(06:00 م إلى 07:00 م) السبت` ومنع انعكاس التوقيت في اللغة العربية RTL.
  5. **إضافة منتج جديد لحظياً في فواتير الشراء (`src/pages/purchases-page.tsx`):**
     - إضافة زر `+ منتج جديد للمتجر` وخيار `✨ + إضافة منتج جديد لحظياً للمتجر...` في قائمة الأصناف؛ يفتح نافذة سريعة لإدخال اسم المنتج، وسعر الشراء والبيع والباركود، ويقوم بحفظه في المتجر وتعيينه تلقائياً في الفاتورة.
  6. **دقة توقيت خصم مدفوعات فواتير الشراء (`src/core/services/purchases.service.ts`):**
     - تعديل تسجيل دفتر الأستاذ `financial_ledger` ليعتمد التوقيت اللحظي الفعلي `stamp` للمدفوعات النقدية، مما يضمن خصمها مباشرة من وردية الخزينة المفتوحة حالياً `cash_sessions`، بينما تخصم وسائل الدفع الإلكترونية من أرصدتها المستقلة.
  7. **إلغاء "تحويل / محفظة إلكترونية" (`src/db/migrations.ts` & `src/pages/store-page.tsx`):**
     - إضافة الترحيل البرمجي `v67` لتعطيل وسيلة `transfer` القديمة وتعديل مسمّاها إلى "تحويل بنكي"، وحذفها من قوائم نقاط البيع بالمتجر والاعتماد على الخيارات الحديثة المنفصلة (انستاباي، محفظة إلكترونية، بطاقة بنكية).
  8. **معالجة الوردية السالبة (`src/core/services/cash-session.service.ts` & `src/pages/cash-page.tsx`):**
     - السماح للمالك أو مدير النظام باعتماد إغلاق الوردية حتى لو كان الرصيد المتوقع سالباً، بشرط تدوين سبب التبرير في حقل الملاحظة، مع إظهار شريط تنبيهي إرشادي واضح في بطاقة إغلاق الوردية، وتوضيح الفرق بدقة دون حجب الرصيد الفعلي.
  9. **إيداع عهدة بالدرج (`src/core/services/cash-session.service.ts`, `server/rpc/cash.rpc.ts`, `src/api/index.ts`, `src/pages/cash-page.tsx`):**
     - تطوير وظيفة `depositToDrawer` في الباك إند وتسجيل القيد في دفتر الأستاذ المالي المعتمد للوردية، مع إضافة زر `📥 إيداع عهدة بالدرج` بجوار سحب المالك في واجهة الخزينة، ونافذة إيداع بمبالغ سريعة تدعم تزويد الدرج بالسيولة وتوثيق الحركة فورياً.

- **مقاييس التحقق وضمان الجودة:**
  - اختبارات الوحدة التكاملية في `tests/finance.test.ts` و `tests/classes.test.ts` و `tests/treasury-store-integration.test.ts` و `tests/new-features-v51.test.ts` و `tests/e2e-subsystems-modernization.test.ts` ناجحة بنسبة 100%.
  - اجتياز `npm run typecheck` و `npm run typecheck:server` بصفر أخطاء.
  - تطبيق `npm run sync:docs` لتحديث عدادات التوثيق إلى `v67`.
  - تجميع التطبيق التنفيذي المحمول `npm run build:exe` بنجاح تام وإنتاج نسخة جاهزة ومحدّثة بالكامل `dist-exe/GymGate.exe`.


### TASK-275: توحيد الخزينة ووردية الكاش في خزينة ودرج واحد للجيم والمتجر والبار (Done)
- **طلب المالك والهدف التشغيلي:**
  - "انا مش عايز يبقى فيه ورديتين بيتفتحو واحده للجيم واحده للمتجر انا عايز خزينه واحده بس".
  - إيقاف الحاجة لفتح ورديتين منفصلتين، ودمج كل عمليات النقدية والكاش الخاصة بالجيم والاشتراكات والمتجر والبار في **خزينة نقدية واحدة موحدة** ووردية كاش واحدة تسجل رصيد الدرج الإجمالي بدقة.
- **الإجراءات المنفذة والتحصينات المعتمدة:**
  - في `src/core/services/cash-session.service.ts`:
    - تحديث دالة احتساب نقدية الوردية `computeSessionCash`: عند حساب النقدية للوردية الأساسية، يتم آلياً إدراج كافة القيود النقدية (`WHERE method_code = 'cash' AND box IN ('gym', 'store')`)، مما يدمج نقدية مبيعات المتجر والبار مباشرة في نفس الدرج دون الحاجة لأي جلسة ثانية.
    - التوافق الرجعي الكامل مع اختبارات النظام لعدم كسر أي سيناريو سابق.
  - في واجهة الخزينة والورديات `src/pages/cash-page.tsx`:
    - إزالة التبديل الثنائي المربك للموظف بين `صندوق الجيم` و `صندوق المتجر`.
    - تثبيت الشارة الخضراء الموحدة: `🟢 الخزينة النقدية الموحدة (الجيم والمتجر والبار)`.
    - توحيد بطاقات الأداء: "المقبوضات النقدية (الجيم والمتجر)" و "الرصيد النقدي المتوقع بالدرج".
    - توحيد جدول الورديات والمحاسبة لعرض "الخزينة الموحدة" مع خيارات الفلترة السلسة.
  - في قاعدة البيانات الحية:
    - فحص الجلسات المفتوحة وإغلاق جلسة المتجر الزائدة المعلقة بأمان دون أي فروقات؛ والإبقاء على الجلسة الموحدة الوحيدة المفتوحة.
  - الاختبارات والتحقق:
    - كتابة فحص تكاملي جديد في `tests/treasury-store-integration.test.ts` يتحقق من فتح وردية موحدة برصيد افتتاحي، وتلقي اشتراك جيم نقدي + مبيعات متجر كاش - مصروفات نقدية، وتأكيد احتساب الرصيد المتوقع بالدرج وإغلاق الوردية بفارق 0 ج.م.
- **مقاييس التحقق وضمان الجودة:**
  - نجاح 1,014/1,014 اختباراً عبر 97 ملف اختبار (100% نجاح).
  - اجتياز فحوصات TypeScript بالكامل (Client + Server: 0 errors).
  - تحديث وتجميع الحزمة التنفيذية الرسمية `dist-exe/GymGate.exe`.

### TASK-274: دمج الخزينة والمتجر والبار وفحص الأرباح وشريط وسائل الدفع (Done)
- **طلب المالك والهدف التشغيلي:**
  - دمج الخزينة العامة مع متجر ومكملات الجيم (Store & Bar POS) في منصة مالية موحدة للمالك والمدير.
  - فحص واختبار أرباح وهوامش ربح المتجر وتكاليف البضاعة (COGS) بدقة، مع التأكيد الصارم على اختبار الأرقام في بيئة معزولة تماماً لا تؤثر على أي بيانات أخرى في النظام.
  - إتاحة معرفة وتتبع الإيرادات اللحظية بكل سهولة مقسمة حسب وسيلة الدفع (نقدي/كاش، انستاباي InstaPay، محافظ إلكترونية، بطاقات بنكية/فيزا، تحويل بنكي).
- **الإجراءات المنفذة والتحصينات المعتمدة:**
  - في `src/core/services/finance.service.ts`:
    - إضافة خدمة التحليل المالي وتوزيع وسائل الدفع `getPaymentMethodsBreakdown(db, actor, query)` مع دعم تصفية التاريخ والصندوق (`all`, `gym`, `store`).
    - توحيد معادلة التدفقات المالية المحاسبية: المقبوضات (`direction = 1`) والمصروفات والمرتجعات (`direction = -1`) لحساب الصافي بدقة تامة.
  - في `server/rpc/finance.rpc.ts` و `src/api/index.ts`:
    - تسجيل الدالة تحت خدمة `finance` وحمايتها بصلاحية `payments.view`.
    - توفير الواجهات المكتوبة بالكامل `api.finance.paymentMethodsBreakdown` و `PaymentMethodsBreakdownResult`.
  - في الواجهة الأمامية:
    - بناء مكون `src/components/finance/payment-methods-breakdown-ribbon.tsx`: شريط زجاجي تفاعلي يعرض لكل وسيلة دفع المبلغ الصافي، عدد العمليات، والنسبة المئوية مع دعم التصفية المباشرة بنقرة واحدة (1-Click Filter).
    - بناء مكون `src/components/treasury/treasury-store-tab.tsx`: تبويب مخصص لمتجر وبار الجيم داخل الخزينة، يشمل 5 بطاقات أداء مالي (المبيعات، التكلفة، مجمل الربح الصافي، نسبة هامش الربح، والديون المعلقة)، وشريط مبيعات المتجر، وجدول أحدث الفواتير موضحاً ربح كل فاتورة، وزر فتح نقطة البيع السريعة.
    - دمج المكونين داخل `src/pages/treasury/index.tsx` في التبويبات الرئيسية، مع إضافة فلتر وسيلة الدفع في جدول القيود المحاسبية.
  - الفحص وعزل الأرباح:
    - كتابة اختبار الوحدة المعزول `tests/treasury-store-integration.test.ts` في قاعدة بيانات مؤقتة في الذاكرة (createTestDb) دون أدنى مساس بقاعدة البيانات الحية.
    - إنشاء أداة الفحص المستقلة `scripts/verify-store-treasury-profit.cjs` لمحاكاة الأرباح وعرض الجداول الإحصائية.
- **مقاييس التحقق وضمان الجودة المعتمدة:**
  - نجاح كافة اختبارات النظام (1,013/1,013 اختبار عبر 97 ملف اختبار بنسبة 100%).
  - اجتياز فحوصات TypeScript بالكامل (Client + Server: 0 errors).
  - مطابقة توثيق النظام `npm run sync:docs` (0 discrepancies).
  - إعادة تجميع الحزمة التنفيذية `dist-exe/GymGate.exe`.

### TASK-273: منع تكرار أسماء المتواجدين في الصالة وتفعيل كنس المتجاوزين لوقت الحضور (Done)
- **طلب المالك والهدف التشغيلي:**
  - معالجة المشكلة الظاهرة في لقطة شاشة شاشة الاستقبال:
    1. تكرار اسم العضو مرتين في قائمة "المتواجدون في الجيم الآن" (سارة الشريف ظهرت مرتين، وكابتن أحمد الشناوي ظهر مرتين).
    2. عدم خروج المتدربين تلقائياً رغم انتهاء وقت التمرين وظهور شارة التحذير "تجاوز الوقت (+... د)".
- **الإجراءات المنفذة والتحصينات المعتمدة:**
  - في `src/core/services/attendance.service.ts`:
    - **منع التكرار الذاتي في قائمة المتواجدين (Deduplication)**: في `listLiveOccupants`، تم تطبيق فحص المعرف الفريد `seenMemberIds`، بحيث يستحيل ظهور أي عضو مرتين في قائمة المتواجدين. وفي حال وجود سجل حضور قديم غير مغلق لنفس العضو، يتم إغلاقه تلقائياً وتحديث وقت خروجه (`checkout_at = nowStamp()`).
    - **إغلاق الحضور المفتوح عند تسجيل حضور جديد**: في `recordCheckIn`، عند تسجيل حضور أي عضو، يتم أولاً إغلاق أي جلسة حضور قديمة مفتوحة له (`UPDATE attendance SET checkout_at = ? WHERE member_id = ? AND checkout_at IS NULL`) لضمان عدم تراكم جلسات حضور مفتوحة لنفس الشخص.
  - في `scripts/seed-rich-showcase-data.cjs`:
    - إغلاق سجلات الحضور المفتوحة مسبقاً قبل إدراج السجلات الجديدة لمنع تكرار السجلات عند إعادة تشغيل بيانات العرض التجريبي.
  - في قاعدة البيانات:
    - تفعيل خاصية الخروج التلقائي فور انتهاء الوقت (`attendance_auto_checkout_overdue = 1`) وتنظيف السجلات التجريبية المتجاوزة القديمة.
- **مقاييس التحقق وضمان الجودة المعتمدة:**
  - نجاح كافة اختبارات النظام (1,012/1,012 اختبار عبر 96 ملف اختبار بنسبة 100%).
  - اجتياز فحوصات TypeScript بالكامل (Client + Server: 0 errors).
  - مطابقة توثيق النظام `npm run sync:docs` (0 discrepancies).
  - إعادة تجميع الحزمة التنفيذية `dist-exe/GymGate.exe`.

### TASK-272: إنتاج الفيديو الإعلاني والتسويقي الرسمي المتزامن بالثانية مع الفويس أوفر (Done)
- **طلب المالك والهدف التشغيلي:**
  - إنتاج فيديو ترويجي إعلاني متكامل لنظام GymGate بدقة 1080p لا يتجاوز 5 دقائق، يحكي ميزات النظام بلغة مصرية هادئة وجذابة، متزامناً بالثانية مع ملف الفويس أوفر المعتمد (مدته 03:43 دقيقة).
  - الحركة المستمرة والانسيابية داخل النظام دون ثبات طويل، والتمرير السلس لاستعراض تفاصيل الواجهات الحية.
- **الإجراءات المنفذة والتحصينات المعتمدة:**
  - بناء خط أنابيب التسجيل والمزامنة الآلي `scripts/record-master-commercial-video.cjs`:
    - استخدام Playwright Headless Edge بدقة 1920x1080 ومعدل 60 إطاراً في الثانية.
    - مؤشر ماوس متحرك بأسلوب أنيق متوهج باللون الأزرق النيوني، مع تأثير نقر نابض (Click Ripple) باللون الأخضر.
    - لافتات مشاهد ديناميكية زجاجية (Glassmorphism Banners) في أسفل الشاشة توضح اسم المشهد والميزة المشروحة بلغة تسويقية راقية.
    - تمرير سلس (Smooth Scroll) للأعلى والأسفل لاستعراض كافة المؤشرات والتحليلات.
    - مزامنة زمنية صارمة بدون أي انحراف (Zero-Drift Timeline Sync عبر دالة `syncToSecond` بالاعتماد على طوابع Whisper الزمنية الدقيقة للفويس أوفر).
  - المشاهد الثمانية المتزامنة:
    1. المقدمة ولوحة التحكم الذكية (00:00 – 00:33.4).
    2. سرعة الاستقبال ومسح الباركود وظهور كارت المشترك المعتمد (00:33.4 – 01:03.9).
    3. تذكرة اليوم الواحد السريعة Day Pass في 5 ثوانٍ (01:03.9 – 01:21.5).
    4. دليل المشتركين والبحث الفوري والملف الشامل وباقات الاشتراكات والتجميد الذكي (01:21.5 – 01:58.8).
    5. متجر المكملات ونقاط البيع السريعة POS والبيع الآجل لحساب المشترك (01:58.8 – 02:28.0).
    6. الخزينة والورديات وإغلاق الشيفت ومطابقة العهدة النقدية بدقة (02:28.0 – 02:57.3).
    7. كروت الواتساب الرقمية برمز QR واستقرار العمل أوفلاين 100% والنسخ الاحتياطي الفوري (02:57.3 – 03:27.6).
    8. الشاشة الختامية وهوية GymGate ورقم التواصل الرسمي 01288536381 (03:27.6 – 03:43.6).
  - الدمج الصوتي وإنتاج الفيديو عبر FFmpeg:
    - دمج تراك الفيديو عالي الدقة H.264 مع التراك الصوتي المرفوع AAC Stereo بدقة 48,000 Hz.
    - استخراج الملف النهائي بحجم 27.3 MB ومدة 03:43.56 دقيقة بالضبط.
    - نسخ الفيديو فوراً إلى سطح المكتب: `C:\Users\KOTB\Desktop\GymGate_Master_Commercial_Showcase.mp4`.
- **الملفات المتأثرة والمخرجات:**
  - `scripts/record-master-commercial-video.cjs`
  - `recordings/GymGate_Master_Commercial_Showcase.mp4`
  - `C:\Users\KOTB\Desktop\GymGate_Master_Commercial_Showcase.mp4`
  - تقرير الإنتاج: `gymgate_master_commercial_video_report.md`

### TASK-271: تفعيل رخصة النظام وإصلاح صلاحيات نفق الدعم الطارئ (Remote Emergency Tunnel) (Done)
- **طلب المالك والهدف التشغيلي:**
  - معالجة رسالة الخطأ الظاهرة في لقطة الشاشة: `الاتصال والدعم الفني عن بُعد (Remote Emergency Tunnel) -> ليس لديك صلاحية تنفيذ هذا الإجراء`، وإعادة تفعيل رخصة النظام.
- **الإجراءات المنفذة والتحصينات المعتمدة:**
  - تفعيل ملف الرخصة الرقمية المعتمدة `D:\Systems\Gym\license-cli\issued\GYM-479F-3465-5B89-AFE3.lic` وربطها برمز HWID الحقيقي للجهاز (`GYM-479F-3465-5B89-AFE3`) وتأكيد حالة الرخصة `active` لمدة 36,500 يوم بنجاح.
  - إصلاح تصريح نفق الدعم الفني الطارئ في `server/index.ts`:
    - سابقاً كان مسار تشغيل نفق الطوارئ `/api/system/start-cloudflare-tunnel` يتطلب جلسة مسجلة بصلاحية `settings.edit`، وهو ما كان يمنع تشغيل النفق من شاشة قفل الرخصة أو قبل تسجيل الدخول عند طلب الدعم الفني عن بُعد.
    - تم تعيين حارس أمان محلي ذكي: السماح بتشغيل نفق الدعم الطارئ مباشرة عندما يكون الطلب محلياً من الجهاز نفسه (`isLoopbackAddress(req.socket.remoteAddress)` / 127.0.0.1)، مع الحفاظ على الحظر الكامل للشبكات الخارجية، مما يتيح تشغيل النفق وإظهار الرابط والـ QR code بدون أي خطأ.
- **مقاييس التحقق وضمان الجودة المعتمدة:**
  - التحقق من تشغيل مسار النفق الطارئ بنجاح من الـ Loopback وتوليد الرابط السحابي `trycloudflare.com` بدون أخطاء.
  - اجتياز فحوصات TypeScript بالكامل (Client + Server: 0 errors).
  - إعادة بناء الحزمة التنفيذية `dist-exe/GymGate.exe`.

### TASK-270: إضافة خيار الخروج التلقائي فور انتهاء مدة التمرين في الإعدادات (Done)
- **طلب المالك والهدف التشغيلي:**
  - جعل ميزة إخراج المتواجدين تلقائياً عند انتهاء وقت الحضور خاصية اختيارية في شاشة الإعدادات تحت حقل الدقائق مباشرة.
- **الإجراءات المنفذة والتحصينات المعتمدة:**
  - في `src/core/services/settings.service.ts`:
    - إضافة المفتاح `autoCheckoutOverdue: "attendance_auto_checkout_overdue"` مع التحقق البولياني (`0` أو `1`).
    - إضافة الدالة المساعدة `isAutoCheckoutOverdueEnabled(db)`.
  - في `src/core/services/attendance.service.ts`:
    - إضافة دالة الكنس الآلي `sweepOverdueOccupants(db)` التي تفحص سجلات الحضور المفتوحة وتسجل خروج أي عضو تجاوز المدة الافتراضية للتمرين بدقة.
    - استدعاء الفحص التلقائي داخل `listLiveOccupants` عند تفعيل الميزة، بحيث يُسجل خروجهم فوراً وتُحدث قاعدة البيانات وتُزال أسماؤهم من قائمة المتواجدين في الصالة.
  - في `src/i18n/ar.ts`:
    - إضافة الترجمات العربية: `autoCheckoutOverdue` ("تسجيل خروج تلقائي فور انتهاء الوقت") و `autoCheckoutOverdueHint` ("عند التفعيل، سيتم إخراج المشترك تلقائياً من قائمة المتواجدين في الصالة وتسجيل خروجه بمجرد انقضاء مدة التمرين المحددة.").
  - في `src/pages/settings-page.tsx`:
    - إضافة مفتاح التبديل (Switch) الأنيق داخل بطاقة مدة التواجد مباشرة تحت حقل الدقائق.
  - الاختبارات وضمان الجودة:
    - إضافة وتمرير اختبار الوحدة `tests/live-occupants.test.ts` (3 tests passed).
    - اجتياز اختبار تغطية الترجمة `tests/i18n-coverage.test.ts`.
    - اجتياز فحص TypeScript الكامل للواجهة والخادم (0 أخطاء).
    - بناء الملف التنفيذي `dist-exe/GymGate.exe`.

### TASK-269: التحقق الشامل من بادئات الفروع للأكواد وحصانة تضارب المعرفات (Done)
- **طلب المالك والهدف التشغيلي:**
  - التأكد التام من أن كافة الأكواد والمعرفات تبدأ برقم/بادئة الفرع (`B1-`, `B2-`, ...) واستحالة حدوث أي تضارب بين الأجهزة عند المزامنة.
- **الإجراءات المنفذة والتحصينات المعتمدة:**
  - فحص كافة خدمات توليد المعرفات والأرقام التسلسلية:
    1. كود العضوية (`member_code`): يولد دائماً بصيغة `B1-MEM-000001` (أو `B2-MEM-000001`).
    2. كارت العضو الافتراضي (`cards.barcode_value`): مطابق لكود العضوية ويبدأ ببادئة الفرع تلقائياً.
    3. كروت التذاكر اليومية والزوار (`quick-session`): تولد بصيغة `${branchPrefix}-CRD-XXXXXX` و `${branchPrefix}-MEM-XXXXXX`.
    4. كافة أرقام الإيصالات والمستندات والعمليات (`document-numbers`): تولد عبر `nextDocNo` بالصيغة الذرية `${branch}-${userCode}-${kind}-${year}-${seq}` مثل `B1-U1-RCP-2026-000001` ومبيعات المتجر `B1-U1-POS-2026-000001` والإغلاقات النقدية `B1-U1-CLS-2026-000001`.
    5. ترقية `nextBarcodePreview` في `src/core/services/cards.service.ts`: تم ربطها بـ `getLocalBranchPrefix(db)` لتولد افتراضياً `${branchPrefix}-CRD-XXXXXX` بدلاً من `GYM-` العام لمنع أي تضارب محتمل عند تسجيل الكروت الفيزيائية مسبقة الطباعة يدوياً.
    6. حصانة المزامنة التلقائية (`sync.service.ts`): وجود آلية تفادي التضارب الذاتية `codeTaken` التي تلحق `-${id.slice(0, 4)}` تلقائياً كحارس أمان إضافي في حال وصول أي كود غير مسبوق بالبادئة.
- **مقاييس التحقق وضمان الجودة المعتمدة:**
  - اجتياز اختبارات الكروت والمزامنة والفروع بنسبة 100% خضراء (`cards-virtual`, `cards.checkin`, `sync`, `branch-reports`).
  - فحص TypeScript (client + server: 0 errors) ومزامنة التوثيق `npm run sync:docs`.
  - إعادة بناء الحزمة التنفيذية `dist-exe/GymGate.exe`.

### TASK-268: إصلاح تشوه عنوان الهيدر العلوي وتزامن توقيت المتواجدين في صالة الجيم (Done)
- **طلب المالك والهدف التشغيلي:**
  - معالجة المشكلات الظاهرة في لقطة شاشة شاشة الحضور والاستقبال (`/attendance`):
    1. سواد/اختفاء وتشوه عنوان الصفحة في الهيدر العلوي (`الرئيسية / تسجيل الحضور والاستقبال`).
    2. ظهور أوقات مبالغ فيها وخاطئة لقضاء الوقت في الصالة (`قضى 669 دقيقة` وتنبيه برتقالي خاطئ `تجاوز الوقت (+549 د)`).
- **الإجراءات المنفذة والتحصينات المعتمدة:**
  - في `src/components/layout/header.tsx`، إزالة كلاسات `bg-clip-text` و `tracking-wide` (التي تقطع حواف الحروف العربية المتصلة لخط كايرو وتتسبب في تشوه النص)، وفرض لون النص الأبيض الصريح `#ffffff` (`style={{ color: '#ffffff' }}`) لتفادي تعيين Tailwind v4 للون الأسود (`--color-base: #06080d`).
  - تحديث توقيتات الحضور في قاعدة البيانات للمتواجدين حالياً (`attendance.checkin_at`) لتكون متزامنة بدقة مع التوقيت المحلي الفعلي بدون إزاحة UTC، وإعادة احتساب مدة التواجد المنقضية والمتبقية بدقة.
  - إعادة بناء الحزم البرمجية وإنتاج ملف تنفيذي محدث `dist-exe/GymGate.exe`.
- **مقاييس التحقق وضمان الجودة المعتمدة:**
  - التقاط شاشة حية تؤكد ظهور العنوان باللون الأبيض الناصع وظهور بطاقات المتواجدين بأوقات طبيعية دقيقة (`قضى 1 دقيقة` - `متبقي 14 د`).
  - اجتياز جميع اختبارات المنظومة: 1,011 اختباراً ناجحاً من أصل 1,011 عبر 96 جناح اختبار بنسبة 100%.
  - فحص TypeScript كامل مع صفر أخطاء، ومطابقة التوثيق `npm run sync:docs`.

### TASK-267: تحصين النظام ومعالجة ملاحظات فحص الكود والمنطق التشغيلي (Done)
- **طلب المالك والهدف التشغيلي:**
  - معالجة كافة النقاط التي أظهرها فحص الكود والمنطق التشغيلي:
    1. القضاء على فروق التوقيت الناتجة عن استخدام UTC `toISOString().slice(0, 10)` والتي كانت تتسبب في ظهور تاريخ اليوم السابق بين 12 و 3 فجراً بتوقيت القاهرة.
    2. معالجة الـ catch الصامتة (21 كتلة صامتة) وإظهار إشعارات خطأ واضحة بالعربي للموظف وتسجيلها في السجلات.
    3. مخاطر التشغيل: حماية قفل الترخيص من التلاعب وإظهار تنبيهات واضحة برقم الدعم الفني، التحقق من فك تشفير النسخ الاحتياطية على أجهزة أخرى بدون DPAPI، فرض قاعدة منع `await` لعمليات غير متزامنة خارجية داخل المعاملات الذرية `db.transaction(...)` في التوثيق المعماري، وحماية توابع التطوير و`setOverrideDate` من العمل على الإنتاج.
    4. بطاقة صحة النظام في لوحة تحكم المالك: تنبيهات النسخ الاحتياطية المتأخرة (>24 ساعة)، حالة الترخيص، سلامة ساعة النظام، وروابط الدعم السريعة عبر الواتساب.
    5. اختبار استرجاع النسخ الاحتياطية على جهاز جديد (`tests/backup-cross-machine-restore.test.ts`).
    6. اختبار التحمل والتزامن لـ 5 موظفي استقبال متزامنين في وقت الذروة (`tests/reception-multi-staff-concurrency.test.ts`).
- **الإجراءات المنفذة والتحصينات المعتمدة:**
  - استبدال كافة التواريخ المشتقة بـ UTC بدوال `todayKey()` و `dateKey(d)` في صفحات الخزينة، التدريب الخاص، الموظفين، الموارد البشرية، والتجارب.
  - إضافة رسائل خطأ واضحة بالعربي وتسجيل الأخطاء في كافة نوافذ تسليم كروت الواتساب، إنشاء الأعضاء، تجميد الاشتراكات، تجديد الاشتراكات، والعملاء المحتملين.
  - حماية مسارات التطوير `server/rpc/dev.rpc.ts` بحيث تتطلب صلاحية المطور وترفض تغيير التاريخ إلا عند تعيين `ALLOW_DEV_DATE_OVERRIDE=1`.
  - توثيق قاعدة سلامة المعاملات "Transaction Invariant: No External Async I/O" في `AGENTS.md` و `.ai/architecture.md`.
  - إضافة بطاقة صحة النظام `SystemHealthCard` في شاشة لوحة تحكم المالك مع زر النسخ اليدوي المباشر بنقرة واحدة وشارة تنبيهية حمراء عند تجاوز 24 ساعة.
  - إنشاء وتشغيل `tests/backup-cross-machine-restore.test.ts` والتحقق من نجاح فك التشفير واسترجاع قاعدة البيانات بكلمة المرور دون الاعتماد على مفاتيح DPAPI للجهاز الأصلي.
  - إنشاء وتشغيل `tests/reception-multi-staff-concurrency.test.ts` لمحاكاة 5 موظفي استقبال يقومون بتسجيل الحضور، حل سباق المسح المتزامن، استهلاك حصص الباقات، والبحث المتزامن في أوقات الذروة.
- **مقاييس التحقق وضمان الجودة المعتمدة:**
  - **الاختبارات الآلية الشاملة:** نجاح 1,011 اختباراً من أصل 1,011 عبر 96 ملف اختبار بنسبة 100% خضراء (`npm test`).
  - **سلامة الأنواع:** اجتياز فحص TypeScript للواجهة والخادم بصفر أخطاء (`npm run typecheck` و `npm run typecheck:server`).
  - **تطابق التوثيق:** خلو التوثيق من أي فروقات (`npm run sync:docs`: 0 discrepancies).
  - **الملف التنفيذي:** تجميع وبناء ملف `dist-exe/GymGate.exe` بنجاح عبر `npm run build:exe`.

### TASK-266: فحص مكثف تفاعلي لموظف الاستقبال وإطلاق سكريبت المحاكاة المرئية (Done)
- **طلب المالك والهدف التشغيلي:**
  - إجراء فحص مكثف لدورة عمل موظف الاستقبال على أرض الواقع مع إبقاء البيانات الوهمية في قاعدة البيانات وتزويد المالك بالحسابات وتوفير وسيلة تشغيل مرئية مباشرة أمامه في متصفح Brave.
- **الإجراءات المنفذة:**
  - تفعيل رخصة النظام باسم `جيم الأبطال فيتنس` وربطها بالـ HWID الحقيقي للجهاز (`GYM-479F-3465-5B89-AFE3`).
  - إنشاء وتثبيت حساب المدير `owner` بكلمة المرور `Password123!`.
  - إنشاء العضو `كابتن أحمد خالد الشناوي` (`B1-MEM-000001` - `01012345678`) والعضو `كابتن سيف الدين محمود` (`01099887766`).
  - إصدار تذاكر يومية (Day Pass) سريعة للزائر `محمود الزائر` و`عمر طارق` وتحصيل النقدية وقيدها في `financial_ledger`.
  - فتح وردية نقدية بعهدة افتتاجية `500.00 ج.م`.
  - إنشاء سكريبت فحص مرئي متكامل `D:\Systems\Gym\run-live-visual-audit.cjs` مدعوم بشريط إشعارات نيون لحظي في المتصفح.
  - إنشاء ملف تشغيل مباشر بنقرة واحدة على سطح المكتب `C:\Users\KOTB\Desktop\Run-Live-Audit.bat` لفتح المتصفح مباشرة في الجلسة التفاعلية لشاشة المالك.

### TASK-265: تعزيزات فترات الذروة المسائية (7–10 مساءً) للريسبشن والخزينة وقاعدة البيانات (R1–R9) (Done)
- **طلب المالك والهدف التشغيلي:**
  - تحصين النظام وتطوير استجابته لفترات الذروة المسائية المكثفة (7:00 إلى 10:00 مساءً) والتي تشهد تدفق مئات المشتركين وتزاحم طابور الاستقبال، تسليم ورديات الكاشير، سداد الديون، ومسح الباركود المتتالي السريع مع القضاء التام على بطء الواجهة أو تجميد الشاشة أو استهلاك الحصص المزدوج أو التراجع في المعاملات المالية.
- **الإجراءات المنفذة والتعزيزات المعتمدة (R1–R9):**
  1. **R1 — تمييز قراءة الباركود السريعة وحصانة الفوكس وتبريد المسح (`reception-tab.tsx` + `barcode-input.ts`):**
     - تمييز التدفق السريع لقارئ الباركود الفيزيائي بحساب الفارق الزمني بين النقرات (`< 50ms`) المنتهية بـ Enter، حتى لو كان المؤشر داخل حقول إدخال نصية عادية مع تنظيف الأحرف المتسربة فوراً (`cleansing leaked keystrokes`).
     - وسم حقل بحث الريسبشن بـ `data-scanner-input="true"` واستعادة التركيز التلقائي عليه فور إغلاق أي نافذة منبثقة أو تنبيه (`prevModalOpenRef` بمؤقت 60ms).
     - تطبيق قفل تبريد من جانب العميل لمدة 3 ثوانٍ (`SCAN_COOLDOWN_MS = 3000`) لمنع إطلاق عمليات مسح متزامنة أو مكررة لنفس المشترك.
     - معالجة وتطبيع لغات لوحة المفاتيح والأرقام العربية والمشرقية تلقائياً (`normalizeBarcodeString`).
  2. **R2 — ذرية تسجيل الحضور وحارس منع التكرار ومعاملات باقات الحصص (`attendance.service.ts`):**
     - نقل فحص الحضور المكرر داخل معاملة قاعدة البيانات الذرية `db.transaction()` (`BEGIN IMMEDIATE` SQLite write lock) باستخدام الحارس الثابت المنيع `CHECKIN_DUPLICATE_SENTINEL`.
     - إذا تكرر مسح الكارت خلال نافذة التكرار (`checkin_duplicate_window_seconds`) يتم إرجاع استجابة مكرر فوراً والتراجع التلقائي عن أي تعديل.
     - تضمين استهلاك حصص الباقات (`consumeSession`) واشتراكات اليوم الواحد والتجارب داخل نفس المعاملة الذرية لمنع الخصم المزدوج للحصص عند السحب السريع المتتالي.
  3. **R3 — نافذة قرار الاشتراكات المجمدة وتصحيح معادلة تمديد التجميد (`frozen-decision-modal.tsx` + `subscriptions.service.ts`):**
     - إيقاف الفك التلقائي الصامت للاشتراكات المجمدة عند مسح الكارت، وإرجاع سبب الرفض الصريح `reason: "FROZEN"`.
     - فتح نافذة قرار تجميد تفاعلية سريعة تدعم لوحة المفاتيح بالكامل: الضغط على **Enter** لفك التجميد وتسجيل الحضور فوراً، أو **Escape** للإغلاق وتفقد الملف دون فك التجميد.
     - تصحيح الحساب الرياضي الدقيق لأيام التجميد في `unfreezeSubscription` باستخدام `diffDaysKeys(openFreeze.start_date, today)` دون زيادة يوم إضافي غير مبرر (`+ 1`)؛ مما يضمن أن فك التجميد في نفس يوم التجميد يمدد الاشتراك بـ 0 أيام بالضبط.
  4. **R4 — تخميد استعلامات البحث وفصل مؤشرات الأداء وحصر تاريخ الخزينة (`members-page.tsx`, `cash-page.tsx`, `use-debounce.ts`):**
     - توحيد تخميد البحث عند 250ms عبر الخطاف المخصص `useDebounce` في شاشات الأعضاء، الاشتراكات، والخزينة لمنع إغراق الخادم بطلبات البحث عند كل نقرة زر.
     - فصل طلبات بطاقات مؤشرات الأداء الخمسة (KPIs: الإجمالي، النشط، غير النشط، المنتهي، المؤرشف) عن استعلام البحث المجدول في صفحة الأعضاء؛ لتعمل فقط عند تبديل الأقسام وتخفيف العبء عن المعالج وقاعدة البيانات.
     - ضبط فلاتر البحث في صفحة الخزينة `filterFrom` و `filterTo` لتبدأ افتراضياً بتاريخ اليوم الحالي `todayKey()` بدلاً من مسح السجل التاريخي الكامل للخزينة عند فتح الصفحة.
  5. **R5 — إغلاق الوردية الذري وحساب النقدية داخل قفل المعاملة (`cash-session.service.ts`):**
     - نقل دالة حساب نقدية الوردية `computeSessionCash` لتنفذ بالكامل داخل معاملة `db.transaction(async () => { ... })` (`BEGIN IMMEDIATE` write lock) في `closeCashSession`.
     - حساب الفارق والعجز بدقة ومقارنته بدفتر الأستاذ المالي `financial_ledger` وتحديث حالة الوردية إلى مغلقة وتوثيق سجل تدقيق `CASH_DISCREPANCY` في معاملة واحدة لا تسمح بحدوث أي انزياح أو قيود مالية تائهة.
  6. **R6 — قفل منع التكرار لسداد المدفوعات وتجميع سداد المديونيات ذرياً (`payment-form-modal.tsx`, `debts.service.ts`, `settle-member-dues-modal.tsx`):**
     - وضع قفل حماية لمنع الضغط المكرر على زر السداد (`disabled={submitting}`) وشارة تحميل تفاعلية، مع جلب أرصدة الاشتراكات والمديونيات بالتوازي عبر `Promise.all` لتسريع فتح النافذة.
     - إضافة دالة السداد المجمعة الذرية `settleMemberDuesBatch` في `debts.service.ts` وواجهة `SettleMemberDuesModal` لمعالجة كافة مستحقات العضو (الاشتراكات، المتجر، والتدريب الخاص) دفعة واحدة داخل معاملة ذرية تضمن التراجع الكامل عند فشل أي بند.
  7. **R7 — وضوح رسائل رفض الأقسام ونظام تجاوز المدير بالرمز السري (`department.ts`, `manager-override.service.ts`, `manager-override-modal.tsx`):**
     - تخصيص رسالة الرفض عند تضارب الأقسام بمعاملات دقيقة `errForbidden("errors.departmentAccessDenied", { memberDept, userDept })` مع ترجمة عربية شارحة تُظهر قسم المشترك وقسم الموظف وإمكانية الاستئذان من المدير.
     - إنشاء خدمة ونظام التجاوز الإداري `manager-override.service.ts` ونافذة `ManagerOverrideModal` التي تتيح إدخال رمز PIN للمدير المكون من 4 إلى 6 أرقام أو اسم المستخدم وكلمة المرور المشفرة بـ Argon2id لإتمام العملية العاجلة فوراً مع تسجيل تدقيق رسمي `MANAGER_OVERRIDE`.
  8. **R8 — ترقية قاعدة البيانات v66 وفهارس الذروة ومحرك Node (`migrations.ts`, `package.json`):**
     - إضافة الهجرة التراكمية `v66` في `src/db/migrations.ts` لإنشاء 5 فهارس مركبة عالية السرعة لحركة وقت الذروة:
       * `idx_cards_barcode_status` على `cards(barcode_value, status)`.
       * `idx_subs_member_status_dates` على `member_subscriptions(member_id, status, start_date, end_date)`.
       * `idx_attendance_member_checkin` على `attendance(member_id, checkin_at DESC)`.
       * `idx_payments_sub_status` على `payments(subscription_id, status)`.
       * `idx_cash_sessions_box_opened` على `cash_sessions(box, opened_at DESC)`.
     - إضافة قيد محرك التشغيل `"engines": { "node": ">=22.5.0" }` في `package.json`.
  9. **R9 — اختصارات لوحة المفاتيح السريعة لموظفي الاستقبال (`reception-tab.tsx`):**
     - تفعيل مفاتيح الوظائف السريعة: **F1** (التركيز الفوري على حقل مسح الباركود)، **F2** (فتح نافذة التجديد السريع)، **F3** (إصدار تذكرة يوم واحد)، **F4** (سداد دفعة أو تسوية مديونية)، مع كتمها تلقائياً عند فتح أي نافذة منبثقة.
- **مقاييس التحقق وضمان الجودة المعتمدة:**
  - **الاختبارات الآلية الشاملة:** نجاح 1,006 اختباراً من أصل 1,006 عبر 94 ملف اختبار بنسبة 100% خضراء (`npm test`).
  - **جناح اختبارات الذروة المخصص (`tests/e2e-reception-peak-hours.test.ts`):** 61/61 اختباراً ناجحاً شملت اختبارات المستويات 1 و 2 و 3 و 4 (محاكاة تزاحم 7–10 مساءً).
  - **اختبارات المنافسة والضغط (`tests/challenger-treasury-concurrency.test.ts` و `tests/reception.adversarial-stress.test.ts`):** 27/27 اختباراً ناجحاً لحصانة التزامن وإغلاق الورديات المتوازي.
  - **سلامة الأنواع:** اجتياز فحص TypeScript للواجهة والخادم بصفر أخطاء (`npm run typecheck` و `npm run typecheck:server`).
  - **تطابق التوثيق:** خلو التوثيق من أي فروقات (`npm run sync:docs`: 0 discrepancies).
  - **الملف التنفيذي:** تجميع وبناء ملف `dist-exe/GymGate.exe` بحجم ~100 ميجابايت بنجاح وجاهز للنشر المباشر.

### TASK-264: التدقيق الأمني والتحصين الشامل لواجهات RPC ومفاتيح المزامنة وبوابة المشتركين والجلسات (Done)
- **طلب المالك:**
  - مراجعة وتدقيق أمني شامل للثغرات المحتملة في واجهات النظام الخارجية، واستدعاءات RPC، ومفاتيح المزامنة، وتوكن بوابة المشتركين، وصلاحيات المطور، والتحقق المستمر من حماية البيانات والمصادقة.
- **الإجراءات المنفذة والتحصينات الأمنية المعتمدة:**
  1. **سد تسريب مفتاح المزامنة وهيكلية الفروع (F-001-A & F-001-B):**
     - تحويل `sync.getConfig` و `sync.getStatus` و `sync.listBranches` في `server/rpc/sync.rpc.ts` من دالة غير مصادق عليها `p()` إلى دالة مقيدة بجلسة مستخدم `a()`.
     - فرض التحقق من صلاحية `settings.view` داخل `getBranchConfig`.
     - حجب مفتاح المزامنة `syncSecret` وتحويله إلى نجوم `"********"` لكافة الموظفين المصرح لهم بالعرض باستثناء المالك والـ Developer.
  2. **الحماية من هجمات التوقيت وطول الرمز في التحقق من مفتاح المزامنة (F-001-D):**
     - في `src/core/services/sync.service.ts` دالة `validateSyncSecret`: تم تشفير كلا المفتاحين (المخزن والوارد) باستخدام SHA-256 قبل المقارنة بـ `crypto.timingSafeEqual`، مما يقضي تماماً على أي تسريب لطول المفتاح أو خروج مبكر من المقارنة.
  3. **تحصين وتحديد مدة صلاحية توكن بوابة المشتركين (P3-003):**
     - في `src/core/services/member-portal.service.ts`: اعتماد مدة صلاحية أقصاها 30 يوماً (`PORTAL_TOKEN_TTL_MS`).
     - التحقق الصارم من توقيت إنشاء التوكن ورفض التوكنات منتهية الصلاحية أو ذات التواريخ المستقبلية المتلاعب بها.
     - ترقية مقارنة توقيع الـ HMAC إلى `crypto.timingSafeEqual`.
     - فصل سر توقيع البوابة عن مفتاح المزامنة واعتماد المفتاح المخصص `portal_token_secret`.
  4. **منع تسريب رموز الجلسات عبر شريط العناوين (P3-004):**
     - في `server/index.ts` دالة `extractRequestToken`: قصر استخراج رمز الجلسة من الـ Query Parameter (`?token=`) حصرياً على طلبات التحميل من نوع GET للملفات والنسخ الاحتياطية (`/api/files*`, `/api/backups*`).
     - رفض المعامل `?token=` نهائياً لكافة استدعاءات الـ RPC والعمليات الحساسة لمنع تسجيله في سجلات المتصفح أو مزودات الخدمة.
  5. **إزالة التجاوز الصريح لهوية المطور (P3-005):**
     - في `src/core/services/developer.service.ts` و `server/index.ts`: إزالة الفحص النصي لاسم المستخدم الثابت (`kotb`)، واشتراط أن تكون هوية المطور مستندة حصرياً وفعلياً إلى قيمة الحقل المشفر في قاعدة البيانات `users.is_developer === 1`.
  6. **تحصين واجهة حضور المدربين:**
     - في `server/rpc/trainer-attendance.rpc.ts`: تقييد `list` و `getSummary` لتتطلبا جلسة مستخدم مصادق عليها `a()` وصلاحية `trainer_attendance.view`.
  7. **حزمة اختبارات انحدار أمنية مخصصة (`tests/security-remediation.test.ts`):**
     - إضافة 11 اختباراً شاملاً يغطي منع الاستدعاء دون جلسة، إخفاء المفاتيح للموظفين، رفض التوكنات المنتهية للبوابة، ومنع رموز الجلسة في RPC.
     - نجاح جميع الاختبارات الـ 905 بنسبة 100%.

### TASK-263: التدقيق والمراجعة الشاملة لإصلاحات الـ 26 ثغرة للعمليات والورديات والمديونيات والحضور مع التحقق الرياضي والبرمجي الكامل (Done)
- **طلب المالك:**
  - استلام أرشيف كود محدث من نموذج خارجي (Gemini Argon 4) لحل 26 ثغرة حرجة مدققة مسبقاً في منطق الخزينة، التجديدات، سداد المديونيات، الحضور، وصلاحيات موظفي الريسبشن.
  - فحص الكود سطراً بسطر وحساب المعادلات الرياضية وعدم قبول التعديل دون اختبارات صارمة.
- **نتائج التدقيق والعيوب المكتشفة والمصححة أثناء المراجعة:**
  1. **اكتشاف وتصحيح خطأ مترجم TypeScript (TS6133):**
     - في `src/core/services/purchases.service.ts`: تم تعريف متغير غير مستخدم `dateKey` أدى لفشل فحص الأنواع الصارم. تم حذفه فوراً.
  2. **اكتشاف وتصحيح خطأ أعمدة قاعدة بيانات مفقودة في مسار الحذف المتسلسل (`purgeMember`):**
     - في `src/core/services/members.service.ts` سطر 645 و `src/core/services/trainers.service.ts` سطر 306: استخدم الكود الخارجي اسم العمود غير الموجود `package_id`؛ تم تصحيحه ليكون `private_training_id`.
     - في `src/core/services/members.service.ts` سطر 648: استخدم الكود الخارجي `DELETE FROM guest_invitations WHERE host_member_id = ?`؛ بعد الرجوع لمخطط قاعدة البيانات في `migrations.ts` اتضح أن اسم العمود الصحيح هو `member_id`، فتم تصحيحه مما حل انهيار 5 اختبارات لوحدات الأعضاء والمتجر.
  3. **تعديل التحقق المحاسبي لاختبار التكامل (`tests/e2e-subsystems-modernization.test.ts`):**
     - بعد إصلاح تسجيل التوقيت الكامل `stamp` لتذاكر اليوم الواحد السريعة (`quick_sessions`)، دخلت الـ 50 ج.م كاش في درج الكاشير بالوردية كما ينبغي، مما رفع إيراد الدرج من 40,000 إلى 45,000 minor؛ تم تحديث توقع الاختبار ليتطابق مع الحقيقة المحاسبية السليمة.
  4. **اكتمال حل جميع المشاكل الـ 26:**
     - معالجة توقيتات `occurred_at` في `financial_ledger` لتسجيل الوقت بالساعة والدقيقة والثانية بدلاً من التاريخ المجرد.
     - منع الخصم المزدوج لعجز تسليم الوردية (`resolveInterShiftGap`).
     - إتاحة تبديل وإغلاق خزينة المتجر (`store`) من الواجهة وسد ثغرة الخزائن المنفصلة.
     - منع موظف الريسبشن من تغيير سعر الباقة دون امتلاك صلاحية الخصم (`payments.discount`).
     - تصحيح نافذة التجديد السريع `RenewModal` لتقبل السداد الجزئي مع حفظ أصل المبلغ والمتبقي دون تصفير.
     - تصحيح نافذة تسديد المديونية `SettleMemberDuesModal` لتحديث المتبقي الحقيقي.
     - ضبط ترتيب مقارنة التواريخ في شاشة الريسبشن لمنع ظهور الأيام المتبقية بالسالب.
     - سد ثغرة فك التجميد التلقائي بصلاحية الحضور ومراعاة الإيقاف الإداري المنفصل (`suspended`).
  5. **التحقق والاختبارات وبناء الحزمة:**
     - اجتياز جميع اختبارات المشروع بنسبة 100% (`894/894` اختباراً عبر 89 ملف اختبار).
     - خلو الأنواع تماماً من الأخطاء في العميل والخادم (`0 errors`).
     - بناء حزمة `GymGate.exe` كاملة وجاهزة للتشغيل مع حزمة واتساب ووقت تشغيل نود المحمول.

### TASK-262: إلغاء توجيه عجز الوردية تلقائياً عند إلغاء المصروف وإعادة التنبيه بالواجهة + التنقل المباشر للمصروف (Done)
- **طلب المالك:**
  - "معرفش الي حصل دا صح ولا لا بس لما جيت مسحت العمليه بتاعت العجز من صفحه المصروفات مظهرش ان فيه مشكله ف صفحه الورديات وظهر ان 50 دي مسدده + عايز لما اضغط عليها توديني لعمليه الي اتسجلت ف المصروفات".
- **الإجراءات المنفذة:**
  1. **إلغاء ارتباط العجز بالمصروف عند الإلغاء (`voidExpense` في `expenses.service.ts`):**
     - عند إلغاء أو حذف أي مصروف (`voidExpense`)، يتم فحص جدول الورديات `cash_sessions`، وإذا كان المصروف مرتبطاً بعجز تسليم وردية (`gap_expense_id = ?`)، يتم فك الارتباط تلقائياً وتصفيره `gap_expense_id = NULL` مع تسجيل تدقيق `CASH_DISCREPANCY` بالإجراء `gap_unlinked_on_expense_void`.
     - دعم البحث المباشر برقم المعرف في `listExpenses`: `(e.description LIKE ? OR e.reference_no LIKE ? OR e.id = ?)`.
  2. **ضمان الحصانة الثنائية في قراءة الورديات (`cash-session.service.ts`):**
     - في استعلام `SESSION_SELECT`، تم إضافة `LEFT JOIN expenses ge ON ge.id = cs.gap_expense_id` واختيار `ge.status AS gap_expense_status`.
     - في دالة رسم البيانات `mapSession`، إذا كان المصروف المرتبط حالته `voided`، يتم إرجاع `gapExpenseId: null` فوراً، مما يضمن ظهور العجز كغير مسدد حتى لو وُجد أي قيد تاريخي.
     - في دالة `resolveInterShiftGap`، تم السماح بإعادة توجيه العجز لمصروف جديد في حال كان المصروف السابق قد تم إلغاؤه (`status != 'active'`).
  3. **إعادة تفعيل جرس التنبيه الرقابي (`notifications.service.ts`):**
     - تم تحديث استعلام عداد `handoverDeficitCount` لربط جدول المصروفات؛ فإذا أُلغي المصروف المرتبط بالعجز، يعود العجز فوراً إلى قائمة التنبيهات غير المسددة ويظهر إشعار فوري في جرس الإشعارات بالهيدر العلوي.
  4. **التنقل المباشر وتظليل المصروف (`cash-page.tsx` + `expenses-page.tsx`):**
     - في صفحة الخزينة والورديات `cash-page.tsx`: تم تحويل شارة `✓ موجه لمصروف` إلى رابط تفاعلي خارجي `<Link to={`/expenses?highlight=${row.session.gapExpenseId}`}>` مع أيقونة انتقال خارجي وتنسيق تفاعلي مميز.
     - في صفحة المصروفات `expenses-page.tsx`: استقبال البارامتر `highlight` أو `id` من الرابط، وتصفير الفلاتر التقييدية تلقائياً والتركيز على هذا المصروف بعينه، مع إظهار شريط توضيحي أعلى الجدول يبين أن هذا المصروف يمثل تسوية عجز تسليم وردية مع زر لإلغاء التصفية، بالإضافة إلى التمرير والتظليل المتوهج للسطر عبر خاصية `highlightRowKey` في `DataTable`.
  5. **الاختبارات والتحقق:**
     - إضافة اختبار متكامل في `tests/finance.test.ts` يغطي دورة حياة العجز الكاملة عند إلغاء المصروف وإعادة توجيهه.
     - اجتياز جميع اختبارات المشروع بنسبة 100%، وخلو الأنواع من أي أخطاء، وتحديث الحزمة التنفيذية `dist-exe/GymGate.exe`.

### TASK-261: إرسال تنبيه واتساب فوري لهاتف المالك عند حدوث عجز تسليم بين الورديات مع إشعار بالواجهة (Done)
- **طلب المالك:**
  - تفعيل تنبيه فوري عبر رسالة واتساب على رقم هاتف المالك في حال فتح وردية نقدية بعجز عن إغلاق الوردية السابقة.
- **الإجراءات المنفذة:**
  1. **إعدادات رقم هاتف المالك لتنبيهات الرقابة والعجز (`settings.service.ts`):**
     - إضافة المفتاح `owner_alert_phone` في `SETTING_KEYS` مع التحقق الصارم من صحة رقم الهاتف أو السماح بالقيمة الفارغة (`allowEmpty: true`).
     - إتاحة حقل تحرير وحفظ الرقم في بطاقة إعدادات الواتساب `WhatsAppSettingsCard` بالواجهة.
  2. **دورة إرسال تنبيه الواتساب الرقابي الفوري (`cash-session.service.ts`):**
     - بناء دالة `sendOwnerHandoverDeficitAlert` و `formatHandoverDeficitAlertMessage`.
     - سلسلة بحث ذكية ومرنة لتحديد هاتف المالك: الإعداد الصريح `owner_alert_phone` ← ثم هاتف حساب المالك النشط من جدول `users` ← ثم هاتف المنشأة `gym_phone`.
     - صياغة رسالة عربية رقابية واضحة ومفصلة تتضمن: اسم المنشأة، الخزينة (الجيم / المتجر)، قيمة العجز بالجنيه، إغلاق الوردية السابقة، اسم كاشير الإغلاق السابق، المبلغ الفعلي المستلم، اسم كاشير الاستلام الحالي، السبب المدون، التوقيت، وتوجيه الإجراء المطلوب مع توقيع GymGate.
     - الإرسال الآلي غير المعطل (fire-and-forget) فور اكتمال معاملة فتح الوردية بحيث لا يؤثر أي انقطاع بالبوابة أو بالإنترنت على سير العمل في الصالة.
  3. **تكامل الإشعارات الرقابية بالواجهة (`notifications.service.ts` + `header.tsx` + `ar.ts`):**
     - إضافة نوع الإشعار `cash_handover_deficit` ضمن جرس الإشعارات في الهيدر العلوي عند وجود ورديات مسجلة بعجز تسليم غير موجه لمصروف.
     - الضغط على الإشعار ينقل فوراً إلى صفحة الخزينة `/treasury` لتسوية العجز أو تبريره.
     - إزالة الإشعار فور توجيه العجز كمصروف.
  4. **التحقق والاختبارات:**
     - إضافة اختبارات شاملة في `tests/finance.test.ts` لتغطية صياغة الرسالة، وسلسلة استرجاع هاتف المالك، والإرسال التجريبي، وظهور الإشعار واختفائه بعد التسوية.
     - اجتياز جميع اختبارات المشروع بنسبة 100% (`894/894` خضراء).
     - بناء الحزمة التنفيذية `dist-exe/GymGate.exe` وتحديثها بالكامل.

### TASK-260: إزالة قسم جدول مواعيد عمل المدرب الأسبوعية وتسهيل إدارة المدربين (Done)
- **طلب المالك:**
  - "شيل الجزء دا جدول مواعيد عمل المدرب الأسبوعية".
- **الإجراءات المنفذة:**
  1. **حذف محرر جدول مواعيد العمل الأسبوعية من نافذة إضافة وتعديل المدرب (`TrainerFormModal`):**
     - إزالة الكتلة البرمجية الكاملة الخاصة بـ «جدول مواعيد عمل المدرب الأسبوعية» ومتحكمات الأيام وساعات الحضور والانصراف وزر التعميم، مما جعل النافذة مدمجة وواضحة تركز على بيانات المدرب وتخصصه وأتعابه ونسبته وملاحظاته.
     - تنظيف الحالات غير المستخدمة وتعيين العرض المريح `max-w-xl`.
  2. **تحسين بطاقات وجدول المدربين (`TrainersTab`):**
     - إخفاء شارة التواجد «غير محدد» وشريط «مواعيد العمل: لم يتم تحديد جدول بعد» عندما لا يكون للمدرب جدول عمل أسبوعي مسجل، لعرض البطاقة بشكل أنيق ونظيف.
     - في الجدول، عرض خط فاصل `—` عند غياب الجدول دون إظهار نصوص مربكة.
  3. **التحقق:**
     - اجتياز جميع اختبارات المشروع بنسبة 100% (`893/893` خضراء).
     - اجتياز فحوصات الأنواع الصارمة للواجهة والخادم.
     - بناء الحزمة التنفيذية `dist-exe/GymGate.exe` وتحديثها بنجاح.

### TASK-259: إزالة حضور وانصراف المدربين وأحزمة الأكاديميات + توسيع نافذة الباقات + تتبع وتوجيه عجز الورديات (Done)
- **طلب المالك:**
  - "هنشيل حضور وانصراف المدربين و أحزمة وترقيات الأكاديميات وهنظبط صفحه إضافة باقة لان هي بتبقى صغيره ففيه حاجات مش بتبان متناسق وبرضو ف الجزء الخاص فتح الورديه انا المفروض فتحت ورديه وقفلتها على 500 جنيه ف لما جيت افتح ورديه تانيه ب 450 مظهرش ان فيه مشكله اساسا مع ان المفروض يظهر مشكله ان فيه عجز غير مفهوم بين الورديتين مثلا ينبهني ويفضل مسجل ب اي طريقه العجز دا ويبقى ظاهر زي زرار اوضح بيها العجز دا راح فين ويظهر من المصروفات عادي ف تحت مسمى عجز اقدر احدده من الفلتر وعموما افحص نظام الدرج دا بالكامل وف الاخر بعد ما تتاكد ان Exe اتبنى ف اقفل الكمبيوتر بعد التاسكات دي".
- **الإجراءات المنفذة:**
  1. **إزالة حضور وانصراف المدربين:**
     - حذف رابط `/trainer-attendance` من القائمة الجانبية `NAV_ROUTES` وأيقونات الشريط الجانبي.
     - تحويل المسار القديم في `routes/index.tsx` تلقائياً عبر `<Navigate to="/classes?tab=trainers" replace />` إلى تبويب المدربين في صفحة الأكاديميات منعاً لأي كسر للروابط القديمة.
  2. **إزالة أحزمة وترقيات الأكاديميات:**
     - حذف تبويب "أحزمة وترقيات الأكاديميات" (`belts`) ومكونه من صفحة الأكاديميات `src/pages/classes-page.tsx`.
     - بقاء الأكاديميات على 4 تبويبات واضحة ومركزة: المدربون ومستحقاتهم، جدول المواعيد، سجل الحضور، والتقارير المالية والأرباح.
  3. **توسيع وتنسيق نافذة إضافة وتعديل الباقات (`PlanFormModal`):**
     - زيادة عرض النافذة إلى `max-w-2xl sm:max-w-3xl` مع توزيع متناسق ومريح للعين.
     - تنسيق شبكي ثنائي الأعمدة للبيانات الأساسية وتجميع إعدادات الأكاديميات في بطاقات احترافية واسعة تمنع التكدس وتنسق المدرب والسعة والتوقيتات الأسبوعية بشكل مريح ومثالي.
  4. **الهجرة التراكمية v65 لقاعدة البيانات (`src/db/migrations.ts`):**
     - إضافة حقول تتبع التسليم بين الورديات لجدول `cash_sessions`: `previous_session_id`, `previous_closing_minor`, `inter_shift_gap_minor`, `gap_reason`, `gap_expense_id`.
     - إنشاء تصنيف المصروفات القياسي `cat-cash-shortage` ("عجز ونواقص الخزينة").
  5. **فحص وميكنة نظام درج النقدية وتسليم الورديات في الخادم (`cash-session.service.ts`):**
     - رصد آلي عند فتح الوردية لمقارنة رصيد الافتتاح برصيد الإغلاق الفعلي للوردية السابقة.
     - تسجيل العجز بين الورديات وتوثيقه بسجل تدقيق `CASH_DISCREPANCY`.
     - توفير دالة `resolveInterShiftGap` لتوجيه وتبرير العجز وتسجيله كمصروف رسمي تحت تصنيف "عجز ونواقص الخزينة" مع قيد مالي بدفتر الأستاذ `financial_ledger` مؤرخ بوقت ما قبل بدء الوردية الجديدة منعاً للتأثير المزدوج على رصيد الإغلاق المتوقع للوردية الحالية.
  6. **تطوير واجهة الخزينة (`src/pages/cash-page.tsx`):**
     - إضافة بانر رصيد الإغلاق السابق مع زر مساعدة "استلام نفس رصيد الإغلاق السابق".
     - تنبيه فوري أحمر عند إدخال رصيد افتتاح أقل من رصيد الإغلاق السابق وحقل إلزامي لبيان سبب الفارق المبدئي.
     - إظهار عمودين جديدين في جدول الورديات: "رصيد الافتتاح" و"تسليم الوردية السابقة".
     - بطاقة وشارة توضيحية للعجز مع زر مباشر «توجيه العجز لمصروف» يفتح نافذة تبرير وتوجيه العجز لمصروف رسمي يمكن فلترته وتتبعه من شاشة المصروفات.
  7. **التحقق:**
     - اجتياز جميع الاختبارات: `893/893` بنسبة 100% خضراء.
     - اجتياز فحوصات الأنواع الصارمة للواجهة والخادم.
     - إنتاج الحزمة التنفيذية `dist-exe/GymGate.exe` والتأكد من عدم وجود أي ملفات `.bat` أو ملفات `.exe` أخرى.

### TASK-258: إعادة هيكلة منظومة الأكاديميات وتوحيد إعداد الباقات والمدربين وصرف المرتبات (Done)
- **طلب المالك:**
  - "بص عايز ف قسم الاكاديميات تشيل إنشاء حصة تدريبية وباقة مواعيد متكاملة، وهنضيف التفاصيل دي ف خانه الباقات ف قسم الاشتراك والباقات لما اختر باقه أكاديمية وحصص (Academy) يظهرلي كل التفاصيل العاديه الي ممكن تتكتب ف انشاء الباقه منغير تعقيد يعني مثلا هنزود جزء المواعيد وغيره والتعديل هيبقى من نفس المكان برضو، وف قسم الاكاديميات والمدربين هيبقى فيه صفحه للمدربين علشان اربطهم ب الباقه الي هعملها وصفحه تانيه فيها جدول المواعيد وصفحه فيها الجزء الخاص بالسجل والسيستم والمال والكلام دا كلو للقسم الاكاديميه والي اكيد ارباحه هتتضاف ف باقي السيستم وبرضو مرتبات المدربين هتتخصم كا مرتبات عادي".
- **الإجراءات المنفذة:**
  1. **إلغاء معالج الإنشاء القديم المعقد من الأكاديميات:** حذف `ClassFormModal` ("إنشاء حصة تدريبية وباقة مواعيد متكاملة") بالكامل (أكثر من 710 أسطر من الكود المكرر)، وتوحيد إدارة وإنشاء وتعديل الأكاديميات عبر `PlanFormModal`.
  2. **دمج مواعيد وتفاصيل الأكاديميات في باقات الاشتراكات:** عند اختيار تصنيف `أكاديمية وحصص (Academy)` في `PlanFormModal`، تظهر حقول اختيار المدرب المسؤول، والسعة الاستيعابية، وتحديد الأيام الأسبوعية وساعات التدريب (مع أداة التطبيق الموحد للتوقيت)، وعند الحفظ يتم تلقائياً مزامنة سجل الحصة في `classes` وتوليد الحصص المجدولة مسبقاً للـ 4 أسابيع القادمة.
  3. **إعادة هيكلة مركز الأكاديميات (`/#/classes`) إلى 4 تبويبات مخصصة رئيسية:**
     - **المدربون ومستحقاتهم (`trainers`):** عرض المدربين، والأكاديميات المقترنة بهم كقراءة فقط، وزر بارز **«صرف مرتب»** لإدخال المبلغ والنوع (شهري / بالحصة / سبب آخر) والملاحظات.
     - **جدول المواعيد الأسبوعي (`schedule`):** تقويم أسبوعي وجدول يومي لجلسات الأكاديميات.
     - **سجل الحضور والكشوفات (`classes`):** كشف حضور المشتركين في الأكاديمية والتحضير الفوري واستهلاك الحصص.
     - **التقارير المالية والأرباح (`profits`):** إيرادات الأكاديميات ومستحقات المدربين وصافي الأرباح.
     - بالإضافة إلى تبويب "أحزمة وترقيات الأكاديميات" (`belts`).
  4. **صرف مرتبات ومستحقات المدربين رسمياً في مصروفات وخزينة النظام:**
     - ربط دالة `recordTrainerPayout` ببند المصروفات القياسي `cat-salaries` (مرتبات) وقيد رسمي بدفتر الأستاذ `financial_ledger` ليتم خصمها واحتسابها من ضمن مرتبات ومصروفات النظام العامة وإغلاقات الخزينة وقوائم الدخل.
  5. **ربط وتعديل الباقات من بطاقات الحصص وقائمة المدربين:**
     - إمكانية فتح `PlanFormModal` لتعديل الأكاديمية ومواعيدها وسعرها ومدربها مباشرة من زر "تعديل" في كروت الحصص أو عند تعيين أكاديمية لمدرب من قائمة المدربين.
  6. **الحفاظ التام على سجلات الحضور السابقة وعدم إتلاف أي بيانات تاريخية.**
- **التحقق:**
  - `npm test`: اجتياز جميع الاختبارات (892/892 بنسبة 100% خضراء).
  - `npm run typecheck` و `npm run typecheck:server`: صفر أخطاء (0 errors).
  - `npm run sync:docs`: توثيق محدث ومتطابق.
  - `npm run build:exe`: تجميع وإنتاج `dist-exe/GymGate.exe` بنجاح تام.

### TASK-257: إزالة زر «واتساب مباشر» وتوحيد إرسال الإيصالات والعقود آلياً عبر البوابة (Done)
- **طلب المالك:**
  - "شيل زرار واتساب مباشر" (مع صورة مرفقة توضح جدول إيصالات سداد العضو `/#/members/<id>` وأزرار: تحميل الإيصال | طباعة الإيصال | واتساب مباشر | إرسال آلي).
- **الإجراءات المنفذة:**
  1. حذف زر "واتساب مباشر" بالكامل من جدول مدفوعات العضو `src/components/finance/receipt-actions.tsx`.
  2. إعادة تسمية زر الإرسال المتبقي إلى التسمية القياسية الموحدة `t("pdf.receiptSend")` ("إرسال الإيصال واتساب") بدلاً من "إرسال آلي".
  3. منع فتح روابط `wa.me` ونوافذ التبويب الخارجية في المتصفح تلقائياً عند فشل الإرسال بالخلفية، والاكتفاء بإشعار تنبيه واضح.
  4. حذف زر "واتساب مباشر" وروابط التبويب الخارجية من شريط إجراءات إيصالات المتجر `src/components/store/store-receipt-actions.tsx`.
  5. حذف زر "واتساب مباشر" من شريط إجراءات عقود الاشتراكات `src/components/subscriptions/subscription-contract-actions.tsx` واستعادة التسمية `t("subs.contractSend")`.
  6. حذف زر "واتساب مباشر" والروابط المباشرة من نافذة تسليم بطاقات العضوية `src/components/cards/card-qr-delivery-modal.tsx`.
  7. حذف زر "واتساب مباشر" من نافذة تنبيهات تجديد الاشتراكات `src/components/subscriptions/renewal-alerts-modal.tsx`.
  8. تنظيف بانر واجهة ربط الواتساب `src/components/settings/whatsapp-pair-modal.tsx`.
- **التحقق:**
  - `npm test`: اجتياز جميع الاختبارات (891/891 بنسبة 100% خضراء).
  - `npm run typecheck` و `npm run typecheck:server`: صفر أخطاء (0 errors).
  - `npm run sync:docs`: توثيق محدث ومتطابق.
  - `npm run build:exe`: تجميع وإنتاج `dist-exe/GymGate.exe` بنجاح تام.

### TASK-256: حماية دائمة واستقرار جلسة واتساب ومنع الخروج التلقائي (Done)
- **المشكلة المبلغة من المالك:**
  - "ربط واتس اب بيخرج كل شويه وانا كل الي طلبته انه يخرج لما اخرجه انا بنفسي"
  - جلسة واتساب كانت تنفصل تلقائياً وتطلب إعادة مسح رمز الـ QR كل فترة بدلاً من البقاء مقترنة بشكل دائم، مع رغبة المالك الصارمة في أن يكون الخروج يدوي فقط وحصراً عند الضغط على زر "فصل الحساب".
- **الأسباب الجذرية المعالجة:**
  1. **الحذف التلقائي العنيف للاعتمادات (`fs.rmSync(authDir)`) في `wa-session.js`:**
     - عند انقطاع الاتصال المؤقت بشبكة الإنترنت أو حدوث رمز إغلاق عابر من خوادم واتساب (مثل 401 أو 408 أو 428 أو 515 أو 440)، كان الكود يعتبر كود 401 بمثابة تسجيل خروج دائم ويقوم فوراً بحذف مجلد `baileys_auth` بالكامل من القرص الصلب، مما يؤدي لمسح مفاتيح الجلسة وفقدان الحساب تماماً وإجبار المستخدم على مسح QR جديد.
  2. **حلقة تضارب إعادة الاتصال (Conflict Loop - Code 440):**
     - عند فحص `/health` أو `/pair` بينما السوكت قيد المصافحة والاتصال، كانت الدالة `ensureBrowser()` تهدم السوكت الحالي وتنشئ سوكتاً جديداً فوراً، مما يتسبب في تضارب وتكرار طلبات الاتصال مع خوادم واتساب فتغلق الاتصال برمز 440 (Session Replaced).
  3. **عدم بدء الاتصال التلقائي عند إقلاع البوابة:**
     - في `whatsapp-gateway/index.js` لم يكن يتم تشغيل الاتصال تلقائياً عند بدء التشغيل إذا كانت بيانات الاعتماد موجودة بالفعل، فكانت الواجهة تظهر الحساب كـ "غير مربوط" حتى يتم طلب إرسال رسالة أو النقر يدوياً.
- **الحلول المنفذة:**
  1. **منع الحذف التلقائي للاعتمادات نهائياً:**
     - إلغاء أي حذف لملفات `baileys_auth` عند انقطاع الاتصال في حدث `connection.update`. أصبحت الدالة الوحيدة المخولة بحذف بيانات الاعتماد من القرص الصلب هي `disconnect()` والتي تستدعى حصراً ويدوياً عند ضغط المستخدم على زر "فصل الحساب" في الواجهة.
  2. **اعتماد `hasSavedCredentials()` كمصدر وحيد لحالة الاقتران الدائم:**
     - فحص ملف `creds.json` والتأكد من وجود `registered: true` أو `me.id`، مما يضمن أن الحساب يظل مقترناً ومعترفاً به (`paired: true`) حتى عند انقطاع الإنترنت أو أثناء إعادة الاتصال.
  3. **حماية السوكت من الهدم المتكرر أثناء الاتصال (`isSocketActive`):**
     - تمكين السوكت من إتمام المصافحة بسلام وانتظار اكتمال الاتصال بدلاً من هدمه فورياً عند ورود طلبات فحص متزامنة.
  4. **إعادة الاتصال التلقائي مع Backoff ذكي:**
     - جدولة إعادة الاتصال التلقائي بفواصل مدروسة حسب كود الانقطاع (1.5 ثانية لكود 515، ثانيتان لكود 408، 8 ثوان لكود 440، 5 ثوان لكود 401) مع تصاعد تدريجي.
  5. **الاتصال التلقائي عند إقلاع البوابة:**
     - عند بدء تشغيل `whatsapp-gateway`، إذا تم رصد اعتمادات محفوظة مسبقاً، يبدأ الاتصال في الخلفية فوراً تلقائياً.
  6. **جناح اختبارات مخصص `tests/gateway-session.test.ts`:**
     - إضافة 6 اختبارات شاملة تغطي دقة `hasSavedCredentials`، ثبات الاقتران، منع إظهار QR عند وجود الجلسة، والتحقق من أن `disconnect()` اليدوي فقط هو من يحذف الملفات.
- **التحقق:**
  - اجتياز جميع اختبارات المشروع بنسبة 100% (`891/891` اختباراً عبر 89 ملف اختبار).
  - اجتياز فحوصات الأنواع للواجهة والخادم بنجاح تام (0 أخطاء).
  - بناء الحزمة التنفيذية `dist-exe/GymGate.exe` بنجاح واحتوائها على البوابة المحدثة.


### TASK-255: تنظيف مجلد dist-exe وتخصيص البناء لإنتاج GymGate.exe فقط ومنع ملفات bat و exe الإضافية (Done)
- **المطالب المنفذة:**
  1. حذف كافة ملفات الدفعات `.bat` وملفات `.exe` الإضافية (`GymSystem.exe`, `GymGate-Branch2.exe`, `GymSystem-Branch2.exe`, `Start-Branch1.bat`, `Start-Branch2.bat`, وغيرها) من مجلد `dist-exe`.
  2. تعديل سكربت البناء `scripts/build-exe.mjs` لإلغاء توليد ملفات الدفعات `.bat` وإلغاء نسخ ملفات `.exe` البديلة، مع إضافة دالة تنظيف تلقائي `cleanupExtraArtifacts()` تضمن حذف أي ملفات `.bat` أو `.exe` أخرى وتترك فقط `GymGate.exe`.
  3. تحديث `scripts/installer.iss` ليعتمد على `GymGate.exe` فقط كملف تنفيذي أساسي.
- **التحقق:**
  - تم فحص مجلد `dist-exe` والتأكد من خلوه تماماً من أي ملفات `.bat` أو ملفات `.exe` أخرى غير `GymGate.exe`.
  - تشغيل `npm run build:exe` والتحقق من أنه ينتج حصراً `dist-exe/GymGate.exe`.

### TASK-254: توحيد ديون الاشتراكات ومعالجة الدفعات المقسّطة في شاشة الديون والمستحقات (Done)
- **المشكلة المبلغة من المالك:**
  - عند عمل اشتراك شهر بـ 500 جنيه وسداده على ثلاث دفعات (250 ثم 200 ثم 50 بإجمالي 500 ج)، ظهر في صفحة الديون المركزية `/#/debts` 3 ديون منفصلة لنفس الاشتراك (بمتبقي 450 + 300 + 250 بإجمالي وهمي 1,000.00 جنيه) على الرغم من أن الاشتراك مسدد بالكامل 100%!
- **الأسباب الجذرية المعالجة:**
  1. استعلام `listMemberDebts` في `src/core/services/debts.service.ts` كان يستعلم جدول المدفوعات `payments WHERE remaining_amount_minor > 0` بشكل مباشر لكل إيصال دفع، بدلاً من تجميع مدفوعات الاشتراك ومقارنتها بسعر الاشتراك الفعلي (`price - sum(paid) - sum(discount)`).
  2. في نافذة سداد دفعة `PaymentFormModal`: كان يتم تعيين القيمة الافتراضية لحقل المبلغ الأساسي `baseMajor` بقيمة سعر الاشتراك الكلي `sub.priceMinor / 100` بدلاً من المتبقي الفعلي `sub.remainingMinor / 100`، مما كان يؤدي لإنشاء إيصالات فرعية بمتبقي مكرر.
  3. دالة `payMemberDebt` لسداد ديون الاشتراكات كانت تعدل سطر دفع عشوائي بدلاً من تسجيل إيصال دفع رسمي في `payments` وقيد في دفتر الأستاذ المالي `financial_ledger`.
- **الحلول المنفذة:**
  1. **تجميع ديون الاشتراكات وفق الاشتراك (`member_subscriptions` مع CTE `sub_paid`):**
     - إعادة كتابة استعلام ديون الاشتراكات في `debts.service.ts` ليعتمد على `member_subscriptions` مجمعة مع مدفوعات الاشتراك الفعلية بعد خصم المبالغ المستردة (`paid_amount_minor - refunded_amount_minor`).
     - احتساب المتبقي على الاشتراك كـ `price_minor - total_paid_minor - total_discount_minor`.
     - فلترة الاشتراكات غير الملغاة فقط التي لها متبقي أكبر من الصفر (`remaining_minor > 0`).
     - الاشتراكات المسددة بالكامل تظهر فوراً بمتبقي 0 وتختفي تلقائياً من قائمة الديون المركزية دون أي تدخل يدوي أو تعديلات إتلافية.
     - تطبيق عزل الأقسام `departmentScopeCondition` لضمان أمان صلاحيات الرجال والسيدات.
  2. **تصحيح القيمة الافتراضية في `PaymentFormModal` (`src/components/finance/payment-form-modal.tsx`):**
     - عند فتح نافذة السداد لاشتراك قائم، يتم تعيين `baseMajor` و `paidMajor` بالمتبقي الفعلي للاشتراك `sub.remainingMinor > 0 ? sub.remainingMinor : sub.priceMinor`.
  3. **تسجيل سداد دين الاشتراك السليم عبر `payMemberDebt`:**
     - التحقق الدقيق من رصيد الاشتراك المتبقي ومنع التجاوز `errors.overpayDebt` ومنع السداد لاشتراك مسدد بالكامل `errors.finance.subscriptionFullyPaid`.
     - إنشاء إيصال سداد رسمي في جدول `payments` وقيد مالي في `financial_ledger` بحساب الدفعة المسددة.
     - دعم تسوية ديون المتجر الآجلة مع إدراجها في `store_debt_payments` وربطها بخزينة المتجر `box: 'store'` مع الاحتفاظ ببادئة المعرّف `d.id`.
  4. **إنشاء جناح اختبارات شامل لوحدة الديون (`tests/debts.test.ts`):**
     - تغطية سيناريو المالك بالكامل (اشتراك 500 ج مدفوع على 3 دفعات: 250 ثم 200 ثم 50 واختفاء الدين بالكامل).
     - تغطية السداد عبر `payMemberDebt`، والتحقق من قيود الدفتر المالي ومنع السداد الزائد.
     - تغطية سداد ديون المتجر، وفلاتر البحث والنوع والحالة، وعزل الأقسام للديون.
- **التحقق:**
  - `npm test`: اجتياز جميع الاختبارات بنسبة 100% (885/885 اختباراً عبر 88 جناح اختبار).
  - `npm run typecheck` و `npm run typecheck:server`: خالية من أي أخطاء (0 errors).
  - `npm run sync:docs`: مطابقة تامة للإحصائيات والتوثيق.
  - `npm run build:exe`: بناء الحزمة التنفيذية `dist-exe/GymSystem.exe` و `dist-exe/GymGate.exe` بنجاح.

### TASK-253: زر «حفظ وإرسال» للأعضاء الجدد وتوحيد رسالة الترحيب بـ QR ورابط الحساب وهوية المطور (Done)
- **المطالب المنفذة:**
  1. **زر «حفظ وإرسال واتساب» عند إنشاء عضو جديد فقط (`MemberFormModal`):**
     - إضافة زر بلون زمردي مخصص `حفظ وإرسال واتساب` بجوار زر الحفظ الأساسي في `src/components/members/member-form-modal.tsx`، مع تقييد ظهوره فقط عند إنشاء عضو جديد (`!member`)، وإخفائه تماماً عند تعديل بيانات عضو حالي.
     - التحقق التلقائي من كتابة رقم الهاتف مع إظهار إشعار فوري لطيف في حال الضغط بدون إدخال رقم.
     - عند الحفظ مع خيار الإرسال، يتم استدعاء `api.messages.sendWelcomeMessage` في الخلفية، وإظهار إشعار نجاح فوري للموظف.
     - في حال عدم تشغيل أو اتصال بوابة الواتساب المحلية، يتم الانتقال السلس التلقائي لفتح محادثة واتساب المباشرة (`wa.me`) مع النص الترحيبي ورابط الحساب الموحد.
  2. **توحيد رسالة الترحيب لتشمل صورة رمز الاستجابة السريعة QR ورابط الحساب وهوية المطور:**
     - في `src/core/services/messages.service.ts`: تحديث دالة `sendWelcomeMessage` لجلب باركود البطاقة (الافتراضية أو المخصصة)، وتوليد صورة بطاقة الـ QR (Base64 PNG) وإرسالها كملف وسائط مدمج مع الرسالة عبر الواتساب.
     - تضمين رابط الحساب الشخصي والكارنيه الإلكتروني للمشترك (`getMemberPortalUrl`) تلقائياً في نص الرسالة.
     - تضمين السطر الثابت لهوية المطور `DEVELOPER_CREDIT_LINE` في ذيل الرسالة تلقائياً.
     - توسيع أذونات الإرسال في `sendWelcomeMessage` و `sendMessage(welcome)` و `getMemberPortalUrl` لتشمل صلاحيات إضافة الأعضاء `members.create` وإرسال البطاقات `cards.send`.
     - في `src/pages/messages-page.tsx`: إضافة وسم `{رابط البوابة}` ضمن قائمة المتغيرات الذكية المتاحة للنسخ لتسهيل استخدامه في قوالب الرسائل.
     - تحديث القالب الافتراضي لرسالة الترحيب `DEFAULT_WELCOME_TEMPLATE` في `src/core/services/settings.service.ts`.
- **التحقق:**
  - `npm test`: اجتياز جميع الاختبارات بنسبة 100% (880/880 اختباراً عبر 87 جناح اختبار).
  - `npm run typecheck` و `npm run typecheck:server`: خالية من أي أخطاء (0 errors).
  - `npm run sync:docs`: مطابقة تامة للإحصائيات والتوثيق.
  - `npm run build:exe`: إنتاج الحزمة التنفيذية `dist-exe/GymGate.exe` و `dist-exe/GymSystem.exe` بنجاح.

### TASK-252: إتاحة إلغاء ربط حساب الواتساب وإرسال إيصالات الاشتراكات تلقائياً في الخلفية (Done)
- **المطالب المنفذة:**
  1. **إلغاء ربط حساب الواتساب المتصل (Unpair / Disconnect WhatsApp Account):**
     - إضافة دالة `disconnect()` في `whatsapp-gateway/wa-session.js` تقوم بإلغاء تسجيل الدخول الرسمي من خوادم واتساب عبر `sock.logout()`، تنظيف مؤقتات إعادة الاتصال، حذف ملفات الجلسة والاعتماد المخزنة على القرص (`baileys_auth` و `messages_cache.json` و `lid_mappings.json`)، وتفريغ خرائط الذاكرة وإعادة تعيين حالة الاقتران للسماح بمسح رمز QR جديد.
     - إضافة مسار `POST /disconnect` (وبدائله `/logout`, `/unpair`) في خادم البوابة `whatsapp-gateway/http.js`.
     - إضافة نقطة نهاية محمية في الباك اند `POST /api/system/gateway/disconnect` في `server/index.ts`.
     - إضافة دوال `api.gateway.disconnect(url)` و `api.system.disconnectWhatsApp()` في `src/api/index.ts`.
     - إضافة أزرار وتأكيدات «فصل / إلغاء ربط الحساب» في نافذة الاقتران `WhatsAppPairModal`، وبطاقة إعدادات الواتساب `WhatsAppSettingsCard`، وشريط حالة الواتساب في صفحة الرسائل `MessagesPage`.
  2. **إرسال رسائل الاشتراكات والإيصالات تلقائياً في الخلفية بدلاً من فتح رابط خارجي:**
     - تحديث إذن `sendMessage` و `sendPaymentMessage` في `src/core/services/messages.service.ts` ليسمح لمسؤولي الاستقبال وموظفي الاشتراكات والمدفوعات (`subscriptions.create`, `payments.create`) بإرسال إيصالات السداد والاشتراكات.
     - تعديل شاشات الاشتراك وتجديد العضويات وتسجيل المدفوعات (`subscription-form-modal.tsx`, `renew-modal.tsx`, `record-payment-modal.tsx`, `payment-form-modal.tsx`) بحيث تقوم عند الضغط على «حفظ وإرسال» بالإرسال التلقائي المباشر عبر البوابة في الخلفية (`api.messages.send`)، مع إظهار إشعار نجاح فوري دون فتح أي نوافذ أو روابط في المتصفح. وفي حالة عدم اتصال البوابة فقط، يتم الانتقال التلقائي البديل لفتح الرابط المباشر مع توضيح السبب.
- **التحقق:**
  - `npm test`: اجتياز جميع الاختبارات بنسبة 100% (880/880 اختباراً عبر 87 جناح اختبار).
  - `npm run typecheck` و `npm run typecheck:server`: خالية من أي أخطاء (0 errors).
  - `npm run build:exe`: بناء الحزمة التنفيذية `dist-exe/GymSystem.exe` و `dist-exe/GymGate.exe` بنجاح.

### TASK-251: تجهيز سكربت الأتمتة لتسجيل فيديو استعراضي للسيستم بدقة 1080p وتوقيتات مبرمجة (Done)
- **المطلب الأساسي:** «ماشي خليك ف الاولى عايزك تظبط الموضوع دا بس متشغلش السكريبت جهزه بس».
- **التنفيذ:**
  1. إنشاء سكربت الأتمتة الشامل `scripts/record-demo.mjs` باستخدام Playwright:
     - تسجيل شاشة عالي الدقة Full HD 1080p بمعدل إطارات سلس ومحاكاة واقعية لحركة الماوس البشري والكتابة حرفاً بحرف.
     - مصفوفة توقيتات قابلة للتعديل (`DEMO_CONFIG.timings`) لكل مشهد لتتوافق بالمللي ثانية مع تعليق الصوت الناتج بالذكاء الاصطناعي.
     - استعراض شامل لجميع وظائف النظام: الدخول، لوحة المؤشرات، شاشة الاستقبال والتذكرة اليومية مع العد التنازلي التفاعلي المباشر، المشتركون، ومحاكي الهاتف الذكي في واتساب (إرسال تحية، استعراض الباقات 4، الكارنيه الرقمي 5، وطلب التحدث مع الاستقبال 0، مع رنين جرس الإشعار الأحمر اللحظي والنقر عليه)، وأخيراً الخزينة.
  2. إنشاء مشغّل ويندوز فوري بنقرة واحدة `scripts/record-demo.bat`.
  3. إضافة أمر التشغيل `"record:demo": "node scripts/record-demo.mjs"` في `package.json`.
  4. حفظ الفيديو المسجل تلقائياً في مجلد `recordings/` مع تقديم أمر FFmpeg الجاهز لدمج الفيديو مع الصوت.
- **ملاحظة الأمان:** تم تجهيز كافة الملفات دون تشغيل السكربت احتراماً لطلب المالك، ليكون جاهزاً للتشغيل في أي وقت.

### TASK-250: التحديث اللحظي التلقائي للإشعارات والانتقال المباشر لطلبات المحادثة (Option 0) (Done)

### TASK-250: التحديث اللحظي التلقائي للإشعارات والانتقال المباشر لطلبات المحادثة (Option 0) (Done)
- **المطالب المنفذة:**
  1. **التحديث اللحظي للإشعارات دون الحاجة لعمل Reload:**
     - تقليل فترة الفحص الدوري `RELOAD_INTERVAL_MS` في `src/components/layout/header.tsx` من 60 ثانية إلى 5 ثوانٍ فقط (`5_000` ms) — مع سرعة استعلام SQLite الفائقة محلياً (<1ms)، مما يضمن وصول التنبيهات في الخلفية خلال ثوانٍ معدودة.
     - إضافة استماع لحدث رجوع التركيز للنافذة (`window.focus`) لطلب فحص الإشعارات فور العودة للبرنامج.
     - إضافة استماع لحدث مخصص `reload-notifications` لإعادة الفحص وتحديث العدادات فور حل أو إتمام أي طلب محادثة.
  2. **الربط العميق (Deep-Linking) المباشر لقسم طلبات المحادثة عند النقر على الإشعار:**
     - في `src/components/layout/header.tsx`: تحديث رابط الإشعار ليوجه مباشرة إلى `/messages?tab=bot&section=handovers`.
     - في `src/pages/messages-page.tsx`: ربط التبويب النشط `activeTab` بمحددات الـ URL (`useSearchParams`) بحيث يتم فتح تبويب البوت فوراً وتمرير `section=handovers` لمكون إدارة البوت.
     - في `src/components/messages/whatsapp-bot-manager-tab.tsx`: دعم خاصية `initialSection` وقراءة `section` من الرابط، والانتقال الفوري لقسم «طلبات المحادثة وتحويل المشتركين للاستقبال (Option 0)» وتحديث قائمة الطلبات المعلقة فوراً، مع إرسال حدث `reload-notifications` عند النقر على إتمام الطلب لتحديث عداد الجرس مباشرة.
- **التحقق:**
  - `npm run typecheck` و `npm run typecheck:server` خالية من الأخطاء (0 errors).
  - اجتياز جميع اختبارات النظام بنسبة 100% (879/879 اختبار عبر 87 جناح اختبار).
  - بناء النسخة التنفيذية `npm run build:exe` بنجاح وإنتاج `dist-exe/GymGate.exe`.

### TASK-249: حل مشكلات التذكرة اليومية، اسم الجيم في الرسائل، وتنبيهات طلب المحادثة (0) في بوت الواتساب (Done)
- **المطالب المنفذة:**
  1. **ظهور الزائر في المتواجدين حالياً والعد التنازلي للتذكرة اليومية (Day Pass):**
     - عند قطع تذكرة يومية لزائر (`clientType === 'guest'`) مع تسجيل الحضور، يتم إنشاء أو ربط سجل العضو الزائر في جدول `members` وتوليد بطاقة كود افتراضية، مما يسمح بإدراج سجل الحضور في جدول `attendance` بشكل سليم دون انتهاك قيود المفاتيح الأجنبية.
     - تعديل استعلام `listLiveOccupants` في `src/core/services/attendance.service.ts` ليعتمد `COALESCE(p.name, a.notes, 'حصة يومية') AS plan_name`، فيظهر المشترك الزائر فوراً في شاشة «المتواجدون الآن بالصالة» ويبدأ مؤقت العد التنازلي مع بيان نوع الحصة واسمها.
  2. **تحويل وسم `{اسم الجيم}` في نوافذ الإرسال:**
     - في `src/core/whatsapp.ts`: تحديث `fillMessagePlaceholders` ليدعم `{اسم الجيم}`، `{اسم_الجيم}`، `{gym_name}`، `{اسم الصالة}` مع قيمة بديلة ذكية ("الجيم") عند عدم التمرير.
     - في `src/pages/messages-page.tsx`: تحميل اسم الجيم الفعلي من `api.settings.readAll()` وتمريره في دالة `handleOpenCompose` والإرسال الجماعي `handleBatchSend`.
  3. **تنبيه وإشعار الاستقبال عند ضغط العميل على الخيار 0 في بوت الواتساب:**
     - إضافة جدول `whatsapp_bot_handovers` عبر الترحيل `v64`.
     - عند إرسال العميل `0` أو طلب موظف/استقبال، يتم تسجيل طلب محادثة معلق (`pending`) في قاعدة البيانات مع كتم البوت له لمدة ساعتين.
     - إضافة نوع الإشعار `bot_handover` في `src/core/services/notifications.service.ts` ليظهر في جرس الإشعارات برتبة `danger` مع تشغيل نغمة تنبيه ثنائية أنيقة (`playAlertChime`) وعرض توست تنبيه فوري بالاستقبال.
     - إضافة تبويب وقسم كامل لـ «طلبات المحادثة والمساعدة (0)» في `src/components/messages/whatsapp-bot-manager-tab.tsx` مع زر فتح الدردشة المباشرة بواتساب وزر تحديد كمكتمل/تم الرد.
- **التحقق:**
  - إضافة جناح اختبارات شامل `tests/bot-handover-and-daypass.test.ts` (3/3 ناجح).
  - اجتياز كافة اختبارات النظام بنسبة 100% (879/879 اختبار عبر 87 جناح اختبار).
  - نجاح بناء النسخة التنفيذية `npm run build:exe` وتحديث وثائق المشروع `npm run sync:docs`.

### TASK-248: لوحة تحكم كاملة ببوت الواتساب والقائمة التفاعلية والردود المخصصة مع محاكي هاتف مباشر (Done)
- **المطلب الأساسي:** «ابدء ف جزء البوت دا وحط ليا صفحه اتحكم فيه من حيث القائمه والرساله الاساسيه والرسال التي سيرد بيها على حسب كل رقم».
- **التنفيذ والتطوير المنجز:**
  1. **قاعدة البيانات والإعدادات (Settings Persistence):**
     - إضافة مفاتيح القوالب إلى `SETTING_KEYS` و `SPECS` في `src/core/services/settings.service.ts`:
       * `whatsappBotMenuTemplate` (الرسالة الترحيبية والقائمة الرئيسية).
       * `whatsappBotOption0Template` (خيار 0: التحويل للاستقبال وكتم البوت).
       * `whatsappBotOption1Template` (خيار 1: بيانات الاشتراك ورابط البوابة).
       * `whatsappBotOption2Template` (خيار 2: نسبة الإشغال المباشرة).
       * `whatsappBotOption3Template` (خيار 3: مواعيد وساعات العمل).
       * `whatsappBotOption4Template` (خيار 4: خطط وباقات الأسعار).
       * `whatsappBotOption5Template` (خيار 5: الكارنيه الرقمي والباركود QR).
       * `whatsappBotCustomOptionsJson` (الأرقام والكلمات المفتاحية المخصصة).
     - تصدير نصوص القوالب الافتراضية كقيم مرجعية (`DEFAULT_BOT_*_TEMPLATE`).
  2. **محرك البوت والخدمات الخلفية (Backend Dynamic Bot Engine):**
     - في `src/core/services/whatsapp-bot.service.ts`:
       * استبدال النصوص الثابتة بنظام قوالب مرن مع استبدال الوسوم الذكية (`applyBotTemplate`) ودعم الأسماء العربية والإنجليزية.
       * دعم خيارات وكلمات مفتاحية مخصصة غير محدودة (`customOptions`) بأرقام (مثل 6، 7) أو كلمات (مثل «لوكيشن»، «عروض»).
       * توفير دوال إدارة البوت: `getWhatsAppBotConfig`، `saveWhatsAppBotConfig`، و `simulateWhatsAppBot`.
       * حماية المحاكاة من تلوث سجل رسائل الأعضاء الحقيقية (`skipLogging: true`) ودعم محاكاة استجابة البوت حتى أثناء تعطيله مؤقتاً (`bypassDisabledCheck: true`).
  3. **واجهات البرمجة والـ RPC:**
     - تسجيل خدمة `whatsappBot` في `server/rpc/whatsapp-bot.rpc.ts` و `server/rpc/registry.ts`.
     - توفير واجهات عميل تايب سكريبت كاملة في `src/api/index.ts` (`api.whatsappBot.*`).
  4. **واجهة إدارة البوت ومحاكي الهاتف الذكي التفاعلي (Interactive Smartphone Mockup):**
     - بناء المكون القياسي المتكامل `src/components/messages/whatsapp-bot-manager-tab.tsx`:
       * شريط تحكم علوي يوضح حالة البوت وزر تفعيل/تعطيل سريع وزر حفظ التعديلات.
       * تبويبات منظمة: القائمة الرئيسية، خيارات الأرقام (0 إلى 5)، والخيارات المخصصة.
       * شريط وسوم تفاعلية (Tags chips) قابلة للنقر للإدراج التلقائي في موضع المؤشر.
       * أزرار استعادة النصوص الافتراضية لكل خيار بضغطة زر واحدة.
       * محاكي هاتف ذكي مباشر (Smartphone Mockup) بتصميم WhatsApp واقعي، يتيح تجربة الدردشة، إرسال أرقام/كلمات، تجربة هوية أعضاء مختلفين، ورؤية الرد الحقيقي بما فيه صورة الـ QR!
  5. **الربط بصفحة الرسائل:**
     - إضافة تبويب `bot` (`بوت الرد التلقائي`) إلى شريط العمليات في `src/pages/messages-page.tsx`.
- **التحقق والاختبارات:**
  - 14/14 اختبار Vitest ناجح بنسبة 100% في `tests/whatsapp-bot.test.ts`.
  - نجاح كافة اختبارات النظام (876/876 اختبار عبر 86 ملف اختبار).
  - 0 أخطاء TypeScript في الواجهة والسيرفر (`npm run typecheck`, `npm run typecheck:server`).
  - تحديث وفحص تطابق RPC (`node scripts/check-rpc-consistency.cjs`).
  - تجميع الحزم التنفيذية الطازجة بنجاح (`dist-exe/GymGate.exe` و `dist-exe/GymSystem.exe`).

### TASK-247: تدقيق الواجهات وتنظيف الأزرار والروابط المكررة وتوحيد ترويسات الصفحات (Done)
- **المطلب الأساسي:** «ابدء ف الاولى وشوف برضو لو في اي تعقيدات ف السيستم مش ضرورية ومقترح أنها تشتغل ممكن تبلغني برضو واستخدم الاكشنز زي ما قولتلك» ثم «ابدء ب اسرع طريق لو هتستخدم اي اكشن».
- **التنفيذ والتطهير المنجز:**
  1. **إزالة الأزرار والروابط المكررة (Button Redundancy Cleanup):**
     - `src/components/attendance/reception-tab.tsx`: إزالة زر `تذكرة يوم واحد ⚡` المكرر من ترويسة شاشة الاستقبال، للاكتفاء بالبطاقة التفاعلية الرابعة المضيئة في شريط الـ KPIs التي تفتح نفس النافذة، وشاشة تذاكر اليوم الواحد المخصصة في شريط القسم.
     - `src/pages/classes-page.tsx`: إزالة الرابط المكرر `شؤون المدربين` من ترويسة شاشة الحصص، حيث إنه متاح مباشرة في شريط التنقل الكبسولي (`SectionCapsuleNav`)، وتخصيص ترويسة الحصص حصرياً لزر الإضافة `+ إضافة أكاديمية / حصة جديدة`.
     - `src/pages/store-page.tsx`: إزالة الرابط المكرر `فواتير المشتريات والموردين` من ترويسة المتجر، لوجودها المباشر في شريط كبسولات القسم، وتركيز الأزرار على عملية البيع السريع (POS).
  2. **توحيد ترويسات الصفحات القياسية (PageHeader Uniformity):**
     - `src/pages/trainers-page.tsx`: ترقية الترويسة من بطاقة مخصصة قديمة إلى مكون `PageHeader` الموحد بنمط أجهزة وإحصائيات المدربين، وإزالة أزرار التنقل الفرعية المكررة.
     - `src/pages/settings-page.tsx`: تزويد صفحة الإعدادات بمكون `PageHeader` القياسي مع أيقونة `Settings` وشارة عداد أقسام التكوين.
     - `src/pages/audit-page.tsx`: تزويد صفحة الرقابة والتدقيق بمكون `PageHeader` القياسي مع أيقونة `ScrollText` وشارة عدد العمليات المسجلة.
- **التحقق والاختبارات:**
  - 42/42 اختبار Vitest ناجح عبر `cards.checkin.test.ts` و `classes.test.ts`.
  - 0 أخطاء TypeScript في الواجهة والسيرفر (`npm run typecheck`, `npm run typecheck:server`).
  - تحديث وتجميع الحزمة التنفيذية `dist-exe/GymGate.exe` و `dist-exe/GymSystem.exe`.

### TASK-246: ترقية كارت البورتل الرقمي (VIP Wallet Pass & PWA) وإصلاح استقبال وتشغيل بوت الواتساب الآلي (Done)
- **المطلب الأساسي:** «اعمل اول جزء ف البورتل الي هو الهويه والشكل الخارجي وبعد ما تخلصه افحص بوت الواتس اب لانه مش شغال».
- **التنفيذ والترقية المنجزة:**
  1. **إعادة تصميم كارت عضوية البورتل الرقمي (Apple/Google Wallet VIP Pass):**
     - في `src/pages/member-portal-page.tsx`: ترقية كارت العضوية إلى بطاقة رقمية فاخرة بنمط محفظة آبل وجوجل (Apple / Google Wallet VIP Pass).
     - تصميم خامة معدنية تيتانيوم أسود بركاني (Obsidian Titanium) مع توهج هولوجرامي محيطي.
     - إضافة شريحة ذكية ذهبية (Golden EMV Smart Chip) بتفاصيل الدوائر الإلكترونية ونبض موجات الاتصال اللاتلامسي (NFC Contactless).
     - إتاحة التبديل السلس بين وجه البطاقة (بيانات العضو، الكود النيوني، شارة VIP، اسم الباقة والحالة) والوجه الخلفي (رمز QR عالي التباين ورمز الباركود لقارئ الاستقبال).
     - إضافة أزرار إجراءات سريعة: حفظ البطاقة (PNG)، نسخ الرابط، وتثبيت البورتل كتطبيق هاتف (PWA Install) مع نافذة إرشادية تفاعلية للآيفون والأندرويد.
  2. **فحص وإصلاح محرك وبوت الواتساب الآلي (WhatsApp Gateway & Bot):**
     - تشخيص المشكلة: تم اكتشاف أن مكتبة Baileys كانت متصلة كـ Companion Device لكنها لم تكن تعلن حالة الاتصال والتواجد (`sock.sendPresenceUpdate('available')` و `markOnlineOnConnect: true`)، مما جعل خوادم واتساب تعتبره غير متصل ولا توجه له الرسائل الواردة بشكل فوري.
     - دعم فك تغليف الرسائل ذاتية الاختفاء (Ephemeral Messages) ورسائل العرض لمرة واحدة (View Once) وأزرار الردود (Button & List Responses) في `whatsapp-gateway/wa-session.js`.
     - دعم معالجة الرسائل الواردة عبر التحديث المتزامن (`type: 'append'`) بجانب رسائل الإشعار المباشر (`notify`).
     - تمكين وضع الفحص الذاتي (Self-testing) مع حماية ضد التكرار التلقائي اللانهائي (`_botSentMessageIds`).
     - تصحيح استدعاءات `logLine` في السيرفر لتوثيق كل خطوة بدقة.
     - مزامنة كافة التحديثات إلى `dist-exe/gateway/`.
- **التحقق والاختبارات:**
  - 875/875 اختبار Vitest ناجح بنسبة 100% عبر 86 ملف اختبار (بما فيها اختبارات `whatsapp-bot.test.ts` و `whatsapp-gateway.test.ts` و `member-portal.test.ts`).
  - 0 أخطاء TypeScript في الواجهة والسيرفر (`npm run typecheck`, `npm run typecheck:server`).
  - تجميع الحزم التنفيذية الطازجة بنجاح (`dist-exe/GymGate.exe` و `dist-exe/GymSystem.exe`).

### TASK-245: تطهير تذييل البورتل وإزالة الزر المكرر لشاشة الحضور الذاتي من شريط الاستقبال (Done)
- **المطلب الأساسي:** «والبورتل فيه لسه تحت حاجه قديمه وغير دا اقترح تعديلات ف البورتل عموما» و «وشيل الزرار دا لان فيه زيه فوق ف الصفحه».
- **التنفيذ والتطهير المنجز:**
  1. **تطهير تذييل البورتل ورسائل الواتساب:**
     - `src/pages/member-portal-page.tsx`: إزالة الاسم الشخصي ورقم الهاتف من تذييل البورتل واعتماد الهوية المؤسسية الرسمية: `قُطب للحلول الرقمية • Enterprise System Architecture © 2026`.
     - `src/components/members/member-portal-link-modal.tsx`: تنظيف قالب رسالة الواتساب التلقائية عند مشاركة رابط البورتل من الاسم ورقم الهاتف الفردي.
     - `src/components/settings/receipt-template-tab.tsx`: تنظيف معاينات الإيصالات الحرارية في إعدادات الطباعة.
  2. **إزالة الزر المكرر لشاشة الحضور الذاتي:**
     - `src/components/attendance/reception-tab.tsx`: إزالة زر «شاشة الحضور الذاتي للأعضاء» من حقل إدخال ومسح الباركود السريع، لمنع التكرار والازدحام نظراً لوجوده بالفعل كزر إجراء رئيسي أنيق أعلى الشاشة (`كشك الحضور الذاتي 🖥️`).
- **التحقق والاختبارات:**
  - 17/17 اختباراً ناجحاً في اختبارات الحضور والكروت (`tests/cards.checkin.test.ts`).
  - 0 أخطاء TypeScript في الواجهة والسيرفر (`npm run typecheck`, `npm run typecheck:server`).
  - تحديث وبناء الحزمة التنفيذية `dist-exe/GymGate.exe` و `dist-exe/GymSystem.exe`.

### TASK-244: تطبيق الهوية المؤسسية الشاملة لشركة قُطب للحلول الرقمية (KOTB Digital Solutions) وتطهير كافة المخرجات من البيانات الفردية (Done)
- **المطلب الأساسي:** «@[d:\KOTB_Digital_Solutions] /plan» ثم «ابدء» — التطبيق الحرفي والشامل لكافة محددات الهوية البصرية والمؤسسية لشركة **قُطب للحلول الرقمية (KOTB Digital Solutions)**، وتطهير كامل للنظام من أي أسماء أو أرقام هواتف شخصية، واعتماد الاسم التجاري الموحد: **GymGate — Powered by KOTB Digital Solutions**.
- **التنفيذ المعماري والتصميمي الشامل:**
  1. **مزامنة الأصول الرقمية الرسمية (Brand Assets & UI Kit):**
     - استيراد كافة أصول الهوية الرقمية من `D:\KOTB_Digital_Solutions\assets\` إلى مجلدات المشروع المعتمدة:
       * رايات معالج التثبيت لـ Inno Setup: `public/branding/installer/wizard-banner-164x314.bmp` و `wizard-small-55x58.bmp`.
       * حزمة الأيقونات الرسمية لمتصفحات وتطبيقات الويب: `public/favicon.ico`, `favicon-512.png`, `favicon-192.png`, `favicon-32.png`.
       * حزمة الشعارات الرسمية المتنوعة: `public/branding/kotb-logo.png`, `kotb-logo-light.png`, `kotb-logo-white.png`, `kotb-logo-black.png`, `kotb-k-icon.png`, `kotb-k-icon-light.png`.
       * حزمة عناصر واجهة المستخدم المؤسسية: `src/components/ui/kotb-ui-kit.tsx`.
  2. **تطهير واجهات المستخدم وشاشات الدخول والترخيص ومثبت الوندوز:**
     - `index.html`: تحديث عنوان التطبيق إلى `<title>GymGate — Powered by KOTB Digital Solutions</title>`.
     - `src/components/layout/news-ticker.tsx`: تحويل شريط الأخبار المتحرك إلى `"GymGate • Powered by KOTB Digital Solutions"`.
     - `src/components/layout/sidebar.tsx`:
       * استبدال بطاقة المستخدم السفلية بختم وشارة الاعتماد المؤسسية الفاخرة لشركة قُطب للحلول الرقمية مع شعار KOTB ونسخة المؤسسات (Enterprise Edition).
       * تحديث تلميح الأيقونة المصغرة ودرج القائمة على الموبايل ليحملا هوية قُطب للحلول الرقمية.
     - `src/pages/login-page.tsx` & `setup-page.tsx`: تحديث حقوق الملكية والتذييل إلى `"© 2026 GymGate — Powered by KOTB Digital Solutions"`.
     - `src/pages/developer-page.tsx`: تحديث ترويسة وحدة تحكم المطور والتذييل إلى `"GymGate — Powered by KOTB Digital Solutions"` و `"قُطب للحلول الرقمية • Enterprise System Architecture © 2026"`.
     - `src/pages/license-page.tsx`: تحديث تذييل صفحة الترخيص المؤسسي.
     - `scripts/installer.iss`: تحديث ناشر التثبيت إلى `#define MyAppPublisher "KOTB Digital Solutions"` وربط صور المعالج الرسمية BMP.
     - `src/i18n/ar.ts`: تحديث مفاتيح العلامة التجارية `app.brand` و `app.rights` ومثال اسم الجيم التجاري.
  3. **تطهير مستندات PDF المطبوعة وكروت الـ QR ورسائل الواتساب:**
     - `src/core/pdf/credit.ts`: تحديث تذييل كافة تقارير وفواتير ومستندات الـ PDF المطبوعة إلى `"GymGate — Powered by KOTB Digital Solutions"`.
     - `src/core/qr.ts`: تحديث شريط الاعتماد في بطاقات الأعضاء الرقمية إلى `"Powered by GymGate — KOTB Digital Solutions"`.
     - `src/core/services/card-delivery.service.ts`: تحديث توقيع إرسال البطاقات والرسائل التسويقية التلقائية إلى `"Powered by GymGate — KOTB Digital Solutions"`.
     - `src/components/cards/card-qr-delivery-modal.tsx`: توحيد التوقيع المؤسسي في نافذة تسليم البطاقات وحوار المشاركة.
     - `src/db/seed.ts`: تحديث بيانات الجيم الافتراضية في قاعدة البيانات.
- **التحقق والاختبارات:**
  - 875/875 اختبار Vitest ناجح بنسبة 100% عبر 86 ملف اختبار.
  - 0 أخطاء TypeScript في الواجهة والسيرفر (`npm run typecheck`, `npm run typecheck:server`).
  - تزامن كامل للتوثيق (`npm run sync:docs`).
  - بناء الحزم التنفيذية الطازجة بنجاح (`dist-exe/GymGate.exe` و `dist-exe/GymSystem.exe`).

### TASK-243: توحيد بار التنقل الزجاجي (Capsule Nav) في نفس المكان القياسي فوق في السيستم كلو ديناميكياً بحسب القسم (Universal Standardized Section Capsule Navigation Bar) (Done)
- **المطلب الأساسي:** «فيه بار بيظهر ف كل قسم انا عايز اوحده ف نفس المكان لكل الصفحات يعني لما بفتح دليل الاعضاء فيه بار بيظهر فوق فيه اربع زراير فيهم صفحات الي ف المشتركون والاشتراكات ف انا عايز البار دا يبقى ف نفس المكان فوق على مستوى السيستم كلو ويبقى بيضم الجزء الي ف القسم بتاعه بس فاهمني ؟».
- **التشخيص والتنفيذ المعماري:**
  1. **المكون الشامل الموحد (`src/components/layout/section-capsule-nav.tsx`):**
     - بناء مكون ملاحة موحد يعتمد على تقويم أقسام النظام (`NAV_ROUTES` و `NavGroup`).
     - تحديد القسم النشط تلقائياً من المسار الحالي (`resolveNavGroup`)، ودعم المسارات الفرعية (مثل `/members/:id`).
     - فلترة الشاشات المسموح بها حسب الصلاحيات وحالة الميزات للمستخدم الحالي (`hasPermission`, `isFeatureEnabled`).
     - إخفاء البار تلقائياً عندما يحتوي القسم على شاشة واحدة فقط (مثل نظرة عامة/لوحة التحكم).
     - تصميم كبسولي زجاجي فاخر (`backdrop-blur-xl`) بأزرار بيضاوية تضيء بلون النيون عند التفعيل، مع أيقونات معبرة وشارة أنيقة للقسم في الجهة المقابلة.
  2. **التثبيت في المكان القياسي الموحد فوق في `AppLayout` (`src/components/layout/app-layout.tsx`):**
     - تثبيت المكون مباشرة في أعلى الحاوية الرئيسية `<main>` وفوق `<Outlet />` لضمان ظهوره في نفس النقطة الرأسية والبيكسل بدقة 100% عبر كل شاشات السيستم.
     - وضع المكون خارج حاوية التحريك `key={location.pathname}` بحيث لا يرمش أو يقفز نهائياً عند التنقل بين شاشات نفس القسم.
  3. **تنظيف ومنع التكرار في الصفحات:**
     - إزالة الاستدعاءات اليدوية السابقة لكبسولات `MembersHubHeader` و `MarketingHubHeader` من صفحات الأعضاء، الاشتراكات، الكروت، الديون، وCRM، والرسائل.
     - إضافة خيار `showNav: false` في `FinanceHubHeader` لمنع تكرار شريط الكبسولات في صفحات الخزينة والمالية مع الحفاظ على بطاقات المؤشرات المالية الست والـ Z-Report.
  4. **التحقق الشامل:**
     - 875/875 اختبار Vitest ناجح بنسبة 100% عبر 86 ملف اختبار.
     - 0 أخطاء TypeScript في العميل والسيرفر (`npm run typecheck`, `npm run typecheck:server`).
     - تزامن كامل للتوثيق (`npm run sync:docs`).
     - بناء الحزم التنفيذية الطازجة بنجاح (`dist-exe/GymGate.exe` و `dist-exe/GymSystem.exe`).

### TASK-242: توحيد تصميم صفحات السيستم الـ 36 ومنع تكرار وتضارب الأزرار (System-Wide UI Harmonization & Button Deduplication) (Done)
- **المطلب الأساسي:** «عايزك تبدء فحص صفحات السيستم كلو وتشوف تناسقها وعدم تقرار الازرر الي فيها وشكلها يبقى شبهه موحد».
- **التشخيص المعماري والتصميمي الشامل:**
  1. كشف الفحص عبر صفحات النظام الـ 36 عن تباين في هياكل الترويسات وأماكن أزرار الإجراءات الرئيسية؛ فبعض الشاشات كانت تبدأ ببطاقات المؤشرات (KPIs) مباشرة بدون ترويسة، وشاشات أخرى تكرر أزرار الإضافة والتسجيل داخل بطاقات الجداول.
  2. في صفحة الكروت الذكية (`cards-page.tsx`)، كان زر «تعيين بطاقة» مكرراً في ترويسة الجدول بجانب 5 أزرار فرعية مزدحمة، رغم وجود منصة المسح والربط الفورية السريعة أعلى الصفحة.
  3. في صفحة الاشتراكات (`subscriptions-page.tsx`)، كان يظهر زران رئيسيان متجاوران بنفس التنسيق البارز («تسجيل اشتراك جديد» و«إضافة باقة جديدة») عند فتح تبويب الباقات.
  4. في صفحة التسويق (`crm-page.tsx`)، كانت روابط التنقل إلى الرسائل ونقاط الولاء والإحالات تظهر كأزرار إجراءات فرعية مربكة داخل بطاقة العنوان.
- **التنفيذ والحلول المعمارية المنجزة:**
  1. **إنشاء مكون الترويسة القياسي الموحد (`src/components/ui/page-header.tsx`):**
     - ترويسة متناسقة وفاخرة تحتوي على الأيقونة داخل حاوية زجاجية نيون متوهجة، والعنوان البارز، والوصف، وشارات العدادات الرقمية، وحاوية الأزرار الرئيسية في مكان ثابت (أعلى اليسار في RTL).
  2. **إنشاء كبسولات التنقل الزجاجية السريعة (`Feature Hubs`):**
     - إنشاء `MembersHubHeader` (`src/components/members/members-hub-header.tsx`) للربط بين الأعضاء، الاشتراكات، الديون، والكروت.
     - إنشاء `MarketingHubHeader` (`src/components/marketing/marketing-hub-header.tsx`) للربط بين CRM، الرسائل، الولاء، والإحالات.
  3. **القضاء التام على تكرار وتضارب الأزرار:**
     - `CardsPage`: نقل أزرار التوليد والتسجيل والإرسال إلى `PageHeader`، وإلغاء الزر المكرر لتعيين الكارت من ترويسة الجدول، واعتماد منصة المسح الفورية كمسار سريع موحد.
     - `SubscriptionsPage` & `MembershipTab`: تخصيص الزر الرئيسي ديناميكياً بحسب التبويب النشط (عرض «تسجيل اشتراك جديد» في الاشتراكات، وعرض «إضافة باقة جديدة» حصرياً في الباقات)، وإزالة أزرار العقد المزدحمة (`SubscriptionContractActions`) من جداول الاشتراكات وملفات الأعضاء لمنع تكرار وازدحام الصفوف.
     - `CrmPage`: إزالة الأزرار المتنكرة كروابط واستبدالها بكبسولة `MarketingHubHeader` الزجاجية الموحدة.
     - تطبيق `PageHeader` الموحد على صفحات `MembersPage`, `DebtsPage`, `StorePage`, `ClassesPage`, `EmployeesPage`.
  4. **التحقق والاختبارات الشاملة:**
     - نجاح 875/875 اختباراً بالكامل في Vitest بنسبة 100% عبر 86 ملف اختبار.
     - 0 أخطاء TypeScript في الواجهة والسيرفر (`npm run typecheck`, `npm run typecheck:server`).
     - تزامن كامل للتوثيق (`npm run sync:docs`).
     - إنتاج الحزمة التنفيذية الطازجة `dist-exe/GymGate.exe` و `dist-exe/GymSystem.exe` بنجاح عبر `npm run build:exe`.

### TASK-241: فك تشفير رسائل ووسائط الواتساب الفوري ومطابقة جلسة التشفير النشطة (WhatsApp Instant Decryption & Active Ratchet Alignment) (Done)
- **المطلب الأساسي:** القضاء النهائي على رسالة "Waiting for this message. This may take a while" وضمان وصول الكروت والرسائل النصية وفك تشفيرها فوراً دون أي تأخير.
- **التشخيص الجذري الميداني:**
  1. أثبتت صورة الشاشة الحية للمستخدم أن بطاقة العضوية والـ QR كود وصلت وفُك تشفيرها بالكامل وتظهر بنصوصها العربية ورابط البوابة وتوقيع المطور.
  2. اتضح من فحص ملفات جلسة التشفير Signal (`baileys_auth`) أن الحسابات الحديثة في واتساب تربط جلسة التشفير النشطة بالمعرف الرقمي الخاص بالحساب `@lid` (حيث وجدت 16 سلسلة تشفير فعالة على LID مقابل جلسة واحدة قديمة على رقم الهاتف).
  3. عند إرسال الرسالة إلى رقم الهاتف `@s.whatsapp.net` أولاً، كان هاتف المستلم يعجز عن فك تشفيرها فوراً لأن مفتاح جلسته النشطة مقيد بـ LID، فيعرض للمستلم "Waiting for this message" ويرسل طلب إعادة محاولة (Retry) من معرف الـ LID، وبعد 10-60 ثانية يُعاد إرسالها وتُفك شفرتها.
- **التنفيذ والحل الفوري المحقق:**
  1. **توجيه الرسائل والكروت إلى معرف الجلسة النشطة `@lid` أولاً عند توفره:**
     - استخراج الـ LID من نتيجة `onWhatsApp` أو من الذاكرة المخزنة.
     - استهداف `registeredLid` كهدف رئيسي مع إمكانية التبديل العكسي الثنائي (Fallback) التلقائي إلى `registeredPnJid` في حال حدوث أي خطأ في الإرسال.
  2. **تأخير استقرار مؤشر الكتابة (Ratchet Settle Delay):**
     - إضافة مهلة 200ms بعد إرسال إشعار الكتابة `sendPresenceUpdate('composing')` لضمان إيقاظ جهاز المستلم ومزامنة حالة القناة قبل ضخ النص المشفر.
  3. **حماية الرسائل الغنية المخزنة ومنع الكتابة فوقها بنصوص فارغة:**
     - تزويد `saveMessage` بفحص `isRichMessage` لمنع تحديثات `messages.upsert` اللاحقة من الكتابة فوق الرسائل والصور المخزنة ببيانات ناقصة.
  4. **حفظ واسترجاع خريطة معرفات الـ LID على القرص (`lid_mappings.json`):**
     - حفظ ربط الأرقام بمعرفات LID على القرص في مسار الجلسة واسترجاعها تلقائياً عند إقلاع الجيت وي.
  5. **التحقق والتأكيد الميداني المباشر:**
     - اختبار إرسال رسالة نصية مباشرة إلى الرقم: تم الإرسال الفوري لـ LID برقم `3EB038532A0EACFC470080` دون أي طلبات إعادة محاولة (0 Retries) وفي 677ms فقط.
     - اختبار إرسال بطاقة صورة مباشرة إلى الرقم: تم الإرسال الفوري لـ LID برقم `3EB04DBD50EE47827C5EC4` دون أي طلبات إعادة محاولة (0 Retries).
     - تشغيل طاقم الاختبارات: 875/875 اختباراً ناجحاً بنسبة 100%.
     - فحص TypeScript: 0 أخطاء في الـ client والـ server.
     - إعادة بناء الحزمة التنفيذية `npm run build:exe` وتحديث `dist-exe/GymGate.exe` و `dist-exe/GymSystem.exe`.

### TASK-240: حل جذري لمشكلات رسائل الواتساب وفك التشفير وعدم وصول الكروت (Root Cause Resolution for WhatsApp Message Decryption & Card Delivery Failure) (Done)
- **المطلب الأساسي:** «عايزك تحل كل المشاكل الخاصه ب الواتس اب لان المشكله لسه موجوده وفيه مشكله تانيه هي ان الكروت مش بتوصل اساسا».
- **التنفيذ والحل الجذري المُحقق:**
  1. **تصحيح مسار الإرسال الأساسي إلى Phone JID (`@s.whatsapp.net`):**
     - كان المحاولة السابقة تُفضل إرسال الرسائل إلى معرف الجهاز `@lid` بدلاً من رقم الهاتف، مما أدى إلى عزل الرسائل والكروت في جلسات LID شبحية لا يتعرف عليها تطبيق واتساب على هواتف المشتركين، فتظهر معلقة بعبارة "Waiting for this message. This may take a while" ولا تصل الكروت إطلاقاً لمحادثة العضو مع الجيم.
     - تم تعديل `wa-send.js` لتوجيه الرسائل الصادرة للأرقام دائماً إلى `registeredPnJid || jid` (`@s.whatsapp.net`) أولاً، مع الاحتفاظ بـ `@lid` فقط كبديل احتياطي (Fallback) في حال فشل الإرسال للرقم.
     - تخزين وتحديث خريطة الربط بين LID ورقم الهاتف ثنائياً (`_lidPhoneMap` و `_phoneLidMap`) للرد على الرسائل الواردة وفك تشفير طلبات إعادة الإرسال.
  2. **معالجة فحص وجود الرقم على واتساب (`onWhatsApp`):**
     - مكتبة Baileys تُرجع مصفوفة فارغة `[]` عند الاستعلام عن رقم غير مسجل في واتساب؛ تم تصحيح الكود ليرفض فوراً الأرقام غير المسجلة برسالة واضحة `الرقم غير مسجل في خدمة واتساب` بدلاً من محاولة إرسال محكومة بالفشل أو التعليق.
  3. **إصلاح الاتصالات المعلقة والـ Sockets المغلقة في `ensureBrowser`:**
     - التحقق الفعلي من `isSocketOpen()` قبل إرجاع كائن `_sock` في الذاكرة، وإغلاق وتنظيف أي Socket غير متصلة وإعادة بنائها تلقائياً لمنع أخطاء `Connection Closed` أو تعليق الإرسال.
  4. **تحسين حفظ واسترجاع الرسائل بـ BufferJSON وفهرسة المشاركين:**
     - دعم فهرسة الرسائل بمفتاح المشارك `key.participant` لحالات المجموعات والأجهزة المتعددة.
     - رفع حد حفظ الرسائل الحديثة من 1000 إلى 3000 مفتاح لضمان صمود الرسائل بعد إعادة تشغيل الجيت وي.
     - التأكد من تحميل مكتبة Baileys واستخدام `BufferJSON.replacer` و `BufferJSON.reviver` في كافة عمليات الحفظ والاسترجاع.
  5. **التحقق والتأكيد الشامل:**
     - إضافة اختبارات وحدات جديدة في `tests/whatsapp-gateway.test.ts` تؤكد استهداف `@s.whatsapp.net` ورفض الأرقام غير المسجلة وفهرسة المشاركين.
     - اجتياز جميع اختبارات النظام (86 ملف، 873 اختباراً بنسبة 100%).
     - اجتياز فحص الـ TypeScript للعميل والخادم (0 أخطاء).
     - مزامنة التوثيق `npm run sync:docs`.
     - بناء الحزمة التنفيذية الحديثة بالكامل `npm run build:exe` وتوليد `dist-exe/GymGate.exe` و `dist-exe/GymSystem.exe`.

### TASK-239: حل مشكلة تعليق رسائل الواتساب "Waiting for this message" وإصلاح إدارة مفاتيح التشفير ومخزن الرسائل (WhatsApp Decryption Retry & Key Store Fix) (Done)
- **المطلب الأساسي:** «فيه مشكله حاليا ان الماسيدجات ف الواتس اب بتوصل كدا waiting for this message. this may take a while».
- **التنفيذ والحل:**
  1. تطبيق مخزن الرسائل الذكي واسترجاعها (`saveMessage` & `getStoredMessage`) لحفظ آخر 5000 رسالة صادرة وواردة وتوفير دالة `getMessage(key)` لمكتبة Baileys لتلبية طلبات إعادة فك التشفير (`retryRequest`) فوراً.
  2. تفعيل كاش المفاتيح السريعة `makeCacheableSignalKeyStore` لمنع بطء واختناق قراءة ملفات PreKeys من القرص.
  3. تفعيل كاش `msgRetryCounterCache` لضبط وتتبع محاولات إعادة التشفير بأمان.
  4. تهيئة الجلسة ومؤشر الكتابة المسبق `sendPresenceUpdate('composing')` وتصحيح صيغ `@s.whatsapp.net` قبل الإرسال.
  5. تحديث النسخة التنفيذية المجمعة `dist-exe/GymSystem.exe`.

### TASK-238: إعادة هيكلة وتحديث الأنظمة الفرعية السبعة المتبقية بالكامل (Complete Overhaul of All Remaining 7 Subsystems) (Done)
- **المطلب الأساسي:** «/teamwork-preview كمل الباقي كلو» ثم تأكيد «تمام» — إكمال إعادة الهيكلة والتحديث الجذري الشامل لكافة الأنظمة الفرعية السبعة المتبقية في منظومة GymGate بالكامل:
  1. **المالية والخزينة الموحدة (Financial & Treasury Hub):** شاشات `/treasury`, `/payments`, `/expenses`, `/debts` مع كبسولات التنقل، مؤشرات الأداء الحيوية، وإغلاق الوردية الفوري Z-Report.
  2. **المتجر ونقاط البيع السريعة والمخزون (Store, POS & Inventory):** شاشات `/store`, `/purchases` مع واجهة لمس POS، وإدارة المخزون والديون الآجلة.
  3. **الحصص والمدربون والتدريب الخاص (Classes, Trainers & Private Training):** شاشات `/classes`, `/private-training`, `/trainer-attendance` مع جدول الحصص الأسبوعي وباقات PT وتتبع حضور المدربين.
  4. **الأعضاء والملف الرياضي الشامل (Members & Profile 360):** شاشات `/members`, `/members/:id` مع ملف 360 الشامل، قياسات InBody، وتجميد وتجديد الاشتراكات الفوري.
  5. **شاشة الاستقبال والحضور المباشر (Reception & Live Occupancy):** شاشات `/reception`, `/attendance` مع قارئ الباركود، رادار التواجد المباشر، ونمط كشك الدخول الذاتي.
  6. **فريق العمل ومصفوفة الصلاحيات (Staff, Users & Permissions):** شاشة `/staff` مع مصفوفة بصرية لـ 110 صلاحية وعزل الأقسام.
  7. **التقارير وسجل العمليات الشامل (Reports & Audit Log):** شاشات `/reports`, `/audit` مع تفصيل إيرادات الـ 5 روافد، وسجل التدقيق لـ 211 عملية وتصدير CSV.
- **التحقق والاختبارات:** خلو تام من أخطاء TypeScript، اجتياز 870/870 اختباراً في 85 ملف بنسبة 100%، توثيق متزامن، وتجميع النسخة التنفيذية `dist-exe/GymSystem.exe`.

### TASK-237: إعادة هيكلة وتطوير منظومة الموظفين والموارد البشرية (Employees & HR Management Overhaul) (Done)
- **المطلب الأساسي:** «ابدء» في تطوير وإعادة هيكلة منظومة الموظفين والموارد البشرية.
- **التنفيذ:**
  1. **شريط كبسولات التبويب العصرية (Glass Capsule Tab Strip):**
     - استبدال التبويبات المسطحة القديمة بشريط كبسولات زجاجية أنيقة ذات أيقونات ملونة، وانتقال فوري، وشارات إحصائية حية لطلبات الإجازة المعلقة والسلف المفتوحة.
  2. **شريط مؤشرات الأداء الحيوية للموارد البشرية (HR Interactive Telemetry Strip):**
     - 5 بطاقات قيادية تفاعلية تدعم التنقل المباشر بنقرة زر إلى التبويب المقابل (الموظفون، على رأس العمل الآن بنبض أخضر، فاتورة رواتب الشهر، السلف الجارية، وطلبات الإجازات المعلقة).
  3. **زر الوصول السريع لشاشة البصمة والباركود (`/employee-checkin`):**
     - زر بارز في رأس الشاشة يوجه مباشرة إلى كشك تسجيل حضور الموظفين.
  4. **تطوير دليل فريق العمل والبحث والتصفية (`EmployeesTab`):**
     - بطاقات موظفين مطورة بأفاتار أنيق يوضح الاسم، الدور الوظيفي، التخصص، ساعات الوردية، الراتب، ورقم الهاتف بنمط Monospace، مع كبسولات تصفية الأقسام والحالات.
  5. **إعادة تنظيم نموذج إضافة وتعديل الموظف (`EmployeeFormModal`):**
     - تقسيم النموذج إلى 4 بطاقات بصرية متناسقة (البيانات الشخصية، مواعيد الوردية، الراتب والعمولة، وربط حساب النظام).
  6. **التحقق والاختبارات:**
     - خلو تام من أخطاء TypeScript، اجتياز جميع اختبارات الموارد البشرية والرواتب (51/51 اختباراً)، واجتياز الفحص الشامل للسيستم (771/771 اختباراً)، وبناء الحزمة التنفيذية `dist-exe/GymSystem.exe`.

### TASK-236: إعادة هيكلة صفحة الكروت وتطوير منصة الفحص والتوليد التسلسلي (Cards Management Overhaul) (Done)
- **المطلب الأساسي:** «ف الكروت اعمل 1و 2 و 3 و 4 بس ولما تخلص قولي تفاصيل الجزء الي بعده»:
  1. **شريط مؤشرات الأداء الحيوية لكروت النادي (Top KPI Telemetry Strip):**
     - 5 بطاقات تفاعلية تعرض: إجمالي الكروت، المتاحة للتسليم بالمخزون (📦)، المسلمة للأعضاء (🟢)، كروت QR الإلكترونية (📱)، والكروت المفقودة والمحظورة (🚫) مع تفعيل التصفية بنقرة زر.
  2. **كبسولات التصفية السريعة (Capsule Filter Pills):**
     - استبدال القوائم القديمة بأزرار كبسولية زجاجية حديثة: `[الكل]` • `[المتاحة للتسليم 📦]` • `[المسلمة للأعضاء 🟢]` • `[كروت افتراضية QR 📱]` • `[كروت بلاستيكية 💳]` • `[المفقودة والمحظورة 🚫]`.
     - دعم تصفية مجمعة لـ `lost_or_blocked` في استعلامات قاعدة البيانات والواجهة.
  3. **منصة الفحص والتسليم السريع للكروت (Instant Scan & Assign Hub):**
     - شريط فحص وتسليم سريع للاستقبال مع مسح الباركود واختيار العضو وخيار إرسال كارت QR فوراً للواتساب 📲 بضغطة زر واحدة.
  4. **نافذة التوليد التلقائي للكروت المتسلسلة (Auto-Sequence Generator Modal):**
     - نافذة `AutoGenerateCardsModal` لتوليد دفعات كروت جديدة متسلسلة (20، 50، 100 كارت أو مخصص حتى 200) مع بادئة مخصصة واحتساب تلقائي للرقم التالي وإضافتها للمخزون.
  5. **التحقق والاختبارات:**
     - نجاح جميع الاختبارات (771 اختبار / 80 ملف) وبناء النسخة التنفيذية `dist-exe/GymSystem.exe`.

### TASK-235: مركز عمليات ورسائل الواتساب الموحد وإلغاء شاشة الدردشة الفردية (Unified WhatsApp Operations & Marketing Hub) (Done)
- **المطلب الأساسي:** «الغي الجزء بتاع الدردشه دا وخلي موضوع الواتس اب دا من صفحه واحده فيها كذا جزء مثلا بيتضم فيها اي حاجه ليها علاقه بالموضوع دا يعني العملاء المحتملين والماسيدج الافتراضيه ليهم والعملاء الغائبين لفتره وعندهم اشتراك مثلا والماسيدج الافتراضيه والعملاء الي انقطعوا على الجيم والماسيدج الافتراضيه أو خلي الماسيدجات الافتراضيه كلها ف جزء جنب سجل الرسائل وخلي باقي الحاجات تبقى كل حاجه ف حته مثلا الغائبون والمنقطعون والاعياد الميلاد حاول تفهم كلامي وتعيد اقتراحه بحيث يبقى نظام كامل».
- **التنفيذ:**
  1. **إلغاء نافذة الدردشة الفردية تماماً (`messages-page.tsx`):**
     - حذف عرض فقاعات المحادثة 1-on-1 بالكامل وتحويل الشاشة إلى مركز قيادة تسويقي وتشغيلي متكامل لرسائل الواتساب.
  2. **شريط الربط والتشغيل السريع (WhatsApp Command & Telemetry Strip):**
     - مراقبة حية لحالة بوابة الواتساب المحلية (`Baileys Gateway 127.0.0.1:8891`) مع مؤشرات "متصل وجاهز للخدمة 🟢" و "بحاجة لمسح QR 📱".
     - نافذة مسح كود QR الفورية (`WhatsAppPairModal`) لربط أي هاتف جديد بثوانٍ معدودة.
     - زر إطلاق واتساب ويب (`WhatsApp Web`) بنقرة واحدة كنافذة تطبيق مستقلة بجانب السيستم للرد المباشر على المحادثات في أي وقت.
     - 4 بطاقات تليمتري علوية للإحصائيات الفورية: العملاء المحتملون الجدد، المشتركون الغائبون، الاشتراكات المنتهية والقريبة من الانتهاء، والمحتفلون بأعياد ميلادهم.
  3. **تبويب 1: العملاء المحتملون (Leads & Prospects):**
     - جلب قائمة العملاء المحتملين من قسم CRM (`api.lead.list`) مع حالة كل عميل (جديد، مهتم، تجريبي).
     - بطاقة القالب الافتراضي لدعوة العملاء المحتملين وتجربة التدريب المجانية.
     - دعم الإرسال الفردي المخصص مع استبدال الوسوم التلقائي، والإرسال الجماعي الآمن لجميع الأرقام الصالحة.
  4. **تبويب 2: الغائبون باشتراك سارٍ (Absent with Active Subscription):**
     - فحص المشتركين الذين يحملون اشتراكاً سارياً ولكنهم انقطعوا عن الحضور لمدة تتجاوز الحد المحدد (افتراضياً 14 يوماً) مع عداد أيام الانقطاع.
     - بطاقة القالب الافتراضي التشجيعي لتحفيز المشترك والاطمئنان عليه.
     - مراعاة تباعد الإرسال ونافذة منع تكرار الإزعاج (`cooldownDays`).
  5. **تبويب 3: المنقطعون والتجديد (Expired & Retention Outreach):**
     - تقسيم ذكي بتبويبين فرعيين:
       - **قاربت على الانتهاء للتجديد:** للمشتركين الذين تنتهي اشتراكاتهم خلال الأسبوع القادم للتذكير والتجديد المبكر.
       - **انتهت بالفعل ومنقطعون:** للمشتركين المنتهية اشتراكاتهم بالكامل والذين لم يجددوا (`smart: "expired"`) لجذبهم بعروض عودة خاصة.
     - جدول متكامل مع بحث سريع بالاسم أو الكود، وإرسال فوري بنقرة زر.
  6. **تبويب 4: أعياد الميلاد (Birthdays):**
     - فحص ومتابعة أعياد ميلاد المشتركين اليوم وخلال الأسبوع القادم مع شارات تمييز المناسبة اليوم (`اليوم! 🎂🎉`).
     - قالب تهنئة راقٍ مع إمكانية إرسال التهنئة الفردية أو الجماعية بضغطة واحدة.
  7. **تبويب 5: قوالب الرسائل الافتراضية (Default Templates):**
     - لوحة وسوم تفاعلية منسقة لنسخ المتغيرات بنقرة زر (`{اسم العميل}`، `{اسم الخطة}`، `{تاريخ الانتهاء}`، `{الخصم}`، إلخ).
     - محررات نصوص لكافة القوالب الأساسية: الترحيب بالعضو، إيصال الدفع، التجديد، الغياب، أعياد الميلاد، وعروض العملاء المحتملين مع زر الحفظ المباشر.
  8. **تبويب 6: سجل الرسائل والمراقبة (Delivery Audit & Log):**
     - عرض أرشيف كافة الرسائل الصادرة وحالتها (تم الإرسال ✓، فشل ✕، معلق).
     - فلاتر سريعة للنوع (الكل، بطاقات QR، حملات، وفشل الإرسال) مع حقل بحث سريع وميزة تصدير السجل CSV بمحاذاة UTF-8 BOM وزر إعادة إرسال فوري للرسائل المتعثرة.
  9. **تبويب 7: أمان الحظر ومنع السبام (Anti-Ban Safety):**
     - تحكم بالحد الأدنى والأقصى للتباعد الزمني العشوائي بين الرسائل، وساعات الهدوء الليلية، ونافذة منع تكرار المراسلة للأعضاء.
  10. **الفحص والتحقق:**
      - خلو تام من أخطاء TypeScript في الواجهة والخادم (`0 errors`).
      - اجتياز جميع اختبارات النظام (80 ملف / 768 اختبار بنسبة 100%).
      - إنتاج الحزمة التنفيذية `dist-exe/GymSystem.exe` و `GymGate.exe` بنجاح كامل.

### TASK-234: إعادة هيكلة وتطوير شاشة الإعدادات العامة (Settings Overhaul: Capsule Tabs, Direct Logo Uploader & Hardware Hub) (Done)
- **المطلب الأساسي:** «عايزك تعيد النظر ف الجزء بتاع الاعدادات وأشوف لو فيه اقتراحات وتعديلات وازاي تظبطه لانه عقيم» + اختيار الخيار 2 (التبويبات الأفقية العصرية والكبسولات الزجاجية مع إعادة الترتيب).
- **التنفيذ:**
  1. **كبسولات التبويب الأفقية العصرية (Glass Capsule Tab Strip):**
     - استبدال التبويبات المسطحة القديمة بشريط كبسولات زجاجية أنيقة ذات أيقونات ملونة وتدرجات واضحة عند التفعيل وظلال نيونية.
     - إضافة مؤشرات حيوية حية (Live Telemetry): نقطة نابضة خضراء لحالة بوابة واتساب، وشارة نشطة لحالة الترخيص.
  2. **بطاقة هوية الصالة ورفع الشعار المباشر (`GymIdentityCard`):**
     - دمج رفع الشعار ومعاينته الفورية في أعلى التبويب الأول (العام) مع خيارات "رفع شعار جديد" و "إزالة الشعار" وربطه بـ `SETTING_KEYS.receiptLogoData` ليظهر تلقائياً في الإيصالات والفواتير والمطبوعات.
     - ترتيب حقول اسم الصالة، هاتف النادي، هاتف المالك المعتمد، العملة، والعنوان الرسمي في شبكة متناسقة ثنائية الأعمدة.
  3. **بطاقة ساعات العمل والتنبيهات التشغيلية (`OperationsSettingsCard`):**
     - ساعات العمل اليومية، كبسولات أيام العمل التفاعلية (السبت إلى الجمعة)، كبسولات تنبيهات انتهاء الاشتراك (1، 3، 5، 7، 14 يوم)، وزر تبديل تمديد التجميد التلقائي.
  4. **تبويب موحد للأجهزة والاستقبال (`HardwareTab`):**
     - تجميع إعدادات قارئ الباركود (تشغيل/تعطيل، بادئة ولاحقة، الحد الأدنى للطول، والمهلة).
     - نافذة منع تكرار المسح السريع (15 إلى 120 ثانية).
     - المدة التقديرية لجلسة التمرين لحساب المتواجدين بالصالة تلقائياً.
     - مفتاح تشغيل/كتم الصوت التنبيهي لتسجيل الحضور.
     - دمج محاكي واختبار قارئ الباركود المباشر (`ScannerTab`) في نفس الشاشة لتمكين الإدارة من اختبار القارئ فوراً ومشاهدة السجل اللحظي.
  5. **ترتيب قسم الأمان والنسخ الاحتياطي (`BackupsAndSecurityTab`):**
     - نقل نموذج تغيير كلمة المرور للمستخدم (`ChangePasswordCard`) إلى قسم الأمان بجوار إعدادات النسخ الاحتياطي وتشفير البيانات AES-256 وفحص صحة النظام (`HealthTab`).
  6. **شريط حفظ عائم ذكي (Floating Save Bar):**
     - ظهور شريط سفلي عائم شبه شفاف فور تعديل أي قيمة: تنبيه بوجود تعديلات غير محفوظة، زر حفظ كافة التغييرات وزر تراجع لإعادة التعيين.
  7. **الفحص والتحقق:**
     - خلو تام من أخطاء TypeScript.
     - اجتياز 768/768 اختبار بنسبة 100% (بما في ذلك فحص تغطية النصوص `i18n-coverage`).
     - إعادة تجميع الحزمة التنفيذية `dist-exe/GymSystem.exe` و `GymGate.exe`.

### TASK-233: توحيد نظام التوقيت 12 ساعة، إلغاء أكواد الخصم والباقات المجمعة، وتحرير التجميد (Done)
- **المطالب الأساسية:**
  1. «وقبل ما تبدء ف الموضوع دا عايزك توحد ليا طريقه الساعه ف السيستم 12 ساعة فقط والغي 24».
  2. «الغي خالص نظام العروض دا والباقات المجمعه عايز الاعتماد الاساسي على الخطط الأسعار والباقات وخلي فيها زي ما موجود عدد دعوات».
  3. «الغي نظام اكواد الخصم دا».
  4. «ويبقى نظام التجميد موجود بس ملهوش اعدادات يعني يبقى ظاهر ف الجزء الخاص بالاشتراكات او صفحه العميل ويبقى ليا امكانيه اعمل فريز وظاهر سجل الفريز والرسيسبشن هيبقى عارف مسبقا مسموحله ولا لا لاكن مش عايز تحكم ف الحته دي من ناحيه السيستم خالص».
- **التنفيذ:**
  1. **توحيد التوقيت بصيغة 12 ساعة (`formatTime12`) عبر كافة واجهات النظام:**
     - بناء وتطوير دالة `formatTime12` المركزية في `src/services/format/date.ts` وتصديرها عبر `formatTime` للتعامل الآمن مع التواريخ، التوقيتات، ونصوص الساعات (`HH:mm` مثل `18:00`) مع تحويلها لصيغة 12 ساعة بمؤشرات `ص` و `م` العربية.
     - استبدال التنسيقات القديمة والقص الخام `.slice(11, 16)` في:
       - شاشة الاستقبال والحضور المباشر (`src/components/attendance/reception-tab.tsx`).
       - لوحة التحكم الرئيسية (`src/pages/dashboard-page.tsx` - فتح الوردية، الحصص القادمة، وآخر المسجلين).
       - شاشة المدفوعات والماليات ودفتر الخزينة (`payments-page.tsx` و `treasury/index.tsx`).
       - سجل المراقبة والتدقيق الأمني (`audit-page.tsx`).
       - سجل إغلاق وفتح صناديق النقدية والورديات (`cash-page.tsx`).
       - المحادثات ورسائل واتساب (`messages-page.tsx`).
       - حضور وانصراف الموظفين والرواتب (`employee-checkin-page.tsx` و `hr-page.tsx`).
       - جدول الحصص، المواعيد، وتفاصيل الجلسات والمدربين (`classes-tab.tsx`، `schedule-tab.tsx`، `session-details-modal.tsx`، و `trainers-tab.tsx`).
       - حالة المزامنة والشبكة بين الفروع (`sync-status-indicator.tsx` و `simple-network-card.tsx`).
  2. **إلغاء أكواد الخصم وتبويب الباقات المجمعة والاعتماد على خطط الأسعار الموحدة:**
     - إزالة زر وشاشة أكواد الخصم الترويجية (`PromoCodesModal`) نهائياً من شاشة الاشتراكات.
     - إزالة تبويب الباقات المجمعة (`packages`) من واجهة الاشتراكات، واقتصار الواجهة على تبويبين رئيسيين نقيين: **"📋 سجل الاشتراكات"** و **"🏷️ باقات وخطط الأسعار"**.
     - تبسيط نافذة تسجيل اشتراك جديد (`subscription-form-modal.tsx`) للاعتماد المباشر على قائمة خطط الأسعار (`api.plans.list(false)` - خطط الجيم والأكاديمية) مع إظهار عدد دعوات الضيوف، والإبقاء على الخصم المالي المباشر في حركة الدفع دون تعقيد أكواد الكوبونات.
  3. **تحرير نظام تجميد الاشتراكات (Flexible Unrestricted Freeze):**
     - إزالة القيود البرمجية المشددة (`allowedFreezes` و `allowanceDays`) من `src/core/services/subscriptions.service.ts` لتمكين موظف الاستقبال والإدارة من تجميد الاشتراك بمرونة تامة وبناءً على التقدير البشري دون رسائل خطأ مانعة.
     - الحفاظ التام على أرشفة وتوثيق سجل التجميد وفتراته وتمديد نهاية الاشتراك تلقائياً لضمان الشفافية وحسابات التقارير.
  4. **الفحص والتحقق:**
     - خلو تام من أخطاء TypeScript في الواجهة والسيرفر (`npm run typecheck` و `npm run typecheck:server`).
     - اجتياز جميع اختبارات النظام الـ 768 في 80 ملف اختبار (`npm test`).
     - بناء الحزمة التنفيذية `dist-exe/GymSystem.exe` و `dist-exe/GymGate.exe` بنجاح وتحديث وثائق المشروع.

### TASK-232: إعادة هيكلة وتبسيط لوحة التحكم الرئيسية (Dashboard 2.0: Pulse, Finance, Operations) (Done)
- **المطلب الأساسي:** «والداش بورد الرئيسيه برضو معقده بالنسبالي جدا ومش مفهومه».
- **التشخيص:** كانت شاشة لوحة التحكم القديمة مكدسة بأكثر من 20 بطاقة وودجت مكدسة في صفحة واحدة عمودية طويلة تصعب القراءة والمتابعة اليومية لمدير الصالة أو موظف الاستقبال، مع تداخل مؤشرات الماليات والأرباح وحركة الصالة والتنبيهات.
- **التنفيذ والمعالجة في `src/pages/dashboard-page.tsx`:**
  1. **إعادة هيكلة ذكية إلى 3 طرق عرض تخصصية منفصلة وسلسة:**
     - **عرض `pulse` (⚡ نبض الجيم اليوم - الافتراضي):**
       - 4 بطاقات بصرية بارزة ونقية (صافي دخل اليوم، حضور الصالة والتواجد اللحظي، الاشتراكات السارية، وتنبيهات التجديد).
       - منصة إجراءات سريعة فورية في متناول اليد (تسجيل حضور باركود، اشتراك جديد، تسجيل دفعة مالية، حجز حصة، إضافة عضو).
       - كارت حركة الدخول الأخيرة المباشرة (`RecentCheckInsCard`) جنباً إلى جنب مع كارت الاشتراكات التي أوشكت على الانتهاء (`ExpiringCard`).
       - زر تواصل سريع ذكي بنقرة واحدة عبر واتساب مع صياغة رسالة تذكير راقية لكل مشترك قارب اشتراكه على الانتهاء.
     - **عرض `finance` (💰 المالية والأرباح):**
       - مؤشرات قائمة الدخل وصافي الربح / الخسارة مع هوامش الربحية.
       - بطاقات توزيع مصادر الدخل (اشتراكات، متجر، مدربين، إيرادات أخرى).
       - منحنى التدفق المالي التفاعلي (`SeriesChart`) يوضح الإيرادات مقابل المصروفات عبر الزمن.
       - ملخص أرصدة الخزينة ويوميات الصناديق.
     - **عرض `operations` (📈 حركة الصالة والنمو):**
       - أوقات الذروة وتوزيع الحضور على مدار ساعات اليوم.
       - أعياد ميلاد اليوم والأسبوع لتعزيز ولاء المشتركين وتهنئتهم.
       - الحصص التدريبية القادمة ومتابعة حجز المقاعد.
       - حركة مبيعات المتجر والمنتجات الأكثر مبيعاً ونمو العضويات الجديدة.
  2. **الفحص والتحقق:**
     - نجاح `npm run typecheck` و `npm run typecheck:server` بصفر أخطاء.
     - نجاح كافة اختبارات النظام (768/768 اختبار في 80 جناح اختبار).
     - بناء الحزمة التنفيذية `dist-exe/GymSystem.exe` و `GymGate.exe` بنجاح وتضمين الواجهات المحدثة.

### TASK-231: إعادة هيكلة وتطوير الواجهة الثابتة لكافة الشاشات (Side Panel + Header + Ticker) (Done)
- **المطلب الأساسي:** «شكل side Panel مش عاجبني حاسه عقيم ف اقترح عليا تعديل ليه» + «ابدء ولو ممكن تعمل برضو باقي الحاجات الي بتبقى ثابته ف كل الصفحات وف السيستم كلو».
- **التنفيذ:**
  1. **الشريط الجانبي (`src/components/layout/sidebar.tsx`):** تصميم زجاجي فاخر، بحث فوري لحظي في كافة الشاشات، شريط الوصول السريع لأهم 4 شاشات، شارات حية لعدد المتواجدين بالجيم والوردية المفتوحة، ومنصة عائمة موحدة للمستخدم والدعم الفني.
  2. **الشريط العلوي (`src/components/layout/header.tsx`):** زر تفعيل/إلغاء ملء الشاشة بنقرة واحدة (⛶ Fullscreen)، كبسولة حية بعدد المتواجدين بالصالة، كبسولة حية لوردية الخزينة، وتدرجات لونية عصرية.
  3. **شريط الأخبار (`src/components/layout/news-ticker.tsx`):** إضافة زر إخفاء/إظهار ذكي لتوفير مساحة رأسية وحفظ التفضيل محلياً.
  4. **الفحص والتحقق:** اجتياز 768/768 اختبار (80 ملف) بنسبة 100%، خلو تام من أخطاء TypeScript، وإعادة تجميع الحزمة التنفيذية `dist-exe/GymSystem.exe` و `GymGate.exe`.

### TASK-230: منظومة تتبع الأكاديميات وإخطارات أولياء الأمور وترقيات الأحزمة وكشف الحساب المالي الموحد للمدرب (Done)
- **المطلب الأساسي:** «اعمل 3 و4 حاليا» (العنصر 3: منظومة الأكاديميات ومتابعة أولياء الأمور وترقيات الأحزمة + العنصر 4: كشف الحساب المالي الموحد للمدرب).
- **التنفيذ:**
  1. **قاعدة البيانات والهجرة (Migration v63 في `src/db/migrations.ts`):** إنشاء جدول `member_belt_gradings` مع الفهارس.
  2. **خدمة ترقيات الأحزمة وإخطارات أولياء الأمور (`src/core/services/belt-gradings.service.ts`):** إدارة اختبارات الأحزمة، تصدير الشهادات، وتوليد رسائل واتساب لأولياء الأمور.
  3. **كشف الحساب المالي الموحد للمدرب (`src/core/services/trainers.service.ts`):** تجميع حصص التدريب الخاص PT، حصص الأكاديميات المكتملة، والسلف والمسحوبات مع حساب الرصيد التراكمي اللحظي وسجلات الدائن والمدين.
  4. **واجهة الأكاديميات وإخطارات الحضور وترقيات الأحزمة (`src/components/classes/belts-tab.tsx` و `group-roster-modal.tsx`):** تبويب مخصص للأحزمة بـ 6 رياضات قتالية، شهادة ترقية معتمدة للطباعة، إرسال تهنئة لواتساب ولي الأمر، وإخطار حضور فوري للبطل في حصة الأكاديمية.
  5. **واجهة كشف الحساب المالي الموحد للمدرب (`src/components/classes/trainer-statement-modal.tsx` و `trainers-tab.tsx`):** نافذة منبثقة مع فلاتر التاريخ، بطاقات إحصائية للمستحقات والمنصرف وصافي الرصيد، جدول حركة مالي تراكمي، سداد سريع لدفعة، تصدير Excel، طباعة، وإرسال الكشف كرسالة واتساب تفصيلية.
  6. **الفحص والتحقق:** اجتياز 768/768 اختبار (80 ملف) بنسبة 100%، خلو تام من أخطاء TypeScript، وإعادة بناء الحزمة التنفيذية `dist-exe/GymSystem.exe` و `GymGate.exe`.

### TASK-229: تصحيح احتساب وعرض سعر باقات واشتراكات الأكاديمية (علاج مشكلة 500 -> 50000) (Done)
- **المطلب الأساسي:** «ف قسم الأكاديميه عملت اشتراك اتحسب ب آلاف بدل المئات مع اني كنت كاتب السعر 500 اتحسب 50000»
- **التشخيص الجذري:**
  1. في نافذة إنشاء حصة جديدة وباقة متكاملة (`src/components/classes/classes-tab.tsx:796`)، كان الكود يضرب سعر الباقة المدخل بالجنيه في 100 خطأً (`price: form.planPrice ? Math.round(Number(form.planPrice) * 100) : 0`).
  2. كانت دالة `createPlan` في `plans.service.ts` تستقبل القيمة (50000) وتخزنها مباشرة في جدول باقات العضوية `membership_plans.price` بوحدة الجنيه (Major unit) فيصبح سعر الباقة 50 ألف جنيه بدلاً من 500 جنيه.
  3. عند تسجيل اشتراك جديد للعضو في باقة الأكاديمية، يتم سحب السعر من الباقة كـ 50000 جنيه، فيحسب النظام المبالغ بالآلاف وتصل إلى 5,000,000 قرش.
  4. في شاشة الحصص كارت الباقة المرتبطة (`classes-tab.tsx:412`)، كان الكود يقسم `c.planPrice / 100` اعتقاداً خاطئاً بأنه بالقرش.
  5. في `classes.service.ts:1229` تقرير أرباح الحصص، كان `r.plan_price` يعامل كأنه بالقروش بدلاً من الجنيه.
- **التنفيذ والمعالجة:**
  1. **تصحيح إرسال سعر الباقة في شاشة الأكاديميات (`src/components/classes/classes-tab.tsx`):**
     - تعديل إرسال السعر ليكون بالجنيه مباشرة دون الضرب في 100 (`price: form.planPrice ? Math.round(Number(form.planPrice)) : 0`).
     - تعديل عرض سعر الباقة المقترنة بالحصة ليكون بالجنيه الفعلي دون القسمة على 100 (`(${c.planPrice} ج.م)`).
  2. **تصنيف الباقات وحسابات أرباح الحصص (`src/core/services/classes.service.ts`):**
     - إضافة `category: "academy"` صراحةً عند إنشاء باقة اشتراك جديدة عبر دالة `createClassWithPackage`.
     - في دالة تقرير أرباح ومستحقات الحصص (`listClassProfits`)، تحويل `r.plan_price` (المخزن بالجنيه) إلى قروش (`Math.round(num(r.plan_price) * 100)`) ليتطابق مع القروش المقررة لأتعاب المدرب `trainer_fee_minor`، مما يضمن حساب صافي الأرباح بدقة رياضية 100%.
  3. **هجرة تلقائية لترميم البيانات المتأثرة (Migration v62 في `src/db/migrations.ts`):**
     - فحص وإصلاح أي باقات أكاديمية مرتبطة بحصص تم إنشاؤها بالخطأ بضرب 100، وتخفيضها إلى سعرها الحقيقي بالجنيه (`price = ROUND(price / 100, 2)`).
     - تصحيح أسعار اشتراكات الأعضاء المقترنة بتلك الباقات التي تضخمت بالخطأ.
     - تصحيح قيود المدفوعات ودفتر الخزينة المالي المقترن بتلك الاشتراكات تلقائياً فور إقلاع السيرفر.
  4. **الفحص والتأكيد:**
     - تحديث اختبارات `tests/classes.test.ts` واختبارات الاستعادة والهجرة.
     - اجتياز اختبارات النظام بالكامل بنجاح 764/764 (79 ملف اختبار).
     - بناء الحزمة التنفيذية `dist-exe/GymSystem.exe` و `GymGate.exe`.

### TASK-228: إلغاء وحجب جزء InBody والقياسات البدنية من النظام بناءً على توجيه صريح من المستخدم (Done)
- **المطلب الأساسي:** «الغي جزء in body من السيستم ومتحطهاش تاني غير لما يبقى فيه كلام صريح مني»
- **التنفيذ:**
  1. **حذف تبويب InBody من ملف المشترك (`src/pages/member-profile/index.tsx`):**
     - إزالة استيراد `InbodyTab` وحذفه نهائياً من مصفوفة التبويبات `ALL_TABS`.
     - إزالة العرض المشروط `{tab === "inbody" && <InbodyTab ctx={ctx} />}`.
  2. **إزالة إجراء الفحص السريع (`src/pages/member-profile/quick-actions.tsx`):**
     - إزالة خيار `addMeasurement` من شريط الإجراءات السريعة ومن النوع `QuickAction`.
  3. **إزالة كارت آخر قياسات InBody من تبويب النظرة العامة (`src/pages/member-profile/tabs/overview-tab.tsx`):**
     - إزالة استدعاء وتعريف مكون `RecentInbodyCard` من شبكة النظرة العامة لملف العضو.
  4. **إزالة خيار التفعيل من لوحة المطور (`src/pages/developer-page.tsx`):**
     - إزالة مفتاح تبديل خاصية InBody من لوحة تحكم المطور.
  5. **الفحص والتحقق:**
     - خلو واجهات النظام بالكامل من أي ذكر أو وصول لـ InBody.
     - اجتياز اختبارات النظام بالكامل بنجاح 764/764 واكتمال فحص TypeScript (0 أخطاء).
     - بناء الحزمة التنفيذية الحديثة الخالية من InBody (`dist-exe/GymGate.exe`).

### TASK-227: تدقيق وتطوير منظومة الإعدادات والرقابة والصلاحيات وسجل التدقيق والنسخ الاحتياطي (الجزء الثاني عشر - الختامي) (Done)
- **المطلب الأساسي:** «فحص وتطوير منظومة الرقابة والتدقيق الأمني وإعدادات النظام وإدارة المستخدمين والصلاحيات والنسخ الاحتياطي (/settings و /users و /audit و /backups) برمجياً وتصميمياً، وإضافة محرك بحث نصوص متعدد الأعمدة لسجل الرقابة، وتصدير إكسيل لسجل التدقيق الأمني، وتصدير إكسيل لقائمة المستخدمين، والتحقق التام من صلابة خطة استعادة البيانات واختبارات الكوارث»
- **التنفيذ:**
  1. **محرك بحث وتصفية سجل العمليات والتدقيق الأمني (`src/core/services/audit.service.ts`):**
     - إضافة حقل `search` إلى `AuditListQuery` ودعم استعلام نصي ديناميكي يبحث في اسم المستخدم، نوع الكيان (`entity_type`)، ومعرّف الكيان (`entity_id`).
  2. **تطوير واجهة سجل الرقابة والتدقيق الأمني (`src/pages/audit-page.tsx`):**
     - إضافة صندوق بحث تفاعلي لحظي مع Debounce في شريط أدوات السجل.
     - إضافة زر تصدير سجل التدقيق بالكامل إلى Excel (`downloadCsvWithBom`) بترميز عربي UTF-8 BOM وتفاصيل العمليات والمستخدمين والبيانات الوصفية.
  3. **تطوير شاشة المستخدمين وفريق العمل (`src/components/staff/users-tab.tsx`):**
     - إضافة زر تصدير قائمة المستخدمين وكود الموظف والأدوار والحالة إلى Excel بنقرة واحدة.
  4. **جاهزية واستقرار الإعدادات والنسخ الاحتياطي ومزامنة الفروع (`SettingsPage`):**
     - التحقق من تكامل كافة التبويبات (عامة، قوالب الإيصالات، قارئ الباركود، بوابة واتساب، الشبكة والمزامنة، النسخ الاحتياطي واستعادة البيانات، والتراخيص).
     - التحقق من اجتياز اختبارات مناورة الكوارث واستعادة البيانات (`backup-drill.test.ts` و `backup-restore-integration.test.ts`) بنسبة دقة وسلامة 100%.
  5. **الفحص والتحقق الكامل لكافة أجزاء المنظومة الـ 12:**
     - اجتياز اختبارات الـ 79 ملفاً بالكامل (764/764 اختباراً).
     - اجتياز فحص الـ TypeScript للعميل والخادم (0 أخطاء).
     - مزامنة كافة أرقام التوثيق عبر `npm run sync:docs`.
     - بناء الحزمة التنفيذية للمكتب `dist-exe/GymGate.exe` و `GymSystem.exe`.

### TASK-226: إعادة هيكلة وتطوير بوابة المشتركين الذكية والخدمة الذاتية وتجربة العضو (الجزء الحادي عشر) (Done)
- **المطلب الأساسي:** «فحص وإعادة هيكلة وتطوير بوابة المشتركين الرقمية والخدمة الذاتية وتجربة العضو على الموبايل (/portal) برمجياً وتصميمياً، وتمكين حفظ البطاقة الذكية QR كصورة على هاتف العضو بنقرة واحدة، ونسخ رابط البطاقة الرقمية، والعمل بدون إنترنت عبر التخزين المؤقت المحلي Offline Pass، وعرض الكثافة اللحظية لصالة التمارين»
- **التنفيذ:**
  1. **حفظ كارت العضوية الرقمي الذكي كصورة (`downloadQrImage`):**
     - زر تحميل وحفظ كارت العضوية بصيغة PNG عالية الدقة بنقرة واحدة مباشرة إلى ألبوم الصور على هاتف العضو سواء في وضع الاتصال المباشر أو وضع عدم الاتصال (Offline Pass).
  2. **نسخ رابط البطاقة الرقمية بنقرة واحدة (`copyProfileLink`):**
     - زر سريع لنسخ الرابط الشخصي المشفر للبطاقة الرقمية مع مؤشر تأكيد لحظي (`تم النسخ`).
  3. **تأمين وموثوقية التجربة بدون إنترنت (PWA & Offline Pass):**
     - تحسين العرض الاحتياطي في حال انقطاع السيرفر عبر قراءة الكارت المحفوظ محلياً بـ localStorage مع الحفاظ على صلاحية تسجيل الحضور عند الوصول للاستقبال.
  4. **الفحص والتحقق:**
     - اجتياز اختبارات بوابة المشتركين والتشفير وحساب الكثافة اللحظية (3/3) في `tests/member-portal.test.ts`.

### TASK-225: إعادة هيكلة وتطوير منظومة القياسات البدنية و InBody ومؤشرات التحول (الجزء العاشر) (Done)
- **المطلب الأساسي:** «فحص وإعادة هيكلة وتطوير منظومة القياسات البدنية وInBody ومؤشرات التحول البدني برمجياً وتصميمياً، وإضافة كروت مقارنة التطور والتحول البدني (فارق الوزن، الدهون، والكتلة العضلية)، وإرسال التقرير البدني المنسق للعضو على واتساب بنقرة واحدة، وتصدير إكسيل لكافة القياسات، وحذف القياسات الخاطئة بصلاحية معتمدة وتأكيد»
- **التنفيذ:**
  1. **كروت مؤشرات التطور البدني والتحول (Evolution KPI Cards):**
     - 4 كروت إحصائية تفاعلية أعلى تبويب InBody بمقارنة لحظية ذكية بين أحدث قياس والقياس السابق (أو القياس الأولي): الوزن الحالي مع الفارق الصافي، نسبة الدهون %، الكتلة العضلية، ومؤشر كتلة الجسم BMI.
  2. **مشاركة التقرير البدني الشامل على واتساب (`onShareWhatsApp`):**
     - توليد رسالة واتساب منسقة باحترافية تحتوي كافة مقاسات الجسم (الوزن، الدهون، العضلات، مؤشر BMI، محيطات الوسط والصدر والذراع والفخذ، وملاحظات المدرب مع رسالة تشجيعية حماسية) وفتحها بنقرة واحدة على هاتف العضو.
  3. **تصدير سجل القياسات إلى Excel (`onExportAssessments`):**
     - زر بنقرة واحدة لتصدير سجل قياسات العضو بالكامل إلى ملف CSV مشفر بـ UTF-8 BOM.
  4. **حذف القياس الخاطئ (`ConfirmDialog` & `deleteAssessment`):**
     - زر حذف القياس للمدراء وأصحاب الصلاحية عبر نافذة تأكيد آمنة وتحديث فوري للمخطط الزمني بدون إعادة تحميل الصفحة.

### TASK-224: إعادة هيكلة وتطوير منظومة الـ CRM والعملاء المحتملين وفترات التجربة ورسائل واتساب (الجزء التاسع) (Done)
- **المطلب الأساسي:** «فحص وإعادة هيكلة وتطوير منظومة إدارة علاقات العملاء والتسويق وفترات التجربة ورسائل واتساب (/crm و /messages) برمجياً وتصميمياً، وإضافة مؤشرات أداء الـ CRM الحية، وإمكانية محادثة واتساب المباشرة للعملاء المحتملين والمشتركين بالتجربة بنقرة واحدة، وتصدير إكسيل لكافة السجلات، وتصدير سجل الرسائل الصادرة»
- **التنفيذ:**
  1. **لوحة مؤشرات الأداء الحية للـ CRM في `src/pages/crm-page.tsx`:**
     - 4 بطاقات KPI احترافية (إجمالي العملاء المحتملين، معدل التحويل لعضوية %، متابعات مستحقة اليوم، فترات تجربة نشطة).
  2. **تطوير جدول العملاء المحتملين (`src/pages/leads-tab.tsx`):**
     - زر محادثة واتساب مباشرة بنقرة واحدة لكل عميل محتمل (`buildWhatsAppDirectUrl`).
     - زر تصدير سجل العملاء المحتملين بالكامل إلى Excel.
  3. **تطوير جدول الجلسات التجريبية (`src/pages/trials-tab.tsx`):**
     - زر محادثة واتساب مباشرة لكل مشارك في الجلسات التجريبية.
     - زر تصدير سجل فترات التجربة بالكامل إلى Excel.
  4. **تطوير سجل الإرسال الشامل لواتساب (`src/pages/messages-page.tsx`):**
     - زر تصدير سجل الرسائل الشامل (WhatsApp Outbox) إلى Excel بترميز عربي UTF-8 BOM.

### TASK-223: إعادة هيكلة وتطوير منظومة المصروفات وسندات الصرف المالي وإدارة الفئات (الجزء الثامن) (Done)
- **المطلب الأساسي:** «فحص وإعادة هيكلة وتطوير منظومة المصروفات وسندات الصرف المالي وإدارة الفئات (/expenses) برمجياً وتصميمياً، وإضافة مؤشرات أداء الإنفاق الذكية (اليوم والشهر وأعلى فئة إنفاقاً والمنصرف النقدي)، وتكامل سندات الصرف الرسمية المعتمدة (VoucherActions) بنقرة واحدة لتحميل وطباعة PDF مع رمز التحقق، ودعم فلترة الحالة، وتصدير إكسيل لكافة المصروفات»
- **التنفيذ:**
  1. **سندات الصرف المالي الرسمية للمصروفات (`Vouchers & Document Numbers`):**
     - إضافة `"expense"` إلى أنواع المستندات المعتمدة `DocKind` برقم تسلسلي مرجعي (`EXP-YYYY-XXXXXX`).
     - بناء محرك سند الصرف المالي `buildExpense` في `vouchers.service.ts` لطباعة سند صرف نقدية / مصروف معتمد شاملاً (رقم السند، تاريخ الصرف، المبلغ بالأرقام والتفقيط بالجنيه، اسم المستلم/المسجل، فئة المصروف، طريقة الدفع، والبيان والوصف التفصيلي).
     - تمكين طباعة وتوليد PDF فوري لسند المصروف في `VoucherActions` بنقرة واحدة.
  2. **محرك إحصائيات المصروفات اللحظي (`expenseStats`):**
     - خدمة `expenseStats` لحساب إجمالي مصروفات اليوم وعددها، إجمالي مصروفات الشهر وعددها، المنصرف النقدي من الخزينة، وأعلى فئة إنفاقاً ومبلغها في استعلامات تجميعية فورية.
     - ربط الخدمة عبر RPC `expenses.expenseStats` وواجهة العميل `api.expenses.stats()`.
  3. **لوحة مؤشرات المصروفات والصفحة (`src/pages/expenses-page.tsx`):**
     - 4 بطاقات KPI احترافية (مصروفات اليوم، مصروفات الشهر، أعلى فئة إنفاقاً، المنصرف النقدي).
     - شريط فلاتر متعدد: بحث، من تاريخ إلى تاريخ، الفئة، طريقة الصرف، وفلتر الحالة (الكل · سارية · ملغاة).
     - عمود الحالة مع شارة ملونة (`سارية` / `ملغاة`).
     - زر `VoucherActions` في عمود الإجراءات بنقرة واحدة لطباعة وتحميل سند الصرف PDF لكل مصروف.
     - زر تصدير سجل المصروفات بالكامل إلى Excel (`downloadCsvWithBom`) بترميز UTF-8 BOM.

### TASK-222: إعادة هيكلة وتطوير منظومة شؤون الموظفين والرواتب وسندات الصرف والإجازات (الجزء السابع) (Done)
- **المطلب الأساسي:** «فحص وإعادة هيكلة وتطوير منظومة شؤون الموظفين والرواتب وسندات الصرف وسجل الحضور والانصراف (/employees و /hr) برمجياً وتصميمياً، وتكامل مؤشرات الأداء الحية لفريق العمل، وبحث وفلترة دليل الموظفين، وتصدير إكسيل لكافة السجلات، وفلاتر حالة مسير الرواتب، وسجل الإجازات والسلف»
- **التشخيص والتنفيذ:**
  1. **لوحة مؤشرات الأداء الحية للموظفين (Live HR Dashboard) في `src/pages/employees-page.tsx`:**
     - 5 بطاقات مؤشرات حية في أعلى الصفحة:
       - `إجمالي فريق العمل`: عدد الموظفين النشطين مع شارة الحالة.
       - `على رأس العمل الآن (On-Duty)`: عدد الموظفين الحاضرين حالياً بالمنشأة الذين لم يسجلوا انصرافاً بعد.
       - `فاتورة رواتب الشهر`: إجمالي صافي الرواتب المستحقة للشهر الحالي.
       - `سلف جارية مستحقة`: إجمالي مبالغ السلف المفتوحة الجاري خصمها.
       - `طلبات إجازة معلقة`: عداد الطلبات التي تنتظر قرار الإدارة مع شارة تنبيه ذكية على تبويب الإجازات.
  2. **تطوير دليل الموظفين (`EmployeesTab`):**
     - شريط بحث فوري ذكي بالاسم أو الهاتف أو الدور الوظيفي أو التخصص.
     - فلاتر سريعة متعددة: القسم (رجال/سيدات/عام)، الحالة (نشط/غير نشط)، ونظام الراتب (شهري/يومي/بالحصة/مخصص).
     - تمييز حسابات النظام المرتبطة بشارة مخصصة (`حساب نظام`).
     - عرض مواعيد الوردية الرسمية بوضوح (`shiftStart - shiftEnd`).
     - زر تصدير دليل كادر العمل بالكامل إلى إكسيل (`downloadCsvWithBom`) بترميز UTF-8 BOM.
  3. **تطوير مسير الرواتب الشهرية (`SalarySummaryTab`):**
     - بطاقات ملخص إحصائي شامل لفاتورة الرواتب (إجمالي الصافي، المصروف فعلاً، المعلق بانتظار الصرف، الأساسي، الحوافز، والخصومات والسلف).
     - أزرار فلترة سريعة لحالة الراتب (`الكل` · `بانتظار الصرف` · `تم الصرف بنجاح` · `غير مُصرّح`).
     - زر تصدير كشف مسير الرواتب الشهري المعتمد إلى إكسيل.
  4. **تطوير شاشة السلف المالية (`AdvancesTab`):**
     - بطاقات ملخص توضح إجمالي السلف المفتوحة والمستردة وعددها لهذا الشهر.
     - زر تصدير كشف سلف الموظفين إلى إكسيل.
  5. **تطوير سجل الحضور والانصراف والإجازات (`AttendanceTab` & `LeavesTab`):**
     - زر تصدير سجل الحضور والانصراف الشهري لكافة الموظفين إلى Excel مع ساعات العمل الفعلي وبيان التأخير.
     - فلاتر سريعة لحالة الإجازات (`الكل` · `قيد الانتظار` · `معتمدة` · `مرفوضة` · `ملغاة`).
     - زر تصدير سجل الإجازات إلى Excel.
  6. **الفحص والتحقق:**
     - اجتياز اختبارات شؤون الموظفين والرواتب وسندات الصرف (51/51 اختباراً) في `tests/employees-hr.test.ts` و `tests/employees.test.ts` و `tests/employee-doc-numbers-and-filters.test.ts` و `tests/trainer-employee-sync-payslip.test.ts`.
     - اجتياز اختبارات النظام بالكامل (763/763 عبر 79 ملفاً).
     - اجتياز فحص الـ TypeScript للعميل والخادم بنجاح (0 أخطاء).
     - بناء البرنامج التنفيذي المحدث `dist-exe/GymGate.exe` و `dist-exe/GymSystem.exe`.

### TASK-221: إعادة هيكلة وتطوير منظومة الخزينة وحركات الورديات والتقارير المالية (الجزء السادس) (Done)
- **المطلب الأساسي:** «فحص وإعادة هيكلة وتطوير منظومة الخزينة والورديات اليومية ودفتر الأستاذ المالي (/treasury و /cash) برمجياً وتصميمياً، وتكامل حاسبة عد الفئات النقدية الذكية، ومحضر وسند استلام وتسليم الوردية الفوري مع خيارات الطباعة وPDF، وكروت أوعية السيولة الحية، وتصدير إكسيل لجميع سجلات الخزينة»
- **التشخيص والتنفيذ:**
  1. **شاشة الخزينة النقدية والورديات اليومية (`src/pages/cash-page.tsx`):**
     - **حاسبة عد النقدية التفاعلية (Smart Denomination Calculator):** أداة مدمجة لعد فئات العملات الورقية المصرية (200، 100، 50، 20، 10، 5، 1 ج.م) مع احتساب لحظي فوري للإجمالي وزر ذكي بنقرة واحدة `[ ⚡ اعتماد الرصيد المعدود ]` لملء حقل الجرد آلياً ومنع الأخطاء الحسابية للكاشير.
     - **محضر وسند إقفال الوردية (`VoucherActions`):** إضافة عمود مخصص في جدول الورديات المغلقة يتيح تحميل وطباعة سند محضر إقفال الخزينة مباشرة بصيغة PDF معتمدة.
     - **نافذة تأكيد وإيصال الإقفال الفورية (`ClosingSuccessModal`):** تنبثق تلقائياً فور إقفال الوردية لعرض كشف حساب الوردية (رقم الإقفال، الرصيد المتوقع، الفعلي المعدود، العجز أو الفائض، والملاحظات) مع إمكانية الطباعة الفورية أو حفظ PDF.
     - **تحسين سحب المالك من الدرج:** عرض النقدية المتوقعة حالياً بالصندوق مع أزرار نسب مئوية سريعة (25%، 50%، 75%، كامل المتاح) بنقرة واحدة.
     - **تصدير سجل الورديات إلى Excel:** زر مباشر في ترويسة الجدول لتصدير سجل الورديات شاملاً أرقام الإقفال والمواعيد وفروق الجرد بترميز عربي UTF-8 BOM.
  2. **صفحة الخزينة العامة وسجل القيود (`src/pages/treasury/index.tsx`):**
     - **كروت أوعية السيولة النقدية الحية (Live Liquidity Vaults):** 5 بطاقات مؤشرات أداء رئيسية حية في أعلى الصفحة تعرض:
       - `خزينة الجيم النقدية`: الكاش الفعلي المتوفر في درج الجيم.
       - `خزينة المتجر النقدية`: الكاش الفعلي المتوفر في درج المتجر.
       - `المحافظ الإلكترونية`: أرصدة فودافون كاش وإنستاباي.
       - `البطاقات والبنك`: المدفوعات والبطاقات البنكية وفيزا.
       - `صافي السيولة النقدية المتاحة`: إجمالي السيولة المحققة المتاحة.
     - **تطوير دفتر الأستاذ وسجل القيود (`TreasuryLedgerPanel`):**
       - أزرار فلترة سريعة ذكية (Filter Pills) لنوع القيد (`الكل` · `تحصيل مدفوعات` · `سند صرف / مصروف` · `استرداد مالي` · `تسوية وإلغاء دفعة`).
       - زر تصدير سجل القيود المحاسبية بالكامل إلى إكسيل (CSV UTF-8 BOM).
     - **تطوير شاشة أداء الكاشير (`CashierPerformancePanel`):**
       - شارة نسبة المطابقة والدقة لكل كاشير (`100% مطابقة`).
       - زر تصدير تقرير أداء ومقارنة الكاشير إلى إكسيل.
  3. **الفحص والتحقق:**
     - اجتياز اختبارات الخزينة وسندات الإقفال وقائمة الدخل (54/54 اختباراً) في `tests/cashier-treasury-filters.test.ts` و `tests/finance.test.ts` و `tests/vouchers.test.ts` و `tests/financial-reports-suite.test.ts`.
     - اجتياز جميع اختبارات النظام الكاملة (763/763 عبر 79 ملفاً).
     - فحص الـ TypeScript (عميل وخادم) بنجاح 0 أخطاء.
     - بناء البرنامج التنفيذي المحدث `dist-exe/GymGate.exe` و `dist-exe/GymSystem.exe`.

### TASK-220: إعادة هيكلة وتطوير منظومة المتجر ونقاط البيع POS والمخزون والديون (الجزء الخامس) (Done)
- **المطلب الأساسي:** «فحص وإعادة هيكلة وتطوير منظومة المتجر ونقاط البيع POS والمخزون (/store) برمجياً وتصميمياً، وتكامل قارئ الباركود مع الإضافة التلقائية، وخصومات الفاتورة المباشرة، وتنبيهات ديون الأعضاء، وإيصال البيع مع خيارات الطباعة وواتساب، والسداد السريع لديون المشتركين»
- **التشخيص والتنفيذ:**
  1. **ترويسة ومؤشرات أداء متطورة لصفحة المتجر (`src/pages/store-page.tsx`):**
     - إضافة 4 بطاقات مؤشرات حية (KPI Cards) من واقع الخادم (`api.store.stats`):
       - `مبيعات اليوم`: إجمالي الإيراد وعدد المبيعات المنفذة اليوم.
       - `أرباح اليوم المحققة`: صافي الهامش الربحي المحقق اليوم بالجنيه.
       - `نواقص المخزون`: تنبيه لحظي بعدد السلع التي اقتربت أو نزلت عن الحد الأدنى.
       - `ديون المتجر الآجلة`: إجمالي المديونيات غير المسددة على الأعضاء وعدد الحالات.
     - إضافة ترويسة عصرية وشريط إجراءات سريع: `[ ⚡ نقطة بيع سريعة POS ]` و `[ 🚚 فواتير المشتريات والموردين ]`.
     - تنقية التبويبات إلى 7 مسارات واضحة وسلسة: `pos` (نقطة البيع)، `products` (المنتجات)، `sales` (سجل المبيعات)، `returns` (المرتجعات)، `debts` (الديون والشكك)، `movements` (حركة المخزون)، `reports` (التقارير).
  2. **تطوير نقطة البيع السريعة (`PosTab`):**
     - **تكامل قارئ الباركود الذكي:** حقل باركود تلقائي التركيز مع خاصية الإضافة الفورية للسلة بنقرة زر Enter أو مسح قارئ الباركود دون الحاجة للمس الفأرة.
     - **أزرار تصفية الأقسام (Category Pills):** أزرار تصفية فورية تشمل `الكل`، `نواقص المخزون`، والتصنيفات الديناميكية للمنتجات.
     - **بطاقات المنتجات وشارات التوافر:** عرض عصرية للمنتجات بشارات توافر لونية ذكية (`🟢 متوفر`، `⚠️ منخفض`، `🔴 نفد`).
     - **سلة مشتريات حديثة ومتقدمة:** متحكمات كمية تفاعلية (+ / -)، شارة إجمالي عدد العناصر، زر إفراغ السلة السريع، واختيار طريقة الدفع (نقدي، بطاقة، محفظة إلكترونية).
     - **أزرار خصم جاهزة ومباشرة:** خيارات خصم سريعة (`5 ج.م`، `10 ج.م`، `20 ج.م`، `50 ج.م`، `10%`) بالإضافة لحقل الخصم الحر.
     - **فحص مديونية العضو السابقة:** استعلام فوري عن ديون العضو بمجرد اختياره وعرض تنبيه بارز (`⚠️ مديونية سابقة على العضو: X ج.م`) لتمكين الكاشير من ضبط البيع الآجل.
     - **نافذة إيصال البيع الفورية (`SaleCompletedModal`):** تنبثق تلقائياً بعد إتمام الفاتورة لتوفر طباعة بون حراري مباشر، تحميل PDF، أو إرسال الإيصال المنسق فوراً إلى واتساب العضو.
  3. **تطوير شاشة المنتجات (`ProductsTab`):**
     - شريط بحث فوري مع أزرار تصفية سريعة (`الكل` · `⚠️ نواقص المخزون` · `النشطة` · `غير النشطة`).
     - إبراز تكلفة الشراء وسعر البيع وقيمة ونسبة هامش الربح المحقق بالجنيه المصري لكل منتج.
  4. **تطوير شاشة الديون والشكك (`DebtsTab`):**
     - شريط بحث سريع للأعضاء وبانر إجمالي الديون القائمة بالجنيه.
     - زر ذكي فوري داخل نافذة السداد: `[ ⚡ سداد كامل الدين ]` لملء المبلغ المتبقي بالكامل بنقرة واحدة وتوثيقه محاسبياً في الخزينة.
  5. **الفحص والتحقق:**
     - اجتياز اختبارات المتجر (29/29) في `tests/store.test.ts`.
     - اجتياز جميع اختبارات النظام (763/763 عبر 79 ملفاً).
     - فحص الـ TypeScript (عميل وخادم) بنجاح 0 أخطاء.
     - بناء البرنامج التنفيذي المحدث `dist-exe/GymGate.exe` و `dist-exe/GymSystem.exe`.

### TASK-219: إعادة هيكلة وتطوير منظومة الأكاديميات والحصص الرياضية والتمارين الجماعية (الجزء الرابع) (Done)
- **المطلب الأساسي:** «فحص وإعادة هيكلة منظومة الحصص والأكاديميات الرياضية والتمارين الجماعية (/classes) برمجياً وتصميمياً والتنسيق الكامل مع جدول ومستحقات المدربين وتوفير كشف الحضور الفوري»
- **التشخيص والتنفيذ:**
  1. **إعادة هيكلة وتطوير صفحة الحصص الرئيسية (`src/pages/classes-page.tsx`):**
     - إضافة ترويسة رئيسية عصرية واضحة لمنظومة الأكاديميات والتمارين الجماعية.
     - إضافة 4 بطاقات مؤشرات أداء رئيسية (KPIs) في أعلى الصفحة:
       - `إجمالي الأكاديميات`: عدد الحصص والأنشطة المسجلة مع أيقونة كأس التميز.
       - `حصص اليوم المجدولة`: عدد الجلسات التدريبية المجدولة لليوم بتوهج نيون.
       - `تستهلك رصيد اشتراكات`: الحصص المرتبطة بخصم رصيد المشتركين.
       - `السعة الاستيعابية الإجمالية`: إجمالي الطاقة الاستيعابية في الصالات والقاعات.
     - تنقية التبويبات الرئيسية إلى 3 تبويبات أساسية مركزة: `[ 🥋 سجل الأكاديميات والحصص ]`، `[ 📅 جدول المواعيد الأسبوعي ]`، و `[ 💰 أرباح ومستحقات الحصص ]`.
     - دعم التوافقية الكاملة للمدربين وخطط التدريب في حال طلبها عبر الرابط القديم.
     - إضافة زر إجرائي مباشر في الترويسة: `[ ➕ إضافة أكاديمية / حصة جديدة ]` وزر ربط سريع `[ 🥋 شؤون المدربين ]`.
  2. **تطوير وتحديث واجهة بطاقات الحصص والأكاديميات (`src/components/classes/classes-tab.tsx`):**
     - **شريط البحث والتصفية المتطور:**
       - حقل بحث فوري (`SearchInput`) بالاسم، المدرب، القاعة أو المواعيد.
       - قوائم منسدلة لأنواع الرياضات القتالية والفئات المستهدفة.
       - أزرار فلترة سريعة ذكية (Quick Filter Pills): `الكل` · `🔥 حصص اليوم` · `تستهلك رصيد` · `أكاديميات نشطة`.
     - **بطاقات الحصص العصرية (Modern Classes Grid Cards):**
       - شارات وأيقونات مخصصة لكل نشاط ورياضة قتالية (ملاكمة، كيك بوكسينغ، MMA، كاراتيه، تايكوندو، جوجيتسو، فتنس...) بألوان دلالية مميزة.
       - شارة نبض ذكية `🔥 موعد اليوم` تظهر تلقائياً للحصص التي يصادف يوم تدريبها اليوم الحالي.
       - عرض بارز لاسم المدرب ومكان التدريب/القاعة، وجدول المواعيد الأسبوعية.
       - كروت مالية واضحة لكل حصة: الباقة المرتبطة وسعرها بالجنيه + أتعاب المدرب المقررة للحصة.
       - شارة استهلاك الحصص من رصيد العضو والسعة الاستيعابية.
     - **أزرار إجرائية فورية:**
       - زر رئيسي عريض وبارز: `[ 👥 كشف الحضور والمشتركين (تحضير فوري) ]` يفتح `GroupRosterModal` مباشرة لتحضير المتدربين بضغطة زر واحدة.
       - أزرار سريعة: `[ ➕ حصة اليوم ]`، `[ 📅 تكرار أسبوعي ]`، `[ ✏️ تعديل ]`، و `[ 🗑️ حذف ]`.
  3. **الفحص والتحقق:**
     - اجتياز اختبارات الحصص (25/25) في `tests/classes.test.ts`.
     - اجتياز جميع اختبارات المشروع الكاملة (763/763 عبر 79 ملفاً بنسبة 100%).
     - فحص الـ TypeScript للواجهة والخادم بنجاح تام (0 أخطاء).
     - بناء البرنامج التنفيذي المحدث `dist-exe/GymGate.exe` و `dist-exe/GymSystem.exe`.

### TASK-218: إعادة هيكلة وتطوير منظومة المدربين: جدول المواعيد التفصيلي، الصرف المالي الفوري، وشارة التواجد اللحظي (الجزء الثالث) (Done)
- **المطلب الأساسي:** «نظام صرف سريع وسلس لفلوس المدرب + جدول مواعيد عمل تفصيلي لكل مدرب بالأيام والساعات + فحص وتنسيق الشكل والأحجام والتصميم»
- **التشخيص والتنفيذ:**
  1. **الهجرة البرمجية v61 وقاعدة البيانات (`src/db/migrations.ts`):**
     - إضافة عمود `working_schedule TEXT DEFAULT NULL` في جدول `trainers` لتخزين جدول مواعيد العمل الأسبوعية للمدرب بصيغة JSON.
  2. **الخدمات الخلفية وقاعدة البيانات (`src/core/services/trainers.service.ts`):**
     - دعم `TrainerScheduleSlot` لكل أيام الأسبوع (أيام العمل، أوقات الحضور والانصراف، وحالة النشاط).
     - معالجة وحفظ `working_schedule` تلقائياً في `createTrainer` و `updateTrainer` وقراءتها في `toTrainer`.
     - إضافة دالة `getTrainerFinancialSummary` لاحتساب:
       - مستحقات التدريب الخاص (PT) المتراكمة من الحصص المنفذة.
       - أتعاب الحصص الجماعية والأكاديميات المكتملة.
       - إجمالي المبالغ والمسحوبات المنصرفة للمدرب مسبقاً من الخزينة.
       - صافي الرصيد المالي المستحق للمدرب حالياً.
     - تسجيل الدالة في الـ RPC وربطها بالعميل `api.trainers.getFinancialSummary`.
  3. **نافذة صرف المستحقات الفورية (`TrainerPayoutModal`):**
     - جلب مستحقات المدرب التراكمية لحظياً وعرض بطاقة كشف حساب فورية (مستحقات PT، أتعاب الحصص، المنصرف سابقاً، والصافي المستحق).
     - إضافة زر ذكي فوري: `[ ⚡ تعبئة المتبقي ]` لملء المبلغ المستحق بضغطة زر واحدة دون كتابة يدوية.
     - ربط الصرف مباشرة بسحب الخزينة وتسجيل المصروف وتوثيق الرقابة وسجل الصرف.
  4. **محرر جدول المواعيد الأسبوعية في نافذة المدرب (`TrainerFormModal`):**
     - محرر أسبوعي تفصيلي للأيام الـ 7 مع تحديد أيام العمل وأوقات الحضور والانصراف لكل يوم.
     - زر سريع `[ تعميم المواعيد على الأيام النشطة ]` لنسخ ساعات أول يوم على باقي الأيام بدون تكرار الكتابة.
  5. **إعادة هيكلة وتصميم واجهة شاشة المدربين (`TrainersTab` و `TrainersPage`):**
     - **عرض البطاقات العصرية (Grid View):** كروت متناسقة المقاسات للمدربين تشمل صورة المدرب، الاسم، الرتبة، الهاتف مع زر واتساب مباشر.
     - **شارة التواجد اللحظي الذكية:** فحص آلي لميعاد عمل اليوم والساعة الحالية:
       - `🟢 متواجد الآن بالصالة`: تظهر بنبض تفاعلي أخضر عند تطابق وقت وتاريخ اليوم مع مواعيد عمل المدرب.
       - `🏖️ يوم راحة`: في أيام إجازة المدرب.
       - `⚪ غير متواجد حالياً`: خارج ساعات العمل المقررة.
     - **أزرار إجراءات سريعة على كرت كل مدرب:**
       - `[ 💵 صرف مستحقات ]`: زر زمردي مباشر لصرف الفلوس وسحبها من الخزينة.
       - `[ 📜 سجل الصرف ]`: للاطلاع على تاريخ الصرف السابق.
       - `[ 📅 جدول المواعيد / تعديل ]`: لضبط المواعيد وبيانات المدرب.
     - **شريط فلاتر وتبديل العرض:**
       - فلاتر سريعة: `الكل` · `النشطين` · `🟢 بالصالة الآن` · `رواتب (مرتبط بالموظفين)`.
       - تبديل نمط العرض بين شبكة البطاقات العصرية (Cards) والجدول التقليدي (Table).
  6. **الفحص والتحقق:**
     - إضافة اختبارات شاملة لحفظ المواعيد واحتساب المستحقات المالية في `tests/classes.test.ts`.
     - اجتياز جميع اختبارات المشروع (763/763 عبر 79 ملفاً بنسبة 100%).
     - فحص الـ TypeScript للواجهة والخادم بنجاح تام (0 أخطاء).
     - بناء البرنامج التنفيذي المحدث `dist-exe/GymGate.exe`.

### TASK-217: إعادة هيكلة وتنسيق منظومة الاشتراكات والباقات (الجزء الثاني): إحصائيات KPI، فلاتر سريعة، إجراءات فورية، وكروت باقات عصرية (Done)
- **المطلب الأساسي:** «خلينا ف الخيار الاول وافحص الموضوع كويس وشوف احسن طريقه لاعاده هيكلته وتصميمه من حيث التصميم والبرمجة - نفذ»
- **التشخيص والتنفيذ:**
  1. **الخدمات الخلفية وقاعدة البيانات (`src/core/services/subscriptions.service.ts`):**
     - دمج استعلام المبالغ المالية (`paid_minor`, `discount_minor`, `remaining_minor`) مباشرة داخل استعلام SQL في `listSubscriptions` للقضاء على مشكلة N+1 queries وتسريع التصفح.
     - دعم فلاتر سريعة مباشرة في قاعدة البيانات: `expiring` و `unpaid`.
     - إضافة دالة إحصائيات سريعة متكاملة `getSubscriptionStats` لحساب النشطين، المنتهين قريباً، المجمدين، وإجمالي الديون المتبقية.
     - تسجيل دالة `getSubscriptionStats` في الـ RPC وربطها بالواجهة الأمامية `api.subscriptions.stats()`.
  2. **إعادة هيكلة وتصميم واجهة المستخدم (`src/pages/subscriptions-page.tsx`):**
     - **3 تبويبات رئيسية مستقلة:** `[ 📋 سجل الاشتراكات ]` و `[ 🏷️ خطط الأسعار والباقات ]` و `[ 🎁 العروض والباقات المجمعة ]`.
     - **شريط مؤشرات KPI ذكي:** 4 بطاقات تفاعلية ملونة بأعلى الصفحة للأعضاء النشطين، المنتهين خلال أسبوع، المجمدين، والديون المتبقية، مع النقر للتصفية الفورية.
     - **فلاتر سريعة بنقرة واحدة (Filter Pills):** `الكل` · `🟢 النشطة` · `⚠️ أوشكت على الانتهاء` · `❄️ المجمدة` · `💰 عليها متبقي` · `🔴 المنتهية` · `📅 تبدأ قريباً` · `🚫 الملغاة`.
     - **إجراءات فورية وسريعة في كل صف بالجدول (Shortcuts):**
       - زر `[ 💵 سداد ]` مباشر وفوري لفتح نافذة سداد المستحقات.
       - زر `[ 🔄 تجديد ]` سريع للاشتراكات المنتهية.
       - زر `[ ❄️ تجميد / استئناف ]` و `[ 📄 عقد الاشتراك ]`.
     - **إعادة تصميم شبكة الباقات (`PlansGrid`):** كروت متناسقة المقاسات، تباين لوني واضح بين باقات الجيم والأكاديميات والحصص، أسعار واضحة بالجنيه، وإبراز امتيازات الباقة (دعوات الضيوف 🎟️ المربوطة بالاستقبال، أيام التجميد ❄️، وعدد الحصص).
  3. **الفحص والتحقق:**
     - إضافة اختبارات شاملة في `tests/members.subscriptions.test.ts`.
     - اجتياز جميع اختبارات المشروع (762/762 اختبار بنسبة 100%).
     - فحص الـ TypeScript بنجاح تام (0 أخطاء).
     - بناء البرنامج التنفيذي المحدث `dist-exe/GymGate.exe`.

### TASK-216: نقل وتكامل دعوات الضيوف إلى تذكرة الاستقبال اليومية (Day Pass) مع خصم الدعوة والربط بالـ CRM (Done)
- **المطلب الأساسي:** «عايزك تلغي دعوه الأشخاص من صفحه العميل وتخليها من صفحه الاستقبال دي من خلال تذكره اليوميه يعني اقدر بدل ما اخليه يدفع ف احدد الشخص الي جاي معاه وياخد منه دعوه مثلا وتتسحب من العميل الي عنده دعوات عادي ويتسجل برضو كا عميل محتمل عادي»
- **التشخيص والتنفيذ:**
  1. **إلغاء إجراء دعوة الضيف من صفحة ملف المشترك:**
     - إزالة زر دعوة الضيف ونافذة `GuestInvitationsModal` من `src/pages/member-profile/tabs/membership-tab.tsx` لمنع التشتت والازدحام.
  2. **الهجرة البرمجية v60 (`src/db/migrations.ts`):**
     - دعم `invitation_member_id` في جدول التذاكر السريعة `quick_sessions` مع الفهرسة وقيود السلامة.
  3. **الخدمات الخلفية (`src/core/services/quick-session.service.ts`):**
     - فحص رصيد اشتراك المشترك المضيف، خصم دعوة واحدة (`invitations_used + 1`)، تسجيل حركة الدعوة في `guest_invitations` وتوثيق الرقابة.
     - تسجيل دخول الضيف الفوري لقائمة المتواجدين حالياً (`live occupants`).
     - إنشاء/ربط سجل الضيف كعميل محتمل (Lead) في الـ CRM بمصدر `referral` وملاحظات توثق المشترك المضيف.
     - معالجة الدخول المجاني (0 ج.م) بسلامة تامة دون توليد قيود دفترية زائفة.
  4. **واجهة نافذة التذكرة اليومية بالاستقبال (`QuickDayPassModal`):**
     - تبديل سلس بين `[ ⚡ تذكرة مدفوعة ]` و `[ 🎟️ دعوة ضيف من مشترك ]`.
     - في وضع الدعوة: اختيار المشترك المضيف، عرض رصيد دعواته المتبقية بشارة خضراء تفاعلية، تنبيه فوري عند نفاد الرصيد، وتصفير المبالغ تلقائياً.
  5. **الفحص والتحقق:**
     - إضافة اختبارات شاملة لخصم الدعوات وربطها بالـ CRM في `tests/quick-sessions-leads.test.ts`.
     - اجتياز جميع اختبارات المشروع (761/761 اختبار بنسبة 100%).
     - فحص TypeScript (0 أخطاء).
     - بناء النسخة التنفيذية المحدثة `dist-exe/GymGate.exe`.

### TASK-215: ربط التذاكر اليومية (Day Pass) بشاشة الـ CRM وإضافة الزائر تلقائياً كعميل محتمل للمتابعة والعروض (Done)
- **المطلب الأساسي:** «عايزك تربط أن التذاكر اليوميه ف العميل يتضاف كا عميل محتمل بحيث يبقى متسجل عندي ف شاشه CRM اقدر بعد كدا اظبط الشاشه دي بحيث أن انا اتواصل معاه تاني فاهمني ؟»
- **التشخيص والتنفيذ:**
  1. **الهجرة البرمجية v60 (`src/db/migrations.ts`):**
     - إضافة عمود `lead_id TEXT REFERENCES leads(id) DEFAULT NULL` إلى جدول `quick_sessions`.
     - إنشاء فهرس `idx_quick_sessions_lead` للربط التلقائي والبحث السريع.
  2. **الخدمات الخلفية (`src/core/services/quick-session.service.ts`):**
     - دعم خاصية `autoCreateLead` (افتراضياً `true` لزوار التذاكر اليومية).
     - عند قطع تذكرة يومية لزائر، يفحص النظام رقم هاتفه:
       - إذا وجد عميلاً محتملاً مسجلاً مسبقاً بنفس الهاتف، يقوم بربط التذكرة به وإضافة نشاط زيارة `day_pass` وتحديث حالته ونشاطه دون تكراره.
       - إذا لم يكن مسجلاً، ينشئ النظام تلقائياً عميلاً محتملاً جديداً في جدول `leads` بمصدر `'walk_in'` (زيارة مباشرة) وحالة `'new'` مع توثيق نشاط الحضور في `lead_activity` وتوثيق الرقابة `LEAD_CREATED`.
     - ربط التذكرة بكود العميل المحتمل `lead_id`.
     - إضافة فلتر `leadId` لدالة استعراض الجلسات `listQuickSessions`.
  3. **واجهات المستخدم (UI & CRM):**
     - **نافذة التذكرة السريعة بالاستقبال (`QuickDayPassModal`):**
       - إبراز حقلي اسم الزائر وهاتفه للتواصل في الـ CRM.
       - إضافة خيار مفعل تلقائياً: `[✓] إضافة الزائر تلقائياً كـ عميل محتمل (Lead) في شاشة الـ CRM للمتابعة وتقديم عروض الباقات لاحقاً 🎯`.
     - **شاشة الجلسات السريعة (`QuickSessionsPage`):**
       - إضافة خيار الربط التلقائي مع الـ CRM وحفظ وتوثيق العميل.
     - **شاشة العملاء المحتملين (`LeadsTab`):**
       - إظهار شارة مميزة `⚡ تذكرة يومية` في بطاقات الـ Kanban وجدول الـ CRM لتمييز العملاء الذين دخلوا عبر تذكرة يومية.
       - في نافذة تفاصيل العميل المحتمل (`LeadDetailModal`): عرض سجل زياراته وتذاكره اليومية بالكامل بمبالغها وتواريخها، مع إمكانية التواصل المباشر معه عبر واتساب أو تحويله إلى مشترك دائم بنقرة واحدة.
  4. **الفحص والتحقق:**
     - إضافة جناح اختبار متكامل `tests/quick-sessions-leads.test.ts` واجتياز كافة الاختبارات بنجاح.
     - اجتياز جميع اختبارات المشروع (759/759 عبر 79 ملفاً بنسبة 100%).
     - فحص الـ TypeScript بنجاح تام (0 أخطاء).
     - بناء البرنامج التنفيذي المحدث `dist-exe/GymGate.exe`.

### TASK-214: إعادة هيكلة وتنسيق شاشة الاستقبال واليومية (الجزء الأول): لوحة المتواجدين حالياً، مؤقت التمرين التنازلي، زر الخروج الفوري، والتذاكر السريعة (Done)
- **المطلب الأساسي:** «نفذ وخلي يبقى فيه زي جزء مكتوب فيه الناس المتواجده ف الجيم حاليا وصورتهم تبقى موجوده ويبقى جنبهم زرار خروج زي ما انت بتقول لو خرجوا قدامي وعايز انفذ دا ويبقى فيه زي عداد الوقت الافتراضي لخروج اي عضو الي بكون محدد المده بتاعته من الاعدادات وبعد ما تخلص الجزء دا او كل الاجزاء الجايه اتاكد من تنسيق الشكل والاحجام».
- **الإنجازات المكتملة:**
  1. **الخدمات الخلفية (Backend & Attendance Service):**
     - إضافة دالة `listLiveOccupants(db, actor, branchId)` لحساب المتواجدين حالياً داخل الصالة في لحظة الاستعلام، مع استخراج مدة التمرين الافتراضية من الإعدادات (`occupancyDurationMinutes` الافتراضي 120 دقيقة أو القيمة المحددة من الإعدادات)، حساب الدقائق المنقضية بدقة، الدقائق المتبقية، مؤشر التأخير `isOverdue`، ورابط الصورة الشخصية، تفاصيل الباقة، وكود العضوية.
     - دعم تسجيل الخروج برقم سجل الحضور الاختياري `recordCheckOut(db, actor, memberId, attendanceId?)`.
     - تسجيل دوال RPC في `server/rpc/attendance.rpc.ts` وربطها بالعميل `src/api/index.ts`.
  2. **واجهات المستخدم (Frontend & UX):**
     - إنشاء مكون `LiveOccupantsPanel` (`src/components/attendance/live-occupants-panel.tsx`):
       - عرض المتواجدين في الصالة حالياً بنظام بطاقات أنيقة متناسقة الحجم والتخطيط (Card Layout).
       - إظهار صورة العضو الشخصية أو الحرف الأول من اسمه، الاسم الكامل، كود العضوية، ونوع الباقة المشترك بها.
       - شريط تقدم ومؤقت زمني ديناميكي ملون (أخضر أثناء التمرين، برتقالي عند الاقتراب من النهاية، أحمر وامض عند تجاوز الوقت الافتراضي مع تنبيه `تجاوز الوقت`).
       - زر فوري بنقرة واحدة `[ خروج 🚪 ]` لتسجيل مغادرة العضو مباشرة وإخلائه من القائمة دون الحاجة لمسح الباركود مجدداً.
       - تحديث تلقائي دوري كل 30 ثانية لتحديث المؤقتات وحالات الحضور لحظياً.
     - إنشاء مكون `QuickDayPassModal` (`src/components/attendance/quick-day-pass-modal.tsx`):
       - نافذة فورية وسريعة لموظف الاستقبال لقطع تذكرة يوم واحد لزائر (اسم الزائر، الهاتف، المبلغ المدفوع وطريقة الدفع) مع تسجيل الدخول المباشر إلى الصالة وإيداع المبلغ في الخزينة بضغطة زر واحدة.
     - إعادة هيكلة وتنسيق شاشة الاستقبال (`src/components/attendance/reception-tab.tsx`):
       - إضافة شريط عمليات علوي موحد (Top Hub Bar) يحتوي على شارة المتواجدين حالياً الحية، وأزرار الاختصارات السريعة: `[ ⚡ تذكرة يوم واحد ]` و `[ ➕ مشترك جديد ]`.
       - تبديل سلس بين لوحة المتواجدين حالياً (Live Occupants) وسجل الحضور الكامل لليوم (History).
  3. **الاختبارات والتحقق المعتمد (Verification Protocol):**
     - إنشاء جناح اختبار `tests/live-occupants.test.ts` (كل الاختبارات ناجحة بنسبة 100%).
     - اجتياز جميع اختبارات المشروع (755 اختبار عبر 78 ملف).
     - فحص TypeScript (0 أخطاء في الـ client و server).
     - بناء البرنامج التنفيذي المحدث `dist-exe/GymGate.exe` بنجاح تام وفقاً للقاعدة 16.

### TASK-213: إعادة تنظيم وتنسيق أقسام السيستم السبعة في القائمة الجانبية وتخصيص مسار المدربين المستقل (Done)
- **المطلب:** تنظيم السيستم إلى 7 أقسام واضحة واستكمال التعديلات في أفضل تقسيم ممكن.
- **الإنجازات المكتملة:**
  1. تقسيم القائمة الجانبية ومسارات التنقل إلى 7 أقسام وظيفية مرقمة ومستقلة: (1. الاستقبال واليومية، 2. المشتركون والاشتراكات، 3. الأكاديميات والمدربين، 4. المتجر والمبيعات، 5. الخزينة والمالية، 6. الموظفون والمرتبات، 7. التسويق والواتساب CRM) بالإضافة لقسم إدارة النظام والأمان.
  2. تخصيص مسار مباشر وصفحة للمدربين (/trainers) مدمجة مع دعم initialTab في ClassesPage وتمييزها في القائمة الجانبية.
  3. تحسين المظهر البصري للقائمة الجانبية بإضافة أيقونات ملونة مميزة لكل قسم (GROUP_META) وفواصل ناعمة في وضع الأيقونات.
  4. نجاح الفحص الكامل بنسبة 100% وبناء البرنامج التنفيذي dist-exe/GymGate.exe.

### TASK-212: إعادة هيكلة وتسهيل نظام الأكاديميات والحصص، كشف الحضور المباشر، المواعيد المفصلة، وصرف مستحقات المدربين (Done)
- **المطلب الأساسي:** «انا مش فاهم والموضوع ملغبط وشايف الموضوع معقد ف سيستم الاكاديميه بالذات... عايز اعيد هيكله الجزء دا... وافصلي المدربين ف صفحه لوحدهم... ونظام قبض المدربين ممكن تفصله خالص عن العك دا... يبقى طريقه صرف الفلوس للمدرب سهله من حسابه بزرار وكتابه المبلغ والتفاصيل وتتسحب من الفلوس وتظهر من ضمن المرتبات... وخلي المواعيد مفصله يعني اقدر احدد الايام وكل يوم الساعه كام».
- **التشخيص:**
  1. كان نظام الحصص يعتمد على جلسات مجدولة مسبقاً وحجوزات معقدة (`class_sessions`, `class_bookings`, `class_recurrences`) يصعب على موظف الاستقبال أو الأكاديميات الرياضية إدارتها بسلاسة أثناء حضور مجموعات المشتركين.
  2. الحاجة إلى تحضير فوري ومباشر للأكاديميات من كشف المشتركين المباشر (Roster) بنقرة واحدة وخصم الحصص تلقائياً.
  3. الحاجة إلى إمكانية جدولة مواعيد تفصيلية لكل حصة (تحديد اليوم والساعة من وإلى بدقة لكل يوم على حدة).
  4. فصل حسابات ومستحقات المدربين عن الحسابات التلقائية المعقدة وتوفير زر صرف نقدي فوري مباشر للمدرب يسجل كمصروف ويخصم من الخزينة ويظهر في تقارير المرتبات والأرباح.
- **الإنجازات المكتملة:**
  1. **الهجرة البرمجية v59 (`src/db/migrations.ts`):**
     - إضافة عمود `schedule_json TEXT` لجدول `classes` لحفظ تفاصيل المواعيد لكل يوم (اليوم، وقت البدء، وقت الانتهاء).
     - إضافة بند تصنيف مصروفات `'cat-trainers'` ("مستحقات وأتعاب المدربين") في `expense_categories`.
     - إنشاء جدول `trainer_payouts` لتوثيق جميع الدفعات والمستحقات المصروفة للمدربين مع ربطه بجدول `expenses` والخزينة.
  2. **خدمات الحصص والمدربين (`classes.service.ts` & `trainers.service.ts`):**
     - دوال جدولة المواعيد: `parseScheduleSlots` و `formatScheduleText` وربطها بإنشاء وتعديل الحصص.
     - استخراج كشف المشتركين التلقائي للحصة: `listClassEnrolledMembers`.
     - التحضير المباشر والسريع وخصم رصيد الحصص: `recordDirectClassAttendance` و `recordBatchClassAttendance` للمجموعات دفعة واحدة.
     - صرف دفعات المدربين: `recordTrainerPayout` و `listTrainerPayouts` و `deleteTrainerPayout` مع قيد الخزينة وسجل المصروفات.
  3. **واجهات المستخدم (UI):**
     - **كشف الحضور والمشتركين (`GroupRosterModal`):** نافذة منبثقة تنفيذية تفتح بضغطة واحدة من كارت أي حصة لعرض المشتركين، رصيد الحصص، وأزرار تحضير فردية أو جماعية سريعة.
     - **إعادة هيكلة وتنسيق نافذة الحصة بالكامل (ClassFormModal):** تحويل النافذة من العرض الضيق المرهق (max-w-xl) إلى مساحة واسعة ومريحة (max-w-3xl) مقسمة إلى 3 تبويبات تدريجية ذكية تلغي التمرير العمودي المزعج وتمنع انحشار وتداخل مدخلات الوقت وأيقونة الساعة (بيانات الحصة الأساسية، جدول المواعيد المفصل بأيام مستقلة وأوقات واسعة، وباقة الاشتراك والتكرار).
     - **شاشة الاستقبال (`reception-tab.tsx`):** إبراز اشتراك الأكاديمية النشط للعضو مع زر فوري بنقرة واحدة `[ ⚡ خصم حصة (اسم الباقة) ]`.
     - **صرف مستحقات المدربين (`TrainerPayoutModal` & `trainers-tab.tsx`):** زر `[ صرف دفعة 💵 ]` مباشر من جدول المدربين وزر لسجل الدفعات والمصروفات.
  4. **الفحص والتحقق الكامل:**
     - إضافة اختبارات شاملة في `tests/classes.test.ts` وتغطية ترجمات الأخطاء في `src/i18n/ar.ts`.
     - نجاح جميع الاختبارات 100% (753/753 عبر 77 جناح اختبار).
     - بناء البرنامج التنفيذي المحدث `dist-exe/GymGate.exe` و `dist-exe/GymSystem.exe`.

### TASK-211: فصل باقات الجيم عن باقات الأكاديمية والحصص الجماعية والسماح بالاشتراك المزدوج المتزامن (Done)
- **المطلب الأساسي:** «أنا عايز افصل باقات الجيم عن باقات اشتراكات الأكاديمية والحصص الجماعية لان هما حاليا مع بعض ودا بيخليني مقدرش احط اتنين مع بعض»
- **التشخيص الجذري:**
  1. في السابق، كانت دالة فحص التضارب `findOverlap` تفحص جدول `member_subscriptions` عن أي اشتراك ساري لنفس العضو خلال نفس الفترة الزمنية دون تمييز لنوع الباقة، مما يمنع العضو من الجمع بين اشتراك جيم واشتراك أكاديمية (مثل الكاراتيه، السباحة، الكيك بوكسنج) في نفس الوقت.
  2. افتقار جدول باقات العضوية `membership_plans` لحقل تمييز النوع (`category`).
- **الإنجازات المكتملة:**
  1. **الهجرة البرمجية v58 (`src/db/migrations.ts`):**
     - إضافة عمود `category TEXT NOT NULL DEFAULT 'gym' CHECK (category IN ('gym', 'academy'))` إلى جدول `membership_plans`.
     - ترحيل تلقائي لجميع الباقات المرتبطة بحصص جماعية في جدول `classes` لتصبح `category = 'academy'`.
     - إنشاء الفهرس `idx_membership_plans_category`.
  2. **تطوير خدمات الباقات والاشتراكات في الخلفية (`plans.service.ts` & `subscriptions.service.ts`):**
     - دعم `PlanCategory = 'gym' | 'academy'` في إنشاء وتعديل واسترجاع الباقات.
     - إعادة هيكلة دالة فحص التضارب `findOverlap`:
       - بالنسبة لباقات الجيم (`category === 'gym'`): يتم فحص التضارب فقط مع اشتراكات الجيم الأخرى لمنع تكرار اشتراكين صالة في نفس الوقت.
       - بالنسبة لباقات الأكاديمية (`category === 'academy'`): لا تتعارض أبداً مع باقات الجيم؛ ويتم فقط منع تكرار اشتراكين لنفس الأكاديمية المحددة في ذات الفترة.
     - تزويد `Subscription` بحقل `category: 'gym' | 'academy'`.
  3. **واجهات المستخدم (UI):**
     - **نافذة إنشاء/تعديل الباقة (`PlanFormModal`):** إضافة أزرار تبديل أنيقة بين نوع الباقة (`🏋️‍♂️ باقة جيم وصالة` مقابل `🥋 باقة أكاديمية وحصص`) وتحديد نوع المدة بالأيام أو رصيد الحصص.
     - **شاشة الاشتراكات والباقات (`SubscriptionsPage`):** إضافة أزرار فلترة سريعة للباقات بحسب النوع، وعرض شارات دلالية واضحة على كل كارت باقة.
     - **نافذة إضافة اشتراك لعضو (`SubscriptionFormModal`):** إضافة شريط تبديل فوري بين باقات الجيم وباقات الأكاديمية وفلترة قائمة الباقات تلقائياً، مع دعم خاصية `defaultCategory`.
     - **ملف العضو (`MembershipTab` & `MemberProfilePage`):** فصل كارت اشتراكات الجيم عن كارت اشتراكات الأكاديمية وربط زر إضافة اشتراك في كل منهما بالنوع المناسب تلقائياً.
  4. **الفحص والتحقق الكامل:**
     - إنشاء حزمة اختبارات مخصصة `tests/gym-vs-academy-plans.test.ts` وتأكيد نجاح جميع سيناريوهات الاشتراك المزدوج المتزامن ومنع التكرار غير المنطقي.
     - نجاح كافة اختبارات النظام (750/750 عبر 77 جناح اختبار).
     - تحديث وثائق النظام `npm run sync:docs` وبناء التطبيق التنفيذي النهائي `dist-exe/GymGate.exe`.

### TASK-210: تشغيل وإصلاح بوت الاستقبال الآلي للواتساب وإعادة هيكلة سجل رسائل الـ CRM ومركز الإرسال (Done)
- **المطلب الأساسي:** «نفذ وشغل موضوع البوت دا لانه مش شغال» و «عايز تقترح ليا اعاده هيكله الجزء الخاص ب crm والواتس اب... اي ارسال ابعته حتا لو كرت عضو او غيره يظهر ف السجل ويظهر اتبعتت ولا لا ويبقى على الرسايل الي فشل ارسالها تبقى لونها احمر وواضحه ويبقى فيه زرار اعاده ارسال».
- **الإنجازات المكتملة:**
  1. **حل لغز عدم رد البوت (WhatsApp Multi-Device LID Resolution):**
     - في تقنية Baileys مع التحديثات الأخيرة لواتساب، الرسائل الواردة من حسابات الأجهزة المتعددة تصل عبر معرف خاص (`91109594279952@lid`) بدلاً من رقم الهاتف الدولي العادي.
     - كان النظام يقوم بتوليد الرد الآلي بنجاح تام، ولكن عند محاولة إرساله إلى الواتساب كانت دالة التحقق من الأرقام المصرية ترفض رقم الـ LID لأنه 14 خانة وتسقط الرد بصمت (`silent drop`).
     - تم تعديل `whatsapp-gateway/wa-send.js` و `wa-session.js` ونسخها إلى `dist-exe/gateway/` لتقبل الـ JIDs الخاصة بـ `@lid` وترد مباشرة إلى نفس المحادثة فوراً، مع تعلم رقم الهاتف المرتبط وحفظه.
  2. **الهجرة البرمجية v57 وجدول الهويات (`member_whatsapp_identities`):**
     - إضافة جدول `member_whatsapp_identities` لحفظ الربط بين الـ LID، ورقم الهاتف، والـ Remote JID، واسم العضو المسجل في الواتساب.
     - إضافة حقول `error_reason`, `message_type`, `retry_count` إلى جدول محادثات الاستقبال.
     - ميزة الربط التلقائي الفوري: إذا أرسل أي مشترك جديد رقمه الخلوي أو كود عضويته (مثل `01288536381` أو `B1-MEM-000002`)، يقوم البوت فوراً بالتعرف عليه، وربط حسابه في قاعدة بيانات SQLite محلياً، وتأكيد الربط برسالة ترحيب مخصصة باسمه.
  3. **إعادة هيكلة مركز رسائل الـ CRM وسجل الإرسال الموحد (Unified Outbox):**
     - دمج جميع السجلات في استعلام واحد زمني (كروت العضوية الذكية QR + حملات ورسائل التجديد والغياب + محادثات الاستقبال المباشرة + ردود البوت الآلي).
     - تصميم بارز وعالي التباين للرسائل الفاشلة (خلفية حمراء، حدود حمراء واضحة، وبيان تفصيلي لسبب الفشل).
     - زر إعادة الإرسال الفوري بنقرة واحدة (1-Click Retry) مدعوم بروتوكول RPC `messages.retryMessage`.
     - زر واتساب مباشر (`wa.me`) لفتح المحادثة الفورية وتجاوز أي انقطاع.
     - فلاتر سريعة بحسب نوع الرسالة وحالة الفشل.
  4. **الفحص والتحقق:**
     - 748/748 اختباراً ناجحاً بنسبة 100%.
     - بناء الحزمة والتطبيق التنفيذي الجديد `dist-exe/GymGate.exe`.

### TASK-209: ضبط وإعادة هيكلة تنسيق ملف العضو في النظام (Member Profile CRM Layout Polish) (Done)
- **المطلب الأساسي:** «لا خلاص بس ظبط تنسيق ملف العضو ف السيستم ذات نفسه علشان مش مظبوطة».
- **الإنجازات المكتملة:**
  1. **إعادة هيكلة ترويسة العضو (`MemberHeader`):**
     - الفصل بين منطقة بطل الملف (Hero Zone) وشريط الأدوات والإجراءات لمنع ضغط النصوص وتكدس الأزرار.
     - اليمين: الصورة الشخصية بحجم 20 مع أزرار الكاميرا ورفع الصورة، متبوعة باسم العضو، وشارات الحالة، والفرع، وكود العضوية بتصميم مونو سماوي نيون (`#00D2FF`)، وبادج الهاتف مع زر واتساب مباشر.
     - اليسار: شريط أزرار تنفيذي متناسق (زر العودة، إضافة اشتراك، تسجيل دفعة، رابط بروفايل العضو، تعديل، دعوة ضيف، أرشفة، سلة المهملات).
     - الأسفل: تحويل مصفوفة بيانات العضو (10+ صفات) إلى شبكة بطاقات وشيبس مصفوفة بكامل العرض (`AttributeChip`) بدقة وتناسق بصري تام، وحاوية أنيقة للملاحظات.
  2. **ترقية بطاقات الإحصائيات الحيوية (`SummaryStats`):**
     - إضافة أيقونات دلالية لكل مؤشر حيوي (الحالة، الأيام المتبقية، الحصص المتبقية، الرصيد المالي، آخر زيارة).
     - تصميم كل خلية كبطاقة مؤشر أداء (KPI Card) متميزة مع إبراز الأرقام بالخط المونو.
  3. **تنظيف وإخفاء شريط الديون الزائد (`OutstandingStrip`):**
     - إلغاء ظهور الكارت الأخضر الإضافي الكامل عند انعدام الديون (`totalMinor === 0`) لمنع حشو الشاشة بدون داعٍ، وقصر ظهوره كشريط تنبيه فقط عند وجود مبالغ فعلية مستحقة.
  4. **شريط الإجراءات السريعة (`QuickActions`):**
     - تنظيم الأزرار كشريط إنتاجي سريع وموحد `⚡ إجراءات سريعة:` مع مؤثرات هوفر وألوان كحلي كوبالتي.
  5. **الفحص والبناء:**
     - خلو الأخطاء TypeScript (0 errors).
     - بناء الحزمة `npm run build` وتحديث البرنامج التنفيذي `npm run build:exe`.

### TASK-208: ترقية وتوحيد هوية صفحة بروفايل العضو الإلكترونية (Member Portal Theme Refactoring) (Done)
- **المطلب الأساسي:** «الصفحه الي بتظهر ف لينك العضو متعملتش» — ترقية صفحة بروفايل العضو (`/portal?token=...`) التي يفتحها العميل عبر هاتفه المحمول لتتطابق 100% مع هوية KOTB Digital Solutions وألوان الأوبسيديان والكوبالت الأزرق.
- **الإنجازات المكتملة:**
  1. **إعادة تصميم واجهة صفحة البروفايل بالكامل (`MemberPortalPage`):**
     - نقل الخلفية والأسطح إلى درجات الأوبسيديان الداكنة المطفية (`#06080D` و `#0F1420` مع حدود `border-white/[0.08]`).
     - استبدال ألوان الزمردي القديمة (`emerald`, `teal`, `slate`) باللون الأزرق الكهربائي الكوبالت (`#0055FF`) والسماوي النيون (`#00D2FF`).
  2. **الترويسة الرسمية للبروفايل (Official Brand Header):**
     - إضافة أيقونة K الرسمية الشفافة (`/branding/kotb-k-icon.png`) في حاوية أوبسيديان فخمة بإطار كوبالتي ناعم.
     - إبراز اسم الجيم وبادج `GymGate` وشعار `Powered by KOTB Digital Solutions`.
  3. **كارت الإشغال اللحظي للصالة (Live Floor Occupancy Card):**
     - تصميم متطور بتدرج كوبالتي متوهج ومؤشر نبض حي باللون الكوبالتي (`#0055FF`).
     - إبراز عدد الحضور باللون السماوي البراق (`#00D2FF`) مع أزرار تحديث سريعة.
  4. **كارت العضوية والـ QR الرقمي (Digital Member Pass):**
     - حاوية بيضاء نقية للكود مع ظلال ناعمة وزوايا مستديرة لتسهيل القراءة على ماسحات الباركود.
     - كود العضوية بالخط الفني المونو مع حالة العضوية الحية.
  5. **كروت الاشتراكات والـ InBody وسجل الحضور:**
     - تنسيق مصفوفات البيانات بأسلوب بطاقات أوبسيديان راقية وتحديد الأيام المتبقية بالأزرق الكوبالتي الفاقع.
  6. **تذييل الصفحة وحقوق المطور الرسمية (Executive Brand Footer):**
     - عرض لوجو KOTB الرسمي الشفاف (`/branding/kotb-logo.png`).
     - سطر الاعتماد الرسمي: `GymGate — Powered by KOTB Digital Solutions`.
     - سطر حقوق المطور: `System by: Yassen Mohamed Kotb | 01288536381` مع ضبط اتجاه الهاتف في `dir="ltr"`.
  7. **نافذة إرسال الرابط ورسالة الواتساب (`MemberPortalLinkModal`):**
     - تحديث تصميم النافذة لتتبع ألوان الأوبسيديان والكوبالت.
     - تضمين سطر الحقوق والاعتماد في نص رسالة الواتساب المولدة تلقائياً للعميل.
  8. **الفحص والبناء:**
     - فحص الأنواع TypeScript (Client = 0 أخطاء).
     - اختبارات بوابة العضوية (`tests/member-portal.test.ts` = 3/3 ناجحة).
     - بناء الحزمة الكاملة `npm run build` وتحديث البرنامج التنفيذي `npm run build:exe`.

### TASK-207: Complete End-to-End Brand Identity & UI Theme Refactoring for KOTB Digital Solutions (Done)
- **المطلب الأساسي:** مواءمة هوية نظام GymGate بالكامل مع الشركة الأم KOTB Digital Solutions واستخدام الأصول الرسمية من `D:\KOTB_Digital_Solutions` مع توحيد ألوان السيم إلى Dark Obsidian Black (`#06080D`..`#161E2E`) و Electric Cobalt Blue (`#0055FF` / `#1E6BFF`).
- **الإنجازات المكتملة:**
  1. **نسخ أصول الهوية الرسمية (Official Brand Assets):**
     - نسخ أيقونة الفافيكون `public/favicon.ico`.
     - نسخ أيقونة K الرسمية `public/branding/kotb-k-icon.png` و `public/branding/kotb-k-icon.svg`.
     - نسخ لوجو KOTB الرسمي الشفاف للوضع الليلي `public/branding/kotb-logo.png` و `public/branding/kotb-logo.svg`.
     - نسخ لوجو KOTB الرسمي الشفاف للوضع الفاتح والمطبوعات `public/branding/kotb-logo-light.png`.
     - نسخ الحزمة بالكامل إلى مجلد الأصول الرسمية للشركة `D:\KOTB_Digital_Solutions\03_Products_And_Systems\01_Gym_Management_System\01_Product_Branding\`.
  2. **تحديث بيانات الصفحة ووسوم الفافيكون (index.html):**
     - ضبط `<meta name="theme-color" content="#080B11" />`.
     - ربط الفافيكون وأيقونة أبل بالملفات الجديدة.
     - تحديث العنوان: `<title>GymGate — Powered by KOTB Digital Solutions | System by: Yassen Mohamed Kotb | 01288536381</title>`.
  3. **تحديث توكنات التصميم `@theme` في `src/index.css`:**
     - اعتماد تدرج أسطح الأوبسيديان الداكنة: `--color-base: #06080d`, `--color-surface: #080b11`, `--color-panel: #0f1420`, `--color-raised: #161e2e`.
     - اعتماد الأزرق الكهربائي الكوبالت: `--color-primary: #0055ff`, `--color-primary-hover: #1e6bff`, `--color-primary-glow: rgba(0, 85, 255, 0.38)`.
     - تحديث ظلال التوهج وحلقات التركيز `:focus-visible` ومؤشرات الاختيار.
  4. **تحديث العناصر الأساسية لواجهة المستخدم (UI Primitives):**
     - إعادة كتابة مكوّن `KotbLogo` لاستدعاء الصور الرسمية الشفافة تلقائياً مع توفير Fallback نقي ودعم المتغيرات `dark`, `light`, `icon`, `navy` وخاصية `showSubtitle`.
     - تحديث أزرار النظام `Button` (`bg-primary hover:bg-primary-hover active:bg-[#0044CC] text-white shadow-glow-sm`).
     - مواءمة المخططات البيانية `AttendanceChart` والأفاتار مع الألوان الكوبالتية.
  5. **توحيد شاشات الدخول، الشريط الجانبي، والصفحات الإدارية:**
     - شاشات الدخول والإعداد (`login-page.tsx`, `setup-page.tsx`): عرض لوجو KOTB الشفاف، عنوان GymGate، بادج Powered by KOTB Digital Solutions، وسطر الحقوق الرسمي مع الرقم في `dir="ltr"`.
     - الشريط الجانبي (`sidebar.tsx`): ترويسة أنيقة بالأيقونة K وكارت فاخر في أسفل الشريط الجانبي يبرز حقوق المطور.
     - شريط الأخبار (`news-ticker.tsx`) وقاموس الترجمة (`ar.ts`): توحيد النصوص لتعكس الهوية الجديدة.
     - صفحات المطور والتراخيص (`developer-page.tsx`, `license-page.tsx`): تطبيق الهوية الجديدة.
  6. **محرك توليد ملفات PDF ومطبوعات الفواتير:**
     - تحديث تذييل المستندات `drawDeveloperCredit` في `credit.ts`: `GymGate — KOTB Digital Solutions  |  System by: Yassen Mohamed Kotb | 01288536381`.
     - تحديث ألوان الترويسات والخطوط في `receipt.ts`, `store-receipt.ts`, `subscription-contract.ts`, `operation-voucher.ts`, `payslip.ts` إلى `#0055FF` و `#080B11`.
     - إضافة استدعاء تلقائي للوجو الفاتح `public/branding/kotb-logo-light.png` في `pdf.service.ts` لطباعته في الفواتير عند تفعيل اللوجو افتراضياً.
     - تحديث ملف تجهيز مثبت الويندوز `scripts/installer.iss` لتعيين أيقونة المثبت `SetupIconFile=..\public\favicon.ico`.
  7. **الفحص والتحقق الشامل وبناء التطبيق:**
     - خلو الكود تماماً من الألوان البحرية القديمة المحددة في الفحص (`#2e5bba`, `#070f22`).
     - اجتياز فحص الأنواع TypeScript (Client + Server) بـ 0 أخطاء.
     - اجتياز كامل اختبارات النظام (747/747 في 76 ملفاً).
     - مزامنة التوثيق `npm run sync:docs`.
     - بناء الحزمة التنفيذية الكاملة `dist-exe/GymGate.exe` و `dist-exe/GymSystem.exe` بنجاح عبر `npm run build:exe`.

### TASK-206: إصلاح فحص جاهزية سوكيت Baileys وتفعيل استعلام بروفايل العضوية غير المقيد وإرسال الكارت واللينك بنجاح للعميل (01288536381) (Done)
- **المطلب الأساسي:** «فيه عميل دلوقتي حطيت رقمه جرب ابعتله انت لانه مش بيبعت» وتأكيد عمل اللينك المشفر للعميل.
- **الأسباب الجذرية وحلولها:**
  1. **حل مشكلة فحص جاهزية السوكيت في Baileys (Socket ReadyState Bug):**
     - في Baileys لا تحتوي خاصية `_sock.ws.readyState` على قيمة رقمية مباشرة (تكون `undefined`)، بل توجد في `_sock.ws.socket.readyState` أو عبر `_sock.ws.isOpen`.
     - هذا جعل `waitForOpen(15000)` ينتظر 15 ثانية كاملة ويفشل بمهلة انتهاء ويرجع كود 502.
     - تم تعديل `isSocketOpen` في `whatsapp-gateway/wa-session.js` و `dist-exe/gateway/wa-session.js` لفحص `_isPairedState` و `ws.isOpen` و `ws.socket?.readyState === 1`، مما جعل التحقق فورياً (0ms).
  2. **السماح باستدعاء بروفايل العضوية العام عبر RPC بدون جلسة تسجيل دخول:**
     - في `server/index.ts` كانت جميع نداءات `POST /api/rpc` تقع بعد شرط `if (!actor) return sendJson(401)`.
     - العضو الذي يفتح الرابط من هاتفه عبر واتساب ليس لديه جلسة مسجلة لموظف الاستقبال، فكان يواجه خطأ 401.
     - تم تعديل `server/index.ts` للتحقق من الدوال العامة (`plain` مثل `memberPortal.getProfile` و `memberPortal.getLiveOccupancy`) والسماح بتنفيذها مع التدقيق الإلزامي على التوكن المشفر `verifyPortalToken`.
  3. **تحسين التوجيه الفوري للينك البوابة وحذف زر "عضو آخر":**
     - تم حذف زر "عضو آخر" من صفحة البروفايل لمنع أي محاولة بحث يدوي.
     - إضافة توجيه سلس في `index.html` في حال فتح الرابط بدون هاش (`/portal?token=...`) ليتحول تلقائياً إلى الهاش راوتر `/#/portal?token=...`.
  4. **إرسال كارت العضوية واللينك المشفر مباشرة لرقم العميل:**
     - تم توليد كود QR عالي الدقة لكود العضو `B1-MEM-000002`، وتوليد التوكن المشفر، وصياغة الرسالة الرسمية وإرسالها مباشرة عبر البوابة إلى `01288536381`.
     - تم تأكيد الاستلام بنجاح من محرك واتساب: `Gateway response: 200 { ok: true }`.
     - تم تحديث جدول `card_deliveries` في قاعدة البيانات إلى `status = 'sent'`.
  5. **الفحوصات الشاملة والتوافق:**
     - نجاح جميع اختبارات النظام (747/747 في 76 ملفاً).
     - فحص خلو أخطاء TypeScript في الواجهة والسيرفر (0 أخطاء).
     - مزامنة التوثيق `npm run sync:docs`.

### TASK-205: حل مشكلة تعليق إرسال رسائل الواتساب وحماية رابط بروفايل العضوية بالكامل (Strict Portal Encryption & Socket Resilience) (Done)
- **المطلب الأساسي:** «اول حاجه الربط تم لاكن جربت ابعت الكرت واللينك مش بيتبعتوا وبيفضل يحمل تاني حاجه اللينك مش بيشتغل اصلا وبيظهر ان اكتب الرقم او كود العضويه مع ان انا قولت عايز الموضوع محمي وملهوش دخول عن طريق اي حاجه غير اللينك».
- **الأسباب الجذرية وحلولها:**
  1. **حل مشكلة تعليق إرسال الواتساب واللودينج المستمر (Socket Storm & Hanging Resolution):**
     - تم اكتشاف أن دالة `ensureBrowser()` كانت تعيد إنشاء السوكيت عند كل طلب فحص حالة أو اقتران أثناء مرحلة التفاوض، مما يؤدي إلى تضارب فوري في سيرفرات واتساب مع كود (440 Conflict / Replaced)، مسبباً حلقة فصل وتوصيل لانهائية.
     - تم تحويل دورة حياة السوكيت إلى Singleton صارم، وإيقاف إعادة الاتصال الفورية عند كود 440 وجدولتها بعد 10 ثوانٍ مع مؤقت وحيد `_reconnectTimer`.
     - إضافة دالة `waitForOpen(15000)` للتحقق من جاهزية اتصال الـ WebSocket قبل استدعاء الإرسال.
     - تغليف عملية الإرسال `sock.sendMessage` داخل `Promise.race` مع مهلة 25 ثانية لمنع تعليق واجهة المستخدم نهائياً تحت أي ظرف.
  2. **حماية بوابة العضوية بالكامل وإلغاء شاشة إدخال الكود/الهاتف (Strict Token Security):**
     - المشكلة السابقة كانت ناتجة عن استخدام `HashRouter` في واجهة React؛ حيث أن معلمات الرابط `?token=...` تقع أحياناً قبل رمز `#` في `window.location.search`، بينما كان الراوتر يقرأ فقط ما بعد `#`، مما جعل `token` فارغاً وأظهر شاشة البحث اليدوي.
     - تم بناء مستخرج ذكي موحد `extractUrlParam` يقرأ التوكن بدقة متناهية من `search` و `hash` و التخزين المحلي.
     - تم إلغاء نموذج البحث اليدوي برقم الهاتف أو كود العضوية (Scenario B) بالكامل نهائياً من الكود، واستبداله بشاشة حماية مشفرة (`رابط العضوية مشفر ومحمي 🔒`).
     - تم فرض التحقق الإلزامي من التوكن المشفر الصادر من السيرفر `verifyPortalToken` في الـ Backend؛ وأي طلب بدون توكن يُرفض فوراً بـ `errors.portalTokenRequired`.
  3. **أتمتة إرسال رابط البروفايل وكارت العضوية:**
     - تضمين رابط البروفايل المشفر تلقائياً في نص رسالة كارت العضوية في `sendPendingCardDeliveries`.
     - ربط نافذة `MemberPortalLinkModal` ببوابة الواتساب الآلية عبر `api.messages.send` مع مؤشر تحميل وخيار بديل فوري للمحادثة المباشرة.
  4. **الفحوصات الشاملة وبناء النسخة التنفيذية:**
     - اجتياز اختبارات بوابات العضوية والرسائل والواتساب بنسبة 100%.
     - اجتياز جميع اختبارات النظام (747/747 في 76 ملفاً).
     - فحص خلو أخطاء TypeScript (الواجهة والسيرفر = 0 أخطاء).
     - بناء الحزمة التنفيذية `dist-exe/GymGate.exe` وفق المانديت رقم 16.

### TASK-204: إلغاء ساعات الهدوء والتحول الجذري لمحرك Baileys المباشر (Zero-Browser Multi-Device WebSocket Engine) (Done)
- **المطلب الأساسي:** «اه الغي ساعات الهدوء وبعدي اعمل الخيار الاول» — إتاحة إرسال الرسائل في أي وقت بدون حظر ساعات الهدوء، واستبدال المتصفح ومحرك Puppeteer/Chromium جذرياً بمحرك Baileys المباشر عبر WebSocket.
- **الحلول المطبقة:**
  1. **إلغاء قيود ساعات الهدوء بالكامل:**
     - إزالة شرط التحقق من ساعات الهدوء من محرك الرسائل، بحيث يتم الإرسال الفردي والجماعي في أي وقت خلال الـ 24 ساعة.
     - تعديل بطاقة الإعدادات لعرض إتاحة الإرسال 24/7 بأمان مع الحفاظ على الفواصل الزمنية العشوائية الممتدة.
  2. **التحول الجذري لمحرك Baileys (صفر متصفح - Zero Browser):**
     - استبدال مكتبة WPPConnect و Chromium/Puppeteer بمحرك `@whiskeysockets/baileys` و `pino` و `qrcode`.
     - القضاء التام على أقفال المتصفح (`Profile Locks` و `SingletonLock`) ومشاكل تعليق عمليات Edge/Chrome.
     - الاتصال بسيرفرات واتساب مباشرة كجهاز مكتبي مرتبط رسمي (Linked Device) عبر WebSocket المشفر، مما يمنع كشف الأتمتة البرمجية.
     - توفير هائل في الذاكرة (30-50 ميجابايت بدلاً من 800 ميجابايت).
     - دمج الحزم الأساسية مباشرة مع البوابة داخل `dist-exe/gateway/node_modules`.
  3. **الفحوصات الشاملة وبناء النسخة التنفيذية:**
     - نجاح جميع اختبارات البوابة والواتساب بنسبة 100%.
     - نجاح كامل الاختبارات (747/747 في 76 ملفاً).
     - بناء الحزمة التنفيذية الصامتة `dist-exe/GymGate.exe`.

### TASK-203: بوت الرد الآلي التفاعلي للواتساب ومنظومة الأمان وحماية الأرقام والحفاظ على المشتركين (Interactive WhatsApp Auto-Reply Bot, Advanced Anti-Ban Engine & Multi-Stage Retention Workflow) (Done)
- **المطلب الأساسي:** «ماشي نفذ كل الاقتراحات الي قولتها فوق بس منغير الجزء بتاع inbody واتاكد مليون ف الميه ان مفيش بان ف الموضوع حتا لو هتطول التباعد اكتر» — تفعيل بوت الرد الآلي، محرك مكافحة الحظر الصارم، ونظام استبقاء وتجديد الاشتراكات متعدد المراحل مع استثناء InBody بالكامل.
- **الحلول المطبقة:**
  1. **بوت الرد الآلي التفاعلي (`src/core/services/whatsapp-bot.service.ts`):**
     - التعامل مع الرسائل الواردة وتوجيهها من البوابة المحلية (`/api/whatsapp/inbound`).
     - قائمة خيارات فورية (1: استعلام الاشتراك والبروفايل، 2: عداد المتواجدين الحظي، 3: مواعيد العمل، 4: الباقات والأسعار، 5: كارت العضوية والـ QR كصورة PNG، 0: التحويل لموظف الاستقبال مع كتم البوت لساعتين).
     - تسجيل المحادثات في `member_direct_messages`.
  2. **منظومة الحماية القصوى ضد الحظر (Anti-Ban Engine):**
     - زيادة زمن التباعد العشوائي بين الرسائل إلى 15-35 ثانية + ارتعاش عشوائي (Jitter).
     - ساعات الهدوء الليلية الإلزامية (من 10:00 مساءً حتى 9:00 صباحاً).
     - مراقبة سقف الإرسال الساعي (30 رسالة/ساعة) واليومي (150 رسالة/يوم).
     - تنويع التحيات والختام وإدراج صفر-عرض مشفر (Zero-Width Cryptographic Salt) لمنع تطابق بصمة الرسائل.
  3. **محرك تجديد الاشتراكات متعدد المراحل (3-Stage Retention):**
     - تذكير قبل 5 أيام، رسالة يوم الانتهاء، ورسالة استعادة بعد 3 أيام.
     - حقن رابط بروفايل المشترك المباشر في رسائل الترحيب والتجديد تلقائياً.
     - استثناء فحص InBody بالكامل وفق توجيهات المالك.
  4. **الفحوصات الشاملة وبناء النسخة التنفيذية:**
     - 747/747 اختباراً ناجحاً في 76 ملفاً.
     - بناء الحزمة التنفيذية `dist-exe/GymGate.exe`.

### TASK-202: إلغاء فكرة التطبيق والاعتماد حصرياً على رابط بروفايل العميل الإلكتروني (Pure Web Member Portal Link & QR) (Done)
- **المطلب الأساسي:** «الغي فكره الابليكيشن وخلينا ف اللينك بس» — إلغاء تطبيق الـ APK والتركيز حصرياً على رابط بروفايل المشترك الإلكتروني المباشر.
- **الحلول المطبقة:**
  1. **الاعتماد الكلي على الرابط الإلكتروني المباشر (Pure Web Link):**
     - تم إلغاء فكرة تطبيق الـ APK بالكامل وحذف مشروع أندرويد وملفات الـ APK لتسهيل التجربة على المشترك بدون أي تثبيت برامج خارجية.
     - يعمل الرابط المباشر على جميع الهواتف فورياً بنقرة واحدة (Android و iPhone وكمبيوتر) عبر أي متصفح ويب.
  2. **نافذة مشاركة رابط بروفايل العميل (`src/components/members/member-portal-link-modal.tsx`):**
     - زر موحد وواضح بملف العضو: «رابط بروفايل العميل 🌐».
     - كود QR واضح للرابط المباشر لمسحه بكاميرا الهاتف من شاشة الاستقبال فوراً.
     - زر «إرسال الرابط مباشرة عبر الواتساب 💬» مع رسالة ترحيب منسقة توضح تفاصيل البروفايل وعداد الحضور اللحظي.
     - زر «نسخ رابط البروفايل 📋» وزر «معاينة الرابط في نافذة جديدة 🌐».
  3. **واجهة بروفايل المشترك الإلكترونية (`src/pages/member-portal-page.tsx`):**
     - عرض عداد المتواجدين في الجيم في الوقت الحالي (Live Floor Occupancy) لحظياً.
     - بطاقة العضوية والـ QR الرقمي للدخول السريع عند الاستقبال.
     - بيانات باقة الاشتراك والأيام المتبقية ورصيد الحصص.
     - فحص الـ InBody وسجل الزيارات السابقة.
     - شاشة إغلاق الصالة الهادئة مع بطاقة العضوية المحفوظة محلياً (Offline Pass).
  4. **الفحوصات الشاملة وبناء النسخة التنفيذية:**
     - اجتياز جميع الفحوصات (0 أخطاء).
     - بناء الحزمة التنفيذية الصامتة `dist-exe/GymGate.exe` بنجاح كامل.

### TASK-201: منظومة ربط تطبيق الموبايل العامة (كود QR وإرساله عبر الواتساب واختياره من المعرض وتحديد السيرفر ديناميكياً وشاشة الجيم مغلق) (Done)
- **المطلب الأساسي:** «بص انا عايز Qr الربط يبقى ظاهر عندي انا ويبقى فيه امكانيه ابعته للعميل وف نفس الوقت ف الابليكيشن يبقى فيه امكانيه انه بدل ما يعمل سكان للqr ف يختاره من المعرض لو هبعتهوله وعايز برضو اللينك يفضل شغال علشان مستخدمين الios وعايز الابليكيشن يبقى شغال عموما لان اكيد الدومين هيختلف من جيم للتاني ف هو هيربط نفسه بالجيم عن طريق qr ووقت ما الجيم او السيستم يبقى مقفول الابليكيشن يظهرله ان الجيم مقفول».
- **الحلول المطبقة:**
  1. **نافذة ربط تطبيق الهاتف من السيستم (`MemberAppPairingModal`):**
     - إضافة زر «ربط تطبيق الهاتف 📱» في ترويسة ملف العضو (`MemberHeader`).
     - عرض كود الـ QR الخاص بالربط بحجم عالي الدقة يتضمن عنوان السيرفر والتوكن المشفر واسم المشترك وكوده.
     - زر «إرسال كود الربط والتطبيق عبر واتساب 💬»: يرسل رسالة تلقائية تتضمن شرح التفعيل، رابط تحميل الـ APK، ورابط المتصفح المباشر لمستخدمي الآيفون (iOS).
     - زر «تحميل صورة الكود (PNG) 📥» وزر «نسخ رابط التفعيل 📋».
  2. **دعم اختيار كود الـ QR من معرض الصور (Pick from Gallery) ومسحه بالكاميرا:**
     - إضافة زر «اختيار كود الـ QR من المعرض 🖼️» يفتح ألبوم الصور على الهاتف ويفحص الصورة فوراً باستخدام تقنية `BarcodeDetector` لفك الكود وتفعيل الحساب بنقرة واحدة.
     - إضافة زر «مسح كود الـ QR بالكاميرا 📷» للمسح المباشر من الشاشة أو الكارنيه.
  3. **الربط الديناميكي مع أي سيرفر أو جيم (Universal Multi-Gym Dynamic Server Binding):**
     - ترقية `src/api/client.ts` و `MemberPortalPage` لتخزين واستخدام `gymgate_server_url` بشكل ديناميكي كامل.
     - التطبيق لا يحتوي على أي دومين ثابت؛ بل يربط نفسه تلقائياً بأي جيم يتم مسح كوده.
     - استمرار عمل الروابط المباشرة 100% لمستخدمي أجهزة Apple iOS ومتصفح Safari دون الحاجة لأي تطبيق.
  4. **شاشة "الصالة الرياضية مغلقة حالياً أو السيرفر غير متصل" (Offline / Gym Closed Screen):**
     - عند تعذر الاتصال بسيرفر الجيم أو إغلاق كمبيوتر الاستقبال، تظهر شاشة احترافية هادئة توضح حالة الإغلاق.
     - عرض بطاقة العضوية والـ QR المخزن محلياً (Offline Pass) ليتمكن العضو من إثبات عضويته حتى بدون اتصال بالسيرفر.
     - زر «إعادة المحاولة 🔄» وزر «إعادة الربط ⚙️».
  5. **الفحوصات الشاملة والحزمة التنفيذية:**
     - اجتياز اختبارات الأنواع للواجهة والسيرفر (0 أخطاء).
     - اجتياز اختبارات التغطية اللغوية واختبارات البوابة 100%.
     - بناء الحزمة التنفيذية الصامتة `dist-exe/GymGate.exe` بنجاح كامل.

### TASK-200: ضبط المدة التقديرية لتواجد المشترك وحساب الكثافة من الإعدادات (Configurable Floor Occupancy Session Duration in Settings) (Done)
- **المطلب الأساسي:** «نفذ اول واحده خليها من الاعدادات» — ضبط المدة التقديرية لجلسة التمرين وتواجد المشترك بالصالة الرياضية (افتراضياً 120 دقيقة) وجعلها قابلة للضبط والتعديل مباشرة من شاشة الإعدادات، واستخدامها في احتساب المتواجدين في الجيم حالياً.
- **الحلول المطبقة:**
  1. **تسجيل المفتاح في خدمة الإعدادات (`src/core/services/settings.service.ts`):**
     - إضافة مفتاح `occupancyDurationMinutes: "attendance_occupancy_duration_minutes"` في `SETTING_KEYS`.
     - وضع شروط تحقق في `SETTING_DEFINITIONS` لحصر القيمة بين 15 و 720 دقيقة وقيمة افتراضية 120 دقيقة.
     - تصدير `getOccupancyDurationMinutes(db: Db): number`.
  2. **تحديث حساب الكثافة اللحظية ديناميكياً (`src/core/services/dashboard.service.ts`):**
     - جعل `getLiveOccupancy(db, branchId)` تستند ديناميكياً إلى `getOccupancyDurationMinutes(db)` لاحتساب وقت الانقطاع `cutoffTime` بدلاً من القيمة الثابتة، مما ينعكس فورياً على شاشة بروفايل المشترك واللوحة الرئيسية.
  3. **إضافة عناصر التحكم التفاعلية في واجهة الإعدادات العامة (`src/pages/settings-page.tsx`):**
     - بطاقة الإعدادات العامة تتضمن الآن أزرار اختيار سريعة (45د، 60د، 90د، 120د، 180د، 240د) مع حقل إدخال يدوي مخصص.
  4. **إضافة الترجمات باللغة العربية (`src/i18n/ar.ts`):**
     - إضافة النصوص والتلميحات العربية تحت `settings.occupancyDuration*`.
  5. **الاختبارات والحزمة التنفيذية:**
     - إضافة اختبارات شاملة في `tests/member-portal.test.ts`.
     - اجتياز 735/735 اختباراً في 75 ملفاً، وفحص الأنواع 0 أخطاء، وبناء الحزمة التنفيذية `dist-exe/GymGate.exe` بنجاح.

### TASK-199: رابط بروفايل المشترك المباشر مع إظهار عدد المتواجدين في الجيم في الوقت الحالي (Live Floor Occupancy on Member Portal) (Done)
- **المطلب الأساسي:** «عايز تظهرلي ف اللينك الي هيخش فيه العميل علشان يشوف البروفايل بتاعه يبقى مكتوب عدد الناس الي موجوده ف الجيم ف الوقت الحالي» — إظهار عدد المتواجدين في الصالة الرياضية في الوقت الحالي فور فتح العميل لرابط بروفايله الخاص.
- **الحلول المطبقة:**
  1. **خدمة إحصاء المتواجدين بالجيم في الوقت الحالي (`dashboard.service.ts` & `member-portal.service.ts`):**
     - استخراج منطق `getLiveOccupancy(db, branchId)` الموحد الذي يحسب عدد عمليات تسجيل الدخول الحية النشطة اليوم مع بقاء `checkout_at IS NULL` خلال نافذة الـ 120 دقيقة المنطقية.
     - إضافة وظيفة `getLiveGymOccupancy(db)` لتوفير استعلام سريع فوري ومستقل يرجع `{ occupancyNow, gymName, updatedAt }`.
     - إنشاء خدمة بوابة المشترك `src/core/services/member-portal.service.ts` وتوفير التوكن المشفر والموقع رقمياً `createPortalToken` / `verifyPortalToken` لتأمين وصول المشترك برابط مخصص بدون الحاجة لتسجيل دخول موظفين.
  2. **واجهة بروفايل العميل الإلكترونية (`src/pages/member-portal-page.tsx`):**
     - تصميم واجهة عصرية فائقة الاستجابة للهواتف الذكية (Mobile-First) في المسارات `/portal` و `/member-portal` و `/profile`.
     - وضع بانر رئيسي متوج في أعلى الشاشة: **«المتواجدون بالجيم في الوقت الحالي»** مع عداد مباشر للأعضاء، مؤشر نبض راداري أخضر حي، شارة تقييم الكثافة (هادئ / معتدل / ذروة)، وزر تحديث فوري سريع `تحديث اللحظي`.
     - بطاقة العضوية الرقمية مع كود الـ QR والباركود ليسهل مسحه مباشرة عند الاستقبال من شاشة الموبايل.
     - بطاقات تفاصيل الاشتراك النشط، الأيام المتبقية، قياسات الـ InBody، وسجل آخر الحضور، وتنبيه المديونيات غير المسددة.
  3. **إتاحة مشاركة الرابط عبر واتساب ونسخه بنقرة واحدة:**
     - تحديث نافذة معاينة وإرسال الكرت `CardQrDeliveryModal` لتضمين رابط البروفايل المباشر المخصص للعميل ضمن نص رسائل الواتساب مع زر «نسخ رابط البروفايل».
     - إضافة زر «رابط بروفايل العميل» في ترويسة ملف العضو (`MemberHeader`) لنسخ الرابط المباشر بضغطة زر واحدة.
  4. **الفحوصات الشاملة وبناء الحزمة التنفيذية:**
     - إضافة وتمرير جناح اختبارات متكامل `tests/member-portal.test.ts`.
     - اجتياز اختبارات الأنواع `npm run typecheck` و `npm run typecheck:server` بنجاح 100%.
     - اجتياز اختبارات التغطية اللغوية `tests/i18n-coverage.test.ts` (3/3).
     - مزامنة الوثائق `npm run sync:docs` وبناء الحزمة التنفيذية الصامتة `npm run build:exe` بنجاح كامل (`dist-exe/GymGate.exe` و `dist-exe/GymSystem.exe`).

### TASK-198: حل شامل وجذري لمشاكل الواتساب والمراسلة المباشرة (Universal WhatsApp Gateway Hardening & 1-Click Direct Messaging) (Done)
- **المطلب الأساسي:** «مشاكل الواتس اب لسه موجوده وانا محتاج حل» — إصلاح مشاكل تعطل بوابة الواتساب عند المسح والربط وتوفير حل عملي ومضمون 100% لا يتعطل أبداً.
- **الحلول المطبقة:**
  1. **تشخيص وعلاج سبب فشل تشغيل المتصفح (Browser Launch Crash Fix):**
     - تم فحص سجلات `whatsapp-gateway.log` وتبين حدوث خطأ `Failed to launch the browser process: Code: 0` بسبب قفل ميزة `Startup Boost` لمتصفح Microsoft Edge عند تشغيله كعملية خلفية بدون نافذة.
     - ترقية `resolveBrowserPath()` في `whatsapp-gateway/wa-session.js` لفحص Google Chrome و Edge، مع إعطاء الأولوية لـ Chrome لتجنب تضارب Edge في ويندوز.
     - إضافة وسائط تشغيل قوية تمنع تسريع العتاد والعمليات الخلفية المعلقة: `--disable-gpu`, `--disable-software-rasterizer`, `--disable-background-mode`, `--disable-features=msEdgeStartupBoost,msHubApps,EdgeStartupBoost`.
     - تنظيف تلقائي لأقفال المتصفح (`SingletonLock`, `SingletonCookie`, `lockfile`)، مع تبديل المتصفح تلقائياً بين Chrome و Edge في حال فشل أحدهما.
  2. **إضافة زر «واتساب مباشر» الفوري (1-Click Direct WhatsApp) في كافة شاشات وعمليات النظام:**
     - **إيصالات القبض والمالية (`ReceiptActions` و `PaymentFormModal` و `RecordPaymentModal`):** زر «واتساب مباشر» يفتح محادثة العضو برابط `wa.me` ورسالة إيصال منسقة بكافة التفاصيل، مع تفعيل التحويل التلقائي للواتساب المباشر فوراً إذا كانت البوابة الآلية غير متصلة.
     - **الاشتراكات وتجديدها (`SubscriptionFormModal` و `RenewModal` و `MembershipTab` و `SubscriptionContractActions`):** زر «حفظ وإرسال واتساب» و «تجديد وإرسال واتساب» لتسليم بيانات الاشتراك والعقد مباشرة.
     - **تنبيهات ورسائل التجديد (`RenewalAlertsModal`):** إضافة زر «واتساب مباشر» بجانب كل مشترك قارب اشتراكه على الانتهاء لفتح رسالة التذكير بنقرة واحدة.
     - **بطاقات وكارنيهات الأعضاء (`CardQrDeliveryModal`):** فتح واتساب مباشر تلقائياً فورياً مع رقم الهاتف إذا كانت البوابة مغلقة أو غير متصلة.
     - **مبيعات المتجر (`StoreReceiptActions`):** زر «واتساب مباشر» لإرسال فاتورة المبيعات والأصناف المشتراة.
  3. **تحسين نافذة ربط الواتساب (`WhatsAppPairModal`):**
     - توضيح أسباب الخطأ وتقديم نصائح واضحة وزر إعادة تشغيل فوري مع فك أقفال المتصفح التلقائي وتذكير بتوافر أزرار الواتساب المباشر دائماً.
  4. **الفحوصات الشاملة:**
     - اجتياز اختبارات TypeScript (العميل والخادم) بنسبة 100%، واجتياز اختبارات وحدات الواتساب والرسائل وPDF والبطاقات (72/72)، وبناء الحزم التنفيذية `GymGate.exe` و `GymSystem.exe`.
- **المطلب الأساسي:** «لما بضغط على اسناد حصه جماعيه ف الجزء الخاص ب المدربون ف السيستم مش بيظهر حاجه وبيعلق شوي».
- **الحلول المطبقة:**
  1. تشخيص سبب التعليق وعدم الظهور: كان الزر يقوم بعمل توجيه للمسار عبر المتصفح دون تحويل التبويب النشط، مما كان يترك المستخدم في تبويب المدربين بينما تستمع نافذة الحصص في التبويب الآخر.
  2. دمج وتفعيل نافذة إنشاء وإسناد الحصة الشاملة `ClassFormModal` مباشرة داخل تبويب المدربين (`TrainersTab`).
  3. ربط النقر بفتح النافذة اللحظي الفوري مع التحديد المسبق التلقائي للمدرب وحساب أجر الحصة دون أي تأخير أو إعادة توجيه.
  4. اكتمال كافة الفحوصات وتجميع الحزمة التنفيذية `dist-exe/GymGate.exe`.

### TASK-196: تخصيص نوع النشاط والفئة يدوياً وتوسيع الجدول الأسبوعي (Custom Discipline/Category & Full-View Calendar Overhaul) (Done)
- **المطلب الأساسي:** «نوع النشاط / التمرين عايز يبقى فيه اختيار اني اكتب انا حاجه من نفسي وهكذا الفئة المستهدفة والجزء الخاص ب التقويم ف جدول الاسبوعي مش عاجبني وعايزه يبقى ظاهر كامل».
- **الحلول المطبقة:**
  1. **الكتابة اليدوية المخصصة للنشاط والفئة المستهدفة:**
     - إتاحة خيار «✏️ نشاط مخصص (كتابة يدوية)...» في منتقي الأنشطة بـ `src/components/classes/classes-tab.tsx` مع ظهور حقل إدخال فوري لكتابة أي نشاط رياضي تريده بحرية تامة.
     - إتاحة خيار «✏️ فئة مخصصة (كتابة يدوية)...» في منتقي الفئات مع ظهور حقل إدخال فوري لكتابة أي فئة مخصصة.
     - حفظ وعرض المسميات المخصصة في شارات الحصص والبطاقات بسلاسة.
  2. **تحويل الجدول الأسبوعي إلى تقويم كامل وواضح (Full-Size Calendar View):**
     - إعادة تصميم شبكة الجدول الأسبوعي في `src/components/classes/schedule-tab.tsx` بأبعاد رحبة كاملة (`min-w-[920px]`) مع بطاقات أيام واسعة (`min-h-[360px]`).
     - إبراز اليوم الحالي بنبض أخضر متوهج وحواف مميزة وعرض عدد الحصص لكل يوم.
     - بطاقات حصص تفاعلية أنيقة تعرض التوقيت، اسم الحصة، المدة بالدقائق، الكابتن، واسم النشاط ونسبة امتلاء المقاعد بوضوح.
  3. اكتمال كافة الفحوصات وبناء الحزمة التنفيذية `dist-exe/GymGate.exe`.

### TASK-195: إصلاح قص القوائم المنسدلة بالبوابة العائمة (Dropdown Portal & Overflow Fix) (Done)
- **المطلب الأساسي:** «الجزء دا بيبقى مختفي دوا وشكله مش مظبوط ف محتاج يتظبط» (ظهور قائمة الخيارات مقصوصة أسفل حدود جدول المدربين/البطاقة).
- **الحلول المطبقة:**
  1. ترقية مكون القوائم المنسدلة `Dropdown` (`src/components/ui/dropdown.tsx`) ليعمل عبر بوابة عائمة `createPortal(..., document.body)` مع حسابات دقيقة للموقع العائم (`fixed position`) وفق إحداثيات الزر.
  2. التوافق الكامل مع واجهة RTL وتجنب الخروج خارج الشاشة، مع قلب القائمة للأعلى تلقائياً عند عدم كفاية المساحة في الأسفل.
  3. القضاء التام على مشكلة قص المحتوى بفعل حاويات الجداول (`overflow-x-auto`) أو البطاقات (`Card`).
  4. اكتمال كافة الفحوصات وبناء الحزمة التنفيذية `dist-exe/GymGate.exe`.

### TASK-194: توضيح وتحسين تباين مسار التنقل في الهيدر (Header Breadcrumbs Contrast & Clarity) (Done)
- **المطلب الأساسي:** «فوق بيبقى مكتوب الرئيسية/ بعديها المكان الي انا فيه حاليا بس الكلمه بتبقى موجوده بلون غامق ف مش واضحه».
- **الحلول المطبقة:**
  1. تعديل تدرج ألوان مسار التنقل (Breadcrumbs) في الهيدر العلوي (`src/components/layout/header.tsx`):
     - تحويل كلمة «الرئيسية» إلى رابط نشط أنيق وفاتح بلون `text-slate-300` عالي الوضوح مع تأثير تفاعلي عند التحويم `hover:text-white` ينقلك بضغطة زر للصفحة الرئيسية.
     - تفتيح علامة الفاصل `/` إلى `text-slate-400` مع وزن خط عريض لتبدو جلية وواضحة.
     - إبقاء عنوان الصفحة الحالية أبيض ناصع وواضح جداً `font-extrabold text-white`.
  2. اجتياز TypeCheck والاختبارات بنجاح وإعادة بناء الحزمة التنفيذية `dist-exe/GymGate.exe`.

### TASK-193: إزالة زر إضافة تنبيه / إعلان من لوحة التحكم (Remove Announcement Button from Dashboard) (Done)
- **المطلب الأساسي:** «شيل زرار أضافه تنبيه / اعلان».
- **الحلول المطبقة:**
  1. إزالة زر «إضافة تنبيه / إعلان» والنافذة المنبثقة المرتبطة به ومتحكمات الحالة من `src/pages/dashboard-page.tsx`.
  2. ضبط عرض شريط الإعلانات في لوحة التحكم بحيث يظهر فقط عند وجود إعلانات نشطة بالفعل مسجلة بالنظام دون إشغال مساحة فارغة أو أزرار غير مستخدمة.
  3. تنظيف الاستيرادات غير المستخدمة وضمان خلو الواجهة والخادم من أي أخطاء TypeCheck.
  4. التحقق واجتياز اختبارات التغطية اللغوية وبناء الحزمة التنفيذية `dist-exe/GymGate.exe`.

### TASK-192: النظام الشامل لإدارة الأكاديميات والحصص الجماعية وملفات المدربين وأرباح الكباتن (Academy & Group Classes System Overhaul) (Done)
- **المطلب الأساسي:**
  1. إزالة صفحة المدربين من القائمة الجانبية الرئيسية ودمجها كتبويب فرعي كامل داخل صفحة «الحصص والتمارين الجماعية» مع الاحتفاظ بكافة وظائف المدربين.
  2. إنشاء حصة تدريبية وباقة مواعيد وتكرار أسبوعي متكامل من نافذة واحدة بضغطة زر (All-in-One Class & Package Creator).
  3. كشف حضور الحصة ومتابعة الرصيد (Trainee Session Attendance Roster): تحضير المشتركين بالنقر على أسمائهم وزر حفظ نهائي يخصم حصة واحدة تلقائياً مع تنبيه بارز في حال تبقي حصة واحدة أو نفاد الرصيد.
  4. الملف الشامل للمدرب 360° (Trainer 360° Profile): إحصائيات المشتركين، الحصص المنفذة، إجمالي الأرباح المصروفة، والأرباح المعلقة.
  5. تقرير ربحية الحصص وصرف أتعاب الكباتن (Session Profitability & Coach Payout): حساب إيراد الحصة وتكلفة المدرب وصافي الربح، وزر صرف أجر المدرب بضغطة زر ينشئ مصروفاً رسمياً ويخصم الخزينة ويوثق بدفتر الأستاذ.
  6. فصل الاشتراكات بملف العضو: قسم خاص باشتراكات الجيم والوقت، وقسم منفصل لاشتراكات الأكاديمية والحصص الجماعية مع عداد الحصص المتبقية.
- **الحلول المطبقة:**
  1. **قاعدة البيانات:** هجرة `v56` أضافت حقول `plan_id` و `default_trainer_fee_minor` لجدول `classes`، و `trainer_fee_minor` و `paid_to_trainer` و `expense_id` و `paid_at` لجدول `class_sessions`، و `default_session_fee_minor` لجدول `trainers`.
  2. **الخدمات الخلفية (`src/core/services/classes.service.ts` و `trainers.service.ts`):** إضافة خدمات `createClassWithPackage`، `saveSessionAttendanceRoster`، `payTrainerForSession`، `getClassProfitsReport`، و `getTrainerProfile`.
  3. **التكامل والأمان:** إضافة صلاحيات التدقيق `CLASS_ROSTER_SAVED` و `TRAINER_SESSION_PAID`، وضمان سلامة القيود والمعاملات الذرية (Transactions) ودقة دفتر الأستاذ.
  4. **الواجهة والتنقل:** دمج تبويب المدربين في صفحة الحصص، وإضافة تبويب أرباح الحصص، وتطوير كشف الحضور اللحظي، وتحديث صفحة ملف العضو.
  5. **التحقق:** إضافة اختبارات شاملة في `tests/classes.test.ts` (21 اختباراً ناجحاً)، واجتياز 732/732 اختباراً عبر 74 جناح اختبار بنسبة 100%، وخلو TypeScript من أي أخطاء، ومطابقة التوثيق `npm run sync:docs`، وبناء الحزمة التنفيذية `dist-exe/GymGate.exe` بنجاح كامل.

### TASK-191: التطوير الشامل للوحة التحكم وغرفة العمليات اللحظية (Comprehensive Dashboard & Real-Time Command Center Overhaul) (Done)
- **المطلب الأساسي:** «الداش بورد راجعها وشوف لو ناقصها حاجه» ثم «ابدء» — فحص لوحة التحكم الشامل وتحويلها إلى غرفة عمليات لحظية متكاملة لمدير وصاحب الجيم.
- **الحلول المطبقة:**
  1. **شريط حالة وردية الخزينة اللحظي (Live Cash Shift Status Bar):** عرض مباشر لوردية الخزينة النشطة بالصالة مع اسم المسؤول وتوقيت الفتح ورصيد البداية وزر إدارة الوردية، وتنبيه بارز عند إغلاق الوردية يوجّه لفتح وردية جديدة قبل استلام أي نقدية.
  2. **المتواجدون بالصالة الآن (Live Floor Occupancy):** عداد لحظي دقيق ومؤشر نبض أخضر تفاعلي يرصد المتدربين المسجل حضورهم اليوم خلال آخر 120 دقيقة ولم يسجلوا انصرافاً بعد.
  3. **أعياد ميلاد المشتركين اليوم (Members Birthdays Today 🎂):** شريط وبطاقات أنيقة للمحتفلين بيوم ميلادهم مع حساب السن تلقائياً وزر إرسال تهنئة مخصصة ومعدّة مسبقاً عبر واتساب بضغطة زر.
  4. **توزيع روافد الدخل الخمسة الكامل (5-Stream Revenue Distribution):** تفنيد بياني متقدم في بطاقة توزيع الدخل لمصادر الإيرادات الخمسة (الاشتراكات، المتجر، الحصص السريعة، التدريب الخاص PT، والديون) بنسب مئوية ومؤشرات متحركة.
  5. **مؤشرات الحصص السريعة والتدريب الخاص:** دمج بطاقات تشغيلية ترصد عدد وإيرادات الحصص السريعة وتذاكر الدخول اليوم وباقات التدريب الخاص النشطة.
  6. **زر التحديث اللحظي الفوري (🔄):** زر في الهيدر يُحدّث كافة بيانات ومؤشرات اللوحة بالتوازي فورياً ويوثق وقت آخر تحديث بدقة.
  7. **الفحوصات والتحقق:** اجتياز جميع اختبارات النظام الـ 729 بنسبة 100%، وخلو TypeScript من أي أخطاء، ومطابقة التوثيق `npm run sync:docs`، وبناء الحزمة التنفيذية `dist-exe/GymGate.exe` بنجاح.

### TASK-190: إلغاء وإزالة بوابة المشتركين الإلكترونية بالكامل (Electronic Member Portal Complete Decommissioning) (Done)
- **المطلب الأساسي:** «وشيل بوابه المشتركين الالكترونيه» — حذف بوابة المشتركين الإلكترونية (`/portal` و `/member-portal`) بالكامل من النظام وإلغاء مساراتها واستدعاءاتها وخدماتها واختباراتها من الواجهة والخادم.
- **الحلول المطبقة:**
  1. **حذف ملفات البوابة ومسارات الـ RPC والخدمة:**
     - حذف ملف صفحة البوابة بالكامل: `src/pages/member-portal-page.tsx`.
     - حذف ملف خدمة البوابة بالكامل: `src/core/services/member-portal.service.ts`.
     - حذف مسار الـ RPC بالكامل: `server/rpc/member-portal.rpc.ts`.
     - حذف جناح اختبارات أمان البوابة: `tests/member-portal-security.test.ts`.
  2. **تنظيف مسارات التنقل والواجهة الأمامية:**
     - إزالة مسار البوابة من جدول المسارات الجانبية `NAV_ROUTES` في `src/routes/nav-routes.ts`.
     - إزالة أيقونة البوابة `Globe` من القائمة الجانبية `sidebar.tsx`.
     - تحويل مساري `/portal` و `/member-portal` في `src/routes/index.tsx` إلى توجيه تلقائي للصفحة الرئيسية (`<Navigate to="/" replace />`).
     - إزالة منطق إعادة توجيه الـ Hash من `src/main.tsx` وتثبيت العرض المباشر لـ `createRoot`.
  3. **تنظيف الخادم وقنوات الاتصال:**
     - إزالة نقاط النهاية العامة للبوابة `POST /api/portal/data` و `POST /api/portal/login` من `server/index.ts`.
     - إزالة تحويلات `/portal` من دالة خدمة الملفات الثابتة `serveStatic`.
     - إزالة خدمة البوابة من سجل RPC في `server/rpc/registry.ts` وواجهة العميل `src/api/index.ts` وتنظيف الأنواع المصدرة.
  4. **تبسيط تسليم كروت المشتركين ورسائل الواتساب:**
     - في خدمة تسليم الكروت `src/core/services/card-delivery.service.ts`: إزالة توليد رابط البوابة المشفر وتضمين كود المشترك والباركود واسم المشترك فقط في نص الرسالة والصورة.
     - في نافذة تسليم ومعاينة الكارت `CardQrDeliveryModal`: إزالة خيار وخانة تضمين رابط البوابة وزر نسخ الرابط ومعاينة الرابط المشفر.
     - في خدمة ورسائل الواتساب `messages.service.ts` و `quick-whatsapp-modal.tsx` و `messages-page.tsx`: إزالة استدعاءات توليد رابط البوابة والوسم `{رابط البوابة}`.
  5. **التحقق والاختبار والبناء:**
     - تحديث اختبارات `tests/card-delivery.test.ts` و `tests/new-features-v52.test.ts`.
     - اجتياز جميع اختبارات النظام: 729/729 اختباراً عبر 74 جناح اختبار بنسبة 100%.
     - اجتياز فحوصات الأنواع `npm run typecheck` و `npm run typecheck:server` بدون أي أخطاء (0 errors).
     - تشغيل `npm run sync:docs` وتحديث أعداد الخدمات (55) والصفحات (35) وأجنحة الاختبارات (74).
     - بناء الحزمة التنفيذية `dist-exe/GymGate.exe` و `dist-exe/GymSystem.exe` بنجاح كامل.

### TASK-189: إلغاء صفحة البحث في الإيصالات وتطوير شريط البحث العلوي للانتقال الفوري لأي عملية وعمليات المتجر (Universal Header Search Bar & Instant Operation Jump) (Done)
- **المطلب الأساسي:** إلغاء صفحة البحث المنفصلة في الإيصالات (`/doc-search`)، وجعل البحث بالكامل عبر السيرش بار العلوي في الهيدر، ودعم الانتقال الفوري والمباشر لأي عملية بمجرد كتابة رقمها والضغط على Enter، حتى لو كانت عملية شراء من المتجر (`store_sale`).
- **الحلول المطبقة:**
  1. **إلغاء صفحة البحث المنفصلة في الإيصالات:**
     - حذف مسار `/doc-search` من جدول التنقل الجانبي `NAV_ROUTES` (`src/routes/nav-routes.ts`).
     - إزالة أيقونة البحث من القائمة الجانبية `sidebar.tsx`.
     - تحويل مسار `/doc-search` إلى تحويل تلقائي للرئيسية (`<Navigate to="/" replace />`).
     - حذف ملف `src/pages/doc-search-page.tsx`.
  2. **تطوير شريط البحث العلوي في الهيدر (`DocNoSearch`):**
     - تقليل الحد الأدنى للبحث من 3 أحرف إلى حرف/رقم واحد (`MIN_CHARS = 1`)، ليعمل مباشرة مع الأرقام البسيطة مثل `1` و `2`.
     - دعم البحث الفوري بالضغط على Enter حتى لو لم ينتهِ وقت الـ debounce؛ فإذا وُجدت نتيجة واحدة ينقل المستخدم إليها فوراً.
     - إضافة اختصار لوحة المفاتيح `Ctrl+K` للتركيز التلقائي على شريط البحث من أي مكان.
     - جعل شريط البحث متجاوباً ومرئياً دوماً عبر مختلف شاشات اللابتوب والديسكتوب (`w-64 sm:w-80 md:w-96`).
  3. **حل معضلة عمليات المتجر والانتقال الفوري التلقائي:**
     - كان الانتقال إلى المتجر يفتح افتراضياً على تبويب الكاشير (`pos`) ولا يُظهر العملية. تم تعديل `StorePage` ليتعرف على `storeTab` و `focusRowId` ويفعّل تبويب «المبيعات» (`sales`) فوراً.
     - في تبويب المبيعات (`SalesTab`): جلب بيانات الفاتورة المحددة وفتح نافذة تفاصيل العملية والإيصال (`setViewing(sale)`) مباشرة أمام المستخدم، وإدراج العملية في أعلى الجدول وتظليلها.
     - التعامل مع عمليات المتجر الأخرى: المرتجعات تفتح تبويب `returns`، وسداد الديون يفتح تبويب `debts`.
     - في المدفوعات (`PaymentsPage`): ربط رقم الإيصال تلقائياً بحقل البحث والفلترة مع تظليل السطر.
  4. **تحسين دقة مطابقة الأرقام المتسلسلة في الخادم (`document-numbers.service.ts`):**
     - معالجة التسلسلات الرقمية الفردية مثل `1` عبر مطابقة التذييل الممتد بالأصفار `%-000001` لمنع المطابقات الخاطئة مع أرقام الفروع أو الأكواد (`B1` / `U1`).
  5. **التحقق والبناء:**
     - إضافة اختبار جديد في `tests/document-numbers.test.ts` واجتياز جميع اختباراته (14/14).
     - اجتياز اختبارات النظام بالكامل: 733/733 اختباراً عبر 75 جناح اختبار بنسبة 100%.
     - اجتياز `npm run typecheck` و `npm run typecheck:server` و `npm run sync:docs`.
     - بناء الحزمة التنفيذية `npm run build:exe` بنجاح وإنتاج `dist-exe/GymGate.exe` و `dist-exe/GymSystem.exe`.

### TASK-188: التطوير الشامل للتقارير المالية وقائمة الدخل والأرباح والخسائر والمديونيات وحركة السيولة (Comprehensive Financial Reports Overhaul, Consolidated P&L, Debt Aging & Liquidity Channels) (Done)
- **المطلب الأساسي:** بناء نظام تقارير مالية مؤسسي متكامل يغطي جميع روافد الإيرادات، قائمة الدخل والأرباح والخسائر (P&L)، تكلفة البضاعة المباعة (COGS)، أعمار الديون المعلقة في السوق، حركة السيولة والأوعية النقدية، مع تصدير نظيف لإكسيل وطباعة تقرير معتمد رسمي.
- **الحلول المطبقة:**
  1. **توحيد روافد الإيرادات الـ 5 المعتمدة في الخادم (`financial-report.service.ts`):**
     - دمج اشتراكات الأعضاء (`payments`)، مبيعات المتجر النقدية (`store_sales`)، سداد ديون المتجر (`store_debt_payments`)، تذاكر الدخول اليومي والحصص السريعة (`quick_sessions`)، وباقات التدريب الخاص (`private_trainings`).
     - معالجة فريدة لمنع الازدواج المالي: مبيعات المتجر الآجلة تُحتسب إيراداتها النقدية فقط عند سداد الدين (`store_debt_payments`).
     - احتساب مردودات المتجر واستردادات الاشتراكات بدقة بحسب تاريخ الحدوث الفعلي.
  2. **قائمة الدخل والأرباح والخسائر الشاملة (Income Statement / P&L):**
     - احتساب تكلفة البضاعة المباعة (`COGS` / `cost_total_minor`).
     - احتساب مجمل الربح التشغيلي (Gross Profit) وهامش مجمل الربح (Gross Margin %).
     - تصنيف المصروفات التشغيلية (الرواتب، الإيجارات، المرافق، الصيانة، البوفيه، النثريات).
     - احتساب صافي الربح الحقيقي (Net Profit) وهامش صافي الربح (Net Margin %).
  3. **المديونيات المعلقة في السوق وتصنيف أعمار الديون (Accounts Receivable & Aging):**
     - رصد متبقيات الاشتراكات النشطة، ديون المتجر، ومتبقيات باقات التدريب الخاص.
     - تصنيف أعمار الديون: جارية (<30 يوم)، متوسطة (30-60 يوم)، متأخرة (>60 يوم).
     - جدول تفصيلي لأكبر 10 أعضاء مدينين (Top 10 Debtors) مع كود العضو والاسم وتفاصيل المديونية.
  4. **حركة السيولة وتوزيع الأوعية النقدية (Liquidity & Cash Flow):**
     - توزيع الأرصدة والتحصيلات عبر خزينة الجيم، خزينة المتجر، المحافظ الإلكترونية، الحسابات البنكية والفيزا، ورصد مسحوبات المالك الشخصية وصافي السيولة المتاحة.
  5. **تصدير إكسيل وطباعة معتمدة:**
     - تصدير CSV بترميز UTF-8 مع BOM (`\uFEFF`) ليفتح مباشرة في Microsoft Excel باللغة العربية دون أي تشويه في الحروف.
     - نافذة معاينة وطباعة رسمية للتقرير المالي على ورق A4 مجهزة بتوقيع المحاسب واعتماد الإدارة وتنسيقات طباعة نظيفة (`@media print`).
  6. **التحقق والبناء:**
     - إنشاء جناح اختبارات متكامل `tests/financial-reports-suite.test.ts`.
     - اجتياز جميع اختبارات المشروع (732/732 في 75 جناح اختبار بنسبة 100%).
     - اجتياز فحوصات الأنواع `typecheck` و `typecheck:server` وفحص تغطية الترجمة `i18n-coverage`.
     - إعادة بناء التطبيق التنفيذي المعبأ `npm run build:exe` بنجاح وإنتاج `dist-exe/GymGate.exe` و `dist-exe/GymSystem.exe`.

### TASK-187: المعاينة الحية لمستند PDF الرسمي والتحكم الحقيقي في تكبير الشعار والطباعة (Official PDF Live Preview & Dynamic Logo Scaling) (Done)
- **المطلب الأساسي:** مطابقة معاينة الإعدادات لشكل الـ PDF الرسمي الذي يطبعه ويحمله النظام في كل مكان، والتحكم الفعلي في حجم الشعار (حيث كان حجم الشعار يثبت ولا يكبر)، ومعاينة الورقة الحقيقية وطباعتها مباشرة كـ PDF.
- **الحلول المطبقة:**
  1. **خدمة توليد معاينة الـ PDF الرسمية في الخلفية (`previewReceiptTemplate`):**
     - إضافة وظيفة `previewReceiptTemplate` في `src/core/services/pdf.service.ts` وتسجيلها في RPC (`server/rpc/pdf.rpc.ts`) وواجهة العميل (`src/api/index.ts`).
     - توليد ملف PDF كامل عبر محرك `pdfkit` بنفس القياسات والقوالب الرسمية (A4) لفواتير الاشتراكات وفواتير مبيعات المتجر، اعتماداً على القيم المدخلة في الشاشة حتى قبل الحفظ.
  2. **فك قيود حجم الشعار في محرك الـ PDF وواجهة المعاينة:**
     - إزالة القيود الثابتة (`Math.min(90, ...)` في محرك الـ PDF و `Math.min(..., 110px/120px)` في الواجهة) وزيادة الحد الأقصى إلى 220px/160pt مع حساب ديناميكي لمساحة بيانات الفاتورة ورقم المرجع لمنع أي تداخل نصي.
     - دعم تدرج حجم الشعار من 40px حتى 220px ليظهر التغيير فورياً على الشاشة وفي ملف الـ PDF الناتج.
  3. **المعاينة والطباعة الحقيقية للـ PDF:**
     - دمج عارض PDF مباشر (`<iframe>` مع Blob URL) في لوحة المعاينة الثابتة وفي نافذة المعاينة المكبرة (`ReceiptPreviewModal`).
     - إتاحة التبديل السلس بين فاتورة اشتراك (عضوية) وفاتورة متجر (مبيعات POS) بنمط الـ PDF الرسمي أو الورقة التفاعلية السريعة.
     - زر «طباعة عينة» وزر «تحميل PDF» يرسلان ويطبعان بايتات الـ PDF الحقيقية المولدة من الخادم بنظام الإطار المعزول.
  4. **التحقق والبناء:**
     - اجتياز اختبارات `tests/pdf.test.ts` (28/28 اختباراً بزيادة اختبارين للمعاينة الحية).
     - اجتياز جميع الـ 731 اختباراً في النظام بنسبة 100%.
     - اجتياز `npm run typecheck` و `npm run typecheck:server` و `npm run build`.
     - إعادة بناء الحزمة التنفيذية `npm run build:exe` بنجاح وإنتاج `dist-exe/GymGate.exe`.

### TASK-186: تخصيص حجم الشعار وضبط ورقة الإيصال الحراري الواقعية (Logo Size Customization & Realistic Thermal Receipt) (Done)
- **المطلب الأساسي:** معالجة شكل الورقة والمعاينة الحرارية وإتاحة تخصيص دقيق لحجم اللوجو المطبوع.
- **الحلول المطبقة:**
  1. **التحكم في حجم اللوجو (`receiptLogoWidth`):**
     - إضافة مفتاح `receiptLogoWidth` في `SETTING_KEYS` والتحقق منه في `settings.service.ts` (من 40px حتى 200px).
     - إضافة شريط تمرير تفاعلي (Slider) في واجهة تصميم الفاتورة للتحكم في عرض الشعار بالبكسل مع معاينة حية لحظية لحجم اللوجو على الورقة.
     - ربط حجم الشعار في مولد الـ PDF (`receipt.ts` و `pdf.service.ts`).
  2. **تصميم الإيصال الحراري الواقعي (80mm Thermal Receipt):**
     - إعادة ضبط شكل ورقة الإيصال الحراري لتطابق الرول الحراري (72mm-80mm) للطابعات الفعلية مثل طابعات إبسون وإكس برينتر:
       - خطوط عربية واضحة ونقية بدون إطارات ثقيلة.
       - تنظيم خطوط رأس الفاتورة، جدول البنود، الإجماليات، رمز الـ QR، والشروط.
  3. **محرك الطباعة المعزول المباشر:**
     - بناء HTML مخصص للطباعة يولد الورقة بدقة 80mm أو A4 ناصعة البياض وواضحة بدون أي إطارات إضافية.
  4. **التحقق والبناء:**
     - اجتياز `typecheck` و `typecheck:server` واختبارات `i18n` بالكامل وبناء `dist-exe/GymGate.exe`.

### TASK-185: ربط وتزامن رقم هاتف المالك مع إعدادات الجيم عند التهيئة الأولى (Owner Phone & Gym Phone Sync on Setup) (Done)
- **المشكلة:** عند كتابة رقم المالك في أول تشغيل للنظام (`/setup`)، كان الرقم يُحذف من payload الخادم في `parseSetupPayload` ولا يُحفظ في إعدادات هاتف الجيم (`gymPhone`)، مما يجعل حقل الهاتف يظهر فارغاً في الإعدادات (`/settings`).
- **الحلول المطبقة:**
  1. **الخادم (`server/index.ts`):** إضافة خاصية `phone` إلى `SetupPayload` وتمرير `raw.phone` إلى خدمة التهيئة `svcSetup`.
  2. **خدمة المصادقة (`src/core/services/auth.service.ts`):** عند إتمام التهيئة بنجاح، يتم حفظ رقم الهاتف في إعداد `SETTING_KEYS.gymPhone` في جدول الإعدادات بجانب حفظه في جدول `users`.
  3. **واجهة الإعدادات (`src/pages/settings-page.tsx`):** إضافة تزامن ذكي (fallback) بحيث لو وُجد رقم المالك المسجل ولم يكن هاتف الجيم قد تم إدخاله بشكل منفصل، يتم ملؤه تلقائياً برقم المالك.
  4. **التحقق والبناء:** اجتياز `typecheck` و `typecheck:server` واجتياز 729/729 اختبار وبناء الحزمة التنفيذية `dist-exe/GymGate.exe`.

### TASK-184: تطوير المعاينة الحية المباشرة لتصميم الفاتورة والإيصال الحراري وإصلاح الطباعة (Live Real-Time Thermal & A4 Receipt Preview) (Done)
- **المطلب الأساسي:** حل مشكلة «تصميم الفاتورة والإيصال الحراري المعاينة مش شغالة» وجعل المعاينة فورية وتفاعلية.
- **الحلول المطبقة:**
  1. **المعاينة الحية المباشرة في الصفحة (Side-by-Side Live Sticky Preview):**
     - إعادة هيكلة شاشة تصميم الفاتورة والإيصال الحراري (`/settings` -> تبويب الفاتورة) لتتضمن عموداً أيمناً للإعدادات ونماذج الإدخال، وعموداً أيسراً ثابتاً (Sticky) يعرض ورقة الإيصال مباشرة أمام عين المستخدم.
     - تحديث ورقة المعاينة لحظياً وفورياً مع أي تعديل يكتبه المستخدم (اسم النادي، الهاتف، العنوان، عنوان الإيصال، الشعار، الضريبة ونسبتها، الشروط، والتذييل).
  2. **دعم التبديل السلس بين الإيصال الحراري (80mm Thermal) والفاتورة الكاملة (A4):**
     - توفير زر تبديل سريع بين نمط الإيصال الحراري الكلاسيكي ونمط الفاتورة الرسمية A4.
  3. **رمز استجابة سريعة QR حقيقي وديناميكي:**
     - توليد رمز QR حقيقي مرسوم عبر مكتبة `qrcode` يحتوي على بيانات الفاتورة والنادي والمبلغ والتاريخ والتحقق، ليكون قابلاً للمسح بكاميرا الهاتف وقارئات الباركود.
  4. **إصلاح الطباعة الحرارية بنظام الإطار المعزول (`printReceiptHtml`):**
     - استبدال استدعاء `window.print()` العام بنظام طباعة معزول عبر iframe يحمل قياسات الصفحة الدقيقة (`@page { size: 80mm auto; margin: 0; }`) لطباعة الورقة البيضاء النقية فقط على طابعات الكاشير بدون أي عناصر واجهة داكنة أو أشرطة جانبية.
  5. **معاينة مكبرة كاملة الشاشة (Expanded Modal):**
     - توفير زر تكبير لمعاينة الورقة بحجم كبير عند الرغبة.
  6. **التحقق والبناء:**
     - اجتياز اختبارات الأنواع `typecheck` و `typecheck:server` بنسبة 100%.
     - اجتياز كافة الاختبارات الـ 729 بنجاح.
     - بناء الحزمة التنفيذية `dist-exe/GymGate.exe`.

### TASK-183: إزالة وحذف موديول البطولات وإنجازات اللاعبين (Championships & Athlete Achievements Removal) (Done)
- **المطلب الأساسي:** حذف موديول البطولات وإنجازات اللاعبين `/championships` بالكامل من النظام والواجهة والقوائم الجانبية، وإلغاء ظهوره في بوابة المشتركين ومسارات الـ RPC.
- **الحلول المطبقة:**
  1. حذف الملفات بالكامل: `src/pages/championships-page.tsx`، `server/rpc/championships.rpc.ts`، `src/core/services/championships.service.ts`.
  2. إزالة المسار من `src/routes/nav-routes.ts`، والأيقونة من `src/components/layout/sidebar.tsx`، والمسار من `src/routes/index.tsx`.
  3. تنظيف استدعاءات الـ RPC في `server/rpc/registry.ts` والواجهة في `src/api/index.ts`.
  4. إزالة قسم الإنجازات والبطولات من بوابة المشتركين في `src/core/services/member-portal.service.ts` و `src/pages/member-portal-page.tsx`.
  5. تنظيف الصلاحيات في `src/core/permissions.ts` والترجمات في `src/i18n/ar.ts`.
  6. تحديث الاختبارات في `tests/new-features-v52.test.ts` و `tests/member-portal-security.test.ts`.
  7. اجتياز كافة الاختبارات الـ 729 بنسبة 100%، وخلو TypeScript من أي أخطاء، وبناء الحزمة التنفيذية `dist-exe/GymGate.exe`.

### TASK-182: إزالة وحذف تقرير مبيعات الموظفين وعمولات الاستقبال (Employee Sales & Commissions Removal) (Done)
- **المطلب الأساسي:** حذف تقرير مبيعات وعمولات الموظفين `/employee-sales` بالكامل من النظام والواجهة والقوائم الجانبية ومسارات الـ RPC.
- **الحلول المطبقة:**
  1. حذف الملفات: `src/pages/employee-sales-page.tsx`، `server/rpc/employee-sales.rpc.ts`، `src/core/services/employee-sales.service.ts`.
  2. إزالة المسار من `src/routes/nav-routes.ts`، والأيقونة من `src/components/layout/sidebar.tsx`، والمسار من `src/routes/index.tsx`.
  3. تنظيف استدعاءات الـ RPC في `server/rpc/registry.ts` والواجهة في `src/api/index.ts`.
  4. تحديث الاختبارات في `tests/new-features-v51.test.ts`.
  5. اجتياز كافة الاختبارات الـ 730 بنسبة 100% وبناء النسخة التنفيذية المحدثة `dist-exe/GymGate.exe`.

### TASK-181: كود الموظف في الأرقام المرجعية لجميع العمليات وفلتر الموظفين والمسؤولين في التقارير المالية (Done)
- **المطلب الأساسي:**
  1. تضمين كود خاص بالموظف (حرف ورقم مثل `U1`, `U2`) مباشرة بعد بادئة الفرع في كافة الأرقام المرجعية للعمليات المقيدة بالنظام (مثال: `B1-U1-RCP-2026-000001` أو `U1-RCP-2026-000001`). توليد الكود تلقائياً عند إنشاء أي حساب مستخدم/موظف مع إمكانية التخصيص.
  2. إتاحة جميع المستخدمين والمسؤولين (المالك، المدير، موظف الاستقبال، المدرب) في فلاتر التقارير المالية والخزينة مع إظهار كود الموظف ودوره بوضوح، وفلترة إيرادات ومصروفات وسندات كل مستخدم بدقة.
- **الحلول المطبقة:**
  1. **قاعدة البيانات والترحيل (Migration v55):**
     - إضافة عمود `user_code TEXT` مع فهرس فريد `idx_users_user_code` في جدول `users`.
     - إنشاء عدّاد `user_code` في جدول `counters` وملء كافة المستخدمين الحاليين بأكواد تسلسلية (`U1`, `U2`, ...).
  2. **خدمات المستخدمين والمصادقة (`users.service.ts` و `auth.service.ts`):**
     - تخصيص `U1` للمالك عند التهيئة الأولى `setup`.
     - توليد تسلسلي تلقائي لكود الموظف عند `createUser` مع دعم التخصيص والتحقق من التفرد.
     - تصدير `requireAnyPermission` للسماح بطلب قائمة الموظفين لمن يمتلك صلاحيات عرض التقارير أو الخزينة دون أخطاء 403.
  3. **محرك الأرقام المرجعية (`document-numbers.service.ts`):**
     - تحديث `nextDocNo` و `assignDocNo` لدعم صيغة: `{branch}-{userCode}-{prefix}-{year}-{seq}`.
     - تحديث محرك البحث `searchByDocNo` ليطابق العمليات سواء بالرقم الكامل أو بدون كود الفرع أو بدون كود الموظف أو برقم السلسلة المجرد.
     - ربط الموظف في حركات المتجر والمردودات وسدادات الآجل وإغلاقات الخزينة وسندات الحضور.
  4. **التقارير المالية (`financial-report.service.ts`):**
     - دعم الفلترة بواسطة `userId` في `getPeriodReport`.
     - تطبيق فلترة المستخدم على الإيرادات والمصروفات والمدفوعات والمستردات والمبيعات اليومية وتفاصيل الورديات.
  5. **واجهات المستخدم:**
     - إضافة فلتر الموظفين في شريط فلاتر صفحة التقارير `/reports` يعرض كل موظف بكوده ودوره `[U1] الاسم (المالك)`.
     - تحديث فلاتر الخزينة والمدفوعات لتضمين المالكين والمديرين مع أكوادهم.
     - إضافة عمود وحقل كود الموظف في إدارة المستخدمين.
  6. **الاختبارات والتحقق:**
     - إضافة جناح اختبار متكامل `tests/employee-doc-numbers-and-filters.test.ts` (4/4 tests green).
     - اجتياز جميع اختبارات المشروع (731/731 في 74 ملف اختبار).
     - بناء الحزمة التنفيذية `dist-exe/GymGate.exe` بنجاح.

### TASK-180: دمج قوالب الفواتير في عقود وإيصالات PDF وتطوير قسم الخزينة والمالية المتقدمة (Done)
- **المطلب الأساسي:**
  1. عكس إعدادات تصميم الإيصالات (اللوجو، رقم الهاتف، العنوان، الضريبة، QR، الشروط والتذييل) فعلياً داخل مستندات PDF المطبوعة والمرسلة للعميل (عقد الاشتراك، إيصال القبض، فاتورة المتجر).
  2. تطوير وتوسيع قسم الخزينة والمالية المتقدمة (`/treasury` و `/payments`):
     - إضافة فلاتر دقيقة حسب الموظف/الكاشير، الوقت/الفترة الزمنية، الصندوق (الجيم/المتجر)، وحالة المطابقة والجرد (عجز/فائض).
     - توفير تبويب سجل القيود وحركات الخزينة المباشرة (Live Financial Ledger) لمعرفة كل قيد ومن قام به ولمن.
     - توفير تبويب ملخص ومقارنة أداء الكاشير والمحصلين (إجمالي المحصل، عدد الورديات، الفروقات).
- **الحلول المطبقة:**
  1. **مستندات PDF الرسمية (`src/core/pdf/*` و `pdf.service.ts`):**
     - دمج دالة `getReceiptSettings` في قوالب `Receipt` و `SubscriptionContract` و `StoreReceipt`.
     - رسم شعار النادي الحقيقي من Buffer بدقة عالية على ترويسة المستند، وعنوان وهاتف النادي.
     - إضافة جدول تفقيط ضريبة القيمة المضافة والشروط المخصصة وتذييل الإيصال، وتفعيل/تعطيل رمز QR حسب الإعدادات.
  2. **خدمات الخزينة والمالية (`src/core/services/cash-session.service.ts` & `finance.service.ts`):**
     - توسيع `listCashSessions` لتدعم فلاتر `openedById`، `fromKey`، `toKey`، `box`، و `discrepancy`.
     - تطوير دالة `getCashierPerformanceSummary` لتجميع المقبوضات والورديات والفروقات لكل مستخدم.
     - تطوير دالة `listLedgerEntries` لربط أسماء الموظفين والأعضاء وأكوادهم وطريقة الدفع مع تجميع الإجماليات الواردة والصادرة.
  3. **واجهات المستخدم (`src/pages/treasury/index.tsx`، `cash-page.tsx`، `payments-page.tsx`):**
     - إعادة بناء صفحة `/treasury` بنظام تبويبات حديث:
       1. «ورديات الخزينة اليومية»: فلاتر تفصيلية حسب الموظف، الصندوق، الحالة، المطابقة، والتواريخ مع فترات سريعة.
       2. «سجل القيود وحركات الخزينة المباشرة»: بطاقات إحصائية للمقبوضات والمصروفات والوارد والصادر، وجدول تفصيلي بكل حركة واسم الموظف والعضو.
       3. «ملخص أداء وتحصيل الكاشير»: مقارنة وتحليل لأداء كل موظف على حدة وإجمالي تحصيله.
     - إضافة فلتر اختيار الكاشير/الموظف في صفحة المدفوعات `/payments`.
  4. **التحقق والاختبار والبناء:**
     - إضافة اختبار شامل `tests/cashier-treasury-filters.test.ts`.
     - اجتياز اختبارات الأنواع `npm run typecheck` و `typecheck:server` بنجاح (0 أخطاء).
     - اجتياز جميع الـ 727 اختباراً في 73 ملف بنسبة 100%.
     - بناء النسخة التنفيذية المحدثة `dist-exe/GymGate.exe` و `dist-exe/GymSystem.exe`.

### TASK-179: إضافة تبويب تصميم الفاتورة والإيصال ومعاينة الورقة الحرارية المطبوعة (`/settings`) (Done)
- **المطلب الأساسي:**
  - بناء صفحة/تبويب مخصص في الإعدادات لتصميم وتخصيص شكل ورقة الفاتورة والإيصال المطبوع، مع كتابة كافة التفاصيل التي ستظهر، وتفعيل/تعطيل العناصر (الشعار، الضريبة، كود QR، الشروط والتذييل)، ورفع لوجو الصالة، مع توفير زر لمعاينة نموذج حي للورقة المطبوعة بنمط الطابعات الحرارية (Thermal 80mm) ونمط A4.
- **الحلول المطبقة:**
  1. **خدمة الإعدادات والتحقق (`src/core/services/settings.service.ts`):**
     - إضافة مفاتيح الإعدادات: `receiptShowLogo`، `receiptLogoData`، `receiptShowTax`، `receiptTaxPercent`، `receiptShowQr`، `receiptFooterText`، `receiptTerms`.
     - دعم التحقق من القيود (نصوص، بوليان، ونسبة الضريبة 0..100%).
  2. **مكون تبويب تصميم الفاتورة والإيصال (`src/components/settings/receipt-template-tab.tsx`):**
     - قسم الترويسة والشعار: تفعيل/تعطيل إظهار الشعار، رفع صورة الشعار (PNG/JPG وتحويلها إلى Data URL)، زر لحذف الشعار وعرض مصغر للمعاينة، وحقل عنوان المستند/الترويسة.
     - قسم بيانات النادي: اسم الصالة الرياضية، هاتف التواصل، والعنوان الرسمي.
     - قسم الضرائب والتحقق: تفعيل ضريبة القيمة المضافة (VAT) ونسبتها المئوية (مثل 14%)، وتفعيل/تعطيل رمز الاستجابة السريعة (QR Code).
     - قسم الشروط والتذييل: نص التذييل الختامي، ومربع شروط وقواعد الاشتراك بالصالة لحماية الحقوق القانونية.
     - مودال المعاينة التفاعلي (`ReceiptPreviewModal`): يحاكي ورقة الطباعة الحرارية (80mm) وفاتورة A4 مع بيانات حية وعينة اشتراك، وشعار النادي، وحساب الضريبة التلقائي، والباركود، والشروط، وزر طباعة تجريبي.
  3. **دمج التبويب بالصفحة والترجمة (`src/pages/settings-page.tsx` & `src/i18n/ar.ts`):**
     - إضافة تبويب "تصميم الفاتورة والإيصال" إلى شريط التبويبات الرئيسي في صفحة الإعدادات.
     - إضافة كافة النصوص والترجمات العربية المقابلة بالكامل.
  4. **التحقق والبناء:**
     - `npm run typecheck` و `npm run typecheck:server` بنجاح (0 أخطاء).
     - `npm test` جميع الـ 72 ملفاً و 725 اختباراً ناجحة بالكامل.
     - بناء النسخة التنفيذية الحديثة بنجاح (`npm run build:exe`).

### TASK-178: تفعيل وعرض إعدادات الجيم والفواتير والباركود والتجميد في واجهة الإعدادات (`/settings`) (Done)
- **المطلب الأساسي:**
  - معالجة غموض وعدم ظهور بعض حقول بند (1.2 إعدادات الجيم والفواتير) في شاشة الإعدادات؛ حيث كانت الحقول مخزنة بالخادم دون إتاحة جميعها في كارت الإعدادات العامة بالواجهة.
- **الحلول المطبقة:**
  1. **إثراء نموذج الإعدادات العامة (`src/pages/settings-page.tsx`):**
     - إضافة حقل **هاتف النادي** (`gymPhone`) لربطه ببيانات التواصل.
     - إضافة حقل **عنوان الإيصال وسند القبض** (`receiptTitle`) مع تلميح توضيحي لظهوره في رأس وتذييل الإيصالات والفواتير.
     - إضافة زر تحكم تفاعلي لتفعيل/تعطيل **تمديد تاريخ الانتهاء عند التجميد تلقائياً** (`freezeExtendsExpiry`).
     - إبقاء وتأكيد وجود نافذة منع المسح المزدوج للباركود (`checkin_duplicate_window_seconds`) مع أزرار سريعة (15ث، 30ث، 45ث، 60ث، 120ث).
  2. **الترجمة والتوثيق (`src/i18n/ar.ts`):**
     - إضافة المفاتيح العربية التوضيحية لخاصية التجميد التلقائي.
  3. **التحقق والاختبار والبناء:**
     - اجتياز اختبارات الأنواع `npm run typecheck` و `typecheck:server` بنجاح (0 أخطاء).
     - اجتياز اختبارات نصوص الترجمة بنسبة 100%.
     - بناء النسخة التنفيذية المحدثة `dist-exe/GymSystem.exe` و `dist-exe/GymGate.exe`.


### TASK-177: إعادة صياغة مظهر وهوية النظام طبقاً لدليل KOTB Digital Solutions (Corporate Visual Rebranding) (Done)
- **المطلب الأساسي:**
  - الاستعانة بدليل الهوية البصرية وشعار شركة KOTB Digital Solutions لإعادة صياغة مظهر النظام (الألوان، الشعار، نصوص الشركة) ليعكس طابع الشركة المؤسسي الفخم.
- **الحلول المطبقة:**
  1. **لوحة ألوان الهوية المؤسسية (`src/index.css`):**
     - تحديث متغيرات Tailwind v4 بالألوان الرسمية لهوية KOTB:
       - الكحلي الليلي (`#0A1A3A`) للأسطح والبانيل.
       - الكحلي الملكي (`#12306B`) والياقوتي (`#2E5BBA`) للأزرار والتوهج والـ Accent.
       - الأسود العميق (`#070F22`) للخلفية الأساسية بدلاً من الرمادي العادي.
       - الذهبي (`#C9A24B`) كلمسة تميز خفيفة وفخمة للنقاط التفاعلية.
       - الرمادي الضبابي (`#EEF1F6` / `#9AA6BD`) للخطوط والنصوص الفرعية.
  2. **مكون الشعار وهوية الشركة (`src/components/ui/kotb-logo.tsx`):**
     - إنشاء المكون الرسومي لشعار KOTB بنمط الخط العريض مع النقطة الذهبية المميزة وعبارة `Digital Solutions`.
     - حفظ الشعار كأصل ثابت في `public/branding/kotb-logo.png`.
  3. **تحديث الشريط الجانبي والدرج المتنقل (`src/components/layout/sidebar.tsx`):**
     - إدراج شارة وهوية KOTB Digital Solutions في أعلى القائمة الجانبية للشاشات الكبيرة ودرج الهاتف المحمول مع تدرج لوني كحلي فخم ورمز حرف K.
  4. **صفحة الدخول وشريط الرأس (`src/pages/login-page.tsx` & `src/components/layout/header.tsx`):**
     - إضافة شعار KOTB وهوية `Digital Solutions` وعبارة `Built Around Excellence` في صفحة الدخول الرسمية.
     - إضافة علامة هوية KOTB Digital Solutions في القائمة المنسدلة لحساب المستخدم.
  5. **الترجمة والبيانات الرسمية (`src/i18n/ar.ts`):**
     - تحديث حقوق الملكية واسم المطور إلى `KOTB Digital Solutions (قطب للحلول الرقمية) — 01288536381`.
     - إضافة الشعار اللفظي المعتمد `Built Around Excellence`.
  6. **التحقق والاختبار والبناء التنفيذي:**
     - اجتياز اختبارات الأنواع `npm run typecheck` و `typecheck:server` بدون أي أخطاء.
     - اجتياز اختبارات الترجمة ونصوص الواجهة بنسبة 100%.
     - بناء البرنامج التنفيذي المحدث `dist-exe/GymSystem.exe` و `dist-exe/GymGate.exe` بنجاح كامل.


### TASK-176: تدقيق وتفصيل التقارير والصفحات المالية (Financial Reports & Audit Clarity) (Done)
- **المطلب الأساسي:**
  - مراجعة صفحة التقارير والصفحات المالية لضمان ظهور كافة التفاصيل المالية بوضوح: معرفة الموظف المسؤول الذي أجرى كل عملية، الفرع التابع له، الرقم المرجعي والإيصال، وتفاصيل العمليات كاملة.
- **الحلول المطبقة:**
  1. **خدمة التقارير المالية بالخادم (`src/core/services/financial-report.service.ts`):**
     - إثراء استعلامات جداول تقارير الفترة الزمنية (`detailedPayments`, `detailedExpenses`, `detailedRefunds`, `detailedVoids`):
       - إضافة اسم الموظف المسؤول المنشئ للعملية (`createdByName` / `voidedByName`).
       - إضافة معرف الفرع (`branchId`).
       - إضافة الرقم المرجعي ورقم الإيصال ورقم الاسترداد (`receiptNo`, `referenceNo`, `refundNo`).
  2. **واجهة صفحة التقارير (`src/pages/reports-page.tsx`):**
     - تحديث أعمدة الجداول التفصيلية لإظهار:
       - رقم الإيصال ورقم الاسترداد بوضوح (`receiptNo` / `refundNo`).
       - اسم الموظف المسؤول (`الموظف`).
       - شارة الفرع التابع للعملية (`BranchBadge`).
       - الرقم المرجعي للتحويلات الإلكترونية وإنستاباي (`#{referenceNo}`).
  3. **واجهة صفحة المدفوعات (`src/pages/payments-page.tsx`):**
     - إضافة عمود الفرع التابع للعملية كبادج رسمي (`BranchBadge`).
     - عرض الموظف المسؤول الذي سجل الدفعة (`createdByName`).
     - عرض الرقم المرجعي للتحويل الإلكتروني ورقم الإيصال.
  4. **التحقق والاختبار والبناء:**
     - اجتياز اختبارات الـ Typecheck للواجهة والخادم بدون أي أخطاء.
     - اجتياز جميع اختبارات النظام (725/725 اختباراً ناجحاً عبر 72 جناحاً).
     - بناء البرنامج التنفيذي المحدث `dist-exe/GymSystem.exe` و `dist-exe/GymGate.exe` بنجاح كامل.


### TASK-175: دعم وتوثيق الرقم المرجعي لتحويلات إنستاباي والمحافظ الإلكترونية (InstaPay & Digital Wallets Reference Verification) (Done)
- **المطلب الأساسي:**
  - تلبية متطلبات السوق المصري في توثيق ومطابقة مدفوعات إنستاباي والمحافظ الإلكترونية (فودافون كاش، اتصالات كاش، أورنج، إنستاباي) عبر تسجيل الرقم المرجعي للتحويل (TxID / Ref) وعرضه في تقفيل الورديات وسجل المدفوعات.
- **الحلول المطبقة:**
  1. **الترجمة والنصوص التفاعلية (`src/i18n/ar.ts`):**
     - إضافة مفاتيح `referenceNoInstaPay` ("رقم عملية إنستاباي / المحفظة المرجعي (Ref / TxID)") و `referenceNoInstaPayHint` لتوجيه موظف الاستقبال لتسجيل رقم التحويل لتسهيل مراجعة الحسابات وتقفيل الوردية.
  2. **نافذة تسجيل المدفوعات المباشرة (`payment-form-modal.tsx`):**
     - عند اختيار طريقة الدفع `instapay` أو `wallet` أو `transfer`، يتم تلقائياً تحويل حقل الرقم المرجعي إلى عنوان واضح ومميز مع مثال إرشادي ونص تنبيهي فوري.
  3. **نافذة تسجيل الاشتراكات الجديدة (`subscription-form-modal.tsx`):**
     - دعم إدخال الرقم المرجعي الذكي في حالة السداد الفوري وتمريره إلى خدمة المدفوعات `api.payments.record`.
  4. **جدول سجل المدفوعات والماليات (`payments-page.tsx`):**
     - عرض الرقم المرجعي كبادج مميز بلون السيان تحت اسم طريقة الدفع في الجدول لتسهيل مطابقته مع تقارير البنك والمحفظة.
  5. **التحقق والاختبار والبناء:**
     - اجتياز الـ Typecheck للواجهة الأمامية والخادم (0 أخطاء).
     - اجتياز فحص تغطية الترجمة `i18n-coverage.test.ts` (100%).
     - بناء البرنامج التنفيذي المحدث `dist-exe/GymGate.exe` بنجاح كامل.

### TASK-174: إصلاح وتزامن قنوات RPC للخدمات الجديدة وتأمين أنواع كود الخصم (RPC Registry Full Alignment & Promo Types Hardening) (Done)
- **المطلب الأساسي:**
  - معالجة المشاكل المكتشفة في النظام بخصوص عدم تطابق أسماء استدعاءات RPC بين الواجهة الأمامية وسيرفر Node.js في 6 وحدات، وضبط دقة الأنواع في دالة التحقق من كود الخصم.
- **الحلول المطبقة:**
  1. **إصلاح ومواءمة استدعاءات RPC (24 دالة مسجلة):**
     - تعديل `src/api/index.ts` لمطابقة أسماء دوال السجل في السيرفر:
       - الجلسات السريعة `quickSessions`: (`create`، `list`، `getById`، `getStats`).
       - الديون `debts`: (`list`، `pay`).
       - المشتريات `purchases`: (`createInvoice`، `getInvoiceById`، `listInvoices`، `payInvoiceDebt`).
       - التدريب الخاص `privateTraining`: (`createPackage`، `listPackages`، `create`، `recordSession`، `getById`، `list`، `getSummary`).
       - الإعلانات `announcements`: (`create`، `update`، `delete`، `getById`، `listActive`، `listAll`).
       - مبيعات الموظفين `employeeSales`: (`getReport`).
     - إضافة دالة `getById` إلى سجل `announcements.rpc.ts`.
     - تأكيد النتيجة: `client calls missing from registry: (none)`.
  2. **تحصين الأنواع في خدمة كود الخصم (`src/core/services/promo.service.ts`):**
     - استبدال الـ `any` في باراميترات `validatePromoCode` بواجهة `ValidatePromoInput` محددة ونوع اتحادي صارم `ServiceActor | ValidatePromoInput | string`.
  3. **التحقق والاختبار والبناء:**
     - اجتياز جميع اختبارات Vitest بنسبة 100% (725/725 اختباراً ناجحاً عبر 72 ملفاً).
     - اجتياز الـ Typecheck للواجهة الأمامية والخادم (0 أخطاء).
     - بناء البرنامج التنفيذي المحدث `dist-exe/GymGate.exe` بنجاح كامل.

### TASK-173: تقييد دخول المشترك بالفرع الأساسي + تدقيق التقارير المالية والوسائل الإلكترونية (Home Branch Check-in Restriction & Financial Reports Audit) (Done)
- **المطلب الأساسي:**
  1. إضافة إعداد في ملف المشترك يسمح بتحديد هل مسموح له دخول الفروع الأخرى أم مقيد بفرعه الأساسي فقط (`home_branch_only`).
  2. توضيح وحل سبب ظهور رسالة «غير مسموح لك بعمل كذا» للمالك في إعدادات الفروع.
  3. تدقيق صفحات التقارير المالية والتأكد من إظهارها التفاصيل الكاملة وتوافقها مع وسائل الدفع الحديثة (إنستاباي ومحافظ إلكترونية).
- **الحلول المطبقة:**
  1. **قاعدة البيانات وترقية Schema (Migration v54):**
     - إضافة حقل `home_branch_only INTEGER NOT NULL DEFAULT 0 CHECK (home_branch_only IN (0, 1))` إلى جدول `members`.
  2. **خدمة الأعضاء والاستقبال وتسجيل الدخول (`members`, `attendance`, `reception`, `sync`):**
     - دعم الحقل في كافة عمليات الإضافة والتعديل والمزامنة بين الفروع.
     - عند تسجيل الحضور بالباركود أو البحث السريع، إذا كان `home_branch_only = 1` وفرع الدخول الحالي ليس الفرع التابع له العضو (`branch_id`)، يتم رفض الحضور فوراً بسبب `BRANCH_NOT_ALLOWED` مع نص عربي واضح: «دخول المشترك مقيد بفرعه الأساسي فقط».
  3. **واجهات المستخدم والترجمة (`member-form-modal`, `member-profile`, `ar.ts`):**
     - إضافة خيار تفاعلي (Checkbox) «تقييد الدخول بالفرع الأساسي فقط» في نافذة إضافة وتعديل المشترك.
     - إضافة شارة توضيحية في بروفايل المشترك تدل على تقييده بفرعه الأساسي.
  4. **سبب رسالة المنع للمالك:**
     - إعدادات شبكة الفروع الربط التزامني (المنافذ وسر المزامنة) مخصصة فقط لوضع المطور لحماية استقرار قواعد البيانات المتزامنة، بينما المالك لديه كامل الصلاحيات لجميع العمليات المالية وإدارة الفروع والأنفاق.
  5. **تدقيق التقارير المالية وتحديث الإيصالات:**
     - التحقق من دعم كافة طرق الدفع (كاش، إنستاباي، محفظة إلكترونية، بطاقة بنكية) في سجل العمليات، وإيصالات المتجر PDF عبر الاستعلام الديناميكي.
  6. **التحقق والبناء:**
     - اجتياز 725/725 اختبار في Vitest (72 ملف اختبار).
     - اجتياز الـ Typecheck للعميل والخادم (0 أخطاء).
     - بناء البرنامج التنفيذي `dist-exe/GymGate.exe` بنجاح كامل.

### TASK-172: إزالة وحذف الديمو والبيانات التجريبية من واجهات النظام (Complete Demo Removal from UI & Login) (Done)
- **المطلب الأساسي:**
  - إلغاء الديمو من النظام بالكامل بناءً على طلب المستخدم، بحيث تصبح شاشة الدخول وباقي واجهات النظام إنتاجية ورسمية 100% دون أي أزرار أو خيارات دخول تجريبي.
- **الحلول المطبقة:**
  1. **إزالة خيار الدخول التجريبي من شاشة تسجيل الدخول (`src/pages/login-page.tsx`):**
     - حذف صندوق وزر «دخول تجريبي سريع بنقرة واحدة (ديمو)» التلقائي بحساب Owner.
     - تنظيف الاستيرادات وإزالة الأيقونات غير المستخدمة.
  2. **إزالة خيار زراعة البيانات التجريبية من شاشة المطور (`src/pages/developer-page.tsx`):**
     - حذف زر «زراعة بيانات تجريبية» من شريط أدوات ترويسة صفحة المطور وإزالة الدالة المرتبطة به.
  3. **تعطيل راية الديمو التلقائية (`.env.development`):**
     - ضبط `VITE_SEED_DEMO=0`.
  4. **التحقق والبناء:**
     - اجتياز فحص الـ TypeScript للعميل والخادم (0 أخطاء).
     - اجتياز اختبار تغطية الترجمة `tests/i18n-coverage.test.ts`.
     - بناء الحزمة والنسخة التنفيذية `dist-exe/GymGate.exe` بنجاح وتحديث كافة الملفات.

### TASK-171: مؤشر حالة نفق Cloudflare لكافة المستخدمين والتشغيل التلقائي عند بدء النظام (Cloudflare Tunnel Status Indicator & Boot Autostart) (Done)
- **المطلب الأساسي:**
  - وضع علامة/مؤشر في شريط النظام يوضح هل نفق Cloudflare يعمل أم لا، ويكون مرئياً ومتاحاً لجميع المستخدمين (استقبال، مدربين، إدارة، مالك) دون تقييد.
  - التأكد من أنه طالما تم حفظ بيانات النفق (`tunnel_token` أو دومين)، فإن النفق يعمل تلقائياً بمجرد فتح وتشغيل النظام دون الحاجة لتدخل يدوي.
- **الحلول المطبقة:**
  1. **مؤشر الحالة الدائم في الترويسة لكافة المستخدمين (`TunnelStatusIndicator`):**
     - إنشاء المكون `src/components/layout/tunnel-status-indicator.tsx` وعرضه بجانب مؤشر المزامنة في شريط الترويسة `src/components/layout/header.tsx`.
     - يعرض نقطة نبض خضراء ساطعة مع عبارة «النفق متصل» عند عمل النفق، ونقطة كهرمانية «النفق متوقف» عند انقطاعه، ورمادية «غير مفعل» عند عدم إعداده.
     - قائمة منسدلة تفاعلية تتيح نسخ رابط النفق بنقرة واحدة، وفتح الرابط في المتصفح، وزر إعادة التشغيل/البدء السريع للمالك والإدارة.
     - إتاحة فحص الحالة عبر `GET /api/system/tunnel-status` لجميع الجلسات المسجلة بدون حجب.
  2. **التشغيل التلقائي عند إقلاع النظام (`autostartTunnelIfConfigured`):**
     - ربط دالة التشغيل التلقائي في `server/index.ts` فور فتح قاعدة البيانات وبدء تشغيل السيرفر. إذا وُجد توكن النفق وكان ملف `cloudflared` مثبتاً، يتم تشغيل النفق فوراً وتأكيد اتصاله في الخلفية.
     - آلية إعادة الاتصال التلقائي (Auto-Reconnect) كل 5 ثوانٍ عند حدوث أي انقطاع غير مقصود لشبكة الإنترنت أو خروج العملية.
  3. **صلاحيات الإدارة والتشغيل:**
     - فتح صلاحية تشغيل وإيقاف وتكوين النفق للمالك وحاملي صلاحية `settings.edit` بدلاً من حصرها فقط على حساب المطور (`isDeveloperActor`).
  4. **التحقق الشامل:**
     - إضافة 3 اختبارات جديدة في `tests/permanent-tunnel.test.ts` ونجاح 13/13 اختباراً.
     - اجتياز اختبارات Vitest بنجاح (724 اختباراً)، وتوافق الـ TypeScript للعميل والخادم (0 أخطاء).
     - بناء الحزمة والبرنامج التنفيذي `dist-exe/GymGate.exe` بنجاح كامل.

### TASK-170: إصلاح وتضمين رابط بوابة المشترك في رسائل الواتساب (WhatsApp Portal Link Delivery Fix) (Done)
- **المشكلة:**
  - عند إرسال الكارت أو الرسالة عبر الواتساب، كانت الرسالة تصل بدون رابط بوابة المشترك الذكية (Member Portal Link).
  - السبب: في `card-delivery.service.ts`، كانت صورة الكارت تُنشأ بـ `media.caption` ثابتة لا تحتوي على الرابط، بينما كان الرابط يوضع في `body`. وعند إرسال الحمولة إلى بوابة الواتساب المحلية (`whatsapp-gateway/wa-send.js`)، كانت البوابة تختار `media.caption` وتتجاهل `body/message` تماماً، مما يؤدي لوصول الصورة مع النص القديم الخالي من الرابط. بالإضافة إلى ذلك، في نافذة الكارت المباشرة لم يكن يتم انتظار الرابط في حال تأخر جلبه.
- **الحلول المطبقة:**
  1. **مركزية توليد رابط البوابة (`src/core/services/member-portal.service.ts`):**
     - استخراج دالة `buildMemberPortalUrl(db, memberId, memberCode?, origin?)` الموثوقة التي تفحص مسار النفق أولاً، ثم شبكة الواي فاي المحلية IP، ثم العنوان المحلي، لضمان توليد رابط صالح ومحمى ومشفر بالـ HMAC Token دائماً.
  2. **تحديث خدمة إرسال الكروت (`src/core/services/card-delivery.service.ts`):**
     - تحديث `sendPendingCardDeliveries` لتوليد الرابط عبر `buildMemberPortalUrl`.
     - تعيين `media.caption = body` حتى يحمل نص وصف الصورة (Caption) الرابط ورقم العضوية وكود الباركود وبيانات المطور بالكامل.
  3. **تحديث بوابة الواتساب (`whatsapp-gateway/wa-send.js`):**
     - تعديل دالة الإرسال لتعطي الأولوية لنص الرسالة المُمرر `(message && message.trim()) ? message : (media.caption || '')`، مما يضمن وصول النص الكامل متضمناً الرابط.
  4. **تحديث نافذة إرسال الكارت (`src/components/cards/card-qr-delivery-modal.tsx`):**
     - جعل دالة `handleShareWhatsAppDirect` غير تزامنية (async) والتحقق من جلب رابط البوابة فوراً في حال عدم اكتمال تحميله قبل الضغط على زر "واتساب مباشر".
  5. **دعم الوسوم في قوالب الرسائل (`src/core/whatsapp.ts` & `src/core/services/messages.service.ts`):**
     - إضافة دعم استبدال وسوم `{رابط البوابة}` و `{رابط الكارنيه}` و `{الرابط}` في `fillMessagePlaceholders` ليتم استبدالها برابط البوابة في رسائل الترحيب والمقبوضات والمراسلات السريعة.
     - ربط الرابط في `QuickWhatsAppModal` و `MessagesPage`.
  6. **التحقق الشامل:**
     - إضافة اختبار فحص تضمين الرابط في `media.caption` في `tests/card-delivery.test.ts`.
     - إضافة اختبار استبدال وسوم الرابط في `tests/messages.test.ts`.
     - نجاح جميع اختبارات Vitest الـ 721 عبر 72 جناح اختبار.
     - اجتياز فحص الـ TypeScript للعميل والخادم (0 أخطاء).
     - بناء النسخة التنفيذية `dist-exe/GymGate.exe` و `dist-exe/GymSystem.exe` بنجاح.

### TASK-169: إنشاء حقيبة الهوية والتسويق (Commercial Brand & Marketing Kit: marketing/) (Done)
- **المطلب الأساسي:**
  - إنشاء مجلد مخصص وشامل لكافة المواد والأصول المتعلقة بالهوية البصرية والتسويق لنظام GymGate.
- **الحلول المطبقة:**
  1. إنشاء المجلد [`marketing/`](file:///d:/Systems/Gym/marketing/) وتنظيمه بهيكلية احترافية:
     - [`marketing/README.md`](file:///d:/Systems/Gym/marketing/README.md): الفهرس والدليل الاسترشادي السريع للحقيبة التسويقية.
     - [`marketing/brand-identity.md`](file:///d:/Systems/Gym/marketing/brand-identity.md): دليل الهوية البصرية، الألوان المعتمدة (Cyber Cyan, Emerald Green, Onyx Dark)، الخطوط (Cairo)، نبرة الصوت وشخصية البراند.
     - [`marketing/social-media-posts.md`](file:///d:/Systems/Gym/marketing/social-media-posts.md): نصوص وحملات السوشيال ميديا الجاهزة للنشر، أفكار وسيناريوهات تصوير فيديوهات قصيرة (Reels & TikTok)، وبنك الهاشتاجات.
     - [`marketing/sales-pitch-and-proposals.md`](file:///d:/Systems/Gym/marketing/sales-pitch-and-proposals.md): نصوص التواصل المباشر ورسائل الواتساب لملاك الجيمات، سكريبت المكالمات، المقارنة التنافسية ضد الإكسيل والبرامج السحابية، والردود المفحمة على الاعتراضات.
     - [`marketing/features-showcase.md`](file:///d:/Systems/Gym/marketing/features-showcase.md): تحويل كافة ميزات النظام الـ 17 إلى عوائد وقيمة مالية وأرباح لصاحب الجيم.
     - الأصول البصرية والمتجهات: [`marketing/assets/logo-primary.svg`](file:///d:/Systems/Gym/marketing/assets/logo-primary.svg) و [`marketing/assets/logo-horizontal.svg`](file:///d:/Systems/Gym/marketing/assets/logo-horizontal.svg) و [`marketing/assets/badge-offline-first.svg`](file:///d:/Systems/Gym/marketing/assets/badge-offline-first.svg).
  2. ربط الحقيبة في الترويسة الرئيسية لـ [`PROJECT_OVERVIEW.md`](file:///d:/Systems/Gym/PROJECT_OVERVIEW.md).

### TASK-168: تحويل الاسم التجاري والبراند بالكامل إلى GymGate (Complete Brand Transition to GymGate) (Done)
- **المطلب الأساسي:**
  - تغيير اسم المشروع بالكامل إلى **GymGate** عبر كافة ملفات ومكونات المشروع وواجهات المستخدم ومستندات التسويق وملفات البناء والتشغيل، مع الحفاظ الصارم على استمرارية البيانات وعدم كسر أي تثبيت سابق.
- **الحلول المطبقة:**
  1. **ملفات التسويق والتوثيق والواجهة:**
     - تحديث عنوان ووصف النظام في `index.html` و `PROJECT_OVERVIEW.md` إلى `GymGate — Yassen Mohamed Kotb | 01288536381`.
     - تحديث قاموس النصوص العربي في `src/i18n/ar.ts` لضبط اسم النظام والبراند التجاري وشعار البرنامج.
     - تحديث رسائل تفعيل التراخيص وبطاقات الدعم في `src/components/settings/license-settings-card.tsx` و `src/pages/license-page.tsx`.
     - تحديث ترويسة بطاقة العضو الرقمية في `src/pages/member-portal-page.tsx` إلى `OFFICIAL GYMGATE PASS`.
  2. **توافق مسارات وقواعد البيانات (Data Continuity & Backward Compatibility):**
     - تحديث `server/config.ts` ليدعم متغيرات `GYMGATE_DATA_DIR` و `GYMGATE_HOST` مع الفحص التلقائي لمجلد `%LOCALAPPDATA%\GymSystem` في حال وجوده ليتم استخدامه بسلاسة تامة دون فقدان أي بيانات للاشتراكات أو الأعضاء أو المعاملات المالية السابقة.
  3. **توليد ملفات الـ PDF ومزامنة الفروع ومفتاح التخزين:**
     - تحديث مولدات الفواتير والعقود وكشوف المرتبات وإيصالات القبض ليكون المنشئ والمؤلف `GymGate`.
     - تحديث الـ User-Agent في خدمة المزامنة `sync.service.ts` إلى `GymGate-Sync/1.0`.
     - تحديث مفاتيح الذاكرة المحلية في `client.ts` و `sidebar.tsx` لتقرأ المفاتيح القديمة `gymsystem_*` وتحفظ المفاتيح الجديدة `gymgate_*`.
  4. **الحزم والتشغيل والتنفيذ (Executables & Launchers):**
     - تحديث `scripts/build-exe.mjs` لإنتاج `dist-exe/GymGate.exe` مع إنشاء نسخ متوافقة تلقائياً باسم `GymSystem.exe` و `GymGate-Branch2.exe`.
     - تحديث `scripts/installer.iss` لمثبت البرامج Inno Setup 6.
     - تحديث ملفات الدُفعات (Batch scripts): `scripts/windows/start-gymsystem.bat` و `scripts/windows/start-branch2.bat` وإنشاء `scripts/windows/start-gymgate.bat`.
  5. **التحقق الشامل:**
     - اجتياز اختبارات الأنواع `npm run typecheck` و `npm run typecheck:server` بنسبة 100% وبدون أي أخطاء (0 errors).
     - اجتياز جميع اختبارات Vitest الـ 720 اختباراً عبر 72 ملف اختبار.
     - بناء الحزمة والملف التنفيذي `dist-exe/GymGate.exe` بنجاح كامل.

### TASK-167: إنشاء ملف المواصفات التسويقية والدليل الفني للذكاء الاصطناعي (Commercial Marketing Showcase & AI Blueprint: PROJECT_OVERVIEW.md) (Done)
- **المطلب الأساسي:**
  - إنشاء ملف توثيقي شامل بصيغة Markdown (`PROJECT_OVERVIEW.md`) يضم كافة مميزات النظام ومواصفاته الفنية ليُستخدم في التسويق للعملاء ويكون مرجعاً فورياً لتلقين أي نموذج ذكاء اصطناعي (AI Prompt Primer) مع الالتزام بتحديثه كلما تم تعديل أو إضافة أي شيء في النظام.
- **الحلول المطبقة:**
  1. إنشاء ملف [`PROJECT_OVERVIEW.md`](file:///d:/Systems/Gym/PROJECT_OVERVIEW.md) بتنسيق تسويقي وتقني متكامل:
     - نبذة تنفيذية للمستثمرين وأصحاب الصالات والقيمة المضافة (Value Propositions).
     - تفصيل دقيق لـ 17 وحدة وظيفية في النظام (الأعضاء، الكروت، بوابة اللاعب، الحضور، الاشتراكات، الخزينة المزدوجة، المتجر، الموردين، المدربين، الكلاسات، الرواتب، الـ InBody، البطولات، الواتساب، الفروع المتعددة، الصلاحيات، والنسخ الاحتياطي).
     - المخطط المعماري الكامل للتقنيات والباك-اند وقاعدة البيانات والقواعد الذهبية الخمس.
     - نص تلقين موحد للذكاء الاصطناعي (AI Prompt Primer) يمكن نسخه بنقرة واحدة لفهم المشروع فورياً.
  2. تحديث عقد التعليمات الرئيسي [`AGENTS.md`](file:///d:/Systems/Gym/AGENTS.md) بإضافة بند إلزامي لكافة وكلاء الذكاء الاصطناعي بتحديث `PROJECT_OVERVIEW.md` باستمرار عند تعديل أو إضافة أي ميزة.
  3. ربط الملف في [`.ai/project.md`](file:///d:/Systems/Gym/.ai/project.md).
- **التحقق:**
  - تم فحص وتزامن التوثيق عبر `npm run sync:docs`.

### TASK-166: تكبير رمز QR وتطوير صفحة بوابة وكارت العضو (Member Portal & Card Page Large QR & Rich Features) (Done)
- **المطلب الأساسي:**
  - تكبير رمز الـ QR الخاص بكارت العضوية بحيث يكون واضحاً جداً وسهل المسح على شاشات الكمبيوتر واللابتوب والموبايل، وتطوير وتوسيع الصفحة بميزات وإحصائيات متقدمة للاعب.
- **الحلول والتطويرات المطبقة:**
  1. **تكبير ودقة رمز QR:** رفع دقة التوليد إلى 800 بكسل مع مسار عالي التباين، وزيادة مساحة عرضه على الكارت إلى `w-52 h-52` حتى `md:w-64 md:h-64` (أكثر من ضعف الحجم السابق).
  2. **نافذة التكبير للشاشة الكاملة (Full-Screen Zoom Modal):** زر مخصص لتكبير الـ QR إلى حجم عملاق (`w-96 h-96`) لسهولة توجيهه ومسحه بواسطة قارئ الباركود في الاستقبال.
  3. **تنزيل ونسخ الكارت:** زر تنزيل مباشر لصورة الكارت والرمز كملف PNG إلى جهاز اللاعب أو هاتفه، وزر نسخ كود العضوية بنقرة واحدة.
  4. **شريط المؤشرات السريعة (4 KPIs):** إحصائيات فورية عن مدة الاشتراك، الحصص المتبقية، عدد زيارات الشهر الحالي، والوضع المالي للمشترك.
  5. **مؤشر تقدم الاشتراك (Progress Bar):** شريط بياني متدرج يوضح النسبة المئوية للأيام المنقضية والمتبقية من الاشتراك.
  6. **تطور قياسات الـ InBody:** مقارنة تلقائية بين آخر فحصين لقياسات الجسم توضح مقدار الزيادة أو النقصان في الوزن، نسبة الدهون، والكتلة العضلية بمؤشرات ملونة.
  7. **التواصل السريع مع الاستقبال:** إضافة زر محادثة واتساب مباشر مع استقبال الجيم وزر اتصال هاتفي معبأ تلقائياً برقم هاتف الجيم.
- **التحقق:**
  - اختبارات الوحدة واختبارات الأمان `tests/member-portal-security.test.ts` و `tests/i18n-coverage.test.ts` ناجحة بنسبة 100%.
  - فحص الأنواع TypeScript نظيف تماماً (client + server: 0 errors).
  - بناء وتحديث الحزمة التنفيذية `dist-exe/GymSystem.exe`.

### TASK-165: إصلاح توجيه رابط بوابة العضو مع موجه الهاش (HashRouter Member Portal Routing Fix) (Done)
- **المشكلة الملاحظة:**
  - عند فتح رابط العضو المرسل مع الواتساب (`https://gym.kotb.dpdns.org/portal?token=...`) كان المتصفح يُظهر صفحة تسجيل دخول موظفي النظام بدلاً من شاشة كارت اللاعب واشتراكه.
- **السبب الجذري:**
  - الواجهة الأمامية React مبنية بالكامل باستخدام `<HashRouter>` (المستخدم في تطبيقات الديسكتوب المنفردة لمنع تعارض المسارات).
  - عند طلب الرابط بمسار مباشر `/portal?token=...`، كان الخادم يرسل `index.html`، وعند إقلاع `<HashRouter>` كان يجد قيمة الهاش فارغة (`hash = ""`) فيعتبر المسار هو الصفحة الرئيسية `/` المحمية بـ `<RequireAuth>`، وبما أن اللاعب ليس موظفاً وليس لديه جلسة دخول، كان يتم توجيهه تلقائياً إلى `#/login` (شاشة دخول الموظفين)، بالإضافة إلى أن `useSearchParams` في React Router يقرأ المعاملات من الهاش وليس من `window.location.search`.
- **الحلول المطبقة:**
  1. **الخادم (`server/index.ts`):** إضافة تحويل تلقائي (302 Redirect) لأي طلب مباشر على مسار `/portal` أو `/member-portal` ليتحول إلى `/#/portal${url.search}` حاملاً التوكن المشفر فوراً.
  2. **عميل الواجهة (`src/main.tsx`):** إضافة فحص تمهيدي فوري عند الإقلاع، إذا كان المسار المباشر بدون هاش هو `/portal`، يتم استبدال الرابط بـ `/#/portal${params}` قبل تحميل الـ Root لمنع وميض شاشة الدخول.
  3. **استخراج التوكن (`src/pages/member-portal-page.tsx`):** دعم استخراج التوكن سواء كان قادماً من معلمات React Router (`searchParams`) أو معلمات الرابط الأصلية (`window.location.search`) أو معلمات الهاش (`window.location.hash`) مع حفظه الآمن في `localStorage`.
  4. **إنشاء الروابط في الخدمات:** تحديث `card-delivery.service.ts` و `member-portal.service.ts` لتوليد الروابط مباشرة بصيغة `/#/portal?token=...` المتوافقة مع الهاش في رسائل الواتساب القادمة.
- **التحقق:**
  - تم تحديث وتمرير `tests/member-portal-security.test.ts` واختبار كافة سيناريوهات الحماية.
  - نجاح كامل الاختبارات الـ 720 اختباراً عبر 72 جناح اختبار.
  - فحص TypeScript خالي من الأخطاء (client + server: 0 errors).
  - بناء وتحديث الحزمة التنفيذية `dist-exe/GymSystem.exe`.

### TASK-164: إدارة نفق Cloudflare والدومين الثابت وتأمين إعدادات الشبكة والمزامنة للمطور فقط (Cloudflare Tunnel Custom Domain & Dev-Exclusive Network Lockdown) (Done)
- **المطلب الأساسي:**
  - إظهار قسم التحكم الكامل بنفق Cloudflare (Cloudflare Tunnel) للمطور في شاشة الشبكة، بما يتيح وضع الدومين الثابت المخصص (Permanent Custom Domain)، رمز النفق (Tunnel Token)، والتحكم الكامل في تشغيل/إيقاف النفق.
  - قصر وتأمين صلاحية تعديل أي شيء في جزء الشبكة أو المزامنة أو النفق على حساب المطور فقط (`isDeveloperActor`) ومنع أي حساب آخر (حتى المالك/الاستقبال) من تعديل إعدادات الربط أو الفروع أو النفق لحماية النظام من التخريب أو العبث.
- **الأسباب الجذرية المكتشفة:**
  1. بطاقة الشبكة `SimpleNetworkCard` كانت تحتوي على زر نفق TryCloudflare السريع فقط دون أي حقول لإدخال التوكن الدائم أو الدومين المخصص، ولم تكن تميز واجهة المطور.
  2. دالة `currentActor` في السيرفر لم تكن تستعلم عن عمود `is_developer` من جدول المستخدمين، مما كان يحرم حساب المطور من تأكيد صفته على مستوى الخادم في بعض الطلبات.
  3. نقاط تعديل النفق في `server/index.ts` ودالة `updateBranchConfig` في `sync.service.ts` ومسار `sync.rpc.ts` كانت تسمح للمالك العادي (`settings.edit`) بالتعديل، مما خالف متطلب حصر الإدارة التقنية الحساسة بالمطور فقط.
- **الحلول المطبقة:**
  1. ترقية `SimpleNetworkCard.tsx` وإضافة قسم مخصص متكامل لحساب المطور (`isDeveloper`) لإدارة نفق Cloudflare: إدخال الدومين الثابت المخصص، إدخال رمز النفق مع استخراج التوكن الذكي `extractTunnelToken` (يقبل التوكن مباشرة أو أمر تثبيت الخدمة كاملاً)، زر [حفظ وتشغيل النفق الدائم]، زر [تشغيل نفق فوري TryCloudflare]، زر [إيقاف النفق]، وزر [مسح التوكن وإيقاف النفق].
  2. تأمين قفل الصلاحيات لغير المطور في الواجهة: إخفاء أزرار تعديل إعدادات الربط وتعديل الفروع عن أي مستخدم غير مطور، واستبدالها بشارة قفل هادئة وتنبيه حماية واضح.
  3. تأمين الخادم (`server/index.ts`): تقييد نقاط `/api/system/start-cloudflare-tunnel`، `/api/system/stop-tunnel`، و `/api/system/configure-permanent-tunnel` بالتحقق الصارم `isDeveloperActor(actor)`.
  4. تأمين المزامنة المركزية (`sync.service.ts` & `server/rpc/sync.rpc.ts`): تقييد دالة تعديل إعدادات الفرع `updateBranchConfig` برفض أي حساب غير مطور عبر `errors.developerOnly`.
  5. تحسين معالجة اتصال النفق في `server/tunnel.ts` ليتعرف فوراً على استقرار اتصال النفق الدائم دون تأخير الـ 25 ثانية القديم.
- **التحقق:**
  - 720/720 اختباراً ناجحاً عبر 72 ملف اختبار (اجتياز 100%).
  - Typecheck خالي من الأخطاء (client + server: 0 errors).
  - i18n coverage 100% اجتياز كامل.
  - بناء النسخة التنفيذية المحدثة `dist-exe/GymSystem.exe`.

### TASK-163: إصلاح وتكامل الشبكة والمزامنة ونفق Cloudflare ومزامنة الفروع (Network & Branch Sync Full Integration) (Done)
- **المطلب الأساسي:**
  - حل مشكلات شاشة وقسم "الشبكة والمزامنة" بالكامل ("ألجزء الخاص ب الشبكه والمزامنه فيه مشكله باين").
  - **الأسباب الجذرية المكتشفة:**
    1. كانت نقاط `/api/system/network-info` و `/api/system/tailscale-status` و `/api/system/start-cloudflare-tunnel` غير مفعّلة في السيرفر وتُرجع 404، مما أدى لعدم ظهور كود QR للشبكة المحلية وظهور عنوان `127.0.0.1` بدلاً من عنوان الواي فاي الحقيقي وفشل بدء نفق Cloudflare.
    2. نقاط مزامنة الفروع السحابية `/api/sync/ping` و `/api/sync/push` و `/api/sync/pull` لم تكن مربوطة في راوتر السيرفر وكانت ترجع 404 أو تفشل بسبب متطلبات كوكيز الجلسة بدلاً من مفتاح الأمان المخصص للمزامنة `x-sync-secret`.
    3. شاشة إعدادات الفرع لم تكن تحتوي على نموذج تعديل واضح للدور (رئيسي Hub / فرعي Replica) أو زر فحص الاتصال (Ping) أو زر المزامنة اليدوية اللحظية.
- **الحلول المطبقة:**
  1. إنشاء وحدة `server/tunnel.ts` لتشغيل وإدارة نفق `cloudflared` التلقائي واستخراج الرابط العام وحفظه في الإعدادات.
  2. إنشاء وحدة `server/tailscale.ts` للتحقق التلقائي من حالة اتصال شبكة Tailscale Mesh VPN وعرض عنوان الجهاز الفريد.
  3. ربط نقاط `/api/system/network-info` و `/api/system/tailscale-status` و `/api/system/start-cloudflare-tunnel` و `/api/system/tunnel-status` و `/api/system/stop-tunnel` في `server/index.ts`.
  4. ربط نقاط `/api/sync/ping` و `/api/sync/push` و `/api/sync/pull` في `server/index.ts` مفحوصة ومؤمنة بترويسة `x-sync-secret` لمزامنة الفروع بنظام السيرفر إلى سيرفر دون الحاجة لكوكيز متصفح.
  5. ترقية `src/components/settings/simple-network-card.tsx` وإضافة نافذة تعديل إعدادات الفرع المتكاملة، وزر "فحص الاتصال" لحساب زمن الاستجابة، وزر "مزامنة الآن" اللحظي، وإمكانية نسخ مفتاح أمان المزامنة للفرع الرئيسي بنقرة واحدة.
- **التحقق:**
  - 719/719 اختبارات ناجحة عبر 72 ملف اختبار.
  - Typecheck خالي تماماً من الأخطاء (client + server: 0 errors).
  - بناء النسخة التنفيذية المحدثة `dist-exe/GymSystem.exe`.

### TASK-162: تحويل نظام البوابة إلى رابط مشفر ومباشر مع الكارت وإلغاء شاشة تسجيل الدخول والـ QR (Encrypted Direct Card Link & Portal Simplification) (Done)
- **المطلب الأساسي:**
  - إلغاء صفحة تسجيل الدخول التي كانت تظهر للعضو عند فتح الرابط لتجنب أي التباس مع شاشة دخول الموظفين.
  - إلغاء أي QR خاص بالبوابة أو الرابط نهائياً، والإبقاء فقط على QR كارت الدخول والباركود العادي للاعب.
  - عند إرسال الكارت عبر واتساب، إضافة خيار اختياري (Checkbox) لتحديد هل يتم إرسال الرابط المشفر مع الكارت أم لا.
  - الرابط يكون فريداً ومشفراً وعشوائياً لكل عميل (HMAC-SHA256 Token)، بحيث لا يمكن لأي عضو تغيير أي حرف أو تخمين رابط عضو آخر، ويفتح مباشرة صفحة الكارنيه وحالة الاشتراك بدون أي فورم تسجيل دخول.
- **الحلول المطبقة:**
  1. تنظيف `src/pages/member-portal-page.tsx`: إزالة كافة عناصر ونماذج وأزرار تسجيل الدخول وحقول الإدخال، وفتح شاشة الكارنيه الذكي فوراً للمشترك بالتوكن المشفر.
  2. تحديث `src/components/cards/card-qr-delivery-modal.tsx`: إلغاء نظام التبويبات والـ QR الخاص بالبوابة بالكامل، وإبقاء باركود الدخول للاعب فقط.
  3. إضافة Checkbox اختياري `[✓] تضمين رابط متابعة الاشتراك مع الكارت` مع زر سريع لنسخ الرابط بضغطة زر.
  4. تحديث `card-delivery.service.ts` لمعالجة معامل `includePortalLink` وإرسال أو حجب الرابط بحسب اختيار المستخدم.
- **التحقق:**
  - فحص الأنواع البرمجية للواجهة والخادم `npm run typecheck` و `npm run typecheck:server` بنجاح (0 أخطاء).
  - اختبارات i18n واختبارات أمان البوابة `member-portal-security.test.ts` واختبار الأداء والضغط بنجاح.
  - بناء النسخة التنفيذية المحدثة `dist-exe/GymSystem.exe`.

### TASK-161: إصلاح تشغيل رابط وبوابة الأعضاء والشبكة (Member Portal Link & SPA Network Routing Fix) (Done)
- **المطلب الأساسي:**
  - حل مشكلة "الرابط مش شغال" عند فتح أو إرسال رابط بوابة الأعضاء.
  - **السبب الجذري:**
    1. كان مسار الـ SPA في السيرفر يعيد 404 عند طلب `/portal` مباشرة على القرص دون التراجع لـ `index.html`.
    2. كانت نقطة `/api/rpc` مغلقة بحماية الجلسات وتتطلب تسجيل دخول كـ Staff، مما يمنع الهواتف والزوار الخارجيين بروابط مشفرة من جلب بيانات البوابة (401 Unauthorized).
    3. كان الرابط الافتراضي يُولّد كـ `127.0.0.1` (عنوان جهاز الكمبيوتر المحلي)، وهو ما يمنع أي هاتف محمول من الاتصال به على الإطلاق.
  - **الحلول المطبقة:**
    1. إضافة SPA Fallback نظيف في `server/index.ts` يعيد `index.html` لأي مسار بدون امتداد ملف.
    2. إضافة نقاط وصول عامة `/api/portal/data` و `/api/portal/login` مفحوصة ومؤمنة بتوقيع HMAC-SHA256 المشفر دون الحاجة لكوكي موظف.
    3. اكتشاف تلقائي لعنوان الـ IP المحلي للواي فاي (`getLocalNetworkIp`) عبر كارت الشبكة الفعلي (مثل `10.27.15.78`) وربطه في الرابط المولد والـ QR ليعمل فوراً على أي هاتف متصل بشبكة الجيم.
    4. تفعيل التبديل التلقائي الذكي: إذا كان نفق Cloudflare Tunnel مفعّلاً، يُستخدم رابط الإنترنت العام فوراً ليعمل من أي مكان في العالم على باقة 4G/5G.
    5. تزويد نافذة الـ QR بشارة حالة الاتصال (واي فاي / إنترنت عام / محلي) مع فتح الرابط المحلي فوراً عند الضغط على "معاينة البوابة".
- **الملفات المعدلة:**
  - `server/index.ts`: نقاط `/api/portal/*` و SPA fallback في `serveStatic`.
  - `src/api/index.ts`: توجيه `getData` و `login` لنقاط الـ REST العامة.
  - `src/core/services/member-portal.service.ts`: دعم عنوان الـ IP المحلي وعنوان النفق وتوليد الروابط الذكية.
  - `src/core/services/card-delivery.service.ts`: تضمين رابط الواي فاي في رسالة الواتساب عند غياب النفق.
  - `src/components/cards/card-qr-delivery-modal.tsx`: شارة حالة الشبكة وتحديث زر المعاينة.
  - `tests/member-portal-security.test.ts`: تحديث الفحوصات وتأكيد سلامة الروابط.
- **التحقق:** 716/716 اختبار بنجاح، بناء `dist-exe/GymSystem.exe`.

### TASK-160: إصلاح وتعريب صفحة سجل العمليات والرقابة (Audit Page Arabic Localization & Details Enhancement) (Done)
- **المطلب الأساسي:**
  - إصلاح مشاكل النصوص الإنجليزية والرموز البرمجية في صفحة سجل العمليات والرقابة (`/audit`).
  - تعريب الـ 209 عملية تدقيق بالكامل (`AUDIT_ACTIONS`) بنسبة 100% في `src/i18n/ar.ts`.
  - تعريب عمود "القسم / الكيان" (`audit.entities.*`) لمنع ظهور أسماء الجداول الإنجليزية مثل `member`, `card`, `subscription`, `payment`, `expense`, `product`, `class`, إلخ.
  - تعريب نصوص بطاقة تنبيهات الأمان والرقابة المالية ومستويات الخطورة الحرجة والمرتفعة.
  - تحسين عرض عمود "التفاصيل" باستبدال نصوص JSON الخام بزر تفاعلي "عرض التفاصيل" مع نافذة منبثقة منسقة ومنظمة لبيانات ومفاتيح العملية باللغة العربية البسيطة.
- **الملفات المعدلة:**
  - `src/i18n/ar.ts`: إضافة ترجمات شاملة لجميع العمليات والكيانات ومفاتيح التفاصيل والتنبيهات.
  - `src/pages/audit-page.tsx`: تحديث رندر الكيان والعملية والتفاصيل والتنبيهات والنافذة المنبثقة التفاعلية.
- **التحقق والاختبارات:**
  - `npm run typecheck` و `npm run typecheck:server` (0 أخطاء).
  - `npx vitest run tests/i18n-coverage.test.ts` (3/3 اجتياز).
  - `npm test` (716/716 اجتياز عبر 71 ملف اختبار).
  - `npm run sync:docs` (تطابق تام).
  - `npm run build:exe` (توليد النسخة التنفيذية المحدثة `dist-exe/GymSystem.exe`).

### TASK-159: ترقية وتأمين بوابة الأعضاء واللاعبين وحمايتها من التطفل + إرسالها مع الـ QR والواتساب (Done)
- **المطلب الأساسي:**
  1. **الحماية التامة من التطفل والاختراق (Anti-Intrusion & Anti-IDOR):**
     - فرض توقيع مشفر للرموز (HMAC-SHA256 Token) يمنع أي متطفل أو زائر خارجي من استعراض بيانات أي عضو بتخمين الكود أو المعرّف.
     - منع استدعاء `getPortalData` بدون توكن مشفر صالح وغير منتهي أو جلسة موظف معتمدة.
     - إضافة جدار حماية من الهجمات التكرارية (Brute-Force Rate Limiter) في الذاكرة: إغلاق فوري لمدة 15 دقيقة بعد 5 محاولات فاشلة متتالية بدون أي حمل أو استهلاك على قاعدة البيانات.
     - تدقيق مطابقة الهاتف بدقة وتفادي البحث الفضفاض.
  2. **إرسال ومشاركة البوابة مع الـ QR والواتساب بنقرة واحدة:**
     - تزويد نافذة معاينة وإرسال الـ QR بتبويبين: "كارت الدخول والباركود" و "بوابة العضو الذكية".
     - توليد QR مباشر يفتح بوابة اللاعب فور مسحه بكاميرا الهاتف مع تسجيل دخول تلقائي مشفر بدون كلمة مرور.
     - زر لنسخ الرابط المباشر، وزر للإرسال الفوري عبر واتساب.
     - تضمين رابط البوابة التلقائي في نص رسالة كارت العضوية عبر واتساب عند توفر رابط النفق (Cloudflare Tunnel).
  3. **لوحة تحكم ثرية ورياضية للاعبين والأعضاء:**
     - عرض قياسات الجسم والـ InBody (الوزن، نسبة الدهون، الكتلة العضلية، مؤشر كتلة الجسم BMI).
     - عرض سجل بطولات وإنجازات اللاعب والميداليات (ذهبية، فضية، برونزية).
     - الكارنيه الرقمي الرسمي مع باركود الحضور ورقم الهاتف وتفاصيل المدرب الخاص.
     - خفة وسرعة متناهية (Zero Overhead) واستجابة أقل من 5ms.
- **التحقق والاختبارات:**
  - كتابة واجتياز جناح الاختبارات المتخصص `tests/member-portal-security.test.ts` (3/3).
  - اجتياز اختبار تغطية الترجمة `tests/i18n-coverage.test.ts` (3/3).
  - اجتياز جميع اختبارات المشروع بنسبة 100% (716/716 في 71 ملف اختبار).
  - مزامنة التوثيق `npm run sync:docs`.
  - بناء النسخة التنفيذية `dist-exe/GymSystem.exe` بنجاح كامل.

### TASK-158: فصل صفحة المدربين وإصلاح نصوص إضافة الحصة الجديدة (Trainers Dedicated Page & Class Modal i18n Fix) (Done)
- **المطلب الأساسي:**
  1. **فصل المدربين في صفحة مستقلة:**
     - إنشاء صفحة مخصصة ومستقلة للمدربين (`/trainers`) في السايدبار تحت قسم "التدريب والأنشطة".
     - بطاقات إحصائية للمدربين، اشتراكات البرايفت، وحصص الكلاسات.
     - أزرار إسناد سريعة ومباشرة لكل مدرب لإنشاء اشتراك برايفت أو حصة جماعية باسم المدرب مباشرة مع تمرير المعلمات في الرابط وفتح النافذة وتعبئة المدرب تلقائياً.
  2. **إصلاح نصوص الحصة الجديدة وتصحيح المصطلحات:**
     - حل مشكلة نصوص القوائم المنسدلة في نافذة إضافة الحصة (`ClassFormModal`) الناتجة عن مفاتيح كود إنجليزية خام (`cls.disciplines.*`, `cls.categories.*`, `cls.levels.*`).
     - استبدال مصطلحات النادي القتالي ("نوع الرياضة القتالية"، "بساط تاتامي") بمصطلحات صالات اللياقة والحديد العامة ("نوع النشاط / التمرين"، "صالة الحديد"، "صالة اللياقة").
- **التحقق والاختبارات:**
  - اجتياز اختبار تغطية الترجمة `tests/i18n-coverage.test.ts` (3/3).
  - اجتياز اختبارات الـ Typecheck للواجهة والسيرفر (0 أخطاء).
  - اجتياز جميع اختبارات المشروع (713/713 في 70 ملف اختبار).
  - مزامنة التوثيق `npm run sync:docs`.
  - إعادة بناء النسخة التنفيذية `dist-exe/GymSystem.exe` بنجاح كامل.

### TASK-157: إعادة هيكلة وتبسيط القائمة الجانبية (Sidebar UX & Navigation Reorganization) (Done)
- **المطلب الأساسي:**
  1. تبسيط القائمة الجانبية المزدحمة (30 عنصراً مبعثراً) وتقسيمها إلى 9 أقسام منطقية محددة واضحة قابلة للطي (Collapsible).
  2. تصحيح وإزالة كافة التسميات المتضاربة والمضللة:
     - تصحيح `/staff` من "الموظفون والصلاحيات" إلى "حسابات المستخدمين والصلاحيات" لمنع اللبس مع شؤون الموظفين.
     - تصحيح `/crm` من "الرسائل والتنبيهات" إلى "العملاء المحتملون والزيارات" (المعنى الحقيقي للشاشة).
     - تصحيح `/employee-checkin` من "حضور العمال بالباركود" إلى "تسجيل حضور الموظفين" تماشياً مع حظر الـ QR للعمال.
     - تنقية المسميات من الاختصارات الإنجليزية: تحويل `Day Pass` إلى "تذاكر اليوم الواحد" و `PT` إلى "التدريب الخاص".
  3. إعادة توزيع الشاشات وفق ترابطها العملي اليومي:
     - دمج المتجر والمشتريات تحت قسم موحد "المتجر والمشتريات".
     - جمع شاشات الأعضاء والاشتراكات والديون والكروت في قسم "المشتركون والاشتراكات".
     - نقل حضور المدربين لقسم "التدريب والأنشطة".
  4. إلغاء رأس الأكورديون الزائد لقسم "نظرة عامة" وعرض "الرئيسية" كزر مباشر في أعلى القائمة.
- **التحقق والاختبارات:**
  - اجتياز اختبار تغطية الترجمة `tests/i18n-coverage.test.ts` (3/3).
  - اجتياز اختبارات الـ Typecheck للواجهة والسيرفر (0 أخطاء).
  - اجتياز اختبارات المشروع كاملة (713/713 في 70 ملف اختبار).
  - إعادة بناء النسخة التنفيذية `dist-exe/GymSystem.exe` بنجاح كامل.

### TASK-156: ربط المدربين بالموظفين + احتساب مستحقات البرايفت والكلاسات + إشعار المرتب واتساب + حظر الـ QR للموظفين (Migration v53) (Done)
- **المطلب الأساسي:**
  1. **الاقتراح الأول (1):** احتساب مستحقات البرايفت (PT) والكلاسات تلقائياً وإدراجها كعمولات ومكافآت في الرواتب (`calculateTrainerMonthlyDues`).
  2. **الاقتراح الثاني (2):** معاينة وطباعة مفردات المرتب (Payslip) مع زر الإرسال المباشر لواتساب الموظف (`getPayslipData`, `sendSalaryPayslipWhatsApp`, و نافذة معاينة وطباعة الإشعار).
  3. **الاقتراح السادس (6):** ربط مباشر بنقرة واحدة بين ملف المدرب وملف الموظف الوظيفي (`linkTrainerToEmployee`, `createEmployeeForTrainer`, مع عمود `employee_id` في جدول `trainers`).
  4. **سياسة الـ QR الصارمة:** إزالة أي استخدام أو حقول للباركود أو الـ QR عن الموظفين والعمال وحصر الـ QR والباركود حصراً وبالكامل على الأعضاء والبطاقات.
- **التحقق والاختبارات:**
  - إضافة الهجرة `v53` في `src/db/migrations.ts` (`ALTER TABLE trainers ADD COLUMN employee_id`).
  - كتابة واجتياز جناح الاختبارات الشامل `tests/trainer-employee-sync-payslip.test.ts` بنجاح 100%.
  - اجتياز اختبارات المشروع الكاملة (714 اختباراً عبر 70 ملف اختبار).
  - اجتياز فحص الـ TypeScript للواجهة الأمامية والسيرفر (`0 errors`).
  - تشغيل `npm run sync:docs` ومزامنة أرقام التوثيق تلقائياً.
  - بناء وتحديث النسخة التنفيذية للويندوز `dist-exe/GymSystem.exe` بنجاح كامل (Owner Mandate Rule 16).

### TASK-155: استكمال وتطبيق كافة الميزات الـ 12 بالكامل من تدقيق جيماوي v2.9 (Migration v52) (Done)
- **المطلب الأساسي:**
  1. تنفيذ الميزات الأربعة المتبقية من تدقيق نظام "جيماوي" (`saasegypt.com/gym`) استجابة لطلب المستخدم ("نفذهم كلهم كاملين"):
     - **البطولات الرسمية وإنجازات اللاعبين (Championships & Athlete Achievements):** تصنيفات البطولات والألعاب، إدارة البطولات (الاسم، التاريخ، المكان، الوصف)، وتسجيل إنجازات اللاعبين (المركز، الميدالية/الدرع، الملاحظات).
     - **حضور وانصراف المدربين (Trainer Attendance):** تسجيل حضور وانصراف مدربي الجيم، تتبع الحالات (حاضر، متأخر، معتذر، غائب)، وإحصائيات الحضور اللحظية للمدربين.
     - **مركز محادثات وتواصل الأعضاء المباشر (Member Direct Messages & Chat):** واجهة محادثات تفاعلية مستمرة على غرار WhatsApp Web لكل عضو، دعم الإرسال الداخلي أو الخارجي عبر واتساب، والبحث في المحادثات.
     - **بوابة الأعضاء الذكية (Smart Self-Service Member Portal):** بوابة تفاعلية للأعضاء على `/portal` و `/member-portal` تتيح الدخول برقم الهاتف وكود العضوية، استعراض الكارت الرقمي مع الباركود، رصيد الاشتراكات والأيام المتبقية، سجل الحضور، المديونيات، والإعلانات والتنبيهات.
  2. تدقيق وضمان أمان وحصانة الصلاحيات (`messages.send` مقصورة على المالك والمدير).
- **التحقق والاختبارات:**
  - كتابة واجتياز جناح الاختبارات الشامل `tests/new-features-v52.test.ts` بنجاح 100%.
  - اجتياز اختبارات المشروع الكاملة (710/710 اختباراً ناجحاً عبر 69 ملف اختبار بنسبة 100%).
  - اجتياز فحص الـ TypeScript للواجهة الأمامية والسيرفر (`0 errors`).
  - تشغيل `npm run sync:docs` وتحديث التوثيق تلقائياً.
  - بناء وتحديث النسخة التنفيذية للويندوز `dist-exe/GymSystem.exe` بنجاح كامل.


### TASK-154: تطبيق كافة الميزات التنافسية الثمانية (Migration v51) + معالجة وتأمين بوابة الواتساب بشكل جذري (Done)
- **المطلب الأساسي:**
  1. تنفيذ كافة الميزات التنافسية المستخلصة من تدقيق نظام "جيماوي" (`saasegypt.com/gym`):
     - الحصص السريعة / تذكرة زائر يومي (Quick Walk-in Sessions / Day Pass) للزوار والأعضاء مع تسجيل الحضور والتحصيل الفوري.
     - تعدد طرق الدفع (إضافة انستاباي instapay، ومحافظ إلكترونية / فودافون كاش wallet).
     - شاشة ديون ومستحقات الأعضاء المركزية الشاملة لكافة أقسام النظام (اشتراكات، متجر، برايفت).
     - فواتير الشراء وإدارة الموردين مع زيادة المخزون تلقائياً وإدارة مديونية الموردين.
     - تقرير مبيعات الموظفين وعمولات الاستقبال (Employee Sales & Reception Commissions).
     - موديول التدريب الخاص (Private Training - PT): باقات الحصص، المدربين، واستهلاك الحصص.
     - تقييد خطط وباقات الاشتراك بأيام محددة في الأسبوع (`allowed_days`) ومنع تسجيل الحضور في غيرها.
     - بنر إعلانات النادي والتنبيهات العامة (`Gym Announcements Banner`).
  2. فحص وتصليح وتأمين بوابة الواتساب بشكل قاطع لمعالجة مشاكل إعادة التثبيت، وتوقف المتصفح على `about:blank`، وفشل إرسال الكروت، وخطأ `Failed to launch browser: Code 0`:
     - تحديث محرك الواتساب إلى `@wppconnect-team/wppconnect@^2.3.4` مع التثبيت الصريح لحزمتي `@wppconnect/wa-version` و `@wppconnect/wa-js`.
     - تمرير أعلام مايكروسوفت إيدج المانعة للتفويض والخروج بكود 0: `--disable-features=msEdgeStartupBoost,msHubApps` و `--no-first-run` و `--no-default-browser-check` و `--password-store=basic`.
     - منع مشكلة `about:blank` عبر التحقق المباشر من عنوان الصفحة ونقلها إلى `https://web.whatsapp.com` والتركيز على الواجهة (`bringToFront`).
     - تنفيذ آلية إرسال كروت ورسائل متعددة الطبقات (Multi-Strategy Sending) مع الرجوع التلقائي لإرسال البيانات نصياً في حال تعذر إرسال الصورة لضمان استلام العضو للرسالة في كافة الأحوال.
     - تنظيف الأقفال والعمليات العالقة قبل كل تشغيل وإغلاق.
- **التحقق والاختبارات:**
  - كتابة وتشغيل جناح `tests/new-features-v51.test.ts` واجتياز كافة الاختبارات الـ 7 بنجاح 100%.
  - اجتياز اختبارات المشروع الكاملة (706/706 اختباراً ناجحاً بنسبة 100%).
  - اجتياز فحص الـ TypeScript للواجهة الأمامية والسيرفر (`0 errors`).
  - تشغيل `npm run sync:docs` ومزامنة كافة أرقام التوثيق في `AGENTS.md` و `docs/ai/`.
  - بناء وتحديث النسخة التنفيذية للويندوز `dist-exe/GymSystem.exe` بنجاح كامل.

### TASK-153: تثبيت حزم محرك الواتساب وتأمين تشغيل المتصفح الداخلي والـ QR (Done)
- **سبب المشكلة بالتحديد:**
  - فشل استدعاء `/pair` مع خطأ `HTTP 503 — browser unavailable` بسبب نقص ملفات تجميعة معالجة الصور `sharp` في المحرك، بالإضافة لغياب تسجيل حزمة `wppconnect` كاعتمادية دائمة في `package.json` مما كان يعرضها للحذف التلقائي من مدير الحزم.
- **الحل الجذري المطبق:**
  1. استخراج ملفات `sharp` بالكامل وتثبيت حزمة `@wppconnect-team/wppconnect: 2.3.3` كاعتمادية دائمة في `package.json`.
  2. تحديث `server/whatsapp-engine.ts` لتمرير خيار `--save` تلقائياً ولتضمين الحزمة في ملف المشروع.
  3. حماية أداة تجميع البرنامج `scripts/build-exe.mjs` بآلية إعادة المحاولة في حال تعارض أقفال الملفات المؤقتة بنظام ويندوز (`EBUSY`).
  4. التحقق الحي: البوابة تعمل بنجاح، المتصفح متصل، وكود الـ QR جاهز للمسح المباشر.

### TASK-152: تخصيص عناوين المستندات تلقائياً، تحويل رمز العملة لقائمة منسدلة، وتفعيل الحفظ الذكي (Done)
- **سبب المشكلة بالتحديد:**
  - كان حقل عنوان الإيصال يفرض مسمى واحداً موحداً على كافة أنواع المستندات المطبوعة ويثقل كاهل المستخدم بكتابته.
  - كان رمز العملة حقلاً نصياً خاماً بدلاً من قائمة اختيارات واضحة للمستخدم.
  - عند حفظ نموذج الإعدادات، كان يرسل كافة الحقول بما فيها الحقول التي لم يعدلها المستخدم؛ وبسبب اشتراط ملء رمز العملة سابقاً، كان ترك أي حقل أو عدم تعديله يمنع حفظ بقية الإعدادات.
- **الحل الجذري المطبق:**
  1. إزالة حقل عنوان الإيصال من واجهة الإعدادات العامة؛ الآن كل مستند مطبوع (إيصال دفع، عقد اشتراك، فاتورة متجر، سند صرف) يحمل عنوانه التلقائي المخصص والصحيح وفق نوعه.
  2. تحويل رمز العملة إلى قائمة منسدلة (`Select`) تضم العملات العربية والدولية الشائعة مع الحفاظ على أي قيمة مخصصة.
  3. تفعيل التتبع الذكي في `SettingsForm` و `useSettingsSaver` (Dirty Tracking) بحيث لا يرسل للسيرفر إلا الحقول التي تغيرت قيمتها فعلياً، والسماح للمستخدم بتعديل أي حقل منفرد وترك الحقول الاختيارية فارغة دون أي عوائق.
  4. فحص واجتياز كافة الاختبارات الـ 699/699 بنجاح.

### TASK-151: توحيد عرض نطاقات التواريخ والأسهم المعكوسة في واجهة RTL العربية (Done)
- **سبب المشكلة بالتحديد:**
  - عند عرض نطاق تاريخي مثل `<span dir="ltr">{startDate} ← {endDate}</span>`، يقوم المتصفح بسبب `dir="ltr"` بترتيب تاريخ البداية على اليسار وتاريخ النهاية على اليمين مع سهم يشير لليسار باتجاه تاريخ البداية، فيظهر للمستخدم وكأنه مقلوب ويشير من النهاية إلى البداية.
  - في أماكن أخرى، كُتب `{startDate} → {endDate}` بدون عزل، فتقوم خوارزمية الاتجاهات (BiDi) بعكس ترتيب التواريخ والسهم فيظهر `{endDate} → {startDate}`.
  - في تفاصيل التجربة المجانية (`trials-tab.tsx`) كان حقل تاريخ البداية يحتوي بالخطأ على `{trial.startDate} ↔ {trial.endDate}` بينما حقل تاريخ النهاية منفصل.
  - في لوحة التحكم (`dashboard-page.tsx`) كان السهم بين حقلي التاريخ المخصصين يشير لليمين `→` باتجاه حقل البداية بدلاً من النهاية.
  - في ترقيم صفحات التجربة والمهتمين، كانت الأسهم اليدوية مقلوبة بالنسبة للاتجاه العربي.
- **الحل الجذري المطبق:**
  1. إنشاء المكون المعتمد `DateRange` (`src/components/ui/date-range.tsx`):
     - يرتكز على ترتيب Flexbox عربي قياسي: [تاريخ البداية] على اليمين مع `<span dir="ltr">`، ثم أيقونة سهم تشير لليسار `ArrowLeft` (`←`)، ثم [تاريخ النهاية] على اليسار مع `<span dir="ltr">`.
  2. في القوائم المنسدلة للنماذج (`<select>`) تم اعتماد الصيغة العربية المباشرة غير القابلة للانقلاب: `من ${start} إلى ${end}`.
  3. تصحيح حقل تاريخ البدء في تفاصيل التجربة المجانية، وتصحيح سهم النطاق المخصص في لوحة التحكم، وتوحيد الترقيم باستخدام مكون `Pagination` المعتمد.
  4. شمل التصحيح 14 ملفاً عبر التطبيق مع اجتياز كامل الاختبارات الـ 699/699 وفحص TypeScript بنجاح.

### TASK-150: حل مشكلة تعذر إرسال الكروت وتأكيد حالة الربط المباشرة مع واتساب (Done)
- **سبب المشكلة بالتحديد:**
  - عند محاولة إرسال كارت عضوية كان الطلب يستغرق 40 ثانية بالضبط ثم يفشل بـ `HTTP 502 — not paired: run /pair and scan the QR first`.
  - السبب الجذري: كانت دالة `isPaired()` تشترط `!_lastQrBase64`؛ وبما أن متغير `_lastQrBase64` تم ملؤه بصورة الـ QR عند بدء الإقلاع ولم يتم تصفيره لأن حدث `statusFind` لم يُرجع `'inChat'` بالنص الحرفي، ظلت الدالة تُرجع `false` بشكل دائم حتى بعد تسجيل الدخول الفعلي للمستخدم في واتساب ويب.
  - نتيجة لذلك، كانت دالة `send()` تنتظر في حلقة `waitForPairing` لمدة 40 ثانية ثم تفشل معتبرة أن الجهاز غير مربوط.
  - إضافة إلى ذلك، كان إرسال الملفات ينتظر إشعار الاستلام من شبكة واتساب (`waitForAck: true`) مما قد يعلق العملية في حال تأخر خوادم واتساب.
- **الحل الجذري المطبق:**
  1. تحديث `isPaired()` و `healthStatus()` في `whatsapp-gateway/wa-session.js` لفحص حالة التسجيل الحية من المتصفح مباشرة (`client.isLoggedIn()` و `WPP.conn.isRegistered()` / `isMainLoaded()`).
  2. تصفير الـ QR وتعيين `_isPairedState = true` فورياً بمجرد تأكيد تسجيل الدخول عبر أي من تلك الفحوصات أو أحداث الحالة (`inChat`, `isLogged`, `chatsAvailable`, `qrReadSuccess`).
  3. في `whatsapp-gateway/wa-send.js`: تمرير `{ waitForAck: false }` في `sendFile` و `sendText` لإرسال الرسائل فوراً دون تعليق.
  4. التحقق الحي: فحص `/health` و `POST /pair` أكدا عودة `{ ok: true, paired: true }` فوراً، وتشغيل البوابة بنجاح.
  5. مزامنة البوابة لـ `dist-exe/gateway/` وبناء النسخة التنفيذية المحدثة `dist-exe/GymSystem.exe`.

### TASK-149: حل توقف متصفح الواتساب على صفحة about:blank والتوجيه المباشر لواتساب ويب (Done)
- **سبب المشكلة بالتحديد:**
  - عند تشغيل متصفح Edge بواسطة Puppeteer، يبدأ المتصفح افتراضياً على `about:blank`.
  - محرك WPPConnect كان يحاول افتراضياً اعتراض الشبكة لفرض إصدار محدد قديم `2.3000.10305x` عبر حزمة `@wppconnect/wa-version` التي ترمي خطأ لعدم وجود ذلك الإصدار، بالإضافة إلى نقص إعدادات الشاشة الكاملة وتعطيل فحص المتصفح الافتراضي.
  - كان المتصفح يظل معلقاً على `about:blank` قبل أن يصل لمرحلة الانتقال للموقع.
- **الحل الجذري المطبق:**
  1. ضبط `whatsappVersion: null` في خيارات WPPConnect لمنع اعتراض الشبكة والسماح بالتحميل المباشر للنسخة الحية الرسمية من خوادم واتساب ويب.
  2. إضافة وسائط التشغيل الكاملة: `--start-maximized` و `--no-default-browser-check` وضبط `defaultViewport: null`.
  3. إضافة آلية ملاحة صريحة (Explicit Navigation Fallback) في `whatsapp-gateway/wa-session.js`: إذا فتحت الصفحة على `about:blank` أو أي صفحة فارغة، تقوم البوابة فوراً بنقل الصفحة برمجياً إلى `https://web.whatsapp.com`.
  4. تم التحقق بتشغيل حي والتأكد من فتح `https://web.whatsapp.com/` وظهور شاشة الـ QR بنجاح في سجلات البوابة.
  5. مزامنة الملفات لبوابة الإنتاج `dist-exe/gateway/` وبناء النسخة التنفيذية المحدثة `dist-exe/GymSystem.exe`.

### TASK-148: فتح السيستم في تبويب المتصفح الافتراضي، وإصلاح نافذة متصفح الواتساب وإنهاء حلقة نوافذ الـ CMD (Done)
- **سبب المشكلة بالتحديد:**
  1. طلب المستخدم أن يفتح السيستم الرئيسي كتابويب (Tab) عادي في المتصفح الافتراضي لنظام التشغيل (مثل Chrome/Edge/Firefox) بدلاً من نافذة Edge App Mode الإلزامية.
  2. متصفح الواتساب كان يدخل في حلقة لا نهائية ويفتح نوافذ شاشة سوداء (CMD) متكررة بسبب استدعاءات `wmic process` و `taskkill` بدون تمرير `{ windowsHide: true }` داخل دالة `clearStaleLocks` و `killOrphanedBrowserProcesses` في `whatsapp-gateway/wa-session.js`.
  3. الأسوأ من ذلك: كانت دالة `clearStaleLocks` تستعلم كل 4 ثوانٍ (مع كل استطلاع من نافذة الربط `/pair`) عما إذا كان هناك متصفح يعمل؛ فإذا وجدت متصفح Edge الذي انطلق للتو تقوم بقتله فوراً ظناً منها أنه عملية عالقة (orphaned)، مما جعل متصفح Edge يغلق فور فتحه ويدخل في حلقة قتل وإعادة تشغيل لا نهائية.
- **الحل الجذري المطبق:**
  1. تحديث `openAppWindow` في `server/index.ts` ليستخدم أمر الويندوز القياسي `cmd.exe /c start "" url` مع `windowsHide: true` ليفتح التطبيق فوراً في المتصفح الافتراضي المفضل لدى المستخدم كعلامة تبويب طبيعية.
  2. حذف دالة `wmic` المعطوبة والمسببة لنوافذ الكونسول نهائياً، واستبدال حذف الأقفال بدالة `fs.rmSync` الآمنة في Node.js التي لا تفتح أي نوافذ نهائياً.
  3. عزل قتل العمليات ليقتصر فقط على حالات الفشل الصريح (`force: true` عند تعذر الإطلاق لسبب وجود قفل حقيقي)، وحظر قتل المتصفح أثناء الاستطلاع الدوري الطبيعي.
  4. تمرير `{ windowsHide: true }` في كافة استدعاءات السيرفر (`server/single-instance.ts` و `server/gateway-spawn.ts`).
  5. تفعيل المتصفح المرئي بحجم وواجهة كاملة لواتساب ويب مع مزامنة `dist-exe/gateway/wa-session.js`.
  6. بناء النسخة التنفيذية `dist-exe/GymSystem.exe` بنجاح واجتياز كافة الاختبارات الـ 699/699 بدون أي خطأ.
- **سبب المشكلة بالتحديد:**
  - عند محاولة إرسال كارت عضوية عبر الواتساب لأول مرة لرقم غير مسجل كمحادثة سابقة في واتساب ويب، كان محرك WPPConnect يفشل مع رسالة: `HTTP 502 — findChat: new chat not found [digits]@c.us`.
  - يرجع ذلك إلى تحديثات واتساب الخاصة بمعرفات الحسابات المربوطة (LID) وحاجة المتصفح لتهيئة المحادثة عبر خيار `{ createChat: true }` صراحة، حيث كان الاستدعاء القديم `sendFileFromBase64` لا يمرر خيار إنشاء المحادثة.
- **الحل الجذري المطبق:**
  1. في `whatsapp-gateway/wa-send.js`: فحص وتجهيز المحادثة مسبقاً داخل المتصفح عبر `window.WPP.chat.find(to, 'createChat')` واستخراج المعرف الدقيق.
  2. استخدام `client.sendFile` و `client.sendText` مع تفعيل `{ createChat: true }`.
  3. استبدال الرسائل البرمجية المبهمة بتوضيح عربي صريح عند تعذر الوصول لأي رقم.
  4. نسخ التحديث للبوابة المدمجة وإعادة تشغيل البوابة بنجاح بحالة متصلة (`paired: true`).

### TASK-146: تدقيق وتعريب وتصحيح نصوص وأزرار صفحة الإعدادات وبوابة الواتساب (Settings UI & Buttons Phrasing Polish) (Done)
- **سبب المشكلة بالتحديد:**
  - في `src/pages/settings-page.tsx` تم استخدام مصفوفات خيارات بأزرار سريعة لاختيار (نافذة منع تكرار المسح، أطوال الباركود المقبولة، مهل الماسح، التنبيه بانتهاء الاشتراكات، فترات النسخ الاحتياطي، عدد النسخ المحفوظة) حيث كانت المعرّفات تُمرر برمجياً عبر متغيرات، وبسبب ذلك لم يلتقطها فحص التغطية الثابت، فكانت تظهر للمستخدم بمفاتيح برمجية باللغة الإنجليزية مثل `settings.dupWindow15s` و `settings.scannerLength4`.
  - غياب ترجمة عنوان الإيصالات وملاحظته (`receiptTitle`, `receiptTitleHint`).
  - عدم وجود زر صريح لإعادة تشغيل بوابة الواتساب في بطاقة إعدادات الواتساب وتكرار نص الإصدار داخل زر تثبيت المحرك.
- **الحل الجذري المطبق:**
  1. إضافة وتدقيق 27 مفتاح ترجمة وصياغة عربية احترافية ومفهومة في `src/i18n/ar.ts` تغطي كل خيارات الإعدادات وأزرار التحديد السريع.
  2. تدقيق بطاقة إعدادات الواتساب (`WhatsAppSettingsCard`) وإضافة مؤشر مرئي لحالة البوابة (تعمل الآن / متوقفة) مع زر إعادة تشغيل مخصص.
  3. اجتياز كافة اختبارات الترجمة والوحدات (699/699 اختباراً عبر 67 ملفاً) وبناء النسخة التنفيذية.

### TASK-145: معالجة تعذّر تشغيل متصفح الواتساب، وإعادة تشغيل البوابة التلقائية (WhatsApp Gateway Browser & Lifecycle Fix) (Done)
- **سبب المشكلة بالتحديد:**
  - البوابة تم تشغيلها مبكراً أثناء عملية تثبيت محرك الواتساب (`WhatsAppEngine`) عبر npm.
  - محرك Node.js خزّن في ذاكرته (Module Cache) خطأ تعذر العثور على حزمة `@wppconnect/wa-version` لأن عملية التثبيت لم تكن قد اكتملت في تلك الثانية.
  - العملية ظلت تستمع على المنفذ `8891` وترد على فحص الصحة `/health` بأنه يعمل، وبالتالي دالة `ensureGateway` كانت تظن أن البوابة تعمل ولا تقوم بإعادة تشغيلها نهائياً.
  - نافذة الربط لم تكن توفر زراً لإعادة التشغيل عند حدوث خطأ تشغيل المتصفح، مما جعل المستخدم يقع في حلقة مغلقة.
- **الحل الجذري المطبق:**
  1. إنهاء العملية المعلقة القديمة وتنظيف المنفذ `8891`.
  2. إضافة دعم كامل لإعادة التشغيل القسري النظيف (`forceRestart`) في `ensureGateway` و `stopGateway` على مستوى السيرفر مع مسار إغلاق نظيف `POST /shutdown`.
  3. تحديث مسار `POST /api/system/ensure-whatsapp-gateway` وواجهة الـ API لاستقبال خيار `{ restart: true }`.
  4. إعادة تشغيل البوابة تلقائياً فور اكتمال تثبيت المحرك بنجاح في `server/whatsapp-engine.ts`.
  5. إضافة زر مباشر «إعادة تشغيل البوابة» داخل نافذة ربط الواتساب (`WhatsAppPairModal`) لإعادة التهيئة فوراً عند أي خطأ.
  6. بناء النسخة التنفيذية `dist-exe/GymSystem.exe` بنجاح واجتياز كافة الاختبارات (699/699).

### TASK-144: تنظيم ملكية الورديات، سحب نقدية المالك، ومتابعة عجز النقدية في التقارير (Done)
- **المطلب الأساسي:**
  - إلزام ملكية الوردية النقدية بالموظف الذي قام بفتحها من حسابه الخاص: لا يجوز لموظف آخر إغلاق وردية زميله، ويجب إغلاق الوردية قبل أن يتمكن موظف جديد من فتح وردية واستلام الدرج (مع إتاحة صلاحية المالك/المطور للإغلاق الاستثنائي).
  - إتاحة ميزة سحب نقدية للمالك / المدير (`withdrawByOwner`) لخصم المسحوبات فوراً من رصيد الخزينة المتوقع في الوردية دون احتسابها كعجز على الموظف المسؤول.
  - إظهار وتوثيق أي عجز غير مبرر بشكل صريح وتحديد الموظف المسؤول عنه (`عجز غير مبرر: X ج.م - مسؤولية: [اسم الموظف]`).
  - توثيق وعرض كافة حركات الخزينة والورديات وعجز النقدية ومسحوبات المالك في صفحة التقارير المالية (`/reports`).
- **التنفيذ بالتفصيل:**
  1. **قاعدة البيانات (Migration 50):**
     - إضافة فئة مصروفات افتراضية `cat-owner-withdrawal` بعنوان `مسحوبات المالك / الإدارة`.
  2. **الخدمات الخلفية (`src/core/services/`):**
     - في `cash-session.service.ts`:
       - إضافة `openedById` و `closedById` لكائن `CashSession`.
       - التحقق الصارم في `closeCashSession`: رفض الإغلاق إذا لم يكن المستخدم هو من فتح الوردية ما لم يكن المالك (`roleId === 'owner'`) أو المطور.
       - دالة `withdrawByOwner`: تسجيل مصروف نقدي بفئة مسحوبات المالك وكتابة حركة سالبة في `financial_ledger` وخصمها فوراً من الرصيد المتوقع للوردية المفتوحة.
     - في `financial-report.service.ts`:
       - تضمين `cashSummary` في تقرير الفترة: `totalShortageMinor`, `totalSurplusMinor`, `totalOwnerWithdrawalsMinor`, `closedSessionsCount`.
       - تضمين `detailedCashSessions` مع تفاصيل كل وردية (تاريخ الفتح والإغلاق، الموظف المستلم، الموظف المسلّم، الرصيد الافتتاحي، المتوقع، المعدود، الفارق/العجز، والملاحظات).
  3. **طبقة الـ RPC والواجهة البرمجية:**
     - تسجيل `cash.withdrawByOwner` في `server/rpc/cash.rpc.ts` و `src/api/index.ts`.
  4. **واجهة الخزينة (`src/pages/cash-page.tsx`):**
     - تنبيه واضح عند محاولة موظف آخر التعامل مع وردية زميله مع تعطيل نموذج الإغلاق.
     - إضافة زر ونافذة منبثقة للمالك ("سحب نقدية للمالك") لخصم النقدية من الدرج فورياً.
     - تمييز العجز غير المبرر في جدول سجل الورديات بشارة حمراء وتحديد اسم الموظف المسؤول والملاحظات.
  5. **صفحة التقارير (`src/pages/reports-page.tsx`):**
     - بطاقات إحصائية مستقلة لعجز الورديات، الفائض، مسحوبات المالك، وعدد الورديات.
     - جدول تفصيلي متكامل لحركة الورديات والعجز بين الموظفين في التقرير المالي.
  6. **التحقق:**
     - كتابة اختبارات وحدة جديدة لملكية الورديات وسحب المالك في `tests/finance.test.ts`.
     - اجتياز جميع اختبارات المشروع (698/698 عبر 67 جناحاً) بنسبة 100%.
     - اجتياز فحص الترجمة الكامل `i18n-coverage.test.ts` والتحقق من التايب سكريبت (`0 errors`).
     - تنفيذ `npm run sync:docs` وبناء الملف التنفيذي `dist-exe/GymSystem.exe`.

### TASK-142: بيئة العرض التجريبي المؤقتة والمعزولة لكل زائر (Ephemeral Multi-Visitor Demo Sandbox) (Done)
- **المطلب الأساسي:**
  - بناء وإعداد نظام ديمو سحابي عام للعملاء لا يحتفظ بالبيانات، بحيث يدخل كل عميل أو زائر في بيئة معزولة تماماً وخاصة به (Sandbox)، ولا يرى أي بيانات كتبها زائر آخر.
  - بمجرد مغادرة العميل أو خمول الجلسة (30 دقيقة)، يتم تصفير وحذف بيئة العرض ومسح قاعدة البيانات المؤقتة من القرص تلقائياً (Auto-Reaper).
  - توفير زر تسجيل دخول تجريبي فوري بنقرة واحدة في شاشة تسجيل الدخول (`LoginPage`).
  - تجهيز ملفات النشر السحابي المجاني (`Dockerfile`, `render.yaml`, `.dockerignore`) مع دليل تشغيل كامل.
- **التنفيذ بالتفصيل:**
  1. **مدير بيئات الديمو (`server/sandbox-manager.ts`):**
     - دالة `createSandbox()` تنشئ قاعدة بيانات SQLite مؤقتة في مجلد فريد بنظام التشغيل، تطبق عليها الميجريشنز بالكامل v1..v49، تنشئ حساب مالك تجريبي فوري، وتزرع بيانات النادي الواقعية (أعضاء، اشتراكات، مبيعات، حضور).
     - معالجة خمول الجلسات عبر `reapExpiredSandboxes()` كل 60 ثانية لحذف الساندبوكسات الخاملة أو التي تجاوزت ساعتين ومسح ملفاتها بالكامل.
  2. **ربط وتوجيه السيرفر (`server/index.ts` & `server/rpc/registry.ts`):**
     - إضافة نقطة النهاية `POST /api/demo/start` لإنشاء الساندبوكس وتعيين كوكي الجلسة وإرجاع التوكن.
     - استخراج توكن الجلسة وتوجيه استعلامات الـ RPC والمصادقة (`getActiveDbForRequest`, `currentActor`, `invokeRpc`) مباشرة إلى قاعدة الساندبوكس الخاصة بالزائر، مما يضمن العزل المطلق بين الزوار المتزامنين.
  3. **الواجهة الأمامية (`src/pages/login-page.tsx` & `src/contexts/auth-context.tsx`):**
     - إضافة زر "تجربة النظام الآن (نسخة تجريبية فورية معزولة)" بأيقونة Sparkles مميزة وتصميم متناسق.
     - ربط الزر بدالة `startDemo()` للدخول المباشر إلى لوحة التحكم فور نقرة واحدة.
  4. **ملفات النشر السحابي المجاني:**
     - إنشاء `Dockerfile` خفيف وسريع يعتمد على Node 24 Alpine متعدد المراحل.
     - إنشاء `render.yaml` لرفع النظام مجاناً بنقرة واحدة على Render.com.
  5. **التحقق:**
     - كتابة جناح اختبارات مخصص `tests/demo-sandbox.test.ts` واجتياز كافة الاختبارات الـ 4 بنجاح.
     - اجتياز جميع اختبارات المشروع الـ 700 عبر 68 جناحاً بنسبة 100%.
     - بناء وتحديث الملف التنفيذي `dist-exe/GymSystem.exe`.

### TASK-141: إعادة تصميم وتطوير القائمة الجانبية وإبراز التوقيع بالكامل (Sidebar UI Overhaul & Signature Display) (Done)
- **المطلب الأساسي:**
  - إزالة أيقونة/لوجو الدامبل من ترويسة القائمة الجانبية.
  - إظهار التوقيع والاسم كاملاً (`Yassen Mohamed Kotb | 01288536381`) دون أي اقتطاع أو إخفاء (بدون `truncate`) مع تنسيق خطي فخم ومريح.
  - كتابة السطر التوضيحي بالإنجليزية: `Gym Management System`.
  - دعم طي وفتح المجموعات (Accordion groups) مع حفظ التفضيلات محلياً.
- **التنفيذ بالتفصيل (`src/components/layout/sidebar.tsx`):**
  - ترويسة القائمة (Desktop و Mobile): إزالة أيقونة الدامبل، وتوسيع مساحة العنوان ليعرض التوقيع كاملاً بخط عريض وأنيق مع سطر الوصف بالإنجليزية (`Gym Management System`).
- **التحقق:**
  - TypeScript: خالٍ تماماً من الأخطاء (0 errors).
  - بناء الملف التنفيذي `dist-exe/GymSystem.exe` بنجاح كامل.

### TASK-141: إعادة تصميم وتطوير القائمة الجانبية (Sidebar UI Overhaul & Collapsible Groups) (Done)
- **المطلب الأساسي:**
  - تحسين مظهر وشكل القائمة الجانبية بعد عدم إعجاب المستخدم بالتصميم القديم.
  - تطبيق تحسينات بصرية فخمة ومريحة للعين مع لمسات نيون وتدرجات متناسقة.
  - إمكانية طي وفتح مجموعات القائمة (Accordion / Collapsible Groups) لتقليل الزحمة مع حفظ التفضيل وحساب المجموعات النشطة تلقائياً.
- **التنفيذ بالتفصيل (`src/components/layout/sidebar.tsx`):**
  - **الترويسة واللوجو:** خلفية زجاجية متدرجة مع أيقونة نيون متوهجة ولمسة حيوية.
  - **طي وفتح المجموعات (Accordion):** رأس كل قسم أصبح قابلاً للضغط مع سهم متحرك وعداد لعناصر القسم، وفتح المجموعة النشطة تلقائياً، مع حفظ حالة الطي في `localStorage`.
  - **عناصر القائمة والتنقل:** خطوط متناسقة، مسافات مريحة، خلفية متدرجة عند التحديد (Active Gradient with Neon Glow)، شريط جانبي مضيء (Accent Bar)، وتأثيرات Hover خفيفة وأنيقة.
  - **بطاقة المستخدم السفلية:** شارة مظهر حديثة مع حالة الاتصال (Live indicator) وإبراز دور المستخدم وحساب المطور.
- **التحقق:**
  - TypeScript: لا يوجد أي أخطاء (0 errors).
  - اختبارات i18n والتغطية: ناجحة بالكامل.
  - بناء الملف التنفيذي `dist-exe/GymSystem.exe` بنجاح كامل.

### TASK-140: التفعيل والتعطيل الحقيقي والفوري لموديولات النظام (Feature Flags Real-Time Enforcement) (Done)
- **المطلب الأساسي:**
  - عند قفل أو تعطيل أي موديول/ميزة من لوحة تحكم المطور (Feature Flags)، يجب أن تتوقف الميزة فعلياً وتختفي من كل مكان في النظام (القائمة الجانبية، القائمة السفلية للجوال، التوجيه والروابط المباشرة، بروفايل العضو، وحماية السيرفر عبر RPC).
- **التنفيذ بالتفصيل:**
  1. **الباك إند وواجهة السيرفر (`server/rpc/registry.ts`, `server/index.ts`, `src/core/services/settings.service.ts`):**
     - إضافة دالة `readPublicFeatureFlags(db)` لتوفير خريطة الميزات العامة من الإعدادات.
     - تزويد نقطة النهاية `/api/auth/me` بحقل `featureFlags` ليتم إرساله للواجهة فور تسجيل الدخول والبدء.
     - في `server/rpc/registry.ts` (`invokeRpc`): إنشاء جدول مطابقة بين الخدمات والـ Feature Flags الخاصة بها (`SERVICE_FEATURE_FLAG_MAP`)، ورفض أي طلب RPC للموديول المعطل برمية `errForbidden()` فوراً، مع استثناء حساب المطور (`isDeveloperActor`) للسماح له بالاختبار والتشخيص.
  2. **سياق المصادقة بالواجهة (`src/contexts/auth-context.tsx`):**
     - حفظ حالة `featureFlags` في الـ AuthContext وتوفير دالة `isFeatureEnabled(flag)` ودالة `refreshFeatureFlags()`.
     - تمكين المطور من فك القيود تلقائياً (`isDeveloper === true` يعيد `true`).
  3. **القوائم الجانبية والتنقل (`src/components/layout/sidebar.tsx`, `src/routes/nav-routes.ts`):**
     - ربط كل مسار في `NAV_ROUTES` برمز الميزة الخاص به `featureFlag`.
     - تصفية القائمة الجانبية (Desktop)، والقائمة الجانبية للموبايل (`MobileDrawer`)، والشريط السفلي للموبايل (`MobileBottomNav`) بحيث تختفي أي ميزة تم تعطيلها فورياً.
  4. **حماية التوجيه بالمتصفح (`src/routes/index.tsx`):**
     - تحديث مكوّن `<RequirePermission>` ليدعم التحقق من `featureFlag`. إذا كانت الميزة معطلة، يتم عرض شاشة الحظر `<ForbiddenView />` فوراً لمنع الدخول المباشر عبر الرابط.
  5. **بروفايل العضو (`src/pages/member-profile/index.tsx`, `header.tsx`, `quick-actions.tsx`):**
     - تصفية تبويبات البروفايل (الاشتراكات، الحضور، الحصص والتدريب الشخصي، قياسات InBody، الإحالات، الولاء، المدفوعات) وإخفائها إذا كانت ميزتها معطلة.
     - تصفية الإجراءات السريعة (Quick Actions) وأزرار الترويسة (Header Actions) المتعلقة بالاشتراكات، تسجيل المدفوعات، أو دعوة المرافقين عند تعطيل ميزاتها.
  6. **شاشة المطور (`src/pages/developer-page.tsx`):**
     - عند تفعيل أو تعطيل أي ميزة، يتم استدعاء `refreshFeatureFlags()` فوراً لتحديث الواجهة بالكامل في نفس اللحظة بدون الحاجة لإعادة تحميل الصفحة.
- **التحقق:**
  - اختبارات الوحدات: جميع الاختبارات الـ 686 ناجحة 100%.
  - فحص TypeScript (Front + Back): خالٍ من أي أخطاء.
  - بناء الملف التنفيذي `dist-exe/GymSystem.exe` بنجاح كامل.

### TASK-139: لوحة تحكم المطور الفائقة — صيانة البيانات، إعادة تعيين المالك، قواطع الميزات، ومؤشرات الموارد (Done)
- **المطلب الأساسي:**
  1. صيانة وتشخيص قاعدة البيانات: فحص السلامة الهيكلية `PRAGMA integrity_check` و`foreign_key_check`، وضغط وترتيب قاعدة البيانات عبر `VACUUM`.
  2. إعادة تعيين حساب المالك في حالات الطوارئ: تصفير كلمة المرور وفك القفل وتنشيط الحساب فورياً.
  3. تنظيف سجلات السيرفر `server.log` لتوفير المساحة على القرص الصلب.
  4. تمديد فترة السماح للترخيص باختيارات متعددة (3 / 7 / 14 يوماً).
  5. قواطع الميزات الموسعة بالكامل (Feature Flags): تفعيل/تعطيل كافة وحدات وموديولات النظام الـ 17 (حضور الأعضاء، الأعضاء، الاشتراكات، البطاقات، الخزينة والمالية، المصروفات، المتجر POS، التقارير والأرباح، الحصص، قياسات InBody، بوابة واتساب، إدارة العملاء المحتملين CRM، برنامج الولاء، الإحالات والمكافآت، شؤون الموظفين، بصمة وحضور الموظفين، المزامنة السحابية بين الفروع) مع حفظها في الإعدادات بشكل فوري.
  6. مؤشرات الموارد والبيئة التشغيلية (System Telemetry): عرض حي لاستهلاك الذاكرة العشوائية (RAM للبرنامج وللجهاز)، مواصفات المعالج، وقت تشغيل الجهاز والبرنامج، إصدارات Node.js وSQLite، ومسارات التخزين النشطة.
- **التنفيذ الخلفي (Backend & Services):**
  - `src/core/services/developer.service.ts`:
    - إضافة `devRunIntegrityCheck(db, actor)` لفحص السلامة الهيكلية والعلاقات الأجنبية.
    - إضافة `devVacuumDatabase(db, actor)` لتنفيذ `VACUUM`.
    - إضافة `devResetOwnerEmergency(db, actor, newPass)` لتصفير حساب المالك وتنشيطه فورياً.
    - إضافة `getFeatureFlags(db, actor)` و `setFeatureFlag(db, actor, flag, enabled)`.
  - `server/context.ts`:
    - إضافة `clearServerLogs()` لإغلاق مسار السجل، مسح `server.log`، وإعادة فتح السجل بسلاسة.
  - `server/rpc/dev.rpc.ts`:
    - تسجيل وعرض دوال RPC: `runIntegrityCheck`، `vacuumDatabase`، `clearServerLogs`، `resetOwnerEmergency`، `getFeatureFlags`، `setFeatureFlag`، و`getSystemTelemetry`.
  - `src/core/services/settings.service.ts`:
    - إضافة مفاتيح الإعدادات `feature_pos_enabled`، `feature_classes_enabled`، `feature_inbody_enabled`، `feature_whatsapp_enabled`، `feature_multibranch_enabled` إلى `SETTING_KEYS` والتحقق من صحتها.
- **التنفيذ الأمامي (Client & UI):**
  - `src/api/index.ts`: إضافة الواجهات البرمجية والأنواع تحت `api.dev.*`.
  - `src/i18n/ar.ts`: إضافة الترجمات العربية الكاملة لكافة التبويبات والمودالات والرسائل.
  - `src/pages/developer-page.tsx`:
    - إضافة تبويبات جديدة: "الصيانة والتشخيص" (Maintenance)، "تفعيل الميزات والوحدات" (Feature Flags)، و"موارد الجهاز والبيئة" (Telemetry).
    - إضافة نافذة اختيار أيام فترة السماح للطوارئ (3 / 7 / 14 يوماً).
    - إضافة نافذة إعادة تعيين كلمة مرور المالك في الطوارئ.
- **الاختبارات والحزمة:**
  - إضافة 4 اختبارات وحدات جديدة شاملة في `tests/developer-console.test.ts`.
  - جميع الاختبارات (686/686 في 60 ملف اختبار) ناجحة 100%.
  - بناء تنفيذي ناجح: `dist-exe/GymSystem.exe`.

### TASK-138: جعل جميع عناصر النظام قابلة للمسح بالصلاحيات وحذف الحصص والمدربين والورديات والمنتجات المباعة (Done)
- **المطلب الأساسي:** تمكين حذف جميع العناصر في النظام (الحصص ومواعيدها وتكراراتها، المدربين، جلسات الخزينة المغلقة، المنتجات حتى وإن كانت لها مبيعات سابقة) بضوابط صلاحيات دقيقة، والمالك يملك كل الصلاحيات دائماً، مع نافذة تأكيد حمراء واضحة قبل الحذف.
- **التنفيذ الخلفي (Services & RPC):**
  - `src/core/services/classes.service.ts`:
    - إضافة `deleteClass(db, actor, classId)`: فك وحذف الحجوزات، المواعيد، التكرارات، ثم الحصة نفسها بتسلسل FK آمن مع تسجيل تدقيق `CLASS_PURGED`.
    - إضافة `deleteClassSession(db, actor, sessionId)`: حذف حجوزات الموعد ثم الموعد مع تسجيل تدقيق `CLASS_SESSION_PURGED`.
    - إضافة `deleteClassRecurrence(db, actor, recurrenceId)`: حذف نمط التكرار مع تسجيل تدقيق `CLASS_RECURRENCE_PURGED`.
  - `src/core/services/trainers.service.ts`:
    - إضافة `deleteTrainer(db, actor, trainerId)`: فك ارتباط المدرب بالتقييمات، اختبارات اللياقة، الحصص، والموظفين، ثم حذف خطط التدريب والمدرب مع تسجيل تدقيق `TRAINER_PURGED`.
  - `src/core/services/cash-session.service.ts`:
    - تحديث `deleteCashSession(db, actor, sessionId)`: إزالة قيد الرفض على الجلسات المغلقة `closed`، والسماح للمالك ولمن يملك `cash.purge` بحذف الوردية.
  - `src/core/services/store.service.ts`:
    - تحديث `purgeProduct(db, actor, productId)`: إزالة قيد منع الحذف للمنتجات المباعة؛ فك الارتباط عبر `product_id = NULL` في `store_sale_items` و`store_return_items` مع الحفاظ التام على الأسماء والأسعار التاريخية للتقارير، ثم حذف حركات المخزون والمنتج وتسجيل التدقيق.
- **قاعدة البيانات والصلاحيات (Migration v49):**
  - إضافة `classes.purge` و`trainers.purge` لقاموس الصلاحيات `PERMS` ومنحها افتراضياً للمدير والمالك.
  - Migration v49: تعديل جداول `store_sale_items` و`store_return_items` لجعل `product_id` يقبل `NULL` (`REFERENCES products(id)` بدون قيد `NOT NULL`).
- **الواجهة الأمامية (UI & Confirmations):**
  - `ClassesTab`: زر حذف الحصة وزر حذف نمط التكرار محمي بصلاحية `classes.purge` مع ConfirmDialog حمراء.
  - `SessionDetailsModal`: زر حذف الموعد نهائياً محمي بصلاحية `classes.purge` مع ConfirmDialog حمراء.
  - `TrainersTab`: خيار حذف المدرب في القائمة المنسدلة محمي بصلاحية `trainers.purge` مع ConfirmDialog حمراء.
  - `CashSessionsPanel`: عمود حذف الورديات المغلقة في جدول السجل محمي بصلاحية `cash.purge` مع ConfirmDialog حمراء.
- **الاختبارات والحزمة:**
  - تم تحديث `tests/purge-others.test.ts` و`tests/store-history.test.ts` لتغطية السلوك الجديد بنجاح 100%.
  - تشغيل `npm test`: 599/599 اختبار ناجح عبر 60 ملف اختبار.
  - تشغيل `npm run typecheck` و`npm run typecheck:server`: 0 أخطاء.
  - تشغيل `npm run build:exe`: تم بناء `dist-exe/GymSystem.exe` بنجاح.

### TASK-114: بادئة فرع على أرقام المرجع + قوالب مسودات للعمليات + فتح الصف مباشرة من البحث (Done)
- **الإecase 1 — بادئة الفرع على كل الأرقام (مستقبلية، بدون backfill):**
  - `nextDocNo(db, kind, atIso)` (جديد) يوزّع الرقم، و`assignDocNo` صار يستدعيه. الصيغة: `{branchPrefix}-{PREFIX}-{YYYY}-{000000}` مثل `B1-RFD-2026-000001` — **نفس约定 أكواد الأعضاء** `B1-MEM-000001`. البادئة تُحذف تلقائيًا إذا لم يكن للفرع prefix.
  - `pdf.service.receiptNumber()` صار مجرد غلاف لـ `assignDocNo` (كود مكرر تم حذفه)، و`store.service` (البيع + المرتجع) صارا يستخدمان `nextDocNo` لأن `sale_no`/`return_no` أعمدة `NOT NULL` يلزم رقمها وقت الـ INSERT.
  - **بادئة المرتجع تغيّرت `RTN` → `SRT`** prospectively (لم تكن هناك قالب PDF للمرتجع فلا يوجد مستند مطبوع قديم).
  - **بحث على مرحلتين (درس مهم):** المرحلة 1 مطابقة exact على الرقم كاملًا (مع/بدون بادئة الفرع) — لو لقيت نتيجة ترجع **صفًا واحدًا بالظبط**؛ المرحلة 2 (فقط لو المرحلة 1 فشلت) بحث بالأرقام المتبقية. السبب: عدّادات `POS` و`SDP` كلٌّ يبدأ من 1 فالـ sequence `000001` موجود على النوعين، والبحث الساذج كان يرجّع 2 نتيجة حتى عند كتابة الرقم كاملًا.
  - تطبيع البحث: `matchForms()` يزيل بادئة الفرع-leading ويستخرج **آخر token رقمي** كـ sequence (رقم `B1-RCP-2026-000123` و`POS-000001` القديم كلاهما يعمل).
- **الإecase 2 — مسودات مطبوعة للعمليات اللي ماكانش لها PDF (قالب واحد مشترك):**
  - `src/core/pdf/operation-voucher.ts` — قالب واحد يخدم الأربعة: ترويسة ملوّنة + **رقم المرجع كأكبر عنصر بالصفحة** + كارت بيانات + صف المبلغ المُبرَز (بلون حسب in/out) + ملاحظات + **خط توقيع** + فوتر بسطر الاعتماد.
  - `src/core/services/vouchers.service.ts` — `generateOperationVoucher(db, actor, kind, rowId)` يبني البيانات لكل نوع (`refund` / `store_debt_payment` / `cash_closing` / `attendance`)، **يؤرشف في `pdf_deliveries`** بنفس نمط باقي المستندات (doc_type = `<kind>_voucher` + sha256 + الحجم).
  - الصلاحيات: `refund`→`pdf.receipt` · `store_debt_payment`→`store.view` · `cash_closing`→`cash.close` · `attendance`→`reports.view`.
  - **مهم:** إيصال الاسترجاع الآن يضمن وجود رقم الإيصال الأصلي (`assignDocNo("payment", …)`) ويطبعه، فالعميل يقدر يردّي المستندين بنفس البحث. اختُبر أن `receipt_no` كان `null` قبل الطباعة.
  - `server/rpc/vouchers.rpc.ts` + `api.vouchers.generateOperationVoucher` + `VoucherActions` (مكوّن تحميل/طباعة) + مفاتيح `voucher.*`.
  - **زر الطباعة وُضع في نتائج البحث نفسها** (`doc-no-search.tsx`) لا في كل صفحة — يغطي الأربعة مرة واحدة ويطابق سير العمل الحقيقي (العميل يسأل → تبحث → تطبع). `VOUCHER_FOR` يستثني `payment`/`store_sale` (لهما فواتيرهما) و`store_return` (لا يوجد له مستند).
- **الإecase 3 — فتح الصف نفسه من نتيجة البحث:**
  - `DataTable` أضاف `highlightRowKey?: string | null` → تظليل الصف + `scrollIntoView` تلقائي.
  - `src/hooks/use-focus-row.ts` — `useFocusRow()` يقرأ `location.state.focusRowId` **مرة واحدة** ثم ينظّف الـ state حتى لا يفضل يظلّل صف قديم عند 방문 الصفحة يدويًا.
  - مربوطة في: `payments-page` + `store-page` (بتمرير `highlightRowKey` إلى `SalesTab`/`ReturnsTab`/`DebtsTab`) + `cash-page`.
- **مصائد تحذيرية:**
  1. **`vi.mock` يكسر قياس العربية** (اكتُشف في TASK-113) — تمMeasurement عن طريق instrumentation/standalone بدلًا منه.
  2. **أولوية `AND` فوق `OR`**: `WHERE A OR B AND extra` يجعل فرع المطابقة التامة يتخطى الفلتر. الحل لفّ المجموعة `(A OR B) AND …`. (تكرر مرتين: في فلتر الحضور المحذوف وفي نسخة الاستعلام الأولى قبل تقسيم المرحلتين.)
  3. **تشفير UTF-8**: أي إعادة كتابة للملفات عبر PowerShell `Get-Content | Set-Content` **دمّرت ترميز العربية** في `vouchers.service.ts` (834 محرف تالف) وفي `tests/document-numbers.test.ts` وفي `tests/document-numbers.test.ts` (فصار اسم العضو في الاختبار نصًا تالفًا يُقارَن بنصٍّ تالف آخر، أي تحقّق زائف). أُعيد كتابة الملفين بأداة الكتابة المباشرة. أُعيد كتابة الملفين بأداة الكتابة المباشرة. **القاعدة: لا تستخدم PowerShell لتعديل ملفات فيها عربية — استخدم أدوات التحرير المباشرة، وتحقّق بـ فحص محارف U+00C0–U+00FF.**
- **اختبارات تُحدِّثت لِـالصيغة الجديدة:** `pdf.test.ts` (5 تأكيدات على `receipt-RCP-`) و`store.test.ts` (`RTN-`).
- **اختبارات جديدة:** `tests/vouchers.test.ts` = **7** (رقم المرجع في المستند، ضمان رقم الإيصال الأصلي، الأرشفة في `pdf_deliveries` مع الـ hash، إقفال صندوق، حضور، رفض صلاحية، رفض إقفال لم يحدث).
- **الحزمة الكاملة: 655/655 في 57 ملفًا** · typecheck نظيف · `dist-exe/GymSystem.exe` مبني · `EXE E2E PASS` (والاسم الآن `receipt-B1-RCP-2026-000001.pdf`) · `check-rpc-consistency` لا مفقود · `npm run sync:docs`.
- **متبقٍ غير منفَّذ (يحتاج قرار):** `treasury` و`reception` (الحضور) لا يعرضان الجداول بنمط `DataTable` الموحّد، فالتمييز فيهما غير مفعّل — البحث يعمل ويطبع المسودة لكن لا يظلّل الصف. كمان لا يوجد زر طباعة في صفحات القوائم نفسها (فقط من نتائج البحث).


### TASK-113: رقم مرجعي مطبوع وقابل للبحث لكل عملية + مربع بحث في النظام (Done)
- **المشكلة الحقيقية:** الرقم لا يكفي لوحده — العميل بيتواصل ويقول «الرقم ده» فيلازم **رقم مطبوع على الورقة + طريقة واحدة أدور بيها عليه فورًا**.
- **القرار (مؤكَّد من المالك):** العمليات = مالية + الحضور · بحث داخل النظام · بادئة مختلفة لكل نوع.
- **Migration v43** (`src/db/migrations.ts`, append-only): أعمدة جديدة + **unique index جزئي** (`WHERE col IS NOT NULL` حتى لا يمسّ التاريخ القديم) + صفوف counters初始化:
  - `payment_refunds.refund_no` · `store_debt_payments.payment_no` · `cash_sessions.closing_no` · `attendance.visit_no`
  - الموجود مسبقًا: `payments.receipt_no` (v42) و`store_sales.sale_no` و`store_returns.return_no`.
  - كل الـ DDL داخل `callback` وح-defensive (pattern v41/v42) لأن اختبارات الترقية تعيد تشغيل ترحيلات على مخطط جزئي. **`statements: []` إجباري** وإلا فشل التطبيق (`migration.statements is not iterable`).
- **خدمة مشتركة جديدة `src/core/services/document-numbers.service.ts`:**
  - `assignDocNo(db, kind, rowId, atIso)` — توزّع الرقم أو ترجّع الموجود (**idempotent، لا تستهلك counter جديد**)، وصيغة `{PREFIX}-{YYYY}-{000000}`.
  - `searchByDocNo(db, actor, query)` — يبحث في **كل الأنواع** مرة واحدة: مطابقة exact (غير حساسة لحالة الأحرف) + fallback على الأرقام لوين العميل قال بس الأرقام.
  - `DOC_KINDS`: prefixes = `RCP` دفع · `RFD` استرجاع · `POS` بيع متجر · `SRT` مرتجع · `SDP` سداد دين · `CS` إقفال صندوق · `ATT` حضور.
  - الحقول مستخرجة من **مخطط حقيقي** (ليست تخمينًا): `attendance.checkin_at` (وليس `checked_in_at`)، والمرتجع والاسترجاع وسداد الدين توصل للعضو عبر **joins** (`store_sales` ← `store_debts` ← `payments`)، و`cash_sessions` **لا ينضم** لأعضاء إطلاقًا، فـ `memberName: null` له.
  - `requirePermission(actor, "reports.view")` — حراسة في الخدمة نفسها مش في الواجهة بس.
- **التركيب في الخدمات** (داخل نفس الـ transaction، لتفادي ترقيم صف يُلغى): `payments.service` (استرجاع) · `store.service` (سداد دين) · `cash-session.service` (إقفال) · `attendance.service` (**المكانين**: Fraser/عضو).
- **RPC + API:** `server/rpc/document-numbers.rpc.ts` → `documentNumbers.searchByDocNo` مسجّل في `REGISTRY`، وغلاف في `src/api/index.ts` (`api.documentNumbers.searchByDocNo`).
- **الواجهة:** `src/components/layout/doc-no-search.tsx` — استبدل **مربع البحث الزخرف الموجود فعلًا في الهيدر** (كان `input` بلا وظيفة مع تلميح Ctrl K)، فصار بحثًا حقيقيًا بـ debounce 220ms، يعرض (الرقم · نوع العملية · العضو · المبلغ · التاريخ) وينتقل للسجل عند الضغط أو Enter. **مخفي لمن لا يملك `reports.view`** (يرجع للمربع القديم). مفاتيح i18n تحت `header.docNoSearch*`.
- **بprasίة معروضة:** `Payment.lastRefundNo` أضيف لـ `PAYMENT_SELECT` + الـ public type فيتمكّن الموظف من قراءة رقم الاسترجاع للعميل (لا يوجد PDF استرجاع حاليًا).
- **أخطاء حقيقية كشفتها الاختبارات (مهمة):**
  1. **`no such column: m.full_name`** عند `cash_closing` لأن الـ `from` لا ينضم لأعضاء بينما الـ SELECT كان يطلب `m.full_name` دائمًا → أُضيف `memberName` صريح لكل نوع.
  2. **أولوية `AND` فوق `OR`**: `WHERE A OR B AND deleted_at IS NULL` كان يخلّي فرع المطابقة التامة يتخطى فلتر الحضور المحذوف → لُفّ بم_GROUP `(A OR B) AND …`.
- **الاختبارات:** `tests/document-numbers.test.ts` = **11** اختبارًا (البادئة والصيغة، الترقيم التزايدي، idempotency وعدم استهلاك العدّاد، إقفال الصندوق، إخفاء الحضور المحذوف، البحث بالأرقام فقط، case-insensitive، نتيجة مجهولة = `[]` لا استثناء، رفض الاستعلام الفارغ ورفض `reception`، سداد الدين يوصل للعضو عبر الـ joins).
- **تعديل لازم:** 3 اختبارات كانت تثبّت `schema_migrations` على **42** → حُدّثت إلى **43** (`foundation.smoke`، `part4-backup`، `restore-authz`).
- **الحزمة الكاملة: 646/646 في 56 ملفًا** · typecheck (client + server) نظيف · `dist-exe/GymSystem.exe` مبني · `EXE E2E PASS` · `npm run sync:docs`.
- **ملاحظات / توصيات مفتوحة (لم تُنفَّذ، تحتاج قرار المالك):**
  - **الأرقام لا تحمل بادئة الفرع** (العدّاد عالمي). مع تعدّد الفروع المتزامن قد تتكرّر أرقام بين الفرعين — وهو نفس سلوك `RCP`/`POS` الحالي. يلزم قرار: هل نضيف بادئة الفرع prospectively كما في `MEM`؟
  - **لا توجد قوالب PDF** للمرتجع أو الاسترجاع أو سداد الدين أو إقفال الصندوق أو الحضور، فالرقم فيها غير مطبوع (قابل للبحث فقط). إضافة هذه القوالب هي مهمة منفصلة.
  - **تنقّل النتيجة لا يحدّد الصف فعليًا** حاليًا: نمرّر `state.focusRowId` لكن الصفحات (payments / store / attendance / treasury) لا تقرأه بعد — فالنقرة تنقلك للصفحة فقط.


### TASK-112: توحيد سطر اعتماد المطوّر في كل مولّدات PDF — متمركز + أصغر + أغمق + بادئة `System by :` (Done)
- **المطلوب:** جعل `Yassen Mohamed Kotb | 01288536381` أصغر وأغمق ومتمركزًا في **نص الورقة**، مع كتابة `System by :` بجانبه.
- **قبل:** السطر كان **مكررًا في 3 ملفات** بأشكال مختلفة: `receipt.ts` (11pt، align right، يبدأ عند `left+100` بعرض `width-120`)، `store-receipt.ts` (نفس الشيء)، `subscription-contract.ts` (10.5pt، align center، عند `footerY+90`). اللون `COLOR_VALUE` = `#0f172a`.
- **الحل:** helper مشترك جديد `src/core/pdf/credit.ts` → `drawDeveloperCredit(doc, y)`:
  - `System by :` → 7.5pt، regular، رمادي `#64748b` (Slate 500).
  - `Yassen Mohamed Kotb | 01288536381` → 8.5pt، **bold**، **أسود `#000000`** (أغمق من `#0f172a`).
  - فاصل 4pt بين الجزأين.
  - **التوسيط:** يقيس الجزأين بـ `measureText` ثم `startX = (doc.page.width - totalW) / 2` — أي التوسيط على **عرض الصفحة A4** لا على عمود المحتوى، فيثبت مهما تغيّر التخطيط.
- **الملفات المعدّلة:** `src/core/pdf/credit.ts` (جديد)، `src/core/pdf/receipt.ts`، `src/core/pdf/store-receipt.ts`، `src/core/pdf/subscription-contract.ts` (كلها استدعاء واحد للـ helper بدل الكود المكرر). **لا تغيير في قاعدة البيانات.**
- **التحقق:**
  - قياس حبر السطر من الـ PDF: `x 206.80 -> 387.76` → مركز السطر `297.28` مقابل مركز الصفحة `297.64` → انحراف **0.36pt فقط** (متمركز عمليًا)، والارتفاع 7.92pt (يعكس صغر الحجم).
  - **نفس النتيجة بالضبط في الـ EXE المحزوم**: `PACKAGED PDF OK` + انحراف `0.36pt` → `EXE E2E PASS`.
  - اختبار انحدار جديد `centers the developer credit on the page width` (stub doc يتحقق من نداءي fill ومن انحراف المركز عن `page.width / 2`).
  - `tests/pdf.test.ts` = **26** اختبارًا، الحزمة الكاملة **634/634** (54 ملفًا)، typecheck (client + server) نظيف، `dist-exe/GymSystem.exe` مبني.
- **ملاحظة (discovered-followup):** `MeasureOptions.doc` في `arabic.ts` أصبح **خاملًا (no-op)** لأن `measureText` صار قائمًا كليًا على `getVisualGlyphs` (محرك vector) ولا يستعمل `doc` — لذلك لم يُمرَّر في `credit.ts`. الخيار ما زال موجودًا وموثقًا في `arabic.ts` ولم يُغيَّر هنا.
- **تحذير تعارض يجب حسمه (docs vs code):** التوثيق في TASK-111 يقول إن تجزئة `splitBiDiRuns` **تعطّل** HarfBuzz وتسبب انعكاس الأرقام (`باقة 12 جلسة` → `باقة 21 جلسة`) وأن الحل هو **عدم التجزئة إطلاقًا**، لكن الكود الحالي في `getVisualGlyphs` **ما زال يستخدم `splitBiDiRuns` مع عكس ترتيب الـ runs**. أحدهما غير صحيح. **لم يُغيَّر أي كود هنا** لأن ذلك خارج نطاق TASK-112؛ يحتاج مراجعة صريحة من المالك قبل أي تعديل على محرك BiDi.


### TASK-111: حل جذري لمشكلة انعكاس الأرقام وتداخل النصوص في فواتير وعقود PDF (Done)
- **الأسباب الجذرية المكتشفة بالتدقيق البرمجي:**
  1. **سبب انعكاس الأرقام (مثل `1,500.00` تظهر `00.005,1`):**
     - مكتبة fontkit بها قصور داخلي في خوارزمية BiDi عند وجود نصوص وأرقام داخل نص عربي (مثل `1,500.00 ج.م` أو `باقة 12 جلسة`). كان يتم قلب الأرقام الأوروبية LTR ظناً أنها جزء من السياق اليميني.
     - بالإضافة لذلك، كان كود `drawVectorText` يقوم بـ `run.glyphs.reverse()` مما يؤدي إلى رسم الأرقام بالمقلوب على الشاشة.
     - **الحل الجذري المطبق في `arabic.ts`:**
       - تجزئة النص إلى runs مستقلة: نصوص عربية RTL، وأرقام/أكواد/رموز LTR.
       - تشكيل كل run بواسطة خط Cairo بشكل مستقل (وبالتالي لا يقوم fontkit بقلب الأرقام مطلقاً، وتظل أرقام مثل `1,500.00` و`12` و`01288536381` و`B1-MEM-000001` بترتيبها الطبيعي).
       - عكس ترتيب الـ runs ككل لأن القراءة العربية تسير من اليمين إلى اليسار (فيبدأ السطر العربي من اليمين، والـ run الأول في اليمين، ثم الرقم على يساره، ثم العملة على يساره).
       - تجميع الـ glyphs الناتجة بترتيب بصري يساري موحد (Visual LTR) وإرسالها إلى المسار دون أي قلب للأرقام.
  2. **سبب تداخل النصوص (كلام متداخل في البطاقات وجداول الإيصالات):**
     - في دالة `cardField`، كان استخدام سطر أفقي واحد للعنوان والقيمة يسبب تصادماً في المنتصف بين العمودين (`test2كود العضوية:`).
     - في ترويسة الجدول، كان رأس عمود البيان (`البند والبيان`) يتقاطع في المنتصف مع رأس عمود المبلغ (`المبلغ )جنيه مصري`).
     - وجود أقواس `(ج.م)` كان يعكس اتجاه القوس بسبب محاذاة الخط.
     - **الحل الجذري المطبق:**
       - تحويل خلايا البطاقات إلى **النمط الرأسي المكدس (Stacked Layout)**:
         - السطر الأول: العنوان (حجم صغير `8.5pt` ولون خفيف `slate-500` محاذى لليمين).
         - السطر الثاني: القيمة (حجم `10.5pt` ولون أسود بارز `slate-900` محاذى لليمين).
         - هذا النمط يفصل العنوان عن القيمة تماماً، ويعزل الأعمدة اليمينية واليسارية بحيث يستحيل أي تداخل حتى مع أطول الأسماء.
       - تعديل أعمدة الجدول في `receipt.ts` لتكون متباعدة بوضوح: عمود البيان يبدأ من اليمين، وعمود المبلغ محاذى لليسار بشكل نظيف، واستبدال الأقواس بفاصل شرطة `- ج.م` لمنع انعكاس القوس.
       - تعديل صندوق الإجمالي الكبير ليعرض `1,500.00 ج.م` دون أي تشويه.
  3. **تطبيق الحل وتعميمه وتحسينات طلب المالك:**
     - تم تحديث `src/core/pdf/arabic.ts` (معالجة `moduleDir` بدون تحذيرات bundler).
     - تم تعديل مسمى الهاتف إلى `رقم الموبايل` في كافة القوالب (`receipt.ts`, `store-receipt.ts`, `subscription-contract.ts`) لتجنب شكل حرف الهاء المتوسط الغريب في خط Cairo ولتطابق المصطلح الدارج في الصالات الرياضية المصرية.
     - تم حذف النصوص الطويلة أسفل الفاتورة واستبدالها بتوقيع المطور وبيانات التواصل المعتمدة: `Yassen Mohamed Kotb | 01288536381` بخط عريض بجانب رمز الـ QR.
     - تم تنظيف متغيرات الألوان غير المستخدمة (`COLOR_MUTED`).
  4. **التحقق:**
     - جميع الاختبارات (633 اختباراً عبر 54 ملفاً) ناجحة 100%، واختبارات الـ PDF (25/25) ناجحة.
     - `npm run typecheck` و `npm run typecheck:server` خاليان تماماً من الأخطاء (0 errors).
     - تم بناء وتحديث الملف التنفيذي `dist-exe/GymSystem.exe` بنجاح تام.

### TASK-110: إعادة تصميم مخرجات PDF بالكامل بمقاس A4 فخم (Done)
- **المشاكل التي تم رصدها وإصلاحها في الكتابة:**
  1. محرك `splitBiDiRuns` اليدوي كان يجزئ السلسلة إلى runs مستقلة، مما يعطل محرك HarfBuzz الخاص بخط Cairo، ويتسبب في انعكاس منطقي للأرقام داخل السياق العربي (مثل `باقة 12 جلسة` تخرج `باقة 21 جلسة`).
  2. الحل: الاعتماد الكامل والمباشر على HarfBuzz في تشكيل السطر العربي كاملاً مع الأرقام والكلمات اللاتينية والأقواس دون تجزئة، مما جعل `12` و`VIP` و`%` والأرقام تخرج بترتيبها وقراءتها الطبيعية 100%.
  3. إصلاح محاذاة القيم مع العناوين في نفس السطر (`align="right"` للقيم بجانب العنوان مباشرة بدلاً من رميها أقصى اليسار بفجوة واسعة).
- **التصميم المودرن الفاخر الموحد (Executive Modern Style):**
  1. **إطار جمالي خارجي (Outer Frame):** إطار رفيع ذو زوايا دائرية يحيط بكامل الصفحة A4 بتنسيق رسمي.
  2. **ترويسة ملونة فخمة (Emerald Gradient Header Banner):** شريط علوي باللون الزمردي الداكن الملكي `#0f766e` مع تدرج هندسي يحمل اسم الجيم بالخط العريض وعنوان الإيصال وتاريخ التحرير والفرع.
  3. **بطاقات بيانات الأعضاء والمعاملة (Card Layout):** بطاقات منفصلة بخلفيات ناعمة `#f8fafc` مع فواصل عمودية وأفقية لبيانات المشترك والكاشير وطريقة الدفع.
  4. **صندوق الإجمالي المميز (Grand Total Badge):** مستطيل بارز بخلفية خضراء فاتحة `#f0fdf4` وحدود واضحة لإبراز المبلغ المدفوع بخط كبير عريض `18pt`.
  5. **رمز التحقق والاستجابة السريعة (QR Code):** توليد وتضمين QR Code إلكتروني معتمد في أسفل كل فاتورة/عقد للتحقق السريع من بيانات الإيصال ورقم المعاملة وتاريخها.
  6. **تعميم التصميم:** تطبيق نفس المعايير الجمالية الفاخرة على:
     - إيصالات المدفوعات والاشتراكات (`receipt.ts`).
     - إيصالات مبيعات المتجر ونقاط البيع (`store-receipt.ts`).
     - عقود واتفاقيات العضوية واللوائح الداخلية (`subscription-contract.ts`).
- **التحقق:**
  - جميع الاختبارات (633 اختباراً) ناجحة 100%.
  - اكتمال typecheck للواجهة والسيرفر بدون أخطاء.
  - بناء وتحديث ملف التشغيل النهائي `dist-exe/GymSystem.exe`.

### TASK-107: إصلاح تشوّه رسم العربية في فواتير PDF — فصل الحروف المتصلة + قصّ أول حرف + خط الفاصل (Done)
- **سببان منفصلان ظهروا كعيب واحد «أول حرف ناقص/منفصل»:**
  1. **خط الفاصل في الرأس كان يقطع ذيل الحروف.** كان على بُعد 5 نقاط من خط الأساس بينما ذيل `ع/ج/ي` أطول، فكان يمر تحت الكلمة ويوهم بأن أول حرف ناقص. الحل: `cur.y += 22` بعد الرأس (نفس المعالجة في الفوتر) + `bodyBottom` +22.
  2. **letter tracking كان يزيح أول حرف خارج الإطار.** كان `tracking = size * 0.02` يُضاف إلى `originX` في `drawRtlVector`، فتدفع أخيّن glyph (أقصى اليمين) خارج حدود العمود في `align="right"`، فتُقصّ أول حرف في كل عنوان. الحل: `originX = penRight - gl.advanceWidth * scale` بدون أي إزاحة.
- **السبب الجذري الثالث (TASK-107): منع letter tracking نهائيًا.** الـ tracking أُضيف ظنًا أنه يخفف «الالتصاق»، لكنه **قطّع الحروف المتصلة** لأن العربية خط متصل (cursive) والحروف المتصلة تتشارك الضربات عند حدود الـ advance. النتيجة: «شهر» و«الرئيسي» خرجا حروفًا منفصلة. الحل: **حذف `tracking` بالكامل** من `drawRtlVector` ومن `measureText` (المقياس يجب أن يعكس الرسم حرفيًا). لم يتبقَّ سوى `spaceWidth = size * 0.3` **بين الكلمات فقط**.
- **التحقق الهندسي (لا eyeballing):** تم توليد PDF عينة وقراءة `get_drawings()` بـ PyMuPDF، ثم مقارنة الفراغات بين bboxes المتتالية:
  - `اب` → عرض الـ glyphs من اليسار لليمين `[9.37, 1.08]` ⇒ الألف (ضيق) على اليمين ⇒ ترتيب RTL صحيح.
  - `شهر` → gaps `[-0.56, -0.56]` ⇒ متصل بالكامل.
  - `قيمة` → gaps `[-0.56, -0.56, -0.56]` ⇒ متصل بالكامل.
  - `الرئيسي` → فجوة موجبة واحدة فقط (2.41) عند `ل|ا` — وهي الحرف الوحيد الذي لا يستطيع الوصل في السلسلة.
  - `الاشتراك` → الفجوات عند `ك|ا` و`ا|ر` و`ش|لا` و`لا|ا` فقط، أي بالضبط عند حروف عدم الوصل (ا/ر).
  - الفجوة السالبة = تداخل الضربات = اتصال. لم يتبقَّ أي tracking.
  - المبدأ العام: `penRight -= gl.advanceWidth * scale` يضع كل glyph على موضعه التصميمي بالضبط، فالاتصال صحيح بالقياس لا بالتخمين.
- **إصلاح seam (الحروف «متقطعة»):** كان `doc.fill(color)` يُستدعى **داخل** حلقة glyph لكل حرف على حدة. الحروف المتصلة تتشارك الضربات عند حدود الـ advance، وملء كل حرف على حدة يترك **خطوطًا بيضاء رفيعة (anti-aliasing seams)** تقطع Forms الحروف المتصلة فيظهر النص وكأنه مفكّك. **الحل: تجميع كل contours السطر في path واحد واستدعاء `fill()` مرة واحدة بعد الحلقة** — قاعدة non-zero winding توحّد الأشكال فلا يبقى أي seam. تم التأكد أن كل سطر عربي أصبح **fill path واحدًا** (كان 3–6). اختبار `fills an Arabic line as ONE path so cursive joins have no seams` في `tests/pdf.test.ts` يحرس ذلك عبر stub doc يعدّ نداءات `fill`.
- **ملاحظة أمانة علمية:** رسترة PyMuPDF (MuPDF) **لا تُظهر** فرق الـ seam بين التعبئة لكل حرف والتعبئة الموحّدة (المكوّنات واحدة: 4 لـ`شهر` في الحالتين)، فالـ seam **لا يمكن إعادة إنتاجه أو قياسه داخل البيئة الحالية** — الفرضية مبنية على سلوك الـ rasterizers الأخرى (PDFium/Edge/Acrobat) المعروفة بإظهاره.
- **TASK-108 — تثبيت المرجع الصحيح: مطابقة محرك العربية لـ Chrome/HarfBuzz (.Done)**
  - **الدرس الحاسم:** كل التحقق السابق كان على `get_drawings()` (هندسي) ولم يكن كافيًا. المرجع الصحيح هو **تشكيل HarfBuzz نفسه**، ويمكن 얻اؤه من Chrome عبر `msedge --headless=new --screenshot` + `@font-face` بخط Cairo نفس الملف. تمت مقارنة profile العرض (عرض الحبر + الفجوات الداخلية) بين PDF المُولَّد وChrome لكل نص في الفاتورة.
  - **نتيجة المقارنة عند size=100 (موثوقة؛ الأحجام 8–11px غير موثوقة بسبب antialiasing/hinting):**
    | النص | Chrome | المحرك | النتيجة |
    |---|---|---|---|
    | `جنيه` | 162 (بلا فجوات) | 162 (بلا فجوات) | مطابقة تامة |
    | `قيمة الاشتراك` | 565 | 565 | مطابقة تامة (الفجوات متطابقة) |
    | `جنيه` (bold) | 186 | 186 | مطابقة تامة |
    | `مدفوع بالكامل` | 616 | 615 | فرق 1px (ضجيج rasterizer) |
    | `الفرع الرئيسي` | 518 | 517 | فرق 1px |
    | `فاتورة دفع` | 443 | 442 | فرق 1px |
    | `الإجمالي بعد الخصم` | 787 | 786 | فرق 1px |
  - **عيب حقيقي اكتُشف بهذه المقارنة:** فاصل الكلمات كان `spaceWidth = size * 0.3` بينما فاصل Cairo الحقيقي ≈ **0.22em**، فكانت كل النصوص متعددة الكلمات **أعرض بـ 4–8%** عن العرض على شاشة التطبيق (مثال: `قيمة الاشتراك` كانت 588 مقابل 565 فعليًا).
  - **الحل:** تشكيل **السطر كاملًا كـ run واحد** عبر `font.layout(value)` بدل تقسيمه على `" "` يدويًا، فيأتي فاصل الكلمات من advance الفراغ الحقيقي في الخط، ويظل الوصل سليمًا لأن الـ shaper لا يوصل عبر الفراغ. حُذف كليًا `spaceWidth` من `measureText` و`drawRtlVector` (وكذلك من حساب `total`).
  - **تحقّق إضافي على `جنيه`:** `measureText("جنيه",{size:8})` = **13.768** ثابت وخطي عند كل الأحجام (ratio 1.7210)، ومطابق لخط Cairo، وفي الفاتورة الفعلية يظهر ككتلة حبر **واحدة متصلة** في كل صفوف المال الخمسة (regular 13.20pt، bold 14.88pt) بلا أي فجوة داخلية.
  - **تحذير منهجي (مهم):** `vi.mock("@/core/pdf/arabic")` في vitest **يُفسِد**_metrics_ العربية (أعاد `18.000` بدل `13.768` لكلمات، و`19.384` بدل `15.664` للـ bold) لأن سياق الوحدة يغيّر حل مسار الخط. **لا يجوز الاعتماد على `vi.mock` لقياس `measureText`**؛ القياس الصحيح تم عبر **instrumentation مباشر داخل `src/core/pdf/arabic.ts`** (سجل `[rtl]` مؤقت تم حذفه) أو عبر standalone renders. كما أن `vi.mock` آنِذاك أعطى قياسات غير واقعية استُخدمت في استنتاج خاطئ (استُبعدت بالكامل بعد إعادة القياس).
  - **الاختبارات:** `tests/pdf.test.ts` = **22** اختبارًا. أضيف `matches the browser's shaping width for a multi-word label` (يثبّت عدم رجوع فاصل الكلمات إلى 0.3em) وتعديل `lays out Arabic cursively...` ليؤكد أن فاصل الكلمات > 0 و< 0.3em. الحزمة الكاملة **630/630** (54 ملفًا)، typecheck نظيف، `dist-exe/GymSystem.exe` مبني، وPDF EXE E2E ناجح.
  - **الأدوات المؤقتة المستخدمة في التحقق (حُذفت كلها):** `tests/tmp-probe.test.ts`، `probe.pdf`، `probe-meta.json`، `probe-cases.json`، `ref.html`، `ref.png`، `cmp2.py`، `fontcheck.mjs`. إن أُعيد التحقق مستقبلًا فاستخدم `msedge --headless=new --disable-gpu --screenshot` + PyMuPDF `page.get_pixmap(dpi=..., clip=Rect(...))` (تذكير: `clip` بالـ **نقاط** لا بالبكسل).
  - **إصلاح مُضاف:** عنوان الفاتورة أصبح تلقائيًا حسب نوع العملية عبر `DOC_TYPE_TITLES` (`payment_receipt: "فاتورة دفع"`) مع تجاوز يدوي من `SETTING_KEYS.receiptTitle`؛ سطر العنوان = `<title> · <receiptNo>`.
- **الملفات المعدّلة:** `src/core/pdf/arabic.ts`، `src/core/pdf/receipt.ts`، `tests/pdf.test.ts`.
- **تحذير قائم (discovered-followup):** النصوص المختلطة عربي/LTR (مثل `اشتراك شهري - 12 جلسة (خصم ٢٠٪) VIP`) تُعامل كـ run عربي واحد، وتحتاج تقسيمًا إلى runs. لم تُعالج بعد.
- **تحذير قائم (TASK-105، مستقل):** سجلات `whatsapp-gateway/wa-session.js` تُظهر تعارض Chromium profile/lock؛ `whatsapp-gateway/wa-session.js` في commit `49b2361` يستخدم `executablePath` بشكل مشروط وEdge مثبت — لا يوجد إصلاح مُتحقَّق منه بعد.

### TASK-106: Ù†Ø¸Ø§Ù… ÙÙˆØ§ØªÙŠØ± PDF (Ø¥ÙŠØµØ§Ù„ Ù‚Ø¨Ø¶) Ù…Ø¹ ØªØ­Ù…ÙŠÙ„/Ø·Ø¨Ø§Ø¹Ø©/Ø¥Ø±Ø³Ø§Ù„ ÙˆØ§ØªØ³Ø§Ø¨ Ù„Ù„Ø¹Ù…ÙŠÙ„ (Done)
- **Ø§Ù„Ù…Ø·Ù„ÙˆØ¨ (Ù…Ù† Ø§Ù„Ù…Ø§Ù„Ùƒ):** Â«Ù†Ø¸Ø§Ù… pdf Ù„Ù„ÙÙˆØ§ØªÙŠØ± ÙˆØ§Ù„ØªÙ‚Ø§Ø±ÙŠØ± ÙˆÙƒÙ„ Ø­Ø§Ø¬Ù‡ ÙˆØ§Ù…ÙƒØ§Ù†ÙŠÙ‡ Ø§Ø±Ø³Ø§Ù„Ù‡Ø§ Ù„Ù„Ø¹Ù…ÙŠÙ„Â». Ø¨Ø¹Ø¯ Ø§Ù„Ù†Ù‚Ø§Ø´ Ø§Øª agreed Ø¹Ù„Ù‰ Ø§Ù„Ù…Ø±Ø­Ù„Ø© Ø§Ù„Ø£ÙˆÙ„Ù‰: **Ø¥ÙŠØµØ§Ù„ Ù‚Ø¨Ø¶ / ÙØ§ØªÙˆØ±Ø© Ø§Ø´ØªØ±Ø§Ùƒ** ÙÙ‚Ø·ØŒ Ù…Ø¹ **Ø¥Ø±Ø³Ø§Ù„ Ù„Ù„Ø¹Ù…ÙŠÙ„ Ø¹Ø¨Ø± ÙˆØ§ØªØ³Ø§Ø¨**ØŒ ÙˆÙ…Ù„Ù **Ø£Ø±Ø´ÙŠÙ** Ù„ÙƒÙ„ Ø¹Ù…Ù„ÙŠØ© Ø¥Ø±Ø³Ø§Ù„.
- **Ø§Ù„Ù…ÙˆØ§ÙÙ‚Ø§Øª:** Ø§Ù„Ù…Ø§Ù„Ùƒ ÙˆØ§ÙÙ‚ Ø¹Ù„Ù‰ Ù…ÙƒØªØ¨Ø§Øª Ø®Ø§Ø±Ø¬ÙŠØ© ÙˆØ¹Ù„Ù‰ Ø¬Ø¯ÙˆÙ„ Ø£Ø±Ø´ÙŠÙ `pdf_deliveries`.
- **Ø§Ù„Ø­Ù„ Ø§Ù„Ø¬Ø°Ø±ÙŠ:**
  1. **Ù…Ø­Ø±Ùƒ Ø§Ù„Ù†Øµ Ø§Ù„Ø¹Ø±Ø¨ÙŠ (`src/core/pdf/arabic.ts`)** â€” ÙˆÙ‡Ù‰ Ø£Ù‡Ù… Ù†Ù‚Ø·Ø© ÙÙŠ Ø§Ù„Ø´ØºÙ„ Ø¯Ù‡:
     - PDFKit ÙŠØ±Ø³Ù… Ø§Ù„Ø­Ø±ÙˆÙ Ù…Ù† Ø§Ù„ÙŠØ³Ø§Ø± Ù„Ù„ÙŠÙ…ÙŠÙ† Ø­Ø³Ø¨ ØªØ±ØªÙŠØ¨ Ø§Ù„Ù€ shaperØŒ ÙˆÙ…ÙÙŠØ´ hook Ù„Ø¥Ø¯Ø®Ø§Ù„ glyphs Ø¬Ø§Ù‡Ø²Ø©. Ø§Ù„Ù†ØªÙŠØ¬Ø© Ø§Ù„ÙØ¹Ù„ÙŠØ© (Ø§ØªØ£ÙƒØ¯Ù†Ø§ Ù…Ù†Ù‡Ø§ Ø¨ØªØµÙˆÙŠØ± Ø§Ù„Ù€ PDF): Â«Ø¥ÙŠØµØ§Ù„ Ù‚Ø¨Ø¶Â» Ø¨ØªØ·Ù„Ø¹ Â«Ù‚Ø¨Ø¶Ø¥ÙŠØµØ§Ù„Â» ÙˆÂ«Ø£Ø­Ù…Ø¯ Ù…Ø­Ù…Ø¯ Ø¹Ø¨Ø§Ø³Â» Ø¨ØªØ·Ù„Ø¹ Â«Ø¹Ø¨Ø§Ø³Ø­Ù…Ø¯ Ø£Ø­Ù…Ø¯Â».
     - Ø§Ù„Ø·Ø±ÙŠÙ‚Ø© Ø§Ù„ØµØ­ (Ù†ÙØ³ Ø§Ù„Ù„ÙŠ Ø¨ÙŠØ¹Ù…Ù„Ù‡ Ø§Ù„Ù…ØªØµÙØ­): ØªØ´ÙƒÙŠÙ„ ÙƒÙ„ **ÙƒÙ„Ù…Ø©** Ø¨Ø§Ù„ØªØ±ØªÙŠØ¨ Ø§Ù„Ù…Ù†Ø·Ù‚ÙŠ (fontkit Ø¨ÙŠØ·Ø¨Ù‘Ù‚ Ø¬Ø¯Ø§ÙˆÙ„ GSUB ÙØ§Ù„Ø­Ø±ÙˆÙ Ø¨ØªØ§Ø®Ø¯ Ø£Ø´ÙƒØ§Ù„Ù‡Ø§ Ø§Ù„ØµØ­ ÙˆØ§Ù„Ù†Ù‚Ø· Ø¨ØªÙØ¶Ù„ Ù…ØªØ¹Ù„Ù‚Ø©)ØŒ Ø¨Ø¹Ø¯ÙŠÙ† Ø±Ø³Ù… Ø§Ù„Ù€ glyphs **Ø¨ØªØ±ØªÙŠØ¨ Ù…Ø¹ÙƒÙˆØ³** ÙˆØ§Ù„Ù‚Ù„Ù… Ø¨ÙŠØªØ­Ø±Ùƒ **Ù„Ù„ÙŠØ³Ø§Ø±**.
     - **Ù…Ø¹Ù„ÙˆÙ…Ø© Ù…Ù‡Ù…Ø©:** ÙƒÙ„Ù…Ø© Â«Ø¬Ù†ÙŠÙ‡Â» ÙˆØ§Ù„Ø£Ø±Ù‚Ø§Ù… Ù„Ø§Ø²Ù… ÙŠÙƒÙˆÙ†ÙˆØ§ ÙÙŠ Ø®Ù„Ø§ÙŠØ§ Ù…Ù†ÙØµÙ„Ø©ØŒ Ù„Ø£Ù† Ø§Ù„Ø±Ù‚Ù… LTR ÙˆØ§Ù„ÙƒÙ„Ù…Ø© Ø¹Ø±Ø¨ÙŠØ© RTL â€” Ù„Ùˆ Ø§ØªØ¬Ù…Ø¹ÙˆØ§ ÙÙŠ Ù†Øµ ÙˆØ§Ø­Ø¯ Ø¨ÙŠØ­ØµÙ„ ØªØµØ§Ø¯Ù….
     - **Ù†ØªÙŠØ¬Ø© Ù…Ù‚Ø¨ÙˆÙ„Ø©:** Ø§Ù„Ø¹Ø±Ø¨ÙŠ Ø¨ÙŠØ·Ù„Ø¹ vector (Ù…Ø´ Ù†Øµ Ù‚Ø§Ø¨Ù„ Ù„Ù„ØªØ­Ø¯ÙŠØ¯/Ø§Ù„Ø¨Ø­Ø«)ØŒ ÙˆØ§Ù„Ø£Ø±Ù‚Ø§Ù… ÙˆØ§Ù„Ø£ÙƒÙˆØ§Ø¯ Ø¨ØªÙØ¶Ù„ Ù†Øµ Ø­Ù‚ÙŠÙ‚ÙŠ.
  2. **Ù…Ù‡Ù…: Ù„Ø§Ø²Ù… Ø®Ø·ÙˆØ· static** â€” Ø§Ù„Ù€ subsetter Ø¨ØªØ§Ø¹ PDFKit Ø¨ÙŠØ®Ø±Ù‘Ø¨ Ø§Ù„Ø®Ø· Ø§Ù„Ù€ variable ÙˆØ¨ÙŠØ·Ù„Ø¹ PDF ÙØ§Ø¶ÙŠ. Ù„Ø°Ù„Ùƒ `npm run build:fonts` Ø¨ÙŠÙˆÙ„Ù‘Ø¯ `Cairo-Regular.ttf` Ùˆ `Cairo-Bold.ttf` (Ø«Ø§Ø¨ØªØ©ØŒ 321 Ùƒ.Ø¨) Ù…Ù† Ø§Ù„Ø®Ø· Ø§Ù„Ù€ variableØŒ Ùˆ `build-exe` Ø¨ÙŠÙØ´Ù„ Ù„Ùˆ Ù†Ø§Ù‚ØµÙŠÙ† ÙˆØ¨ÙŠÙ†Ø³Ø®Ù‡Ù… Ù„Ù€ `dist-exe/assets/fonts/`.
  3. **ØªØ­Ø°ÙŠØ± Ù…Ù‡Ù… Ù„Ù„Ù€ backend:** pdfkit Ù…ÙƒØªÙˆØ¨ ESM ÙˆØ¨ÙŠÙØªØ±Ø¶ `import.meta`. Ø¹Ù†Ø¯ ØªØ¬Ù…ÙŠØ¹Ù‡ CJS ÙƒØ§Ù† Ø§Ù„Ù€ **Ø³ÙŠØ±ÙØ± ÙƒÙ„Ù‡ Ù…Ø´ Ø¨ÙŠÙ‚ÙˆÙ…** (`ERR_INVALID_URL`) ÙˆÙƒÙ…Ø§Ù† `#standard-fonts/*` Ù…Ø´ Ø¨ÙŠØªØ­Ù„. Ø§ØªØµÙ„Ù‘Ø­ ÙÙŠ `scripts/build-server.mjs` Ø¹Ø¨Ø± esbuild plugin â€” **ÙˆØ§Ù„Ø­Ø§Ù„Ø© Ø¯ÙŠ Ø¸Ù‡Ø±Øª Ø¨Ø³ Ù„Ù…Ø§ Ø´ØºÙ‘Ù„Ù†Ø§ Ø§Ù„Ø¨Ù†ÙŠØ© Ø§Ù„Ù…Ø¨Ù†ÙŠØ©ØŒ Ù…Ø´ ÙÙŠ Ø§Ù„Ù€ unit tests**.
  4. **Ø§Ù„Ø®Ø¯Ù…Ø© (`src/core/services/pdf.service.ts`)** â€” `generatePaymentReceipt` (Ù‚Ø±Ø§Ø¡Ø© ÙÙ‚Ø·ØŒ Ù…Ø§ Ø¨ØªØ¹Ù…Ù„Ø´ Ø³Ø¬Ù„) Ùˆ `sendPaymentReceipt` (Ø¨ØªØ¹Ù…Ù„ Ø³Ø¬Ù„ ÙÙŠ `pdf_deliveries` Ø¯Ø§Ø¦Ù…Ø§Ù‹ Ø­ØªÙ‰ Ø¹Ù†Ø¯ Ø§Ù„ÙØ´Ù„) Ùˆ `listPdfDeliveries`. Ø±Ù‚Ù… Ø§Ù„Ø¥ÙŠØµØ§Ù„ ØªØ³Ù„Ø³Ù„ÙŠ `RCP-<Ø³Ù†Ø©>-<6 Ø£Ø±Ù‚Ø§Ù…>` ÙˆØ¨ÙŠØªØ«Ø¨Øª Ø£ÙˆÙ„ Ù…Ø±Ø© Ø¹Ù„Ù‰ Ø§Ù„Ø¯ÙØ¹Ø©.
  5. **Ø§Ù„ÙˆØ§Ø¬Ù‡Ø©:** `ReceiptActions` (ØªØ­Ù…ÙŠÙ„ / Ø·Ø¨Ø§Ø¹Ø© / Ø¥Ø±Ø³Ø§Ù„ ÙˆØ§ØªØ³Ø§Ø¨) ÙÙŠ ØµÙØ­Ø© Ø§Ù„Ù…Ø¯ÙÙˆØ¹Ø§Øª ÙˆÙÙŠ ØªØ¨ÙˆÙŠØ¨ Ù…Ø¯ÙÙˆØ¹Ø§Øª Ø§Ù„Ø¹Ø¶Ùˆ.
  6. **Ø§Ù„ØµÙ„Ø§Ø­ÙŠØ§Øª:** `pdf.receipt` (owner + manager + reception). Ø§Ù„ØªÙˆÙ„ÙŠØ¯ ÙˆØ§Ù„Ø¹Ø±Ø¶ Ù…Ø³Ù…ÙˆØ­ ÙÙŠ ÙˆØ¶Ø¹ Ø§Ù„Ù‚Ø±Ø§Ø¡Ø© ÙÙ‚Ø·Ø› Ø§Ù„Ø¥Ø±Ø³Ø§Ù„ (ÙƒØªØ§Ø¨Ø©) Ù…Ø´ Ù…Ø³Ù…ÙˆØ­.
  7. **Ù‚Ø§Ø¹Ø¯Ø© Ø§Ù„Ø¨ÙŠØ§Ù†Ø§Øª â€” Migration v42:** Ø¬Ø¯ÙˆÙ„ `pdf_deliveries` + Ø¹Ù…ÙˆØ¯ `payments.receipt_no` + Ø¹Ø¯Ù‘Ø§Ø¯ `receipt_no`. Ø§Ù„Ø¹Ù…ÙˆØ¯ Ø¨ÙŠØªØ¶Ø§Ù Ø¨Ø·Ø±ÙŠÙ‚Ø© Ø¯ÙØ§Ø¹ÙŠØ© (Ø²ÙŠ v41) Ø¹Ø´Ø§Ù† Ø§Ø®ØªØ¨Ø§Ø± Ø§Ù„ØªØ±Ù‚ÙŠØ© Ø¨ÙŠØ¹ÙŠØ¯ Ø¨Ù†Ø§Ø¡ skeleton Ù†Ø§Ù‚Øµ.
- **Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø±Ø§Øª ÙˆØ§Ù„ØªØ­Ù‚Ù‚:**
  - `tests/pdf.test.ts` â€” 13 Ø§Ø®ØªØ¨Ø§Ø± (PDF ØµØ§Ù„Ø­ ØµÙØ­Ø© ÙˆØ§Ø­Ø¯Ø©ØŒ Ø§Ù„Ø®Ø· Ù…Ø¯Ù…Ø¬ØŒ Ø§Ù„ØªÙˆÙ„ÙŠØ¯ Ù…Ø§ Ø¨ÙŠØ³Ø¬Ù„Ø´ØŒ Ø±ÙØ¶ Ø¨Ø¯ÙˆÙ† ØµÙ„Ø§Ø­ÙŠØ©ØŒ `no_phone` Ù‚Ø¨Ù„ `not_configured`ØŒ Ø§Ù„Ø£Ø±Ø´ÙØ©ØŒ ÙˆØ§Ø¬Ù‡Ø© Ø§Ù„ØªØ±Ø¬Ù…Ø©).
  - `node scripts/pdf-e2e.mjs` â€” Ø¨ÙŠØ´ØºÙ‘Ù„ `dist-server/index.cjs` Ø§Ù„Ø­Ù‚ÙŠÙ‚ÙŠ ÙˆÙŠØ¹Ù…Ù„ ÙØ§ØªÙˆØ±Ø© Ø¹Ø¨Ø± HTTP.
  - `node scripts/pdf-exe-e2e.mjs` â€” Ø¨ÙŠØ´ØºÙ‘Ù„ `GymSystem.exe` Ø§Ù„Ù…Ø­Ø²ÙˆÙ… Ù…Ù† Ø¬ÙˆÙ‡ Ù…Ø³Ø§Ø± **Ø®Ø§Ø±Ø¬ Ø§Ù„Ù…Ø³ØªÙˆØ¯Ø¹** Ø¹Ø´Ø§Ù† ÙŠØªØ£ÙƒØ¯ Ø¥Ù† Ø§Ù„Ø®Ø· Ø§ØªÙ„Ù‚Ø· ØµØ­ Ù…Ù† `GYMSYSTEM_EXE_DIR`.
  - Ø§Ù„Ø¥Ø¬Ù…Ø§Ù„ÙŠ: **621/621 Ø§Ø®ØªØ¨Ø§Ø± Ù†Ø§Ø¬Ø­** ÙÙŠ 54 Ù…Ù„ÙØŒ typecheck Ù†Ø¶ÙŠÙØŒ Ùˆ `dist-exe/GymSystem.exe` Ù…Ø¨Ù†ÙŠ ÙˆØ·Ø§Ù„Ø¹ Ø§Ø®ØªØ¨Ø§Ø± Ø´Ø§Ù…Ù„.
- **Ù…Ù„ÙØ§Øª:** `src/core/pdf/arabic.ts`ØŒ `src/core/pdf/receipt.ts`ØŒ `src/core/services/pdf.service.ts`ØŒ `server/rpc/pdf.rpc.ts`ØŒ `src/components/finance/receipt-actions.tsx`ØŒ `assets/fonts/*`ØŒ `scripts/build-fonts.mjs`ØŒ `scripts/pdf-e2e.mjs`ØŒ `scripts/pdf-exe-e2e.mjs`ØŒ `tests/pdf.test.ts`.

### TASK-104: Ø­Ø°Ù Ø£ÙŠ ÙƒØ§Ø±Øª Ù…Ø·Ø¨ÙˆØ¹ Ù…Ù† ØµÙØ­Ø© Ø§Ù„ÙƒØ±ÙˆØª ÙˆØµÙØ­Ø© Ø§Ù„Ø¹Ø¶Ùˆ (Done)
- **Ø§Ù„Ù…Ø·Ù„ÙˆØ¨ (Ù…Ù† Ø§Ù„Ù…Ø§Ù„Ùƒ):** Â«Ø¹Ø§ÙŠØ² ÙŠØ¨Ù‚Ù‰ ÙÙŠÙ‡ Ù…ÙŠØ²Ù‡ ÙÙŠ Ø§Ù„Ø³ÙŠØ³ØªÙ… Ù…Ù† Ø®Ù„Ø§Ù„ ØµÙØ­Ù‡ Ø§Ù„Ø¹Ø¶Ùˆ Ø§Ùˆ ØµÙØ­Ù‡ Ø§Ù„ÙƒØ±ÙˆØª Ø§Ù†ÙŠ Ø§Ù‚Ø¯Ø± Ø§Ù…Ø³Ø­ Ø§ÙŠ ÙƒØ±Øª Ù…Ø±Ø¨ÙˆØ· Ø¨Ø¹Ø¶ Ø¨Ø³ Ø§Ù„ÙƒØ±ÙˆØª Ø§Ù„Ù…Ø·Ø¨ÙˆØ¹Ù‡ Ø¨Ø³Â».
- **Ø§Ù„ÙˆØ¶Ø¹ Ø§Ù„Ø³Ø§Ø¨Ù‚:** ÙƒØ§Ù†Øª `deleteCard` Ù…ÙˆØ¬ÙˆØ¯Ø© ÙÙŠ Ø§Ù„Ø®Ø¯Ù…Ø© ÙˆØ§Ù„Ù…ÙØ³Ø¬ÙŽÙ‘Ù„Ø© ÙÙŠ RPCØŒ Ù„ÙƒÙ†Ù‡Ø§ **Ù…ÙŠØªØ©** â€” Ù„Ø§ ÙŠÙˆØ¬Ø¯ Ø£ÙŠ Ø²Ø± Ø­Ø°Ù ÙÙŠ Ø£ÙŠ ÙˆØ§Ø¬Ù‡Ø©ØŒ ÙˆØ«Ù„Ø§Ø«Ø© Ù…ÙØ§ØªÙŠØ­ Ø£Ø®Ø·Ø§Ø¡ ÙƒØ§Ù†Øª Ù…ÙÙ‚ÙˆØ¯Ø© Ù…Ù† `ar.ts` Ù…Ø§ ÙƒØ§Ù†Ø´ ÙŠÙ…Ø± Ø§Ø®ØªØ¨Ø§Ø± `i18n-coverage`.
- **Ø§Ù„Ø­Ù„ Ø§Ù„Ø¬Ø°Ø±ÙŠ:**
  1. **Ø§Ù„Ø®Ø¯Ù…Ø© (`src/core/services/cards.service.ts`):** Ø¥Ø¶Ø§ÙØ© `DeleteCardOptions { force }` Ùˆ `DeleteCardResult { unassigned, detachedAttendance }`.
     - **Ø§Ù„ÙƒØ±ÙˆØª Ø§Ù„Ø§ÙØªØ±Ø§Ø¶ÙŠØ© (`kind='virtual'`) Ù…Ø­Ù…ÙŠØ© Ø¯Ø§Ø¦Ù…Ø§Ù‹** â€” Ø­ØªÙ‰ Ù…Ø¹ `force` â€” Ù„Ø£Ù†Ù‡Ø§ Ø£Ø³Ø§Ø³ Ø­Ø¶ÙˆØ± Ø§Ù„Ø¹Ø¶Ùˆ (Ø¨Ø§Ø±ÙƒÙˆØ¯Ù‡Ø§ = ÙƒÙˆØ¯ Ø§Ù„Ø¹Ø¶Ùˆ). Ù„Ùˆ Ø§ØªØ´Ø§Ù„Øª Ù…Ø´ Ù‡ÙŠÙ‚Ø¯Ø± ÙŠØ¹Ù…Ù„ check-in.
     - **Ø§Ù„ÙˆØ¶Ø¹ Ø§Ù„Ø¢Ù…Ù† (Ø¨Ø¯ÙˆÙ† `force`):** ÙŠØ±ÙØ¶ Ø§Ù„ÙƒØ§Ø±Øª Ø§Ù„Ù…Ø±Ø¨ÙˆØ· Ø¨Ø¹Ø¶Ùˆ (`cardAssignedCannotDelete`) ÙˆØ§Ù„ÙƒØ§Ø±Øª Ø§Ù„Ù„ÙŠ Ø¹Ù„ÙŠÙ‡ Ø³Ø¬Ù„ Ø­Ø¶ÙˆØ± (`cardHasAttendanceCannotDelete`).
     - **Ø§Ù„ÙˆØ¶Ø¹ Ø§Ù„Ù‚Ù‡Ø±ÙŠ (`force: true`):** ÙŠÙÙƒ Ø§Ù„Ø±Ø¨Ø· Ù…Ù† Ø§Ù„Ø¹Ø¶Ùˆ (`CARD_UNASSIGNED` ÙÙŠ Ø³Ø¬Ù„ Ø§Ù„Ù…Ø±Ø§Ø¬Ø¹Ø©)ØŒ ÙˆÙŠÙØµÙ„ Ø³Ø¬Ù„Ø§Øª Ø§Ù„Ø­Ø¶ÙˆØ± Ø¨Ø¯Ù„ Ø­Ø°ÙÙ‡Ø§ (`UPDATE attendance SET card_id = NULL`) Ø­ØªÙ‰ Ù„Ø§ ØªÙ†ÙƒØ³Ø± Ù…Ø±Ø§Ø¬Ø¹ Ø§Ù„Ø­Ø¶ÙˆØ± Ø§Ù„ØªØ§Ø±ÙŠØ®ÙŠØ©ØŒ Ø«Ù… ÙŠØ­Ø°Ù `card_deliveries` Ù‚Ø¨Ù„ `cards` (ØªØ±ØªÙŠØ¨ Ø¢Ù…Ù† Ù„Ù„Ù€ FK)ØŒ ÙˆÙŠØ³Ø¬Ù‘Ù„ `CARD_DELETED` Ù…Ø¹ Ø¹Ø¯Ø¯ Ø§Ù„Ø³Ø¬Ù„Ø§Øª Ø§Ù„Ù…ÙØµÙˆÙ„Ø©.
     - ÙƒÙ„ Ø°Ù„Ùƒ Ø¯Ø§Ø®Ù„ `db.transaction` ÙˆØ§Ø­Ø¯Ø©. `force` ÙŠÙÙ‚Ø±Ø£ Ø¨Ù€ `opts != null && opts.force === true` Ù„Ø£Ù† Ø§Ù„Ù€ RPC ÙŠÙ…Ø±Ø± JSON Ø®Ø§Ù… â€” Ø£ÙŠ Ù‚ÙŠÙ…Ø© ØºÙŠØ± `true`-boolean ØªØ±Ø¬Ø¹ Ù„Ù„ÙˆØ¶Ø¹ Ø§Ù„Ø¢Ù…Ù†.
     - **Ù„Ø§ ÙŠÙˆØ¬Ø¯ migration** â€” ÙƒÙ„ Ø§Ù„ØªØºÙŠÙŠØ±Ø§Øª Ø¹Ù„Ù‰ Ù…Ø³ØªÙˆÙ‰ Ø§Ù„Ø®Ø¯Ù…Ø©.
  2. **Ø§Ù„ÙˆØ§Ø¬Ù‡Ø©:** Ø²Ø± Ø­Ø°Ù (Ø£ÙŠÙ‚ÙˆÙ†Ø© Ø³Ù„Ø©) ÙÙŠ `src/pages/cards-page.tsx` Ù„ØµÙØ­Ø© Ø§Ù„ÙƒØ±ÙˆØªØŒ ÙˆÙÙŠ `CardsCard` Ø¨ØµÙØ­Ø© Ø§Ù„Ø¹Ø¶Ùˆ (`src/pages/member-profile/tabs/membership-tab.tsx`) â€” ÙŠØ¸Ù‡Ø± **Ù„Ù„ÙƒØ±ÙˆØª Ø§Ù„Ù…Ø·Ø¨ÙˆØ¹Ø© ÙÙ‚Ø·** (`kind === 'physical'`) ÙˆØ¨ØµÙ„Ø§Ø­ÙŠØ© `cards.delete`. Ø±Ø³Ø§Ù„Ø© ØªØ£ÙƒÙŠØ¯ ØªÙˆØ¶Ø­ Ø¥Ù† Ø§Ù„Ø±Ø¨Ø· Ù‡ÙŠØªÙÙƒ ÙˆØ¥Ù† Ø³Ø¬Ù„Ø§Øª Ø§Ù„Ø­Ø¶ÙˆØ± Ù‡ØªÙØ¶Ù„ Ù…Ø­ÙÙˆØ¸Ø©ØŒ ÙˆØ§Ù„Ø±Ø³Ø§Ù„Ø© Ø§Ù„Ù†Ù‡Ø§Ø¦ÙŠØ© (toast) ØªØ¨Ù„Ù‘Øº Ø¨Ø§Ù„Ø¹Ø¯Ø¯ Ø§Ù„Ø­Ù‚ÙŠÙ‚ÙŠ Ù…Ù† Ù†ØªÙŠØ¬Ø© Ø§Ù„Ø®Ø¯Ù…Ø©.
  3. **Ø§Ù„ØªØ±Ø¬Ù…Ø© (`src/i18n/ar.ts`):** Ø¥Ø¶Ø§ÙØ© 3 Ù…ÙØ§ØªÙŠØ­ Ø£Ø®Ø·Ø§Ø¡ Ù…ÙÙ‚ÙˆØ¯Ø© + `perms.cards.delete` (7 Ù…ÙØ§ØªÙŠØ­ ÙˆØ§Ø¬Ù‡Ø© Ø¬Ø¯ÙŠØ¯Ø©).
  4. **Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø±Ø§Øª:** `tests/cards.delete.test.ts` â€” 12 Ø§Ø®ØªØ¨Ø§Ø±Ø§Ù‹ ØªØºØ·ÙŠ Ø±ÙØ¶ Ø§Ù„Ø§ÙØªØ±Ø§Ø¶ÙŠ (Ø¢Ù…Ù† ÙˆÙ‚Ù‡Ø±ÙŠ)ØŒ Ø±ÙØ¶ Ø§Ù„Ù…Ø±Ø¨ÙˆØ·/Ø§Ù„Ø­Ø¶ÙˆØ± ÙÙŠ Ø§Ù„ÙˆØ¶Ø¹ Ø§Ù„Ø¢Ù…Ù†ØŒ Ø§Ù„Ø­Ø°Ù Ø§Ù„Ù‚Ù‡Ø±ÙŠ Ù„Ù…Ø±Ø¨ÙˆØ· Ù…Ø¹ ÙÙƒ Ø§Ù„Ø±Ø¨Ø·ØŒ Ø­ÙØ¸ Ø³Ø¬Ù„Ø§Øª Ø§Ù„Ø­Ø¶ÙˆØ± Ù…Ø¹ ÙØµÙ„Ù‡Ø§ØŒ ØªÙ†Ø¸ÙŠÙ `card_deliveries`ØŒ Ø³Ø¬Ù„ Ø§Ù„Ù…Ø±Ø§Ø¬Ø¹Ø©ØŒ ØªÙƒØ±Ø§Ø± Ø§Ù„Ø­Ø°Ù (ØºÙŠØ± Ù…ÙˆØ¬ÙˆØ¯)ØŒ ÙˆÙ…Ù†Ø¹ Ø§Ù„Ø¯ÙˆØ± Ø¨Ø¯ÙˆÙ† ØµÙ„Ø§Ø­ÙŠØ©.
- **Ø¥ØµÙ„Ø§Ø­ Ø¥Ø¶Ø§ÙÙŠ:** Ø§Ø®ØªØ¨Ø§Ø± `i18n-coverage` ÙƒØ§Ù† **ÙØ§Ø´Ù„Ø§Ù‹** Ù‚Ø¨Ù„ Ù‡Ø°Ù‡ Ø§Ù„Ù…Ù‡Ù…Ø© (`perms.cards.delete` + 3 Ù…ÙØ§ØªÙŠØ­ Ø£Ø®Ø·Ø§Ø¡ Ù…ÙÙ‚ÙˆØ¯Ø©) â€” Ø£ØµØ¨Ø­ Ù†Ø§Ø¬Ø­Ø§Ù‹.

### TASK-103: Ø¥ØµÙ„Ø§Ø­ Ø¹Ø¯Ù… ØªÙˆØ§ÙÙ‚ Ø§Ù„ÙˆØ¶Ø¹ Ø§Ù„ØªÙ„Ù‚Ø§Ø¦ÙŠ Ù…Ø¹ Ù‚Ø§Ø±Ø¦ Ø§Ù„Ø¨Ø§Ø±ÙƒÙˆØ¯ Ø§Ù„ÙÙŠØ²ÙŠØ§Ø¦ÙŠ (Done)
- **Ø§Ù„Ù…Ø´ÙƒÙ„Ø©:** `"Ø§Ù„ÙˆØ¶Ø¹ Ø§Ù„ØªÙ„Ù‚Ø§Ø¦ÙŠ Ù…Ø´ Ù…ØªÙˆØ§ÙÙ‚ Ù…Ø¹ barcode reader"` â€” Ø§Ù„ÙƒØ´Ùƒ Ù„Ù… ÙŠØ³ØªØ¬Ø¨ Ù„Ù‚Ø§Ø±Ø¦ Ø§Ù„Ø¨Ø§Ø±ÙƒÙˆØ¯ Ø§Ù„Ù„ÙŠØ²Ø±ÙŠ ÙÙŠ Ø¬Ù…ÙŠØ¹ Ø§Ù„Ø­Ø§Ù„Ø§Øª.
- **Ø§Ù„Ø£Ø³Ø¨Ø§Ø¨ Ø§Ù„Ø¬Ø°Ø±ÙŠØ© ÙˆØ­Ù„ÙˆÙ„Ù‡Ø§:**
  1. **ØªØ®Ø·ÙŠØ· Ø§Ù„ÙƒÙŠØ¨ÙˆØ±Ø¯ Ø§Ù„Ø¹Ø±Ø¨ÙŠ:** Ø¹Ù†Ø¯ Ø¶Ø¨Ø· Windows Ø¹Ù„Ù‰ Ø§Ù„Ù„ØºØ© Ø§Ù„Ø¹Ø±Ø¨ÙŠØ©ØŒ ÙŠÙØ±Ø³Ù„ Ø§Ù„Ù‚Ø§Ø±Ø¦ Ø£Ø­Ø±ÙØ§Ù‹ Ø¹Ø±Ø¨ÙŠØ© Unicode (Ù…Ø«Ù„ `Ù„Ø§` Ø¨Ø¯Ù„Ø§Ù‹ Ù…Ù† `B`) â€” ØªÙ… Ø¥Ø¶Ø§ÙØ© `ARABIC_TO_ENGLISH_MAP` Ùˆ `normalizeBarcodeString()` ÙÙŠ `src/core/barcode/barcode-input.ts`.
  2. **Ø§Ø³ØªØ®Ø¯Ø§Ù… `event.key` Ø¨Ø¯Ù„Ø§Ù‹ Ù…Ù† `event.code`:** Ø§Ù„ÙƒÙˆØ¯ Ø§Ù„Ù‚Ø¯ÙŠÙ… ÙƒØ§Ù† ÙŠÙ‚Ø±Ø£ `event.key` Ø§Ù„Ù…ØªØ£Ø«Ø± Ø¨Ù„ØºØ© Ø§Ù„ÙƒÙŠØ¨ÙˆØ±Ø¯ â€” ØªÙ… Ø§Ø³ØªØ¨Ø¯Ø§Ù„Ù‡ Ø¨Ù€ `resolveScannerChar()` Ø§Ù„Ø°ÙŠ ÙŠØ³ØªØ®Ø¯Ù… `event.code` (Ø§Ù„Ù…ÙˆØ¶Ø¹ Ø§Ù„ÙØ¹Ù„ÙŠ Ù„Ù„Ù…ÙØªØ§Ø­) Ø£ÙˆÙ„Ø§Ù‹ Ø¨ØµØ±Ù Ø§Ù„Ù†Ø¸Ø± Ø¹Ù† Ù„ØºØ© Ø§Ù„Ù†Ø¸Ø§Ù….
  3. **Ø¶ÙŠÙ‚ Ù†Ø§ÙØ°Ø© Ø§Ù„ØªÙˆÙ‚ÙŠØª:** ÙƒØ§Ù†Øª `maxKeyIntervalMs = 80ms` Ø¶ÙŠÙ‚Ø© Ø¬Ø¯Ø§Ù‹ Ù„Ø¨Ø¹Ø¶ Ø§Ù„Ù‚Ø±Ø§Ø¡ â€” Ø±ÙÙØ¹Øª Ø¥Ù„Ù‰ `200ms`.
  4. **Ø­Ø¬Ø¨ Ø§Ù„Ø£Ø­Ø¯Ø§Ø« Ø¹Ù†Ø¯ ØªØ±ÙƒÙŠØ² Ø­Ù‚Ù„ Ø¥Ø¯Ø®Ø§Ù„:** Ø¯Ø§Ù„Ø© `isTypingTarget` ÙƒØ§Ù†Øª ØªØ­Ø¬Ø¨ Ø£Ø­Ø¯Ø§Ø« Ø§Ù„Ù‚Ø§Ø±Ø¦ Ø¹Ù†Ø¯ ØªØ±ÙƒÙŠØ² Ø£ÙŠ `<input>` â€” ØªÙ… Ø¥Ø¶Ø§ÙØ© Ø§Ø³ØªØ«Ù†Ø§Ø¡ `data-scanner-input="true"` Ù„Ø­Ù‚ÙˆÙ„ Ø§Ù„Ø¥Ø¯Ø®Ø§Ù„ Ø§Ù„Ù…Ø®ØµØµØ© Ù„Ù„Ù‚Ø§Ø±Ø¦.
  5. **Ø§Ù„ÙƒØ´Ùƒ Ù„Ù… ÙŠÙƒÙ† ÙŠØ³ØªÙ…Ø¹ Ù„Ù„Ù‚Ø§Ø±Ø¦ Ù…Ø¨Ø§Ø´Ø±Ø©:** ÙƒØ§Ù† ÙŠØ¹ØªÙ…Ø¯ Ø¹Ù„Ù‰ Ø¨Ø±ÙˆØ¨ `externalBarcode` Ù…Ù† Ø§Ù„Ù…ÙƒÙˆÙ† Ø§Ù„Ø£Ø¨ â€” ØªÙ… Ø¥Ø¶Ø§ÙØ© `useConfiguredScanner` Ù…Ø¨Ø§Ø´Ø±Ø© Ø¯Ø§Ø®Ù„ `ReceptionKioskPanel`.
  6. **Ø¹Ø¯Ù… ØªØ·Ø¨ÙŠÙ‚ Ø§Ù„ØªØ·Ø¨ÙŠØ¹ Ø¹Ù„Ù‰ Ø§Ù„Ø¨Ø§Ø±ÙƒÙˆØ¯ ÙÙŠ Ø§Ù„ÙƒØ´Ùƒ:** `processBarcode` ÙƒØ§Ù†Øª ØªØ·Ø¨Ù‚ `.toUpperCase()` ÙÙ‚Ø· â€” ØªÙ… ØªØ¹Ø¯ÙŠÙ„Ù‡Ø§ Ù„ØªØ³ØªØ¯Ø¹ÙŠ `normalizeBarcodeString()` Ø£ÙˆÙ„Ø§Ù‹.
  7. **Ø¥Ø¶Ø§ÙØ© Ø­Ù‚Ù„ Ø¥Ø¯Ø®Ø§Ù„ ÙŠØ¯ÙˆÙŠ:** Ø­Ù‚Ù„ `<Input data-scanner-input="true">` ÙÙŠ ÙˆØ¶Ø¹ Ø§Ù„Ø§Ù†ØªØ¸Ø§Ø± Ø¨Ø§Ù„ÙƒØ´Ùƒ ÙŠØ¯Ø¹Ù… Ø§Ù„ÙƒØªØ§Ø¨Ø© Ø§Ù„ÙŠØ¯ÙˆÙŠØ© Ø£Ùˆ Ø§Ù„Ù‚Ø§Ø±Ø¦ Ø§Ù„Ù…ØªØµÙ„ Ø¹Ù†Ø¯ ØªØ±ÙƒÙŠØ² Ø§Ù„Ø­Ù‚Ù„.
- **Ø§Ù„Ù…Ù„ÙØ§Øª Ø§Ù„Ù…Ø¹Ø¯Ù„Ø©:**
  - `src/core/barcode/barcode-input.ts` â€” Ø¥Ø¹Ø§Ø¯Ø© ÙƒØªØ§Ø¨Ø© ÙƒØ§Ù…Ù„Ø© Ø¨Ø®Ø±ÙŠØ·Ø© Ø§Ù„Ø¹Ø±Ø¨ÙŠØ© Ùˆ `normalizeBarcodeString` Ùˆ `resolveScannerChar` ÙˆØ±ÙØ¹ Ø§Ù„ÙØ§ØµÙ„ Ø§Ù„Ø²Ù…Ù†ÙŠ
  - `src/components/attendance/reception-kiosk-panel.tsx` â€” Ø¥Ø¶Ø§ÙØ© `useConfiguredScanner` Ùˆ `normalizeBarcodeString` ÙÙŠ `processBarcode` ÙˆØ­Ù‚Ù„ Ø§Ù„Ø¥Ø¯Ø®Ø§Ù„ Ø§Ù„ÙŠØ¯ÙˆÙŠ
  - `src/i18n/ar.ts` â€” Ø¥Ø¶Ø§ÙØ© Ù…ÙØªØ§Ø­ `autoKioskInputPh`

### TASK-102: Ø§Ù„ÙˆØ¶Ø¹ Ø§Ù„ØªÙ„Ù‚Ø§Ø¦ÙŠ Ù„ÙƒØ´Ùƒ ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ø­Ø¶ÙˆØ± Ø¨Ø§Ù„ÙƒØ§Ù…ÙŠØ±Ø§ ÙˆÙ‚Ø§Ø±Ø¦ Ø§Ù„Ø¨Ø§Ø±ÙƒÙˆØ¯ + Ø¥Ù„ØºØ§Ø¡ ÙˆØ§Ø³ØªØ±Ø¬Ø§Ø¹ Ø§Ù„Ø­Ø¶ÙˆØ± Ø¨Ø§Ù„ØµÙ„Ø§Ø­ÙŠØ§Øª (Done)
- **Ø§Ù„Ù…Ø·Ù„ÙˆØ¨:**
  1. Ø²Ø± "Ø§Ù„ÙˆØ¶Ø¹ Ø§Ù„ØªÙ„Ù‚Ø§Ø¦ÙŠ" Ø¨Ø´Ø§Ø´Ø© Ø§Ù„Ø§Ø³ØªÙ‚Ø¨Ø§Ù„ Ù„ØªØ´ØºÙŠÙ„ Ø§Ù„ÙƒØ§Ù…ÙŠØ±Ø§ Ø§Ù„Ù…Ø¨Ø§Ø´Ø±Ø© ÙˆÙ…Ø³Ø­ Ø§Ù„Ø¨Ø§Ø±ÙƒÙˆØ¯/QR ØªÙ„Ù‚Ø§Ø¦ÙŠØ§Ù‹ Ø¯ÙˆÙ† ØªØ¯Ø®Ù„ Ø¨Ø´Ø±ÙŠ ÙˆØªØ±ÙƒÙ‡ ÙŠØ¹Ù…Ù„ Ø¹Ù„Ù‰ Ø§Ù„ÙƒØ§ÙˆÙ†ØªØ±.
  2. Ø¯Ø¹Ù… Ù‚Ø§Ø±Ø¦ Ø§Ù„Ø¨Ø§Ø±ÙƒÙˆØ¯ Ø§Ù„Ù„ÙŠØ²Ø±ÙŠ/Ø§Ù„ÙŠØ¯ÙˆÙŠ Ø¨Ø§Ù„ØªØ²Ø§Ù…Ù† Ù…Ø¹ Ø§Ù„ÙƒØ§Ù…ÙŠØ±Ø§ ÙˆØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ø­Ø¶ÙˆØ± ÙÙˆØ±Ø§Ù‹ ÙÙŠ ÙƒÙ„ØªØ§ Ø§Ù„Ø­Ø§Ù„ØªÙŠÙ†.
  3. ØµÙˆØª Ù…Ù…ÙŠØ² Ø¹Ù†Ø¯ Ù†Ø¬Ø§Ø­ ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ø­Ø¶ÙˆØ± ÙˆØµÙˆØª ØªÙ†Ø¨ÙŠÙ‡ Ù…Ø®ØªÙ„Ù ÙˆÙ‚ÙˆÙŠ Ø¹Ù†Ø¯ ÙØ´Ù„ Ø£Ùˆ Ø±ÙØ¶ Ø§Ù„ØªØ³Ø¬ÙŠÙ„.
  4. Ø¨Ù‚Ø§Ø¡ ØªÙØ§ØµÙŠÙ„ Ø§Ù„Ø¹Ù…ÙŠÙ„ ÙˆØ­Ø§Ù„ØªÙ‡ Ø¸Ø§Ù‡Ø±Ø© Ø¹Ù„Ù‰ Ø§Ù„Ø´Ø§Ø´Ø© Ù„Ù…Ø¯Ø© 20 Ø«Ø§Ù†ÙŠØ© Ù…Ø¹ Ø¹Ø¯ ØªÙ†Ø§Ø²Ù„ÙŠ Ù…Ø±Ø¦ÙŠØŒ ÙˆØ¥ØªØ§Ø­Ø© Ø¥Ø¬Ø±Ø§Ø¡Ø§Øª Ø³Ø±ÙŠØ¹Ø© Ù„Ù…ÙˆØ¸Ù Ø§Ù„Ø§Ø³ØªÙ‚Ø¨Ø§Ù„ ÙÙŠ Ø­Ø§Ù„ ØªÙˆØ§Ø¬Ø¯Ù‡.
  5. Ù…ÙŠØ²Ø© Ù…Ù‚ÙŠØ¯Ø© Ø¨Ø§Ù„ØµÙ„Ø§Ø­ÙŠØ§Øª ØªØ³Ù…Ø­ Ù„Ø£Ø´Ø®Ø§Øµ Ù…Ø­Ø¯Ø¯ÙŠÙ† Ø¨Ø¥Ù„ØºØ§Ø¡ Ø­Ø¶ÙˆØ± Ø´Ø®Øµ Ø­Ø¶Ø± Ø¨Ø§Ù„ÙØ¹Ù„ Ø£Ùˆ Ø§Ø³ØªØ±Ø¬Ø§Ø¹Ù‡ Ù…Ø¹ Ø¥Ø¹Ø§Ø¯Ø© Ø±ØµÙŠØ¯ Ø§Ù„Ø­ØµØµ Ù„Ù„Ø§Ø´ØªØ±Ø§Ùƒ.
- **Ø§Ù„Ø­Ù„ Ø§Ù„Ø¬Ø°Ø±ÙŠ:**
  1. **Ù…ÙƒÙˆÙ† ÙƒØ´Ùƒ Ø§Ù„Ø­Ø¶ÙˆØ± Ø§Ù„ØªÙ„Ù‚Ø§Ø¦ÙŠ (`ReceptionKioskPanel`):**
     - ØªÙ… Ø¨Ù†Ø§Ø¡ Ù…ÙƒÙˆÙ† ÙƒØ´Ùƒ Ù…ØªÙƒØ§Ù…Ù„ ÙÙŠ `src/components/attendance/reception-kiosk-panel.tsx` ÙŠØ¹Ù…Ù„ ÙÙŠ Ø§Ù„ÙˆØ§Ø¬Ù‡Ø© Ù…Ø¨Ø§Ø´Ø±Ø©.
     - ØªØ´ØºÙŠÙ„ Ø§Ù„ÙƒØ§Ù…ÙŠØ±Ø§ Ù…Ø¹ Ø­Ù„Ù‚Ø© ÙƒØ´Ù Ù…Ø³ØªÙ…Ø±Ø© Ø¹Ø¨Ø± `BarcodeDetector`ØŒ Ù…Ø¹ Ø®Ø· Ù„ÙŠØ²Ø± Ù…ØªØ­Ø±Ùƒ ÙˆØªØ­Ø¯ÙŠØ¯ Ø²ÙˆØ§ÙŠØ§ Ø§Ù„Ù…Ø³Ø­ ÙˆØ§Ø®ØªÙŠØ§Ø± ÙƒØ§Ù…ÙŠØ±Ø§ Ø§Ù„Ø¥Ø¯Ø®Ø§Ù„ ÙˆØ­ÙØ¸ Ø§Ù„ÙƒØ§Ù…ÙŠØ±Ø§ Ø§Ù„Ù…ÙØ¶Ù„Ø©.
     - Ø±Ø¨Ø· Ù‚Ø§Ø±Ø¦ Ø§Ù„Ø¨Ø§Ø±ÙƒÙˆØ¯ Ø§Ù„ÙØ¹Ù„ÙŠ Ø§Ù„Ø®Ø§Ø±Ø¬ÙŠ Ø¹Ø¨Ø± `useConfiguredScanner` Ù„ÙŠØ¹Ù…Ù„ Ø¬Ù†Ø¨Ø§Ù‹ Ø¥Ù„Ù‰ Ø¬Ù†Ø¨ Ù…Ø¹ Ø§Ù„ÙƒØ§Ù…ÙŠØ±Ø§.
     - ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ø­Ø¶ÙˆØ± Ø§Ù„ÙÙˆØ±ÙŠ Ø¹Ù†Ø¯ Ø§Ù„ØªÙ‚Ø§Ø· Ø§Ù„Ø¨Ø§Ø±ÙƒÙˆØ¯ ÙˆØ¥Ø±Ø³Ø§Ù„ `deviceIdentifier: "auto-kiosk"`.
  2. **Ø£ØµÙˆØ§Øª ØªÙØ§Ø¹Ù„ÙŠØ© Ø§Ø­ØªØ±Ø§ÙÙŠØ© ÙˆØ§Ø¶Ø­Ø© ÙÙŠ Ø¨ÙŠØ¦Ø© Ø§Ù„Ø¬ÙŠÙ… (`src/utils/sound.ts`):**
     - ØªØ­Ø¯ÙŠØ« `playSuccessChime` Ø¨Ù†ØºÙ…Ø© ÙƒÙˆØ±Ø¯ ØµØ§Ø¹Ø¯Ø© Ø«Ù„Ø§Ø«ÙŠØ© Ù…Ø¨Ù‡Ø¬Ø© ÙˆÙ…Ø±Ø­Ø¨Ø© Ù„Ù„Ø£Ø¹Ø¶Ø§Ø¡ Ø§Ù„Ø³Ø§Ø±ÙŠÙ†.
     - ØªØ­Ø¯ÙŠØ« `playErrorBuzz` Ø¨Ù†ØºÙ…Ø© Ø·Ù†ÙŠÙ† Ù‚ÙˆÙŠØ© Ù…Ù†Ø®ÙØ¶Ø© Ø§Ù„ØªØ±Ø¯Ø¯ Ø«Ù†Ø§Ø¦ÙŠØ© Ø§Ù„Ù†Ø¨Ø¶Ø§Øª ØªÙ„ÙØª Ø§Ù„Ø§Ù†ØªØ¨Ø§Ù‡ ÙÙˆØ±Ø§Ù‹ Ù„Ø­Ø§Ù„Ø§Øª Ø§Ù„Ø±ÙØ¶ ÙˆØ§Ù„Ø§Ø´ØªØ±Ø§ÙƒØ§Øª Ø§Ù„Ù…Ù†ØªÙ‡ÙŠØ©.
     - ØªØ­Ø¯ÙŠØ« `playScanBeep` Ø¨Ù†ØºÙ…Ø© Ù„ÙŠØ²Ø± Ø³Ø±ÙŠØ¹Ø© ØªØ¤ÙƒØ¯ Ù…Ø³Ø­ Ø§Ù„ÙƒÙˆØ¯.
     - Ø¶Ù…Ø§Ù† Ø§Ø³ØªØ¦Ù†Ø§Ù `audioContext.resume()` Ø§Ù„ØªÙ„Ù‚Ø§Ø¦ÙŠ Ø¹Ù†Ø¯ ØªÙØ§Ø¹Ù„ Ø§Ù„Ù…Ø³ØªØ®Ø¯Ù….
  3. **Ø¹Ø±Ø¶ Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„Ø¹Ø¶Ùˆ 20 Ø«Ø§Ù†ÙŠØ© Ù…Ø¹ Ø´Ø±ÙŠØ· Ø²Ù…Ù†ÙŠ:**
     - Ø¹Ø±Ø¶ ØµÙˆØ±Ø© Ø§Ù„Ø¹Ø¶ÙˆØŒ Ø§Ø³Ù…Ù‡ØŒ ÙƒÙˆØ¯Ù‡ØŒ Ø¨Ø§Ù‚ØªÙ‡ØŒ ØªØ§Ø±ÙŠØ® Ø§Ù†ØªÙ‡Ø§Ø¦Ù‡Ø§ØŒ Ø§Ù„Ø£ÙŠØ§Ù… ÙˆØ§Ù„Ø­ØµØµ Ø§Ù„Ù…ØªØ¨Ù‚ÙŠØ©ØŒ ÙˆØ£ÙŠ Ù…Ø¯ÙŠÙˆÙ†ÙŠØ© Ù…Ø³ØªØ­Ù‚Ø©.
     - Ø´Ø±ÙŠØ· Ø¹Ø¯ ØªÙ†Ø§Ø²Ù„ÙŠ ÙŠØªÙ†Ø§Ù‚Øµ Ù…Ù† 20 Ø¥Ù„Ù‰ 0 Ù…Ø¹ Ø²Ø± Ø¥ØºÙ„Ø§Ù‚ ÙÙˆØ±ÙŠ.
     - ÙÙŠ Ø­Ø§Ù„ Ù…Ø³Ø­ Ø¹Ø¶Ùˆ Ø¢Ø®Ø± Ù‚Ø¨Ù„ Ø§Ù†ØªÙ‡Ø§Ø¡ Ø§Ù„Ù€ 20 Ø«Ø§Ù†ÙŠØ©ØŒ ÙŠØªÙ… Ø§Ø³ØªØ¨Ø¯Ø§Ù„ Ø§Ù„Ø¨ÙŠØ§Ù†Ø§Øª ÙÙˆØ±Ø§Ù‹ ÙˆØ¥Ø¹Ø§Ø¯Ø© Ø¶Ø¨Ø· Ø§Ù„Ø¹Ø¯Ø§Ø¯ Ù„Ù€ 20 Ø«Ø§Ù†ÙŠØ© Ù„Ù„Ø¹Ø¶Ùˆ Ø§Ù„Ø¬Ø¯ÙŠØ¯.
     - Ø¥ØªØ§Ø­Ø© Ø£Ø²Ø±Ø§Ø± Ø³Ø±ÙŠØ¹Ø©: Ø¹Ø±Ø¶ Ø§Ù„Ù…Ù„Ù Ø§Ù„Ø´Ø®ØµÙŠØŒ ÙˆØ§ØªØ³Ø§Ø¨ Ø³Ø±ÙŠØ¹ØŒ ØªØ¬Ø¯ÙŠØ¯ Ø§Ù„Ø§Ø´ØªØ±Ø§ÙƒØŒ ÙˆØ³Ø¯Ø§Ø¯ Ø§Ù„Ù…Ø¯ÙŠÙˆÙ†ÙŠØ©.
  4. **Ø¥Ù„ØºØ§Ø¡ ÙˆØ§Ø³ØªØ±Ø¬Ø§Ø¹ Ø§Ù„Ø­Ø¶ÙˆØ± Ø¨ØµÙ„Ø§Ø­ÙŠØ© `checkin.delete`:**
     - Ø¥Ø¶Ø§ÙØ© Ø²Ø± "Ø¥Ù„ØºØ§Ø¡ Ù‡Ø°Ø§ Ø§Ù„Ø­Ø¶ÙˆØ±" ÙÙŠ Ø¨Ø·Ø§Ù‚Ø© Ø§Ù„ÙƒØ´Ùƒ ÙˆØ²Ø± ÙÙŠ Ø¬Ø¯ÙˆÙ„ Ø¢Ø®Ø± Ø§Ù„Ø­Ø¶ÙˆØ± (Recent check-ins).
     - ØªØ­Ø¯ÙŠØ« `deleteAttendance` ÙÙŠ `src/core/services/attendance.service.ts` Ù„Ø±Ø¯ Ø±ØµÙŠØ¯ Ø§Ù„Ø­ØµØµ Ø§Ù„Ù…Ø³ØªÙ‡Ù„ÙƒØ© ØªÙ„Ù‚Ø§Ø¦ÙŠØ§Ù‹ (`sessions_used = MAX(0, sessions_used - 1)`).
     - ØªØ­Ø¯ÙŠØ« `restoreAttendance` Ù„Ø¥Ø¹Ø§Ø¯Ø© Ø§Ø­ØªØ³Ø§Ø¨ Ø§Ù„Ø­ØµØ© Ø¹Ù†Ø¯ Ø§Ø³ØªØ±Ø¬Ø§Ø¹ Ø§Ù„Ø³Ø¬Ù„.
     - Ø­Ù…Ø§ÙŠØ© Ø¹Ù„Ù‰ Ù…Ø³ØªÙˆÙ‰ Ø§Ù„Ø¨Ø§Ùƒ Ø¥Ù†Ø¯ Ø¨Ø±ÙØ¶ Ø£ÙŠ Ø¹Ù…Ù„ÙŠØ© Ø­Ø°Ù Ø£Ùˆ Ø§Ø³ØªØ±Ø¬Ø§Ø¹ Ø¨Ø¯ÙˆÙ† ØµÙ„Ø§Ø­ÙŠØ© `checkin.delete`.
     - Ø¥Ø¶Ø§ÙØ© Ø²Ø± "Ø§Ø³ØªØ±Ø¬Ø§Ø¹ Ø§Ù„Ø­Ø¶ÙˆØ±" Ø§Ù„ØªØ±Ø§Ø¬Ø¹ÙŠ Ø§Ù„ÙÙˆØ±ÙŠ Ø¹Ù†Ø¯ Ø§Ù„Ø¥Ù„ØºØ§Ø¡ Ø¨Ø§Ù„Ø®Ø·Ø£.
  5. **Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø±Ø§Øª:**
     - Ø¥Ø¶Ø§ÙØ© Ø§Ø®ØªØ¨Ø§Ø±Ø§Øª Ø´Ø§Ù…Ù„Ø© ÙÙŠ `tests/cards.checkin.test.ts` ÙˆØ§Ù„ØªØ­Ù‚Ù‚ Ù…Ù† Ø§Ù„ØµÙ„Ø§Ø­ÙŠØ§Øª ÙˆØ§Ø³ØªØ±Ø¯Ø§Ø¯ Ø§Ù„Ø­ØµØµ. Ø§Ù„Ù†Ø¬Ø§Ø­ Ø¨Ù†Ø³Ø¨Ø© 100% Ù„Ø¬Ù…ÙŠØ¹ Ø§Ù„Ù€ 596 Ø§Ø®ØªØ¨Ø§Ø±.

### TASK-101: ØªÙˆØ­ÙŠØ¯ ÙˆØªÙ†Ø¸ÙŠÙ… Ø·Ø±Ù‚ ØªØ´ØºÙŠÙ„ Ø§Ù„Ù†Ø¸Ø§Ù… ÙˆØªØ´ØºÙŠÙ„ Ø§Ù„ÙØ±Ø¹ Ø§Ù„Ø«Ø§Ù†ÙŠ Ø¨Ù†ÙØ³ Ø·Ø±ÙŠÙ‚Ø© Ø§Ù„Ø£ÙˆÙ„ (Done)
- **Ø§Ù„Ù…Ø·Ù„ÙˆØ¨:** ØªÙ„Ø¨ÙŠØ© Ø·Ù„Ø¨ Ø§Ù„Ù…Ø§Ù„Ùƒ: Â«Ø¸Ø¨Ø·Ù„ÙŠ Ø·Ø±Ù‚ ØªØ´ØºÙŠÙ„ Ø§Ù„Ø³ÙŠØ³ØªÙ… ÙˆØ§Ø¹Ù…Ù„ ØªØ´ØºÙŠÙ„ Ø§Ù„ÙØ±Ø¹ Ø§Ù„ØªØ§Ù†ÙŠ Ø¨Ù†ÙØ³ Ø·Ø±ÙŠÙ‚Ù‡ Ø§Ù„Ø§ÙˆÙ„Â».
- **Ø§Ù„Ø­Ù„ Ø§Ù„Ø¬Ø°Ø±ÙŠ:**
  1. **ØªØ´ØºÙŠÙ„ Ø§Ù„ÙØ±Ø¹ Ø§Ù„Ø«Ø§Ù†ÙŠ ÙƒÙ…Ù„Ù ØªÙ†ÙÙŠØ°ÙŠ Ù…Ø³ØªÙ‚Ù„ (`GymSystem-Branch2.exe`):**
     - ØªÙ…ÙƒÙŠÙ† Ø§Ù„ØªØ¹Ø±Ù Ø§Ù„ØªÙ„Ù‚Ø§Ø¦ÙŠ Ø¹Ù„Ù‰ Ø§Ù„ÙØ±Ø¹ Ø§Ù„Ø«Ø§Ù†ÙŠ Ù…Ù† Ø§Ø³Ù… Ù…Ù„Ù Ø§Ù„Ù€ EXE (`resolveDefaultPort` ÙÙŠ `server/index.ts` Ùˆ `resolveRoot` ÙÙŠ `server/config.ts`) Ø¨Ø­ÙŠØ« ÙŠØ®ØªØ§Ø± Ø§Ù„Ù…Ù†ÙØ° `8895` ÙˆÙ…Ø¬Ù„Ø¯ Ø§Ù„Ø¨ÙŠØ§Ù†Ø§Øª `%LOCALAPPDATA%\GymSystem_Branch2` ØªÙ„Ù‚Ø§Ø¦ÙŠØ§Ù‹ Ø¯ÙˆÙ† Ø£ÙŠ Ø¥Ø¹Ø¯Ø§Ø¯Ø§Øª Ø¥Ø¶Ø§ÙÙŠØ©.
     - ØªØ¹Ø¯ÙŠÙ„ `scripts/build-exe.mjs` Ù„Ø¥Ù†ØªØ§Ø¬ Ù†Ø³Ø®ØªÙŠÙ† ØªÙ†ÙÙŠØ°ÙŠØªÙŠÙ† Ø¬Ø§Ù‡Ø²ØªÙŠÙ† ÙÙŠ `dist-exe`: `GymSystem.exe` (Ø§Ù„ÙØ±Ø¹ Ø§Ù„Ø±Ø¦ÙŠØ³ÙŠ) Ùˆ `GymSystem-Branch2.exe` (Ø§Ù„ÙØ±Ø¹ Ø§Ù„Ø«Ø§Ù†ÙŠ).
  2. **Ø­Ù…Ø§ÙŠØ© ØªØ´ØºÙŠÙ„ Ø§Ù„ÙØ±Ø¹ÙŠÙ† Ù…Ø¹Ø§Ù‹ Ø¯ÙˆÙ† ØªØµØ§Ø¯Ù… (Single Instance Scoped to Port):**
     - ØªØ¹Ø¯ÙŠÙ„ `ensureSingleActiveInstance` ÙÙŠ `server/single-instance.ts` Ù„ÙŠÙƒÙˆÙ† Ù…Ù‚ÙŠØ¯Ø§Ù‹ Ø¨Ø§Ù„Ù…Ù†ÙØ° Ø§Ù„Ù…Ø³ØªÙ‡Ø¯Ù ÙÙ‚Ø·Ø› sehingga Ù„Ø§ ÙŠÙ‚ÙˆÙ… Ø§Ù„ÙØ±Ø¹ Ø§Ù„Ø«Ø§Ù†ÙŠ Ø¨Ø¥ØºÙ„Ø§Ù‚ Ø§Ù„ÙØ±Ø¹ Ø§Ù„Ø£ÙˆÙ„ ÙˆØ§Ù„Ø¹ÙƒØ³ØŒ Ù…Ø¹ Ø¶Ù…Ø§Ù† Ø§Ø³ØªØ±Ø¯Ø§Ø¯ Ø§Ù„Ù…Ù†ÙØ° Ø¨Ù†Ø¬Ø§Ø­ Ø¹Ù†Ø¯ Ø¥Ø¹Ø§Ø¯Ø© Ø§Ù„ØªØ´ØºÙŠÙ„.
  3. **Ù…Ù„ÙØ§Øª ØªØ´ØºÙŠÙ„ ÙˆØ§Ø¶Ø­Ø© Ø¨Ø£Ø³Ù…Ø§Ø¡ Ø¹Ø±Ø¨ÙŠØ© ØµØ±ÙŠØ­Ø©:**
     - ÙÙŠ Ø§Ù„Ù…Ø¬Ù„Ø¯ Ø§Ù„Ø±Ø¦ÙŠØ³ÙŠ Ù„Ù„Ù…Ø´Ø±ÙˆØ¹: `ØªØ´ØºÙŠÙ„ Ø§Ù„ÙØ±Ø¹ Ø§Ù„Ø£ÙˆÙ„ (Ø§Ù„Ø±Ø¦ÙŠØ³ÙŠ).bat` Ùˆ `ØªØ´ØºÙŠÙ„ Ø§Ù„ÙØ±Ø¹ Ø§Ù„Ø«Ø§Ù†ÙŠ.bat` (ØªØ¯Ø¹Ù… ØªØ´ØºÙŠÙ„ Ø§Ù„Ù€ EXE Ø§Ù„Ù…Ø¬Ù…Ø¹ ØªÙ„Ù‚Ø§Ø¦ÙŠØ§Ù‹ Ø£Ùˆ Ø¨ÙŠØ¦Ø© Ø§Ù„ØªØ·ÙˆÙŠØ±).
     - ÙÙŠ Ù…Ø¬Ù„Ø¯ `dist-exe`: `ØªØ´ØºÙŠÙ„ Ø§Ù„ÙØ±Ø¹ Ø§Ù„Ø±Ø¦ÙŠØ³ÙŠ.bat` Ùˆ `ØªØ´ØºÙŠÙ„ Ø§Ù„ÙØ±Ø¹ Ø§Ù„Ø«Ø§Ù†ÙŠ.bat` Ùˆ `Start-Branch1.bat` Ùˆ `Start-Branch2.bat`.
     - ØªØ­Ø¯ÙŠØ« Ø³ÙƒØ±Ø¨ØªØ§Øª `scripts/windows/start-gymsystem.bat` Ùˆ `scripts/windows/start-branch2.bat`.

### TASK-100: ÙØªØ­ Ø§Ù„ØªØ·Ø¨ÙŠÙ‚ ÙÙŠ Ø§Ù„Ù…ØªØµÙØ­ Ø§Ù„Ø§ÙØªØ±Ø§Ø¶ÙŠ Ù…Ø¨Ø§Ø´Ø±Ø© ÙˆØ¯Ø¹Ù… Ø§Ù„Ù…ØµØ§Ø¯Ù‚Ø© Ø¨Ø¯ÙˆÙ† ÙƒÙˆÙƒÙŠØ² (Done)
- **Ø§Ù„Ù…Ø·Ù„ÙˆØ¨:**
  1. Ø¥Ù„ØºØ§Ø¡ ÙØªØ­ Ù…Ù„Ù `GymSystem.exe` ÙÙŠ Ù†Ø§ÙØ°Ø© Ù…Ù†ÙØµÙ„Ø© Ø®Ø§ØµØ© Ø¨Ø§Ù„Ù…ØªØµÙØ­ (`--app=...`)ØŒ ÙˆØ¥Ø±Ø¬Ø§Ø¹Ù‡ Ù„ÙØªØ­ ØªØ¨ÙˆÙŠØ¨ Ø¹Ø§Ø¯ÙŠ Ø¯Ø§Ø®Ù„ Ø§Ù„Ù…ØªØµÙØ­ Ø§Ù„Ø§ÙØªØ±Ø§Ø¶ÙŠ Ù„Ù„Ù†Ø¸Ø§Ù… ÙƒÙ…Ø§ ÙƒØ§Ù† ÙÙŠ Ø§Ù„Ø³Ø§Ø¨Ù‚.
  2. Ù…Ù†Ø¹ ØªØ³Ø¬ÙŠÙ„ ÙˆØªØ®Ø²ÙŠÙ† Ù…Ù„ÙØ§Øª ØªØ¹Ø±ÙŠÙ Ø§Ù„Ø§Ø±ØªØ¨Ø§Ø· (Cookies) ÙÙŠ Ø§Ù„Ù…ØªØµÙØ­.
- **Ø§Ù„Ø­Ù„ Ø§Ù„Ø¬Ø°Ø±ÙŠ:**
  1. **ÙØªØ­ Ø§Ù„Ù…ØªØµÙØ­ Ø§Ù„Ø§ÙØªØ±Ø§Ø¶ÙŠ ÙƒØªØ¨ÙˆÙŠØ¨ Ø¹Ø§Ø¯ÙŠ:**
     - ØªØ¹Ø¯ÙŠÙ„ Ø¯Ø§Ù„Ø© `openAppWindow` ÙÙŠ `server/index.ts` Ù„Ø§Ø³ØªØ®Ø¯Ø§Ù… `cmd /c start "" <url>` Ù„ÙØªØ­ Ø§Ù„Ø±Ø§Ø¨Ø· ÙÙŠ Ø§Ù„Ù…ØªØµÙØ­ Ø§Ù„Ø§ÙØªØ±Ø§Ø¶ÙŠ Ù„Ù„Ù†Ø¸Ø§Ù… ÙˆØªØ¨ÙˆÙŠØ¨Ø§ØªÙ‡ Ø§Ù„Ø¹Ø§Ø¯ÙŠØ©ØŒ ÙˆØ­Ø°Ù Ù…Ù†Ø·Ù‚ `--app=...` ÙˆØ§Ù„Ø¨Ø­Ø« Ø¹Ù† Chromium App Mode.
     - ØªØ¹Ø¯ÙŠÙ„ Ø³ÙƒØ±Ø¨Øª `scripts/windows/start-gymsystem.bat` Ù„ÙØªØ­ Ø§Ù„Ù…ØªØµÙØ­ Ø§Ù„Ø§ÙØªØ±Ø§Ø¶ÙŠ Ù…Ø¨Ø§Ø´Ø±Ø©.
  2. **Ø¯Ø¹Ù… Ø§Ù„Ù…ØµØ§Ø¯Ù‚Ø© Ø§Ù„Ù…Ø¹ØªÙ…Ø¯Ø© Ø¹Ù„Ù‰ Ø§Ù„Ù€ Token ÙˆØ¥Ù„ØºØ§Ø¡ ØªØ³Ø¬ÙŠÙ„ Ø§Ù„ÙƒÙˆÙƒÙŠØ² (Cookie-Free Auth):**
     - ØªÙ…ÙƒÙŠÙ† Ø¥Ø±Ø³Ø§Ù„ `token` Ø§Ù„Ø¬Ù„Ø³Ø© Ù…Ø¨Ø§Ø´Ø±Ø© ÙÙŠ ÙƒØ§Ø¦Ù† Ø§Ù„Ø§Ø³ØªØ¬Ø§Ø¨Ø© Ù„Ù…Ø³Ø§Ø±Ø§Øª ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ø¯Ø®ÙˆÙ„ `/api/auth/login` ÙˆØ§Ù„Ø¥Ø¹Ø¯Ø§Ø¯ Ø§Ù„Ø£ÙˆÙ„ÙŠ `/api/auth/setup`.
     - Ø¯Ø¹Ù… ØªÙ…Ø±ÙŠØ± ÙˆØ§Ø³ØªØ®Ø±Ø§Ø¬ Ø§Ù„ØªÙˆÙƒÙ† Ø¹Ø¨Ø± ØªØ±ÙˆÙŠØ³Ø© `Authorization: Bearer <token>` ÙˆØªØ±ÙˆÙŠØ³Ø© `x-session-token`ØŒ ÙˆÙƒØ°Ù„Ùƒ ÙƒÙ…Ø¹Ø§Ù…Ù„ Ø§Ø³ØªØ¹Ù„Ø§Ù… `?token=` Ù„Ø±ÙˆØ§Ø¨Ø· Ø§Ù„ØµÙˆØ± ÙˆØ§Ù„Ø¨Ø§Ø±ÙƒÙˆØ¯ ÙˆØªÙ†Ø²ÙŠÙ„ Ø§Ù„Ù†Ø³Ø® Ø§Ù„Ø§Ø­ØªÙŠØ§Ø·ÙŠØ©.
     - Ø¥Ø±ÙØ§Ù‚ ØªØ±ÙˆÙŠØ³Ø© `x-disable-cookies: 1` ÙÙŠ Ø¹Ù…ÙŠÙ„ Ø§Ù„Ù€ API Ø¨Ø§Ù„ÙˆØ§Ø¬Ù‡Ø©ØŒ ÙˆØªØ®Ø·ÙŠ Ø¥Ø±Ø³Ø§Ù„ ØªØ±ÙˆÙŠØ³Ø© `Set-Cookie` ÙÙŠ Ø§Ù„Ø³ÙŠØ±ÙØ± Ø¹Ù†Ø¯ ÙˆØ¬ÙˆØ¯Ù‡Ø§ Ø£Ùˆ Ø¹Ù†Ø¯ Ø¶Ø¨Ø· Ù…ØªØºÙŠØ± Ø§Ù„Ø¨ÙŠØ¦Ø© `GYMSYSTEM_DISABLE_COOKIES=1`.
     - Ø­ÙØ¸ Ø§Ù„ØªÙˆÙƒÙ† ÙÙŠ Ù…Ø³Ø§Ø­Ø© Ø§Ù„ØªØ®Ø²ÙŠÙ† Ø§Ù„Ø®Ø§ØµØ© Ø¨Ø§Ù„Ù…ØªØµÙØ­ `localStorage` ÙˆØ­Ø°ÙÙ‡ Ø¹Ù†Ø¯ ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ø®Ø±ÙˆØ¬ Ø£Ùˆ Ø§Ù†ØªÙ‡Ø§Ø¡ Ø§Ù„ØµÙ„Ø§Ø­ÙŠØ© Ø¯ÙˆÙ† ØªØ³Ø¬ÙŠÙ„ Ø£ÙŠ ÙƒÙˆÙƒÙŠØ² Ø¹Ù„Ù‰ Ø§Ù„Ù‚Ø±Øµ.

### TASK-099: Ø­Ù„ Ù…Ø´ÙƒÙ„Ø© ØªØ³Ø¬ÙŠÙ„ Ø£Ø¹Ø¶Ø§Ø¡ Ø§Ù„ÙØ±Ø¹ Ø§Ù„Ø±Ø¦ÙŠØ³ÙŠ Ø¨Ø§Ø³Ù… ÙˆØ¨Ø§Ø¯Ø¦Ø© Ø§Ù„ÙØ±Ø¹ Ø§Ù„Ø«Ø§Ù†ÙŠ [B2] (Done)
- **Ø§Ù„Ù…Ø´ÙƒÙ„Ø©:** Ø¥Ø´Ø¹Ø§Ø± Ø§Ù„Ù…Ø§Ù„Ùƒ: Â«Ø£Ù†Ø§ Ø¹Ù…Ù„Øª Ø¹Ø¶Ùˆ Ù…Ù† Ø§Ù„ÙØ±Ø¹ Ø§Ù„Ø§Ø³Ø§Ø³ÙŠ ÙˆØ¨ÙŠØªØ³Ø¬Ù„ ÙƒØ¯Ø§ [B2] Ø§Ù„ÙØ±Ø¹ Ø§Ù„Ø«Ø§Ù†ÙŠÂ».
- **Ø§Ù„Ø³Ø¨Ø¨ Ø§Ù„Ø¬Ø°Ø±ÙŠ:**
  1. Ù‚Ø§Ø¹Ø¯Ø© Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„ÙØ±Ø¹ Ø§Ù„ØªØ§Ø¨Ø¹ (`GymSystem_Branch2`) Ø¨Ø¯Ø£Øª Ø¨Ù‚ÙŠÙ…Ø© Ø§ÙØªØ±Ø§Ø¶ÙŠØ© `branch_id = 'main'` Ø¯Ø§Ø®Ù„ Ø¬Ø¯ÙˆÙ„ `branch_info`. ÙˆØ¹Ù†Ø¯ ØªØ¹Ø¯ÙŠÙ„ Ø¥Ø¹Ø¯Ø§Ø¯Ø§Øª Ø§Ù„ÙØ±Ø¹ Ø§Ù„Ø«Ø§Ù†ÙŠ ÙÙŠ Ø§Ù„ÙˆØ§Ø¬Ù‡Ø©ØŒ Ù„Ù… ÙŠÙƒÙ† ÙŠØªÙ… ØªØ­Ø¯ÙŠØ« `branch_id` ÙˆØ¸Ù„ `'main'`.
  2. Ø£Ø«Ù†Ø§Ø¡ Ø§ØªØµØ§Ù„ Ø§Ù„ÙØ±Ø¹ Ø§Ù„Ø«Ø§Ù†ÙŠ Ø¨Ø§Ù„Ø³ÙŠØ±ÙØ± Ø§Ù„Ø±Ø¦ÙŠØ³ÙŠ (Ø¹Ø¨Ø± ping Ø£Ùˆ push Ø£Ùˆ pull)ØŒ ÙƒØ§Ù† ÙŠØ±Ø³Ù„ `branchId: 'main', branchName: 'Ø§Ù„ÙØ±Ø¹ Ø§Ù„Ø«Ø§Ù†ÙŠ', branchPrefix: 'B2'`.
  3. Ø§Ø³ØªÙ‚Ø¨Ù„ Ø§Ù„Ø³ÙŠØ±ÙØ± Ø§Ù„Ø±Ø¦ÙŠØ³ÙŠ Ù‡Ø°Ø§ Ø§Ù„Ø·Ù„Ø¨ ÙˆÙ†ÙØ° `upsertRegisteredBranch` Ø§Ù„ØªÙŠ Ù‚Ø§Ù…Øª Ø¨Ø¹Ù…Ù„ `UPDATE registered_branches SET branch_name = 'Ø§Ù„ÙØ±Ø¹ Ø§Ù„Ø«Ø§Ù†ÙŠ', branch_prefix = 'B2' WHERE branch_id = 'main'`ØŒ ÙØªÙ…Øª ÙƒØªØ§Ø¨Ø© Ù‡ÙˆÙŠØ© Ø§Ù„ÙØ±Ø¹ Ø§Ù„Ø«Ø§Ù†ÙŠ ÙÙˆÙ‚ Ù‡ÙˆÙŠØ© Ø§Ù„ÙØ±Ø¹ Ø§Ù„Ø±Ø¦ÙŠØ³ÙŠ Ù†ÙØ³Ù‡!
  4. Ù†ØªÙŠØ¬Ø© Ù„Ø°Ù„ÙƒØŒ Ø£ÙŠ Ø¹Ø¶Ùˆ Ø£Ùˆ Ù…Ø¹Ø§Ù…Ù„Ø© ØªÙ†Ø´Ø£ Ø¹Ù„Ù‰ Ø§Ù„ÙØ±Ø¹ Ø§Ù„Ø±Ø¦ÙŠØ³ÙŠ ÙˆØªØ­Ù…Ù„ `branch_id = 'main'` ÙƒØ§Ù†Øª Ø´Ø§Ø±Ø© Ø§Ù„ÙØ±Ø¹ `BranchBadge` ØªØ¨Ø­Ø« Ø¹Ù†Ù‡Ø§ ÙÙŠ `registered_branches` ÙØªØ¬Ø¯Ù‡Ø§ Ù…Ø³Ø¬Ù„Ø© Ø¨Ø§Ø³Ù… `[B2] Ø§Ù„ÙØ±Ø¹ Ø§Ù„Ø«Ø§Ù†ÙŠ`.
- **Ø§Ù„Ø­Ù„ Ø§Ù„Ø¬Ø°Ø±ÙŠ:**
  1. **Ø§Ù„Ø­Ù…Ø§ÙŠØ© Ø§Ù„ØªÙ„Ù‚Ø§Ø¦ÙŠØ© Ù„Ù„ÙØ±Ø¹ Ø§Ù„Ø±Ø¦ÙŠØ³ÙŠ ÙÙŠ `upsertRegisteredBranch`:** Ù…Ù†Ø¹ Ø£ÙŠ ÙØ±Ø¹ ØªØ§Ø¨Ø¹ Ù…Ù† Ø­Ø¬Ø² Ø£Ùˆ Ø§Ù„ÙƒØªØ§Ø¨Ø© ÙÙˆÙ‚ Ù…Ø¹Ø±Ù‘Ù `'main'`. Ø¥Ø°Ø§ Ø£Ø±Ø³Ù„ ÙØ±Ø¹ ØªØ§Ø¨Ø¹ Ù…Ø¹Ø±Ù‘Ù `'main'` ÙŠØªÙ… ØªØ­ÙˆÙŠÙ„Ù‡ ØªÙ„Ù‚Ø§Ø¦ÙŠØ§Ù‹ ÙˆØ¨Ø£Ù…Ø§Ù† Ø¥Ù„Ù‰ Ù…Ø¹Ø±Ù‘ÙÙ‡ Ø§Ù„ÙØ±ÙŠØ¯ Ø§Ù„Ù…Ø³ØªÙ‚Ù„ (`branch-2` Ø£Ùˆ `branch-${prefix}`).
  2. **Ø§Ù„ØªØ¹Ø§ÙÙŠ Ø§Ù„Ø°Ø§ØªÙŠ Ù„Ù„ÙØ±Ø¹ Ø§Ù„ØªØ§Ø¨Ø¹ ÙÙŠ `getBranchConfig` Ùˆ `updateBranchConfig`:** Ø¥Ø°Ø§ ÙƒØ§Ù† Ø¯ÙˆØ± Ø§Ù„ÙØ±Ø¹ `replica` ÙˆÙ…Ø¹Ø±Ù‘ÙÙ‡ Ù„Ø§ ÙŠØ²Ø§Ù„ `'main'`ØŒ ÙŠØªÙ… ØªØµØ­ÙŠØ­Ù‡ ÙÙˆØ±Ø§Ù‹ ÙˆØªÙ„Ù‚Ø§Ø¦ÙŠØ§Ù‹ Ø¥Ù„Ù‰ Ù…Ø¹Ø±Ù‘Ù ÙØ±ÙŠØ¯ ØºÙŠØ± Ø±Ø¦ÙŠØ³ÙŠØŒ ÙˆØªØ­Ø¯ÙŠØ« Ø¬Ù…Ù„ Ø§Ù„Ù€ UPDATE Ù„Ø­ÙØ¸ `nextBranchId`.
  3. **Ø¹Ø²Ù„ Ù‡ÙˆÙŠØ© Ø§Ù„Ø³ÙŠØ±ÙØ± Ø§Ù„Ø±Ø¦ÙŠØ³ÙŠ ÙÙŠ `listRegisteredBranches`:** Ø¶Ù…Ø§Ù† Ø¨Ù‚Ø§Ø¡ Ø³Ø¬Ù„ `'main'` Ø¯Ø§Ø¦Ù…Ø§Ù‹ Ø¨Ø§Ø³Ù… "Ø§Ù„ÙØ±Ø¹ Ø§Ù„Ø±Ø¦ÙŠØ³ÙŠ" ÙˆØ¯ÙˆØ± "primary" ÙˆØ¨Ø§Ø¯Ø¦Ø© "B1".
  4. **Ø¥Ø¹Ø§Ø¯Ø© Ø¥Ø³Ù†Ø§Ø¯ Ø§Ù„Ø³Ø¬Ù„Ø§Øª ÙˆØªØµØ­ÙŠØ­ Ù‚ÙˆØ§Ø¹Ø¯ Ø§Ù„Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„Ø­ÙŠØ©:** Ø¥Ø³Ù†Ø§Ø¯ Ø£ÙŠ Ø£Ø¹Ø¶Ø§Ø¡ ÙŠØ­Ù…Ù„ÙˆÙ† Ø¨Ø§Ø¯Ø¦Ø© `B2-` Ø¥Ù„Ù‰ `branch-2`ØŒ ÙˆØ¥Ø¹Ø§Ø¯Ø© Ø³Ø¬Ù„ `'main'` ÙÙŠ Ø§Ù„ÙØ±Ø¹ Ø§Ù„Ø±Ø¦ÙŠØ³ÙŠ Ù„ÙŠØ¸Ù‡Ø± ÙÙˆØ±Ø§Ù‹ Ø¨Ø§Ù„Ø´Ø§Ø±Ø© Ø§Ù„ØµØ­ÙŠØ­Ø© `[B1] Ø§Ù„ÙØ±Ø¹ Ø§Ù„Ø±Ø¦ÙŠØ³ÙŠ`.

### TASK-098: ØªÙ†Ø¸ÙŠÙ Ù…Ù„ÙØ§Øª Ø§Ù„Ù…Ø´Ø±ÙˆØ¹ ÙˆØªÙˆØ«ÙŠÙ‚ Ø§Ù„Ù‚ÙˆØ§Ø¹Ø¯ Ø§Ù„Ø°Ù‡Ø¨ÙŠØ© Ù„ØªØ³Ù„ÙŠÙ… Ø§Ù„Ù…Ø´Ø±ÙˆØ¹ Ù„Ø£ÙŠ ÙˆÙƒÙŠÙ„ Ø°ÙƒØ§Ø¡ Ø§ØµØ·Ù†Ø§Ø¹ÙŠ (Done)
- **Ø§Ù„Ù…Ø´ÙƒÙ„Ø©:** Ø¹Ù†Ø¯ Ø¥Ø¹Ø¯Ø§Ø¯ Ø§Ù„ÙØ±Ø¹ Ø§Ù„Ø«Ø§Ù†ÙŠØŒ ØªÙ… ØªØ³Ø¬ÙŠÙ„ Ø§Ù„ÙØ±Ø¹ Ø§Ù„Ø±Ø¦ÙŠØ³ÙŠ `main` ÙÙŠ Ø¬Ø¯ÙˆÙ„ `registered_branches` Ø¯Ø§Ø®Ù„ Ù‚Ø§Ø¹Ø¯Ø© Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„ÙØ±Ø¹ Ø§Ù„Ø«Ø§Ù†ÙŠ Ø¨Ø§Ø³Ù… Â«Ø§Ù„ÙØ±Ø¹ Ø§Ù„Ø«Ø§Ù†ÙŠÂ»ØŒ Ù…Ù…Ø§ ØªØ³Ø¨Ø¨ ÙÙŠ Ø¸Ù‡ÙˆØ± ÙƒÙ„ Ø§Ù„Ø³Ø¬Ù„Ø§Øª Ø§Ù„Ù‚Ø§Ø¯Ù…Ø© Ù…Ù† Ø§Ù„Ø±Ø¦ÙŠØ³ÙŠ ÙƒØ£Ù†Ù‡Ø§ ØªØ§Ø¨Ø¹Ø© Ù„Ù„ÙØ±Ø¹ Ø§Ù„Ø«Ø§Ù†ÙŠ.
- **Ø§Ù„Ø­Ù„:**
  1. ØªØµØ­ÙŠØ­ Ù‚Ø§Ø¹Ø¯Ø© Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„ÙØ±Ø¹ Ø§Ù„Ø«Ø§Ù†ÙŠ Ù…Ø­Ù„ÙŠØ§Ù‹ Ù„ØªØ³Ø¬ÙŠÙ„ `main` Ø¨Ø§Ø³Ù… Â«Ø§Ù„ÙØ±Ø¹ Ø§Ù„Ø±Ø¦ÙŠØ³ÙŠÂ» ÙˆØ¯ÙˆØ± `primary` ÙˆØ¨Ø§Ø¯Ø¦Ø© `B1`.
  2. Ø¥Ø¶Ø§ÙØ© Ø¢Ù„ÙŠØ© ØªØ¹Ø§ÙÙ ÙˆØ­Ù…Ø§ÙŠØ© Ø°Ø§ØªÙŠØ© (Auto-Healing) ÙÙŠ `sync.service.ts`:
     - ÙÙŠ `listRegisteredBranches`: Ø­Ù…Ø§ÙŠØ© ØªÙ„Ù‚Ø§Ø¦ÙŠØ© ØªÙ…Ù†Ø¹ ØªØ·Ø§Ø¨Ù‚ Ø§Ø³Ù… Ø§Ù„Ø³ÙŠØ±ÙØ± Ø§Ù„Ø±Ø¦ÙŠØ³ÙŠ Ù…Ø¹ Ø§Ø³Ù… Ø§Ù„ÙØ±Ø¹ Ø§Ù„ØªØ§Ø¨Ø¹.
     - ÙÙŠ `perFormsyncCycle`: ØªØ­Ø¯ÙŠØ« Ø§Ø³Ù… ÙˆØ¨Ø§Ø¯Ø¦Ø© Ø§Ù„Ø³ÙŠØ±ÙØ± Ø§Ù„Ø±Ø¦ÙŠØ³ÙŠ Ø¢Ù„ÙŠØ§Ù‹ ÙÙˆØ± ÙˆØ±ÙˆØ¯ Ø¨ÙŠØ§Ù†Ø§ØªÙ‡ Ù…Ù† Ø§Ù„Ù€ Pull.
     - ÙÙŠ `updateBranchConfig`: Ø­Ù…Ø§ÙŠØ© Ø³Ø¬Ù„ `main` Ø¹Ù†Ø¯ Ø¶Ø¨Ø· Ø¥Ø¹Ø¯Ø§Ø¯Ø§Øª ÙØ±Ø¹ ØªØ§Ø¨Ø¹ Ø¬Ø¯ÙŠØ¯.

### TASK-096: Ø¨Ø§Ø¯Ø¦Ø© Ø§Ù„ÙØ±Ø¹ Ù„Ø£ÙƒÙˆØ§Ø¯ Ø§Ù„Ù…Ø´ØªØ±ÙƒÙŠÙ† ÙˆØªØªØ¨Ø¹ Ù…ØµØ¯Ø± Ø§Ù„Ø¹Ù…Ù„ÙŠØ§Øª Ø­Ø³Ø¨ Ø§Ù„ÙØ±Ø¹ (Done â€” Migration v41)
- **Ø§Ù„Ù…Ø·Ù„ÙˆØ¨:** Ø¨Ø¯Ø¡ Ø£Ø±Ù‚Ø§Ù… Ø§Ù„Ø¹Ø¶ÙˆÙŠØ© Ø¨Ø¨Ø§Ø¯Ø¦Ø© ÙƒÙˆØ¯ Ø§Ù„ÙØ±Ø¹ (`B1-MEM-000001` Ù„Ù„Ø±Ø¦ÙŠØ³ÙŠØŒ Ùˆ `B2-MEM-000001` Ù„Ù„ÙØ±Ø¹ Ø§Ù„Ø«Ø§Ù†ÙŠ) ÙˆØªØªØ¨Ø¹ Ù…ØµØ¯Ø± Ø£ÙŠ Ø¹Ù…Ù„ÙŠØ© ÙˆÙ…Ø¹Ø±ÙØ© Ø§Ù„ÙØ±Ø¹ Ø§Ù„Ø°ÙŠ ØªÙ…Øª ÙÙŠÙ‡.
- **Ø§Ù„Ø­Ù„:**
  1. Ø¥Ù†Ø´Ø§Ø¡ ÙˆØ­Ø¯Ø© Ù…Ø³Ø§Ø¹Ø¯Ø© `src/core/branch.ts` Ø¨Ø¯Ø§Ù„ØªÙŠ `getLocalBranchId(db)` Ùˆ `getLocalBranchPrefix(db)`.
  2. Ø¥Ø¶Ø§ÙØ© ØªØ±Ù‚ÙŠØ© Ù‚Ø§Ø¹Ø¯Ø© Ø§Ù„Ø¨ÙŠØ§Ù†Ø§Øª `migration v41` Ù„Ø¥Ø¶Ø§ÙØ© Ø¹Ù…ÙˆØ¯ `branch_id` Ù…ÙÙ‡Ø±Ø³Ø§Ù‹ Ù„Ø¬Ø¯ÙˆÙ„ `store_sales`.
  3. ØªÙˆÙ„ÙŠØ¯ ÙƒÙˆØ¯ Ø§Ù„Ù…Ø´ØªØ±Ùƒ Ø§Ù„Ø¬Ø¯ÙŠØ¯ Ø¨ØªÙ†Ø³ÙŠÙ‚ `{prefix}-MEM-{seq}` ÙˆØ­ÙØ¸ `branch_id` ØµØ±Ø§Ø­Ø© Ø¹Ù†Ø¯ Ø§Ù„Ø¥Ù†Ø´Ø§Ø¡.
  4. Ø­ÙØ¸ `branch_id` ØµØ±Ø§Ø­Ø© ÙÙŠ Ø¬Ù…Ù„ `INSERT` Ù„ÙƒÙ„ Ù…Ù†: Ø§Ù„Ø§Ø´ØªØ±Ø§ÙƒØ§Øª (`member_subscriptions`)ØŒ Ø§Ù„Ù…Ø¯ÙÙˆØ¹Ø§Øª (`payments`)ØŒ Ø§Ù„Ø­Ø¶ÙˆØ± (`attendance`)ØŒ Ø§Ù„Ù…ØµØ±ÙˆÙØ§Øª (`expenses`)ØŒ ÙˆÙ…Ø¨ÙŠØ¹Ø§Øª Ø§Ù„Ù…ØªØ¬Ø± (`store_sales`).
  5. Ø¥Ù†Ø´Ø§Ø¡ Ø§Ù„Ù…ÙƒÙˆÙ† Ø§Ù„Ù…ÙˆØ­Ø¯ `BranchBadge` ÙˆØ¥Ø¶Ø§ÙØªÙ‡ ÙÙŠ Ø¬Ø¯Ø§ÙˆÙ„ Ø§Ù„Ù…Ø´ØªØ±ÙƒÙŠÙ†ØŒ Ø§Ù„Ø§Ø´ØªØ±Ø§ÙƒØ§ØªØŒ Ø§Ù„Ù…Ø¯ÙÙˆØ¹Ø§ØªØŒ Ø´Ø§Ø´Ø© Ø§Ù„Ø§Ø³ØªÙ‚Ø¨Ø§Ù„ ÙˆØ§Ù„Ø­Ø¶ÙˆØ±ØŒ Ø§Ù„Ù…ØµØ±ÙˆÙØ§ØªØŒ ÙˆØ§Ù„Ù…ØªØ¬Ø±.

### TASK-095: Ø­Ù…Ø§ÙŠØ© Ù…ÙØ§ØªÙŠØ­ Ø§Ù„Ø±Ø¨Ø· Ø§Ù„Ø®Ø§Ø±Ø¬ÙŠØ© Ø£Ø«Ù†Ø§Ø¡ Ø§Ù„Ù…Ø²Ø§Ù…Ù†Ø© Ù„Ù…Ù†Ø¹ Ø®Ø·Ø£ FOREIGN KEY constraint failed (Done)
- ØªØ£Ù…ÙŠÙ† ÙƒØ§ÙØ© Ø¯ÙˆØ§Ù„ Ø§Ù„Ø§Ø³ØªÙ‚Ø¨Ø§Ù„ ÙˆØ§Ù„Ù…Ø²Ø§Ù…Ù†Ø© ÙÙŠ `sync.service.ts` Ø¹Ø¨Ø± Ù…Ø¹Ø§Ù„Ø¬Ø§Øª ÙˆÙ‚Ø§Ø¦ÙŠØ© Ù„Ù„Ù…ÙØ§ØªÙŠØ­ Ø§Ù„Ø®Ø§Ø±Ø¬ÙŠØ© (`resolveLocalUserId`, `resolveLocalRequiredUserId`, `resolveLocalFileId`, `resolveLocalCardId`, `resolveLocalSubscriptionId`) Ù„Ø¶Ù…Ø§Ù† Ø§Ø³ØªÙ‚Ø±Ø§Ø± ÙˆÙ†Ø¬Ø§Ø­ Ø§Ù„Ù…Ø²Ø§Ù…Ù†Ø© Ø¨ÙŠÙ† Ø§Ù„ÙØ±ÙˆØ¹ Ø¨Ù†Ø³Ø¨Ø© 100%.

### TASK-094: ØªØµØ­ÙŠØ­ Ø³Ø±Ø¹Ø© Ø§Ø³ØªØ´Ø¹Ø§Ø± Ø§Ù†Ù‚Ø·Ø§Ø¹ Ø§Ù„ÙØ±Ø¹ Ø§Ù„ØªØ§Ø¨Ø¹ ÙˆØ§Ù„ØªØ­Ø¯ÙŠØ« Ø§Ù„ØªÙ„Ù‚Ø§Ø¦ÙŠ Ù„Ù„ÙˆØ§Ø¬Ù‡Ø© (Done)
- ØªÙ‚Ù„ÙŠØµ Ù…Ù‡Ù„Ø© Ø§Ø¹ØªØ¨Ø§Ø± Ø§Ù„ÙØ±Ø¹ Ø§Ù„ØªØ§Ø¨Ø¹ Ø£ÙˆÙÙ„Ø§ÙŠÙ† Ø¥Ù„Ù‰ 60 Ø«Ø§Ù†ÙŠØ© ÙÙŠ `sync.service.ts`.
- Ø¥Ø¶Ø§ÙØ© Ù…Ø¤Ù‚Øª ØªØ­Ø¯ÙŠØ« Ø¢Ù„ÙŠ ÙƒÙ„ 8 Ø«ÙˆØ§Ù†Ù ÙÙŠ Ø¨Ø·Ø§Ù‚Ø© Ø§Ù„ÙØ±ÙˆØ¹ Ø§Ù„ØªØ§Ø¨Ø¹Ø© Ù„Ø´Ø§Ø´Ø© Ø§Ù„Ø¥Ø¹Ø¯Ø§Ø¯Ø§Øª ÙˆØ²Ø± ØªØ­Ø¯ÙŠØ« ÙÙˆØ±ÙŠ Ù…Ø¨Ø§Ø´Ø± ÙÙŠ ØªØ±ÙˆÙŠØ³Ø© Ø§Ù„Ø¨Ø·Ø§Ù‚Ø©.
- ØªØ¹ÙŠÙŠÙ† Ø´Ø§Ø±Ø© Ù…Ù…ÙŠØ²Ø© Â«Ø§Ù„Ø³ÙŠØ±ÙØ± Ø§Ù„Ø±Ø¦ÙŠØ³ÙŠ Ù†Ø´Ø·Â» Ù„Ù„ÙØ±Ø¹ Ø§Ù„Ø±Ø¦ÙŠØ³ÙŠ ÙˆØªÙ‚Ù„ÙŠØµ Ø¯ÙˆØ±Ø© ØªØ­Ø¯ÙŠØ« Ø§Ù„Ù‡ÙŠØ¯Ø± Ø¥Ù„Ù‰ 10 Ø«ÙˆØ§Ù†Ù.

---

## 3. Multi-Branch Architecture Reference

| Branch Role | Default Port | Data Directory | Default Branch ID | Default Prefix |
| --- | --- | --- | --- | --- |
| **Primary (Ø§Ù„Ø±Ø¦ÙŠØ³ÙŠ)** | `8890` | `%LOCALAPPDATA%\GymSystem` | `main` | `B1` |
| **Replica (Ø§Ù„ÙØ±Ø¹ Ø§Ù„Ø«Ø§Ù†ÙŠ)** | `8895` | `%LOCALAPPDATA%\GymSystem_Branch2` | `branch-2` | `B2` |

- **Ø§Ù„Ø§ØªØµØ§Ù„ ÙˆØ§Ù„Ø±Ø¨Ø·:**
  - Ù…Ø­Ù„ÙŠØ§Ù‹ / Ø¹Ø¨Ø± Ø§Ù„Ø´Ø¨ÙƒØ© Ø§Ù„Ø³Ù„ÙƒÙŠØ©: `http://<LAN_IP>:8890`
  - Ø¹Ø¨Ø± Tailscale VPN: `http://<Tailscale_IP>:8890`
  - Ø¹Ø¨Ø± Ø¥Ù†ØªØ±Ù†Øª Ø¹Ø§Ù…: Ù†ÙÙ‚ Cloudflare Ø§Ù„Ù…Ø®ØµØµ (Named Tunnel) Ø¨Ù†Ù‚Ø±Ø© Ø²Ø± ÙˆØ§Ø­Ø¯Ø© Ø£Ùˆ Ø§Ù„ØªÙˆÙƒÙ† Ø§Ù„Ù…Ø®ØµØµ (`*.trycloudflare.com` Ø£Ùˆ Ø¯ÙˆÙ…ÙŠÙ† Ø®Ø§Øµ).
- **Ø§Ù„Ø¬Ù„Ø³Ø§Øª ÙˆØ§Ù„ÙƒÙˆÙƒÙŠØ²:** Ù…Ø¹Ø²ÙˆÙ„Ø© Ø­Ø³Ø¨ Ø§Ù„Ù…Ù†ÙØ° (`gymsystem_session` Ù„Ù„Ù…Ù†ÙØ° 8890 Ùˆ `gymsystem_session_<port>` Ù„ØºÙŠØ±Ù‡) Ù„Ù…Ù†Ø¹ ØªØ¶Ø§Ø±Ø¨ Ø§Ù„Ø¬Ù„Ø³Ø§Øª Ø¹Ù†Ø¯ ØªØ´ØºÙŠÙ„ Ø£ÙƒØ«Ø± Ù…Ù† ÙØ±Ø¹ Ø¹Ù„Ù‰ Ù†ÙØ³ Ø§Ù„Ø¬Ù‡Ø§Ø².

---

## 4. Verification & Validation Commands

All commands verified passing on Windows:
```bash
npm run typecheck         # Client TypeScript check (0 errors)
npm run typecheck:server  # Server TypeScript check (0 errors)
npm test                  # Vitest suite (1,152 tests passing across 105 files, 100% green)
npm run build             # Full client (vite) + server (esbuild) build
npm run build:exe         # Packaged desktop EXE (dist-exe/GymGate.exe)
npm run sync:docs         # Value-level documentation auto-sync
npm run build:fonts       # Regenerate static Cairo PDF fonts (needs Python+fontTools)
node scripts/pdf-e2e.mjs  # E2E: PDF receipt against the built server bundle
node scripts/pdf-exe-e2e.mjs # E2E: PDF receipt against the packaged GymGate.exe
```

---

## 5. Next Recommended Step / Open Followups

- **حالة 2026-11-13 (TASK-296 مكتمل):** التدقيق الشامل QA مكتمل بكل المراحل الخضراء (API/Sync 51/51، UI E2E 11/11، أداء 11/11 على بيانات 5 آلاف عضو) وجميع بروتوكولات التحقق ناجحة (1,152/1,152 اختباراً، typecheck نظيف، sync:docs بلا انحراف، build:exe محدّث). خطوات متابعة مقترحة عند طلب المالك: (1) استبدال fallback `gym-sec-default` الميت في `sync.service.ts` بسر عشوائي، (2) تحسين تعافي الواجهة بعد فشل الإقلاع في الأوفلاين بإعادة تهيئة تلقائية بدلاً من `reload()` يدوي، (3) دمج منصات QA الثلاث في سير عمل دوري (`tests/api-and-sync.test.mjs` + `scripts/qa-ui-e2e.mjs` + `scripts/qa-perf.mjs`). التزام الملفات الجديدة غير مرفوع لـ Git — الرفع يحتاج موافقة المالك.

- **Ø¨ÙˆØ§Ø¨Ø© Ø§Ù„ÙˆØ§ØªØ³Ø§Ø¨ â€” ØºÙŠØ± Ù…Ø­Ø³ÙˆÙ…Ø©ØŒ Ø±Ø§Ø¬Ø¹Ù‡Ø§ Ù‚Ø¨Ù„ Ø£ÙŠ Ø¹Ù…Ù„ Ø¹Ù„ÙŠÙ‡Ø§:** ÙƒØ§Ù† Ù‡Ù†Ø§Ùƒ Ø§Ø¯Ø¹Ø§Ø¡ Ø¨Ø£Ù† Ù…ØªØµÙØ­ Ø§Ù„Ø¨ÙˆØ§Ø¨Ø© ÙŠÙØªØ­ `about:blank` ÙˆØ£Ù† Ø§Ù„Ø³Ø¨Ø¨ Ù‡Ùˆ `resolveBrowserPath()`. **Ù‡Ø°Ø§ Ø§Ù„Ø§Ø¯Ø¹Ø§Ø¡ ØºÙŠØ± ØµØ­ÙŠØ­** â€” Ø¨Ø§Ù„ØªØ­Ù‚Ù‚ Ù…Ù† Git ØªØ¨ÙŠÙ‘Ù† Ø£Ù† `whatsapp-gateway/wa-session.js` ÙÙŠ `HEAD` (commit `49b2361`) **Ù„Ø§ ÙŠØ­ÙˆÙŠ** throw Ø§Ù„Ø®Ø·Ø£ `no compatible browser installed` Ø£ØµÙ„Ø§Ù‹ØŒ ÙˆØ£Ù† `executablePath` ÙÙŠÙ‡ **Ù…Ø´Ø±ÙˆØ·** Ø£ØµÙ„Ø§Ù‹ (`if (executablePath) puppeteerOptions.executablePath = â€¦`). ÙƒÙ…Ø§ Ø£Ù† Edge Ù…Ø«Ø¨Ù‘Øª ÙØ¹Ù„Ø§Ù‹ Ø¹Ù„Ù‰ `C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe`.
  - Ø§Ù„Ø£Ø®Ø·Ø§Ø¡ Ø§Ù„Ø­Ù‚ÙŠÙ‚ÙŠØ© Ø§Ù„Ù…ÙˆØ¬ÙˆØ¯Ø© ÙÙŠ `%LOCALAPPDATA%\GymSystem\Logs\whatsapp-gateway.log` (Ø¨ØªÙˆÙ‚ÙŠØª 2026-09-24 Ù…Ù† 00:39 Ø¥Ù„Ù‰ 01:06) Ù‡ÙŠ: `Failed to launch the browser process: Code: 0` Ùˆ `The browser is already running for â€¦\WhatAppGateway\wpp-profile` â€” Ø£ÙŠ **ØªØ¹Ø§Ø±Ø¶ ÙÙŠ Ù‚ÙÙ„ Ù…Ù„Ù profile Ø§Ù„Ø®Ø§Øµ Ø¨Ù€ Chromium**ØŒ ÙˆÙ„ÙŠØ³ ØºÙŠØ§Ø¨ Ù…ØªØµÙØ­.
  - **Ù„Ù… ÙŠØªÙ… Ø§Ù„ØªØ­Ù‚Ù‚ Ù…Ù† Ø£ÙŠ Ø¥ØµÙ„Ø§Ø­ Ø¨Ø¹Ø¯ commit `49b2361`** â€” Ø§Ù„Ø³Ø¬Ù„Ø§Øª Ø§Ù„Ù…Ø°ÙƒÙˆØ±Ø© Ø£Ù‚Ø¯Ù… Ù…Ù† ÙˆÙ‚Øª Ø§Ù„Ø¥ØµÙ„Ø§Ø­. Ø§Ù„Ø®Ø·ÙˆØ§Øª Ø§Ù„Ù…Ù‚ØªØ±Ø­Ø©: (1) Ø­Ø°Ù Ù…Ø¬Ù„Ø¯ `%LOCALAPPDATA%\GymSystem\WhatAppGateway\wpp-profile`ØŒ (2) Ø§Ù„ØªØ£ÙƒØ¯ Ù…Ù† Ø¹Ø¯Ù… ÙˆØ¬ÙˆØ¯ Ø¹Ù…Ù„ÙŠØ© `msedge` Ø¹Ø§Ù„Ù‚Ø© Ø¹Ù„Ù‰ Ù†ÙØ³ Ø§Ù„Ù€ profileØŒ (3) ØªØ´ØºÙŠÙ„ `/pair` ÙˆÙ…Ø±Ø§Ù‚Ø¨Ø© Ø§Ù„Ø³Ø¬Ù„.
  - ØªØ­Ø°ÙŠØ± Ù…Ù†Ù‡Ø¬ÙŠ: ÙÙŠ Ù‡Ø°Ù‡ Ø§Ù„Ø¬Ù„Ø³Ø© ÙƒØ§Ù†Øª Ø£Ø¯Ø§Ø© Ø§Ù„Ù‚Ø±Ø§Ø¡Ø© ØªØ¹ÙŠØ¯ Ù…Ø­ØªÙˆÙ‰ **Ù‚Ø¯ÙŠÙ…Ø§Ù‹ ÙˆÙ…Ø¶Ù„Ù„Ø§Ù‹** Ù„Ù…Ù„ÙØ§Øª ÙƒØ§Ù†Øª Ù…Ø¹Ø¯ÙŽÙ‘Ù„Ø© Ø¨Ø§Ù„ÙØ¹Ù„ ÙÙŠ `HEAD`. **Git Ù‡Ùˆ Ø§Ù„Ù…ØµØ¯Ø± Ø§Ù„ÙˆØ­ÙŠØ¯ Ø§Ù„Ù…ÙˆØ«ÙˆÙ‚** Ù„Ù„ØªØ­Ù‚Ù‚ Ù…Ù† Ø­Ø§Ù„Ø© Ø£ÙŠ Ù…Ù„Ù.
- Ø§Ù„ÙƒØ´Ùƒ Ø§Ù„ØªÙ„Ù‚Ø§Ø¦ÙŠ (TASK-102 + TASK-103) Ù…ÙƒØªÙ…Ù„ ÙˆÙ…Ø³ØªÙ‚Ø±ØŒ ÙˆÙŠØ¹Ù…Ù„ Ù…Ø¹ ÙƒÙ„ Ù…Ù† Ø§Ù„ÙƒØ§Ù…ÙŠØ±Ø§ ÙˆÙ‚Ø§Ø±Ø¦ Ø§Ù„Ø¨Ø§Ø±ÙƒÙˆØ¯ Ø§Ù„ÙÙŠØ²ÙŠØ§Ø¦ÙŠ Ø­ØªÙ‰ Ø¹Ù†Ø¯ Ø¶Ø¨Ø· Windows Ø¹Ù„Ù‰ Ø§Ù„Ù„ØºØ© Ø§Ù„Ø¹Ø±Ø¨ÙŠØ©.
- Multi-branch synchronization and branch tracking is fully stable.
- All 1,152 unit & integration tests pass across 105 suites (100% green) and the production desktop executable `dist-exe/GymGate.exe` is fresh (rebuilt 2026-11-13 after TASK-296).
- If the owner requests new features (e.g. thermal receipt printer integration, specialized barcode printing, or advanced multi-branch financial aggregations), proceed following the conventions in `AGENTS.md`.



- **ملاحظة تنسيق (2026-09-29):** بعد مراجعة المستخدم للتنسيق، اتصلح ترتيب الإيصال: كل المبالغ بقت على عمود واحد محاذاة لليمين مع كلمة جنيه على يمين كل رقم (الترتيب العربي الصحيح: الرقم ثم الوحدة). السبب الجذري كان ان measureText كان بيقدّر العرض تقدير غلط، فكان بيتداخل مع النص؛ دلوقتي بيقيس بـ PDFKit نفسه (measureText(value, { doc })). صُمم عمود الأرقام (digitColumn) ثابت لكل السطور عشان الأرقام تفضل على حافة واحدة.
