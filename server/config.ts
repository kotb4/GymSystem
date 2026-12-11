import { existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import os from "node:os";

/**
 * Windows application-data layout (spec section 5):
 *   %LOCALAPPDATA%/GymGate/ (or fallback to GymSystem/)
 *     Database/gym.db        authoritative SQLite file
 *     Files/                 future filesystem assets (member photos, ...)
 *     Backups/               snapshots + legacy-import protectives
 *     Logs/                  server log
 *     Config/                reserved for future configuration files
 */
export interface AppDirs {
  root: string;
  databaseDir: string;
  filesDir: string;
  backupsDir: string;
  logsDir: string;
  configDir: string;
  dbFile: string;
}

/**
 * Default bind address: loopback only (127.0.0.1), so a single-branch install
 * is never reachable from the LAN/Tailscale by default (ADR-023). Network
 * exposure is an explicit opt-in: set `GYMGATE_HOST=0.0.0.0` (or
 * `GYMSYSTEM_HOST=0.0.0.0`) when branch sync / LAN clients must reach this
 * server. Deliberately NOT auto-opened from the sync configuration:
 * `auto_sync_enabled` and the multibranch feature flag both default to on,
 * so deriving the bind host from them would expose single-branch installs.
 * Sensitive first-run setup routes remain loopback-only via
 * isDirectPhysicalLocalRequest() (ADR-035) even when opted into the network.
 */
export const DEFAULT_HTTP_HOST = "127.0.0.1";

/** Resolve the bind host: first non-empty override/env wins, else loopback. */
export function resolveHttpHost(override?: string): string {
  for (const candidate of [override, process.env.GYMGATE_HOST, process.env.GYMSYSTEM_HOST]) {
    if (candidate && candidate.trim() !== "") return candidate.trim();
  }
  return DEFAULT_HTTP_HOST;
}

function resolveRoot(): string {
  const override = process.env.GYMGATE_DATA_DIR ?? process.env.GYMSYSTEM_DATA_DIR;
  if (override && override.trim() !== "") return path.resolve(override.trim());
  const exeBase = path.basename(process.execPath).toLowerCase();
  const isBranch2 = exeBase.includes("branch2") || exeBase.includes("branch-2") || exeBase.includes("b2");
  if (process.platform === "win32" && process.env.LOCALAPPDATA) {
    const localAppData = process.env.LOCALAPPDATA;
    if (isBranch2) {
      const gateBranch2 = path.join(localAppData, "GymGate_Branch2");
      const sysBranch2 = path.join(localAppData, "GymSystem_Branch2");
      if (existsSync(gateBranch2)) return gateBranch2;
      if (existsSync(sysBranch2)) return sysBranch2;
      return gateBranch2;
    }
    const gatePath = path.join(localAppData, "GymGate");
    const sysPath = path.join(localAppData, "GymSystem");
    if (existsSync(gatePath)) return gatePath;
    if (existsSync(sysPath)) return sysPath;
    return gatePath;
  }
  const home = os.homedir();
  if (isBranch2) {
    const gateBranch2 = path.join(home, ".gymgate_branch2");
    const sysBranch2 = path.join(home, ".gymsystem_branch2");
    if (existsSync(gateBranch2)) return gateBranch2;
    if (existsSync(sysBranch2)) return sysBranch2;
    return gateBranch2;
  }
  const gateHome = path.join(home, ".gymgate");
  const sysHome = path.join(home, ".gymsystem");
  if (existsSync(gateHome)) return gateHome;
  if (existsSync(sysHome)) return sysHome;
  return gateHome;
}

function ensureDir(dir: string): string {
  mkdirSync(dir, { recursive: true });
  return dir;
}

export function resolveAppDirs(): AppDirs {
  const root = ensureDir(resolveRoot());
  const databaseDir = ensureDir(path.join(root, "Database"));
  const filesDir = ensureDir(path.join(root, "Files"));
  const backupsDir = ensureDir(path.join(root, "Backups"));
  const logsDir = ensureDir(path.join(root, "Logs"));
  const configDir = ensureDir(path.join(root, "Config"));
  return {
    root,
    databaseDir,
    filesDir,
    backupsDir,
    logsDir,
    configDir,
    dbFile: path.join(databaseDir, "gym.db"),
  };
}
