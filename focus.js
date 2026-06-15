const params = new URLSearchParams(window.location.search);
const site = params.get("site");
const until = Number(params.get("until")) || 0;
const returnUrl = getReturnUrl(params.get("returnUrl"));
const message = document.querySelector("#message");
const countdown = document.querySelector("#countdown");
let hasRedirected = false;

if (site) {
  message.textContent = `${site} is blocked during your focus session.`;
}

updateCountdown();
setInterval(updateCountdown, 1000);

function updateCountdown() {
  const remainingMs = Math.max(0, until - Date.now());

  if (remainingMs === 0) {
    countdown.textContent = returnUrl
      ? "Session complete. Returning to your page..."
      : "Session complete. You can go back now.";

    if (returnUrl && !hasRedirected) {
      hasRedirected = true;
      window.location.replace(returnUrl);
    }

    return;
  }

  countdown.textContent = `${formatRemaining(remainingMs)} left`;
}

function formatRemaining(ms) {
  const totalSeconds = Math.ceil(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }

  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

function getReturnUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:" ? url.href : "";
  } catch {
    return "";
  }
}
