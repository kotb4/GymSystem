import { forwardRef, useId, useState, type InputHTMLAttributes } from "react";
import { Eye, EyeOff } from "lucide-react";
import { useT } from "@/i18n";
import { cn } from "@/utils/cn";

export type PasswordInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type">;

export const PasswordInput = forwardRef<HTMLInputElement, PasswordInputProps>(
  ({ className, ...rest }, ref) => {
    const t = useT();
    const [visible, setVisible] = useState(false);
    const noteId = useId();
    return (
      <div className="relative">
        <input
          ref={ref}
          type={visible ? "text" : "password"}
          className={cn(
            "min-h-10 [@media(pointer:coarse)]:min-h-12 [@media(pointer:coarse)]:text-base w-full rounded-xl border border-line bg-panel px-3.5 pe-11 text-sm text-ink placeholder:text-faint transition-colors duration-150 outline-none focus:border-neon/60 focus:ring-2 focus:ring-neon/15 user-invalid:border-red/70",
            className
          )}
          {...rest}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-pressed={visible}
          aria-describedby={noteId}
          aria-label={visible ? t("auth.hidePassword") : t("auth.showPassword")}
          className="absolute inset-y-0 end-0 grid min-w-10 w-10 place-items-center text-faint transition-colors hover:text-subtle"
        >
          {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
        <span id={noteId} className="visually-hidden">
          {t("auth.passwordVisibilityNote")}
        </span>
      </div>
    );
  }
);

PasswordInput.displayName = "PasswordInput";
