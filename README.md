# Color Inverter

Chrome extension that inverts colors on specific websites with optional monochrome filter. Settings are per-domain with hierarchical matching.

## Install

Add to chrome via [Color Inverter at Google Chrome Web Store](https://chromewebstore.google.com/detail/color-inverter/pakfjohanjhjlfhhbdbgjgjagpohiiao):
- [https://chromewebstore.google.com/detail/color-inverter/pakfjohanjhjlfhhbdbgjgjagpohiiao](https://chromewebstore.google.com/detail/color-inverter/pakfjohanjhjlfhhbdbgjgjagpohiiao)

Or load unpacked:

1. Clone this repo
2. Open `chrome://extensions/`
3. Enable **Developer mode**
4. Click **Load unpacked** and select the cloned directory

## Features

- **Per-site inversion** -- enable color inversion and/or monochrome on individual domains
- **Hierarchical domain matching** -- `sub.example.com` settings override `example.com` automatically
- **Image protection** -- images, videos, and canvas elements are re-inverted so they display normally; toggle off for canvas-heavy apps like Google Docs
- **Works in iframes** -- filters apply inside embedded frames
- **Background-image detection** -- CSS background images on leaf elements are detected and preserved
- **Light and dark mode with color themes** -- popup and settings page support light/dark mode plus a choice of the default grayscale `default-shade` or the blue-tinted `original-blue` palette
- **Import/export** -- back up your site list as JSON and restore on another machine
- **Minimal permissions** -- site access is requested only when you enable a filter, never at install time
- **Internationalized** -- available in 21 languages

## How it works

Click the extension icon on any site, grant access, and toggle Invert or Monochrome. Settings are saved per domain and apply automatically on every visit. Subdomain rules override parent domains, so you can configure `docs.google.com` separately from `google.com`.

## Permissions

| Permission | Purpose |
|---|---|
| `storage` | Save per-site settings to Chrome sync storage |
| `activeTab` | Read current tab URL to show the right controls |
| Host access (per site, on demand) | Inject CSS filter on sites you choose -- requested only when you first enable a filter |

## Privacy

No data is collected, transmitted, or shared with any third party. Site rules are stored in Chrome sync storage. No analytics, no tracking, no remote servers.

## Tech

- Manifest V3
- Zero dependencies
- ~70 KB packaged

## License

[MIT](LICENSE)
