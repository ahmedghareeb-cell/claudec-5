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
// Every tool has a curated form (the generic engine remains only as a fallback for new content)
ok(P.TOOLS.every(t => t.curated), 'all 40 tools are curated');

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


// Hiring (01) and onboarding (04) tools
{
  const wf = P.calc.workforce([{ dept: 'A', now: '10', needed: '12', avgCost: '300000' }, { dept: 'B', now: '5', needed: '4', avgCost: '100' }]);
  eq([wf.now, wf.need, wf.gap, wf.cost], [15, 16, 2, 600000], 'workforce gap and cost (negative gaps not netted)');
  eq(P.calc.roleScore({ rev: '5', urg: '4', risk: '4', diff: '3', cost: '3' }), 4.05, 'role score 4.05');
  const rk = P.calc.ranking([{ role: 'X', rev: '5', urg: '4', risk: '4', diff: '3', cost: '3' }, { role: 'Y', rev: '3', urg: '3', risk: '3', diff: '2', cost: '4' }, { role: 'Z', rev: '3' }]);
  eq([rk.list[0].rank, rk.list[1].rank, rk.list[2].rank, rk.close.diff], [1, 2, null, 1.1], 'ranking and closest call');
  const sc = P.calc.schedule('2027-03-01', '1', [{ step: 'a', days: '7' }, { step: 'b', days: '14' }, { step: 'c', days: '14' }, { step: 'd', days: '7' }, { step: 'e', days: '5' }, { step: 'Day 1', days: '0' }]);
  eq([sc.total, sc.begin, sc.steps[4].notice, sc.steps[5].finish], [77, '2026-12-14', true, '2027-03-01'], 'backward schedule with notice period');
  const fn = P.calc.funnel({ hires: '1', weeks: '8', pReply: '30', pScreen: '50', pInterview: '50', pOffer: '25', pAccept: '80' });
  eq([fn.stages[0].n, fn.stages[0].perWeek, fn.stages[4].n], [107, 14, 2], 'sourcing funnel');
  eq(P.calc.funnel({ hires: '1', weeks: '8', pReply: '0', pScreen: '50', pInterview: '50', pOffer: '25', pAccept: '80' }), null, 'funnel rejects zero rate');
  eq(P.date.addMonths('2027-01-31', 1), '2027-02-28', 'month-end clamp');
  eq(P.date.addDays('2027-03-01', -7), '2027-02-22', 'addDays');
  const d13 = P.newDraft(); d13.v = { role: 'R', startDate: '2027-03-01', noticeMonths: '1', probationMonths: '4', steps: [{ step: 'a', days: '5' }] };
  ok(P.validate(P.getTool('01-3'), d13, 'en').errors.some(e => /3 months/.test(e.msg)), 'probation over 3 months rejected');
  const d42 = P.newDraft(); d42.v = { role: 'R', startDate: '2027-03-01', location: 'Cairo', items: [{ item: 'Contract', stage: 'before', owner: 'HR', offset: '-7' }] };
  ok(P.docText(P.getTool('04-2'), d42, 'en').includes('22 February 2027'), 'checklist due date from offset');
  const d101 = P.newDraft(); d101.v = { periodLabel: 'X', minGroup: '3', measures: [{ measure: 'm' }] };
  ok(P.validate(P.getTool('10-3'), d101, 'en').errors.some(e => e.key === 'minGroup'), 'group under 5 rejected');
  for (const t of P.TOOLS.filter(x => x.curated)) for (const l of ['en', 'ar']) {
    const d = P.newDraft(); let good = true;
    try { P.docText(t, d, l); P.promptText(t, d, l); P.validate(t, d, l); if (t.curated.xlsx) P.buildXlsx(t.curated.xlsx(d.v, l, { status: 'Draft' }), l); } catch (e) { good = false; console.error(t.id, l, e.message); }
    ok(good, 'curated tool survives empty input: ' + t.id + ' ' + l);
  }
  const x01 = await unzip(P.buildXlsx(P.getTool('04-2').curated.xlsx(d42.v, 'en', { status: 'Draft' }), 'en'));
  ok(/\$B\$3\+D/.test(x01['xl/worksheets/sheet1.xml']), 'checklist due date is a formula');
}

