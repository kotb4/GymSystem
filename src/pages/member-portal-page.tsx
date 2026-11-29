import { useEffect, useState, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import QRCode from "qrcode";
import {
  Users,
  Calendar,
  RefreshCw,
  Scale,
  CheckCircle2,
  Clock,
  MapPin,
  Phone,
  AlertTriangle,
  Moon,
  ShieldCheck,
  Copy,
  Download,
  QrCode,
  Smartphone,
  User,
  Zap,
  Dumbbell,
} from "lucide-react";
import {
  api,
  type MemberPortalProfile,
  setStoredServerUrl,
} from "@/api";
import { formatMinor } from "@/core/money";
import { Modal } from "@/components/ui/modal";
import { cn } from "@/utils/cn";

interface CachedPass {
  fullName: string;
  memberCode: string;
  planName?: string;
  qrDataUrl?: string;
  gymName?: string;
  cachedAt: string;
}

function extractUrlParam(name: string): string {
  if (typeof window === "undefined") return "";

  // 1. From window.location.search (?token=...)
  const fromSearch = new URLSearchParams(window.location.search).get(name);
  if (fromSearch) return fromSearch.trim();

  // 2. From window.location.hash (#/portal?token=... or #/?token=...)
  const hash = window.location.hash || "";
  const qIndex = hash.indexOf("?");
  if (qIndex !== -1) {
    const fromHash = new URLSearchParams(hash.slice(qIndex)).get(name);
    if (fromHash) return fromHash.trim();
  }

  return "";
}

export function MemberPortalPage() {
  const [searchParams] = useSearchParams();
  const tokenParam = extractUrlParam("token") || searchParams.get("token") || "";
  const serverParam = extractUrlParam("server") || searchParams.get("server") || "";

  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<MemberPortalProfile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isServerClosed, setIsServerClosed] = useState(false);
  const [cachedPass, setCachedPass] = useState<CachedPass | null>(null);

  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [refreshingOccupancy, setRefreshingOccupancy] = useState(false);
  const [occupancyTimestamp, setOccupancyTimestamp] = useState<string>("");
  const [copiedLink, setCopiedLink] = useState(false);

  const [showPwaModal, setShowPwaModal] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isPwaInstalled, setIsPwaInstalled] = useState(false);

  useEffect(() => {
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    if (typeof window !== "undefined" && window.matchMedia("(display-mode: standalone)").matches) {
      setIsPwaInstalled(true);
    }
    return () => window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      try {
        deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;
        if (outcome === "accepted") {
          setIsPwaInstalled(true);
        }
        setDeferredPrompt(null);
      } catch {
        setShowPwaModal(true);
      }
    } else {
      setShowPwaModal(true);
    }
  };

  const downloadQrImage = () => {
    const src = qrDataUrl || cachedPass?.qrDataUrl;
    if (!src) return;
    const link = document.createElement("a");
    link.href = src;
    link.download = `GymGate_Pass_${profile?.member.memberCode || cachedPass?.memberCode || "card"}.png`;
    link.click();
  };

  const copyProfileLink = () => {
    void navigator.clipboard.writeText(window.location.href);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  // Load cached offline pass from sessionStorage if available in current tab session
  useEffect(() => {
    try {
      const raw = typeof window !== "undefined" ? sessionStorage.getItem("gymgate_cached_pass") : null;
      if (raw) {
        setCachedPass(JSON.parse(raw));
      }
    } catch {
      // ignore
    }
  }, []);

  // Save server URL if passed in query param
  useEffect(() => {
    if (serverParam && serverParam.trim()) {
      setStoredServerUrl(serverParam.trim());
    }
  }, [serverParam]);

  const loadProfile = useCallback(
    async (token: string) => {
      if (!token || !token.trim()) {
        setLoading(false);
        return;
      }
      setLoading(true);
      setError(null);
      setIsServerClosed(false);
      try {
        const res = await api.memberPortal.getProfile({ token: token.trim() });
        setProfile(res);
        setIsServerClosed(false);

        // Store token in sessionStorage for this tab session only
        if (typeof window !== "undefined") {
          sessionStorage.setItem("gymgate_member_token", token.trim());
          if (res.member.memberCode) {
            sessionStorage.setItem("gymgate_client_code", res.member.memberCode);
          }
        }

        // Generate high-contrast clean QR Code for reception attendance scanner
        let generatedQr = "";
        try {
          generatedQr = await QRCode.toDataURL(res.member.memberCode, {
            width: 360,
            margin: 2,
            errorCorrectionLevel: "M",
            color: { dark: "#06080D", light: "#ffffff" },
          });
          setQrDataUrl(generatedQr);
        } catch (err) {
          console.error("QR generation failed", err);
        }

        // Cache offline pass
        try {
          const passData: CachedPass = {
            fullName: res.member.fullName,
            memberCode: res.member.memberCode,
            planName: res.subscription?.planName,
            qrDataUrl: generatedQr || undefined,
            gymName: res.gymInfo?.name,
            cachedAt: new Date().toLocaleDateString("ar-EG"),
          };
          if (typeof window !== "undefined") {
            sessionStorage.setItem("gymgate_cached_pass", JSON.stringify(passData));
          }
          setCachedPass(passData);
        } catch {
          // ignore cache error
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err || "");
        console.warn("Profile load error:", msg);

        // Detect if server is offline or unreachable (gym closed / server down)
        const isOffline =
          msg.includes("boot.failed") ||
          msg.includes("Failed to fetch") ||
          msg.includes("NetworkError") ||
          msg.includes("timeout") ||
          msg.includes("ECONNREFUSED") ||
          msg.includes("502") ||
          msg.includes("503");

        if (isOffline) {
          setIsServerClosed(true);
        } else if (msg.includes("portalInvalidToken") || msg.includes("portalTokenRequired")) {
          setError("رابط البروفايل غير صالح أو منتهي الصلاحية. يرجى مراجعة إدارة الجيم.");
        } else if (msg.includes("notFound") || msg.includes("not found")) {
          setError("لم يتم العثور على العضوية المرتبطة بهذا الرابط.");
        } else {
          setError("تعذر فتح ملف العضوية عبر هذا الرابط.");
        }
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  const handleExit = () => {
    if (typeof window !== "undefined") {
      sessionStorage.removeItem("gymgate_member_token");
      sessionStorage.removeItem("gymgate_client_code");
      sessionStorage.removeItem("gymgate_cached_pass");
    }
    setProfile(null);
    setQrDataUrl("");
    setCachedPass(null);
    setError(null);
  };

  // Initial Boot: check URL token or stored session token
  useEffect(() => {
    const savedToken = typeof window !== "undefined" ? sessionStorage.getItem("gymgate_member_token") : "";
    const effectiveToken = tokenParam || savedToken || "";

    if (effectiveToken) {
      void loadProfile(effectiveToken);
    } else {
      setLoading(false);
    }
  }, [tokenParam, loadProfile]);

  const handleRefreshOccupancy = async () => {
    if (refreshingOccupancy) return;
    setRefreshingOccupancy(true);
    try {
      const res = await api.memberPortal.getLiveOccupancy();
      if (profile) {
        setProfile({ ...profile, liveOccupancyNow: res.occupancyNow });
      }
      setOccupancyTimestamp(res.updatedAt);
    } catch (e) {
      console.error("Live occupancy refresh failed", e);
    } finally {
      setRefreshingOccupancy(false);
    }
  };

  const occupancyCount = profile?.liveOccupancyNow ?? 0;
  const occupancyState =
    occupancyCount <= 5
      ? { text: "الصالة هادئة ومثالية للتمرين", badge: "هادئ", color: "text-emerald-400 border-emerald-500/30 bg-emerald-500/10" }
      : occupancyCount <= 20
        ? { text: "حركة ونشاط معتدل بالصالة", badge: "معتدل", color: "text-primary border-primary/30 bg-primary/10" }
        : { text: "وقت ذروة الحضور بالصالة", badge: "ذروة", color: "text-amber-400 border-amber-500/30 bg-amber-500/10" };

  return (
    <div className="min-h-dvh overflow-x-hidden bg-base text-slate-100 flex flex-col font-sans selection:bg-primary selection:text-white" dir="rtl">
      {/* Top Banner / Gym Branding Header */}
      <header className="border-b border-line bg-surface/90 backdrop-blur sticky top-0 z-30 px-4 py-3">
        <div className="max-w-xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-xl bg-panel border border-line p-1.5 flex items-center justify-center">
              <img
                src="/branding/kotb-k-icon.png"
                alt="KOTB"
                className="size-full object-contain"
              />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-extrabold text-white">
                  {profile?.gymInfo.name || cachedPass?.gymName || "GymGate Pass"}
                </h1>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                  GymGate
                </span>
              </div>
              <p className="text-[11px] text-subtle">
                البوابة الرقمية وبروفايل العضو •{" "}
                <span className="text-primary font-medium">Powered by KOTB Digital Solutions</span>
              </p>
            </div>
          </div>
          {profile && (
            <button
              type="button"
              onClick={handleExit}
              className="flex items-center gap-1.5 text-xs text-rose-400 hover:text-white bg-rose-500/10 hover:bg-rose-500/20 px-3 py-1.5 rounded-xl border border-rose-500/20 transition font-bold"
              title="إنهاء الجلسة والخروج"
            >
              <span>خروج</span>
            </button>
          )}
        </div>
      </header>

      <main className="flex-1 max-w-xl w-full mx-auto p-4 space-y-4">
        {/* Loading Spinner */}
        {loading && (
          <div className="py-20 text-center space-y-3">
            <RefreshCw className="size-8 text-primary animate-spin mx-auto" />
            <p className="text-sm text-subtle">جارٍ تجهيز ملف العضو وحالة الصالة اللحظية...</p>
          </div>
        )}

        {/* ------------------------------------------------------------------ */}
        {/* SCENARIO A: GYM CLOSED / SERVER OFFLINE SCREEN                      */}
        {/* ------------------------------------------------------------------ */}
        {!loading && isServerClosed && (
          <div className="py-6 space-y-5">
            <div className="relative overflow-hidden rounded-2xl border border-amber-500/30 bg-panel p-6 text-center space-y-3">
              <div className="size-14 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center mx-auto text-amber-400">
                <Moon className="size-7" />
              </div>

              <h2 className="text-lg font-bold text-white">
                الصالة الرياضية مغلقة حالياً أو السيرفر غير متصل
              </h2>

              <p className="text-xs text-slate-300 leading-relaxed max-w-sm mx-auto">
                جهاز استقبال الجيم غير متصل بالإنترنت حالياً أو أن الصالة في فترة الإغلاق. سنكون سعداء باستقبالك في مواعيد العمل القادمة!
              </p>

              <div className="pt-2 flex justify-center">
                <button
                  type="button"
                  onClick={() => {
                    const savedToken = typeof window !== "undefined" ? sessionStorage.getItem("gymgate_member_token") || "" : "";
                    void loadProfile(savedToken);
                  }}
                  className="inline-flex items-center gap-2 bg-primary hover:bg-primary-hover text-white font-bold px-5 py-2.5 rounded-xl text-xs border border-primary/30 transition"
                >
                  <RefreshCw className="size-3.5" />
                  <span>إعادة المحاولة والتحقق من الاتصال</span>
                </button>
              </div>
            </div>

            {/* Offline Member Card from Local Cache */}
            {cachedPass && (
              <div className="rounded-2xl border border-line bg-panel p-5 space-y-4">
                {/* Athletic Pass Header Ribbon */}
                <div className="flex items-center justify-between text-[11px] font-bold text-slate-400 bg-white/[0.03] px-3 py-1.5 rounded-xl border border-white/[0.05]">
                  <div className="flex items-center gap-1.5 text-primary">
                    <Dumbbell className="size-3.5" />
                    <span>تصريح الدخول الرياضي (مخزن)</span>
                  </div>
                  <span dir="ltr" className="font-mono text-[10px] text-slate-400 uppercase tracking-widest">OFFLINE ACCESS PASS</span>
                </div>

                <div className="flex items-center justify-between border-b border-line pb-3">
                  <div>
                    <span className="text-[10px] text-primary font-bold flex items-center gap-1">
                      <ShieldCheck className="size-3.5" />
                      <span>بطاقة عضوية مخزنة بدون إنترنت</span>
                    </span>
                    <h3 className="text-base font-bold text-white mt-0.5">{cachedPass.fullName}</h3>
                  </div>
                  <span className="text-xs font-mono font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-md border border-primary/20" dir="ltr">
                    {cachedPass.memberCode}
                  </span>
                </div>

                {cachedPass.qrDataUrl && (
                  <div className="flex flex-col items-center justify-center py-2 space-y-2">
                    <div className="p-3 bg-white rounded-xl border border-slate-200">
                      <img src={cachedPass.qrDataUrl} alt="QR Code" className="size-44 object-contain" />
                    </div>
                    <p className="text-[11px] text-subtle text-center">
                      يمكنك استخدام هذا الرمز لتسجيل حضورك عند الاستقبال
                    </p>
                    <button
                      type="button"
                      onClick={downloadQrImage}
                      className="mt-1 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary/10 text-primary hover:bg-primary/20 border border-primary/20 text-xs font-bold transition"
                    >
                      <Download className="size-3.5" />
                      <span>حفظ كصورة</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ------------------------------------------------------------------ */}
        {/* SCENARIO B: STRICT ACCESS SHIELD (Protected & Encrypted Link Only)  */}
        {/* ------------------------------------------------------------------ */}
        {!loading && !profile && !isServerClosed && (
          <div className="py-12 space-y-6 text-center">
            <div className="relative overflow-hidden rounded-2xl border border-line bg-panel p-8 space-y-4">
              <div className="size-16 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center mx-auto text-primary">
                <ShieldCheck className="size-8" />
              </div>

              <div className="space-y-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary border border-primary/20">
                  <span className="size-1.5 rounded-full bg-primary" />
                  رابط مشفر ومحمي
                </span>
                <h2 className="text-xl font-bold text-white">
                  بوابة العضوية محمية ومخصصة للمشتركين فقط
                </h2>
                <p className="text-xs text-slate-300 leading-relaxed max-w-sm mx-auto">
                  {error || "لا يمكن الدخول إلى هذا البروفايل إلا من خلال الرابط الشخصي والمشفر المرسل لك عبر الواتساب من إدارة الجيم."}
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-base border border-line text-xs text-subtle text-center leading-relaxed max-w-md mx-auto">
                يرجى مراجعة رسائل الواتساب الخاصة بك والضغط على الرابط الشخصي لمتابعة اشتراكك وبطاقتك الإلكترونية، أو التوجه لمكتب الاستقبال لطلب الرابط المباشر.
              </div>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------------ */}
        {/* SCENARIO C: ACTIVE MEMBER PROFILE                                  */}
        {/* ------------------------------------------------------------------ */}
        {!loading && profile && (
          <div className="space-y-4">
            {/* 1. Live Gym Occupancy Card */}
            {profile.enabledFeatures?.attendance !== false && (
              <div className="rounded-2xl border border-line bg-panel p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className="size-2 rounded-full bg-emerald-400" />
                    <span className="text-xs font-bold text-slate-200">
                      مباشر الآن بالجيم{" "}
                      <span dir="ltr" className="uppercase tracking-wider text-[10px] text-subtle">
                        (Live Floor Occupancy)
                      </span>
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={handleRefreshOccupancy}
                    disabled={refreshingOccupancy}
                    className="flex items-center gap-1.5 text-[11px] text-subtle hover:text-white bg-raised hover:bg-white/[0.08] px-2.5 py-1 rounded-lg border border-line transition"
                    title="تحديث عدد الحضور الآن"
                  >
                    <RefreshCw className={`size-3 text-primary ${refreshingOccupancy ? "animate-spin" : ""}`} />
                    <span>تحديث</span>
                  </button>
                </div>

                <div className="flex items-end justify-between">
                  <div>
                    <div className="text-3xl font-extrabold text-white tracking-tight flex items-baseline gap-2">
                      <span className="text-primary font-mono tabnum">{occupancyCount}</span>
                      <span className="text-xs font-semibold text-slate-300">متدرب بالصالة الآن</span>
                    </div>
                    <p className="text-xs text-subtle mt-1 flex items-center gap-1.5">
                      <Users className="size-3.5 text-subtle" />
                      <span>{occupancyState.text}</span>
                    </p>
                  </div>

                  <div className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${occupancyState.color}`}>
                    {occupancyState.badge}
                  </div>
                </div>

                <div
                  role="progressbar"
                  aria-label="مؤشر إشغال الصالة الآن"
                  aria-valuemin={0}
                  aria-valuemax={50}
                  aria-valuenow={Math.min(50, Math.max(0, occupancyCount))}
                  className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-base"
                >
                  <div
                    className="h-full rounded-full bg-primary transition-all duration-300"
                    style={{ width: `${Math.min(100, Math.round((Math.max(0, occupancyCount) / 50) * 100))}%` }}
                  />
                </div>

                {occupancyTimestamp && (
                  <div className="mt-3 pt-2.5 border-t border-line flex items-center justify-between text-[10px] text-slate-500">
                    <span>تم التحديث الساعة: {occupancyTimestamp}</span>
                    <span className="text-primary font-medium">حضور فعلي مسجل</span>
                  </div>
                )}
              </div>
            )}

            {/* 2. Official Member Digital Pass & QR */}
            <div className="rounded-2xl border border-line bg-panel p-5 text-white space-y-4">
              {/* Pass Header Ribbon */}
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-400 bg-white/[0.03] px-3 py-1.5 rounded-xl border border-white/[0.05]">
                <div className="flex items-center gap-1.5 text-primary">
                  <Dumbbell className="size-3.5" />
                  <span>تصريح الدخول الرياضي</span>
                </div>
                <span dir="ltr" className="font-mono text-[10px] text-slate-400 uppercase tracking-widest">GYM ACCESS PASS</span>
              </div>

              {/* Pass Header: Gym Brand & Verified Member Status */}
              <div className="flex items-center justify-between border-b border-line pb-3.5">
                <div className="flex items-center gap-2.5">
                  <div className="size-9 rounded-xl bg-base border border-line p-1 flex items-center justify-center">
                    <img src="/branding/kotb-k-icon.png" alt="KOTB" className="size-full object-contain" />
                  </div>
                  <div>
                    <h2 className="text-xs font-bold text-white">
                      {profile.gymInfo.name}
                    </h2>
                    <span className="text-[10px] text-primary font-bold flex items-center gap-1">
                      <ShieldCheck className="size-3 text-primary" />
                      <span>بطاقة عضوية رقمية معتمدة</span>
                    </span>
                  </div>
                </div>

                <span
                  className={cn(
                    "px-2.5 py-1 rounded-full text-[11px] font-bold border flex items-center gap-1.5",
                    profile.member.status === "active"
                      ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                      : "bg-red-500/10 text-red-400 border-red-500/30"
                  )}
                >
                  <span
                    className={cn(
                      "size-1.5 rounded-full",
                      profile.member.status === "active" ? "bg-emerald-400" : "bg-red-400"
                    )}
                  />
                  <span>{profile.member.status === "active" ? "عضوية سارية" : "غير نشطة"}</span>
                </span>
              </div>

              {/* Member Profile Identity */}
              <div className="flex items-center justify-between gap-3 bg-base p-3 rounded-xl border border-line">
                <div className="flex items-center gap-3">
                  <div className="size-11 rounded-xl bg-raised border border-line flex items-center justify-center text-white font-bold text-base">
                    {profile.member.fullName ? profile.member.fullName.trim().charAt(0) : <User className="size-5 text-primary" />}
                  </div>
                  <div>
                    <span className="text-[10px] text-subtle font-medium block">اسم المشترك</span>
                    <h3 className="text-sm font-bold text-white leading-tight">
                      {profile.member.fullName}
                    </h3>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-[11px] font-mono font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-md border border-primary/20" dir="ltr">
                        {profile.member.memberCode}
                      </span>
                      {profile.subscription?.planName && (
                        <span className="text-[11px] text-slate-300 font-medium truncate max-w-[150px]">
                          {profile.subscription.planName}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* High-Contrast Fast-Scanning QR Code Container */}
              <div className="flex flex-col items-center justify-center py-2 space-y-2.5">
                <div className="p-3 bg-white rounded-xl border border-slate-200 flex flex-col items-center">
                  {qrDataUrl ? (
                    <img src={qrDataUrl} alt={profile.member.memberCode} className="size-44 sm:size-48 object-contain" />
                  ) : (
                    <div className="size-44 sm:size-48 flex items-center justify-center text-slate-400">
                      <QrCode className="size-10 text-primary" />
                    </div>
                  )}
                  <span className="mt-1 font-mono font-bold text-slate-900 text-xs tracking-widest" dir="ltr">
                    {profile.member.memberCode}
                  </span>
                </div>
                <p className="text-[11px] text-subtle text-center font-medium flex items-center gap-1.5">
                  <Zap className="size-3.5 text-primary shrink-0" />
                  <span>وجّه هذا الرمز نحو قارئ الاستقبال لتسجيل حضورك في ثانية واحدة</span>
                </p>
              </div>

              {/* Quick Membership Metrics Strip */}
              {profile.enabledFeatures?.subscriptions !== false && (
                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="bg-base p-2.5 rounded-xl border border-line">
                    <span className="text-[10px] text-subtle block">الأيام المتبقية</span>
                    <span className="text-sm font-bold text-primary tabnum">
                      {profile.subscription?.daysRemaining != null ? `${profile.subscription.daysRemaining} يوم` : "-"}
                    </span>
                  </div>
                  <div className="bg-base p-2.5 rounded-xl border border-line">
                    <span className="text-[10px] text-subtle block">رصيد الحصص</span>
                    <span className="text-sm font-bold text-white tabnum">
                      {profile.subscription
                        ? profile.subscription.sessionsRemaining != null
                          ? `${profile.subscription.sessionsRemaining} حصة`
                          : "مفتوح"
                        : "-"}
                    </span>
                  </div>
                  <div className="bg-base p-2.5 rounded-xl border border-line">
                    <span className="text-[10px] text-subtle block">تاريخ الانتهاء</span>
                    <span className="text-xs font-semibold text-slate-300 font-mono" dir="ltr">
                      {profile.subscription?.endDate || "-"}
                    </span>
                  </div>
                </div>
              )}

              {/* Action Buttons Footer */}
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-line">
                <button
                  type="button"
                  onClick={downloadQrImage}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-primary/10 text-primary hover:bg-primary/20 border border-primary/20 text-xs font-bold transition"
                >
                  <Download className="size-3.5" />
                  <span>حفظ الرمز</span>
                </button>
                <button
                  type="button"
                  onClick={copyProfileLink}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-white/[0.04] text-slate-300 hover:text-white hover:bg-white/[0.08] border border-line text-xs font-bold transition"
                >
                  {copiedLink ? <CheckCircle2 className="size-3.5 text-emerald-400" /> : <Copy className="size-3.5" />}
                  <span>{copiedLink ? "تم النسخ" : "نسخ الرابط"}</span>
                </button>
                {!isPwaInstalled && (
                  <button
                    type="button"
                    onClick={handleInstallClick}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-white/[0.04] text-slate-300 hover:text-white hover:bg-white/[0.08] border border-line text-xs font-bold transition"
                  >
                    <Smartphone className="size-3.5" />
                    <span>تثبيت كتطبيق</span>
                  </button>
                )}
              </div>
            </div>

            {/* 3. Subscription Card */}
            {profile.enabledFeatures?.subscriptions !== false && (
              <div className="rounded-2xl border border-line bg-panel p-4 space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-200">
                  <Calendar className="size-4 text-primary" />
                  <span>بيانات الاشتراك الحالي</span>
                </div>

                {profile.subscription ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between bg-base p-3 rounded-xl border border-line">
                      <div>
                        <p className="text-xs text-subtle">اسم الخطة / الباقة</p>
                        <p className="text-sm font-bold text-white mt-0.5">{profile.subscription.planName}</p>
                      </div>
                      <div className="text-end">
                        <p className="text-xs text-subtle">المدة المتبقية</p>
                        <p className="text-sm font-bold text-primary mt-0.5 tabnum">
                          {profile.subscription.daysRemaining} يوم
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="p-2.5 rounded-xl bg-base border border-line">
                        <span className="text-subtle block text-[11px]">تاريخ البداية:</span>
                        <span className="font-semibold text-slate-200 font-mono" dir="ltr">{profile.subscription.startDate}</span>
                      </div>
                      <div className="p-2.5 rounded-xl bg-base border border-line">
                        <span className="text-subtle block text-[11px]">تاريخ الانتهاء:</span>
                        <span className="font-semibold text-slate-200 font-mono" dir="ltr">{profile.subscription.endDate}</span>
                      </div>
                    </div>

                    {profile.subscription.sessionsTotal != null && (
                      <div className="p-2.5 rounded-xl bg-primary/10 border border-primary/20 text-primary text-xs flex items-center justify-between">
                        <span>رصيد الحصص المتبقية:</span>
                        <span className="font-bold tabnum">
                          {profile.subscription.sessionsRemaining} من {profile.subscription.sessionsTotal} حصة
                        </span>
                      </div>
                    )}

                    {profile.subscription.isFrozen && (
                      <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs text-center">
                        هذا الاشتراك مجمد حالياً
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="py-4 text-center text-xs text-slate-500">
                    لا يوجد اشتراك نشط مسجل حالياً
                  </div>
                )}
              </div>
            )}

            {/* 4. InBody Assessment */}
            {profile.inbody.latest && (
              <div className="rounded-2xl border border-line bg-panel p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-200">
                    <Scale className="size-4 text-primary" />
                    <span>آخر فحص بدني (InBody)</span>
                  </div>
                  <span className="text-[10px] text-slate-500 font-mono" dir="ltr">
                    {profile.inbody.latest.date}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                  <div className="bg-base p-2 rounded-xl border border-line">
                    <span className="text-[10px] text-subtle block">الوزن</span>
                    <span className="text-xs font-bold text-white tabnum">
                      {profile.inbody.latest.weightKg ?? "-"} <span className="text-[9px] text-slate-500">كجم</span>
                    </span>
                  </div>
                  <div className="bg-base p-2 rounded-xl border border-line">
                    <span className="text-[10px] text-subtle block">الدهون</span>
                    <span className="text-xs font-bold text-amber-400 tabnum">
                      {profile.inbody.latest.bodyFatPercent != null ? `${profile.inbody.latest.bodyFatPercent}%` : "-"}
                    </span>
                  </div>
                  <div className="bg-base p-2 rounded-xl border border-line">
                    <span className="text-[10px] text-subtle block">العضلات</span>
                    <span className="text-xs font-bold text-primary tabnum">
                      {profile.inbody.latest.muscleMassKg ?? "-"} <span className="text-[9px] text-slate-500">كجم</span>
                    </span>
                  </div>
                  <div className="bg-base p-2 rounded-xl border border-line">
                    <span className="text-[10px] text-subtle block">BMI</span>
                    <span className="text-xs font-bold text-white tabnum">
                      {profile.inbody.latest.bmi ?? "-"}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* 5. Recent Attendance */}
            {profile.attendance.length > 0 && (
              <div className="rounded-2xl border border-line bg-panel p-4 space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-200">
                  <Clock className="size-4 text-primary" />
                  <span>سجل الحضور الأخير ({profile.attendance.length} زيارات)</span>
                </div>

                <div className="space-y-1.5 max-h-48 overflow-y-auto">
                  {profile.attendance.slice(0, 5).map((att) => (
                    <div
                      key={att.id}
                      className="flex items-center justify-between text-xs bg-base px-3 py-2 rounded-xl border border-line"
                    >
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="size-3.5 text-emerald-400" />
                        <span className="font-semibold text-slate-200 font-mono" dir="ltr">{att.date}</span>
                      </div>
                      <div className="text-subtle text-[11px] font-mono" dir="ltr">
                        {att.checkinTime} {att.checkoutTime ? `→ ${att.checkoutTime}` : "(بالصالة)"}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 6. Outstanding Debt Notice */}
            {profile.totalDebtMinor > 0 && (
              <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-3.5 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 text-red-400">
                  <AlertTriangle className="size-4 shrink-0" />
                  <span>متبقي مديونية متجر / حساب:</span>
                </div>
                <span className="font-bold text-red-400 font-mono tabnum">
                  {formatMinor(profile.totalDebtMinor)} ج.م
                </span>
              </div>
            )}

            {/* 7. Gym Information */}
            <div className="rounded-2xl border border-line bg-panel p-4 text-center space-y-3 text-xs text-subtle">
              <p className="font-bold text-white text-sm">{profile.gymInfo.name}</p>
              {profile.gymInfo.address && (
                <p className="flex items-center justify-center gap-1.5 text-[11px]">
                  <MapPin className="size-3 text-slate-500" />
                  <span>{profile.gymInfo.address}</span>
                </p>
              )}
              {profile.gymInfo.phone && (
                <p className="flex items-center justify-center gap-1.5 text-[11px]" dir="ltr">
                  <Phone className="size-3 text-slate-500" />
                  <span>{profile.gymInfo.phone}</span>
                </p>
              )}

              {/* Developer Attribution Card */}
              <div className="pt-3 border-t border-line flex flex-col items-center gap-1.5">
                <div className="flex items-center gap-2">
                  <img src="/branding/kotb-logo.png" alt="KOTB Digital Solutions" className="h-5 object-contain" />
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                    GymGate
                  </span>
                </div>
                <p className="text-[11px] text-white font-medium">
                  GymGate — Powered by KOTB Digital Solutions
                </p>
                <p className="text-[11px] text-subtle">
                  قُطب للحلول الرقمية • Enterprise System Architecture © 2026
                </p>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* PWA Install Guide Modal */}
      <Modal
        open={showPwaModal}
        onClose={() => setShowPwaModal(false)}
        title="تثبيت بطاقة العضوية على هاتفك"
        widthClass="max-w-sm"
        footer={
          <button
            type="button"
            onClick={() => setShowPwaModal(false)}
            className="w-full py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-xs border border-primary/30 transition"
          >
            فهمت ذلك، شكراً!
          </button>
        }
      >
        <div className="space-y-3 text-xs text-slate-300 leading-relaxed" dir="rtl">
          <div className="p-3 rounded-xl bg-base border border-line space-y-2">
            <span className="font-bold text-primary flex items-center gap-1.5">
              <span>لهواتف iPhone (متصفح Safari):</span>
            </span>
            <ol className="list-decimal list-inside space-y-1 text-[11px] text-slate-400 pr-1">
              <li>اضغط على زر المشاركة <strong>(Share ⎋)</strong> أسفل المتصفح.</li>
              <li>مرر للأسفل واضغط <strong>«إضافة إلى الشاشة الرئيسية» (Add to Home Screen)</strong>.</li>
              <li>اضغط «إضافة» لتظهر أيقونة الجيم بجانب تطبيقاتك!</li>
            </ol>
          </div>

          <div className="p-3 rounded-xl bg-base border border-line space-y-2">
            <span className="font-bold text-emerald-400 flex items-center gap-1.5">
              <span>لهواتف Android (متصفح Chrome):</span>
            </span>
            <ol className="list-decimal list-inside space-y-1 text-[11px] text-slate-400 pr-1">
              <li>اضغط على النقاط الثلاث <strong>(⋮)</strong> أعلى يسار/يمين المتصفح.</li>
              <li>اختر <strong>«تثبيت التطبيق» (Install app)</strong> أو «إضافة إلى الشاشة الرئيسية».</li>
              <li>اضغط «تثبيت» ليتم حفظ البطاقة فوراً والوصول لها بضغطة زر.</li>
            </ol>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export default MemberPortalPage;
