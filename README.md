# Browser Privacy Score

A beginner-friendly cybersecurity mini-project: scores a website's privacy
exposure based on real, live browser permissions it currently holds —
camera, microphone, location, notifications, and clipboard access.

Two versions are included, and together they teach an important browser
security concept: **a webpage can only ever check its own permissions — it
can never see what another site can access.** Only a browser extension can
cross that boundary (with the user's install consent), which is why real
tools like this ship as extensions.

## What Students Learn

- The browser's **Permissions API** (`navigator.permissions.query`) — how
  sites' standing access to sensitive hardware/data can be inspected
- Rule-based risk scoring (same pattern as the phishing/password projects)
- The **same-origin security boundary**: why a plain webpage can only ever
  check itself, and why extensions need special permission to cross tabs
- Manifest V3 Chrome extension structure (`chrome.scripting.executeScript`)
- Practical privacy hygiene: reviewing and revoking granted permissions

## Project Structure

```
browser_privacy_score/
├── extension/                 # Chrome extension — checks ANY active tab
│   ├── manifest.json
│   ├── popup.html
│   ├── popup.css
│   ├── popup.js
│   ├── privacyScore.js        # shared scoring engine
│   └── icons/
│       ├── icon16.png
│       ├── icon48.png
│       └── icon128.png
└── webapp/                    # Standalone demo page — checks only itself
    ├── index.html
    ├── style.css
    ├── script.js
    └── privacyScore.js        # same scoring engine, duplicated (extensions
                                # can't load files from outside their package)
```

## How the Scoring Works

Five permissions are checked, each worth an equal share of 100 points:

| Permission | Weight | Granted | Not Decided | Denied |
|---|---|---|---|---|
| Camera | 20 pts | 0 pts | 10 pts | 20 pts |
| Microphone | 20 pts | 0 pts | 10 pts | 20 pts |
| Location | 20 pts | 0 pts | 10 pts | 20 pts |
| Notifications | 20 pts | 0 pts | 10 pts | 20 pts |
| Clipboard Read | 20 pts | 0 pts | 10 pts | 20 pts |

- **80-100** → Excellent
- **60-79** → Good
- **40-59** → Fair
- **Below 40** → Poor

If the browser doesn't support checking a given permission, it's excluded
from scoring entirely rather than penalized.

## Running the Web App (no install needed)

Just open `webapp/index.html` directly in a browser (double-click it, or
right-click → Open with → your browser). No server required.

Click **"Request"** next to any permission to trigger a real browser
permission prompt, then watch the score update live. This is the safest way
for students to see the mechanism in action without needing to install
anything.

## Installing the Chrome Extension

1. Open Chrome and go to `chrome://extensions`
2. Turn on **Developer mode** (top-right toggle)
3. Click **Load unpacked**
4. Select the `extension/` folder
5. Pin the extension (puzzle-piece icon in the toolbar → pin "Browser Privacy Score")
6. Visit any real website, then click the extension icon to see its live score

> Browser internal pages (`chrome://...`) and the New Tab page can't be
> scanned — extensions aren't allowed to inspect those for security reasons.
> Try it on a regular site like a news or shopping website instead.

## Extending This Project (Ideas for Students)

- Add more permissions to check (e.g. `midi`, `background-sync`, `persistent-storage`)
- Add a scan history using `chrome.storage.local`, so students can compare
  scores across the sites they visit most
- Add a "fix it" button that opens Chrome's site settings page directly
  (`chrome://settings/content/siteDetails?site=...`)
- Style a badge on the extension icon itself showing the numeric score,
  using `chrome.action.setBadgeText`
