// ReqPulse — background service worker
// The extension has no popup: clicking the toolbar icon always opens (or
// focuses, if already open) the full app as a normal browser tab.

const DEFAULT_SETTINGS = {
  theme: "auto",       // "light" | "dark" | "auto"
  language: "en",      // "en" | "vi"
  fontSize: "md",      // "sm" | "md" | "lg"
  glass: "medium",     // "off" | "low" | "medium" | "high"
  timeout: 30
};

chrome.runtime.onInstalled.addListener(async (details) => {
  if (details.reason === "install") {
    const existing = await chrome.storage.local.get(["settings"]);
    if (!existing.settings) {
      await chrome.storage.local.set({ settings: DEFAULT_SETTINGS, history: [], collections: [] });
    }
  }
});

async function openOrFocusApp() {
  const appUrl = chrome.runtime.getURL("app.html");
  try {
    const matches = await chrome.tabs.query({ url: appUrl + "*" });
    if (matches && matches.length > 0) {
      const tab = matches[0];
      await chrome.tabs.update(tab.id, { active: true });
      try { await chrome.windows.update(tab.windowId, { focused: true }); } catch (e) { /* ignore */ }
      return;
    }
  } catch (e) {
    // querying can fail in rare cases — fall through and open a fresh tab.
  }
  await chrome.tabs.create({ url: appUrl });
}

chrome.action.onClicked.addListener(() => {
  openOrFocusApp();
});
