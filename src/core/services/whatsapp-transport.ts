import type { Db } from "@/db/engine";
import { readSetting, SETTING_KEYS } from "./settings.service";

export interface CardDeliveryMediaPayload {
  base64: string;
  mime: string;
  caption: string;
}

export type MessageTransport = (
  phone: string,
  body: string,
  media?: CardDeliveryMediaPayload,
) => Promise<{ ok: boolean; error?: string }>;

export const mockTransport: MessageTransport = async () => ({ ok: true });

/**
 * Real WhatsApp gateway. `whatsapp_api_url` points at the gateway/provider;
 * the payload carries the optional media image plus the caption.
 * Offline-first: any network failure returns `{ ok: false }`, never throws.
 */
export const whatsappTransport =
  (apiUrl: string): MessageTransport =>
  async (phone, body, media) => {
    try {
      const base = apiUrl.trim().replace(/\/+$/, "");
      const sendUrl = /\/send$/i.test(base) ? base : `${base}/send`;
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 65000);
      const res = await fetch(sendUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, message: body, media }),
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (!res.ok) {
        let detail = "";
        try {
          const parsed = (await res.json()) as { error?: unknown };
          if (typeof parsed.error === "string" && parsed.error) detail = ` — ${parsed.error}`;
        } catch {
          /* non-JSON error body */
        }
        return { ok: false, error: `HTTP ${res.status}${detail}` };
      }
      return { ok: true };
    } catch (error) {
      return { ok: false, error: String(error instanceof Error ? error.message : error) };
    }
  };

function envFlag(name: string): boolean {
  const proc = globalThis as unknown as { process?: { env?: Record<string, string | undefined> } };
  return proc.process?.env?.[name] === "1";
}

export function resolveWhatsappTransport(db: Db): {
  transport: MessageTransport | null;
  provider: "mock" | "whatsapp" | "none";
} {
  const featureEnabled = (readSetting(db, SETTING_KEYS.featureWhatsappEnabled) ?? "1") !== "0";
  if (!featureEnabled) {
    return { transport: null, provider: "none" };
  }
  if (envFlag("GYM_CRM_MOCK")) {
    return { transport: mockTransport, provider: "mock" };
  }
  const enabled = readSetting(db, SETTING_KEYS.whatsappEnabled) === "1";
  const apiUrl = (readSetting(db, SETTING_KEYS.whatsappApiUrl) || "").trim() || "http://127.0.0.1:8891";
  if (enabled && apiUrl !== "") {
    return { transport: whatsappTransport(apiUrl), provider: "whatsapp" };
  }
  return { transport: null, provider: "none" };
}
