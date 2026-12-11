import http from "node:http";
import { afterEach, describe, expect, it } from "vitest";
import { buildActor, setup } from "@/core/services/auth.service";
import { createUser } from "@/core/services/users.service";
import {
  readAllSettings,
  readSetting,
  updateSetting,
  writeSettingInternal,
  SETTING_KEYS,
} from "@/core/services/settings.service";
import { getBranchConfig, validateSyncSecret } from "@/core/services/sync.service";
import type { Db } from "@/db/engine";
import type { ServiceActor } from "@/core/permissions";
import { createTestDb } from "./helpers/test-db";
import { DEFAULT_HTTP_HOST, resolveHttpHost } from "../server/config";

// eslint-disable-next-line @typescript-eslint/no-require-imports
const gatewayHttp = require("../whatsapp-gateway/http.js");

async function makeOwnerAndManager(db: Db): Promise<{ owner: ServiceActor; manager: ServiceActor }> {
  const ownerUser = await setup(db, {
    gymName: "Yassen Gym",
    ownerFullName: "Owner User",
    username: "owner",
    password: "OwnerPass123!",
  });
  const owner = buildActor(ownerUser);
  const managerUser = await createUser(db, owner, {
    username: "manager1",
    fullName: "Manager User",
    roleId: "manager",
    password: "ManagerPass123!",
  });
  return { owner, manager: buildActor(managerUser) };
}

describe("sync secret fallback (no hardcoded default)", () => {
  it("creates the fallback branch row with a random secret, different per database", () => {
    const secrets: string[] = [];
    for (let i = 0; i < 2; i++) {
      const db = createTestDb();
      db.run("DELETE FROM branch_info");
      const config = getBranchConfig(db);
      expect(config.syncSecret).not.toBe("gym-sec-default");
      expect(config.syncSecret).toMatch(/^gym-sec-[0-9a-f]{32}$/);
      expect(validateSyncSecret(db, "gym-sec-default")).toBe(false);
      expect(validateSyncSecret(db, config.syncSecret)).toBe(true);
      secrets.push(config.syncSecret);
    }
    expect(secrets[0]).not.toBe(secrets[1]);
  });

  it("has no hardcoded fallback secret left in the sync service source", async () => {
    const fs = await import("node:fs");
    const path = await import("node:path");
    const source = fs.readFileSync(
      path.join(process.cwd(), "src/core/services/sync.service.ts"),
      "utf8",
    );
    expect(source).not.toContain("gym-sec-" + "default");
  });
});

describe("default HTTP bind host", () => {
  afterEach(() => {
    delete process.env.GYMSYSTEM_HOST;
    delete process.env.GYMGATE_HOST;
  });

  it("defaults to loopback only", () => {
    delete process.env.GYMSYSTEM_HOST;
    delete process.env.GYMGATE_HOST;
    expect(DEFAULT_HTTP_HOST).toBe("127.0.0.1");
    expect(resolveHttpHost()).toBe("127.0.0.1");
    expect(resolveHttpHost("")).toBe("127.0.0.1");
    expect(resolveHttpHost("   ")).toBe("127.0.0.1");
  });

  it("still allows explicit network opt-in via override/env (branch sync / LAN)", () => {
    expect(resolveHttpHost("0.0.0.0")).toBe("0.0.0.0");
    process.env.GYMGATE_HOST = "0.0.0.0";
    expect(resolveHttpHost()).toBe("0.0.0.0");
    delete process.env.GYMGATE_HOST;
    process.env.GYMSYSTEM_HOST = "0.0.0.0";
    expect(resolveHttpHost()).toBe("0.0.0.0");
  });
});

