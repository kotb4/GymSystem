import { useEffect } from "react";
import { Sparkles } from "lucide-react";

export function NewsTicker() {
  useEffect(() => {
    try {
      localStorage.removeItem("gymgate_ticker_hidden");
    } catch {
      // ignore
    }
  }, []);

  const text = "GymGate  •  Powered by KOTB Digital Solutions";
  const repeated = Array(4).fill(text).join("   ★   ");

  return (
    <div className="relative h-7 shrink-0 overflow-hidden border-b border-white/[0.06] bg-gradient-to-r from-[#0055FF]/10 via-[#06080E] to-[#00D2FF]/10 backdrop-blur-md flex items-center">
      <div className="pointer-events-none absolute inset-y-0 start-0 z-10 w-16 bg-gradient-to-e from-[#06080E] to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 end-0 z-10 w-16 bg-gradient-to-w from-[#06080E] to-transparent" />

      <div className="animate-marquee flex h-full items-center whitespace-nowrap text-xs font-semibold tracking-wide text-[#00D2FF]">
        <span className="mx-8 flex items-center gap-2">
          <Sparkles className="size-3 text-amber-400 inline" />
          {repeated}
        </span>
        <span className="mx-8 flex items-center gap-2">
          <Sparkles className="size-3 text-amber-400 inline" />
          {repeated}
        </span>
      </div>
    </div>
  );
}
