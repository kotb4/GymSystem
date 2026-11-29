import { Outlet, useLocation } from "react-router-dom";
import { Suspense, useEffect, useState } from "react";
import { useT } from "@/i18n";
import { routeTitleKey } from "@/routes/nav-routes";
import { useAuth } from "@/contexts/auth-context";
import { useLicense } from "@/contexts/license-context";
import { useBootMaintenance } from "@/hooks/use-boot-maintenance";
import { Sidebar, MobileDrawer, MobileBottomNav } from "./sidebar";
import { Header } from "./header";
import { NewsTicker } from "./news-ticker";

export function AppLayout() {
  const t = useT();
  const location = useLocation();
  const { actor } = useAuth();
  const license = useLicense();

  useBootMaintenance(actor);

  useEffect(() => {
    document.title = `${t(routeTitleKey(location.pathname))} — ${t("app.name")}`;
  }, [location.pathname, t]);

  const licenseStatus = license.status;
  const activeMsg =
    licenseStatus && licenseStatus.state === "active" && licenseStatus.daysRemaining > 0 && licenseStatus.daysRemaining <= 30
      ? t("license.bannerActive", { days: String(licenseStatus.daysRemaining) })
      : null;
  const hardMsg =
    licenseStatus &&
    (licenseStatus.state === "expired" || licenseStatus.state === "tampered" || licenseStatus.readOnly)
      ? licenseStatus.tampered
        ? t("license.bannerTampered")
        : t("license.bannerExpired")
      : null;

  const bannerMsg = hardMsg ?? activeMsg;
  const bannerTone = licenseStatus?.tampered
    ? "border-red/30 bg-red/10 text-red"
    : licenseStatus?.readOnly
      ? "border-amber/40 bg-amber/10 text-amber"
      : licenseStatus?.daysRemaining && licenseStatus.daysRemaining <= 7
        ? "border-amber/40 bg-amber/10 text-amber"
        : "border-neon/30 bg-neon/10 text-neon";

  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  return (
    <div className="relative isolate flex h-dvh overflow-hidden">
      <a href="#main-content" className="visually-hidden focus:not-sr-only focus:fixed focus:top-3 focus:start-3 focus:z-[700] focus:rounded-xl focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-white focus:shadow-pop">
        {t("common.skipToContent")}
      </a>
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute -top-44 start-[22%] size-[480px] rounded-full bg-neon/[0.05] blur-[130px]" />
        <div className="absolute -bottom-40 end-[8%] size-[420px] rounded-full bg-cyan/[0.04] blur-[130px]" />
      </div>

      <Sidebar />
      <MobileDrawer open={mobileNavOpen} onClose={() => setMobileNavOpen(false)} />

      <div className="flex min-w-0 flex-1 flex-col">
        <Header onOpenMobileNav={() => setMobileNavOpen(true)} />
        <NewsTicker />
        {(bannerMsg && (
          <div className={`border-b px-4 py-2 text-center text-[13px] font-semibold ${bannerTone}`}>
            {bannerMsg}
          </div>
        ))}
        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 overflow-y-auto overscroll-y-contain [scrollbar-gutter:stable] pb-[calc(4.5rem+env(safe-area-inset-bottom))] lg:pb-0 focus:outline-none"
        >
          <div className="mx-auto w-full max-w-[1440px] px-3.5 py-4 sm:px-6 sm:py-6 space-y-4">
            <div key={location.pathname} className="animate-fade-up">
              <Suspense
                fallback={
                  <div className="grid min-h-[350px] place-items-center">
                    <span aria-hidden className="size-6 animate-spin rounded-full border-2 border-line-strong border-t-neon" />
                  </div>
                }
              >
                <Outlet />
              </Suspense>
            </div>
          </div>
        </main>
        <MobileBottomNav onOpenMenu={() => setMobileNavOpen(true)} />
      </div>
    </div>
  );
}
