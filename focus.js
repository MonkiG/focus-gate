const params = new URLSearchParams(window.location.search);
const site = params.get("site");
const until = Number(params.get("until")) || 0;
const returnUrl = FocusGate.getReturnUrl(params.get("returnUrl"));
const message = document.querySelector("#message");
const countdown = document.querySelector("#countdown");
let hasRedirected = false;

if (site) {
  message.textContent = `${site} is blocked during your focus session.`;
}

updateCountdown();
setInterval(updateCountdown, 1000);

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== "local" || !changes.sessionEndsAt) {
    return;
  }

  const sessionEndsAt = Number(changes.sessionEndsAt.newValue) || 0;
  if (sessionEndsAt <= Date.now()) {
    countdown.textContent = returnUrl
      ? "Session closed. Returning to your page..."
      : "Session closed. You can go back now.";
    redirectToOriginalPage();
  }
});

function updateCountdown() {
  const remainingMs = Math.max(0, until - Date.now());

  if (remainingMs === 0) {
    countdown.textContent = returnUrl
      ? "Session complete. Returning to your page..."
      : "Session complete. You can go back now.";

    redirectToOriginalPage();

    return;
  }

  countdown.textContent = `${FocusGate.formatRemaining(remainingMs, { includeHours: true })} left`;
}

function redirectToOriginalPage() {
  if (!returnUrl || hasRedirected) {
    return;
  }

  hasRedirected = true;
  window.location.replace(returnUrl);
}
