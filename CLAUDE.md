# Project notes

Full-stack SvelteKit app for Vercel, run with bun: `bun run dev`, `bun run check`, `bun run build`.

- Database code lives in `src/lib/server/db.ts` and uses `@libsql/client`. Env vars are declared in `src/env.ts` (SvelteKit 3). Production uses Turso via `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN`; local development reads `.env.local` and falls back to `file:data/qr.sqlite` when empty.
- Vercel uses `@sveltejs/adapter-vercel`.
- `src/routes/r/[id]/+server.ts` logs a scan with an anonymous cookie visitor ID, then redirects. Keep IP and user agent out of the log.
- QR rendering is client-side in `src/lib/qr.ts` using the `qrcode` package. Downloads happen in the browser.
- Logo upload only. Do not bundle or invent church or Cash App artwork. Uploads go to `static/logos/custom/`, which git is set to ignore.
- Decisions and open items are in CONTEXT.md.
- No deploy or push unless asked.
