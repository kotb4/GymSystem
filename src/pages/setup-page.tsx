import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { Rocket, HardDriveDownload } from "lucide-react";
import { useAuth } from "@/contexts/auth-context";
import { useT } from "@/i18n";
import { useToast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { postRaw } from "@/api/client";
import { describeError } from "@/utils/app-error";

interface ImportReport {
  after?: Record<string, number>;
}

export function SetupPage() {
  const t = useT();
  const { needsSetup, setup } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [gymName, setGymName] = useState("");
  const [ownerFullName, setOwnerFullName] = useState("");
  const [ownerPhone, setOwnerPhone] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    gymName?: string;
    ownerFullName?: string;
    ownerPhone?: string;
    username?: string;
    password?: string;
  }>({});
  const gymNameRef = useRef<HTMLInputElement>(null);
  const ownerFullNameRef = useRef<HTMLInputElement>(null);
  const ownerPhoneRef = useRef<HTMLInputElement>(null);
  const usernameRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const passwordMessageId = useId();
  const [legacySize, setLegacySize] = useState<string | null>(null);
  const [legacyBusy, setLegacyBusy] = useState(false);
  const [legacyDone, setLegacyDone] = useState(false);

  useEffect(() => {
    document.title = `${t("setup.title")} — ${t("app.name")}`;
    let alive = true;
    // detect data left behind by the old browser-storage version
    void import("@/legacy/idb-export").then(async (mod) => {
      try {
        const bytes = await mod.loadLegacyBrowserDbBytes();
        if (alive && bytes && bytes.length > 100) setLegacySize(mod.describeBytes(bytes));
      } catch {
        /* no legacy data */
      }
    });
    return () => {
      alive = false;
    };
  }, [t]);

  if (!needsSetup) {
    return <Navigate to="/" replace />;
  }

  const onImportLegacy = async () => {
    setLegacyBusy(true);
    setError(null);
    try {
      const mod = await import("@/legacy/idb-export");
      const bytes = await mod.loadLegacyBrowserDbBytes();
      if (!bytes) {
        setError(t("setup.legacyNotFound"));
        return;
      }
      const report = await postRaw<ImportReport>("/api/system/import-legacy", bytes);
      setLegacyDone(true);
      toast(
        "success",
        `${t("setup.legacyDone")} (${report.after?.members ?? 0} ${t("members.count", { count: "" }).replace("{count} ", "")})`.trim(),
      );
    } catch (err) {
      setError(describeError(err, t));
    } finally {
      setLegacyBusy(false);
    }
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const nextErrors: typeof fieldErrors = {};
    if (!gymName.trim()) nextErrors.gymName = t("errors.gymNameRequired");
    if (!ownerFullName.trim()) nextErrors.ownerFullName = t("errors.fullNameRequired");
    if (!ownerPhone.trim()) nextErrors.ownerPhone = t("setup.phoneRequired");
    if (!username.trim()) nextErrors.username = t("auth.errUsername");
    if (!password) nextErrors.password = t("auth.errPassword");
    setFieldErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      if (nextErrors.gymName) gymNameRef.current?.focus();
      else if (nextErrors.ownerFullName) ownerFullNameRef.current?.focus();
      else if (nextErrors.ownerPhone) ownerPhoneRef.current?.focus();
      else if (nextErrors.username) usernameRef.current?.focus();
      else if (nextErrors.password) passwordRef.current?.focus();
      return;
    }
    setSubmitting(true);
    const result = await setup({
      gymName,
      ownerFullName,
      username,
      password,
      phone: ownerPhone.trim(),
    });
    setSubmitting(false);
    if (result.ok) {
      toast("success", t("toast.loggedIn"));
      navigate("/", { replace: true });
    } else {
      setError(result.error);
    }
  };

  return (
    <div className="relative isolate grid min-h-dvh place-items-center bg-base px-4 py-8">
      <div className="w-full max-w-[460px]">
        <div className="mb-8 flex flex-col items-center gap-3 text-center">
          {/* Official Transparent KOTB Wordmark */}
          <img
            src="/branding/kotb-logo.png"
            alt="KOTB Digital Solutions"
            className="h-10 object-contain drop-shadow-sm select-none"
          />

          <div className="mt-1 flex flex-col items-center gap-1.5">
            <h1 className="text-2xl font-bold tracking-tight text-white font-sans">
              GymGate
            </h1>
            <span className="inline-flex items-center gap-1 rounded-full border border-line bg-surface px-3 py-0.5 text-[11px] font-medium text-subtle font-mono">
              Powered by KOTB Digital Solutions
            </span>
          </div>

          <div className="mt-1">
            <p className="text-sm font-bold text-ink">{t("setup.title")}</p>
            <p className="mt-0.5 text-xs text-subtle">{t("setup.subtitle")}</p>
            <p className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-0.5 text-[11px] font-medium text-subtle">
              <Rocket className="size-3 text-primary" />
              {t("setup.stepInfo")}
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-line bg-panel p-7 shadow-card">
          {legacySize && !legacyDone && (
            <div className="mb-5 rounded-xl border border-neon/30 bg-neon/5 p-4">
              <p className="flex items-center gap-2 text-[13px] font-bold">
                <HardDriveDownload className="size-4 text-neon" />
                {t("setup.legacyTitle")}
              </p>
              <p className="mt-1 text-[12px] leading-relaxed text-subtle">
                {t("setup.legacyDesc", { size: legacySize })}
              </p>
              <Button
                variant="secondary"
                size="sm"
                className="mt-3"
                loading={legacyBusy}
                disabled={legacyBusy}
                onClick={() => void onImportLegacy()}
              >
                {t("setup.legacyImportBtn")}
              </Button>
            </div>
          )}
          {legacyDone && (
            <p className="mb-5 rounded-xl border border-neon/30 bg-neon/10 px-3.5 py-2.5 text-[13px] font-semibold text-neon">
              {t("setup.legacyDone")}
            </p>
          )}
          <form onSubmit={onSubmit} noValidate className="space-y-4">
            <Input
              ref={gymNameRef}
              label={t("setup.gymName")}
              placeholder={t("setup.gymNamePh")}
              value={gymName}
              onChange={(e) => {
                setGymName(e.target.value);
                setFieldErrors((p) => ({ ...p, gymName: undefined }));
              }}
              error={fieldErrors.gymName}
              disabled={submitting}
              autoFocus
            />
            <Input
              ref={ownerFullNameRef}
              label={t("setup.ownerName")}
              placeholder={t("setup.ownerNamePh")}
              value={ownerFullName}
              onChange={(e) => {
                setOwnerFullName(e.target.value);
                setFieldErrors((p) => ({ ...p, ownerFullName: undefined }));
              }}
              error={fieldErrors.ownerFullName}
              disabled={submitting}
            />
            <Input
              ref={ownerPhoneRef}
              label={t("setup.ownerPhone")}
              placeholder={t("setup.ownerPhonePh")}
              dir="ltr"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={ownerPhone}
              onChange={(e) => {
                setOwnerPhone(e.target.value);
                setFieldErrors((p) => ({ ...p, ownerPhone: undefined }));
              }}
              error={fieldErrors.ownerPhone}
              disabled={submitting}
            />
            <div className="space-y-1.5">
              <label htmlFor="setup-username" className="block text-[13px] font-semibold text-subtle">
                {t("setup.username")}
              </label>
              <Input
                ref={usernameRef}
                id="setup-username"
                dir="ltr"
                autoComplete="username"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  setFieldErrors((p) => ({ ...p, username: undefined }));
                }}
                error={fieldErrors.username}
                disabled={submitting}
              />
              <p className="text-[11px] text-faint">{t("setup.usernameHint")}</p>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="setup-password" className="block text-[13px] font-semibold text-subtle">
                {t("auth.password")}
              </label>
              <PasswordInput
                ref={passwordRef}
                id="setup-password"
                autoComplete="new-password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setFieldErrors((p) => ({ ...p, password: undefined }));
                }}
                aria-invalid={fieldErrors.password ? true : undefined}
                aria-describedby={passwordMessageId}
                disabled={submitting}
              />
              {fieldErrors.password ? (
                <p id={passwordMessageId} role="alert" className="text-xs font-semibold text-red">
                  {fieldErrors.password}
                </p>
              ) : (
                <p id={passwordMessageId} className="text-[11px] text-faint">{t("setup.strengthWeak")}</p>
              )}
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red/30 bg-red/10 px-3.5 py-2.5 text-[13px] font-semibold text-red"
              >
                {error}
              </div>
            )}

            <Button type="submit" size="lg" fullWidth loading={submitting} disabled={submitting}>
              {submitting ? t("setup.submitting") : t("setup.confirm")}
            </Button>
          </form>
        </div>

        <div className="mt-8 text-center space-y-1">
          <p className="text-[12px] font-semibold text-[#94A3B8]">
            GymGate — Powered by <span className="text-white font-bold">KOTB Digital Solutions</span>
          </p>
          <p className="text-[11px] text-[#64748B] font-sans">
            قُطب للحلول الرقمية • جميع الحقوق محفوظة © 2026
          </p>
        </div>
      </div>
    </div>
  );
}
