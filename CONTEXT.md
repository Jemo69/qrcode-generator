## Decision: rebuild as full-stack SvelteKit QR system

- Goal: generate QR codes with an uploaded logo, give each code an ID, log each scan, and redirect the scanner to a target URL. Campaigns group codes; payments and similar codes stand alone.
- Constraint: run locally with bun, deploy on Vercel, database on Turso.
- Chosen: SvelteKit server routes with `@libsql/client`. Turso env vars in `.env.local` and Vercel; `file:` fallback for local runs without credentials.
- Rejected: bundled church or Cash App logos. The user uploads whatever they want imprinted. No artwork is invented.
- Rejected: `better-sqlite3` and `bun:sqlite`. Native binding fails under Bun, and `bun:sqlite` cannot run on Vercel's Node runtime.
- Out of scope: auth, collecting IP or user agent, deploying. Scans use an anonymous cookie visitor ID.
- Open: none blocking.
