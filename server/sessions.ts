import crypto from "node:crypto";
import type { Db } from "../src/db/engine";
import { nowStamp, stampAfterSeconds } from "../src/core/dates";

const SESSION_TTL_SECONDS = 12 * 60 * 60;
/**
 * Absolute session lifetime cap. The 12h TTL above is a sliding idle
 * window refreshed on every request, so without this cap a session used
 * at least once per 12h lived forever. 7 days from creation forces a
 * weekly re-login without disturbing daily reception work.
 */
export const SESSION_ABSOLUTE_TTL_SECONDS = 7 * 24 * 60 * 60;

function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function hashSessionToken(token: string): string {
  return hashToken(token);
}

function absoluteExpiryStamp(createdAt: string): string {
  const created = new Date(createdAt.replace(" ", "T")).getTime();
  return nowStamp(new Date(created + SESSION_ABSOLUTE_TTL_SECONDS * 1000));
}

export const SESSION_COOKIE = "gymsystem_session";

export function getSessionCookieName(port?: number | string): string {
  const p = Number(port);
  if (!p || p === 8890) return SESSION_COOKIE;
  return `${SESSION_COOKIE}_${p}`;
}

/** Create a server-owned session row; only the opaque token leaves the server. */
export function createSessionToken(db: Db, userId: string): string {
  const token = crypto.randomBytes(32).toString("hex");
  const stamp = nowStamp();
  db.run(
    "INSERT INTO auth_sessions (token_hash, user_id, created_at, last_seen_at, expires_at)\nVALUES (?, ?, ?, ?, ?)",
    [hashToken(token), userId, stamp, stamp, stampAfterSeconds(SESSION_TTL_SECONDS)],
  );
  return token;
}

export function resolveSessionUser(
  db: Db,
  token: string | undefined,
): { id: string } | null {
  if (!token) return null;
  const tokenHash = hashToken(token);
  const row = db.first<{ user_id: string; created_at: string; expires_at: string }>(
    "SELECT user_id, created_at, expires_at FROM auth_sessions WHERE token_hash = ?",
    [tokenHash],
  );
  if (!row) return null;
  const cap = absoluteExpiryStamp(row.created_at);
  if (row.expires_at <= nowStamp() || cap <= nowStamp()) {
    db.run("DELETE FROM auth_sessions WHERE token_hash = ?", [tokenHash]);
    return null;
  }
  // sliding window refresh, never past the absolute cap
  const sliding = stampAfterSeconds(SESSION_TTL_SECONDS);
  db.run("UPDATE auth_sessions SET last_seen_at = ?, expires_at = ? WHERE token_hash = ?", [
    nowStamp(),
    sliding < cap ? sliding : cap,
    tokenHash,
  ]);
  return { id: row.user_id };
}

export function destroySession(db: Db, token: string | undefined): void {
  if (!token) return;
  db.run("DELETE FROM auth_sessions WHERE token_hash = ?", [hashToken(token)]);
}

export function pruneExpiredSessions(db: Db): void {
  db.run("DELETE FROM auth_sessions WHERE expires_at <= ?", [nowStamp()]);
}
