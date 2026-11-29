"use strict";
// Synchronously apply cached theme + background to prevent any white flash
// This file MUST be loaded in <head> before the stylesheet
// NOTE: the color-theme allowlist is duplicated from theme.js (this file must
// stay dependency-free). Keep both lists in sync.
var _t = localStorage.getItem("theme") || "light";
if (_t !== "dark" && _t !== "light") _t = "light";
var _ct = localStorage.getItem("colorTheme") || "default-shade";
if (_ct !== "original-blue" && _ct !== "default-shade") _ct = "default-shade";
document.documentElement.setAttribute("data-theme", _t);
document.documentElement.setAttribute("data-color-theme", _ct);
var _bg = _t === "dark"
  ? (_ct === "original-blue" ? "#1a1a2e" : "#1a1a1a")
  : (_ct === "original-blue" ? "#f8f9fa" : "#f8f8f8");
document.documentElement.style.background = _bg;
if (localStorage.getItem("theme")) {
  // Cache exists — reveal body as soon as DOM is ready
  document.addEventListener("DOMContentLoaded", function() { document.body.classList.add("theme-ready"); });
}
// Otherwise body stays hidden until chrome.storage.sync confirms the theme
