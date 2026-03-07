"use strict";
/* background.js – service worker */
importScripts("shared.js");

/* findMatchingSite() is provided by shared.js (loaded via importScripts above) */

/* ---- In-memory sites cache (avoids redundant chrome.storage.sync reads) ---- */
let _cachedSites = null;

async function getCachedSites() {
  if (_cachedSites === null) {
    const data = await chrome.storage.sync.get("sites");
    _cachedSites = validateSites(data.sites);
  }
  return _cachedSites;
}

/**
 * Update the extension badge for a specific tab to indicate status.
 */
async function updateBadgeForTab(tabId) {
  try {
    const tab = await chrome.tabs.get(tabId);
    if (!tab.url) return;

    const url = new URL(tab.url);
    const hostname = url.hostname;
    if (!hostname) return;

    const sites = await getCachedSites();

    const match = findMatchingSite(hostname, sites);

    if (match && (match.settings.invert || match.settings.monochrome)) {
      // Rule exists — check if we have host permission
      const origins = hostToOrigins(hostname);
      const permitted = origins.length > 0 &&
        await chrome.permissions.contains({ origins });

      if (permitted) {
        const text = match.settings.monochrome && match.settings.invert ? "I+M" : "ON";
        await chrome.action.setBadgeText({ text, tabId });
        await chrome.action.setBadgeBackgroundColor({ color: "#4CAF50", tabId });

      } else {
        // Rule exists but permission missing — orange warning
        await chrome.action.setBadgeText({ text: "!", tabId });
        await chrome.action.setBadgeBackgroundColor({ color: "#FF9800", tabId });

      }
    } else {
      await chrome.action.setBadgeText({ text: "", tabId });

    }
  } catch (e) {

  }
}

// Update badge when tabs are activated or updated
chrome.tabs.onActivated.addListener(({ tabId }) => {

  updateBadgeForTab(tabId);
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, _tab) => {
  if (changeInfo.status === "complete" || changeInfo.url) {

    updateBadgeForTab(tabId);
  }
});

// Update cache + all tabs when settings change, backup to server
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "sync" && changes.sites) {
    _cachedSites = changes.sites.newValue || {};

    chrome.tabs.query({}, (tabs) => {
      for (const tab of tabs) {
        updateBadgeForTab(tab.id);
      }
    });
  }
});
