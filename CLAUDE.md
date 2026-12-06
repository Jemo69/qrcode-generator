# Project notes

This is a **static website** (plain HTML/CSS/JS, no build step, no backend). Serve the directory with any static server, e.g. `python3 -m http.server 8642 --bind 127.0.0.1`.

- `vendor/qrcode.js` is a prebuilt, self-contained IIFE bundle of `qrcode@1.5.4` and exposes a global `QRCode`. Do not edit it by hand; regenerate with the command in README.md.
- Keep app code in `app.js` (vanilla JS). No framework and no npm imports in the browser.
- Stats are stored in `localStorage` only. Do not add a server or analytics.
- Do not commit, push, or deploy unless explicitly asked.
