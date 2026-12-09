# Power House HR Toolkit (web app)

Bilingual (English / Arabic) HR prompts, templates and worked examples for 10 modules (40 tools), with Egyptian labour-law checkpoints. Converted from the single-file artifact into a small static web app. No dependencies.

## Run

```powershell
npm start        # http://localhost:3000  (set PORT to change)
npm test         # smoke test: assets serve correctly, all 10 modules / 40 tools have EN + AR content
```

Requires Node 18+.

## Supabase (PowBan)

The app is connected to the PowBan Supabase project. Copy `.env.example` to `.env` and set `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` (publishable key only, never the service-role key). The server hands these to the browser at `/config.json`, and `public/js/supabase.js` runs a read-only Auth health check and records the result in a `data-supabase` attribute on the page (nothing is shown to employees). It also exposes `window.phSupabase.rest(path)` for table calls. PowBan's tables are protected by row-level security, so anonymous reads return 401 until you sign in or add a policy. `.env` is git-ignored.

## Layout

| Path | What it is |
|---|---|
| `server.js` | Zero-dependency static server (path-traversal safe, `/healthz`, security headers) |
| `public/index.html` | App shell |
| `public/styles.css` | Design tokens, light/dark theme, RTL rules |
| `public/js/data.js` | The 10 modules, every text leaf is `[English, Arabic]` |
| `public/js/app.js` | Hash router, search, language toggle, copy buttons |
| `public/favicon.svg`, `public/manifest.webmanifest` | Icon and install metadata |
| `scripts/smoke-test.mjs` | Serves the app and checks assets, routes and all module data |

Routes are hash-based (`#home`, `#start-here`, `#module-01` ... `#module-10`, and `#module-06/2` to open tool 2 of a module directly), so any static host works.

## Workflow, exports and handover

Each tool has six steps (Understand, Prepare, Fill, Preview, Review, Export) and exports DOCX, XLSX or print-to-PDF without any AI service. See [docs/HANDOVER.md](docs/HANDOVER.md) for what is built, what is not proven, and maintenance notes, and [docs/content-inventory.md](docs/content-inventory.md) for the tool and export map.
