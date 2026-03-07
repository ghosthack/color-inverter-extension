"use strict";
/* popup.js */
/* findMatchingSite() is provided by shared.js (loaded before this script) */

const $noSite = document.getElementById("no-site");
const $siteControls = document.getElementById("site-controls");
const $domainLabel = document.getElementById("domain-label");
const $permissionRow = document.getElementById("permission-row");
const $btnAllow = document.getElementById("btn-allow");
const $toggleInvert = document.getElementById("toggle-invert");
const $toggleMonochrome = document.getElementById("toggle-monochrome");
const $matchInfo = document.getElementById("match-info");
const $matchedDomain = document.getElementById("matched-domain");
const $openOptions = document.getElementById("open-options");
const $quickAddRow = document.getElementById("quick-add-row");
const $btnQuickAdd = document.getElementById("btn-quick-add");
const $themeToggle = document.getElementById("theme-toggle");
const $canvasProtectRow = document.getElementById("canvas-protect-row");
const $toggleCanvasProtect = document.getElementById("toggle-canvas-protect");

/** All control rows that should be hidden until permission is granted. */
const $controlRows = document.querySelectorAll(".control-row");

let currentHostname = "";
let currentSites = {};
let _activeTabId = null;

/**
 * Get the active tab's hostname.
 */
async function getActiveTabHostname() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  _activeTabId = tab?.id || null;
  if (!tab || !tab.url) return null;
  try {
    const url = new URL(tab.url);
    return url.hostname || null;
  } catch {
    return null;
  }
}

/** Reload the active tab so the content script gets injected after permission grant. */
function reloadActiveTab() {
  if (_activeTabId) {
    chrome.tabs.reload(_activeTabId);
  }
}

/**
 * Check if we already have host permission for the current hostname.
 */
async function hasPermission(hostname) {
  if (!hostname) return false;
  var origins = hostToOrigins(hostname);
  if (origins.length === 0) return false;
  return chrome.permissions.contains({ origins: origins });
}

/**
 * Show or hide the toggle control rows.
 */
function setControlsVisible(visible) {
  for (const row of $controlRows) {
    row.classList.toggle("hidden", !visible);
  }
}

/**
 * Refresh the popup UI from storage.
 */
async function refreshUI() {
  currentHostname = await getActiveTabHostname();

  if (!currentHostname) {
    $noSite.classList.remove("hidden");
    $siteControls.classList.add("hidden");
    return;
  }

  $noSite.classList.add("hidden");
  $siteControls.classList.remove("hidden");
  $domainLabel.textContent = currentHostname;

  const data = await chrome.storage.sync.get("sites");
  currentSites = validateSites(data.sites);

  const match = findMatchingSite(currentHostname, currentSites);
  const permitted = await hasPermission(currentHostname);

  // ── Phase 1: No host permission ──
  if (!permitted) {
    setControlsVisible(false);
    $canvasProtectRow.classList.add("hidden");
    $matchInfo.classList.add("hidden");
    $permissionRow.classList.remove("hidden");

    // Quick Add still available (does permission + save in one click)
    $quickAddRow.classList.remove("hidden");
    $btnQuickAdd.textContent = "⚡ " + t("btnQuickAddAllow");
    $btnQuickAdd.onclick = async (e) => {
      e.preventDefault();
      const granted = await ensureHostPermission(currentHostname);
      if (!granted) {

        return;
      }
      const d = await chrome.storage.sync.get("sites");
      const sites = d.sites || {};
      sites[currentHostname] = { invert: true, monochrome: false };
      await chrome.storage.sync.set({ sites });

      reloadActiveTab();
      await refreshUI();
    };
    return;
  }

  // ── Phase 2: Permission granted ──
  $permissionRow.classList.add("hidden");
  setControlsVisible(true);

  if (match) {
    $toggleInvert.checked = !!match.settings.invert;
    $toggleMonochrome.checked = !!match.settings.monochrome;
    $toggleCanvasProtect.checked = match.settings.canvasProtect !== false;
    $canvasProtectRow.classList.toggle("hidden", !match.settings.invert);

    if (match.domain !== currentHostname) {
      $matchInfo.classList.remove("hidden");
      $matchedDomain.textContent = match.domain;
    } else {
      $matchInfo.classList.add("hidden");
    }

    // Site already has a rule — show "Manage in Settings"
    $quickAddRow.classList.remove("hidden");
    $btnQuickAdd.textContent = "⚙️ " + t("btnManageInSettings");
    $btnQuickAdd.onclick = (e) => {
      e.preventDefault();
      chrome.runtime.openOptionsPage();
    };
  } else {
    $toggleInvert.checked = false;
    $toggleMonochrome.checked = false;
    $toggleCanvasProtect.checked = true;
    $canvasProtectRow.classList.add("hidden");
    $matchInfo.classList.add("hidden");

    // No rule — show Quick Add button
    $quickAddRow.classList.remove("hidden");
    $btnQuickAdd.textContent = "⚡ " + t("btnQuickAddInvert");
    $btnQuickAdd.onclick = async (e) => {
      e.preventDefault();
      const d = await chrome.storage.sync.get("sites");
      const sites = d.sites || {};
      sites[currentHostname] = { invert: true, monochrome: false };
      await chrome.storage.sync.set({ sites });

      await refreshUI();
    };
  }
}

/**
 * Save current toggle state.
 */
async function saveSettings() {
  const invert = $toggleInvert.checked;
  const monochrome = $toggleMonochrome.checked;
  const canvasProtect = $toggleCanvasProtect.checked;

  if (!currentHostname) return;

  const data = await chrome.storage.sync.get("sites");
  const sites = data.sites || {};

  if (!invert && !monochrome) {
    delete sites[currentHostname];

  } else {
    sites[currentHostname] = { invert, monochrome, canvasProtect };

  }

  await chrome.storage.sync.set({ sites });

  // Backup to log server

  await refreshUI();
}

// Event listeners
$toggleInvert.addEventListener("change", saveSettings);
$toggleMonochrome.addEventListener("change", saveSettings);
$toggleCanvasProtect.addEventListener("change", saveSettings);

$btnAllow.addEventListener("click", async () => {
  if (!currentHostname) return;
  const granted = await ensureHostPermission(currentHostname);
  if (!granted) {

    return;
  }

  reloadActiveTab();
  await refreshUI();
});

$openOptions.addEventListener("click", (e) => {
  e.preventDefault();
  chrome.runtime.openOptionsPage();
});

// Init
i18nPage();

refreshUI();

// Show version
document.getElementById("version-label").textContent = "v" + chrome.runtime.getManifest().version;

/* ── Theme toggle (shared via theme.js) ── */
initTheme($themeToggle);
