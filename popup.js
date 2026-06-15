const DEFAULT_STATE = {
  blockedSites: [],
  durationMinutes: 25,
  sessionEndsAt: 0
};

const siteForm = document.querySelector("#siteForm");
const siteInput = document.querySelector("#siteInput");
const blockedSitesList = document.querySelector("#blockedSites");
const emptyState = document.querySelector("#emptyState");
const sessionForm = document.querySelector("#sessionForm");
const durationInput = document.querySelector("#durationInput");
const startButton = document.querySelector("#startButton");
const stopButton = document.querySelector("#stopButton");
const sessionTitle = document.querySelector("#sessionTitle");
const sessionSubtitle = document.querySelector("#sessionSubtitle");

let state = { ...DEFAULT_STATE };
let timerId = 0;

document.addEventListener("DOMContentLoaded", init);

siteForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const site = normalizeSite(siteInput.value);
  if (!site) {
    siteInput.focus();
    return;
  }

  const blockedSites = Array.from(new Set([...state.blockedSites, site])).sort();
  await saveState({ blockedSites });
  siteInput.value = "";
  siteInput.focus();
});

sessionForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (state.blockedSites.length === 0) {
    siteInput.focus();
    return;
  }

  const minutes = clampDuration(durationInput.value);
  const sessionEndsAt = Date.now() + minutes * 60 * 1000;
  await saveState({ durationMinutes: minutes, sessionEndsAt });

  chrome.runtime.sendMessage({ type: "CHECK_CURRENT_TAB" });
});

stopButton.addEventListener("click", async () => {
  await saveState({ sessionEndsAt: 0 });
});

async function init() {
  const storedState = await chrome.storage.local.get([
    "blockedSites",
    "durationMinutes",
    "sessionEndsAt"
  ]);

  state = { ...DEFAULT_STATE, ...storedState };
  state.blockedSites = Array.isArray(state.blockedSites) ? state.blockedSites : [];
  state.sessionEndsAt = Number(state.sessionEndsAt) || 0;
  state.durationMinutes = getStoredDuration(storedState);
  render();
}

async function saveState(nextState) {
  state = { ...state, ...nextState };
  await chrome.storage.local.set(nextState);
  render();
}

function render() {
  renderSites();
  renderSession();
}

function renderSites() {
  blockedSitesList.replaceChildren();

  state.blockedSites.forEach((site) => {
    const item = document.createElement("li");
    const label = document.createElement("span");
    const removeButton = document.createElement("button");

    label.textContent = site;
    removeButton.className = "remove";
    removeButton.type = "button";
    removeButton.textContent = "x";
    removeButton.title = `Remove ${site}`;
    removeButton.setAttribute("aria-label", `Remove ${site}`);
    removeButton.addEventListener("click", async () => {
      const blockedSites = state.blockedSites.filter((entry) => entry !== site);
      await saveState({ blockedSites });
    });

    item.append(label, removeButton);
    blockedSitesList.append(item);
  });

  emptyState.hidden = state.blockedSites.length > 0;
}

function renderSession() {
  clearInterval(timerId);

  if (isSessionActive()) {
    durationInput.value = String(getDisplayDuration());
    startButton.hidden = true;
    stopButton.hidden = false;
    durationInput.disabled = true;
    siteInput.disabled = true;
    sessionTitle.textContent = "Focus mode is on";
    updateCountdown();
    timerId = setInterval(updateCountdown, 1000);
    return;
  }

  startButton.hidden = false;
  stopButton.hidden = true;
  durationInput.disabled = false;
  siteInput.disabled = false;
  durationInput.value = String(state.durationMinutes);
  sessionTitle.textContent = "Ready to focus";
  sessionSubtitle.textContent = "Choose sites, set a timer, and start a block session.";

  if (state.sessionEndsAt > 0) {
    saveState({ sessionEndsAt: 0 });
  }
}

function updateCountdown() {
  const remainingMs = Math.max(0, state.sessionEndsAt - Date.now());

  if (remainingMs === 0) {
    saveState({ sessionEndsAt: 0 });
    return;
  }

  sessionSubtitle.textContent = `${formatRemaining(remainingMs)} remaining. Blocked pages redirect to Focus.`;
}

function isSessionActive() {
  return Number.isFinite(state.sessionEndsAt) && state.sessionEndsAt > Date.now();
}

function getStoredDuration(storedState) {
  if (Number.isFinite(storedState.durationMinutes)) {
    return clampDuration(state.durationMinutes);
  }

  if (isSessionActive()) {
    return Math.max(1, Math.ceil((state.sessionEndsAt - Date.now()) / 60000));
  }

  return DEFAULT_STATE.durationMinutes;
}

function getDisplayDuration() {
  if (Number.isFinite(state.durationMinutes)) {
    return clampDuration(state.durationMinutes);
  }

  return Math.max(1, Math.ceil((state.sessionEndsAt - Date.now()) / 60000));
}

function clampDuration(value) {
  return Math.max(1, Math.min(1440, Number(value) || DEFAULT_STATE.durationMinutes));
}

function normalizeSite(value) {
  return String(value)
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .split("/")[0]
    .split(":")[0]
    .replace(/[^a-z0-9.-]/g, "");
}

function formatRemaining(ms) {
  const totalSeconds = Math.ceil(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}
