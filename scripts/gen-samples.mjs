// Writes sample DOCX/XLSX files (EN + AR) to the folder given as argv[2], for opening in Word/Excel during manual checks.
import vm from 'node:vm'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public', 'js');
const out = process.argv[2]; fs.mkdirSync(out, { recursive: true });
const sb = { console, TextEncoder, Blob, URL }; sb.window = sb; sb.document = {}; vm.createContext(sb);
for (const f of ['data', 'search', 'tools', 'export']) vm.runInContext(fs.readFileSync(path.join(root, f + '.js'), 'utf8') + (f === 'data' ? ';this.MODULES=MODULES' : ''), sb);
const P = sb.PH;
for (const lang of ['en', 'ar']) {
  const t = P.getTool('03-3'), d = P.newDraft(), i = lang === 'ar' ? 1 : 0;
  const ex = t.curated.example; d.v = { roleTitle: ex.roleTitle[i], candidateRef: 'C-014', date: '2026-12-09', recommendation: 'yes', criteria: ex.criteria.map(r => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, Array.isArray(v) ? v[i] : v]))) };
  const meta = { title: t.title[i], status: 'draft', owner: 'HR', version: '0.1', reviewer: '', date: '2026-12-09', lang, statusLabel: lang === 'ar' ? 'مسودة' : 'Draft' };
  const text = P.docText(t, d, lang);
  for (const [name, blob] of [['docx', P.buildDocx(text, meta)], ['xlsx', P.buildXlsx(t.curated.xlsx(d.v, lang, { status: meta.statusLabel }), lang)]])
    fs.writeFileSync(path.join(out, `scorecard-${lang}.${name}`), Buffer.from(await blob.arrayBuffer()));
}
// A long, mixed-direction policy document (generic tool 08-1) for page-break checks
const g = P.getTool('08-1'), dg = P.newDraft(); g.fields.forEach(f => { dg.v[f.key] = ('نص طويل mixed text 123 — ' + f.label[0] + ' ').repeat(40); });
fs.writeFileSync(path.join(out, 'policy-long.docx'), Buffer.from(await P.buildDocx(P.docText(g, dg, 'ar'), { title: g.title[1], status: 'draft', owner: '', version: '0.1', reviewer: '', date: '2026-12-09', lang: 'ar' }).arrayBuffer()));
console.log('written', fs.readdirSync(out).join(', '));