// Interview preparation (03)
{
  eq(P.calc.agenda('60').map(a => a.from + '-' + a.to).join(' '), '0-5 5-35 35-50 50-55 55-60', 'agenda for 60 minutes matches the approved template');
  eq(P.calc.agenda('20'), null, 'agenda needs 25+ minutes');
  const rounds = [{ name: 'HR', who: 'HR', criteria: 'Ownership, Technical reading' }, { name: 'Tech', who: 'Lead', criteria: 'technical reading' }, { name: 'Panel', who: 'HR', criteria: 'Ownership' }];
  const cov = P.calc.coverage([{ criterion: 'Ownership' }, { criterion: 'Technical reading' }, { criterion: 'Negotiation' }], rounds);
  eq(cov.map(c => [c.rounds, c.interviewers, c.ok]), [[2, 1, false], [2, 2, true], [0, 0, false]], 'criteria coverage needs two different interviewers');
  ok(P.calc.sensitive('Are you married?') && P.calc.sensitive('هل أنت متزوج؟') && !P.calc.sensitive('Tell me about a tender'), 'sensitive-topic check');
  const cr = P.calc.candRank([{ ref: 'A', total: '4.1', salary: '30000' }, { ref: 'B', total: '4.1', salary: '40000' }, { ref: 'C', total: '3.0' }], '25000', '35000');
  eq([cr.list.map(x => x.rank), cr.list.map(x => x.outside), cr.ties], [[1, 1, 3], [false, true, null], true], 'candidate ranking, ties and band check');
  const d34 = P.newDraft(); d34.v = { role: 'R', bandMin: '40000', bandMax: '30000', chosen: 'Z', cands: [{ ref: 'A', total: '4' }] };
  const e34 = P.validate(P.getTool('03-4'), d34, 'en').errors;
  ok(e34.some(e => e.key === 'bandMax') && e34.some(e => e.key === 'chosen'), 'band order and unknown chosen code rejected');
  const d32 = P.newDraft(); d32.v = { role: 'R', qs: [{ criterion: 'X', behav: 'Are you married?' }] };
  ok(P.validate(P.getTool('03-2'), d32, 'en').warnings.some(w => /marital/.test(w)), 'sensitive question flagged');
}

// Communications (05) and performance reviews (07)
{
  eq(P.calc.words('One two  three. 4 five'), 5, 'word count ignores spacing');
  eq(P.calc.privacy('mail a@b.com or 01012345678 ID 29001011234567'), ['id', 'email', 'phone'], 'privacy detector finds ID, email, phone');
  ok(P.calc.health('he is sick') && P.calc.health('هو مريض') && !P.calc.health('lunch break'), 'health mention detector');
  const log = [{ date: '2026-12-01' }, { date: '2026-12-05' }, { date: '2026-12-10' }, { date: '2026-12-15' }];
  eq(P.calc.recency(log, '2026-01-01', '2026-12-31').flagged, true, 'recency bias flagged when evidence is bunched at year end');
  eq(P.calc.recency([{ date: '2026-02-01' }, { date: '2026-05-01' }, { date: '2026-09-01' }], '2026-01-01', '2026-12-31').flagged, false, 'spread evidence passes recency check');
  const v = (id, vals) => { const d = P.newDraft(); d.v = vals; return P.validate(P.getTool(id), d, 'en'); };
  ok(v('05-4', { sender: 'MD', audience: 'All', situation: 's', companyAction: 'x', approved: 'no', contact: 'HR' }).errors.some(e => e.key === 'approved'), 'unapproved wellbeing promise blocked');
  ok(v('05-3', { team: 'T', period: 'W1', headlines: 'a', metrics: [{ label: 'offers', total: '4', good: '6' }] }).errors.length > 0, 'successes above total rejected');
  ok(v('05-3', { team: 'T', period: 'W1', headlines: 'a', attn: [{ item: 'late', owner: '' }] }).errors.some(e => e.col === 'owner'), 'delay without owner rejected');
  ok(v('07-1', { role: 'R', periodStart: '2026-01-01', periodEnd: '2026-12-31', goals: [{ goal: 'g' }], behaviours: [{ name: 'Ownership', rating: 'meets', example: '' }] }).errors.some(e => e.col === 'example'), 'rating without example rejected');
  ok(v('07-2', { role: 'R', periodStart: '2027-01-01', periodEnd: '2027-12-31', goals: [{ outcome: 'o', deadline: '2028-02-01' }] }).errors.some(e => e.col === 'deadline'), 'goal deadline after period rejected');
  ok(v('07-4', { who: 'R', startDate: '2027-01-01', summary: 's', below: 'yes', areas: [{ area: 'A' }], plan: [{ step: 's', review: '2027-02-01' }] }).warnings.some(w => /60 to 90/.test(w)), 'improvement plan length checked');
  eq(P.docText(P.getTool('05-2'), (() => { const d = P.newDraft(); d.v = { change: 'c', launchDate: '2027-02-01', audience: 'a', msgs: [{ name: 'Reminder', offset: '7' }, { name: 'Brief', offset: '-3' }] }; return d; })(), 'en').indexOf('Brief') < 0 ? 'x' : 'ok', 'ok', 'change plan document builds');
}

