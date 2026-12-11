import http from "node:http";
import path from "node:path";
import fs from "node:fs";
import os from "node:os";
import crypto from "node:crypto";
import { spawn } from "node:child_process";
import { getDbContext, openDatabase, logLine, isMaintenanceMode, flushLogging } from "./context";
import { embeddedDist } from "./embedded-dist";

import { resolveHttpHost, resolveAppDirs } from "./config";

let localControlToken: string | null = null;

export function getOrInitControlToken(): string {
  if (localControlToken) return localControlToken;
  try {
    const { root } = resolveAppDirs();
    const controlFile = path.join(root, "server.control");
    if (fs.existsSync(controlFile)) {
      const existing = fs.readFileSync(controlFile, "utf8").trim();
      if (existing.length >= 32) {
        localControlToken = existing;
        return existing;
      }
    }
    const token = crypto.randomBytes(32).toString("hex");
    fs.writeFileSync(controlFile, token, { mode: 0o600, encoding: "utf8" });
    localControlToken = token;
    return token;
  } catch (err) {
    logLine(`failed to persist control token: ${err}`);
    if (!localControlToken) {
      localControlToken = crypto.randomBytes(32).toString("hex");
    }
    return localControlToken;
  }
}

export function verifyControlToken(token: string): boolean {
  if (!token || typeof token !== "string") return false;
  const expected = getOrInitControlToken();
  const tokenBuf = Buffer.from(token.trim(), "utf8");
  const expectedBuf = Buffer.from(expected, "utf8");
  if (tokenBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(tokenBuf, expectedBuf);
}

function isSystemReadOnly(database: import("@/db/engine").Db): boolean {
  return readSetting(database, SETTING_KEYS.systemReadOnly) === "1";
}
import {
  SESSION_COOKIE,
  getSessionCookieName,
  createSessionToken,
  resolveSessionUser,
  destroySession,
  pruneExpiredSessions,
  hashSessionToken,
} from "./sessions";
import { invokeRpc, REGISTRY } from "./rpc";
import { licenseStateName, refreshLicenseClock, canWrite } from "./license/session";
import { startBackupScheduler } from "./backup-scheduler";
import { createServerBackup, openSnapshotReadStream, importDatabaseBytes } from "./backups";
import { toAppError, errValidation } from "../src/core/errors";
import type { ServiceActor } from "../src/core/permissions";
import { setup as svcSetup, login as svcLogin } from "../src/core/services/auth.service";
import { toPublicUser, getUserRowById } from "../src/core/services/users.service";
import { isDeveloperActor } from "../src/core/services/developer.service";
import {
  saveFile,
  readFileBytes,
  permissionForKind,
  getFileMeta,
} from "./files.service";
import { requirePermission, requireAnyPermission } from "../src/core/permissions";
import { getCardByBarcode } from "../src/core/services/cards.service";
import { renderQrPngBase64 } from "../src/core/qr";
import {
  readSetting,
  writeSettingInternalIfMissing,
  readPublicFeatureFlags,
  SETTING_KEYS,
} from "../src/core/services/settings.service";
import { ensureGateway } from "./gateway-spawn";
import { startEngineInstall, engineStatus } from "./whatsapp-engine";
import { canAdoptFirstRun, isLoopbackAddress } from "./first-run";
import { ensureSingleActiveInstance } from "./single-instance";
import * as syncService from "../src/core/services/sync.service";
import { getTailscaleStatus } from "./tailscale";
import { startCloudflareTunnel, getTunnelState, stopCloudflareTunnel, autostartTunnelIfConfigured } from "./tunnel";
import { handleWhatsAppInbound } from "../src/core/services/whatsapp-bot.service";

const PORT = Number(process.env.GYMSYSTEM_PORT ?? 8890);
const SESSION_COOKIE_NAME = getSessionCookieName(PORT);
/** Secure default: loopback-only (ADR-023). GYMSYSTEM_HOST still allows LAN exposure. */
const HOST = resolveHttpHost(process.env.GYMSYSTEM_HOST);
const MAX_BODY_BYTES = 256 * 1024 * 1024;
/** Default cap for JSON/small uploads; DB-sized transfers opt into MAX_BODY_BYTES explicitly. */
const DEFAULT_BODY_LIMIT = 8 * 1024 * 1024;
const FILE_UPLOAD_LIMIT = 3 * 1024 * 1024; // files service caps at 2 MB + envelope slack
/** Opt-in via GYMSYSTEM_SECURE_COOKIES=1 when an HTTPS terminator is in front. */
const SECURE_COOKIES = process.env.GYMSYSTEM_SECURE_COOKIES === "1";

/** Frontend build output; overridable, defaults to <cwd>/dist. */
const DIST_DIR = path.resolve(process.env.GYMSYSTEM_DIST ?? path.join(process.cwd(), "dist"));

/**
 * True when running as the packaged SEA executable (GymSystem.exe) instead of
 * plain node. Drives auto-open of the app window and the double-launch guard.
 * Overridable with GYMSYSTEM_AUTO_OPEN=1 for smoke-testing those paths from
 * plain node.
 */
function isPackagedExe(): boolean {
  try {
    const base = path.basename(process.execPath).toLowerCase();
    return (
      process.env.GYMGATE_AUTO_OPEN === "1" ||
      process.env.GYMSYSTEM_AUTO_OPEN === "1" ||
      (base.endsWith(".exe") && (base.startsWith("gymgate") || base.startsWith("gymsystem") || base.startsWith("gympro")))
    );
  } catch {
    return false;
  }
}

/** Wait (bounded) until the HTTP server actually responds, so the app-mode
 *  window opens on the real page instead of about:blank. */
function waitReady(url: string, tries = 20): Promise<void> {
  return new Promise((resolve, reject) => {
    const attempt = (n: number) => {
      if (n <= 0) return reject(new Error(`server not ready after ${tries} tries`));
      const req = http.get(url, (res) => {
        res.resume();
        resolve();
      });
      req.setTimeout(400, () => req.destroy());
      req.on("error", () => {
        if (n % 4 === 0) logLine(`app window: server not ready yet (${tries - n} left)`);
        setTimeout(() => attempt(n - 1), 150);
      });
    };
    attempt(tries);
  });
}

/** Open the app in the user's default browser as a normal tab. */
async function openAppWindow(
  url: string = `http://${HOST === "0.0.0.0" || HOST === "::" ? "127.0.0.1" : HOST}:${PORT}/`
): Promise<void> {
  try {
    await waitReady(url);
  } catch (error) {
    logLine(`app window: not opening browser — ${String(error)}`);
    return;
  }
  logLine(`opening in default browser tab: ${url}`);
  try {
    const child = spawn("cmd.exe", ["/c", "start", "", url], {
      detached: true,
      stdio: "ignore",
      windowsHide: true,
    });
    child.unref();
  } catch (error) {
    logLine(`browser open failed: ${String(error)}`);
  }
}

/**
 * Packaged mode only: if WhatsApp delivery is enabled in the settings, write
 * the default local gateway URL when missing and ensure the gateway is running
 * (`runtime\node.exe gateway\index.js` shipped next to the exe). The gateway
 * is a separate process so a crash never takes the gym DB down with it.
 * Idempotent — an already-reachable gateway is left alone.
 */
function autospawnWhatsappGateway(): void {
  if (!isPackagedExe()) return;
  void (async () => {
    try {
      const db = getDbContext().db;
      if (!readPublicFeatureFlags(db).featureWhatsappEnabled) return;
      if (readSetting(db, SETTING_KEYS.whatsappEnabled) !== "1") return;
      writeSettingInternalIfMissing(db, SETTING_KEYS.whatsappApiUrl, "http://127.0.0.1:8891");
      const url = readSetting(db, SETTING_KEYS.whatsappApiUrl) || "http://127.0.0.1:8891";
      const result = await ensureGateway(url, { packaged: true, log: logLine });
      logLine(
        result.alreadyRunning
          ? "whatsapp gateway already running"
          : result.running
            ? "whatsapp gateway autostarted"
            : `whatsapp gateway autostart failed: ${result.error ?? "unknown"}`,
      );
    } catch (error) {
      logLine(`whatsapp gateway autostart skipped: ${String(error)}`);
    }
  })();
}


const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".wasm": "application/wasm",
  ".map": "application/json",
};

