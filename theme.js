"use strict";
/* theme.js – Shared theme logic for popup and options pages.
 *
 * Two independent axes:
 *   • mode:  "light" | "dark"  (stored as "theme", toggled via sun/moon button)
 *   • color theme: "default-shade" | "original-blue" (stored as "colorTheme",
 *     picked via the Appearance setting on the options page)
 *
 * "original-blue" is the original blue-tinted palette.
 * "default-shade" is its desaturated, grayscale counterpart and the default.
 *
 * NOTE: theme-init.js duplicates the color-theme allowlist (it must stay
 * dependency-free in <head>). Keep both lists in sync.
 */

var COLOR_THEMES = ["default-shade", "original-blue"];
var DEFAULT_COLOR_THEME = "default-shade";

function normalizeColorTheme(value) {
  return COLOR_THEMES.indexOf(value) !== -1 ? value : DEFAULT_COLOR_THEME;
}

function applyColorTheme(colorTheme) {
  var normalized = normalizeColorTheme(colorTheme);
  document.documentElement.setAttribute("data-color-theme", normalized);
  try {
    localStorage.setItem("colorTheme", normalized);
  } catch (_) {}
  return normalized;
}

/**
 * Initialise theme support for any page.
 * Call once from the page script, passing the theme-toggle button element.
 *
 * Handles:
 *   • applying the authoritative mode + color theme from chrome.storage.sync
 *   • toggling between light / dark on button click
 *   • optional CSS transition class ("theme-transitioning")
 *   • live updates when either value changes in another context
 *
 * @param {HTMLElement} $btn  – the theme-toggle button
 * @param {{ transition?: boolean }} [opts] – if transition is true, adds the
 *   "theme-transitioning" class to <html> during a toggle (used by options page)
 */
function initTheme($btn, opts) {
  var useTransition = !!(opts && opts.transition);

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    document.documentElement.style.removeProperty("background");
    try {
      localStorage.setItem("theme", theme);
    } catch (_) {}
    $btn.textContent = theme === "dark" ? "\u2600\uFE0F" : "\uD83C\uDF19";
    var label = theme === "dark" ? "Switch to light mode" : "Switch to dark mode";
    $btn.title = label;
    $btn.setAttribute("aria-label", label);
  }

  // Load authoritative theme from storage
  chrome.storage.sync.get(["theme", "colorTheme"], function (data) {
    applyColorTheme(data.colorTheme);
    applyTheme(data.theme || "light");
    document.body.classList.add("theme-ready");
  });

  // Toggle on click
  $btn.addEventListener("click", async function () {
    var data = await chrome.storage.sync.get("theme");
    var current = data.theme || "light";
    var next = current === "dark" ? "light" : "dark";
    if (useTransition) {
      document.documentElement.classList.add("theme-transitioning");
    }
    await chrome.storage.sync.set({ theme: next });
    applyTheme(next);
    if (useTransition) {
      setTimeout(function () {
        document.documentElement.classList.remove("theme-transitioning");
      }, 350);
    }
  });

  // Listen for theme changes from other contexts (e.g. popup ↔ options)
  chrome.storage.onChanged.addListener(function (changes, area) {
    if (area !== "sync") return;
    if (changes.theme) {
      applyTheme(changes.theme.newValue || "light");
    }
    if (changes.colorTheme) {
      applyColorTheme(changes.colorTheme.newValue);
    }
  });
}

/**
 * Initialise the color-theme <select> on the options page.
 * Call once, passing the select element.
 *
 * @param {HTMLSelectElement} $select – the color-theme picker
 * @param {{ transition?: boolean }} [opts] – transition class while switching
 */
function initColorTheme($select, opts) {
  if (!$select) return;
  var useTransition = !!(opts && opts.transition);

  chrome.storage.sync.get("colorTheme", function (data) {
    $select.value = normalizeColorTheme(data.colorTheme);
  });

  $select.addEventListener("change", async function () {
    var next = normalizeColorTheme($select.value);
    $select.value = next;
    if (useTransition) {
      document.documentElement.classList.add("theme-transitioning");
    }
    await chrome.storage.sync.set({ colorTheme: next });
    applyColorTheme(next);
    if (useTransition) {
      setTimeout(function () {
        document.documentElement.classList.remove("theme-transitioning");
      }, 350);
    }
  });

  // Keep the picker in sync when changed elsewhere
  chrome.storage.onChanged.addListener(function (changes, area) {
    if (area === "sync" && changes.colorTheme) {
      $select.value = normalizeColorTheme(changes.colorTheme.newValue);
    }
  });
}
