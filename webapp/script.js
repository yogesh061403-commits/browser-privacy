// ---------------------------------------------------------------------------
// Browser Privacy Score — Web App Logic
// Checks real permission grants for THIS page's origin using the Permissions
// API, lets the user trigger real permission prompts, and recalculates the
// score live as permissions change (including changes made in browser
// settings, thanks to PermissionStatus.onchange).
// ---------------------------------------------------------------------------

const ICONS = {
  camera: "📷",
  microphone: "🎙️",
  geolocation: "📍",
  notifications: "🔔",
  clipboardRead: "📋",
};

const PERMISSIONS_API_NAME = {
  camera: "camera",
  microphone: "microphone",
  geolocation: "geolocation",
  notifications: "notifications",
  clipboardRead: "clipboard-read",
};

let currentStates = {};
const statusRefs = {}; // key -> PermissionStatus object (for onchange)

document.getElementById("origin-label").textContent = window.location.origin || "this page";

async function queryPermission(key) {
  const apiName = PERMISSIONS_API_NAME[key];
  try {
    if (!navigator.permissions || !navigator.permissions.query) return "unsupported";
    const status = await navigator.permissions.query({ name: apiName });
    statusRefs[key] = status;
    status.onchange = () => {
      currentStates[key] = status.state;
      renderAll();
    };
    return status.state; // "granted" | "denied" | "prompt"
  } catch (err) {
    return "unsupported";
  }
}

async function refreshAllStates() {
  const keys = Object.keys(PERMISSIONS_API_NAME);
  const results = await Promise.all(keys.map(queryPermission));
  keys.forEach((key, i) => { currentStates[key] = results[i]; });
  renderAll();
}

function renderScore() {
  const { score, level, levelColor } = calculatePrivacyScore(currentStates);
  document.getElementById("score-value").textContent = score;

  const levelEl = document.getElementById("score-level");
  levelEl.textContent = `${level} Privacy Posture`;
  levelEl.className = `score-level ${levelColor}`;

  const circumference = 326.7; // 2 * PI * 52
  const offset = circumference - (score / 100) * circumference;
  const ring = document.getElementById("ring-fill");
  ring.style.strokeDashoffset = offset;
  const colorMap = { green: "#22C55E", amber: "#F5A524", red: "#EF4444" };
  ring.style.stroke = colorMap[levelColor];
}

function badgeLabel(state) {
  if (state === "granted") return "Granted";
  if (state === "denied") return "Denied";
  if (state === "prompt") return "Not Decided";
  return "Not Supported";
}

function renderPermissionGrid() {
  const { breakdown } = calculatePrivacyScore(currentStates);
  const grid = document.getElementById("permission-grid");
  grid.innerHTML = "";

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
    tipEl.textContent = state === "denied" ? "Access is currently blocked. Good." : tip;
    info.appendChild(name);
    info.appendChild(tipEl);

    const badge = document.createElement("span");
    badge.className = `perm-badge ${state}`;
    badge.textContent = badgeLabel(state);

    card.appendChild(icon);
    card.appendChild(info);
    card.appendChild(badge);

    if (state === "prompt") {
      const btn = document.createElement("button");
      btn.className = "perm-action";
      btn.textContent = "Request";
      btn.onclick = () => requestPermission(key);
      card.appendChild(btn);
    } else if (state === "granted") {
      const btn = document.createElement("button");
      btn.className = "perm-action";
      btn.textContent = "How to revoke";
      btn.onclick = () => alert("Click the lock/info icon in your address bar → Site settings → set this permission back to 'Ask' or 'Block'.");
      card.appendChild(btn);
    }

    grid.appendChild(card);
  });
}

function renderAll() {
  renderScore();
  renderPermissionGrid();
}

// ---------------------------------------------------------------------------
// Real permission request triggers
// ---------------------------------------------------------------------------

async function requestPermission(key) {
  try {
    if (key === "camera" || key === "microphone") {
      const constraints = key === "camera" ? { video: true } : { audio: true };
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      stream.getTracks().forEach((t) => t.stop()); // release device immediately
    } else if (key === "geolocation") {
      await new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 8000 });
      });
    } else if (key === "notifications") {
      await Notification.requestPermission();
    } else if (key === "clipboardRead") {
      await navigator.clipboard.readText();
    }
  } catch (err) {
    // User denied, or device unavailable — that's fine, state will reflect it
  }
  await refreshAllStates();
}

refreshAllStates();
