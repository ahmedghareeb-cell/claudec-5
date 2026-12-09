// Assembles parts/p1..p4.html (the original single-file page) and splits it into a web app:
//   public/index.html      shell markup
//   public/styles.css      all CSS
//   public/js/data.js      the 10 bilingual modules (MODULES)
//   public/js/app.js       renderer, router, search, copy handlers
// Run with: npm run build
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');
const write = (p, s) => { mkdirSync(dirname(join(root, p)), { recursive: true }); writeFileSync(join(root, p), s, 'utf8'); };

const source = ['p1', 'p2', 'p3', 'p4'].map((n) => read(`parts/${n}.html`)).join('');

function between(str, open, close, from = 0) {
  const a = str.indexOf(open, from);
  if (a === -1) throw new Error(`marker not found: ${open}`);
  const b = str.indexOf(close, a + open.length);
  if (b === -1) throw new Error(`marker not found: ${close}`);
  return { text: str.slice(a + open.length, b), end: b + close.length };
}

const css = between(source, '<style>', '</style>').text.trim() + `
/* Supabase connection badge (added in the web-app conversion) */
#conn { margin-top: 8px; font-size: 12.5px; color: var(--muted); }
#conn[data-state="ok"]::before, #conn[data-state="off"]::before { content: ""; display: inline-block; width: 8px; height: 8px; border-radius: 50%; margin-inline-end: 6px; background: var(--muted); }
#conn[data-state="ok"]::before { background: var(--ok); }
#conn[data-state="off"]::before { background: var(--accent); }
`;

const scripts = [];
let cursor = 0;
for (;;) {
  const i = source.indexOf('<script>', cursor);
  if (i === -1) break;
  const s = between(source, '<script>', '</script>', cursor);
  scripts.push(s.text.trim() + '\n');
  cursor = s.end;
}
if (scripts.length !== 3) throw new Error(`expected 3 inline scripts, found ${scripts.length}`);

const data = scripts[0] + '\n' + scripts[1];
const app = scripts[2];

// Compile both so a bad paste fails the build, not the browser.
new vm.Script(data, { filename: 'data.js' });
new vm.Script(app, { filename: 'app.js' });

const modules = (data.match(/MODULES\.push\(/g) || []).length;
if (modules !== 10) throw new Error(`expected 10 modules, found ${modules}`);

const fonts = between(source, '<link href="https://fonts.googleapis.com/css2', '" rel="stylesheet">').text;

const html = `<!DOCTYPE html>
<html lang="en" dir="ltr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Power House HR Toolkit</title>
<meta name="description" content="Bilingual (English / Arabic) HR prompts, templates and worked examples for every stage of the employee lifecycle, with Egyptian labour-law checkpoints.">
<meta name="theme-color" content="#C94500">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2${fonts}" rel="stylesheet">
<link rel="stylesheet" href="/styles.css">
</head>
<body>
<header class="bar"><div class="wrap">
  <a class="brand" href="#home" id="brand"><span id="brand1">Power House</span> <span id="brand2">HR Toolkit</span></a>
  <div class="seg" role="group" aria-label="Language">
    <button type="button" data-lang="en" aria-pressed="true">EN</button>
    <button type="button" data-lang="ar" aria-pressed="false">عربي</button>
  </div>
</div></header>
<main id="app" class="wrap"></main>
<footer><div class="wrap" id="foot"></div><div class="wrap" id="conn" role="status"></div></footer>
<script src="/js/data.js"></script>
<script src="/js/app.js"></script>
<script src="/js/supabase.js"></script>
</body>
</html>
`;

write('public/index.html', html);
write('public/styles.css', css);
write('public/js/data.js', data);
write('public/js/app.js', app);
console.log(`built: ${modules} modules, css ${css.length} B, data ${data.length} B, app ${app.length} B`);
