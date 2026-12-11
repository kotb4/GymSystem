import { afterEach, describe, expect, it } from "vitest";
import { DEFAULT_HTTP_HOST, resolveHttpHost } from "../server/config";

/**
 * Regression tests for the bind-host default: loopback-only (127.0.0.1) so a
 * single-branch install is not LAN/Tailscale-reachable by default. Network
 * exposure (branch sync / LAN clients) is an explicit GYMGATE_HOST /
 * GYMSYSTEM_HOST opt-in; first-run setup stays loopback-guarded either way.
 */

afterEach(() => {
  delete process.env.GYMSYSTEM_HOST;
  delete process.env.GYMGATE_HOST;
});

describe("default HTTP host", () => {
  it("defaults to 127.0.0.1 when nothing is set", () => {
    delete process.env.GYMSYSTEM_HOST;
    delete process.env.GYMGATE_HOST;
    expect(resolveHttpHost()).toBe("127.0.0.1");
    expect(DEFAULT_HTTP_HOST).toBe("127.0.0.1");
  });

  it("honours an explicit override (e.g. opting into 0.0.0.0 for branch sync)", () => {
    expect(resolveHttpHost("0.0.0.0")).toBe("0.0.0.0");
    expect(resolveHttpHost("127.0.0.1")).toBe("127.0.0.1");
  });

  it("reads the GYMSYSTEM_HOST / GYMGATE_HOST env overrides", () => {
    process.env.GYMSYSTEM_HOST = "0.0.0.0";
    expect(resolveHttpHost()).toBe("0.0.0.0");
    delete process.env.GYMSYSTEM_HOST;
    process.env.GYMGATE_HOST = "0.0.0.0";
    expect(resolveHttpHost()).toBe("0.0.0.0");
  });

  it("falls back to loopback when the override is empty/whitespace", () => {
    expect(resolveHttpHost("")).toBe("127.0.0.1");
    expect(resolveHttpHost("   ")).toBe("127.0.0.1");
    process.env.GYMSYSTEM_HOST = "";
    expect(resolveHttpHost()).toBe("127.0.0.1");
  });
});
