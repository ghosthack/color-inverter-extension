"use strict";
/**
 * i18n.js – Lightweight internationalization helper for Chrome extensions.
 *
 * Usage in HTML:
 *   <span data-i18n="msgKey">Fallback text</span>
 *   <input data-i18n-placeholder="msgKey" placeholder="fallback">
 *   <button data-i18n-title="msgKey" title="fallback">
 *   <button data-i18n-aria-label="msgKey" aria-label="fallback">
 *
 * Usage in JS:
 *   t("msgKey")              → chrome.i18n.getMessage("msgKey")
 *   t("msgKey", ["arg"])     → chrome.i18n.getMessage("msgKey", ["arg"])
 *
 * Call i18nPage() once after DOMContentLoaded to translate all data-i18n* attributes.
 * Also sets dir="rtl" on <html> for RTL locales (ar, he, fa, ur).
 */

/** Shorthand for chrome.i18n.getMessage with fallback. */
function t(key, substitutions) {
  return chrome.i18n.getMessage(key, substitutions) || key;
}

/** Translate all elements with data-i18n* attributes. */
function i18nPage() {
  for (const el of document.querySelectorAll("[data-i18n]")) {
    const msg = chrome.i18n.getMessage(el.dataset.i18n);
    if (msg) el.textContent = msg;
  }
  for (const el of document.querySelectorAll("[data-i18n-placeholder]")) {
    const msg = chrome.i18n.getMessage(el.dataset.i18nPlaceholder);
    if (msg) el.placeholder = msg;
  }
  for (const el of document.querySelectorAll("[data-i18n-title]")) {
    const msg = chrome.i18n.getMessage(el.dataset.i18nTitle);
    if (msg) el.title = msg;
  }
  for (const el of document.querySelectorAll("[data-i18n-aria-label]")) {
    const msg = chrome.i18n.getMessage(el.dataset.i18nAriaLabel);
    if (msg) el.setAttribute("aria-label", msg);
  }

  // Set document direction for RTL locales
  var lang = chrome.i18n.getUILanguage();
  if (/^(ar|he|fa|ur)/.test(lang)) {
    document.documentElement.dir = "rtl";
  }
}