// Training (06) and employee feedback (09)
{
  const v = (id, vals) => { const d = P.newDraft(); d.v = vals; return P.validate(P.getTool(id), d, 'en'); };
  const tp = P.calc.trainPlan([{ need: 'a', prio: 'mand', cost: '1000' }, { need: 'b', prio: 'rev', cost: '30000' }, { need: 'c', prio: 'nice', cost: '8000' }], '30000');
  eq([tp.total, tp.over, tp.by.mand], [39000, 9000, 1000], 'training budget totals and overage');
  eq(P.calc.checkDate('2027', 'q2'), '2027-09-30', 'behaviour check is 3 months after quarter end');
  ok(v('06-1', { team: 'T', year: '2027', budget: '100', courses: [{ need: 'x', prio: 'rev', cost: '10' }] }).errors.some(e => e.col === 'measure'), 'course without business measure rejected');
  eq(P.calc.pathCheck([{ name: 'a', endMonth: '6' }, { name: 'b', endMonth: '12' }, { name: 'c', endMonth: '24' }]).increasing, true, 'path months increasing');
  ok(v('06-3', { current: 'a', next: 'b', gap: 'g', promise: 'We guarantee promotion in 12 months', stages: [{ name: 's', endMonth: '12' }] }).warnings.some(w => /guarantee/.test(w)), 'promotion guarantee flagged');
  ok(v('06-3', { current: 'a', next: 'b', gap: 'g', promise: 'p', stages: [{ name: 's1', endMonth: '12' }, { name: 's2', endMonth: '6' }] }).errors.length > 0, 'decreasing stage months rejected');
  ok(v('06-4', { team: 'T', res: [{ topic: 'x', resource: 'See www.example.com', type: 'course', ver: 'no' }] }).warnings.some(w => /link/.test(w)), 'unverified link flagged');
  const sv = P.calc.survey([{ theme: 'W', team: 'A', n: '10', score: '3', prev: '3.5' }, { theme: 'W', team: 'B', n: '10', score: '4', prev: '3.5' }, { theme: 'W', team: 'C', n: '3', score: '1' }], '5');
  eq([sv.list[0].score, sv.list[0].delta, sv.list[0].gap, sv.suppressed], [3.5, 0, 1, 1], 'survey weighted score, delta, gap, small group hidden');
  ok(!P.docText(P.getTool('09-3'), (() => { const d = P.newDraft(); d.v = { minGroup: '5', scores: [{ theme: 'W', team: 'SECRETTEAM', n: '3', score: '1' }] }; return d; })(), 'en').includes('SECRETTEAM'), 'groups under minimum never appear in the document');
  ok(v('09-1', { type: 'annual', invite: 'Hello', deadline: '2027-03-15', qs: [{ theme: 't', q: "Don't you agree the CEO is great?", rev: 'no' }] }).warnings.some(w => /leading/.test(w)), 'leading question flagged');
  ok(v('09-4', { findings: 'f', startDate: '2027-04-01', actions: [{ change: 'c', owner: 'o', date: '2027-09-01' }] }).warnings.some(w => /90 days/.test(w)), 'action after 90 days flagged');
  ok(v('09-4', { findings: 'f', startDate: '2027-04-01', actions: [{ change: 'c', date: '2027-05-01' }] }).errors.some(e => e.col === 'owner'), 'action without owner rejected');
  ok(v('09-3', { minGroup: '5', scores: [{ theme: 'W', team: 'A', n: '9', score: '3' }], comments: [{ theme: 'x', quote1: 'call me on 01012345678' }] }).warnings.some(w => /phone/.test(w)), 'identifying detail in quotes flagged');
}