export interface Ctx {
  req: http.IncomingMessage;
  res: http.ServerResponse;
  url: URL;
}

function sendJson(res: http.ServerResponse, status: number, body: unknown): void {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "no-referrer",
  });
  res.end(JSON.stringify(body));
}

function errorBody(error: unknown): { status: number; body: unknown } {
  const appError = toAppError(error);
  if (!appError) throw error;
  const isPayloadTooLarge =
    appError.messageKey === "errors.payloadTooLarge" || appError.params?.isPayloadTooLarge === "1";
  const status =
    isPayloadTooLarge
      ? 413
      : appError.code === "UNAUTHORIZED"
      ? 401
      : appError.code === "FORBIDDEN"
        ? 403
        : appError.code === "LOCKED"
          ? 423
          : appError.code === "INTERNAL"
            ? 500
            : 400;
  return {
    status,
    body: {
      ok: false,
      error: {
        name: "AppError",
        code: appError.code,
        messageKey: appError.messageKey,
        params: appError.params,
      },
    },
  };
}

function readBody(
  req: http.IncomingMessage,
  limit: number = DEFAULT_BODY_LIMIT,
  errorKey: string = "errors.payloadTooLarge",
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const contentLength = Number(req.headers["content-length"]);
    if (Number.isFinite(contentLength) && contentLength > limit) {
      req.resume();
      reject(errValidation(errorKey, { isPayloadTooLarge: "1" }));
      return;
    }

    const chunks: Buffer[] = [];
    let exceeded = false;
    let size = 0;
    req.on("data", (chunk: Buffer) => {
      size += chunk.length;
      if (size > limit) {
        exceeded = true;
        reject(errValidation(errorKey, { isPayloadTooLarge: "1" }));
        req.resume();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => { if (!exceeded) resolve(Buffer.concat(chunks)); });
    req.on("error", (err) => { if (!exceeded) reject(err); });
  });
}

async function readJsonBody(
  req: http.IncomingMessage,
  limit?: number,
  errorKey: string = "errors.invalidJsonBody",
): Promise<Record<string, unknown>> {
  const raw = (await readBody(req, limit)).toString("utf8") || "{}";
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw errValidation(errorKey);
  }
  return typeof parsed === "object" && parsed !== null ? (parsed as Record<string, unknown>) : {};
}

/**
 * Stream a potentially large request body to a temp file instead of buffering
 * the whole payload in memory (restore/legacy-import can carry ~100 MB DBs).
 * The caller must invoke `cleanup()` (unlinks the temp file) after processing.
 */
function readBodyToFile(
  req: http.IncomingMessage,
  limit: number,
): Promise<{ file: string; cleanup: () => void }> {
  return new Promise((resolve, reject) => {
    const file = path.join(os.tmpdir(), `gym-upload-${crypto.randomUUID()}.bin`);
    const out = fs.createWriteStream(file, { flags: "wx" });
    let size = 0;
    const fail = (error: unknown): void => {
      out.destroy();
      try {
        fs.unlinkSync(file);
      } catch {
        /* already gone */
      }
      reject(error);
    };
    req.on("data", (chunk: Buffer) => {
      size += chunk.length;
      if (size > limit) {
        fail(errValidation("errors.backupInvalidFile"));
        req.resume();
        return;
      }
      if (!out.write(chunk)) {
        req.pause();
        out.once("drain", () => req.resume());
      }
    });
    out.on("error", fail);
    req.on("error", fail);
    req.on("end", () => {
      out.end(() =>
        resolve({
          file,
          cleanup: (): void => {
            try {
              fs.unlinkSync(file);
            } catch {
              /* already gone */
            }
          },
        }),
      );
    });
  });
}

function parseCookies(req: http.IncomingMessage): Record<string, string> {
  const header = req.headers.cookie ?? "";
  const result: Record<string, string> = {};
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx <= 0) continue;
    const name = part.slice(0, idx).trim();
    const rawValue = part.slice(idx + 1).trim();
    try {
      result[name] = decodeURIComponent(rawValue);
    } catch {
      result[name] = rawValue;
    }
  }
  return result;
}

function setSessionCookie(res: http.ServerResponse, token: string): void {
  res.setHeader(
    "Set-Cookie",
    `${SESSION_COOKIE_NAME}=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${12 * 60 * 60}${SECURE_COOKIES ? "; Secure" : ""}`,
  );
}

function clearSessionCookie(res: http.ServerResponse): void {
  res.setHeader(
    "Set-Cookie",
    SESSION_COOKIE_NAME === SESSION_COOKIE
      ? `${SESSION_COOKIE}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0${SECURE_COOKIES ? "; Secure" : ""}`
      : [
          `${SESSION_COOKIE_NAME}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0${SECURE_COOKIES ? "; Secure" : ""}`,
          `${SESSION_COOKIE}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0${SECURE_COOKIES ? "; Secure" : ""}`,
        ],
  );
}

