// Known-answer tests for the deterministic logic: search, calculations, prompts, documents, exports.
import vm from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public', 'js');
const sb = { console, TextEncoder, Blob, URL };
sb.window = sb; sb.document = {};
vm.createContext(sb);
for (const f of ['data', 'search', 'tools', 'export']) vm.runInContext(fs.readFileSync(path.join(root, f + '.js'), 'utf8') + (f === 'data' ? ';this.MODULES=MODULES' : ''), sb);
const P = sb.PH;
let fails = 0, passes = 0;
const ok = (c, m) => { if (c) passes++; else { fails++; console.error('FAIL', m); } };
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + ' expected ' + JSON.stringify(b) + ' got ' + JSON.stringify(a));

// Inventory
eq(P.TOOLS.length, 40, 'tool count');
ok(P.TOOLS.every(t => t.aligned), 'EN/AR placeholder parity in every tool: ' + P.TOOLS.filter(t => !t.aligned).map(t => t.id));
ok(P.TOOLS.every(t => t.slotsMatch), 'curated slots match approved prompts');
ok(P.TOOLS.every(t => t.fields.length > 0), 'every tool has a form: ' + P.TOOLS.filter(t => !t.fields.length).map(t => t.id));
ok(P.TOOLS.every(t => PH_ok(t)), 'every tool has output + exports');
function PH_ok(t) { return t.output && P.exportTypes(t, t.comp.f[0]).includes('docx'); }

// Arabic normalisation
eq(P.norm('أَحْمَد  إلى'), P.norm('احمد الي'), 'arabic normalisation');
eq(P.norm('Job-Description!'), 'job description', 'english normalisation');

// Search
P.buildIndex(P.TOOLS);
const first = (q, l = 'en') => (P.search(q, l)[0] || {}).tool?.id;
ok(['02-1', '02-2', '02-3', '02-4'].includes(first('JD')), 'JD finds job descriptions');
ok(['02-1', '02-2', '02-3', '02-4'].includes(first('job description')), 'job description');
ok(['02-1', '02-2', '02-3', '02-4'].includes(first('وصف وظيفي', 'ar')), 'arabic job description');
eq(first('scorecard'), '03-3', 'scorecard -> 03-3');
eq(first('interview evaluation'), '03-3', 'interview evaluation synonym -> 03-3');
ok(P.search('qqqqzzz', 'en').length === 0, 'no results for nonsense');
ok(P.search('', 'en').length === 0, 'empty query');
ok(P.search('onboardng', 'en').some(h => h.tool.id.startsWith('04')), 'typo tolerance');

// Calculations (known answers)
const sc = P.calc.scorecard([{ weight: '35', rating: '4' }, { weight: '30', rating: '5' }, { weight: '20', rating: '3' }, { weight: '15', rating: '4' }]);
eq(sc.sumW, 100, 'weights sum'); ok(sc.weightsOk, 'weights ok'); eq(sc.total, 4.1, 'weighted total 4.10');
const sc2 = P.calc.scorecard([{ weight: '50', rating: '5' }, { weight: '40', rating: '' }]);
ok(!sc2.weightsOk && !sc2.complete && sc2.total === null, 'incomplete scorecard has no total');
const at = P.calc.attrition({ hcStart: '40', hcEnd: '44', leavers: '3', months: '6', voluntary: '2' });
eq(at.avg, 42, 'average headcount'); ok(Math.abs(at.annual - 14.2857) < 0.001, 'annualised attrition 14.29%'); ok(Math.abs(at.volShare - 66.667) < 0.01, 'voluntary share');
eq(P.calc.attrition({ hcStart: '0', hcEnd: '0', leavers: '1', months: '12' }).annual, null, 'zero headcount has no rate');
eq(P.calc.timeShare([{ share: '60' }, { share: '40' }, { share: '' }]).total, 100, 'time share');

// Validation
const t33 = P.getTool('03-3'), d33 = P.newDraft();
d33.v = { roleTitle: 'Sales Engineer', criteria: [{ criterion: 'A', weight: '60', rating: '4' }, { criterion: 'B', weight: '30', rating: '9' }] };
const v33 = P.validate(t33, d33, 'en');
ok(v33.errors.some(e => e.col === 'rating'), 'rating 9 rejected');
d33.v.criteria[1].rating = '3';
ok(P.validate(t33, d33, 'en').errors.some(e => /100%/.test(e.msg)), 'weights not 100 rejected');
d33.v.criteria[1].weight = '40';
eq(P.validate(t33, d33, 'en').errors.length, 0, 'valid scorecard has no errors');
const t102 = P.getTool('10-2'), d102 = P.newDraft();
d102.v = { periodLabel: 'H1', months: '6', hcStart: '40', hcEnd: '44', leavers: '3', voluntary: '5' };
ok(P.validate(t102, d102, 'en').errors.some(e => e.key === 'voluntary'), 'voluntary > leavers rejected');