// Policies (08) and people reports (10)
{
  const v = (id, vals) => { const d = P.newDraft(); d.v = vals; return P.validate(P.getTool(id), d, 'en'); };
  const pl = P.calc.policyLegal([{ text: 'Staff may be dismissed after 3 warnings', legal: 'no' }, { text: 'Remote days are agreed', legal: 'yes' }, { text: 'Lunch is at 1pm', legal: 'no' }]);
  eq([pl.flagged, pl.suspect], [[2], [1]], 'policy statements needing legal check detected');
  ok(v('08-1', { name: 'P', problem: 'x', who: 'w', stmts: [{ text: 'Overtime is paid', legal: '' }] }).errors.some(e => e.col === 'legal'), 'legal dependency must be answered');
  ok(v('08-1', { name: 'P', problem: 'x', who: 'w', effective: '2027-04-01', review: '2027-01-01', stmts: [{ text: 'a', legal: 'no' }] }).errors.some(e => e.key === 'review'), 'review before effective rejected');
  const d81 = P.newDraft(); d81.v = { name: 'P', problem: 'x', who: 'w', stmts: [{ text: 'Overtime rules apply', legal: 'yes' }] };
  const t81 = P.docText(P.getTool('08-1'), d81, 'en'); ok(t81.includes('[LEGAL CHECK]') && !/Approved/.test(t81.replace('approve it', '')), 'policy doc lists legal checks and is not marked approved');
  ok(v('08-2', { policy: 'P', text: 't', overall: 'ready', issues: [{ issue: 'i', sev: 'high', fix: 'f' }] }).errors.some(e => e.key === 'overall'), 'ready with a high issue rejected');
  ok(v('08-2', { policy: 'P', text: 't', overall: 'changes', issues: [{ issue: 'i', sev: '', fix: '' }] }).errors.length >= 2, 'issue needs severity and wording');
  const hb = P.calc.handbook([{ chapter: 'A', exists: 'no', risk: 'low', effort: 's' }, { chapter: 'B', exists: 'no', risk: 'high', effort: 'l' }, { chapter: 'C', exists: 'yes' }]);
  eq(hb.missing.map(x => x.chapter), ['B', 'A'], 'missing policies ranked by risk');
  ok(v('08-3', { chapters: [{ chapter: 'A', exists: 'no' }] }).errors.some(e => e.col === 'risk'), 'missing policy needs risk estimate');
  eq(P.calc.countItems('a; b, c\nd'), 4, 'policy item count');
  const hc = P.calc.headcount([{ dept: 'A', start: '10', joiners: '2', leavers: '1', tin: '1', tout: '0', budget: '10' }, { dept: 'B', start: '5', joiners: '0', leavers: '0', budget: '5' }], '2027-03-31', [{ role: 'R', opened: '2027-03-01' }]);
  eq([hc.list[0].end, hc.list[0].variance, hc.list[0].pct, hc.list[0].flag, hc.tot.end, hc.open[0].days], [12, 2, 20, true, 17, 30], 'headcount roll-forward, variance, flag, days open');
  ok(v('10-1', { month: 'M', asOf: '2027-03-31', depts: [{ dept: 'A', start: '1', leavers: '5', budget: '2' }] }).errors.length > 0, 'negative ending headcount rejected');
  ok(v('10-4', { month: 'M', kpis: [{ metric: 'Headcount', value: '1' }], decisions: [{ decision: 'd' }], dict: [{ metric: 'Headcount', formula: 'f' }] }).errors.some(e => e.key === 'dict'), 'dictionary needs source and owner');
}
// No AI service anywhere in shipped code
const shipped = ['app', 'tools', 'search', 'export', 'supabase'].map(f => fs.readFileSync(path.join(root, f + '.js'), 'utf8')).join('\n');
ok(!/api\.anthropic|api\.openai|openai\.com|generativelanguage|x-api-key|ANTHROPIC_API|embedding/i.test(shipped), 'no AI endpoint or key in shipped code');

console.log(passes + ' passed, ' + fails + ' failed');
process.exit(fails ? 1 : 0);
