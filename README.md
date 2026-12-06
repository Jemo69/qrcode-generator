# QR Code Generator

A static, browser-only QR code generator. No backend, no accounts, no data sent anywhere.

## Features

- Live QR preview as you type.
- Five content types: URL, plain text, WiFi, email, phone.
- Custom foreground/background colours, size (21–177 modules), and error correction (L/M/Q/H).
- Download as PNG or SVG.
- Optional church logo upload: overlays in the centre with a white padding ring. Error correction automatically switches to **H** while a logo is present, then restores your choice when the logo is removed. Replace or remove the logo at any time. The SVG download embeds the logo too.
- Local stats stored in `localStorage`: total generated, downloads, breakdown by type, and recent generation history (last 25). Includes a **Clear stats** button.

No church logo is bundled. An existing RCCG The Praise House logo file was not found in `/home/jemo/projects/church_things`, so the site ships with upload only and a clear placeholder message. Upload your own logo to use it.

## Run locally

No build step is needed. Serve the folder with any static server:

```bash
cd /home/jemo/projects/qrcode-generator
python3 -m http.server 8642 --bind 127.0.0.1
```

Then open <http://127.0.0.1:8642/>.

## Files

| Path | Purpose |
| --- | --- |
| `index.html` | Page structure and controls |
| `styles.css` | Layout and styling |
| `app.js` | Generation, logo overlay, downloads, and stats |
| `vendor/qrcode.js` | Self-contained browser bundle of `qrcode@1.5.4` |
| `package.json`, `bun.lock` | Dependency bookkeeping (source library for the bundle) |

To rebuild the vendored bundle after changing the QR library version:

```bash
bunx esbuild node_modules/qrcode/lib/browser.js --bundle --format=iife --global-name=QRCode --outfile=vendor/qrcode.js
```

## Privacy

Stats are saved in the browser's `localStorage` under `qrcode-generator:stats:v1`. Only counts, type, a truncated content preview, and timestamps are stored locally. There is no server and no personal data collection.