function extractRequestToken(ctx: Ctx): string | null {
  const authHeader = ctx.req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    return authHeader.slice(7).trim();
  }
  const xSessionToken = ctx.req.headers["x-session-token"];
  if (typeof xSessionToken === "string" && xSessionToken.trim()) {
    return xSessionToken.trim();
  }
  const cookies = parseCookies(ctx.req);
  const cookieToken = cookies[SESSION_COOKIE_NAME] || cookies[SESSION_COOKIE];
  if (cookieToken) return cookieToken;
  // Only accept ?token= query parameter for GET requests downloading assets/backups, never for RPC or mutations
  if (ctx.req.method === "GET" && (ctx.url.pathname.startsWith("/api/files") || ctx.url.pathname.startsWith("/api/backups"))) {
    const queryToken = ctx.url.searchParams.get("token");
    if (queryToken) return queryToken.trim();
  }
  return null;
}

/** Resolve the authenticated actor strictly from the server-side session table. */
function currentActor(ctx: Ctx): ServiceActor | null {
  const token = extractRequestToken(ctx);
  if (!token) return null;
  const session = resolveSessionUser(getDbContext().db, token);
  if (!session) return null;
  const row = getDbContext().db.first<{
    id: string;
    username: string;
    role_id: string;
    department: string | null;
    is_developer: number | null;
  }>("SELECT id, username, role_id, department, is_developer FROM users WHERE id = ? AND is_active = 1", [
    session.id,
  ]);
  if (!row) return null;
  return {
    userId: row.id,
    username: row.username,
    roleId: row.role_id as ServiceActor["roleId"],
    department: (row.department ?? "general") as ServiceActor["department"],
    isDeveloper: Number(row.is_developer ?? 0) === 1,
    sessionTokenHash: hashSessionToken(token),
  };
}

interface AuthPayload {
  username: string;
  password: string;
}

function parseAuthPayload(input: unknown): AuthPayload {
  if (typeof input !== "object" || input === null) throw errValidation("errors.invalidJsonBody");
  const raw = input as Record<string, unknown>;
  if (typeof raw.username !== "string" || typeof raw.password !== "string") {
    throw errValidation("errors.invalidJsonBody");
  }
  return { username: raw.username, password: raw.password };
}

interface SetupPayload extends AuthPayload {
  gymName: string;
  ownerFullName: string;
  phone?: string;
}

function parseSetupPayload(input: unknown): SetupPayload {
  const base = parseAuthPayload(input);
  const raw = (typeof input === "object" && input !== null ? input : {}) as Record<string, unknown>;
  if (typeof raw.gymName !== "string" || typeof raw.ownerFullName !== "string") {
    throw errValidation("errors.gymNameRequired");
  }
  const phone = typeof raw.phone === "string" ? raw.phone : undefined;
  return { ...base, gymName: raw.gymName, ownerFullName: raw.ownerFullName, phone };
}

