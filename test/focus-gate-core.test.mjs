import { describe, expect, it } from "vitest";
import FocusGate from "../focus-gate-core.js";

describe("FocusGate core helpers", () => {
  it("normalizes user-entered blocked sites", () => {
    expect(FocusGate.normalizeSite("https://www.YouTube.com/watch?v=123")).toBe("youtube.com");
    expect(FocusGate.normalizeSite(" reddit.com:443 ")).toBe("reddit.com");
  });

  it("matches blocked root domains and subdomains", () => {
    const blockedSites = ["youtube.com", "x.com"];

    expect(FocusGate.isHostBlocked("youtube.com", blockedSites)).toBe(true);
    expect(FocusGate.isHostBlocked("m.youtube.com", blockedSites)).toBe(true);
    expect(FocusGate.isHostBlocked("notyoutube.com", blockedSites)).toBe(false);
  });

  it("accepts only http and https URLs", () => {
    expect(FocusGate.parseHttpUrl("https://example.com/path").href).toBe("https://example.com/path");
    expect(FocusGate.parseHttpUrl("chrome://extensions")).toBeNull();
    expect(FocusGate.parseHttpUrl("not a url")).toBeNull();
  });

  it("builds a focus redirect path with the original target URL", () => {
    const targetUrl = new URL("https://www.youtube.com/watch?v=abc");
    const path = FocusGate.buildFocusPath(targetUrl, 12345);
    const redirectUrl = new URL(path, "chrome-extension://extension-id/");

    expect(redirectUrl.pathname).toBe("/focus.html");
    expect(redirectUrl.searchParams.get("site")).toBe("www.youtube.com");
    expect(redirectUrl.searchParams.get("until")).toBe("12345");
    expect(redirectUrl.searchParams.get("returnUrl")).toBe("https://www.youtube.com/watch?v=abc");
  });

  it("validates return URLs before redirecting back", () => {
    expect(FocusGate.getReturnUrl("https://example.com/page")).toBe("https://example.com/page");
    expect(FocusGate.getReturnUrl("javascript:alert(1)")).toBe("");
    expect(FocusGate.getReturnUrl("chrome://extensions")).toBe("");
  });

  it("clamps focus durations to the supported range", () => {
    expect(FocusGate.clampDuration("15")).toBe(15);
    expect(FocusGate.clampDuration("0")).toBe(25);
    expect(FocusGate.clampDuration("-10")).toBe(1);
    expect(FocusGate.clampDuration("2000")).toBe(1440);
  });

  it("formats remaining time for popup and focus page displays", () => {
    expect(FocusGate.formatRemaining(61_000)).toBe("1:01");
    expect(FocusGate.formatRemaining(3_661_000, { includeHours: true })).toBe("1:01:01");
  });

  it("checks whether a focus session is active", () => {
    expect(FocusGate.isSessionActive(2000, 1000)).toBe(true);
    expect(FocusGate.isSessionActive(1000, 1000)).toBe(false);
    expect(FocusGate.isSessionActive(0, 1000)).toBe(false);
  });
});
