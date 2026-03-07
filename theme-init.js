"use strict";
// Synchronously apply cached theme + background to prevent any white flash
// This file MUST be loaded in <head> before the stylesheet
var _t = localStorage.getItem("theme") || "light";
document.documentElement.setAttribute("data-theme", _t);
document.documentElement.style.background = _t === "dark" ? "#1a1a2e" : "#f8f9fa";
if (localStorage.getItem("theme")) {
  // Cache exists — reveal body as soon as DOM is ready
  document.addEventListener("DOMContentLoaded", function() { document.body.classList.add("theme-ready"); });
}
// Otherwise body stays hidden until chrome.storage.sync confirms the theme
