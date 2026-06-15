(function initFocusGateCore(root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
    return;
  }

  root.FocusGate = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function createFocusGateCore() {
  const DEFAULT_DURATION_MINUTES = 25;
  const MAX_DURATION_MINUTES = 1440;

  function isSessionActive(sessionEndsAt, now = Date.now()) {
    return Number.isFinite(sessionEndsAt) && sessionEndsAt > now;
  }

  function parseHttpUrl(value) {
    try {
      const url = new URL(value);
      return url.protocol === "http:" || url.protocol === "https:" ? url : null;
    } catch {
      return null;
    }
  }

  function getReturnUrl(value) {
    const url = parseHttpUrl(value);
    return url ? url.href : "";
  }

  function normalizeHost(value) {
    return String(value)
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, "")
      .replace(/^www\./, "")
      .split("/")[0]
      .split(":")[0];
  }

  function normalizeSite(value) {
    return normalizeHost(value).replace(/[^a-z0-9.-]/g, "");
  }

  function isHostBlocked(hostname, blockedSites) {
    const normalizedHost = normalizeHost(hostname);

    return blockedSites.some((site) => {
      const blockedHost = normalizeHost(site);
      return normalizedHost === blockedHost || normalizedHost.endsWith(`.${blockedHost}`);
    });
  }

  function buildFocusPath(targetUrl, sessionEndsAt) {
    const params = new URLSearchParams({
      site: targetUrl.hostname,
      until: String(sessionEndsAt),
      returnUrl: targetUrl.href
    });

    return `focus.html?${params.toString()}`;
  }

  function clampDuration(value) {
    return Math.max(
      1,
      Math.min(MAX_DURATION_MINUTES, Number(value) || DEFAULT_DURATION_MINUTES)
    );
  }

  function formatRemaining(ms, options = {}) {
    const totalSeconds = Math.ceil(ms / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    if (options.includeHours && hours > 0) {
      return `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
    }

    const totalMinutes = options.includeHours ? minutes : Math.floor(totalSeconds / 60);
    return `${totalMinutes}:${String(seconds).padStart(2, "0")}`;
  }

  return {
    DEFAULT_DURATION_MINUTES,
    MAX_DURATION_MINUTES,
    buildFocusPath,
    clampDuration,
    formatRemaining,
    getReturnUrl,
    isHostBlocked,
    isSessionActive,
    normalizeHost,
    normalizeSite,
    parseHttpUrl
  };
});
