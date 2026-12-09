# Power House HR Toolkit (web app)

Bilingual (English / Arabic) HR prompts, templates and worked examples for 10 modules (40 tools), with Egyptian labour-law checkpoints. Converted from the single-file artifact into a small static web app. No dependencies.

## Run

```powershell
npm start        # http://localhost:3000  (set PORT to change)
npm test         # smoke test: assets serve correctly, all 10 modules / 40 tools have EN + AR content
npm run build    # regenerate public/ from parts/ (only needed if you edit parts/)
```

Requires Node 18+.

## Supabase (PowBan)

The app is connected to the PowBan Supabase project. Copy `.env.example` to `.env` and set `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` (publishable key only, never the service-role key). The server hands these to the browser at `/config.json`, and `public/js/supabase.js` runs a read-only Auth health check and shows "Supabase: connected to PowBan" in the footer. It also exposes `window.phSupabase.rest(path)` for table calls. PowBan's tables are protected by row-level security, so anonymous reads return 401 until you sign in or add a policy. `.env` is git-ignored.

## Layout

| Path | What it is |
|---|---|
| `server.js` | Zero-dependency static server (path-traversal safe, `/healthz`, security headers) |
| `public/index.html` | App shell |
| `public/styles.css` | Design tokens, light/dark theme, RTL rules |
| `public/js/data.js` | The 10 modules, every text leaf is `[English, Arabic]` |
| `public/js/app.js` | Hash router, search, language toggle, copy buttons |
| `public/favicon.svg`, `public/manifest.webmanifest` | Icon and install metadata |
| `parts/p1..p4.html` | Original single-file page, kept as the source for `npm run build` |
| `scripts/` | `build.mjs` (split parts into `public/`), `smoke-test.mjs` |

Routes are hash-based (`#home`, `#start-here`, `#module-01` ... `#module-10`), so any static host works.