// Prompts
const t21 = P.getTool('02-1'), d21 = P.newDraft();
d21.v = { jobTitle: 'Tendering Engineer', purpose: 'Win bids', department: 'Tendering' };
const pr = P.promptText(t21, d21, 'en');
ok(pr.includes('Tendering Engineer') && !pr.includes('[JOB TITLE]'), 'prompt fills job title');
ok(pr.includes('do not invent company policies'), 'prompt has safety instructions');
ok(P.promptMissing(t21, d21, 'en').length === 1, 'missing similar role flagged');
ok(P.promptText(t21, d21, 'ar').includes('Tendering Engineer'), 'arabic prompt filled');
// Generic tool
const g = P.getTool('05-3'), dg = P.newDraft(); g.fields.forEach(f => { dg.v[f.key] = 'X ' + f.label[0]; });
ok(!/\[TEAM\]/.test(P.promptText(g, dg, 'en')), 'generic prompt placeholders replaced');
for (const l of ['en', 'ar']) ok(P.unresolved(P.docText(g, dg, l)).length === 0, 'generic document fully resolved ' + l);

// Documents + exports
const doc = P.docText(t33, d33, 'en');
ok(/Weighted total: 3\.\d\d \/ 5|Weighted total: \d\.\d\d \/ 5/.test(doc), 'scorecard doc has weighted total');
const meta = { title: 'T', status: 'draft', owner: 'HR', version: '0.1', reviewer: '', date: '2026-12-09', lang: 'en', statusLabel: 'Draft' };
async function unzip(blob) {
  const buf = Buffer.from(await blob.arrayBuffer()), out = {};
  let i = buf.length - 22; while (i > 0 && buf.readUInt32LE(i) !== 0x06054b50) i--;
  const n = buf.readUInt16LE(i + 10); let p = buf.readUInt32LE(i + 16);
  for (let k = 0; k < n; k++) {
    const nl = buf.readUInt16LE(p + 28), el = buf.readUInt16LE(p + 30), cl = buf.readUInt16LE(p + 32), off = buf.readUInt32LE(p + 42), size = buf.readUInt32LE(p + 24);
    const name = buf.slice(p + 46, p + 46 + nl).toString(); const ll = 30 + buf.readUInt16LE(off + 26) + buf.readUInt16LE(off + 28);
    out[name] = buf.slice(off + ll, off + ll + size).toString('utf8'); p += 46 + nl + el + cl;
  }
  return out;
}
for (const l of ['en', 'ar']) {
  const m = { ...meta, lang: l, title: l === 'ar' ? 'عنوان' : 'Title' };
  const d = await unzip(P.buildDocx('# Head\n\nhello <b> & "q"\n\n## Table\n\nA | B\n1 | 2\n\n- one\n- two', m));
  ok(d['word/document.xml'] && d['[Content_Types].xml'], 'docx parts ' + l);
  ok(d['word/document.xml'].includes('&lt;b&gt;') && d['word/document.xml'].includes('&amp;'), 'docx escapes text');
  ok(l !== 'ar' || d['word/document.xml'].includes('<w:bidi/>'), 'docx rtl');
}
const sheets = t33.curated.xlsx(d33.v, 'en', { status: 'Draft' });
const x = await unzip(P.buildXlsx(sheets, 'en'));
const s1 = x['xl/worksheets/sheet1.xml'];
ok(/<f>SUM\(B/.test(s1) && /<f>IF\(OR\(B/.test(s1), 'xlsx has visible formulas');
ok(s1.includes('rightToLeft') === false, 'xlsx ltr for en');
const inj = P.buildXlsx([{ name: 'S', rows: [[{ v: '=HYPERLINK("http://x")', s: 'cell' }, { v: '+1+1', s: 'cell' }]] }], 'en');
const xi = await unzip(inj);
ok(!/<t[^>]*>=HYPERLINK/.test(xi['xl/worksheets/sheet1.xml']) && xi['xl/worksheets/sheet1.xml'].includes("'=HYPERLINK") , 'formula injection neutralised');
const xa = await unzip(P.buildXlsx(P.getTool('10-2').curated.xlsx({ periodLabel: 'H1', months: '6', hcStart: '40', hcEnd: '44', leavers: '3', voluntary: '2' }, 'ar', { status: 'مسودة' }), 'ar'));
ok(xa['xl/worksheets/sheet1.xml'].includes('rightToLeft="1"'), 'xlsx rtl for ar');
ok(P.fileName(t21, d21, 'en', 'docx').startsWith('Job-Description-Builder') || /^[\p{L}\p{N}-]+-\d{4}-\d{2}-\d{2}-v[\w.]+\.docx$/u.test(P.fileName(t21, d21, 'en', 'docx')), 'safe file name: ' + P.fileName(t21, d21, 'en', 'docx'));
ok(!/[\\/:*?"<>|\s]/.test(P.fileName({ title: ['a/b:c', ''], curated: null }, { v: {}, meta: { version: '1' } }, 'en', 'docx')), 'file name sanitised');

// No AI service anywhere in shipped code
const shipped = ['app', 'tools', 'search', 'export', 'supabase'].map(f => fs.readFileSync(path.join(root, f + '.js'), 'utf8')).join('\n');
ok(!/api\.anthropic|api\.openai|openai\.com|generativelanguage|x-api-key|ANTHROPIC_API|embedding/i.test(shipped), 'no AI endpoint or key in shipped code');

console.log(passes + ' passed, ' + fails + ' failed');
process.exit(fails ? 1 : 0);
