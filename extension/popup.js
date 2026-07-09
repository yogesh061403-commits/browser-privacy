// ---------------------------------------------------------------------------
// Browser Privacy Score — Extension Popup Logic
// ---------------------------------------------------------------------------
// This function is injected directly into the active tab via
// chrome.scripting.executeScript, so it must be fully self-contained
// (no references to variables outside its own body).
function checkPermissionsInPage() {
  const PERMISSIONS_API_NAME = {
    camera: "camera",
    microphone: "microphone",
    geolocation: "geolocation",
    notifications: "notifications",
    clipboardRead: "clipboard-read",
  };

  return (async () => {
    const result = {};
    for (const key of Object.keys(PERMISSIONS_API_NAME)) {
      try {
        if (!navigator.permissions || !navigator.permissions.query) {
          result[key] = "unsupported";
          continue;
        }
        const status = await navigator.permissions.query({ name: PERMISSIONS_API_NAME[key] });
        result[key] = status.state;
      } catch (err) {
        result[key] = "unsupported";
      }
    }
    return result;
  })();
}

const ICONS = {
  camera: "📷",
  microphone: "🎙️",
  geolocation: "📍",
  notifications: "🔔",
  clipboardRead: "📋",
};

function badgeLabel(state) {
  if (state === "granted") return "Granted";
  if (state === "denied") return "Denied";
  if (state === "prompt") return "Not Decided";
  return "Not Supported";
}

function renderScore(currentStates) {
  const { score, level, levelColor } = calculatePrivacyScore(currentStates);
  document.getElementById("score-value").textContent = score;

  const levelEl = document.getElementById("score-level");
  levelEl.textContent = level;
  levelEl.className = `score-level ${levelColor}`;

  const circumference = 326.7;
  const offset = circumference - (score / 100) * circumference;
  const ring = document.getElementById("ring-fill");
  ring.style.strokeDashoffset = offset;
  const colorMap = { green: "#22C55E", amber: "#F5A524", red: "#EF4444" };
  ring.style.stroke = colorMap[levelColor];
}

function renderPermissionList(currentStates) {
  const { breakdown } = calculatePrivacyScore(currentStates);
  const list = document.getElementById("permission-list");
  list.innerHTML = "";

  breakdown.forEach(({ key, label, state, tip }) => {
    const card = document.createElement("div");
    card.className = "perm-card";

    const icon = document.createElement("div");
    icon.className = "perm-icon";
    icon.textContent = ICONS[key];

    const info = document.createElement("div");
    info.className = "perm-info";
    const name = document.createElement("div");
    name.className = "perm-name";
    name.textContent = label;
    const tipEl = document.createElement("div");
    tipEl.className = "perm-tip";
    tipEl.textContent = state === "granted" ? tip : (state === "denied" ? "Blocked — good." : "Site hasn't asked yet.");
    info.appendChild(name);
    info.appendChild(tipEl);

    const badge = document.createElement("span");
    badge.className = `perm-badge ${state}`;
    badge.textContent = badgeLabel(state);

    card.appendChild(icon);
    card.appendChild(info);
    card.appendChild(badge);
    list.appendChild(card);
  });
}

async function init() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const originLabel = document.getElementById("origin-label");

  if (!tab || !tab.url || !/^https?:/.test(tab.url)) {
    originLabel.textContent = "Unsupported page";
    document.querySelector(".score-display").classList.add("hidden");
    document.getElementById("unsupported-msg").classList.remove("hidden");
    return;
  }

  originLabel.textContent = new URL(tab.url).origin;

  try {
    const [{ result }] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: checkPermissionsInPage,
    });
    renderScore(result);
    renderPermissionList(result);
  } catch (err) {
    document.querySelector(".score-display").classList.add("hidden");
    document.getElementById("unsupported-msg").classList.remove("hidden");
  }
}

document.addEventListener("DOMContentLoaded", init);