export async function handleApi(ctx: Ctx): Promise<void> {
  const { req, res, url } = ctx;
  const route = `${req.method} ${url.pathname}`;

  if (route === "GET /api/ping") {
    return sendJson(res, 200, { ok: true });
  }

  // Liveness/readiness probe; reports 503 while the DB is mid-swap so a
  // supervisor/healthcheck knows not to consider the process ready.
  if (route === "GET /api/health") {
    const healthy = !isMaintenanceMode() && getDbContext().db != null;
    const status = healthy && !isMaintenanceMode() ? 200 : 503;
    return sendJson(res, status, { ok: healthy, maintenance: isMaintenanceMode() });
  }

  // Graceful shutdown: used by a newly launched instance to ask the previous
  // instance to exit cleanly before taking over the port and database.
  if (route === "POST /api/system/shutdown") {
    req.resume();
    if (!isLoopbackAddress(req.socket.remoteAddress)) {
      return sendJson(res, 403, {
        ok: false,
        error: { name: "AppError", code: "FORBIDDEN", messageKey: "errors.forbidden", params: {} },
      });
    }
    const actor = currentActor(ctx);
    const isOwner = actor && (actor.roleId === "owner" || isDeveloperActor(actor));
    const headerToken = req.headers["x-control-token"];
    const hasValidToken = typeof headerToken === "string" && verifyControlToken(headerToken);

    if (!isOwner && !hasValidToken) {
      const status = actor ? 403 : 401;
      return sendJson(res, status, {
        ok: false,
        error: {
          name: "AppError",
          code: actor ? "FORBIDDEN" : "UNAUTHORIZED",
          messageKey: "errors.forbidden",
          params: {},
        },
      });
    }

    logLine("received authorized shutdown request — terminating instance");
    sendJson(res, 200, { ok: true, message: "shutting down" });
    setTimeout(() => {
      if (process.env.NODE_ENV !== "test" && !process.env.VITEST) {
        flushLogging(() => process.exit(0));
      }
    }, 150);
    return;
  }

  if (route === "POST /api/whatsapp/inbound") {
    if (!isLoopbackAddress(req.socket.remoteAddress)) {
      return sendJson(res, 403, {
        ok: false,
        error: { name: "AppError", code: "FORBIDDEN", messageKey: "errors.forbidden", params: {} },
      });
    }
    const db = getDbContext().db;
    if (!readPublicFeatureFlags(db).featureWhatsappEnabled) {
      return sendJson(res, 403, {
        ok: false,
        error: { name: "AppError", code: "FORBIDDEN", messageKey: "errors.featureDisabled", params: {} },
      });
    }
    if (isSystemReadOnly(db)) {
      return sendJson(res, 423, {
        ok: false,
        error: { name: "AppError", code: "LOCKED", messageKey: "errors.systemReadOnly", params: {} },
      });
    }
    const body = await readJsonBody(req);
    try {
      const origin = req.headers.origin || `http://${req.headers.host || "127.0.0.1:8890"}`;
      logLine(
        `[whatsapp] [bot] inbound from ${body.phone || body.remoteJid || 'unknown'}: "${String(body.body || '').slice(0, 40)}"`,
      );
      const result = await handleWhatsAppInbound(
        getDbContext().db,
        String(body.phone || ""),
        String(body.body || ""),
        origin,
        body.remoteJid ? String(body.remoteJid) : undefined,
        body.senderPn ? String(body.senderPn) : undefined,
        body.pushName ? String(body.pushName) : undefined,
      );
      logLine(
        `[whatsapp] [bot] reply generated: handledOption=${result.handledOption || 'none'}, replyLength=${result.reply?.length || 0}`,
      );
      return sendJson(res, 200, result);
    } catch (error) {
      logLine(`[whatsapp] [bot] inbound error: ${error instanceof Error ? error.message : String(error)}`);
      const mapped = errorBody(error);
      return sendJson(res, mapped.status, mapped.body);
    }
  }

  if (route === "POST /api/auth/setup") {
    // First-run ownership may only be claimed from the local machine, never from
    // another host on the LAN even if GYMSYSTEM_HOST opted into LAN binding.
    if (!isLoopbackAddress(req.socket.remoteAddress)) {
      return sendJson(res, 403, {
        ok: false,
        error: {
          name: "AppError",
          code: "FORBIDDEN",
          messageKey: "errors.firstRunLocalOnly",
          params: {},
        },
      });
    }
    const body = await readJsonBody(req);
    try {
      const user = await svcSetup(getDbContext().db, parseSetupPayload(body.input));
      const sessionToken = createSessionToken(getDbContext().db, user.id);
      setSessionCookie(res, sessionToken);
      logLine(`setup completed for "${user.username}"`);
      return sendJson(res, 200, { ok: true, result: user });
    } catch (error) {
      const mapped = errorBody(error);
      return sendJson(res, mapped.status, mapped.body);
    }
  }

  if (route === "POST /api/auth/login") {
    const body = await readJsonBody(req);
    try {
      const user = await svcLogin(getDbContext().db, parseAuthPayload(body.input));
      pruneExpiredSessions(getDbContext().db);
      const sessionToken = createSessionToken(getDbContext().db, user.id);
      setSessionCookie(res, sessionToken);
      return sendJson(res, 200, { ok: true, result: user });
    } catch (error) {
      const mapped = errorBody(error);
      return sendJson(res, mapped.status, mapped.body);
    }
  }

  if (route === "POST /api/auth/logout") {
    const cookies = parseCookies(req);
    destroySession(getDbContext().db, cookies[SESSION_COOKIE_NAME] || cookies[SESSION_COOKIE]);
    clearSessionCookie(res);
    return sendJson(res, 200, { ok: true });
  }

  // /api/auth/me works WITHOUT a session so the frontend can detect needsSetup
  if (route === "GET /api/auth/me" || route === "POST /api/auth/me") {
    const { db } = getDbContext();
    const owners = db.count(
      "SELECT COUNT(*) FROM users WHERE role_id = 'owner' AND is_active = 1",
    );
    let actor = currentActor(ctx);
    let fullUser = null;
    if (actor && actor.userId !== "legacy-import") {
      fullUser = toPublicUser(getUserRowById(db, actor.userId) ?? (actor as never));
    }
    return sendJson(res, 200, {
      ok: true,
      result: { user: fullUser, needsSetup: owners === 0, featureFlags: readPublicFeatureFlags(db) },
    });
  }

  // ---- Network & Branch Sync endpoints (x-sync-secret / open network probe) --
  if (route === "GET /api/system/network-info") {
    try {
      const actor = currentActor(ctx);
      if (!actor && !isLoopbackAddress(req.socket.remoteAddress)) {
        return sendJson(res, 401, {
          ok: false,
          error: { name: "AppError", code: "UNAUTHORIZED", messageKey: "errors.forbidden", params: {} },
        });
      }
      const nets = os.networkInterfaces();
      const localAddresses: string[] = [];
      for (const name of Object.keys(nets)) {
        for (const net of nets[name] ?? []) {
          if (net.family === "IPv4" && !net.internal) {
            localAddresses.push(net.address);
          }
        }
      }
      const port = Number(process.env.GYMSYSTEM_PORT ?? 8890);
      const isEncrypted = Boolean((req.socket as any).encrypted);
      const clientIp = req.socket.remoteAddress || null;
      return sendJson(res, 200, {
        ok: true,
        result: {
          port,
          localAddresses,
          publicIp: null,
          clientIp,
          isEncrypted,
        },
      });
    } catch (error) {
      const mapped = errorBody(error);
      return sendJson(res, mapped.status, mapped.body);
    }
  }

  if (route === "GET /api/sync/ping" || route === "POST /api/sync/ping") {
    try {
      const db = getDbContext().db;
      const secret = (req.headers["x-sync-secret"] as string) || null;
      if (!syncService.validateSyncSecret(db, secret)) {
        return sendJson(res, 401, {
          ok: false,
          error: { name: "AppError", code: "FORBIDDEN", messageKey: "errors.forbidden", params: {} },
        });
      }
      let body: any = {};
      if (req.method === "POST") {
        body = await readJsonBody(req).catch(() => ({}));
      }
      const config = syncService.getBranchConfig(db);
      if (body && body.branchId && body.branchId !== config.branchId) {
        syncService.upsertRegisteredBranch(
          db,
          String(body.branchId),
          String(body.branchName || body.branchId),
          "replica",
          String(body.branchPrefix || ""),
        );
      }
      return sendJson(res, 200, {
        ok: true,
        result: {
          branchId: config.branchId,
          branchName: config.branchName,
          branchRole: config.branchRole,
          branchPrefix: config.branchPrefix,
        },
      });
    } catch (error) {
      const mapped = errorBody(error);
      return sendJson(res, mapped.status, mapped.body);
    }
  }

  if (route === "POST /api/sync/push") {
    try {
      const db = getDbContext().db;
      if (isSystemReadOnly(db)) {
        return sendJson(res, 423, {
          ok: false,
          error: { name: "AppError", code: "LOCKED", messageKey: "errors.systemReadOnly", params: {} },
        });
      }
      const secret = (req.headers["x-sync-secret"] as string) || null;
      if (!syncService.validateSyncSecret(db, secret)) {
        return sendJson(res, 403, {
          ok: false,
          error: { name: "AppError", code: "FORBIDDEN", messageKey: "errors.forbidden", params: {} },
        });
      }
      const body = (await readJsonBody(req)) as unknown as syncService.SyncPushPayload;
      const pushResult = await syncService.applyIncomingPush(db, secret, body);
      return sendJson(res, 200, { ok: true, result: pushResult });
    } catch (error) {
      const mapped = errorBody(error);
      return sendJson(res, mapped.status, mapped.body);
    }
  }

  if (route === "POST /api/sync/pull" || route === "GET /api/sync/pull") {
    try {
      const db = getDbContext().db;
      const secret = (req.headers["x-sync-secret"] as string) || null;
      if (!syncService.validateSyncSecret(db, secret)) {
        return sendJson(res, 403, {
          ok: false,
          error: { name: "AppError", code: "FORBIDDEN", messageKey: "errors.forbidden", params: {} },
        });
      }
      let since: string | undefined;
      let body: Record<string, any> | undefined;
      if (req.method === "POST") {
        body = (await readJsonBody(req).catch(() => ({}))) as Record<string, any>;
        since = body?.since ? String(body.since) : undefined;
      } else {
        since = url.searchParams.get("since") || undefined;
      }
      let pullLimit: number | undefined;
      if (req.method === "POST" && typeof body === "object" && body !== null && body.limit !== undefined) {
        const parsed = parseInt(String(body.limit), 10);
        if (!isNaN(parsed) && parsed > 0) pullLimit = parsed;
      } else if (url.searchParams.get("limit")) {
        const parsed = parseInt(url.searchParams.get("limit")!, 10);
        if (!isNaN(parsed) && parsed > 0) pullLimit = parsed;
      }
      const pullResult = await syncService.getOutgoingPull(db, secret, since, pullLimit);
      return sendJson(res, 200, { ok: true, result: pullResult });
    } catch (error) {
      const mapped = errorBody(error);
      return sendJson(res, mapped.status, mapped.body);
    }
  }

  // ---- everything below requires a valid session ---------------------------
  let actor = currentActor(ctx);

  // One-time legacy import may run unauthenticated ONLY while the system is
  // still uninitialized (no active owner) AND the request comes from the local
  // machine, so old browser data can be adopted during first-run (spec section
  // 18) without letting a network peer seize the database.
  if (!actor && route === "POST /api/system/import-legacy") {
    const owners = getDbContext().db.count(
      "SELECT COUNT(*) FROM users WHERE role_id = 'owner' AND is_active = 1",
    );
    if (canAdoptFirstRun(owners > 0, req.socket.remoteAddress)) {
      actor = { userId: "legacy-import", username: "system", roleId: "owner" };
    }
  }

  // Emergency remote support tunnel may be controlled unauthenticated ONLY when
  // the request originates directly from the local loopback machine, enabling remote
  // developer assistance when the system is unactivated, locked, or before user login.
  if (false && !actor && isLoopbackAddress(req.socket.remoteAddress)) {
    if (
      route === "POST /api/system/start-cloudflare-tunnel" ||
      route === "GET /api/system/tunnel-status" ||
      route === "POST /api/system/stop-tunnel"
    ) {
      // synthetic owner privilege escalation removed per R4 requirement
    }
  }

  if (route === "POST /api/rpc") {
    try {
      const body = await readJsonBody(req);
      const serviceName = String(body.service ?? "");
      const fnName = String(body.fn ?? "");
      const args = Array.isArray(body.args) ? (body.args as unknown[]) : [];

      if (!actor) {
        const service = (REGISTRY as Record<string, Record<string, { actor?: boolean }>>)[serviceName];
        const exposed = service ? service[fnName] : undefined;
        if (!exposed || exposed.actor) {
          return sendJson(res, 401, {
            ok: false,
            error: {
              name: "AppError",
              code: "UNAUTHORIZED",
              messageKey: "errors.forbidden",
              params: {},
            },
          });
        }
      }

      const outcome = await invokeRpc(
        actor ?? ({ userId: "anonymous", username: "guest", roleId: "trainer" } as ServiceActor),
        serviceName,
        fnName,
        args,
      );
      return sendJson(res, outcome.status, outcome.body);
    } catch (error) {
      const mapped = errorBody(error);
      return sendJson(res, mapped.status, mapped.body);
    }
  }

  if (!actor) {
    return sendJson(res, 401, {
      ok: false,
      error: {
        name: "AppError",
        code: "UNAUTHORIZED",
        messageKey: "errors.forbidden",
        params: {},
      },
    });
  }

  // On-demand WhatsApp gateway start: enabling WhatsApp mid-session must not
  // force an app restart. Idempotent (probe → spawn only if not reachable).
  if (route === "POST /api/system/ensure-whatsapp-gateway") {
    try {
      requirePermission(actor, "settings.edit");
      const db = getDbContext().db; if (!readPublicFeatureFlags(db).featureWhatsappEnabled) return sendJson(res, 403, { ok: false, error: { name: "AppError", code: "FORBIDDEN", messageKey: "errors.featureDisabled", params: {} } });
      writeSettingInternalIfMissing(db, SETTING_KEYS.whatsappApiUrl, "http://127.0.0.1:8891");
      const url = readSetting(db, SETTING_KEYS.whatsappApiUrl) || "http://127.0.0.1:8891";
      if (process.env.GYM_CRM_MOCK === "1") {
        return sendJson(res, 200, {
          ok: true,
          result: { running: true, alreadyRunning: true, mock: true },
        });
      }
      const body = (await readJsonBody(req).catch(() => ({}))) as Record<string, any>;
      const forceRestart = Boolean(body.restart || body.forceRestart);
      const result = await ensureGateway(url, { packaged: isPackagedExe(), log: logLine, forceRestart });
      return sendJson(res, 200, { ok: result.running, result });
    } catch (error) {
      const mapped = errorBody(error);
      return sendJson(res, mapped.status, mapped.body);
    }
  }

  // ---- WhatsApp engine install (Settings → «تثبيت محرك الواتساب») ----------
  // The wppconnect engine lives in the data dir. Installed ONCE by the user
  // from the UI; the gateway and the in-process client load it at runtime.
  if (route === "POST /api/system/gateway/install-engine") {
    try {
      requirePermission(actor, "settings.edit");
      if (!readPublicFeatureFlags(getDbContext().db).featureWhatsappEnabled) return sendJson(res, 403, { ok: false, error: { name: "AppError", code: "FORBIDDEN", messageKey: "errors.featureDisabled", params: {} } });
      const started = await startEngineInstall({ packaged: isPackagedExe() });
      return sendJson(res, 200, { ok: true, result: { started, ...engineStatus() } });
    } catch (error) {
      const mapped = errorBody(error);
      return sendJson(res, mapped.status, mapped.body);
    }
  }

  if (route === "GET /api/system/gateway/engine-status") {
    try {
      requirePermission(actor, "settings.view");
      if (!readPublicFeatureFlags(getDbContext().db).featureWhatsappEnabled) return sendJson(res, 403, { ok: false, error: { name: "AppError", code: "FORBIDDEN", messageKey: "errors.featureDisabled", params: {} } });
      const status = engineStatus();
      return sendJson(res, 200, { ok: true, result: status });
    } catch (error) {
      const mapped = errorBody(error);
      return sendJson(res, mapped.status, mapped.body);
    }
  }

  if (route === "GET /api/system/gateway/health") {
    try {
      requireAnyPermission(actor, ["settings.view", "messages.view", "messages.send"]);
      const db = getDbContext().db; if (!readPublicFeatureFlags(db).featureWhatsappEnabled) return sendJson(res, 403, { ok: false, error: { name: "AppError", code: "FORBIDDEN", messageKey: "errors.featureDisabled", params: {} } });
      const url = readSetting(db, SETTING_KEYS.whatsappApiUrl) || "http://127.0.0.1:8891";
      const gatewayRes = await fetch(`${url.replace(/\/+$/, "")}/health`);
      const data = await gatewayRes.json().catch(() => ({ ok: false, paired: false }));
      return sendJson(res, 200, { ok: true, result: data });
    } catch (e: any) {
      return sendJson(res, 200, {
        ok: true,
        result: { ok: false, paired: false, engineInstalled: engineStatus().installed, lastError: e?.message || "Gateway unreachable" },
      });
    }
  }

  if (route === "POST /api/system/gateway/pair") {
    try {
      requireAnyPermission(actor, ["settings.edit", "messages.send"]);
      const db = getDbContext().db; if (!readPublicFeatureFlags(db).featureWhatsappEnabled) return sendJson(res, 403, { ok: false, error: { name: "AppError", code: "FORBIDDEN", messageKey: "errors.featureDisabled", params: {} } });
      const url = readSetting(db, SETTING_KEYS.whatsappApiUrl) || "http://127.0.0.1:8891";
      const gatewayRes = await fetch(`${url.replace(/\/+$/, "")}/pair`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      });
      const data = await gatewayRes.json().catch(() => ({ ok: false, paired: false }));
      return sendJson(res, 200, { ok: true, result: data });
    } catch (e: any) {
      return sendJson(res, 502, {
        ok: false,
        error: {
          name: "AppError",
          code: "VALIDATION_ERROR",
          messageKey: "errors.messagesGatewayUnreachable",
          params: { error: e?.message || "Gateway unreachable" },
        },
      });
    }
  }

  // Disconnect/unlink the active WhatsApp account and clear saved credentials
  if (route === "POST /api/system/gateway/disconnect") {
    try {
      requireAnyPermission(actor, ["settings.edit", "messages.send"]);
      const db = getDbContext().db; if (!readPublicFeatureFlags(db).featureWhatsappEnabled) return sendJson(res, 403, { ok: false, error: { name: "AppError", code: "FORBIDDEN", messageKey: "errors.featureDisabled", params: {} } });
      const url = readSetting(db, SETTING_KEYS.whatsappApiUrl) || "http://127.0.0.1:8891";
      try {
        const gatewayRes = await fetch(`${url.replace(/\/+$/, "")}/disconnect`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: "{}",
        });
        const data = (await gatewayRes.json().catch(() => ({}))) as Record<string, any>;
        return sendJson(res, 200, { ok: true, disconnected: true, ...data });
      } catch (e: any) {
        return sendJson(res, 502, {
          ok: false,
          error: {
            name: "AppError",
            code: "VALIDATION_ERROR",
            messageKey: "errors.messagesGatewayUnreachable",
            params: { error: e?.message || "Gateway unreachable" },
          },
        });
      }
    } catch (error) {
      const mapped = errorBody(error);
      return sendJson(res, mapped.status, mapped.body);
    }
  }

  // ---- Tailscale & Cloudflare Tunnel endpoints -----------------------------
  if (route === "GET /api/system/tailscale-status") {
    try {
      requirePermission(actor, "settings.view");
      const status = await getTailscaleStatus();
      return sendJson(res, 200, { ok: true, result: status });
    } catch (error) {
      const mapped = errorBody(error);
      return sendJson(res, mapped.status, mapped.body);
    }
  }

  if (route === "POST /api/system/start-cloudflare-tunnel") {
    try {
      if (!isDeveloperActor(actor)) {
        if (actor.roleId !== "owner") return sendJson(res, 403, { ok: false, error: { name: "AppError", code: "FORBIDDEN", messageKey: "errors.forbidden", params: {} } });
      }
      const db = getDbContext().db;
      const body = (await readJsonBody(req).catch(() => ({}))) as Record<string, any>;
      const forceRestart = Boolean(body.forceRestart);
      const resTunnel = await startCloudflareTunnel(db, forceRestart, PORT);
      return sendJson(res, 200, { ok: true, result: resTunnel });
    } catch (error) {
      const mapped = errorBody(error);
      return sendJson(res, mapped.status, mapped.body);
    }
  }

  if (route === "GET /api/system/tunnel-status") {
    try {
      if (!isDeveloperActor(actor) && actor.roleId !== "owner") {
        return sendJson(res, 403, { ok: false, error: { name: "AppError", code: "FORBIDDEN", messageKey: "errors.forbidden", params: {} } });
      }
      const db = getDbContext().db;
      const status = getTunnelState(db);
      return sendJson(res, 200, { ok: true, result: status });
    } catch (error) {
      const mapped = errorBody(error);
      return sendJson(res, mapped.status, mapped.body);
    }
  }

  if (route === "POST /api/system/stop-tunnel") {
    try {
      if (!isDeveloperActor(actor)) {
        if (actor.roleId !== "owner") return sendJson(res, 403, { ok: false, error: { name: "AppError", code: "FORBIDDEN", messageKey: "errors.forbidden", params: {} } });
      }
      const db = getDbContext().db;
      const body = (await readJsonBody(req).catch(() => ({}))) as Record<string, any>;
      stopCloudflareTunnel(db, Boolean(body.clearToken));
      return sendJson(res, 200, { ok: true, result: { ok: true } });
    } catch (error) {
      const mapped = errorBody(error);
      return sendJson(res, mapped.status, mapped.body);
    }
  }

  if (route === "POST /api/system/configure-permanent-tunnel") {
    try {
      if (!isDeveloperActor(actor)) {
        if (actor.roleId !== "owner") return sendJson(res, 403, { ok: false, error: { name: "AppError", code: "FORBIDDEN", messageKey: "errors.forbidden", params: {} } });
      }
      const db = getDbContext().db;
      const body = (await readJsonBody(req).catch(() => ({}))) as Record<string, any>;
      const token = String(body.token ?? "").trim();
      const customUrl = body.url ? String(body.url).trim() : undefined;
      db.run(
        "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
        [SETTING_KEYS.tunnelToken, token],
      );
      if (customUrl) {
        db.run(
          "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
          [SETTING_KEYS.tunnelUrl, customUrl],
        );
      }
      const resTunnel = await startCloudflareTunnel(db, true, PORT);
      return sendJson(res, 200, { ok: true, result: resTunnel });
    } catch (error) {
      const mapped = errorBody(error);
      return sendJson(res, mapped.status, mapped.body);
    }
  }

  if (route === "POST /api/backups/create") {
    if (isSystemReadOnly(getDbContext().db)) {
      return sendJson(res, 423, {
        ok: false,
        error: { name: "AppError", code: "LOCKED", messageKey: "errors.systemReadOnly", params: {} },
      });
    }
    if (!canWrite()) {
      return sendJson(res, 423, {
        ok: false,
        error: { name: "AppError", code: "LOCKED", messageKey: "errors.license.blocked", params: { reason: licenseStateName() } },
      });
    }
    const body = await readJsonBody(req);
    try {
      const kind = body.kind === "auto" ? "auto" : "manual";
      const result = await createServerBackup(actor, kind);
      return sendJson(res, 200, { ok: true, result });
    } catch (error) {
      const mapped = errorBody(error);
      return sendJson(res, mapped.status, mapped.body);
    }
  }

  if (route === "GET /api/backups/download") {
    if (!actor || (actor.roleId !== "owner" && !isDeveloperActor(actor))) {
      return sendJson(res, 403, {
        ok: false,
        error: { name: "AppError", code: "FORBIDDEN", messageKey: "errors.forbidden", params: {} },
      });
    }
    try {
      const fileName = url.searchParams.get("file") ?? "";
      const { stream, sizeBytes } = openSnapshotReadStream(actor, fileName);
      res.writeHead(200, {
        "Content-Type": "application/octet-stream",
        "Content-Disposition": `attachment; filename="${fileName}"`,
        "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "no-referrer",
        "Content-Length": sizeBytes,
      });
      stream.pipe(res);
      return;
    } catch (error) {
      const mapped = errorBody(error);
      return sendJson(res, mapped.status, mapped.body);
    }
  }

  if (route === "POST /api/system/restore" || route === "POST /api/system/import-legacy") {
    if (isSystemReadOnly(getDbContext().db)) {
      return sendJson(res, 423, {
        ok: false,
        error: { name: "AppError", code: "LOCKED", messageKey: "errors.systemReadOnly", params: {} },
      });
    }
    if (!canWrite()) {
      return sendJson(res, 423, {
        ok: false,
        error: { name: "AppError", code: "LOCKED", messageKey: "errors.license.blocked", params: { reason: licenseStateName() } },
      });
    }
    const kind = route.endsWith("/restore") ? "restore" : "legacy_import";
    try {
      requirePermission(actor, "backup.restore");
      const { file, cleanup } = await readBodyToFile(req, MAX_BODY_BYTES);
      try {
        // Encrypted snapshots carry their password via a request header so the
        // password never leaks into session storage or the URL.
        const backupPassword = req.headers["x-backup-password"] ? String(req.headers["x-backup-password"]) : undefined;
        const report = await importDatabaseBytes(actor, new Uint8Array(fs.readFileSync(file)), {
          kind,
          ...(backupPassword ? { password: backupPassword } : {}),
        });
        return sendJson(res, 200, { ok: true, result: report });
      } finally {
        cleanup();
      }
    } catch (error) {
      const mapped = errorBody(error);
      return sendJson(res, mapped.status, mapped.body);
    }
  }

  // ---- file storage (photos / reports) -------------------------------------
  if (route === "POST /api/files") {
    if (isSystemReadOnly(getDbContext().db)) {
      return sendJson(res, 423, {
        ok: false,
        error: { name: "AppError", code: "LOCKED", messageKey: "errors.systemReadOnly", params: {} },
      });
    }
    if (!canWrite()) {
      return sendJson(res, 423, {
        ok: false,
        error: { name: "AppError", code: "LOCKED", messageKey: "errors.license.blocked", params: { reason: licenseStateName() } },
      });
    }
    try {
      const kind = url.searchParams.get("kind") ?? "";
      const name = url.searchParams.get("name") ?? "file.bin";
      const mime = url.searchParams.get("mime") ?? "application/octet-stream";
      const raw = await readBody(req, FILE_UPLOAD_LIMIT);
      const saved = saveFile(getDbContext().db, actor, {
        kind: kind as "member_photo" | "inbody_report" | "expense_attachment" | "other",
        originalName: name,
        mimeType: mime,
        content: new Uint8Array(raw),
      });
      return sendJson(res, 200, { ok: true, result: saved });
    } catch (error) {
      const mapped = errorBody(error);
      return sendJson(res, mapped.status, mapped.body);
    }
  }

  const fileGet = url.pathname.match(/^\/api\/files\/([\w-]+)$/);
  if (req.method === "GET" && fileGet) {
    try {
      requirePermission(actor, "members.view"); // baseline; per-kind check below
      const { meta, bytes } = readFileBytes(getDbContext().db, fileGet[1]);
      requirePermission(actor, permissionForKind(meta.kind));
      res.writeHead(200, {
        "Content-Type": meta.mimeType,
        "Content-Length": bytes.length,
        "Cache-Control": "private, max-age=86400",
      });
      res.end(Buffer.from(bytes));
      return;
    } catch (error) {
      const mapped = errorBody(error);
      return sendJson(res, mapped.status, mapped.body);
    }
  }

  if (req.method === "GET" && url.pathname.startsWith("/api/files-meta/")) {
    try {
      const id = url.pathname.split("/").pop()!;
      requirePermission(actor, "members.view");
      const meta = getFileMeta(getDbContext().db, id);
      requirePermission(actor, permissionForKind(meta.kind));
      return sendJson(res, 200, { ok: true, result: meta });
    } catch (error) {
      const mapped = errorBody(error);
      return sendJson(res, mapped.status, mapped.body);
    }
  }

  // ---- member card QR renders ---------------------------------------------
  // The QR encodes the card barcode (e.g. MEM-000042). Staff can download it,
  // and the delivery pipeline embeds the same image in WhatsApp messages.
  const qrMatch = url.pathname.match(/^\/api\/cards\/qr\/([^/]+)$/);
  if (req.method === "GET" && qrMatch) {
    try {
      requirePermission(actor, "cards.view");
      const barcode = decodeURIComponent(qrMatch[1]).trim().toUpperCase();
      const card = getCardByBarcode(getDbContext().db, barcode);
      if (!card) {
        return sendJson(res, 404, {
          ok: false,
          error: { name: "AppError", code: "NOT_FOUND", messageKey: "errors.cardNotFound", params: {} },
        });
      }
      const base64 = await renderQrPngBase64(barcode);
      const png = Buffer.from(base64, "base64");
      res.writeHead(200, {
        "Content-Type": "image/png",
        "Content-Length": png.length,
        "Cache-Control": "private, max-age=86400",
      });
      res.end(png);
      return;
    } catch (error) {
      const mapped = errorBody(error);
      return sendJson(res, mapped.status, mapped.body);
    }
  }

  return sendJson(res, 404, {
    ok: false,
    error: { name: "AppError", code: "NOT_FOUND", messageKey: "errors.unexpected", params: {} },
  });
}

