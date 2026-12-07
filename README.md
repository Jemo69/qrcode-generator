# QR Code Generator (SvelteKit + Vercel)

Full-stack SvelteKit app that creates QR codes with an ID, logs each scan, and redirects the scanner. Campaigns group codes under one redirect link. Codes without a campaign redirect to their own link.

## Features

- Five content types: URL, plain text, WiFi, email, phone.
- Foreground and background colours, size (21 to 177 modules), error correction L/M/Q/H.
- PNG and SVG export. SVG embeds the logo when one is used.
- Logo upload only. No artwork is bundled: upload whatever you want imprinted. A logo forces error correction H for scannability.
- Each code gets a short ID and a `/r/<id>` link. Scanning logs an anonymous visitor ID from a cookie, then redirects to the campaign or code link. Non-URL codes show their content on a handoff page.
- Campaigns with scan counts, per-code scan counts, recent scans, and browser-local generation stats with a clear button.
- Turso (libSQL) database. SvelteKit 3 env vars are declared in `src/env.ts`. Local development reads `.env.local`; without it the app falls back to `file:data/qr.sqlite`.

## Run locally

```bash
cd /home/jemo/projects/qrcode-generator
bun install
bun run dev
```

Open the URL Vite prints, usually http://localhost:5173. This repo has `.env.local` with the Turso URL and token for development. The file is gitignored. Without those variables the app falls back to `data/qr.sqlite`.

## Vercel

`@sveltejs/adapter-vercel` is configured. Set these environment variables in the Vercel project:

- `TURSO_DATABASE_URL`: `libsql://qrcode-generator-jemo69.aws-us-west-2.turso.io`
- `TURSO_AUTH_TOKEN`: token from `turso db tokens create qrcode-generator`

Run deployment with Vercel CLI from this folder. No deploy is performed by this repo by default.

## Checks

```bash
bun run check
bun run build
```

## Privacy

Scan logs record a random visitor ID in an HTTP-only cookie, a timestamp, and the code ID. No IP address, user agent, or personal data is stored. Browser-local stats stay in `localStorage`.

See CONTEXT.md for decisions and open items.
