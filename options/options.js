"use strict";
/* options.js – Full site list management */

const $newDomain = document.getElementById("new-domain");
const $newInvert = document.getElementById("new-invert");
const $newMonochrome = document.getElementById("new-monochrome");
const $btnAdd = document.getElementById("btn-add");
const $addError = document.getElementById("add-error");
const $emptyMessage = document.getElementById("empty-message");
const $sitesTable = document.getElementById("sites-table");
const $sitesBody = document.getElementById("sites-body");
const $btnExport = document.getElementById("btn-export");
const $btnImport = document.getElementById("btn-import");
const $fileImport = document.getElementById("file-import");
const $storageUsage = document.getElementById("storage-usage");

/**
 * Normalize a domain string: lowercase, strip protocol/path/trailing dot.
 */
function normalizeDomain(raw) {
  let d = raw.trim().toLowerCase();
  // Strip protocol if user pasted a URL
  d = d.replace(/^https?:\/\//, "");
  // Strip path, query, hash
  d = d.split("/")[0].split("?")[0].split("#")[0];
  // Strip trailing dot
  d = d.replace(/\.$/, "");
  // Strip port
  d = d.split(":")[0];
  return d;
}

/**
 * Basic validation: must have at least one dot or be localhost.
 */
function isValidDomain(d) {
  if (!d) return false;
  // allow "localhost" or anything with a dot
  if (d === "localhost") return true;
  return /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/.test(d);
}

/**
 * Update the storage usage indicator.
 * chrome.storage.sync: 8KB per item (QUOTA_BYTES_PER_ITEM), 100KB total.
 */
function updateStorageUsage(sites) {
  const bytes = new TextEncoder().encode(JSON.stringify(sites)).length;
  const limitBytes = 8192; // chrome.storage.sync QUOTA_BYTES_PER_ITEM for "sites" key
  const kb = (bytes / 1024).toFixed(1);
  const limitKb = (limitBytes / 1024).toFixed(0);
  const pct = Math.round((bytes / limitBytes) * 100);
  $storageUsage.textContent = t("storageUsage", [kb, limitKb, String(pct)]);
  if (pct >= 90) {
    $storageUsage.classList.add("warn");
  } else {
    $storageUsage.classList.remove("warn");
  }
}

/**
 * Render the sites list from storage.
 */
async function renderSites() {
  const data = await chrome.storage.sync.get("sites");
  const sites = data.sites || {};
  updateStorageUsage(sites);
  const domains = Object.keys(sites).sort((a, b) => {
    // Sort by reversed domain parts for a nice grouped view
    const ra = a.split(".").reverse().join(".");
    const rb = b.split(".").reverse().join(".");
    return ra.localeCompare(rb);
  });

  $sitesBody.replaceChildren();

  if (domains.length === 0) {
    $emptyMessage.classList.remove("hidden");
    $sitesTable.classList.add("hidden");
    return;
  }

  $emptyMessage.classList.add("hidden");
  $sitesTable.classList.remove("hidden");

  for (const domain of domains) {
    const s = sites[domain];
    const tr = document.createElement("tr");

    // Domain cell
    const tdDomain = document.createElement("td");
    tdDomain.textContent = domain;
    tr.appendChild(tdDomain);

    // Invert checkbox
    const tdInvert = document.createElement("td");
    const cbInvert = document.createElement("input");
    cbInvert.type = "checkbox";
    cbInvert.checked = !!s.invert;
    cbInvert.addEventListener("change", () => {
      updateSiteSetting(domain, "invert", cbInvert.checked);
    });
    tdInvert.appendChild(cbInvert);
    tr.appendChild(tdInvert);

    // Monochrome checkbox
    const tdMono = document.createElement("td");
    const cbMono = document.createElement("input");
    cbMono.type = "checkbox";
    cbMono.checked = !!s.monochrome;
    cbMono.addEventListener("change", () => {
      updateSiteSetting(domain, "monochrome", cbMono.checked);
    });
    tdMono.appendChild(cbMono);
    tr.appendChild(tdMono);

    // Canvas protect checkbox
    const tdCanvas = document.createElement("td");
    const cbCanvas = document.createElement("input");
    cbCanvas.type = "checkbox";
    cbCanvas.checked = s.canvasProtect !== false;
    cbCanvas.title = t("titleImgProtect");
    cbCanvas.addEventListener("change", () => {
      updateSiteSetting(domain, "canvasProtect", cbCanvas.checked);
    });
    tdCanvas.appendChild(cbCanvas);
    tr.appendChild(tdCanvas);

    // Remove button
    const tdAction = document.createElement("td");
    const btnRemove = document.createElement("button");
    btnRemove.className = "btn-remove";
    btnRemove.textContent = t("btnRemove");
    btnRemove.title = t("titleRemoveDomain", [domain]);
    btnRemove.setAttribute("aria-label", t("titleRemoveDomain", [domain]));
    btnRemove.addEventListener("click", () => removeSite(domain));
    tdAction.appendChild(btnRemove);
    tr.appendChild(tdAction);

    $sitesBody.appendChild(tr);
  }
}

/**
 * Update one setting for a domain.
 */
async function updateSiteSetting(domain, key, value) {
  const data = await chrome.storage.sync.get("sites");
  const sites = data.sites || {};
  if (!sites[domain]) return;
  sites[domain][key] = value;

  // If both off, remove entry
  if (!sites[domain].invert && !sites[domain].monochrome) {
    delete sites[domain];
  }

  await chrome.storage.sync.set({ sites });
  await renderSites();
}

/**
 * Remove a domain entirely.
 */
async function removeSite(domain) {
  const data = await chrome.storage.sync.get("sites");
  const sites = data.sites || {};
  delete sites[domain];
  await chrome.storage.sync.set({ sites });
  await renderSites();
}

/**
 * Add a new domain.
 */
async function addSite() {
  const raw = $newDomain.value;
  const domain = normalizeDomain(raw);

  if (!isValidDomain(domain)) {
    $addError.textContent = t("errorInvalidDomain", [raw]);
    $addError.classList.remove("hidden");
    return;
  }

  $addError.classList.add("hidden");

  const data = await chrome.storage.sync.get("sites");
  const sites = data.sites || {};

  if (sites[domain]) {
    $addError.textContent = t("errorDuplicateDomain", [domain]);
    $addError.classList.remove("hidden");
    return;
  }

  // Request host permission before saving
  const granted = await ensureHostPermission(domain);
  if (!granted) {
    $addError.textContent = t("errorPermissionDenied");
    $addError.classList.remove("hidden");
    return;
  }

  sites[domain] = {
    invert: $newInvert.checked,
    monochrome: $newMonochrome.checked,
    canvasProtect: true,
  };

  await chrome.storage.sync.set({ sites });

  // Reset form
  $newDomain.value = "";
  $newInvert.checked = true;
  $newMonochrome.checked = false;

  await renderSites();
}

/**
 * Export settings as JSON file download.
 */
async function exportSettings() {
  const data = await chrome.storage.sync.get("sites");
  const blob = new Blob([JSON.stringify(data.sites || {}, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "color-inverter-sites.json";
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * Import settings from JSON file.
 */
function importSettings() {
  $fileImport.click();
}

$fileImport.addEventListener("change", async (e) => {
  const file = e.target.files[0];
  if (!file) return;

  try {
    const text = await file.text();
    const imported = JSON.parse(text);

    if (typeof imported !== "object" || Array.isArray(imported)) {
      throw new Error("Expected a JSON object.");
    }

    // Validate & normalize
    const sites = {};
    for (const [key, val] of Object.entries(imported)) {
      const domain = normalizeDomain(key);
      if (!isValidDomain(domain)) continue;
      sites[domain] = {
        invert: !!val.invert,
        monochrome: !!val.monochrome,
        canvasProtect: val.canvasProtect !== false,
      };
    }

    // Request permissions for all imported domains in one prompt
    const allOrigins = Object.keys(sites).flatMap(hostToOrigins);
    if (allOrigins.length > 0) {
      let granted = false;
      try {
        granted = await chrome.permissions.request({ origins: allOrigins });
      } catch (_) {}
      if (!granted) {
        alert(t("errorImportCancelled"));
        $fileImport.value = "";
        return;
      }
    }

    // Merge with existing
    const data = await chrome.storage.sync.get("sites");
    const existing = data.sites || {};
    Object.assign(existing, sites);
    await chrome.storage.sync.set({ sites: existing });
    await renderSites();
  } catch (err) {
    alert(t("errorImportFailed", [err.message]));
  }

  // Reset file input
  $fileImport.value = "";
});

// Event listeners
$btnAdd.addEventListener("click", addSite);
$newDomain.addEventListener("keydown", (e) => {
  if (e.key === "Enter") addSite();
});
$btnExport.addEventListener("click", exportSettings);
$btnImport.addEventListener("click", importSettings);

// Listen for external changes (e.g. from the popup)
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "sync" && changes.sites) {
    renderSites();
  }
});

// Init
i18nPage();
renderSites();

/* ── Theme toggle + color theme picker (shared via theme.js) ── */
const $themeToggle = document.getElementById("theme-toggle");
initTheme($themeToggle, { transition: true });
initColorTheme(document.getElementById("color-theme"), { transition: true });
