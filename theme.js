"use strict";
/* theme.js – Shared theme toggle logic for popup and options pages */

/**
 * Initialise theme support for any page.
 * Call once from the page script, passing the theme-toggle button element.
 *
 * Handles:
 *   • applying the authoritative theme from chrome.storage.sync
 *   • toggling between light / dark on button click
 *   • optional CSS transition class ("theme-transitioning")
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
    localStorage.setItem("theme", theme);
    $btn.textContent = theme === "dark" ? "\u2600\uFE0F" : "\uD83C\uDF19";
    var label = theme === "dark" ? "Switch to light mode" : "Switch to dark mode";
    $btn.title = label;
    $btn.setAttribute("aria-label", label);
  }

  // Load authoritative theme from storage
  chrome.storage.sync.get("theme", function (data) {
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
    if (area === "sync" && changes.theme) {
      applyTheme(changes.theme.newValue || "light");
    }
  });
}
