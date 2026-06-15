const DEFAULT_STATE = {
  blockedSites: [],
  sessionEndsAt: 0
};

chrome.runtime.onInstalled.addListener(async () => {
  const state = await chrome.storage.local.get(DEFAULT_STATE);
  await chrome.storage.local.set({
    blockedSites: Array.isArray(state.blockedSites) ? state.blockedSites : [],
    sessionEndsAt: Number(state.sessionEndsAt) || 0
  });
});

chrome.webNavigation.onBeforeNavigate.addListener(async (details) => {
  if (details.frameId !== 0 || !details.tabId || details.tabId < 0) {
    return;
  }

  const targetUrl = parseHttpUrl(details.url);
  if (!targetUrl) {
    return;
  }

  const state = await chrome.storage.local.get(DEFAULT_STATE);
  const sessionEndsAt = Number(state.sessionEndsAt) || 0;

  if (!isSessionActive(sessionEndsAt)) {
    if (sessionEndsAt > 0) {
      await chrome.storage.local.set({ sessionEndsAt: 0 });
    }
    return;
  }

  const blockedSites = Array.isArray(state.blockedSites) ? state.blockedSites : [];
  if (!isHostBlocked(targetUrl.hostname, blockedSites)) {
    return;
  }

  const focusUrl = buildFocusUrl(targetUrl, sessionEndsAt);

  if (details.url !== focusUrl) {
    await chrome.tabs.update(details.tabId, { url: focusUrl });
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type !== "CHECK_CURRENT_TAB") {
    return false;
  }

  checkCurrentTab().then(sendResponse);
  return true;
});

async function checkCurrentTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id || !tab.url) {
    return { redirected: false };
  }

  const targetUrl = parseHttpUrl(tab.url);
  if (!targetUrl) {
    return { redirected: false };
  }

  const state = await chrome.storage.local.get(DEFAULT_STATE);
  const sessionEndsAt = Number(state.sessionEndsAt) || 0;
  const blockedSites = Array.isArray(state.blockedSites) ? state.blockedSites : [];

  if (!isSessionActive(sessionEndsAt) || !isHostBlocked(targetUrl.hostname, blockedSites)) {
    return { redirected: false };
  }

  await chrome.tabs.update(tab.id, {
    url: buildFocusUrl(targetUrl, sessionEndsAt)
  });

  return { redirected: true };
}

function isSessionActive(sessionEndsAt) {
  return Number.isFinite(sessionEndsAt) && sessionEndsAt > Date.now();
}

function parseHttpUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:" ? url : null;
  } catch {
    return null;
  }
}

function isHostBlocked(hostname, blockedSites) {
  const normalizedHost = normalizeHost(hostname);

  return blockedSites.some((site) => {
    const blockedHost = normalizeHost(site);
    return normalizedHost === blockedHost || normalizedHost.endsWith(`.${blockedHost}`);
  });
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

function buildFocusUrl(targetUrl, sessionEndsAt) {
  const params = new URLSearchParams({
    site: targetUrl.hostname,
    until: String(sessionEndsAt),
    returnUrl: targetUrl.href
  });

  return chrome.runtime.getURL(`focus.html?${params.toString()}`);
}