describe("readAllSettings secret masking", () => {
  it("masks portal/tunnel/PIN secrets for a manager but not for owner/developer", async () => {
    const db = createTestDb();
    const { owner, manager } = await makeOwnerAndManager(db);
    writeSettingInternal(db, SETTING_KEYS.memberPortalSecret, "portal-secret-value-123");
    writeSettingInternal(db, SETTING_KEYS.tunnelToken, "tunnel-token-value-456");
    writeSettingInternal(db, "manager_override_pin", "97531");

    const managerView = readAllSettings(db, manager);
    expect(managerView[SETTING_KEYS.memberPortalSecret]).toBe("********");
    expect(managerView[SETTING_KEYS.tunnelToken]).toBe("********");
    expect(managerView["manager_override_pin"]).toBe("********");
    expect(JSON.stringify(managerView)).not.toContain("portal-secret-value-123");
    expect(JSON.stringify(managerView)).not.toContain("tunnel-token-value-456");
    expect(JSON.stringify(managerView)).not.toContain("97531");
    // Non-secret settings stay readable for the manager.
    expect(managerView[SETTING_KEYS.gymName]).toBe("Yassen Gym");

    const ownerView = readAllSettings(db, owner);
    expect(ownerView[SETTING_KEYS.memberPortalSecret]).toBe("portal-secret-value-123");
    expect(ownerView[SETTING_KEYS.tunnelToken]).toBe("tunnel-token-value-456");
    expect(ownerView["manager_override_pin"]).toBe("97531");

    const developerView = readAllSettings(db, { ...manager, isDeveloper: true });
    expect(developerView[SETTING_KEYS.tunnelToken]).toBe("tunnel-token-value-456");
  });

  it("keeps empty secrets empty (mask only when a value is set)", async () => {
    const db = createTestDb();
    const { manager } = await makeOwnerAndManager(db);
    writeSettingInternal(db, SETTING_KEYS.tunnelToken, "");
    expect(readAllSettings(db, manager)[SETTING_KEYS.tunnelToken]).toBe("");
  });

  it("does not let the mask overwrite the stored secret, and does not audit the raw secret", async () => {
    const db = createTestDb();
    const { owner, manager } = await makeOwnerAndManager(db);
    writeSettingInternal(db, SETTING_KEYS.tunnelToken, "real-tunnel-token-789");

    await updateSetting(db, manager, SETTING_KEYS.tunnelToken, "********");
    expect(readSetting(db, SETTING_KEYS.tunnelToken)).toBe("real-tunnel-token-789");

    await updateSetting(db, owner, SETTING_KEYS.tunnelToken, "brand-new-token-abc");
    expect(readSetting(db, SETTING_KEYS.tunnelToken)).toBe("brand-new-token-abc");
    const audit = db.all<{ metadata: string }>("SELECT metadata FROM audit_logs");
    expect(JSON.stringify(audit)).not.toContain("brand-new-token-abc");
    expect(JSON.stringify(audit)).not.toContain("real-tunnel-token-789");
  });
});

interface RawResponse {
  status: number;
  headers: http.IncomingHttpHeaders;
  body: string;
}

function rawRequest(
  port: number,
  method: string,
  path: string,
  headers: Record<string, string> = {},
  body?: string,
): Promise<RawResponse> {
  return new Promise((resolve, reject) => {
    const req = http.request(
      { host: "127.0.0.1", port, method, path, headers },
      (res) => {
        const chunks: Buffer[] = [];
        res.on("data", (c) => chunks.push(c as Buffer));
        res.on("end", () =>
          resolve({
            status: res.statusCode ?? 0,
            headers: res.headers,
            body: Buffer.concat(chunks).toString("utf8"),
          }),
        );
      },
    );
    req.on("error", reject);
    if (body) req.write(body);
    req.end();
  });
}

describe("whatsapp-gateway CORS / origin restriction", () => {
  it("rejects foreign origins, accepts local origins and no-Origin server calls", async () => {
    const server: http.Server = gatewayHttp.createServer(0, "127.0.0.1");
    await new Promise<void>((resolve) => server.once("listening", resolve));
    const port = (server.address() as { port: number }).port;
    try {
      // Foreign website preflight: refused, no CORS grant.
      const foreignPreflight = await rawRequest(port, "OPTIONS", "/send", {
        Origin: "https://evil.example.com",
        "Access-Control-Request-Method": "POST",
        "Access-Control-Request-Headers": "content-type",
      });
      expect(foreignPreflight.status).toBe(403);
      expect(foreignPreflight.headers["access-control-allow-origin"]).toBeUndefined();

      // Foreign website actual request (even a "simple" one): refused before handling.
      const foreignSend = await rawRequest(
        port,
        "POST",
        "/send",
        { Origin: "https://evil.example.com", "Content-Type": "text/plain" },
        JSON.stringify({ phone: "01000000000", message: "hi" }),
      );
      expect(foreignSend.status).toBe(403);
      expect(foreignSend.headers["access-control-allow-origin"]).toBeUndefined();

      const foreignHealth = await rawRequest(port, "GET", "/health", {
        Origin: "https://evil.example.com",
      });
      expect(foreignHealth.status).toBe(403);

      // Local SPA origin: preflight and actual request accepted, origin reflected (never *).
      const localPreflight = await rawRequest(port, "OPTIONS", "/send", {
        Origin: "http://127.0.0.1:8890",
        "Access-Control-Request-Method": "POST",
        "Access-Control-Request-Headers": "content-type",
      });
      expect(localPreflight.status).toBe(204);
      expect(localPreflight.headers["access-control-allow-origin"]).toBe("http://127.0.0.1:8890");

      const localHealth = await rawRequest(port, "GET", "/health", {
        Origin: "http://localhost:5173",
      });
      expect(localHealth.status).toBe(200);
      expect(localHealth.headers["access-control-allow-origin"]).toBe("http://localhost:5173");

      // Main server / gateway-spawn integration: no Origin header still works.
      const serverHealth = await rawRequest(port, "GET", "/health");
      expect(serverHealth.status).toBe(200);
      expect(serverHealth.headers["access-control-allow-origin"]).not.toBe("*");
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });
});