/**
 * Static assets: hashed files are immutable (safe to cache forever);
 * index.html is never cached so new versions load without any manual
 * cache clearing (spec section 11). In packaged mode there is no disk
 * `dist/` — assets come from the embedded base64 map.
 */
function getSecurityHeaders(isHtml = false): Record<string, string> {
  const headers: Record<string, string> = {
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "no-referrer",
  };
  if (isHtml) {
    headers["Content-Security-Policy"] =
      "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' ws: wss: http://127.0.0.1:8891; frame-ancestors 'none';";
  }
  if (SECURE_COOKIES) {
    headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains";
  }
  return headers;
}

function serveStatic(ctx: Ctx): void {
  const { res, url } = ctx;
  let pathname = decodeURIComponent(url.pathname);

  if (pathname === "/") pathname = "/index.html";

  const rel = pathname.replace(/^\/+/, "").split("/").join("/");

  const candidate = path.normalize(path.join(DIST_DIR, pathname));
  const isInsideDist = candidate.startsWith(DIST_DIR + path.sep) || candidate === DIST_DIR;
  let fileExists = false;
  if (isInsideDist) {
    fileExists = fs.existsSync(candidate) && fs.statSync(candidate).isFile();
  }

  const fromEmbedded = (relPath: string): Buffer | null => {
    const base64 = embeddedDist[relPath];
    if (!base64) return null;
    try {
      return Buffer.from(base64, "base64");
    } catch {
      return null;
    }
  };

  if (fileExists) {
    const isHtml = path.extname(candidate).toLowerCase() === ".html";
    const isHashedAsset = pathname.startsWith("/assets/");
    const headers: Record<string, string> = {
      "Content-Type": MIME[path.extname(candidate).toLowerCase()] ?? "application/octet-stream",
      "Cache-Control": isHashedAsset
        ? "public, max-age=31536000, immutable"
        : "no-cache, must-revalidate",
      ...getSecurityHeaders(isHtml),


    };
    res.writeHead(200, headers);
    const stream = fs.createReadStream(candidate);
    stream.on("error", () => {
      if (!res.headersSent) res.writeHead(404);
      res.end();
    });
    stream.pipe(res);
    return;
  }

  // SPA fallback for disk dist/: when accessing a client route like /portal, /member-portal, /login
  // that is not an asset file with an extension, serve index.html!
  const indexCandidate = path.join(DIST_DIR, "index.html");
  if (!path.extname(pathname) && fs.existsSync(indexCandidate) && fs.statSync(indexCandidate).isFile()) {
    const headers: Record<string, string> = {
      "Content-Type": "text/html; charset=utf-8",
      ...getSecurityHeaders(true),

      "Cache-Control": "no-cache, must-revalidate",



    };
    res.writeHead(200, headers);
    fs.createReadStream(indexCandidate).pipe(res);
    return;
  }

  const embedded = fromEmbedded(rel) ?? (!path.extname(pathname) ? fromEmbedded("index.html") : null);
  if (embedded) {
    const finalRel: string = fromEmbedded(rel) ? rel : "index.html";
    const isHtml = finalRel.endsWith(".html") || !path.extname(pathname);
    const isHashedAsset = pathname.startsWith("/assets/");
    const headers: Record<string, string> = {
      "Content-Type": MIME[path.extname(`/${finalRel}`).toLowerCase()] ?? "text/html; charset=utf-8",
      ...getSecurityHeaders(isHtml),

      "Cache-Control": isHashedAsset
        ? "public, max-age=31536000, immutable"
        : "no-cache, must-revalidate",



    };
    res.writeHead(200, headers);
    res.end(embedded);
    return;
  }

  res.writeHead(404);
  res.end("not found");
}

