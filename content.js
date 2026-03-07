"use strict";
/* content.js – injected into every page at document_start */
/* findMatchingSite() is provided by shared.js (loaded before this script) */

const STYLE_ID = "__color-inverter-ext-style__";

/* ---- Frame detection ---- */

const _isTopFrame = (window === window.top);

/* ---- Filter application ---- */

function applyFilters(settings) {

  let el = document.getElementById(STYLE_ID);

  if (!settings || !settings.invert) {
    if (el) {
      el.remove();

    } else {

    }
    stopBackgroundImageObserver();

    return;
  }

  const filters = [];
  filters.push("invert(1)");
  if (settings.monochrome) {
    filters.push("grayscale(1)");
  }

  // Build list of elements to re-invert (protect from page-level inversion)
  const protectSelectors = [
    "html img",
    "html picture",
    "html video",
    "html svg image",
    'html [style*="background-image"]',
    'html [style*="background:"]',
    "html [data-ci-bg-protect]",
  ];
  // Only re-invert canvas elements if canvasProtect is not explicitly false
  if (settings.canvasProtect !== false) {
    protectSelectors.push("html canvas");
  }

  let css;
  if (_isTopFrame) {
    // Top frame: apply inversion to <html> and re-invert media to protect them
    css = `
      html {
        filter: ${filters.join(" ")} !important;
        -webkit-filter: ${filters.join(" ")} !important;
        background-color: #fff !important;
      }
      body {
        background-color: #fff !important;
      }
      ${protectSelectors.join(", ")} {
        filter: invert(1) !important;
        -webkit-filter: invert(1) !important;
      }
    `;
  } else {
    // Sub-frame: the parent's filter already inverts this frame visually.
    // Only re-invert media elements so images/video appear correctly.
    css = `
      ${protectSelectors.join(", ")} {
        filter: invert(1) !important;
        -webkit-filter: invert(1) !important;
      }
    `;
  }

  if (!el) {
    el = document.createElement("style");
    el.id = STYLE_ID;
    (document.head || document.documentElement).appendChild(el);
  }
  el.textContent = css;

  // Scan for CSS-class-based background images after DOM is ready
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      scanBackgroundImages();
      startBackgroundImageObserver();
    }, { once: true });
  } else {
    requestAnimationFrame(() => {
      scanBackgroundImages();
      startBackgroundImageObserver();
    });
  }
}

/* ---- Background-image protection for CSS-class-based backgrounds ---- */
/* Only safe to re-invert leaf elements (no child elements) to avoid
   double-inverting text content inside containers with bg images. */

const _BG_PROTECT_ATTR = "data-ci-bg-protect";
let _bgObserver = null;

function scanBackgroundImages() {
  const els = document.querySelectorAll("body *");
  for (let i = 0, len = Math.min(els.length, 2000); i < len; i++) {
    const el = els[i];
    if (el.hasAttribute(_BG_PROTECT_ATTR)) continue;
    // Skip elements that have child elements (only protect leaf nodes
    // to avoid re-inverting text within containers)
    if (el.children.length > 0) continue;
    const bg = window.getComputedStyle(el).backgroundImage;
    if (bg && bg !== "none") {
      el.setAttribute(_BG_PROTECT_ATTR, "");
    }
  }
}

function startBackgroundImageObserver() {
  if (_bgObserver) return;
  // Debounced rescan when DOM mutates (new elements added dynamically)
  let timer = null;
  _bgObserver = new MutationObserver(() => {
    clearTimeout(timer);
    timer = setTimeout(scanBackgroundImages, 500);
  });
  _bgObserver.observe(document.documentElement, { childList: true, subtree: true });
}

function stopBackgroundImageObserver() {
  if (_bgObserver) {
    _bgObserver.disconnect();
    _bgObserver = null;
  }
  // Clean up data attributes
  document.querySelectorAll("[" + _BG_PROTECT_ATTR + "]").forEach((el) => {
    el.removeAttribute(_BG_PROTECT_ATTR);
  });
}

/* ---- Debounced filter application ---- */

let _applyTimeout = null;
function debouncedApplyFilters(settings) {
  clearTimeout(_applyTimeout);
  _applyTimeout = setTimeout(() => applyFilters(settings), 50);
}

/* ---- Init ---- */

function init() {
  const hostname = window.location.hostname;

  if (!hostname) return;

  // Read from chrome.storage.sync and apply immediately (works standalone)
  chrome.storage.sync.get("sites", (data) => {
    const sites = validateSites(data.sites);

    // Early exit: no sites configured at all — skip heavy work
    if (Object.keys(sites).length === 0) {

      return;
    }

    const match = findMatchingSite(hostname, sites);
    applyFilters(match ? match.settings : null);

      });
}

init();

// Use debounced apply to avoid flicker from rapid storage changes
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "sync" && changes.sites) {
    const sites = changes.sites.newValue || {};
    const hostname = window.location.hostname;

    if (!hostname) return;
    const match = findMatchingSite(hostname, sites);
    debouncedApplyFilters(match ? match.settings : null);
  }
});

chrome.runtime.onMessage.addListener((message, _sender, _sendResponse) => {

  if (message.type === "SETTINGS_UPDATED") {
    init();
  }
});
