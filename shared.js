"use strict";
/**
 * Shared utility for domain matching.
 *
 * The settings map looks like:
 *   { "example.com": { invert: true, monochrome: false },
 *     "sub.example.com": { invert: false, monochrome: true } }
 *
 * Matching logic: given a hostname like "a.sub.example.com",
 * we check (in order, most-specific first):
 *   1. a.sub.example.com
 *   2. sub.example.com
 *   3. example.com
 *   4. com
 * First match wins.
 */

/**
 * Find the best matching site entry for a given hostname.
 * @param {string} hostname - e.g. "a.sub.example.com"
 * @param {Object} sites - the sites settings map
 * @returns {{ domain: string, settings: { invert: boolean, monochrome: boolean } } | null}
 */
function findMatchingSite(hostname, sites) {
  if (!hostname || !sites) return null;

  // Normalize: lowercase, strip trailing dot
  hostname = hostname.toLowerCase().replace(/\.$/, "");

  const parts = hostname.split(".");

  // Walk from most specific to least specific
  for (let i = 0; i < parts.length; i++) {
    const candidate = parts.slice(i).join(".");
    if (Object.hasOwn(sites, candidate)) {
      return { domain: candidate, settings: sites[candidate] };
    }
  }

  return null;
}

/**
 * Validate and sanitize a sites map from storage.
 * Returns a clean object with only valid domain → settings entries.
 * @param {*} raw - the raw value from chrome.storage (may be anything)
 * @returns {Object} a sanitized sites map (empty object if invalid)
 */
function validateSites(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};

  const clean = {};
  for (const key of Object.keys(raw)) {
    // Skip inherited properties and prototype pollution keys
    if (!Object.hasOwn(raw, key)) continue;
    const val = raw[key];
    if (!val || typeof val !== "object" || Array.isArray(val)) continue;
    clean[key] = {
      invert: !!val.invert,
      monochrome: !!val.monochrome,
      canvasProtect: val.canvasProtect !== false,
    };
  }
  return clean;
}

/**
 * Build the Chrome origin pattern for a hostname.
 * e.g. "example.com" → "*://*.example.com/*"
 *      "localhost"    → "*://localhost/*"
 * @param {string} hostname
 * @returns {string[]} origin patterns (http + https wildcard-subdomain)
 */
function hostToOrigins(hostname) {
  if (!hostname) return [];
  hostname = hostname.toLowerCase().replace(/\.$/, "");
  // For hostnames with dots, add a wildcard-subdomain pattern too
  // "*://example.com/*" does NOT match sub.example.com, so we need both
  if (hostname === "localhost" || !hostname.includes(".")) {
    return ["*://" + hostname + "/*"];
  }
  return [
    "*://" + hostname + "/*",
    "*://*." + hostname + "/*",
  ];
}

/**
 * Request host permission for a domain (must be called from a user gesture).
 * Returns true if permission was granted (or already held), false otherwise.
 * @param {string} hostname - e.g. "example.com"
 * @returns {Promise<boolean>}
 */
async function ensureHostPermission(hostname) {
  var origins = hostToOrigins(hostname);
  if (origins.length === 0) return false;

  // Check if we already have it
  var has = await chrome.permissions.contains({ origins: origins });
  if (has) return true;

  // Request it (Chrome will show a prompt)
  try {
    return await chrome.permissions.request({ origins: origins });
  } catch (_) {
    return false;
  }
}

// Make it available in different contexts
if (typeof module !== "undefined" && module.exports) {
  module.exports = { findMatchingSite, validateSites, hostToOrigins };
}
