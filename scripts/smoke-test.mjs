// Smoke test: serves the app on a free port, checks every asset, and validates the module data.
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const port = 3100 + Math.floor(Math.random() * 500);
const failures = [];
const check = (ok, msg) => { if (!ok) failures.push(msg); console.log(`${ok ? 'PASS' : 'FAIL'}  ${msg}`); };

// 1. Module data is complete and every text leaf is an [English, Arabic] pair.
const sandbox = {};
vm.createContext(sandbox);
vm.runInContext(readFileSync(join(root, 'public/js/data.js'), 'utf8') + '\nthis.__M = MODULES;', sandbox);
const modules = sandbox.__M;
check(Array.isArray(modules) && modules.length === 10, '10 modules defined');
const isPair = (a) => Array.isArray(a) && a.length === 2 && a.every((s) => typeof s === 'string' && s.trim().length > 0);
let toolCount = 0;
modules.forEach((m, i) => {
  const id = `module ${m.id}`;
  check(m.id === String(i + 1).padStart(2, '0'), `${id}: id is in sequence`);
  check(isPair(m.title) && isPair(m.tag) && isPair(m.intro) && isPair(m.feed), `${id}: title/tag/intro/feed are EN+AR pairs`);
  check(Array.isArray(m.comps) && m.comps.length === 4, `${id}: has 4 tools`);
  m.comps.forEach((c) => {
    toolCount++;
    const ok = isPair(c.t) && isPair(c.d) && isPair(c.p) && isPair(c.f);
    check(ok, `${id}: tool "${c.t && c.t[0]}" has EN+AR title, description, prompt, template`);
  });
  check(isPair(m.ex.s) && isPair(m.ex.o), `${id}: worked example is EN+AR`);
  check(m.law.length === 4 && m.law.every(isPair), `${id}: 4 legal checkpoints, EN+AR`);
});
check(toolCount === 40, '40 tools in total');

// 2. Server serves every asset with the right status.
const server = spawn(process.execPath, [join(root, 'server.js')], { env: { ...process.env, PORT: String(port) }, stdio: ['ignore', 'pipe', 'pipe'] });
let stderr = '';
server.stderr.on('data', (d) => { stderr += d; });
await new Promise((resolve, reject) => {
  const t = setTimeout(() => reject(new Error('server did not start in 5s')), 5000);
  server.stdout.on('data', (d) => { if (String(d).includes('running at')) { clearTimeout(t); resolve(); } });
  server.on('exit', (code) => reject(new Error(`server exited early (${code}): ${stderr}`)));
});

const get = async (p) => { const r = await fetch(`http://localhost:${port}${p}`); return { status: r.status, type: r.headers.get('content-type') || '', body: await r.text() }; };
const expectations = [
  ['/', 200, 'text/html'], ['/index.html', 200, 'text/html'], ['/styles.css', 200, 'text/css'],
  ['/js/data.js', 200, 'javascript'], ['/js/app.js', 200, 'javascript'], ['/js/search.js', 200, 'javascript'], ['/js/tools.js', 200, 'javascript'], ['/js/export.js', 200, 'javascript'], ['/favicon.svg', 200, 'image/svg+xml'],
  ['/manifest.webmanifest', 200, 'manifest+json'], ['/healthz', 200, 'application/json'], ['/js/supabase.js', 200, 'javascript'],
  ['/nope', 404, 'text/plain'], ['/..%2f..%2fserver.js', 403, 'text/plain']
];
for (const [p, status, type] of expectations) {
  const r = await get(p);
  check(r.status === status && r.type.includes(type), `GET ${p} -> ${status} ${type} (got ${r.status} ${r.type})`);
}
const home = await get('/');
check(['styles.css', 'js/data.js', 'js/search.js', 'js/tools.js', 'js/export.js', 'js/app.js', 'js/supabase.js', 'favicon.svg', 'manifest.webmanifest'].every((a) => home.body.includes(`"${a}"`)), 'index.html references every local asset by relative path');
check(!/(?:href|src)="\//.test(home.body), 'index.html has no root-absolute asset paths (needed for GitHub Pages subpath)');

// /config.json is 200 with a .env, 503 without; either way it must never leak anything but url + publishable key.
const cfg = await get('/config.json');
check(cfg.status === 200 || cfg.status === 503, `GET /config.json -> 200 or 503 (got ${cfg.status})`);
if (cfg.status === 200) {
  const j = JSON.parse(cfg.body);
  check(Object.keys(j).sort().join() === 'supabaseKey,supabaseUrl', '/config.json exposes only supabaseUrl and supabaseKey');
  check(/^sb_publishable_/.test(j.supabaseKey) || j.supabaseKey.split('.').length === 3, 'supabaseKey is a publishable/anon key, not a secret key');
  check(!/service_role|sb_secret_/.test(cfg.body), '/config.json contains no service-role or secret key');
}

server.kill();
if (failures.length) { console.error(`\n${failures.length} check(s) failed`); process.exit(1); }
console.log('\nAll smoke checks passed');