export async function startHttpServer(): Promise<void> {
  // If running as packaged executable, ensure any previous instance is
  // terminated so the newly opened executable cleanly takes over the port & database.
  if (isPackagedExe()) {
    try {
      await ensureSingleActiveInstance({
        port: PORT,
        exeName: ["GymGate.exe", "GymSystem.exe"],
        log: logLine,
      });
    } catch (err) {
      logLine(`single instance check error: ${String(err)}`);
    }
  }

  openDatabase();
  autospawnWhatsappGateway();
  void autostartTunnelIfConfigured(getDbContext().db, PORT);
  try { pruneExpiredSessions(getDbContext().db); } catch { /* first boot: table just created */ }
  // Prune expired sessions hourly so the session table never grows unbounded
  // (login also prunes opportunistically with each successful login).
  setInterval(() => {
    try {
      pruneExpiredSessions(getDbContext().db);
    } catch {
      /* logged below if it recurs; never crash the loop */
    }
  }, 60 * 60 * 1000).unref();
  // ADR-019: advance the monotonic last-active clock periodically so the
  // anti-rollback guard has a reference point even with no RPC traffic.
  setInterval(() => {
    try {
      refreshLicenseClock();
      logLine(`license clock: ${licenseStateName()}`);
    } catch (error) {
      logLine(`license: clock refresh failed: ${String(error)}`);
    }
  }, 15 * 60 * 1000).unref();
  startBackupScheduler();
  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url ?? "/", `http://${req.headers.host ?? "localhost"}`);
    const ctx: Ctx = { req, res, url };
    try {
      if (url.pathname.startsWith("/api/")) {
        await handleApi(ctx);
      } else {
        serveStatic(ctx);
      }
    } catch (error) {
      logLine(`request error ${url.pathname}: ${String(error)}`);
      if (!res.headersSent) {
        sendJson(res, 500, {
          ok: false,
          error: {
            name: "AppError",
            code: "INTERNAL",
            messageKey: "errors.unexpected",
            params: {},
          },
        });
      } else {
        res.end();
      }
    }
  });

  server.keepAliveTimeout = 300000;
  server.headersTimeout = 305000;
  let listenRetries = 0;
  const startListening = () => {
    server.listen(PORT, HOST, () => {
      logLine(`GymGate backend listening on http://${HOST}:${PORT}`);
      const frontendSource =
        fs.existsSync(path.join(DIST_DIR, "index.html")) ? `disk: ${DIST_DIR}` : "embedded bundle";
      logLine(`serving frontend from ${frontendSource}`);
      logLine(`authoritative database: ${getDbContext().dirs.dbFile}`);
      if (isPackagedExe() && process.env.GYMSYSTEM_NO_OPEN !== "1" && process.env.GYMGATE_NO_OPEN !== "1") openAppWindow();
    });
  };

  server.on("error", async (error) => {
    const err = error as NodeJS.ErrnoException;
    if (err.code === "EADDRINUSE" && isPackagedExe() && listenRetries < 2) {
      listenRetries++;
      logLine(`port ${PORT} busy on listen attempt (${listenRetries}/2) — terminating holding process and retrying...`);
      try {
        await ensureSingleActiveInstance({
          port: PORT,
          exeName: ["GymGate.exe", "GymSystem.exe"],
          log: logLine,
        });
        setTimeout(startListening, 600);
        return;
      } catch (retryErr) {
        logLine(`retry listen failed: ${String(retryErr)}`);
      }
    }
    logLine(`http server error: ${String(error)}`);
    flushLogging(() => process.exit(1));
  });

  startListening();
}

process.on("uncaughtException", (error) => {
  logLine(`uncaught exception: ${error.stack ?? String(error)}`);
  // Log the crash, then exit so a supervisor can restart a possibly-corrupted process.
  flushLogging(() => process.exit(1));
  setTimeout(() => process.exit(1), 100);
});
process.on("unhandledRejection", (reason) => {
  logLine(`unhandled rejection: ${String(reason)}`);
  flushLogging();
});

const isMainScript = typeof require !== "undefined" && require.main === module;
if (isMainScript || (process.env.NODE_ENV !== "test" && !process.env.VITEST) || process.env.GYMSYSTEM_PORT) {
  void startHttpServer();
}