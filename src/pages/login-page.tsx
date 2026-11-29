import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { LogIn, User } from "lucide-react";
import { useAuth } from "@/contexts/auth-context";
import { useT } from "@/i18n";
import { useToast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";

export function LoginPage() {
  const t = useT();
  const { user, booting, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ username?: string; password?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const usernameRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const passwordErrorId = useId();

  useEffect(() => {
    document.title = `${t("auth.title")} — ${t("app.name")}`;
  }, [t]);

  if (booting) {
    return (
      <div className="grid min-h-screen place-items-center bg-base">
        <span aria-hidden className="size-6 animate-spin rounded-full border-2 border-line-strong border-t-neon" />
      </div>
    );
  }

  if (user) {
    return <Navigate to="/" replace />;
  }

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const nextErrors: typeof errors = {};
    if (!username.trim()) nextErrors.username = t("auth.errUsername");
    if (!password) nextErrors.password = t("auth.errPassword");
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      if (nextErrors.username) usernameRef.current?.focus();
      else if (nextErrors.password) passwordRef.current?.focus();
      return;
    }

    setSubmitting(true);
    const result = await login(username.trim(), password);
    setSubmitting(false);

    if (result.ok) {
      toast("success", t("toast.loggedIn"));
      const from = (location.state as { from?: string } | null)?.from ?? "/";
      navigate(from, { replace: true });
    } else {
      setFormError(result.error ?? t("errors.invalidCredentials"));
    }
  };

  return (
    <div className="relative isolate grid min-h-dvh place-items-center bg-base px-4">
      <div className="w-full max-w-[400px]">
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
        </div>

        <div className="rounded-2xl border border-line bg-panel p-7 shadow-card">
          <div className="mb-6">
            <h2 className="text-lg font-bold text-white">{t("auth.title")}</h2>
            <p className="mt-1 text-xs text-subtle">{t("auth.subtitle")}</p>
          </div>

          <form onSubmit={onSubmit} noValidate className="space-y-4">
            <Input
              ref={usernameRef}
              label={t("auth.username")}
              icon={<User className="size-4" />}
              dir="ltr"
              autoComplete="username"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                setErrors((p) => ({ ...p, username: undefined }));
              }}
              error={errors.username}
              disabled={submitting}
            />

            <div className="space-y-1.5">
              <label htmlFor="login-password" className="block text-[13px] font-semibold text-subtle">
                {t("auth.password")}
              </label>
              <PasswordInput
                ref={passwordRef}
                id="login-password"
                autoComplete="current-password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setErrors((p) => ({ ...p, password: undefined }));
                }}
                aria-invalid={errors.password ? true : undefined}
                aria-describedby={errors.password ? passwordErrorId : undefined}
                disabled={submitting}
              />
              {errors.password && (
                <p id={passwordErrorId} role="alert" className="text-xs font-semibold text-red">
                  {errors.password}
                </p>
              )}
            </div>

            {formError && (
              <div
                role="alert"
                className="animate-shake rounded-xl border border-red/30 bg-red/10 px-3.5 py-2.5 text-[13px] font-semibold leading-relaxed text-red"
              >
                {formError}
              </div>
            )}

            <Button type="submit" size="lg" fullWidth loading={submitting} disabled={submitting}>
              {submitting ? t("auth.submitting") : t("auth.submit")}
              {!submitting && <LogIn className="size-4" />}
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
