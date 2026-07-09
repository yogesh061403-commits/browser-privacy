/**
 * Browser Privacy Score — Shared Scoring Logic
 * -----------------------------------------------
 * This file is intentionally duplicated in /extension and /webapp so each
 * can run standalone (Chrome extensions can't reference files outside their
 * own package). The logic itself is the single source of truth — if you
 * change scoring rules, update it in both places.
 *
 * WHAT THIS TEACHES:
 * - How the browser's Permissions API exposes what a site can access
 * - Rule-based risk scoring (same pattern as the phishing/password projects)
 * - Why "granted" access is a privacy cost even if the user doesn't notice
 */

// Each permission has an equal weight. Total = 100 when every permission
// considered is in its safest state.
const PERMISSION_CONFIG = [
  {
    key: "camera",
    label: "Camera",
    tip: "This site can turn on your camera without asking again. Revoke it in site settings if you don't expect video features here.",
  },
  {
    key: "microphone",
    label: "Microphone",
    tip: "This site can record audio without asking again. Only keep this granted for sites that genuinely need voice/video calls.",
  },
  {
    key: "geolocation",
    label: "Location",
    tip: "This site knows your approximate physical location. Revoke it unless the site needs directions or local results.",
  },
  {
    key: "notifications",
    label: "Notifications",
    tip: "This site can send you push notifications at any time, even when the tab is closed.",
  },
  {
    key: "clipboardRead",
    label: "Clipboard Read",
    tip: "This site can read whatever you last copied — including passwords or personal data on your clipboard.",
  },
];

const WEIGHT_PER_PERMISSION = 100 / PERMISSION_CONFIG.length;

/**
 * state: "granted" | "denied" | "prompt" | "unsupported"
 * - granted     -> full risk exposure    -> 0 points
 * - prompt      -> could be granted any time with one click -> half points
 * - denied      -> no exposure           -> full points
 * - unsupported -> excluded from scoring entirely (browser doesn't expose it)
 */
function scoreForState(state) {
  if (state === "denied") return 1;
  if (state === "prompt") return 0.5;
  if (state === "granted") return 0;
  return null; // unsupported -> excluded
}

function calculatePrivacyScore(permissionStates) {
  let totalWeight = 0;
  let earned = 0;
  const breakdown = [];

  PERMISSION_CONFIG.forEach(({ key, label, tip }) => {
    const state = permissionStates[key] || "unsupported";
    const factor = scoreForState(state);

    if (factor !== null) {
      totalWeight += WEIGHT_PER_PERMISSION;
      earned += WEIGHT_PER_PERMISSION * factor;
    }

    breakdown.push({ key, label, state, tip, counted: factor !== null });
  });

  const score = totalWeight > 0 ? Math.round((earned / totalWeight) * 100) : 100;

  let level, levelColor;
  if (score >= 80) { level = "Excellent"; levelColor = "green"; }
  else if (score >= 60) { level = "Good"; levelColor = "green"; }
  else if (score >= 40) { level = "Fair"; levelColor = "amber"; }
  else { level = "Poor"; levelColor = "red"; }

  return { score, level, levelColor, breakdown };
}

// Export for both CommonJS (Node testing) and plain <script> browser usage
if (typeof module !== "undefined" && module.exports) {
  module.exports = { calculatePrivacyScore, PERMISSION_CONFIG };
}
