// Tool registry and deterministic logic: fields, prompt builder, document builder, validation, calculations.
// Nothing here calls an AI service. Prompts are assembled from approved text plus the user's own form values.
(function () {
  'use strict';
  var PH = (window.PH = window.PH || {});
  var RE = /\[[^\]\n]{1,160}\]/g;
  var STOP = {}; // instruction tokens that are part of approved prompt text, not form fields
  ['to confirm', 'legal check', 'to verify', 'للتاكيد', 'مراجعه قانونيه', 'للتحقق'].forEach(function (s) { STOP[PH.norm(s)] = true; });

  function li(lang) { return lang === 'ar' ? 1 : 0; }
  function B(lang) { var i = li(lang); return function (en, ar) { return i ? ar : en; }; }
  function nk(raw) { return PH.norm(String(raw).replace(/^\[|\]$/g, '')); }
  function phList(text) {
    var seen = {}, out = [];
    (String(text).match(RE) || []).forEach(function (m) { if (!seen[m] && !STOP[nk(m)]) { seen[m] = true; out.push(m); } });
    return out;
  }
  function num(x) { if (x === '' || x == null) return NaN; var n = parseFloat(String(x).replace(',', '.')); return isFinite(n) ? n : NaN; }
  function r2(x) { return Math.round(x * 100) / 100; }
  function r1(x) { return Math.round(x * 10) / 10; }
  function plain(s) { return String(s == null ? '' : s).replace(/\r/g, '').replace(/^(#+|-)\s+/gm, '').trim(); }
  function cell(s) { return String(s == null ? '' : s).replace(/\r/g, '').replace(/\s*\n\s*/g, ' ').replace(/\|/g, '/').trim(); }
  function bullets(s) { return plain(s).split('\n').map(function (x) { return x.trim(); }).filter(Boolean).map(function (x) { return '- ' + x; }).join('\n'); }
  function tableLines(rows) { return rows.map(function (r) { return r.map(cell).join(' | '); }).join('\n'); }
  function opt(options, v, lang) { for (var i = 0; i < options.length; i++) if (options[i].v === v) return options[i].l[li(lang)]; return v || ''; }

  var ACR = /\b(jd|fy|hr|egp|cv|rfq|kpi)\b/g;
  function sentence(s) {
    if (s === s.toUpperCase() && /[A-Z]/.test(s)) s = s.charAt(0) + s.slice(1).toLowerCase();
    return s.replace(ACR, function (m) { return m.toUpperCase(); });
  }
  function splitLabel(raw, ar) {
    var s = raw.replace(/^\[|\]$/g, '').trim();
    var m = ar ? /[:،,]/.exec(s) : /[:,]/.exec(s);
    var label = m ? s.slice(0, m.index).trim() : s;
    var hint = m ? s.slice(m.index + 1).trim() : '';
    if (!label) { label = s; hint = ''; }
    return { label: ar ? label : sentence(label), hint: hint };
  }

  // ---------- Reference data ----------
  var OUTPUTS = {
    '01': [['Workforce plan', 'خطة القوى العاملة'], ['Role-priority sheet', 'ورقة أولويات الوظائف'], ['Hiring schedule', 'جدول التوظيف'], ['Sourcing plan', 'خطة الاستقطاب']],
    '02': [['Role profile', 'ملف الوظيفة'], ['Responsibility list', 'قائمة المسؤوليات'], ['Skills matrix', 'مصفوفة المهارات'], ['30/90/365-day criteria', 'معايير النجاح بعد 30/90/365 يومًا']],
    '03': [['Interview guide', 'دليل المقابلة'], ['Question set', 'مجموعة الأسئلة'], ['Scorecard', 'بطاقة التقييم'], ['Decision record', 'محضر القرار']],
    '04': [['30/60/90-day plan', 'خطة 30/60/90 يومًا'], ['Checklist', 'قائمة تحقق'], ['Stakeholder map', 'خريطة أصحاب المصلحة'], ['Resource list', 'قائمة المصادر']],
    '05': [['Announcement', 'إعلان'], ['Change messages', 'رسائل التغيير'], ['Team update', 'تحديث الفريق'], ['Wellbeing message', 'رسالة رفاهية']],
    '06': [['Training plan', 'خطة التدريب'], ['Role-learning matrix', 'مصفوفة التعلّم حسب الدور'], ['Development path', 'مسار التطوير'], ['Learning resources', 'مصادر التعلّم']],
    '07': [['Review form', 'نموذج التقييم'], ['Goal sheet', 'ورقة الأهداف'], ['Rating guide', 'دليل التقدير'], ['Development plan', 'خطة التطوير']],
    '08': [['Policy draft', 'مسودة سياسة'], ['Review checklist', 'قائمة المراجعة'], ['Handbook outline', 'هيكل الدليل'], ['Change record', 'سجل التغييرات']],
    '09': [['Survey', 'استبيان'], ['Pulse questions', 'أسئلة النبض'], ['Manual analysis sheet', 'ورقة التحليل اليدوي'], ['Action plan', 'خطة الإجراءات']],
    '10': [['Headcount report', 'تقرير العدد'], ['Attrition worksheet', 'ورقة ترك العمل'], ['Diversity summary', 'ملخص التنوع'], ['Custom report', 'تقرير مخصص']]
  };
  PH.GOV = { owner: ['HR (owner to be assigned)', 'الموارد البشرية (يُحدَّد المالك)'], version: '0.1', status: 'draft', lastReviewed: '2026-11-04', nextReview: '2027-05-04' };

  function F(key, en, ar, o) { return Object.assign({ key: key, label: [en, ar], type: 'text', required: false, max: 200 }, o || {}); }
  var WORK_PATTERNS = [
    { v: 'office', l: ['Office-based', 'من المكتب'] }, { v: 'hybrid', l: ['Hybrid', 'هجين'] },
    { v: 'site', l: ['Site-based', 'في المواقع'] }, { v: 'rotation', l: ['Rotation', 'نظام التناوب'] }
  ];
  var JD_COMMON = [
    F('jobTitle', 'Job title', 'المسمى الوظيفي', { required: true, max: 80, shared: true, example: ['Tendering Engineer', 'مهندس مناقصات'] }),
    F('department', 'Department', 'الإدارة', { max: 80, shared: true, example: ['Tendering', 'المناقصات'] }),
    F('reportsTo', 'Reports to', 'يتبع', { max: 80, shared: true, example: ['Tendering Manager', 'مدير المناقصات'] })
  ];

  // ---------- Curated tools (hand-built forms) ----------
  var CUR = {};

  CUR['02-1'] = {
    qualifier: function (v) { return v.jobTitle; },
    fields: JD_COMMON.concat([
      F('purpose', 'Purpose of the role', 'غرض الوظيفة', { type: 'textarea', required: true, max: 400, hint: ['Two sentences: what the role delivers and for whom.', 'جملتان: ماذا تقدّم الوظيفة ولمن.'], example: ['Turn client RFQs into compliant, competitive offers on time.', 'تحويل طلبات عروض الأسعار إلى عروض مطابقة وتنافسية في موعدها.'] }),
      F('location', 'Location', 'الموقع', { max: 100 }),
      F('workPattern', 'Working pattern', 'نمط العمل', { type: 'select', options: WORK_PATTERNS }),
      F('travel', 'Travel and site visits', 'السفر والزيارات الميدانية', { max: 150 }),
      F('contacts', 'Key contacts (one per line)', 'جهات الاتصال الرئيسية (واحدة في كل سطر)', { type: 'textarea', max: 600 }),
      F('tools', 'Tools and systems', 'الأدوات والأنظمة', { max: 150, example: ['Odoo CRM, Excel', 'أودو CRM، إكسل'] }),
      F('differsFrom', 'Similar role to compare with', 'وظيفة مشابهة للمقارنة', { max: 100 })
    ]),
    slotLabels: [['Job title', 'المسمى الوظيفي'], ['Notes from the hiring manager', 'ملاحظات المدير المباشر'], ['Similar role', 'وظيفة مشابهة']],
    slots: function (v, lang) {
      var t = B(lang), n = [];
      if (v.purpose) n.push(t('Purpose: ', 'الغرض: ') + plain(v.purpose));
      if (v.department) n.push(t('Department: ', 'الإدارة: ') + v.department);
      if (v.reportsTo) n.push(t('Reports to: ', 'يتبع: ') + v.reportsTo);
      if (v.location) n.push(t('Location: ', 'الموقع: ') + v.location);
      if (v.workPattern) n.push(t('Working pattern: ', 'نمط العمل: ') + opt(WORK_PATTERNS, v.workPattern, lang));
      if (v.travel) n.push(t('Travel: ', 'السفر: ') + v.travel);
      if (v.contacts) n.push(t('Key contacts: ', 'جهات الاتصال: ') + plain(v.contacts).replace(/\n+/g, '; '));
      if (v.tools) n.push(t('Tools: ', 'الأدوات: ') + v.tools);
      return [v.jobTitle, n.join('\n'), v.differsFrom];
    },
    doc: function (v, l) {
      var t = B(l), o = [];
      o.push('# ' + t('Role profile', 'ملف الوظيفة') + ' — ' + plain(v.jobTitle));
      if (v.purpose) o.push('## ' + t('Purpose', 'الغرض'), plain(v.purpose));
      var rows = [[t('Item', 'البند'), t('Detail', 'التفاصيل')]];
      function add(a, b) { if (b) rows.push([a, b]); }
      add(t('Department', 'الإدارة'), v.department); add(t('Reports to', 'يتبع'), v.reportsTo); add(t('Location', 'الموقع'), v.location);
      add(t('Working pattern', 'نمط العمل'), opt(WORK_PATTERNS, v.workPattern, l)); add(t('Travel', 'السفر'), v.travel); add(t('Tools and systems', 'الأدوات والأنظمة'), v.tools);
      if (rows.length > 1) o.push('## ' + t('Key facts', 'بيانات أساسية'), tableLines(rows));
      if (v.contacts) o.push('## ' + t('Key contacts', 'جهات الاتصال الرئيسية'), bullets(v.contacts));
      if (v.differsFrom) o.push('## ' + t('How this role differs', 'ما يميّز هذه الوظيفة'), t('Compared with: ', 'مقارنةً بـ: ') + plain(v.differsFrom));
      return o.join('\n\n');
    },
    validate: function (v, l) { return []; }
  };

  CUR['02-2'] = {
    qualifier: function (v) { return v.jobTitle; },
    fields: JD_COMMON.slice(0, 2).concat([
      F('duties', 'Responsibilities', 'المسؤوليات', { type: 'rows', required: true, minRows: 1, maxRows: 10, columns: [
        { key: 'duty', label: ['Responsibility (start with a verb)', 'المسؤولية (ابدأ بفعل)'], type: 'text', max: 160 },
        { key: 'output', label: ['Output', 'المخرج'], type: 'text', max: 120 },
        { key: 'measure', label: ['How it is judged', 'كيف تُقيَّم'], type: 'text', max: 120 },
        { key: 'share', label: ['% of time', 'نسبة الوقت %'], type: 'number', min: 0, max: 100 }
      ] }),
      F('notPart', 'Not part of this role (one per line)', 'ليست من اختصاص الوظيفة (واحدة في كل سطر)', { type: 'textarea', max: 500 })
    ]),
    slotLabels: [['Job title', 'المسمى الوظيفي'], ['Notes or old job description', 'الملاحظات أو الوصف القديم']],
    slots: function (v, lang) {
      var lines = (v.duties || []).filter(function (r) { return r.duty; }).map(function (r) { return '- ' + [r.duty, r.output, r.measure, r.share ? r.share + '%' : ''].filter(Boolean).join(' — '); });
      return [v.jobTitle, lines.join('\n')];
    },
    doc: function (v, l) {
      var t = B(l), o = [], rows = (v.duties || []).filter(function (r) { return r.duty; });
      o.push('# ' + t('Key responsibilities', 'المسؤوليات الرئيسية') + ' — ' + plain(v.jobTitle));
      if (v.department) o.push(t('Department: ', 'الإدارة: ') + plain(v.department));
      var tbl = [[t('No.', 'م'), t('Responsibility', 'المسؤولية'), t('Output', 'المخرج'), t('How it is judged', 'كيف تُقيَّم'), t('% of time', 'نسبة الوقت %')]];
      rows.forEach(function (r, i) { tbl.push([String(i + 1), r.duty, r.output, r.measure, r.share]); });
      if (tbl.length > 1) o.push('## ' + t('Responsibilities', 'المسؤوليات'), tableLines(tbl));
      var tot = PH.calc.timeShare(rows);
      if (tot.entered) o.push(t('Time share total: ', 'إجمالي نسبة الوقت: ') + tot.total + '%');
      if (v.notPart) o.push('## ' + t('Not part of this role', 'ليست من اختصاص الوظيفة'), bullets(v.notPart));
      return o.join('\n\n');
    },
    validate: function (v, l) {
      var t = B(l), e = [], w = [], rows = v.duties || [];
      rows.forEach(function (r, i) {
        if (r.share !== '' && r.share != null) { var s = num(r.share); if (!(s >= 0 && s <= 100)) e.push({ key: 'duties', row: i, col: 'share', msg: t('Enter a percentage from 0 to 100.', 'أدخل نسبة من 0 إلى 100.') }); }
        if ((r.output || r.measure || r.share) && !r.duty) e.push({ key: 'duties', row: i, col: 'duty', msg: t('Describe the responsibility for this row.', 'صِف المسؤولية في هذا الصف.') });
      });
      var tot = PH.calc.timeShare(rows);
      if (tot.entered && Math.abs(tot.total - 100) > 0.001) w.push(t('Time shares total ' + tot.total + '%. Aim for 100%.', 'إجمالي نسب الوقت ' + tot.total + '٪. المستهدف 100٪.'));
      if (rows.filter(function (r) { return r.duty; }).length > 8) w.push(t('More than 8 responsibilities. Consider grouping them.', 'أكثر من 8 مسؤوليات. فكّر في دمج بعضها.'));
      return { errors: e, warnings: w };
    }
  };

  var SKILL_GROUPS = [{ v: 'technical', l: ['Technical knowledge', 'المعرفة الفنية'] }, { v: 'tools', l: ['Tools and systems', 'الأدوات والأنظمة'] }, { v: 'behaviours', l: ['Behaviours', 'السلوكيات'] }, { v: 'language', l: ['Language and education', 'اللغة والمؤهل'] }];
  var SKILL_LEVELS = [{ v: 'must', l: ['Must have', 'أساسي'] }, { v: 'nice', l: ['Nice to have', 'مفضّل'] }];
  CUR['02-3'] = {
    qualifier: function (v) { return v.jobTitle; },
    fields: JD_COMMON.slice(0, 2).concat([
      F('skills', 'Skills', 'المهارات', { type: 'rows', required: true, minRows: 1, maxRows: 16, columns: [
        { key: 'skill', label: ['Skill', 'المهارة'], type: 'text', max: 120 },
        { key: 'group', label: ['Group', 'المجموعة'], type: 'select', options: SKILL_GROUPS },
        { key: 'level', label: ['Level', 'المستوى'], type: 'select', options: SKILL_LEVELS },
        { key: 'verify', label: ['How we verify it', 'طريقة التحقق'], type: 'text', max: 140 }
      ] })
    ]),
    slotLabels: [['Job title', 'المسمى الوظيفي']],
    slots: function (v) { return [v.jobTitle]; },
    doc: function (v, l) {
      var t = B(l), o = [], rows = (v.skills || []).filter(function (r) { return r.skill; });
      rows = rows.filter(function (r) { return r.level !== 'nice'; }).concat(rows.filter(function (r) { return r.level === 'nice'; }));
      o.push('# ' + t('Skills matrix', 'مصفوفة المهارات') + ' — ' + plain(v.jobTitle));
      if (v.department) o.push(t('Department: ', 'الإدارة: ') + plain(v.department));
      var tbl = [[t('Skill', 'المهارة'), t('Group', 'المجموعة'), t('Level', 'المستوى'), t('How we verify it', 'طريقة التحقق')]];
      rows.forEach(function (r) { tbl.push([r.skill, opt(SKILL_GROUPS, r.group, l), opt(SKILL_LEVELS, r.level || 'must', l), r.verify]); });
      if (tbl.length > 1) o.push('## ' + t('Required skills', 'المهارات المطلوبة'), tableLines(tbl));
      var must = rows.filter(function (r) { return r.level !== 'nice'; }).length;
      o.push(t('Must have: ' + must + ' (maximum 8). Nice to have: ' + (rows.length - must) + '.', 'أساسي: ' + must + ' (الحد الأقصى 8). مفضّل: ' + (rows.length - must) + '.'));
      return o.join('\n\n');
    },
    validate: function (v, l) {
      var t = B(l), e = [], w = [], rows = v.skills || [];
      var must = rows.filter(function (r) { return r.skill && r.level !== 'nice'; }).length;
      if (must > 8) e.push({ key: 'skills', msg: t('You have ' + must + ' must-have skills. The limit is 8, so move some to nice to have.', 'لديك ' + must + ' مهارات أساسية والحد الأقصى 8، انقل بعضها إلى المفضّلة.') });
      rows.forEach(function (r, i) { if (!r.skill && (r.verify || r.group)) e.push({ key: 'skills', row: i, col: 'skill', msg: t('Name the skill for this row.', 'اذكر المهارة في هذا الصف.') }); });
      rows.forEach(function (r, i) { if (r.skill && (r.level !== 'nice') && !r.verify) { if (!w.length) w.push(t('Add how each must-have skill will be verified.', 'أضف طريقة التحقق من كل مهارة أساسية.')); } });
      return { errors: e, warnings: w };
    }
  };

  var PERIODS = [{ v: 'd90', l: ['First 90 days', 'أول 90 يومًا'] }, { v: 'm12', l: ['First 12 months', 'أول 12 شهرًا'] }];
  CUR['02-4'] = {
    qualifier: function (v) { return v.jobTitle; },
    fields: JD_COMMON.slice(0, 2).concat([
      F('outcomes', 'Success outcomes', 'نتائج النجاح', { type: 'rows', required: true, minRows: 1, maxRows: 10, columns: [
        { key: 'period', label: ['Period', 'الفترة'], type: 'select', options: PERIODS },
        { key: 'outcome', label: ['Outcome', 'النتيجة'], type: 'text', max: 160 },
        { key: 'measure', label: ['Measure', 'المقياس'], type: 'text', max: 100 },
        { key: 'target', label: ['Target', 'المستهدف'], type: 'text', max: 80 },
        { key: 'source', label: ['Data source', 'مصدر البيانات'], type: 'text', max: 100 }
      ] }),
      F('warn90', 'Early-warning sign (90 days)', 'مؤشر إنذار مبكر (90 يومًا)', { max: 200 }),
      F('warn12', 'Early-warning sign (12 months)', 'مؤشر إنذار مبكر (12 شهرًا)', { max: 200 })
    ]),
    slotLabels: [['Job title', 'المسمى الوظيفي']],
    slots: function (v) { return [v.jobTitle]; },
    doc: function (v, l) {
      var t = B(l), o = [], rows = (v.outcomes || []).filter(function (r) { return r.outcome; });
      rows = rows.filter(function (r) { return r.period !== 'm12'; }).concat(rows.filter(function (r) { return r.period === 'm12'; }));
      o.push('# ' + t('Success criteria', 'معايير النجاح') + ' — ' + plain(v.jobTitle));
      if (v.department) o.push(t('Department: ', 'الإدارة: ') + plain(v.department));
      var tbl = [[t('Period', 'الفترة'), t('Outcome', 'النتيجة'), t('Measure', 'المقياس'), t('Target', 'المستهدف'), t('Data source', 'مصدر البيانات')]];
      rows.forEach(function (r) { tbl.push([opt(PERIODS, r.period || 'd90', l), r.outcome, r.measure, r.target, r.source]); });
      if (tbl.length > 1) o.push('## ' + t('Outcomes', 'النتائج'), tableLines(tbl));
      var ew = [];
      if (v.warn90) ew.push('- ' + t('90 days: ', '90 يومًا: ') + plain(v.warn90));
      if (v.warn12) ew.push('- ' + t('12 months: ', '12 شهرًا: ') + plain(v.warn12));
      if (ew.length) o.push('## ' + t('Early-warning signs', 'مؤشرات الإنذار المبكر'), ew.join('\n'));
      return o.join('\n\n');
    },
    validate: function (v, l) {
      var t = B(l), e = [], w = [], rows = v.outcomes || [];
      rows.forEach(function (r, i) { if (!r.outcome && (r.measure || r.target || r.source)) e.push({ key: 'outcomes', row: i, col: 'outcome', msg: t('Describe the outcome for this row.', 'صِف النتيجة في هذا الصف.') }); });
      rows.forEach(function (r, i) { if (r.outcome && !r.measure) { if (!w.length) w.push(t('Each outcome needs a measure and a target so it can be reviewed later.', 'تحتاج كل نتيجة إلى مقياس ومستهدف لتتم مراجعتها لاحقًا.')); } });
      return { errors: e, warnings: w };
    }
  };

  var RECS = [{ v: 'strong_yes', l: ['Strong yes', 'نعم بقوة'] }, { v: 'yes', l: ['Yes', 'نعم'] }, { v: 'no', l: ['No', 'لا'] }, { v: 'strong_no', l: ['Strong no', 'لا بقوة'] }];
  CUR['03-3'] = {
    qualifier: function (v) { return v.roleTitle; },
    hasCalc: true,
    fields: [
      F('roleTitle', 'Role', 'الوظيفة', { required: true, max: 80, shared: true }),
      F('candidateRef', 'Candidate reference (a code, not a name)', 'مرجع المرشح (رمز وليس اسمًا)', { max: 40, example: ['C-014', 'C-014'] }),
      F('interviewerRole', 'Interviewer role', 'دور المحاور', { max: 60 }),
      F('date', 'Interview date', 'تاريخ المقابلة', { type: 'date' }),
      F('criteria', 'Criteria, weights and ratings', 'المعايير والأوزان والتقديرات', { type: 'rows', required: true, minRows: 1, maxRows: 10, columns: [
        { key: 'criterion', label: ['Criterion', 'المعيار'], type: 'text', max: 100 },
        { key: 'weight', label: ['Weight %', 'الوزن %'], type: 'number', min: 0, max: 100 },
        { key: 'rating', label: ['Rating (1–5)', 'التقدير (1–5)'], type: 'number', min: 1, max: 5 },
        { key: 'evidence', label: ['Evidence (what was said or done)', 'الدليل (ما قيل أو فُعل)'], type: 'text', max: 200 },
        { key: 'concern', label: ['Concern', 'تحفظ'], type: 'text', max: 150 }
      ] }),
      F('recommendation', 'Recommendation', 'التوصية', { type: 'select', options: RECS }),
      F('candidateCount', 'Number of candidates to compare (for the prompt)', 'عدد المرشحين للمقارنة (للأمر)', { type: 'number', min: 1, max: 20 })
    ],
    example: {
      roleTitle: ['Sales Engineer', 'مهندس مبيعات'],
      criteria: [
        { criterion: ['Technical knowledge', 'المعرفة الفنية'], weight: '35', rating: '4', evidence: ['Explained a spec deviation clearly', 'شرح استثناءً في المواصفات بوضوح'], concern: ['', ''] },
        { criterion: ['Client communication', 'التواصل مع العميل'], weight: '30', rating: '5', evidence: ['', ''], concern: ['', ''] },
        { criterion: ['Commercial sense', 'الحس التجاري'], weight: '20', rating: '3', evidence: ['', ''], concern: ['', ''] },
        { criterion: ['Ownership', 'تحمّل المسؤولية'], weight: '15', rating: '4', evidence: ['', ''], concern: ['', ''] }
      ]
    },
    slotLabels: [['Role', 'الوظيفة'], ['Criteria', 'المعايير'], ['Number of candidates', 'عدد المرشحين']],
    slots: function (v) {
      var crit = (v.criteria || []).filter(function (r) { return r.criterion; }).map(function (r) { return r.criterion + (r.weight !== '' && r.weight != null ? ' (' + r.weight + '%)' : ''); }).join(', ');
      return [v.roleTitle, crit, v.candidateCount];
    },
    doc: function (v, l) {
      var t = B(l), o = [], rows = (v.criteria || []).filter(function (r) { return r.criterion; });
      var c = PH.calc.scorecard(rows);
      o.push('# ' + t('Interview scorecard', 'بطاقة تقييم المقابلة') + ' — ' + plain(v.roleTitle));
      var kv = [[t('Item', 'البند'), t('Detail', 'التفاصيل')]];
      if (v.candidateRef) kv.push([t('Candidate reference', 'مرجع المرشح'), v.candidateRef]);
      if (v.interviewerRole) kv.push([t('Interviewer role', 'دور المحاور'), v.interviewerRole]);
      if (v.date) kv.push([t('Interview date', 'تاريخ المقابلة'), PH.fmtDate(v.date, l)]);
      if (kv.length > 1) o.push(tableLines(kv));
      var tbl = [[t('Criterion', 'المعيار'), t('Weight %', 'الوزن %'), t('Rating (1–5)', 'التقدير (1–5)'), t('Weighted score', 'الدرجة الموزونة'), t('Evidence', 'الدليل'), t('Concern', 'تحفظ')]];
      rows.forEach(function (r, i) { tbl.push([r.criterion, r.weight, r.rating, c.rows[i] != null ? c.rows[i].toFixed(2) : '', r.evidence, r.concern]); });
      if (tbl.length > 1) o.push('## ' + t('Scores', 'الدرجات'), tableLines(tbl));
      o.push(t('Weights total: ', 'مجموع الأوزان: ') + c.sumW + '%');
      o.push(c.complete && c.weightsOk ? t('Weighted total: ', 'المجموع الموزون: ') + c.total.toFixed(2) + ' / 5'
        : t('Weighted total: not available yet (' + (c.n - c.rated) + ' rating(s) missing or weights not 100%).', 'المجموع الموزون: غير متاح بعد (' + (c.n - c.rated) + ' تقدير ناقص أو الأوزان لا تساوي 100٪).'));
      if (v.recommendation) o.push(t('Recommendation: ', 'التوصية: ') + opt(RECS, v.recommendation, l));
      o.push(t('This scorecard supports the panel discussion. The hiring decision is made by people.', 'تدعم هذه البطاقة نقاش اللجنة، وقرار التعيين يتخذه أشخاص.'));
      return o.join('\n\n');
    },
    validate: function (v, l) {
      var t = B(l), e = [], w = [], rows = v.criteria || [];
      rows.forEach(function (r, i) {
        if (r.criterion || r.weight !== '' || r.rating !== '') {
          if (!r.criterion) e.push({ key: 'criteria', row: i, col: 'criterion', msg: t('Name the criterion.', 'اذكر المعيار.') });
          var wv = num(r.weight);
          if (!(wv >= 0 && wv <= 100)) e.push({ key: 'criteria', row: i, col: 'weight', msg: t('Enter a weight from 0 to 100.', 'أدخل وزنًا من 0 إلى 100.') });
          if (r.rating !== '' && r.rating != null) { var rv = num(r.rating); if (!(rv >= 1 && rv <= 5)) e.push({ key: 'criteria', row: i, col: 'rating', msg: t('Enter a rating from 1 to 5.', 'أدخل تقديرًا من 1 إلى 5.') }); }
        }
      });
      var c = PH.calc.scorecard(rows.filter(function (r) { return r.criterion; }));
      if (c.n && !e.length && !c.weightsOk) e.push({ key: 'criteria', msg: t('Weights total ' + c.sumW + '%. They must total exactly 100%.', 'مجموع الأوزان ' + c.sumW + '٪ ويجب أن يساوي 100٪ تمامًا.') });
      if (c.n && c.rated < c.n) w.push(t((c.n - c.rated) + ' criterion rating(s) still empty, so no weighted total is shown.', 'يوجد ' + (c.n - c.rated) + ' تقدير فارغ، لذلك لا يظهر مجموع موزون.'));
      return { errors: e, warnings: w };
    },
    xlsx: function (v, l, meta) {
      var t = B(l), rows = (v.criteria || []).filter(function (r) { return r.criterion; });
      var c = PH.calc.scorecard(rows), R = [];
      R.push([{ v: t('Interview scorecard', 'بطاقة تقييم المقابلة') + ' — ' + (v.roleTitle || ''), s: 'title' }]);
      R.push([{ v: t('Status: ', 'الحالة: ') + meta.status, s: 'note' }]);
      R.push([]);
      var head = ['Criterion', 'Weight %', 'Rating (1–5)', 'Weighted score', 'Evidence', 'Concern'];
      var headAr = ['المعيار', 'الوزن %', 'التقدير (1–5)', 'الدرجة الموزونة', 'الدليل', 'تحفظ'];
      R.push((l === 'ar' ? headAr : head).map(function (h) { return { v: h, s: 'head' }; }));
      var first = R.length + 1;
      rows.forEach(function (r, i) {
        var rn = R.length + 1, w = num(r.weight), rt = num(r.rating);
        R.push([{ v: r.criterion, s: 'cell' }, { v: isFinite(w) ? w : '', s: 'cell' }, { v: isFinite(rt) ? rt : '', s: 'cell' },
          { f: 'IF(OR(B' + rn + '="",C' + rn + '=""),"",B' + rn + '*C' + rn + '/100)', v: c.rows[i] != null ? c.rows[i] : '', s: 'cell' }, { v: r.evidence || '', s: 'cell' }, { v: r.concern || '', s: 'cell' }]);
      });
      var last = R.length;
      R.push([]);
      R.push([{ v: t('Weights total %', 'مجموع الأوزان %'), s: 'bold' }, { f: 'SUM(B' + first + ':B' + last + ')', v: c.sumW, s: 'bold' }]);
      R.push([{ v: t('Weights check', 'فحص الأوزان'), s: 'bold' }, { f: 'IF(SUM(B' + first + ':B' + last + ')=100,"OK","Weights must total 100")', v: c.weightsOk ? 'OK' : 'Weights must total 100', s: 'bold', t: 'str' }]);
      R.push([{ v: t('Weighted total (out of 5)', 'المجموع الموزون (من 5)'), s: 'bold' }, { f: 'IF(COUNT(C' + first + ':C' + last + ')=ROWS(C' + first + ':C' + last + '),SUM(D' + first + ':D' + last + '),"")', v: c.complete ? c.total : '', s: 'bold' }]);
      R.push([]);
      R.push([{ v: t('Formulas: Weighted score = Weight × Rating ÷ 100. Weighted total = sum of weighted scores. The hiring decision is made by people.', 'المعادلات: الدرجة الموزونة = الوزن × التقدير ÷ 100، والمجموع الموزون = مجموع الدرجات الموزونة. قرار التعيين يتخذه أشخاص.'), s: 'note' }]);
      return [{ name: t('Scorecard', 'البطاقة'), rows: R, widths: [34, 12, 14, 16, 40, 30] }];
    }
  };

  CUR['10-2'] = {
    qualifier: function (v) { return v.periodLabel; },
    hasCalc: true,
    fields: [
      F('periodLabel', 'Period', 'الفترة', { required: true, max: 40, example: ['Jan–Jun 2026', 'يناير–يونيو 2026'] }),
      F('months', 'Months in the period', 'عدد الأشهر في الفترة', { type: 'number', required: true, min: 1, max: 24 }),
      F('hcStart', 'Headcount at start', 'العدد في البداية', { type: 'number', required: true, min: 0, max: 100000 }),
      F('hcEnd', 'Headcount at end', 'العدد في النهاية', { type: 'number', required: true, min: 0, max: 100000 }),
      F('leavers', 'Leavers in the period', 'عدد المغادرين في الفترة', { type: 'number', required: true, min: 0, max: 100000 }),
      F('voluntary', 'Of which voluntary', 'منهم طوعيًا', { type: 'number', min: 0, max: 100000 }),
      F('costNote', 'Replacement-cost assumption (optional)', 'افتراض تكلفة الاستبدال (اختياري)', { max: 200, example: ['1.5 × annual salary', '1.5 × الراتب السنوي'] }),
      F('observations', 'Observations (patterns, not causes)', 'ملاحظات (أنماط لا أسباب)', { type: 'textarea', max: 800 })
    ],
    slotLabels: [['Period', 'الفترة'], ['Replacement-cost assumption', 'افتراض تكلفة الاستبدال']],
    slots: function (v) { return [v.periodLabel, v.costNote]; },
    doc: function (v, l) {
      var t = B(l), o = [], c = PH.calc.attrition(v);
      o.push('# ' + t('Attrition worksheet', 'ورقة ترك العمل') + ' — ' + plain(v.periodLabel));
      var rows = [[t('Metric', 'المقياس'), t('Formula', 'المعادلة'), t('Value', 'القيمة')]];
      rows.push([t('Headcount at start', 'العدد في البداية'), t('entered', 'مُدخل'), v.hcStart]);
      rows.push([t('Headcount at end', 'العدد في النهاية'), t('entered', 'مُدخل'), v.hcEnd]);
      rows.push([t('Average headcount', 'متوسط العدد'), t('(start + end) ÷ 2', '(البداية + النهاية) ÷ 2'), c.avg != null ? String(c.avg) : '']);
      rows.push([t('Leavers', 'المغادرون'), t('entered', 'مُدخل'), v.leavers]);
      rows.push([t('Leaving rate for the period', 'معدل المغادرة في الفترة'), t('leavers ÷ average headcount × 100', 'المغادرون ÷ متوسط العدد × 100'), c.periodRate != null ? c.periodRate.toFixed(1) + '%' : '']);
      rows.push([t('Annualised attrition rate', 'معدل ترك العمل السنوي'), t('period rate × 12 ÷ months', 'معدل الفترة × 12 ÷ الأشهر'), c.annual != null ? c.annual.toFixed(1) + '%' : '']);
      if (c.volShare != null) rows.push([t('Voluntary share of leavers', 'نسبة الطوعي من المغادرين'), t('voluntary ÷ leavers × 100', 'الطوعي ÷ المغادرين × 100'), c.volShare.toFixed(1) + '%']);
      o.push('## ' + t('Results', 'النتائج'), tableLines(rows));
      if (v.costNote) o.push('## ' + t('Replacement-cost assumption', 'افتراض تكلفة الاستبدال'), plain(v.costNote));
      if (v.observations) o.push('## ' + t('Observations', 'الملاحظات'), plain(v.observations));
      o.push(t('Describe patterns as observations, not causes. Do not identify individuals.', 'صِف الأنماط كملاحظات لا كأسباب، ولا تحدد أفرادًا.'));
      return o.join('\n\n');
    },
    validate: function (v, l) {
      var t = B(l), e = [], w = [];
      function chk(key, min, max, msg) { var n = num(v[key]); if (v[key] === '' || v[key] == null) return; if (!(n >= min && n <= max)) e.push({ key: key, msg: msg }); }
      chk('months', 1, 24, t('Enter months from 1 to 24.', 'أدخل عدد أشهر من 1 إلى 24.'));
      chk('hcStart', 0, 100000, t('Enter a headcount of 0 or more.', 'أدخل عددًا لا يقل عن 0.'));
      chk('hcEnd', 0, 100000, t('Enter a headcount of 0 or more.', 'أدخل عددًا لا يقل عن 0.'));
      chk('leavers', 0, 100000, t('Enter leavers of 0 or more.', 'أدخل عدد مغادرين لا يقل عن 0.'));
      if (v.voluntary !== '' && v.voluntary != null) {
        var vo = num(v.voluntary), lv = num(v.leavers);
        if (!(vo >= 0)) e.push({ key: 'voluntary', msg: t('Enter 0 or more.', 'أدخل 0 أو أكثر.') });
        else if (isFinite(lv) && vo > lv) e.push({ key: 'voluntary', msg: t('Voluntary leavers cannot exceed total leavers.', 'لا يمكن أن يزيد الطوعيون على إجمالي المغادرين.') });
      }
      var s = num(v.hcStart), en = num(v.hcEnd);
      if (isFinite(s) && isFinite(en) && s + en === 0) e.push({ key: 'hcEnd', msg: t('Average headcount is zero, so a rate cannot be calculated.', 'متوسط العدد صفر فلا يمكن حساب المعدل.') });
      if (!e.length && PH.calc.attrition(v).annual != null && num(v.leavers) > Math.max(s, en) * 2) w.push(t('Leavers are more than twice the headcount. Check the figures.', 'عدد المغادرين يزيد على ضعف العدد. راجع الأرقام.'));
      return { errors: e, warnings: w };
    },
    xlsx: function (v, l, meta) {
      var t = B(l), c = PH.calc.attrition(v), R = [];
      R.push([{ v: t('Attrition worksheet', 'ورقة ترك العمل') + ' — ' + (v.periodLabel || ''), s: 'title' }]);
      R.push([{ v: t('Status: ', 'الحالة: ') + meta.status, s: 'note' }]);
      R.push([]);
      R.push([t('Metric', 'المقياس'), t('Value', 'القيمة'), t('Formula', 'المعادلة')].map(function (h) { return { v: h, s: 'head' }; }));
      R.push([{ v: t('Months in period', 'عدد الأشهر'), s: 'cell' }, { v: num(v.months), s: 'cell' }, { v: t('entered', 'مُدخل'), s: 'cell' }]);          // row 5 B5
      R.push([{ v: t('Headcount at start', 'العدد في البداية'), s: 'cell' }, { v: num(v.hcStart), s: 'cell' }, { v: t('entered', 'مُدخل'), s: 'cell' }]); // B6
      R.push([{ v: t('Headcount at end', 'العدد في النهاية'), s: 'cell' }, { v: num(v.hcEnd), s: 'cell' }, { v: t('entered', 'مُدخل'), s: 'cell' }]);     // B7
      R.push([{ v: t('Leavers', 'المغادرون'), s: 'cell' }, { v: num(v.leavers), s: 'cell' }, { v: t('entered', 'مُدخل'), s: 'cell' }]);                 // B8
      R.push([{ v: t('Voluntary leavers', 'المغادرون طوعًا'), s: 'cell' }, { v: v.voluntary === '' ? '' : num(v.voluntary), s: 'cell' }, { v: t('entered', 'مُدخل'), s: 'cell' }]); // B9
      R.push([{ v: t('Average headcount', 'متوسط العدد'), s: 'cell' }, { f: '(B6+B7)/2', v: c.avg != null ? c.avg : '', s: 'cell' }, { v: '(B6+B7)/2', s: 'cell' }]);
      R.push([{ v: t('Leaving rate for the period %', 'معدل المغادرة في الفترة %'), s: 'cell' }, { f: 'IF(B10=0,"",B8/B10*100)', v: c.periodRate != null ? c.periodRate : '', s: 'cell' }, { v: 'B8/B10*100', s: 'cell' }]);
      R.push([{ v: t('Annualised attrition rate %', 'معدل ترك العمل السنوي %'), s: 'bold' }, { f: 'IF(OR(B10=0,B5=0),"",B8/B10*(12/B5)*100)', v: c.annual != null ? c.annual : '', s: 'bold' }, { v: 'B8/B10*(12/B5)*100', s: 'cell' }]);
      R.push([{ v: t('Voluntary share of leavers %', 'نسبة الطوعي من المغادرين %'), s: 'cell' }, { f: 'IF(OR(B9="",B8=0),"",B9/B8*100)', v: c.volShare != null ? c.volShare : '', s: 'cell' }, { v: 'B9/B8*100', s: 'cell' }]);
      R.push([]);
      if (v.observations) R.push([{ v: t('Observations: ', 'ملاحظات: ') + v.observations, s: 'note' }]);
      if (v.costNote) R.push([{ v: t('Replacement-cost assumption: ', 'افتراض تكلفة الاستبدال: ') + v.costNote, s: 'note' }]);
      return [{ name: t('Attrition', 'ترك العمل'), rows: R, widths: [38, 14, 28] }];
    }
  };

  var YESNO = [{ v: 'yes', l: ['Yes', 'نعم'] }, { v: 'no', l: ['No', 'لا'] }];
  CUR['10-3'] = {
    qualifier: function (v) { return v.periodLabel; },
    fields: [
      F('periodLabel', 'Reporting period', 'فترة التقرير', { required: true, max: 40, example: ['2026', '2026'] }),
      F('minGroup', 'Smallest group size you will report', 'أصغر حجم مجموعة سيُعرض', { type: 'number', required: true, min: 1, max: 100000, hint: ['Rule: aggregate data only. Never report a group smaller than 5.', 'القاعدة: بيانات مجمّعة فقط، ولا تعرض أي مجموعة أقل من 5.'], example: ['5', '5'] }),
      F('measures', 'Measures', 'المؤشرات', { type: 'rows', required: true, minRows: 1, maxRows: 10, columns: [
        { key: 'measure', label: ['Measure', 'المؤشر'], type: 'text', max: 120 },
        { key: 'data', label: ['Data needed', 'البيانات المطلوبة'], type: 'text', max: 140 },
        { key: 'collect', label: ['Collect now?', 'نجمعها الآن؟'], type: 'select', options: YESNO },
        { key: 'formula', label: ['Formula', 'المعادلة'], type: 'text', max: 140 },
        { key: 'concern', label: ['Concerning pattern', 'النمط المقلق'], type: 'text', max: 140 }
      ] }),
      F('notice', 'Note to employees: why this data is used and how it is protected', 'ملاحظة للموظفين: لماذا تُستخدم البيانات وكيف تُحمى', { type: 'textarea', max: 600 })
    ],
    example: { measures: [
      { measure: ['Gender balance by level', 'التوازن بين الجنسين حسب المستوى'], data: ['Headcount by level and gender', 'العدد حسب المستوى والنوع'], collect: 'yes', formula: ['Share of each group in each level', 'حصة كل مجموعة في كل مستوى'], concern: ['One group absent above a level', 'غياب مجموعة فوق مستوى معين'] },
      { measure: ['Promotion rate by group', 'معدل الترقية حسب المجموعة'], data: ['Promotions and headcount', 'الترقيات والعدد'], collect: 'yes', formula: ['Promotions ÷ headcount × 100', 'الترقيات ÷ العدد × 100'], concern: ['Large unexplained gap between groups', 'فجوة كبيرة غير مفسَّرة بين المجموعات'] } ] },
    slotLabels: [], slots: function () { return []; },
    doc: function (v, l) {
      var t = B(l), o = [], rows = (v.measures || []).filter(function (r) { return r.measure; });
      o.push('# ' + t('Diversity and inclusion summary', 'ملخص التنوع والشمول') + ' — ' + plain(v.periodLabel));
      var tbl = [[t('Measure', 'المؤشر'), t('Data needed', 'البيانات المطلوبة'), t('Collect now?', 'نجمعها الآن؟'), t('Formula', 'المعادلة'), t('Concerning pattern', 'النمط المقلق')]];
      rows.forEach(function (r) { tbl.push([r.measure, r.data, opt(YESNO, r.collect, l), r.formula, r.concern]); });
      if (tbl.length > 1) o.push('## ' + t('Measures', 'المؤشرات'), tableLines(tbl));
      o.push(t('Rule: aggregate only · minimum group size ' + (v.minGroup || '5'), 'القاعدة: بيانات مجمّعة فقط · أصغر حجم مجموعة ' + (v.minGroup || '5')));
      if (v.notice) o.push('## ' + t('Note to employees', 'ملاحظة للموظفين'), plain(v.notice));
      o.push(t('Do not collect data that is not needed for a stated purpose. Do not identify individuals.', 'لا تجمع بيانات غير لازمة لغرض معلن، ولا تحدد أفرادًا.'));
      return o.join('\n\n');
    },
    validate: function (v, l) {
      var t = B(l), e = [], g = num(v.minGroup);
      if (v.minGroup !== '' && v.minGroup != null && isFinite(g) && g < 5) e.push({ key: 'minGroup', msg: t('Groups smaller than 5 must not be reported. Enter 5 or more.', 'يجب ألا تُعرض مجموعات أقل من 5. أدخل 5 أو أكثر.') });
      (v.measures || []).forEach(function (r, i) { if (!r.measure && (r.data || r.formula || r.concern)) e.push({ key: 'measures', row: i, col: 'measure', msg: t('Name the measure for this row.', 'اذكر المؤشر في هذا الصف.') }); });
      return { errors: e, warnings: [] };
    }
  };

  var POL_STATUS = [{ v: 'draft', l: ['Draft', 'مسودة'] }, { v: 'published', l: ['Published', 'منشورة'] }, { v: 'due', l: ['Review due', 'المراجعة مستحقة'] }, { v: 'archived', l: ['Archived', 'مؤرشفة'] }];
  CUR['08-4'] = {
    qualifier: function (v) { return v.owner; },
    fields: [
      F('owner', 'Register owner', 'مالك السجل', { required: true, max: 80, example: ['HR Manager', 'مدير الموارد البشرية'] }),
      F('policies', 'Policy register', 'سجل السياسات', { type: 'rows', required: true, minRows: 1, maxRows: 12, columns: [
        { key: 'policy', label: ['Policy', 'السياسة'], type: 'text', max: 120 },
        { key: 'pOwner', label: ['Owner', 'المالك'], type: 'text', max: 80 },
        { key: 'version', label: ['Version', 'الإصدار'], type: 'text', max: 10 },
        { key: 'last', label: ['Last review', 'آخر مراجعة'], type: 'date' },
        { key: 'next', label: ['Next review', 'المراجعة القادمة'], type: 'date' },
        { key: 'status', label: ['Status', 'الحالة'], type: 'select', options: POL_STATUS }
      ] }),
      F('triggers', 'Triggers for immediate review (one per line)', 'محفزات المراجعة الفورية (واحد في كل سطر)', { type: 'textarea', max: 500, example: ['New law or ministerial decision\nIncident\nAudit finding\nChange in business', 'قانون جديد أو قرار وزاري\nحادثة\nملاحظة تدقيق\nتغيّر في النشاط'] })
    ],
    example: { policies: [{ policy: ['Leave policy', 'سياسة الإجازات'], pOwner: ['HR', 'الموارد البشرية'], version: '1.2', last: '2026-06-01', next: '2027-06-01', status: 'published' }] },
    slotLabels: [], slots: function () { return []; },
    doc: function (v, l) {
      var t = B(l), o = [], rows = (v.policies || []).filter(function (r) { return r.policy; });
      o.push('# ' + t('Policy register and review plan', 'سجل السياسات وخطة المراجعة') + ' — ' + plain(v.owner));
      var tbl = [[t('Policy', 'السياسة'), t('Owner', 'المالك'), t('Version', 'الإصدار'), t('Last review', 'آخر مراجعة'), t('Next review', 'المراجعة القادمة'), t('Status', 'الحالة')]];
      rows.forEach(function (r) { tbl.push([r.policy, r.pOwner, r.version, PH.fmtDate(r.last, l), PH.fmtDate(r.next, l), opt(POL_STATUS, r.status || 'draft', l)]); });
      if (tbl.length > 1) o.push('## ' + t('Register', 'السجل'), tableLines(tbl));
      if (v.triggers) o.push('## ' + t('Triggers for immediate review', 'محفزات المراجعة الفورية'), bullets(v.triggers));
      o.push('## ' + t('Roll-out', 'الإصدار'), t('Announce, then collect acknowledgement, then file the signed version.', 'إعلان، ثم إقرار بالاطلاع، ثم حفظ النسخة الموقعة.'));
      o.push(t('Each policy needs human legal review before it is published.', 'تحتاج كل سياسة إلى مراجعة قانونية بشرية قبل نشرها.'));
      return o.join('\n\n');
    },
    validate: function (v, l) {
      var t = B(l), e = [];
      (v.policies || []).forEach(function (r, i) {
        if (!r.policy && (r.pOwner || r.last || r.next)) e.push({ key: 'policies', row: i, col: 'policy', msg: t('Name the policy for this row.', 'اذكر السياسة في هذا الصف.') });
        if (r.last && r.next && r.next <= r.last) e.push({ key: 'policies', row: i, col: 'next', msg: t('The next review must be after the last review.', 'يجب أن تكون المراجعة القادمة بعد آخر مراجعة.') });
      });
      return { errors: e, warnings: [] };
    }
  };

  // ---------- Calculations (known-answer tested) ----------
  PH.calc = {
    timeShare: function (rows) {
      var total = 0, entered = 0;
      (rows || []).forEach(function (r) { var n = num(r.share); if (isFinite(n)) { total += n; entered++; } });
      return { total: r2(total), entered: entered };
    },
    scorecard: function (rows) {
      var sumW = 0, rated = 0, n = 0, tot = 0, per = [];
      (rows || []).forEach(function (r) {
        n++;
        var w = num(r.weight), rt = num(r.rating);
        if (isFinite(w)) sumW += w;
        if (isFinite(rt)) rated++;
        if (isFinite(w) && isFinite(rt)) { per.push(r2(w * rt / 100)); tot += w * rt; } else per.push(null);
      });
      var complete = n > 0 && rated === n;
      return { n: n, rated: rated, sumW: r2(sumW), weightsOk: Math.abs(sumW - 100) < 1e-9, complete: complete, total: complete ? r2(tot / 100) : null, rows: per };
    },
    attrition: function (v) {
      var s = num(v.hcStart), e = num(v.hcEnd), lv = num(v.leavers), m = num(v.months), vo = num(v.voluntary);
      var out = { avg: null, periodRate: null, annual: null, volShare: null };
      if (!isFinite(s) || !isFinite(e)) return out;
      out.avg = (s + e) / 2;
      if (out.avg > 0 && isFinite(lv)) {
        out.periodRate = lv / out.avg * 100;
        if (isFinite(m) && m > 0) out.annual = lv / out.avg * (12 / m) * 100;
      }
      if (isFinite(vo) && isFinite(lv) && lv > 0) out.volShare = vo / lv * 100;
      return out;
    }
  };

  PH.fmtDate = function (iso, lang) {
    var d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    if (!d) return iso || '';
    try { return new Date(Date.UTC(+d[1], +d[2] - 1, +d[3])).toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }); }
    catch (e) { return iso; }
  };

  // ---------- Hiring plans (01) and onboarding (04): curated forms ----------
  function dparse(iso) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : NaN; }
  function dfmt(ms) { return new Date(ms).toISOString().slice(0, 10); }
  function addDays(iso, n) { var t = dparse(iso); return isFinite(t) && isFinite(n) ? dfmt(t + n * 864e5) : ''; }
  function addMonths(iso, n) {
    var t = dparse(iso); if (!isFinite(t) || !isFinite(n)) return '';
    var d = new Date(t), day = d.getUTCDate(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + n);
    var dim = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate(); d.setUTCDate(Math.min(day, dim)); return dfmt(d.getTime());
  }
  function serial(iso) { var t = dparse(iso); return isFinite(t) ? t / 864e5 + 25569 : ''; }
  PH.date = { addDays: addDays, addMonths: addMonths, parse: dparse };
  function D(iso, l) { return iso ? PH.fmtDate(iso, l) : ''; }
  function ceil0(x) { return Math.ceil(x - 1e-9); }
  function nonEmpty(rows, k) { return (rows || []).filter(function (r) { return r[k] && String(r[k]).trim(); }); }
  var OWNERS = [{ v: 'HR', l: ['HR', 'الموارد البشرية'] }, { v: 'IT', l: ['IT', 'تقنية المعلومات'] }, { v: 'Manager', l: ['Manager', 'المدير'] }, { v: 'Finance', l: ['Finance', 'المالية'] }, { v: 'Admin', l: ['Admin', 'الشؤون الإدارية'] }, { v: 'Buddy', l: ['Buddy', 'الزميل المرافق'] }, { v: 'HSE', l: ['HSE', 'السلامة والصحة'] }];
  var STAGES = [{ v: 'before', l: ['Before day 1', 'قبل اليوم الأول'] }, { v: 'day1', l: ['Day 1', 'اليوم الأول'] }, { v: 'week1', l: ['Week 1', 'الأسبوع الأول'] }, { v: 'month1', l: ['Month 1', 'الشهر الأول'] }];
  var DECISIONS = [{ v: 'now', l: ['Hire now', 'عيّن الآن'] }, { v: 'next', l: ['Hire next quarter', 'عيّن في الربع القادم'] }, { v: 'defer', l: ['Defer', 'أجّل'] }];
  function dateF(key, en, ar, req, ex) { return F(key, en, ar, { type: 'date', required: !!req, example: ex ? [ex, ex] : null }); }
  function rowErrs(rows, key, nameCol, otherCols, msg) {
    var e = []; (rows || []).forEach(function (r, i) { if (!r[nameCol] && otherCols.some(function (c) { return r[c] !== '' && r[c] != null; })) e.push({ key: key, row: i, col: nameCol, msg: msg }); }); return e;
  }
  function numRange(rows, key, col, min, max, msg) {
    var e = []; (rows || []).forEach(function (r, i) { var x = r[col]; if (x !== '' && x != null) { var n = num(x); if (!(n >= min && n <= max)) e.push({ key: key, row: i, col: col, msg: msg }); } }); return e;
  }

  // --- calculations ---
  PH.calc.workforce = function (rows) {
    var o = { n: 0, now: 0, need: 0, gap: 0, cost: 0 };
    (rows || []).forEach(function (r) {
      if (!r.dept) return; var a = num(r.now), b = num(r.needed), c = num(r.avgCost); if (!isFinite(a) || !isFinite(b)) return;
      o.n++; o.now += a; o.need += b; var g = b - a; if (g > 0) { o.gap += g; if (isFinite(c)) o.cost += g * c; }
    });
    return o;
  };
  var RW = [30, 25, 20, 15, 10], RK = ['rev', 'urg', 'risk', 'diff', 'cost'];
  PH.calc.roleScore = function (r) { var t = 0; for (var i = 0; i < 5; i++) { var s = num(r[RK[i]]); if (!isFinite(s)) return null; t += RW[i] * s; } return r2(t / 100); };
  PH.calc.ranking = function (rows) {
    var list = []; (rows || []).forEach(function (r, i) { if (r.role) { var t = PH.calc.roleScore(r); list.push({ i: i, total: t }); } });
    list.forEach(function (a) { a.rank = a.total == null ? null : 1 + list.filter(function (b) { return b.total != null && b.total > a.total; }).length; });
    var tots = list.filter(function (a) { return a.total != null; }).map(function (a) { return a.total; }).sort(function (a, b) { return b - a; });
    var close = null; for (var k = 0; k + 1 < tots.length; k++) { var df = r2(tots[k] - tots[k + 1]); if (df > 0 && (close == null || df < close.diff)) close = { diff: df, hi: tots[k], lo: tots[k + 1] }; }
    return { list: list, close: close };
  };
  PH.calc.schedule = function (start, noticeMonths, rows) {
    var steps = (rows || []).filter(function (r) { return r.step; }).map(function (r) { return { step: r.step, owner: r.owner, days: num(r.days), risk: r.risk, notice: false }; });
    var nm = num(noticeMonths); if (isFinite(nm) && nm > 0) steps.splice(Math.min(4, steps.length), 0, { step: '', owner: '', days: Math.round(nm * 30), risk: '', notice: true });
    var after = 0, i; for (i = steps.length - 1; i >= 0; i--) { var d = isFinite(steps[i].days) ? steps[i].days : 0; steps[i].finish = start ? addDays(start, -after) : ''; steps[i].begin = start ? addDays(start, -(after + d)) : ''; after += d; }
    return { steps: steps, total: after, begin: start ? addDays(start, -after) : '' };
  };
  PH.calc.funnel = function (v) {
    var H = num(v.hires), wk = num(v.weeks), p = [v.pReply, v.pScreen, v.pInterview, v.pOffer, v.pAccept].map(num);
    if (!(H > 0) || !(wk > 0) || p.some(function (x) { return !(x > 0 && x <= 100); })) return null;
    var off = ceil0(H / (p[4] / 100)), itv = ceil0(off / (p[3] / 100)), scr = ceil0(itv / (p[2] / 100)), rep = ceil0(scr / (p[1] / 100)), con = ceil0(rep / (p[0] / 100));
    var st = [['contacted', con], ['replied', rep], ['screened', scr], ['interviewed', itv], ['offered', off], ['hired', H]];
    return { stages: st.map(function (s) { return { k: s[0], n: s[1], perWeek: ceil0(s[1] / wk) }; }), weeks: wk };
  };
  var FN = { contacted: ['Contacted', 'تم التواصل'], replied: ['Replied', 'ردّوا'], screened: ['Screened', 'خضعوا للفرز'], interviewed: ['Interviewed', 'أُجريت مقابلتهم'], offered: ['Offered', 'قُدّم لهم عرض'], hired: ['Hired', 'عُيّنوا'] };

  // --- 01-1 Workforce plan ---
  CUR['01-1'] = {
    qualifier: function (v) { return v.fiscalYear; }, hasCalc: true,
    fields: [
      F('fiscalYear', 'Fiscal year', 'السنة المالية', { required: true, max: 20, example: ['2027', '2027'] }),
      F('budgetCap', 'Budget cap (EGP per year)', 'سقف الميزانية (جنيه سنويًا)', { type: 'number', required: true, min: 0, max: 1e11, example: ['2400000', '2400000'] }),
      F('attrition', 'Expected attrition (%)', 'معدل ترك العمل المتوقع (%)', { type: 'number', min: 0, max: 100, example: ['8', '8'] }),
      F('volume', 'Expected tender and order volume', 'حجم المناقصات والطلبيات المتوقع', { type: 'textarea', max: 800, example: ['About 40 tenders, 12 expected orders', 'نحو 40 مناقصة و12 طلبية متوقعة'] }),
      F('depts', 'Headcount by department', 'العدد حسب الإدارة', { type: 'rows', required: true, minRows: 1, maxRows: 12, columns: [
        { key: 'dept', label: ['Department', 'الإدارة'], type: 'text', max: 80 }, { key: 'now', label: ['Now', 'الحالي'], type: 'number', min: 0, max: 100000 },
        { key: 'needed', label: ['Needed', 'المطلوب'], type: 'number', min: 0, max: 100000 }, { key: 'driver', label: ['What drives the gap', 'سبب الفجوة'], type: 'text', max: 140 },
        { key: 'avgCost', label: ['Cost per head (EGP/yr)', 'التكلفة للفرد (جنيه/سنة)'], type: 'number', min: 0, max: 1e8 }] })
    ],
    defaults: { depts: [{ dept: ['Sales & Tendering', 'المبيعات والمناقصات'] }, { dept: ['Procurement & Vendors', 'المشتريات والموردون'] }, { dept: ['Logistics & Customs', 'اللوجستيات والجمارك'] }, { dept: ['Finance & Collections', 'المالية والتحصيل'] }, { dept: ['Technical / Service', 'الفني / الخدمة'] }, { dept: ['HR & Admin', 'الموارد البشرية والإدارة'] }] },
    example: { depts: [{ dept: ['Sales & Tendering', 'المبيعات والمناقصات'], now: '10', needed: '12', driver: ['Tender peak in Q2', 'ذروة المناقصات في الربع الثاني'], avgCost: '300000' }, { dept: ['Finance & Collections', 'المالية والتحصيل'], now: '5', needed: '6', driver: ['Collections backlog', 'تراكم التحصيلات'], avgCost: '240000' }] },
    slotLabels: [['Fiscal year', 'السنة المالية'], ['Headcount table', 'جدول العدد'], ['Tender and order volume', 'حجم المناقصات والطلبيات'], ['Budget cap', 'سقف الميزانية'], ['Expected attrition', 'معدل ترك العمل']],
    slots: function (v) {
      var tbl = (v.depts || []).filter(function (r) { return r.dept; }).map(function (r) { return '- ' + r.dept + ': ' + (r.now || '?') + ' now, ' + (r.needed || '?') + ' needed'; }).join('\n');
      return [v.fiscalYear, tbl, v.volume, v.budgetCap, v.attrition !== '' && v.attrition != null ? v.attrition + '%' : ''];
    },
    live: function (v, l) {
      var t = B(l), c = PH.calc.workforce(v.depts), b = num(v.budgetCap); if (!c.n) return '';
      return t('Gap: ' + c.gap + ' roles · cost to close: ' + c.cost.toLocaleString('en-US') + ' EGP/yr', 'الفجوة: ' + c.gap + ' وظيفة · تكلفة سدّها: ' + c.cost.toLocaleString('en-US') + ' جنيه/سنة') + (isFinite(b) ? (c.cost <= b ? ' ✓' : t(' (over budget by ' + (c.cost - b).toLocaleString('en-US') + ')', ' (تتجاوز الميزانية بـ ' + (c.cost - b).toLocaleString('en-US') + ')')) : '');
    },
    doc: function (v, l) {
      var t = B(l), o = [], rows = (v.depts || []).filter(function (r) { return r.dept; }), c = PH.calc.workforce(rows);
      o.push('# ' + t('Workforce plan', 'خطة القوى العاملة') + ' — ' + plain(v.fiscalYear));
      var tbl = [[t('Department', 'الإدارة'), t('Now', 'الحالي'), t('Needed', 'المطلوب'), t('Gap', 'الفجوة'), t('Driver', 'السبب'), t('Cost (EGP/yr)', 'التكلفة (جنيه/سنة)')]];
      rows.forEach(function (r) { var g = PH.calc.workforce([r]); var a = num(r.now), b = num(r.needed); tbl.push([r.dept, r.now, r.needed, isFinite(a) && isFinite(b) ? String(b - a) : '', r.driver, g.n ? String(g.cost) : '']); });
      tbl.push([t('Total', 'الإجمالي'), String(c.now), String(c.need), String(c.need - c.now), '', String(c.cost)]);
      o.push('## ' + t('Plan', 'الخطة'), tableLines(tbl));
      var b = num(v.budgetCap);
      o.push('## ' + t('Assumptions', 'الافتراضات'), bullets([t('Budget cap: ', 'سقف الميزانية: ') + (isFinite(b) ? b.toLocaleString('en-US') + ' EGP' : ''), v.attrition !== '' && v.attrition != null ? t('Expected attrition: ', 'ترك العمل المتوقع: ') + v.attrition + '%' : '', v.volume ? t('Volume: ', 'الحجم: ') + plain(v.volume) : '', t('Cost to close gaps = positive gap × cost per head. Negative gaps are not netted off.', 'تكلفة سد الفجوات = الفجوة الموجبة × تكلفة الفرد، ولا تُخصم الفجوات السالبة.')].filter(Boolean).join('\n')));
      if (isFinite(b)) o.push(c.cost <= b ? t('Within the budget cap.', 'ضمن سقف الميزانية.') : t('Over the budget cap by ' + (c.cost - b).toLocaleString('en-US') + ' EGP. A management decision is needed.', 'تتجاوز سقف الميزانية بمقدار ' + (c.cost - b).toLocaleString('en-US') + ' جنيه. مطلوب قرار من الإدارة.'));
      o.push(t('Flag gaps caused by tender peaks and consider fixed-term or outsourced cover for them. People decide.', 'ميّز الفجوات الناتجة عن ذروة المناقصات وفكّر في التغطية بعقود محددة المدة أو الاستعانة بمصادر خارجية. والقرار للأشخاص.'));
      return o.join('\n\n');
    },
    validate: function (v, l) {
      var t = B(l), e = [].concat(rowErrs(v.depts, 'depts', 'dept', ['now', 'needed', 'driver', 'avgCost'], t('Name the department for this row.', 'اذكر الإدارة في هذا الصف.')), numRange(v.depts, 'depts', 'now', 0, 100000, t('Enter 0 or more.', 'أدخل 0 أو أكثر.')), numRange(v.depts, 'depts', 'needed', 0, 100000, t('Enter 0 or more.', 'أدخل 0 أو أكثر.')), numRange(v.depts, 'depts', 'avgCost', 0, 1e8, t('Enter 0 or more.', 'أدخل 0 أو أكثر.')));
      (v.depts || []).forEach(function (r, i) { if (r.dept && (r.now === '' || r.now == null || r.needed === '' || r.needed == null)) e.push({ key: 'depts', row: i, col: r.now === '' || r.now == null ? 'now' : 'needed', msg: t('Enter both the current and needed headcount.', 'أدخل العدد الحالي والمطلوب.') }); });
      var w = [], c = PH.calc.workforce(v.depts), b = num(v.budgetCap); if (!e.length && c.gap > 0 && c.cost === 0) w.push(t('Add a cost per head to see the cost of closing the gaps.', 'أضف تكلفة الفرد لإظهار تكلفة سد الفجوات.'));
      if (!e.length && isFinite(b) && c.cost > b) w.push(t('The cost of closing gaps exceeds the budget cap.', 'تكلفة سد الفجوات تتجاوز سقف الميزانية.'));
      return { errors: e, warnings: w };
    },
    xlsx: function (v, l, meta) {
      var t = B(l), rows = (v.depts || []).filter(function (r) { return r.dept; }), c = PH.calc.workforce(rows), R = [], b = num(v.budgetCap);
      R.push([{ v: t('Workforce plan', 'خطة القوى العاملة') + ' — ' + (v.fiscalYear || ''), s: 'title' }]); R.push([{ v: t('Status: ', 'الحالة: ') + meta.status, s: 'note' }]); R.push([]);
      R.push([t('Department', 'الإدارة'), t('Now', 'الحالي'), t('Needed', 'المطلوب'), t('Gap', 'الفجوة'), t('Driver', 'السبب'), t('Cost per head (EGP/yr)', 'التكلفة للفرد (جنيه/سنة)'), t('Cost to close (EGP/yr)', 'تكلفة السد (جنيه/سنة)')].map(function (h) { return { v: h, s: 'head' }; }));
      var f = R.length + 1;
      rows.forEach(function (r) {
        var n = R.length + 1, a = num(r.now), bb = num(r.needed), g = isFinite(a) && isFinite(bb) ? bb - a : '', pc = num(r.avgCost);
        R.push([{ v: r.dept, s: 'cell' }, { v: isFinite(a) ? a : '', s: 'cell' }, { v: isFinite(bb) ? bb : '', s: 'cell' }, { f: 'IF(OR(B' + n + '="",C' + n + '=""),"",C' + n + '-B' + n + ')', v: g, s: 'cell' }, { v: r.driver || '', s: 'cell' }, { v: isFinite(pc) ? pc : '', s: 'cell' },
          { f: 'IF(OR(D' + n + '="",F' + n + '=""),"",MAX(D' + n + ',0)*F' + n + ')', v: g !== '' && isFinite(pc) ? Math.max(g, 0) * pc : '', s: 'cell' }]);
      });
      var la = R.length; R.push([]);
      R.push([{ v: t('Totals', 'الإجماليات'), s: 'bold' }, { f: 'SUM(B' + f + ':B' + la + ')', v: c.now, s: 'bold' }, { f: 'SUM(C' + f + ':C' + la + ')', v: c.need, s: 'bold' }, { f: 'SUM(D' + f + ':D' + la + ')', v: c.need - c.now, s: 'bold' }, {}, {}, { f: 'SUM(G' + f + ':G' + la + ')', v: c.cost, s: 'bold' }]);
      var tr = R.length; R.push([{ v: t('Budget cap (EGP/yr)', 'سقف الميزانية (جنيه/سنة)'), s: 'bold' }, { v: isFinite(b) ? b : '', s: 'cell' }]);
      R.push([{ v: t('Within budget?', 'ضمن الميزانية؟'), s: 'bold' }, { f: 'IF(B' + (tr + 1) + '="","",IF(G' + tr + '<=B' + (tr + 1) + ',"Yes","No"))', v: isFinite(b) ? (c.cost <= b ? 'Yes' : 'No') : '', s: 'bold', t: 'str' }]);
      R.push([]); R.push([{ v: t('Formulas: Gap = Needed − Now. Cost to close = max(Gap, 0) × cost per head.', 'المعادلات: الفجوة = المطلوب − الحالي. تكلفة السد = أكبر من (الفجوة، 0) × تكلفة الفرد.'), s: 'note' }]);
      return [{ name: t('Workforce plan', 'خطة القوى العاملة'), rows: R, widths: [28, 10, 10, 10, 34, 20, 22] }];
    }
  };

  // --- 01-2 Role prioritisation ---
  CUR['01-2'] = {
    qualifier: function () { return ''; }, hasCalc: true,
    fields: [
      F('roles', 'Open role requests (scores 1–5)', 'طلبات الوظائف المفتوحة (الدرجات 1–5)', { type: 'rows', required: true, minRows: 1, maxRows: 15, hint: ['Scale: 5 is best for the business. Revenue impact, urgency and risk: 5 = highest. Difficulty: 5 = hardest to fill. Cost: 5 = cheapest.', 'المقياس: 5 هو الأعلى أهمية. الأثر على الإيراد والاستعجال والمخاطر: 5 = الأعلى. الصعوبة: 5 = الأصعب في الملء. التكلفة: 5 = الأرخص.'], columns: [
        { key: 'role', label: ['Role', 'الوظيفة'], type: 'text', max: 80 }, { key: 'dept', label: ['Department', 'الإدارة'], type: 'text', max: 80 }, { key: 'reason', label: ['Reason', 'السبب'], type: 'text', max: 140 },
        { key: 'rev', label: ['Revenue impact (30%)', 'الأثر على الإيراد (30%)'], type: 'number', min: 1, max: 5 }, { key: 'urg', label: ['Urgency (25%)', 'الاستعجال (25%)'], type: 'number', min: 1, max: 5 },
        { key: 'risk', label: ['Risk if empty (20%)', 'خطر الشغور (20%)'], type: 'number', min: 1, max: 5 }, { key: 'diff', label: ['Difficulty to fill (15%)', 'صعوبة الملء (15%)'], type: 'number', min: 1, max: 5 },
        { key: 'cost', label: ['Cost (10%)', 'التكلفة (10%)'], type: 'number', min: 1, max: 5 }, { key: 'decision', label: ['Your decision', 'قرارك'], type: 'select', options: DECISIONS }] })
    ],
    example: { roles: [{ role: ['Tendering Engineer', 'مهندس مناقصات'], dept: ['Tendering', 'المناقصات'], reason: ['Tender peak', 'ذروة المناقصات'], rev: '5', urg: '4', risk: '4', diff: '3', cost: '3', decision: 'now' }, { role: ['Logistics Coordinator', 'منسق لوجستيات'], dept: ['Logistics', 'اللوجستيات'], reason: ['Customs backlog', 'تراكم الجمارك'], rev: '3', urg: '3', risk: '3', diff: '2', cost: '4', decision: 'next' }] },
    slotLabels: [['Open roles', 'الوظائف المفتوحة']],
    slots: function (v) { return [(v.roles || []).filter(function (r) { return r.role; }).map(function (r) { return '- ' + r.role + (r.dept ? ' (' + r.dept + ')' : '') + (r.reason ? ': ' + r.reason : ''); }).join('\n')]; },
    live: function (v, l) { var t = B(l), rk = PH.calc.ranking(v.roles); if (!rk.list.length) return ''; return rk.close ? t('Closest call: totals ' + rk.close.hi + ' and ' + rk.close.lo + ' differ by only ' + rk.close.diff, 'أقرب حالتين: المجموعان ' + rk.close.hi + ' و' + rk.close.lo + ' يفصلهما ' + rk.close.diff + ' فقط') : ''; },
    doc: function (v, l) {
      var t = B(l), o = [], rows = v.roles || [], rk = PH.calc.ranking(rows);
      o.push('# ' + t('Role prioritisation', 'ترتيب أولويات الوظائف'));
      var sorted = rk.list.slice().sort(function (a, b) { return (a.rank == null ? 99 : a.rank) - (b.rank == null ? 99 : b.rank) || a.i - b.i; });
      var tbl = [[t('Rank', 'الترتيب'), t('Role', 'الوظيفة'), t('Department', 'الإدارة'), t('Revenue 30%', 'الإيراد 30%'), t('Urgency 25%', 'الاستعجال 25%'), t('Risk 20%', 'المخاطر 20%'), t('Difficulty 15%', 'الصعوبة 15%'), t('Cost 10%', 'التكلفة 10%'), t('Total', 'المجموع'), t('Decision', 'القرار')]];
      sorted.forEach(function (a) { var r = rows[a.i]; tbl.push([a.rank == null ? '' : String(a.rank), r.role, r.dept, r.rev, r.urg, r.risk, r.diff, r.cost, a.total == null ? '' : a.total.toFixed(2), opt(DECISIONS, r.decision, l)]); });
      o.push('## ' + t('Scorecard (1–5)', 'بطاقة التقييم (1–5)'), tableLines(tbl));
      o.push(t('Total = Σ(weight × score) ÷ 100. Weights: revenue 30%, urgency 25%, risk 20%, difficulty 15%, cost 10%. Decisions are made by people.', 'المجموع = مجموع (الوزن × الدرجة) ÷ 100. الأوزان: الإيراد 30٪ والاستعجال 25٪ والمخاطر 20٪ والصعوبة 15٪ والتكلفة 10٪. والقرارات يتخذها أشخاص.'));
      if (rk.close) o.push(t('Closest call: the totals ' + rk.close.hi.toFixed(2) + ' and ' + rk.close.lo.toFixed(2) + ' differ by ' + rk.close.diff.toFixed(2) + ', so those ranks are the most sensitive to your scores.', 'أقرب حالتين: المجموعان ' + rk.close.hi.toFixed(2) + ' و' + rk.close.lo.toFixed(2) + ' يختلفان بمقدار ' + rk.close.diff.toFixed(2) + '، لذا فهذان الترتيبان الأكثر حساسية لدرجاتك.'));
      return o.join('\n\n');
    },
    validate: function (v, l) {
      var t = B(l), e = rowErrs(v.roles, 'roles', 'role', ['dept', 'reason', 'rev', 'urg', 'risk', 'diff', 'cost'], t('Name the role for this row.', 'اذكر الوظيفة في هذا الصف.')), w = [];
      RK.forEach(function (k) { e = e.concat(numRange(v.roles, 'roles', k, 1, 5, t('Enter a score from 1 to 5.', 'أدخل درجة من 1 إلى 5.'))); });
      if (!e.length && (v.roles || []).some(function (r) { return r.role && PH.calc.roleScore(r) == null; })) w.push(t('Some roles have missing scores, so they have no total or rank.', 'بعض الوظائف تنقصها درجات فلا مجموع ولا ترتيب لها.'));
      return { errors: e, warnings: w };
    },
    xlsx: function (v, l, meta) {
      var t = B(l), rows = (v.roles || []).filter(function (r) { return r.role; }), rk = PH.calc.ranking(v.roles), R = [];
      R.push([{ v: t('Role prioritisation', 'ترتيب أولويات الوظائف'), s: 'title' }]); R.push([{ v: t('Status: ', 'الحالة: ') + meta.status, s: 'note' }]); R.push([]);
      R.push([t('Role', 'الوظيفة'), t('Department', 'الإدارة'), t('Reason', 'السبب'), t('Revenue 30%', 'الإيراد 30%'), t('Urgency 25%', 'الاستعجال 25%'), t('Risk 20%', 'المخاطر 20%'), t('Difficulty 15%', 'الصعوبة 15%'), t('Cost 10%', 'التكلفة 10%'), t('Total', 'المجموع'), t('Rank', 'الترتيب'), t('Decision', 'القرار')].map(function (h) { return { v: h, s: 'head' }; }));
      var f = R.length + 1, la = f + rows.length - 1;
      rows.forEach(function (r) {
        var n = R.length + 1, sc = PH.calc.roleScore(r), a = rk.list.filter(function (x) { return v.roles[x.i] === r; })[0];
        function nv(k) { var x = num(r[k]); return { v: isFinite(x) ? x : '', s: 'cell' }; }
        R.push([{ v: r.role, s: 'cell' }, { v: r.dept || '', s: 'cell' }, { v: r.reason || '', s: 'cell' }, nv('rev'), nv('urg'), nv('risk'), nv('diff'), nv('cost'),
          { f: 'IF(COUNT(D' + n + ':H' + n + ')=5,(D' + n + '*30+E' + n + '*25+F' + n + '*20+G' + n + '*15+H' + n + '*10)/100,"")', v: sc == null ? '' : sc, s: 'cell' },
          { f: 'IF(I' + n + '="","",RANK(I' + n + ',I$' + f + ':I$' + la + '))', v: a && a.rank != null ? a.rank : '', s: 'cell' }, { v: opt(DECISIONS, r.decision, l), s: 'cell' }]);
      });
      R.push([]); R.push([{ v: t('Formula: Total = (30×Revenue + 25×Urgency + 20×Risk + 15×Difficulty + 10×Cost) ÷ 100. Decisions are made by people.', 'المعادلة: المجموع = (30×الإيراد + 25×الاستعجال + 20×المخاطر + 15×الصعوبة + 10×التكلفة) ÷ 100. والقرارات يتخذها أشخاص.'), s: 'note' }]);
      return [{ name: t('Role scorecard', 'بطاقة الوظائف'), rows: R, widths: [26, 20, 28, 12, 12, 12, 12, 10, 10, 8, 20] }];
    }
  };

  // --- 01-3 Hiring timeline ---
  CUR['01-3'] = {
    qualifier: function (v) { return v.role; }, hasCalc: true,
    fields: [
      F('role', 'Role', 'الوظيفة', { required: true, max: 80, shared: true, example: ['Tendering Engineer', 'مهندس مناقصات'] }),
      dateF('startDate', 'Target start date', 'تاريخ البدء المستهدف', true, '2027-03-01'),
      F('noticeMonths', 'Notice period the candidate may owe (months)', 'فترة الإخطار المحتملة للمرشح (بالأشهر)', { type: 'number', required: true, min: 0, max: 6, example: ['1', '1'] }),
      F('probationMonths', 'Probation length (months, maximum 3)', 'مدة فترة الاختبار (بالأشهر، حد أقصى 3)', { type: 'number', required: true, min: 1, max: 3, example: ['3', '3'] }),
      F('steps', 'Steps (the notice period is added after step 4)', 'الخطوات (تُضاف فترة الإخطار بعد الخطوة 4)', { type: 'rows', required: true, minRows: 1, maxRows: 12, columns: [
        { key: 'step', label: ['Step', 'الخطوة'], type: 'text', max: 100 }, { key: 'owner', label: ['Owner', 'المسؤول'], type: 'text', max: 60 }, { key: 'days', label: ['Days needed', 'الأيام المطلوبة'], type: 'number', min: 0, max: 365 }, { key: 'risk', label: ['Risk', 'المخاطرة'], type: 'text', max: 140 }] })
    ],
    defaults: { steps: [
      { step: ['Approval & budget', 'الاعتماد والميزانية'], owner: ['HR + Finance', 'الموارد البشرية + المالية'], days: '7' }, { step: ['Posting & sourcing', 'النشر والاستقطاب'], owner: ['HR', 'الموارد البشرية'], days: '14' },
      { step: ['Screening & interviews', 'الفرز والمقابلات'], owner: ['Manager + HR', 'المدير + الموارد البشرية'], days: '14' }, { step: ['Decision & offer', 'القرار والعرض'], owner: ['Manager', 'المدير'], days: '7' },
      { step: ['Insurance registration & contract', 'التسجيل التأميني والعقد'], owner: ['HR', 'الموارد البشرية'], days: '5' }, { step: ['Day 1', 'اليوم الأول'], owner: ['Manager', 'المدير'], days: '0' }] },
    slotLabels: [['Role', 'الوظيفة'], ['Target start date', 'تاريخ البدء المستهدف'], ['Notice period (months)', 'فترة الإخطار (بالأشهر)']],
    slots: function (v, l) { return [v.role, D(v.startDate, l), v.noticeMonths]; },
    live: function (v, l) { var t = B(l), s = PH.calc.schedule(v.startDate, v.noticeMonths, v.steps); return v.startDate && s.steps.length ? t('Start the process by ' + D(v.startDate && s.begin, 'en') + ' (' + s.total + ' days before day 1)', 'ابدأ العملية بحلول ' + D(s.begin, 'ar') + ' (قبل اليوم الأول بـ ' + s.total + ' يومًا)') : ''; },
    doc: function (v, l) {
      var t = B(l), o = [], s = PH.calc.schedule(v.startDate, v.noticeMonths, v.steps);
      o.push('# ' + t('Hiring timeline', 'الجدول الزمني للتوظيف') + ' — ' + plain(v.role));
      var tbl = [[t('Step', 'الخطوة'), t('Owner', 'المسؤول'), t('Days', 'الأيام'), t('Latest start', 'آخر موعد للبدء'), t('Latest finish', 'آخر موعد للانتهاء'), t('Risk', 'المخاطرة')]];
      s.steps.forEach(function (x) { tbl.push([x.notice ? t('Candidate notice period', 'فترة إخطار المرشح') : x.step, x.owner, isFinite(x.days) ? String(x.days) : '', D(x.begin, l), D(x.finish, l), x.risk]); });
      o.push('## ' + t('Backward plan', 'الخطة العكسية'), tableLines(tbl));
      o.push(bullets([t('Target start: ', 'تاريخ البدء المستهدف: ') + D(v.startDate, l), t('Start the process by: ', 'ابدأ العملية بحلول: ') + D(s.begin, l) + ' (' + s.total + t(' days', ' يومًا') + ')',
        t('Probation decision date: ', 'تاريخ قرار فترة الاختبار: ') + D(addMonths(v.startDate, num(v.probationMonths)), l) + t(' (probation cannot exceed 3 months)', ' (لا تتجاوز فترة الاختبار 3 أشهر)')].join('\n')));
      var big = s.steps.filter(function (x) { return isFinite(x.days); }).sort(function (a, b) { return b.days - a.days; })[0];
      if (big) o.push(t('Longest step: ' + (big.notice ? 'candidate notice period' : big.step) + ' (' + big.days + ' days). Durations are your planning assumptions.', 'أطول خطوة: ' + (big.notice ? 'فترة إخطار المرشح' : big.step) + ' (' + big.days + ' يومًا). المدد افتراضات تخطيط من عندك.'));
      return o.join('\n\n');
    },
    validate: function (v, l) {
      var t = B(l), e = rowErrs(v.steps, 'steps', 'step', ['owner', 'days', 'risk'], t('Name the step for this row.', 'اذكر الخطوة في هذا الصف.')).concat(numRange(v.steps, 'steps', 'days', 0, 365, t('Enter days from 0 to 365.', 'أدخل أيامًا من 0 إلى 365.'))), w = [];
      if (v.startDate && !isFinite(dparse(v.startDate))) e.push({ key: 'startDate', msg: t('Enter a valid date.', 'أدخل تاريخًا صحيحًا.') });
      var pm = num(v.probationMonths); if (v.probationMonths !== '' && v.probationMonths != null && pm > 3) e.push({ key: 'probationMonths', msg: t('Probation cannot exceed 3 months.', 'لا يجوز أن تتجاوز فترة الاختبار 3 أشهر.') });
      if (!e.length && v.startDate) { var s = PH.calc.schedule(v.startDate, v.noticeMonths, v.steps); if (s.begin && s.begin < dfmt(Date.now())) w.push(t('The process would need to have started on ' + D(s.begin, 'en') + ', which has passed. Move the start date or shorten steps.', 'كان يجب أن تبدأ العملية في ' + D(s.begin, 'ar') + ' وقد مضى. أخّر تاريخ البدء أو اختصر الخطوات.')); }
      return { errors: e, warnings: w };
    }
  };

  // --- 01-4 Sourcing plan ---
  CUR['01-4'] = {
    qualifier: function (v) { return v.role; }, hasCalc: true,
    fields: [
      F('role', 'Role', 'الوظيفة', { required: true, max: 80, shared: true, example: ['Tendering Engineer', 'مهندس مناقصات'] }),
      F('city', 'City', 'المدينة', { required: true, max: 60, example: ['Cairo', 'القاهرة'] }),
      F('weeks', 'Weeks to fill the role', 'عدد أسابيع ملء الوظيفة', { type: 'number', required: true, min: 1, max: 52, example: ['8', '8'] }),
      F('hires', 'Number of hires', 'عدد من سيُعيَّنون', { type: 'number', required: true, min: 1, max: 100, example: ['1', '1'] }),
      F('pReply', 'Contacted who reply (%)', 'نسبة من يردّون من المتواصَل معهم (%)', { type: 'number', required: true, min: 1, max: 100, hint: ['Your own planning assumptions. Use past data if you have it.', 'افتراضات تخطيطية من عندك. استخدم بيانات سابقة إن وُجدت.'], example: ['30', '30'] }),
      F('pScreen', 'Replied who are screened (%)', 'نسبة من يُفرزون من الذين ردّوا (%)', { type: 'number', required: true, min: 1, max: 100, example: ['50', '50'] }),
      F('pInterview', 'Screened who are interviewed (%)', 'نسبة من تُجرى مقابلتهم من المفروزين (%)', { type: 'number', required: true, min: 1, max: 100, example: ['50', '50'] }),
      F('pOffer', 'Interviewed who get an offer (%)', 'نسبة من يُعرض عليهم من المقابَلين (%)', { type: 'number', required: true, min: 1, max: 100, example: ['25', '25'] }),
      F('pAccept', 'Offers that are accepted (%)', 'نسبة قبول العروض (%)', { type: 'number', required: true, min: 1, max: 100, example: ['80', '80'] }),
      F('channels', 'Channels', 'القنوات', { type: 'rows', minRows: 1, maxRows: 10, columns: [{ key: 'channel', label: ['Channel', 'القناة'], type: 'text', max: 80 }, { key: 'why', label: ['Why it fits', 'سبب ملاءمتها'], type: 'text', max: 140 }, { key: 'owner', label: ['Owner', 'المسؤول'], type: 'text', max: 60 }, { key: 'target', label: ['Contacts / week', 'جهات التواصل / أسبوع'], type: 'number', min: 0, max: 10000 }] })
    ],
    defaults: { channels: [{ channel: ['Job boards (Wuzzuf)', 'مواقع التوظيف (وزّف)'] }, { channel: ['LinkedIn search', 'البحث في لينكدإن'] }, { channel: ['Employee & vendor referrals', 'ترشيحات الموظفين والموردين'] }, { channel: ['Universities & events', 'الجامعات والفعاليات'] }, { channel: ['Past applicants', 'المتقدمون السابقون'] }] },
    slotLabels: [['Role', 'الوظيفة'], ['City', 'المدينة'], ['Weeks', 'الأسابيع']],
    slots: function (v) { return [v.role, v.city, v.weeks]; },
    live: function (v, l) { var t = B(l), f = PH.calc.funnel(v); if (!f) return ''; var c = f.stages[0]; return t('Contact ' + c.n + ' people (' + c.perWeek + ' per week) to make ' + v.hires + ' hire(s)', 'تواصل مع ' + c.n + ' شخصًا (' + c.perWeek + ' أسبوعيًا) لتعيين ' + v.hires); },
    doc: function (v, l) {
      var t = B(l), o = [], f = PH.calc.funnel(v), rows = (v.channels || []).filter(function (r) { return r.channel; });
      o.push('# ' + t('Sourcing plan', 'خطة الاستقطاب') + ' — ' + plain(v.role) + (v.city ? ' · ' + plain(v.city) : ''));
      var tbl = [[t('Channel', 'القناة'), t('Why it fits', 'سبب الملاءمة'), t('Owner', 'المسؤول'), t('Contacts / week', 'جهات التواصل / أسبوع')]];
      rows.forEach(function (r) { tbl.push([r.channel, r.why, r.owner, r.target]); });
      if (tbl.length > 1) o.push('## ' + t('Channels', 'القنوات'), tableLines(tbl));
      if (f) {
        var ft = [[t('Stage', 'المرحلة'), t('Total needed', 'الإجمالي المطلوب'), t('Per week', 'أسبوعيًا')]];
        f.stages.forEach(function (s) { ft.push([T2(FN[s.k], l), String(s.n), s.k === 'hired' ? '' : String(s.perWeek)]); });
        o.push('## ' + t('Weekly funnel for ' + f.weeks + ' weeks', 'قمع أسبوعي لمدة ' + f.weeks + ' أسبوعًا'), tableLines(ft));
        o.push(t('Assumed rates: reply ' + v.pReply + '%, screened ' + v.pScreen + '%, interviewed ' + v.pInterview + '%, offer ' + v.pOffer + '%, accept ' + v.pAccept + '%. Each stage count is the next stage divided by its rate, rounded up.', 'النسب المفترضة: الرد ' + v.pReply + '٪ والفرز ' + v.pScreen + '٪ والمقابلة ' + v.pInterview + '٪ والعرض ' + v.pOffer + '٪ والقبول ' + v.pAccept + '٪. عدد كل مرحلة = عدد المرحلة التالية ÷ نسبتها مقرَّبًا للأعلى.'));
        var sum = rows.reduce(function (a, r) { var x = num(r.target); return a + (isFinite(x) ? x : 0); }, 0);
        if (sum && sum < f.stages[0].perWeek) o.push(t('Channel targets total ' + sum + ' contacts per week, below the ' + f.stages[0].perWeek + ' needed.', 'مجموع أهداف القنوات ' + sum + ' أسبوعيًا وهو أقل من ' + f.stages[0].perWeek + ' المطلوبة.'));
      }
      return o.join('\n\n');
    },
    validate: function (v, l) { var t = B(l); return { errors: numRange(v.channels, 'channels', 'target', 0, 10000, t('Enter 0 or more.', 'أدخل 0 أو أكثر.')), warnings: [] }; }
  };
  function T2(pair, l) { return pair[l === 'ar' ? 1 : 0]; }

  // --- 04-1 30-60-90 plan ---
  CUR['04-1'] = {
    qualifier: function (v) { return v.role; }, hasCalc: true,
    fields: [
      F('role', 'Role', 'الوظيفة', { required: true, max: 80, shared: true, example: ['Tendering Engineer', 'مهندس مناقصات'] }),
      F('hireRef', 'New hire reference (a code, not a name)', 'مرجع الموظف الجديد (رمز وليس اسمًا)', { max: 40 }),
      dateF('startDate', 'Start date', 'تاريخ البدء', true, '2027-03-01'),
      F('managerRole', 'Reports to (role)', 'يتبع (الوظيفة)', { required: true, max: 80, example: ['Tendering Manager', 'مدير المناقصات'] }),
      F('probationMonths', 'Probation length (months, maximum 3)', 'مدة فترة الاختبار (بالأشهر، حد أقصى 3)', { type: 'number', required: true, min: 1, max: 3, example: ['3', '3'] }),
      F('criteria', 'Success criteria for the 90 days', 'معايير النجاح لأول 90 يومًا', { type: 'textarea', required: true, max: 800, example: ['Submits offers without supervision; on-time submission 90%', 'يقدّم العروض دون إشراف؛ التسليم في الموعد 90٪'] }),
      F('goals30', 'Days 1–30 · Learn: goals and activities', 'الأيام 1–30 · التعلم: الأهداف والأنشطة', { type: 'textarea', max: 800 }),
      F('goals60', 'Days 31–60 · Contribute: goals and deliverables', 'الأيام 31–60 · المساهمة: الأهداف والمخرجات', { type: 'textarea', max: 800 }),
      F('goals90', 'Days 61–90 · Own: goals and measures', 'الأيام 61–90 · الملكية: الأهداف والمقاييس', { type: 'textarea', max: 800 }),
      F('evidence', 'Evidence the manager will use at probation review', 'الأدلة التي سيعتمد عليها المدير في مراجعة الاختبار', { type: 'textarea', max: 600 })
    ],
    slotLabels: [['Role', 'الوظيفة'], ['Start date', 'تاريخ البدء'], ['Reports to', 'يتبع'], ['Success criteria', 'معايير النجاح']],
    slots: function (v, l) { return [v.role, D(v.startDate, l), v.managerRole, v.criteria]; },
    live: function (v, l) { var t = B(l); return v.startDate ? t('Check-ins: ' + D(addDays(v.startDate, 30), 'en') + ' · ' + D(addDays(v.startDate, 60), 'en') + ' · ' + D(addDays(v.startDate, 90), 'en'), 'اللقاءات: ' + D(addDays(v.startDate, 30), 'ar') + ' · ' + D(addDays(v.startDate, 60), 'ar') + ' · ' + D(addDays(v.startDate, 90), 'ar')) : ''; },
    doc: function (v, l) {
      var t = B(l), o = [], s = v.startDate;
      o.push('# ' + t('30-60-90 day plan', 'خطة 30-60-90 يومًا') + ' — ' + plain(v.role));
      o.push(tableLines([[t('Item', 'البند'), t('Detail', 'التفاصيل')], [t('Start date', 'تاريخ البدء'), D(s, l)], [t('Reports to', 'يتبع'), v.managerRole || ''], [t('Day 30 check-in', 'لقاء اليوم 30'), D(addDays(s, 30), l)], [t('Day 60 check-in', 'لقاء اليوم 60'), D(addDays(s, 60), l)], [t('Day 90 review', 'مراجعة اليوم 90'), D(addDays(s, 90), l)], [t('Probation review date', 'تاريخ مراجعة فترة الاختبار'), D(addMonths(s, num(v.probationMonths)), l)]].filter(function (r) { return r[1] || r[0] === 'Item' || r[0] === 'البند'; })));
      [['goals30', 'Days 1–30 · Learn', 'الأيام 1–30 · التعلم'], ['goals60', 'Days 31–60 · Contribute', 'الأيام 31–60 · المساهمة'], ['goals90', 'Days 61–90 · Own', 'الأيام 61–90 · الملكية']].forEach(function (p) { o.push('## ' + t(p[1], p[2]), v[p[0]] ? bullets(v[p[0]]) : t('[Complete this period]', '[أكمل هذه الفترة]')); });
      if (v.criteria) o.push('## ' + t('Success criteria', 'معايير النجاح'), plain(v.criteria));
      if (v.evidence) o.push('## ' + t('Evidence for the probation review', 'أدلة مراجعة فترة الاختبار'), bullets(v.evidence));
      o.push(t('Probation cannot exceed 3 months. This plan supports the review; the decision is made by people.', 'لا تتجاوز فترة الاختبار 3 أشهر. تدعم هذه الخطة المراجعة، والقرار يتخذه أشخاص.'));
      return o.join('\n\n');
    },
    validate: function (v, l) {
      var t = B(l), e = []; var pm = num(v.probationMonths);
      if (v.probationMonths !== '' && v.probationMonths != null && pm > 3) e.push({ key: 'probationMonths', msg: t('Probation cannot exceed 3 months.', 'لا يجوز أن تتجاوز فترة الاختبار 3 أشهر.') });
      if (v.startDate && !isFinite(dparse(v.startDate))) e.push({ key: 'startDate', msg: t('Enter a valid date.', 'أدخل تاريخًا صحيحًا.') });
      return { errors: e, warnings: [] };
    }
  };

  // --- 04-2 Onboarding checklist ---
  CUR['04-2'] = {
    qualifier: function (v) { return v.role; }, hasCalc: true,
    fields: [
      F('role', 'Role', 'الوظيفة', { required: true, max: 80, shared: true, example: ['Tendering Engineer', 'مهندس مناقصات'] }),
      F('hireRef', 'New hire reference (a code, not a name)', 'مرجع الموظف الجديد (رمز وليس اسمًا)', { max: 40 }),
      dateF('startDate', 'Start date', 'تاريخ البدء', true, '2027-03-01'),
      F('location', 'Location', 'الموقع', { required: true, max: 80, example: ['Cairo office', 'مكتب القاهرة'] }),
      F('items', 'Checklist items (due = start date + offset days)', 'بنود القائمة (الاستحقاق = تاريخ البدء + عدد الأيام)', { type: 'rows', required: true, minRows: 1, maxRows: 30, columns: [
        { key: 'item', label: ['Item', 'البند'], type: 'text', max: 140 }, { key: 'stage', label: ['Stage', 'المرحلة'], type: 'select', options: STAGES }, { key: 'owner', label: ['Owner', 'المسؤول'], type: 'select', options: OWNERS }, { key: 'offset', label: ['Offset (days from start)', 'الإزاحة (أيام من البدء)'], type: 'number', min: -120, max: 365 }] }),
      F('feel', '"Day 1 should feel like" (for the manager)', '"يجب أن يشعر اليوم الأول بأنه" (للمدير)', { type: 'textarea', max: 600 })
    ],
    defaults: { items: [
      { item: ['Contract signed (4 copies)', 'توقيع العقد (4 نسخ)'], stage: 'before', owner: 'HR', offset: '-7' }, { item: ['Insurance registration', 'التسجيل التأميني'], stage: 'before', owner: 'HR', offset: '-3' },
      { item: ['Laptop, email, Odoo access', 'حاسوب وبريد وصلاحيات أودو'], stage: 'before', owner: 'IT', offset: '-2' }, { item: ['Welcome and office tour', 'الترحيب وجولة المكتب'], stage: 'day1', owner: 'Manager', offset: '0' },
      { item: ['Policies read and signed', 'قراءة السياسات والتوقيع عليها'], stage: 'day1', owner: 'HR', offset: '0' }, { item: ['Safety induction', 'توعية السلامة'], stage: 'week1', owner: 'HSE', offset: '5' },
      { item: ['Meet key stakeholders', 'لقاء أصحاب المصلحة'], stage: 'week1', owner: 'Manager', offset: '5' }, { item: ['30-day check-in', 'لقاء اليوم 30'], stage: 'month1', owner: 'Manager', offset: '30' }] },
    slotLabels: [['Role', 'الوظيفة'], ['Start date', 'تاريخ البدء'], ['Location', 'الموقع']],
    slots: function (v, l) { return [v.role, D(v.startDate, l), v.location]; },
    live: function (v, l) { var t = B(l), n = nonEmpty(v.items, 'item').length; return n ? t(n + ' item(s) · due dates are calculated from the start date', n + ' بند · تُحسب تواريخ الاستحقاق من تاريخ البدء') : ''; },
    doc: function (v, l) {
      var t = B(l), o = [], items = nonEmpty(v.items, 'item');
      o.push('# ' + t('Onboarding checklist', 'قائمة تحقق التهيئة') + ' — ' + plain(v.role));
      o.push(t('Start date: ', 'تاريخ البدء: ') + D(v.startDate, l) + (v.location ? ' · ' + plain(v.location) : '') + (v.hireRef ? ' · ' + plain(v.hireRef) : ''));
      STAGES.forEach(function (st) {
        var rows = items.filter(function (r) { return (r.stage || 'before') === st.v; }).sort(function (a, b) { return (num(a.offset) || 0) - (num(b.offset) || 0); });
        if (!rows.length) return;
        var tbl = [[t('Done', 'تم'), t('Item', 'البند'), t('Owner', 'المسؤول'), t('Due', 'الاستحقاق')]];
        rows.forEach(function (r) { tbl.push(['☐', r.item, opt(OWNERS, r.owner, l), D(addDays(v.startDate, num(r.offset)), l)]); });
        o.push('## ' + T2(st.l, l), tableLines(tbl));
      });
      if (v.feel) o.push('## ' + t('Day 1 should feel like', 'يجب أن يشعر اليوم الأول بأنه'), plain(v.feel));
      o.push(t('Collect only the personal documents that are needed.', 'اجمع فقط المستندات الشخصية اللازمة.'));
      return o.join('\n\n');
    },
    validate: function (v, l) {
      var t = B(l), e = rowErrs(v.items, 'items', 'item', ['owner', 'offset'], t('Describe the item for this row.', 'صِف البند في هذا الصف.')).concat(numRange(v.items, 'items', 'offset', -120, 365, t('Enter days from -120 to 365.', 'أدخل أيامًا من -120 إلى 365.')));
      if (v.startDate && !isFinite(dparse(v.startDate))) e.push({ key: 'startDate', msg: t('Enter a valid date.', 'أدخل تاريخًا صحيحًا.') });
      return { errors: e, warnings: [] };
    },
    xlsx: function (v, l, meta) {
      var t = B(l), items = nonEmpty(v.items, 'item'), R = [];
      R.push([{ v: t('Onboarding checklist', 'قائمة تحقق التهيئة') + ' — ' + (v.role || ''), s: 'title' }]); R.push([{ v: t('Status: ', 'الحالة: ') + meta.status, s: 'note' }]);
      R.push([{ v: t('Start date', 'تاريخ البدء'), s: 'bold' }, { v: serial(v.startDate), s: 'date' }]); R.push([]);
      R.push([t('Stage', 'المرحلة'), t('Item', 'البند'), t('Owner', 'المسؤول'), t('Offset (days)', 'الإزاحة (أيام)'), t('Due date', 'تاريخ الاستحقاق'), t('Done', 'تم')].map(function (h) { return { v: h, s: 'head' }; }));
      items.forEach(function (r) { var n = R.length + 1, o = num(r.offset); R.push([{ v: opt(STAGES, r.stage || 'before', l), s: 'cell' }, { v: r.item, s: 'cell' }, { v: opt(OWNERS, r.owner, l), s: 'cell' }, { v: isFinite(o) ? o : '', s: 'cell' }, { f: 'IF(OR($B$3="",D' + n + '=""),"",$B$3+D' + n + ')', v: v.startDate && isFinite(o) ? serial(addDays(v.startDate, o)) : '', s: 'date' }, { v: '', s: 'cell' }]); });
      R.push([]); R.push([{ v: t('Formula: Due date = start date + offset days.', 'المعادلة: تاريخ الاستحقاق = تاريخ البدء + عدد الأيام.'), s: 'note' }]);
      return [{ name: t('Checklist', 'القائمة'), rows: R, widths: [16, 44, 18, 14, 16, 8] }];
    }
  };

  // --- 04-3 Stakeholder map ---
  CUR['04-3'] = {
    qualifier: function (v) { return v.role; }, hasCalc: true,
    fields: [
      F('role', 'Role', 'الوظيفة', { required: true, max: 80, shared: true, example: ['Tendering Engineer', 'مهندس مناقصات'] }),
      F('people', 'People and teams to meet (aim for 8 to 12)', 'الأشخاص والفرق للقائهم (المستهدف من 8 إلى 12)', { type: 'rows', required: true, minRows: 1, maxRows: 14, columns: [
        { key: 'who', label: ['Person / team', 'الشخص / الفريق'], type: 'text', max: 100 }, { key: 'why', label: ['Why meet', 'لماذا اللقاء'], type: 'text', max: 160 }, { key: 'questions', label: ['3 questions to ask', '3 أسئلة للطرح'], type: 'text', max: 300 },
        { key: 'share', label: ['What they should share', 'ما سيشاركونه'], type: 'text', max: 160 }, { key: 'week', label: ['Week (1–4)', 'الأسبوع (1–4)'], type: 'number', min: 1, max: 4 }] }),
      F('intro', 'Introduction email from the manager (optional)', 'رسالة تقديم من المدير (اختياري)', { type: 'textarea', max: 800 })
    ],
    defaults: { people: [{ who: ['Direct manager', 'المدير المباشر'], week: '1' }, { who: ['Tendering', 'المناقصات'], week: '1' }, { who: ['HR', 'الموارد البشرية'], week: '1' }, { who: ['Procurement & vendors', 'المشتريات والموردون'], week: '2' }, { who: ['Logistics & customs', 'اللوجستيات والجمارك'], week: '2' }, { who: ['Technical team', 'الفريق الفني'], week: '2' }, { who: ['Finance & collections', 'المالية والتحصيل'], week: '3' }, { who: ['Top management', 'الإدارة العليا'], week: '4' }] },
    slotLabels: [['Role', 'الوظيفة']], slots: function (v) { return [v.role]; },
    live: function (v, l) { var t = B(l), n = nonEmpty(v.people, 'who').length; return n ? t(n + ' meeting(s) planned' + (n < 8 || n > 12 ? ' (aim for 8 to 12)' : ' ✓'), n + ' لقاء مخطط' + (n < 8 || n > 12 ? ' (المستهدف من 8 إلى 12)' : ' ✓')) : ''; },
    doc: function (v, l) {
      var t = B(l), o = [], rows = nonEmpty(v.people, 'who').sort(function (a, b) { return (num(a.week) || 9) - (num(b.week) || 9); });
      o.push('# ' + t('Stakeholder map', 'خريطة أصحاب المصلحة') + ' — ' + plain(v.role));
      var tbl = [[t('Person / team', 'الشخص / الفريق'), t('Why meet', 'لماذا اللقاء'), t('3 questions', '3 أسئلة'), t('What they share', 'ما سيشاركونه'), t('Week', 'الأسبوع'), t('Done', 'تم')]];
      rows.forEach(function (r) { tbl.push([r.who, r.why, r.questions, r.share, r.week, '☐']); });
      o.push(tableLines(tbl));
      if (v.intro) o.push('## ' + t('Introduction email', 'رسالة التقديم'), plain(v.intro));
      return o.join('\n\n');
    },
    validate: function (v, l) {
      var t = B(l), e = rowErrs(v.people, 'people', 'who', ['why', 'questions', 'share', 'week'], t('Name the person or team for this row.', 'اذكر الشخص أو الفريق في هذا الصف.')).concat(numRange(v.people, 'people', 'week', 1, 4, t('Enter a week from 1 to 4.', 'أدخل أسبوعًا من 1 إلى 4.'))), w = [];
      var n = nonEmpty(v.people, 'who').length; if (!e.length && n && (n < 8 || n > 12)) w.push(t('You have ' + n + ' meetings. The plan aims for 8 to 12 in the first 30 days.', 'لديك ' + n + ' لقاءات والخطة تستهدف من 8 إلى 12 في أول 30 يومًا.'));
      return { errors: e, warnings: w };
    }
  };

  // --- 04-4 Welcome guide ---
  CUR['04-4'] = {
    qualifier: function () { return ''; }, hasCalc: true,
    fields: [
      F('facts', 'Company facts (departments, office, systems, benefits)', 'معلومات الشركة (الإدارات والمكتب والأنظمة والمزايا)', { type: 'textarea', required: true, max: 1500, example: ['Power House supplies industrial equipment to oil and gas clients. Main office: Cairo.', 'تورّد باور هاوس معدات صناعية لعملاء النفط والغاز. المقر الرئيسي: القاهرة.'] }),
      F('org', 'How we are organised', 'كيف نتنظم', { type: 'textarea', max: 800 }),
      F('glossary', 'Glossary (aim for 25 terms)', 'المسرد (المستهدف 25 مصطلحًا)', { type: 'rows', minRows: 1, maxRows: 40, columns: [{ key: 'term', label: ['Term', 'المصطلح'], type: 'text', max: 40 }, { key: 'meaning', label: ['Plain meaning', 'المعنى المبسط'], type: 'text', max: 200 }] }),
      F('firstWeek', 'Your first week', 'أسبوعك الأول', { type: 'textarea', max: 800 }), F('whoToAsk', 'Who to ask for what', 'من تسأل عن ماذا', { type: 'textarea', max: 800 }),
      F('systems', 'Systems and logins', 'الأنظمة وبيانات الدخول', { type: 'textarea', max: 600 }), F('hours', 'Working hours and leave', 'ساعات العمل والإجازات', { type: 'textarea', max: 600 }),
      F('safety', 'Safety basics', 'أساسيات السلامة', { type: 'textarea', max: 600 }), F('wrong', 'If something goes wrong', 'إذا حدث خطأ ما', { type: 'textarea', max: 600 })
    ],
    defaults: { glossary: [{ term: 'RFQ', meaning: ['Request for quotation from a client', 'طلب عرض أسعار من عميل'] }, { term: 'BOQ', meaning: ['Bill of quantities', 'جدول الكميات'] }, { term: ['Principal', 'الشركة الأم'], meaning: ['The manufacturer we represent', 'المصنّع الذي نمثله'] }, { term: ['Vendor', 'مورد'], meaning: ['A company we buy from', 'شركة نشتري منها'] }, { term: 'Incoterms', meaning: ['Standard delivery terms', 'شروط التسليم القياسية'] }, { term: 'TBE', meaning: ['Technical bid evaluation', 'تقييم العروض الفنية'] }, { term: 'CBE', meaning: ['Commercial bid evaluation', 'تقييم العروض التجارية'] }, { term: 'PO', meaning: ['Purchase order', 'أمر شراء'] }, { term: 'LC', meaning: ['Letter of credit', 'خطاب اعتماد'] }] },
    slotLabels: [['Company facts', 'معلومات الشركة']],
    slots: function (v) { return [[v.facts, v.org, v.systems, v.hours].filter(Boolean).join('\n')]; },
    live: function (v, l) { var t = B(l), n = nonEmpty(v.glossary, 'term').length; return t(n + ' of 25 glossary terms', n + ' من 25 مصطلحًا في المسرد'); },
    doc: function (v, l) {
      var t = B(l), o = [], g = nonEmpty(v.glossary, 'term');
      function sec(n, en, ar, val) { o.push('## ' + n + '. ' + t(en, ar), val ? plain(val) : t('[Complete this section]', '[أكمل هذا القسم]')); }
      o.push('# ' + t('Welcome guide', 'دليل الترحيب'));
      sec(1, 'Who we are', 'من نحن', v.facts); sec(2, 'How we are organised', 'كيف نتنظم', v.org);
      var tbl = [[t('Term', 'المصطلح'), t('Plain meaning', 'المعنى المبسط')]]; g.forEach(function (r) { tbl.push([r.term, r.meaning]); });
      o.push('## 3. ' + t('Glossary', 'المسرد'), g.length ? tableLines(tbl) : t('[Complete this section]', '[أكمل هذا القسم]'));
      sec(4, 'Your first week', 'أسبوعك الأول', v.firstWeek); sec(5, 'Who to ask for what', 'من تسأل عن ماذا', v.whoToAsk); sec(6, 'Systems and logins', 'الأنظمة وبيانات الدخول', v.systems);
      sec(7, 'Working hours and leave', 'ساعات العمل والإجازات', v.hours); sec(8, 'Safety basics', 'أساسيات السلامة', v.safety); sec(9, 'If something goes wrong', 'إذا حدث خطأ ما', v.wrong);
      return o.join('\n\n');
    },
    validate: function (v, l) { var t = B(l), n = nonEmpty(v.glossary, 'term').length, w = []; if (n && n < 25) w.push(t('The glossary has ' + n + ' terms. The guide aims for 25.', 'يحتوي المسرد على ' + n + ' مصطلحًا والدليل يستهدف 25.')); return { errors: rowErrs(v.glossary, 'glossary', 'term', ['meaning'], t('Enter the term for this row.', 'أدخل المصطلح في هذا الصف.')), warnings: w }; }
  };

  // ---------- Interview preparation (03): guide, question set, decision record ----------
  PH.calc.agenda = function (minutes) {
    var m = num(minutes); if (!(m >= 25)) return null;
    var rem = m - 15, comp = Math.round(rem * 2 / 3 / 5) * 5, scen = rem - comp, t = 0, out = [];
    [['welcome', 5], ['competency', comp], ['scenario', scen], ['questions', 5], ['close', 5]].forEach(function (s) { if (s[1] > 0) { out.push({ k: s[0], from: t, to: t + s[1] }); t += s[1]; } });
    return out;
  };
  var AG = { welcome: ['Welcome and process', 'الترحيب وشرح الإجراءات'], competency: ['Competency questions', 'أسئلة الكفاءات'], scenario: ['Role scenario', 'سيناريو الوظيفة'], questions: ['Candidate questions', 'أسئلة المرشح'], close: ['Close: next steps and date', 'الختام: الخطوات التالية والموعد'] };
  function mm(n) { return (n < 10 ? '0' : '') + n; }
  PH.calc.coverage = function (criteria, rounds) {
    var cs = nonEmpty(criteria, 'criterion'), rs = (rounds || []).filter(function (r) { return r.name; });
    return cs.map(function (c) {
      var cn = PH.norm(c.criterion), who = {}, n = 0;
      rs.forEach(function (r) {
        var toks = String(r.criteria || '').split(/[,،;\n]/).map(PH.norm).filter(Boolean);
        if (toks.some(function (x) { return x === cn || (cn.length >= 4 && x.length >= 4 && (x.indexOf(cn) !== -1 || cn.indexOf(x) !== -1)); })) { n++; who[PH.norm(r.who || ('round ' + n))] = true; }
      });
      var k = Object.keys(who).length; return { name: c.criterion, rounds: n, interviewers: k, ok: n >= 2 && k >= 2 };
    });
  };
  var SENSITIVE = ['married', 'marital', 'children', 'pregnan', 'religio', 'church', 'mosque', 'how old', ' age ', 'gender', 'boyfriend', 'girlfriend', 'nationality', 'متزوج', 'متزوجة', 'زواج', 'أطفال', 'اطفال', 'حامل', 'الدين', 'ديانة', 'كم عمرك', 'العمر', 'الجنس'];
  PH.calc.sensitive = function (text) { var s = ' ' + String(text || '').toLowerCase() + ' '; return SENSITIVE.some(function (w) { return s.indexOf(w) !== -1; }); };

  CUR['03-1'] = {
    qualifier: function (v) { return v.role; }, hasCalc: true,
    fields: [
      F('role', 'Role', 'الوظيفة', { required: true, max: 80, shared: true, example: ['Tendering Engineer', 'مهندس مناقصات'] }),
      F('jd', 'Job description or key duties (paste)', 'الوصف الوظيفي أو المهام الرئيسية (الصق)', { type: 'textarea', required: true, max: 3000, example: ['Prepare technical and commercial offers; track bids in the CRM.', 'إعداد العروض الفنية والتجارية ومتابعة العطاءات في النظام.'] }),
      F('criteria', 'Criteria to assess (aim for 4 to 6)', 'المعايير المراد تقييمها (المستهدف من 4 إلى 6)', { type: 'rows', required: true, minRows: 1, maxRows: 8, columns: [{ key: 'criterion', label: ['Criterion', 'المعيار'], type: 'text', max: 80 }] }),
      F('rounds', 'Rounds', 'الجولات', { type: 'rows', required: true, minRows: 1, maxRows: 5, columns: [
        { key: 'name', label: ['Round', 'الجولة'], type: 'text', max: 60 }, { key: 'goal', label: ['Goal', 'الهدف'], type: 'text', max: 140 }, { key: 'who', label: ['Interviewer(s) (roles)', 'المحاورون (الأدوار)'], type: 'text', max: 100 },
        { key: 'minutes', label: ['Minutes (25–180)', 'الدقائق (25–180)'], type: 'number', min: 25, max: 180 }, { key: 'criteria', label: ['Criteria assessed (separate with commas)', 'المعايير المقيَّمة (افصل بفواصل)'], type: 'text', max: 200 }, { key: 'noask', label: ['Must not ask', 'ممنوع السؤال عن'], type: 'text', max: 200 }] }),
      F('opening', 'Opening script', 'نص الافتتاح', { type: 'textarea', max: 800 }), F('closing', 'Closing script (what happens next and when)', 'نص الختام (ماذا يحدث بعد ذلك ومتى)', { type: 'textarea', max: 800 })
    ],
    defaults: { rounds: [{ name: ['HR screen', 'فرز الموارد البشرية'], who: ['HR', 'الموارد البشرية'], minutes: '30', noask: ['Age, marital status, religion, plans for children', 'السن والحالة الاجتماعية والدين وخطط الإنجاب'] }, { name: ['Technical', 'الفني'], who: ['Technical lead', 'القائد الفني'], minutes: '60' }, { name: ['Manager and panel', 'المدير واللجنة'], who: ['Hiring manager', 'المدير المباشر'], minutes: '45' }] },
    example: { criteria: [{ criterion: ['Technical reading', 'قراءة المستندات الفنية'] }, { criterion: ['Client communication', 'التواصل مع العميل'] }, { criterion: ['Ownership', 'تحمّل المسؤولية'] }, { criterion: ['Attention to detail', 'الدقة'] }],
      rounds: [{ name: ['HR screen', 'فرز الموارد البشرية'], goal: ['Motivation and basics', 'الدافع والأساسيات'], who: ['HR', 'الموارد البشرية'], minutes: '30', criteria: ['Client communication, Ownership', 'التواصل مع العميل، تحمّل المسؤولية'], noask: ['Age, marital status, religion, plans for children', 'السن والحالة الاجتماعية والدين وخطط الإنجاب'] },
        { name: ['Technical', 'الفني'], goal: ['Technical depth', 'العمق الفني'], who: ['Technical lead', 'القائد الفني'], minutes: '60', criteria: ['Technical reading, Attention to detail', 'قراءة المستندات الفنية، الدقة'], noask: ['Age, marital status, religion, plans for children', 'السن والحالة الاجتماعية والدين وخطط الإنجاب'] },
        { name: ['Manager and panel', 'المدير واللجنة'], goal: ['Fit and final check', 'الملاءمة والتحقق النهائي'], who: ['Hiring manager', 'المدير المباشر'], minutes: '45', criteria: ['Technical reading, Client communication, Ownership, Attention to detail', 'قراءة المستندات الفنية، التواصل مع العميل، تحمّل المسؤولية، الدقة'], noask: ['Age, marital status, religion, plans for children', 'السن والحالة الاجتماعية والدين وخطط الإنجاب'] }] },
    slotLabels: [['Role', 'الوظيفة'], ['Job description', 'الوصف الوظيفي'], ['Number of rounds', 'عدد الجولات']],
    slots: function (v) { return [v.role, v.jd, nonEmpty(v.rounds, 'name').length || '']; },
    live: function (v, l) { var t = B(l), c = PH.calc.coverage(v.criteria, v.rounds); if (!c.length) return ''; var bad = c.filter(function (x) { return !x.ok; }).length; return bad ? t(bad + ' criterion(s) not yet covered by two different interviewers', bad + ' معيار لم يغطّه محاوران مختلفان بعد') : t('Every criterion is covered by at least two interviewers ✓', 'كل معيار يغطّيه محاوران على الأقل ✓'); },
    doc: function (v, l) {
      var t = B(l), o = [], rounds = (v.rounds || []).filter(function (r) { return r.name; }), cov = PH.calc.coverage(v.criteria, v.rounds);
      o.push('# ' + t('Interview guide', 'دليل المقابلة') + ' — ' + plain(v.role));
      if (v.opening) o.push('## ' + t('Opening script', 'نص الافتتاح'), plain(v.opening));
      rounds.forEach(function (r, i) {
        o.push('## ' + t('Round ', 'الجولة ') + (i + 1) + ': ' + plain(r.name));
        o.push(tableLines([[t('Item', 'البند'), t('Detail', 'التفاصيل')], [t('Goal', 'الهدف'), r.goal || ''], [t('Attendees', 'الحضور'), r.who || ''], [t('Duration', 'المدة'), r.minutes ? r.minutes + t(' minutes', ' دقيقة') : ''], [t('Criteria assessed', 'المعايير المقيَّمة'), r.criteria || '']].filter(function (x, ix) { return ix === 0 || x[1]; })));
        var ag = PH.calc.agenda(r.minutes);
        if (ag) { var tb = [[t('Minutes', 'الدقائق'), t('Running order', 'ترتيب الجلسة')]]; ag.forEach(function (a) { tb.push([mm(a.from) + '–' + mm(a.to), T2(AG[a.k], l) + (a.k === 'competency' && r.criteria ? ' (' + r.criteria + ')' : '')]); }); o.push(tableLines(tb)); }
        if (r.noask) o.push(t('Do not ask: ', 'ممنوع السؤال عن: ') + plain(r.noask));
      });
      if (v.closing) o.push('## ' + t('Closing script', 'نص الختام'), plain(v.closing));
      if (cov.length) { var ct = [[t('Criterion', 'المعيار'), t('Rounds', 'الجولات'), t('Different interviewers', 'محاورون مختلفون'), t('Covered twice?', 'مغطّى مرتين؟')]]; cov.forEach(function (c) { ct.push([c.name, String(c.rounds), String(c.interviewers), c.ok ? t('Yes', 'نعم') : t('No', 'لا')]); }); o.push('## ' + t('Criteria coverage', 'تغطية المعايير'), tableLines(ct)); }
      o.push(t('Use the same questions and scoring for every candidate. People make the hiring decision.', 'استخدم الأسئلة والتقييم نفسه لكل مرشح. وقرار التعيين يتخذه أشخاص.'));
      return o.join('\n\n');
    },
    validate: function (v, l) {
      var t = B(l), e = rowErrs(v.rounds, 'rounds', 'name', ['goal', 'who', 'minutes', 'criteria', 'noask'], t('Name the round.', 'اذكر الجولة.')).concat(numRange(v.rounds, 'rounds', 'minutes', 25, 180, t('Enter minutes from 25 to 180.', 'أدخل دقائق من 25 إلى 180.'))), w = [];
      var n = nonEmpty(v.criteria, 'criterion').length; if (!e.length) { PH.calc.coverage(v.criteria, v.rounds).forEach(function (c) { if (!c.ok) w.push(t('"' + c.name + '" is covered in ' + c.rounds + ' round(s) by ' + c.interviewers + ' interviewer(s). Aim for two rounds with different interviewers.', '"' + c.name + '" مغطّى في ' + c.rounds + ' جولة بواسطة ' + c.interviewers + ' محاور. المستهدف جولتان بمحاورين مختلفين.')); }); if (n && (n < 4 || n > 6)) w.push(t('You have ' + n + ' criteria. Aim for 4 to 6.', 'لديك ' + n + ' معايير والمستهدف من 4 إلى 6.')); }
      return { errors: e, warnings: w };
    }
  };

  CUR['03-2'] = {
    qualifier: function (v) { return v.role; },
    fields: [
      F('role', 'Role', 'الوظيفة', { required: true, max: 80, shared: true, example: ['Tendering Engineer', 'مهندس مناقصات'] }),
      F('qs', 'Questions by criterion (aim for 4 to 5 criteria)', 'الأسئلة حسب المعيار (المستهدف من 4 إلى 5 معايير)', { type: 'rows', required: true, minRows: 1, maxRows: 8, columns: [
        { key: 'criterion', label: ['Criterion', 'المعيار'], type: 'text', max: 80 }, { key: 'behav', label: ['Behavioural question', 'سؤال سلوكي'], type: 'text', max: 300 }, { key: 'scen', label: ['Scenario question', 'سؤال موقفي'], type: 'text', max: 300 },
        { key: 'probe', label: ['Follow-up probe', 'سؤال متابعة'], type: 'text', max: 200 }, { key: 'strong', label: ['Strong answer looks like', 'الإجابة القوية تبدو كـ'], type: 'text', max: 200 }, { key: 'warn', label: ['Warning signs', 'علامات تحذير'], type: 'text', max: 200 }] })
    ],
    example: { qs: [{ criterion: ['Attention to detail under deadline', 'الدقة تحت ضغط الموعد'], behav: ['Tell me about a time you found an error in an offer just before it was due.', 'حدّثني عن مرة اكتشفت فيها خطأً في عرض قبل موعد تسليمه بقليل.'], scen: ['An RFQ arrives with a 48-hour deadline and missing technical data. What do you do first?', 'وصلك طلب عرض أسعار بمهلة 48 ساعة وبيانات فنية ناقصة. ما أول ما تفعله؟'], probe: ['What exactly did you do? What was the result?', 'ماذا فعلت تحديدًا؟ وما النتيجة؟'], strong: ['Asks for the missing data early and records assumptions', 'يطلب البيانات الناقصة مبكرًا ويوثّق الافتراضات'], warn: ['Guesses without telling anyone', 'يخمّن دون إبلاغ أحد'] }] },
    slotLabels: [['Role', 'الوظيفة'], ['Criteria', 'المعايير']],
    slots: function (v) { return [v.role, nonEmpty(v.qs, 'criterion').map(function (r) { return r.criterion; }).join(', ')]; },
    live: function (v, l) { var t = B(l), n = nonEmpty(v.qs, 'criterion').length; return n ? t(n + ' criterion(s) with questions' + (n < 4 || n > 5 ? ' (aim for 4 to 5)' : ' ✓'), n + ' معيار بأسئلته' + (n < 4 || n > 5 ? ' (المستهدف من 4 إلى 5)' : ' ✓')) : ''; },
    doc: function (v, l) {
      var t = B(l), o = [], n = 0;
      o.push('# ' + t('Interview question set', 'مجموعة أسئلة المقابلة') + ' — ' + plain(v.role));
      nonEmpty(v.qs, 'criterion').forEach(function (r) {
        n++; o.push('## ' + n + '. ' + plain(r.criterion));
        o.push(bullets([r.behav ? t('Behavioural: ', 'سلوكي: ') + r.behav : '', r.scen ? t('Scenario: ', 'موقفي: ') + r.scen : '', r.probe ? t('Probe: ', 'متابعة: ') + r.probe : '', r.strong ? t('Strong answer looks like: ', 'الإجابة القوية: ') + r.strong : '', r.warn ? t('Warning signs: ', 'علامات تحذير: ') + r.warn : ''].filter(Boolean).join('\n')) || t('[Add questions for this criterion]', '[أضف أسئلة لهذا المعيار]'));
      });
      o.push(t('Ask every candidate the same questions and record evidence, not impressions.', 'اطرح الأسئلة نفسها على كل مرشح وسجّل الأدلة لا الانطباعات.'));
      return o.join('\n\n');
    },
    validate: function (v, l) {
      var t = B(l), e = rowErrs(v.qs, 'qs', 'criterion', ['behav', 'scen', 'probe', 'strong', 'warn'], t('Name the criterion for this row.', 'اذكر المعيار في هذا الصف.')), w = [], n = nonEmpty(v.qs, 'criterion').length;
      (v.qs || []).forEach(function (r) { if (r.criterion && PH.calc.sensitive([r.behav, r.scen, r.probe].join(' '))) w.push(t('"' + r.criterion + '": a question may touch age, marital status, religion, gender or family plans. Do not ask about these.', '"' + r.criterion + '": قد يمس أحد الأسئلة السن أو الحالة الاجتماعية أو الدين أو النوع أو الخطط العائلية. لا تسأل عنها.')); if (r.criterion && (!r.strong || !r.warn)) { if (!w.some(function (x) { return /Strong|القوية/.test(x); })) w.push(t('Add "strong answer" and "warning signs" for each criterion so scoring is consistent.', 'أضف "الإجابة القوية" و"علامات التحذير" لكل معيار لتكون التقييمات متسقة.')); } });
      if (!e.length && n && (n < 4 || n > 5)) w.push(t('You have ' + n + ' criteria. Aim for 4 to 5.', 'لديك ' + n + ' معايير والمستهدف من 4 إلى 5.'));
      return { errors: e, warnings: w };
    }
  };

  var REFS = [{ v: 'done', l: ['Done', 'تمت'] }, { v: 'pending', l: ['Pending', 'قيد الإنجاز'] }];
  CUR['03-4'] = {
    qualifier: function (v) { return v.role; }, hasCalc: true,
    fields: [
      F('role', 'Role', 'الوظيفة', { required: true, max: 80, shared: true, example: ['Sales Engineer', 'مهندس مبيعات'] }),
      F('bandMin', 'Salary band minimum (EGP/month)', 'الحد الأدنى لشريحة الراتب (جنيه/شهر)', { type: 'number', required: true, min: 0, max: 1e7, example: ['25000', '25000'] }),
      F('bandMax', 'Salary band maximum (EGP/month)', 'الحد الأقصى لشريحة الراتب (جنيه/شهر)', { type: 'number', required: true, min: 0, max: 1e7, example: ['35000', '35000'] }),
      F('cands', 'Finalists (use codes, not names)', 'المرشحون النهائيون (استخدم رموزًا لا أسماء)', { type: 'rows', required: true, minRows: 1, maxRows: 8, columns: [
        { key: 'ref', label: ['Candidate code', 'رمز المرشح'], type: 'text', max: 30 }, { key: 'total', label: ['Weighted total from scorecard (0–5)', 'المجموع الموزون من البطاقة (0–5)'], type: 'number', min: 0, max: 5 }, { key: 'strengths', label: ['Strengths with evidence', 'نقاط القوة مع الدليل'], type: 'text', max: 300 },
        { key: 'concerns', label: ['Concerns', 'التحفظات'], type: 'text', max: 300 }, { key: 'risk', label: ['Risk in first 90 days', 'خطر أول 90 يومًا'], type: 'text', max: 200 }, { key: 'salary', label: ['Expected salary (EGP/month)', 'الراتب المتوقع (جنيه/شهر)'], type: 'number', min: 0, max: 1e7 }] }),
      F('disagree', 'Where interviewers disagreed, and how it was resolved', 'أين اختلف المحاورون وكيف حُسم الخلاف', { type: 'textarea', max: 800 }),
      F('chosen', 'Chosen candidate code (decided by the hiring manager and HR)', 'رمز المرشح المختار (يقرره المدير المباشر والموارد البشرية)', { max: 30 }),
      F('why', 'Why (linked to the criteria)', 'الأسباب (مرتبطة بالمعايير)', { type: 'textarea', max: 800 }), F('whyNot', 'Why the others were not selected', 'لماذا لم يُختَر الآخرون', { type: 'textarea', max: 800 }),
      F('refs', 'Reference checks', 'فحص المراجع', { type: 'select', options: REFS }), F('offer', 'Proposed offer terms', 'شروط العرض المقترحة', { type: 'textarea', max: 500 }),
      dateF('startDate', 'Proposed start date', 'تاريخ البدء المقترح', false, '2027-03-01')
    ],
    example: { cands: [{ ref: 'C-014', total: '4.1', strengths: ['Explained a spec deviation clearly', 'شرح استثناءً في المواصفات بوضوح'], concerns: ['Limited tender experience', 'خبرة محدودة في المناقصات'], risk: ['Needs system training', 'يحتاج تدريبًا على الأنظمة'], salary: '30000' }, { ref: 'C-021', total: '3.6', strengths: ['Strong client rapport', 'علاقة قوية مع العملاء'], concerns: ['Salary above band', 'الراتب فوق الشريحة'], risk: ['Notice period of 3 months', 'فترة إخطار 3 أشهر'], salary: '38000' }] },
    slotLabels: [['Role', 'الوظيفة'], ['Number of finalists', 'عدد المرشحين'], ['Scores and evidence', 'الدرجات والأدلة'], ['Salary band', 'شريحة الراتب']],
    slots: function (v) {
      var c = nonEmpty(v.cands, 'ref'), lines = c.map(function (r) { return '- ' + r.ref + ': total ' + (r.total || '?') + (r.strengths ? '; strengths: ' + r.strengths : '') + (r.concerns ? '; concerns: ' + r.concerns : ''); }).join('\n');
      return [v.role, c.length || '', lines, v.bandMin && v.bandMax ? v.bandMin + '–' + v.bandMax + ' EGP/month' : ''];
    },
    live: function (v, l) { var t = B(l), r = PH.calc.candRank(v.cands, v.bandMin, v.bandMax); if (!r.list.length) return ''; var out = r.list.filter(function (x) { return x.outside; }).length; return t(r.list.length + ' finalist(s)' + (out ? ' · ' + out + ' outside the salary band' : ' · all within band'), r.list.length + ' مرشح' + (out ? ' · ' + out + ' خارج شريحة الراتب' : ' · الكل ضمن الشريحة')); },
    doc: function (v, l) {
      var t = B(l), o = [], r = PH.calc.candRank(v.cands, v.bandMin, v.bandMax);
      o.push('# ' + t('Hiring decision record', 'محضر قرار التعيين') + ' — ' + plain(v.role));
      var tb = [[t('Rank', 'الترتيب'), t('Candidate', 'المرشح'), t('Total (0–5)', 'المجموع (0–5)'), t('Strengths', 'القوة'), t('Concerns', 'التحفظات'), t('90-day risk', 'خطر 90 يومًا'), t('Salary (EGP)', 'الراتب (جنيه)'), t('Band', 'الشريحة')]];
      r.list.forEach(function (x) { var c = x.row; tb.push([x.rank == null ? '' : String(x.rank), c.ref, c.total, c.strengths, c.concerns, c.risk, c.salary, x.outside == null ? '' : (x.outside ? t('Outside', 'خارج') : t('Within', 'ضمن'))]); });
      if (tb.length > 1) o.push('## ' + t('Finalists', 'المرشحون النهائيون'), tableLines(tb));
      if (r.ties) o.push(t('Some totals are tied. Use the evidence, not the order, to decide.', 'بعض المجاميع متساوية. اعتمد على الأدلة لا على الترتيب.'));
      o.push('## ' + t('Decision', 'القرار'), bullets([t('Chosen: ', 'المختار: ') + (v.chosen || t('[Not yet chosen]', '[لم يُختَر بعد]')), v.why ? t('Why: ', 'الأسباب: ') + plain(v.why) : '', v.whyNot ? t('Why not the others: ', 'سبب عدم اختيار الآخرين: ') + plain(v.whyNot) : '', v.disagree ? t('Disagreements and resolution: ', 'الخلافات وحلها: ') + plain(v.disagree) : '', t('References: ', 'المراجع: ') + (v.refs ? opt(REFS, v.refs, l) : t('not recorded', 'غير مسجلة')), v.offer ? t('Offer: ', 'العرض: ') + plain(v.offer) : '', v.startDate ? t('Proposed start: ', 'البدء المقترح: ') + D(v.startDate, l) : '', t('Salary band: ', 'شريحة الراتب: ') + (v.bandMin || '?') + '–' + (v.bandMax || '?') + ' EGP'].filter(Boolean).join('\n')));
      o.push(tableLines([[t('Sign-off', 'التوقيع'), t('Name', 'الاسم'), t('Date', 'التاريخ')], [t('HR', 'الموارد البشرية'), '', ''], [t('Hiring manager', 'المدير المباشر'), '', '']]));
      o.push(t('Age, gender, marital status and religion played no part in this record. The final decision stays with the hiring manager and HR.', 'لم يكن للسن أو النوع أو الحالة الاجتماعية أو الدين أي دور في هذا المحضر. والقرار النهائي للمدير المباشر والموارد البشرية.'));
      return o.join('\n\n');
    },
    validate: function (v, l) {
      var t = B(l), e = rowErrs(v.cands, 'cands', 'ref', ['total', 'strengths', 'concerns', 'risk', 'salary'], t('Enter a candidate code.', 'أدخل رمز المرشح.')).concat(numRange(v.cands, 'cands', 'total', 0, 5, t('Enter a total from 0 to 5.', 'أدخل مجموعًا من 0 إلى 5.'))), w = [];
      var a = num(v.bandMin), b = num(v.bandMax); if (isFinite(a) && isFinite(b) && a > b) e.push({ key: 'bandMax', msg: t('The maximum must not be below the minimum.', 'يجب ألا يقل الحد الأقصى عن الأدنى.') });
      if (v.chosen && !nonEmpty(v.cands, 'ref').some(function (c) { return PH.norm(c.ref) === PH.norm(v.chosen); })) e.push({ key: 'chosen', msg: t('This code is not in the finalists list.', 'هذا الرمز غير موجود في قائمة المرشحين.') });
      if (!e.length) { var r = PH.calc.candRank(v.cands, v.bandMin, v.bandMax); r.list.forEach(function (x) { if (x.outside) w.push(t(x.row.ref + ' expects a salary outside the band.', x.row.ref + ' يتوقع راتبًا خارج الشريحة.')); }); if (v.chosen && v.refs !== 'done') w.push(t('Reference checks are not marked done.', 'فحص المراجع غير مكتمل.')); }
      return { errors: e, warnings: w };
    }
  };
  PH.calc.candRank = function (rows, bmin, bmax) {
    var a = num(bmin), b = num(bmax), list = [], tot = [];
    nonEmpty(rows, 'ref').forEach(function (r) { var tt = num(r.total), s = num(r.salary); list.push({ row: r, total: isFinite(tt) ? tt : null, outside: isFinite(s) && isFinite(a) && isFinite(b) ? (s < a || s > b) : null }); if (isFinite(tt)) tot.push(tt); });
    list.forEach(function (x) { x.rank = x.total == null ? null : 1 + list.filter(function (y) { return y.total != null && y.total > x.total; }).length; });
    list.sort(function (p, q) { return (p.rank == null ? 99 : p.rank) - (q.rank == null ? 99 : q.rank); });
    return { list: list, ties: tot.length !== new Set(tot).size };
  };

  // ---------- Communications (05) and performance reviews (07) ----------
  function westernDigits(s) { return String(s || '').replace(/[٠-٩]/g, function (d) { return String(d.charCodeAt(0) - 0x660); }); }
  PH.calc.words = function (text) { return String(text || '').split(/\s+/).filter(function (w) { return /[\p{L}\p{N}]/u.test(w); }).length; };
  PH.calc.privacy = function (text) {
    var s = westernDigits(text), out = [];
    if (/\b\d{14}\b/.test(s.replace(/[\s-]/g, ' '))) out.push('id');
    if (/[^\s@]+@[^\s@]+\.[^\s@]+/.test(s)) out.push('email');
    if (/\b01[0125]\d{8}\b/.test(s)) out.push('phone');
    return out;
  };
  PH.calc.health = function (text) { return /\b(sick|illness|ill health|depress|anxiety|diagnos|cancer|pregnan|medical condition)/i.test(String(text || '')) || /مرض|مريض|اكتئاب|حامل|تشخيص|قلق نفسي/.test(String(text || '')); };
  PH.calc.recency = function (items, start, end) {
    var s = dparse(start), e = dparse(end); if (!isFinite(s) || !isFinite(e) || e <= s) return null;
    var weeks = (e - s) / (7 * 864e5), d = (items || []).map(function (r) { return dparse(r.date); }).filter(function (x) { return isFinite(x) && x >= s && x <= e; });
    if (d.length < 3 || weeks <= 8) return null;
    var last = d.filter(function (x) { return x >= e - 56 * 864e5; }).length, share = last / d.length, expected = 8 / weeks;
    return { total: d.length, last: last, share: r2(share), expected: r2(expected), flagged: share > 2 * expected };
  };
  function privWarn(t, texts) {
    var f = PH.calc.privacy(texts.join(' ')), w = [];
    if (f.length) w.push(t('This text looks like it contains ' + f.map(function (k) { return { id: 'a national ID number', email: 'an email address', phone: 'a phone number' }[k]; }).join(', ') + '. Remove private details about individuals.', 'يبدو أن النص يحتوي على ' + f.map(function (k) { return { id: 'رقم قومي', email: 'بريد إلكتروني', phone: 'رقم هاتف' }[k]; }).join('، ') + '. احذف التفاصيل الخاصة بالأفراد.'));
    return w;
  }
  function period(v, l) { return v.periodStart || v.periodEnd ? D(v.periodStart, l) + (v.periodEnd ? ' – ' + D(v.periodEnd, l) : '') : ''; }
  function periodErr(t, v) { var s = dparse(v.periodStart), e = dparse(v.periodEnd); return isFinite(s) && isFinite(e) && e <= s ? [{ key: 'periodEnd', msg: t('The end date must be after the start date.', 'يجب أن يكون تاريخ النهاية بعد تاريخ البدء.') }] : []; }
  var YN = [{ v: 'yes', l: ['Yes', 'نعم'] }, { v: 'no', l: ['No', 'لا'] }];
  var ANN = [{ v: 'joiner', l: ['New joiner', 'موظف جديد'] }, { v: 'promotion', l: ['Promotion', 'ترقية'] }, { v: 'policy', l: ['New policy', 'سياسة جديدة'] }, { v: 'office', l: ['Office notice', 'إشعار المكتب'] }, { v: 'holiday', l: ['Holiday schedule', 'جدول الإجازات'] }];

  // --- 05-1 Announcement ---
  CUR['05-1'] = {
    qualifier: function (v) { return opt(ANN, v.type, 'en'); }, hasCalc: true,
    fields: [
      F('type', 'Type of announcement', 'نوع الإعلان', { type: 'select', required: true, options: ANN }),
      F('subject', 'Subject line (clear and specific)', 'سطر الموضوع (واضح ومحدد)', { required: true, max: 120, example: ['Office closed for Revolution Day on 23 July', 'المكتب مغلق بمناسبة عيد ثورة يوليو'] }),
      F('summary', 'One-sentence summary', 'ملخص في جملة واحدة', { required: true, max: 220, example: ['The office is closed on Thursday 23 July and reopens on Sunday.', 'المكتب مغلق الخميس 23 يوليو ويعود للعمل الأحد.'] }),
      F('happening', 'What is happening', 'ما الذي يحدث', { type: 'textarea', required: true, max: 500, example: ['The office is closed on Thursday 23 July for Revolution Day.', 'المكتب مغلق الخميس 23 يوليو بمناسبة عيد ثورة يوليو.'] }), F('meaning', 'What it means for you', 'ماذا يعني لك', { type: 'textarea', max: 500 }),
      F('action', 'What you need to do', 'ما المطلوب منك', { type: 'textarea', max: 400 }), dateF('actionDate', 'By when', 'حتى متى', false),
      F('contact', 'Who to ask (role and contact)', 'لمن توجه الأسئلة (الدور وبيانات الاتصال)', { max: 160, example: ['HR team, hr@example.com', 'فريق الموارد البشرية، hr@example.com'] })
    ],
    example: { type: 'holiday' },
    slotLabels: [['Type', 'النوع'], ['Facts', 'الوقائع']],
    slots: function (v, l) { return [opt(ANN, v.type, l), [v.summary, v.happening, v.meaning, v.action ? (v.action + (v.actionDate ? ' (' + D(v.actionDate, l) + ')' : '')) : '', v.contact].filter(Boolean).join('\n')]; },
    live: function (v, l) { var t = B(l), n = PH.calc.words([v.summary, v.happening, v.meaning, v.action, v.contact].join(' ')); return n ? t(n + ' of 150 words', n + ' من 150 كلمة') + (n > 150 ? ' ⚠' : ' ✓') : ''; },
    doc: function (v, l) {
      var t = B(l), o = [];
      o.push('# ' + t('Announcement', 'إعلان') + ' — ' + opt(ANN, v.type, l));
      o.push('## ' + t('Subject', 'الموضوع'), plain(v.subject), '## ' + t('Summary', 'الملخص'), plain(v.summary));
      if (v.happening) o.push('## ' + t('What is happening', 'ما الذي يحدث'), plain(v.happening));
      if (v.meaning) o.push('## ' + t('What it means for you', 'ماذا يعني لك'), plain(v.meaning));
      if (v.action || v.actionDate) o.push('## ' + t('What to do, by when', 'ما المطلوب ومتى'), [plain(v.action), v.actionDate ? t('By: ', 'حتى: ') + D(v.actionDate, l) : ''].filter(Boolean).join('\n\n'));
      if (v.contact) o.push('## ' + t('Questions', 'الأسئلة'), plain(v.contact));
      o.push('## ' + t('Staff WhatsApp version (2 lines)', 'نسخة مجموعة الواتساب (سطران)'), bullets([plain(v.subject), plain(v.summary) + (v.action && v.actionDate ? ' ' + t('Please act by ', 'يرجى التنفيذ قبل ') + D(v.actionDate, l) + '.' : '')].join('\n')));
      o.push(t('Check that nothing here reveals private information about an individual.', 'تأكد أنه لا يوجد هنا ما يكشف معلومات خاصة عن أي فرد.'));
      return o.join('\n\n');
    },
    validate: function (v, l) { var t = B(l), w = privWarn(t, [v.subject, v.summary, v.happening, v.meaning, v.action]), n = PH.calc.words([v.summary, v.happening, v.meaning, v.action, v.contact].join(' ')); if (n > 150) w.push(t('The text is ' + n + ' words. Keep it under 150.', 'النص ' + n + ' كلمة والمستهدف أقل من 150.')); return { errors: [], warnings: w }; }
  };

  // --- 05-2 Change communication plan ---
  CUR['05-2'] = {
    qualifier: function (v) { return v.change; }, hasCalc: true,
    fields: [
      F('change', 'The change', 'التغيير', { required: true, max: 200, example: ['Move all customer follow-ups into Odoo CRM', 'نقل كل متابعات العملاء إلى أودو CRM'] }),
      dateF('launchDate', 'Launch date', 'تاريخ الإطلاق', true, '2027-02-01'),
      F('audience', 'Who is affected', 'من المتأثرون', { required: true, max: 200, example: ['Sales and account management', 'المبيعات وإدارة الحسابات'] }),
      F('concerns', 'Likely concerns', 'المخاوف المتوقعة', { type: 'textarea', max: 600 }),
      F('msgs', 'Message sequence (date = launch + offset)', 'تسلسل الرسائل (التاريخ = الإطلاق + الإزاحة)', { type: 'rows', required: true, minRows: 1, maxRows: 8, columns: [
        { key: 'name', label: ['Message', 'الرسالة'], type: 'text', max: 80 }, { key: 'offset', label: ['Offset (days)', 'الإزاحة (أيام)'], type: 'number', min: -90, max: 365 }, { key: 'sender', label: ['Sender', 'المرسل'], type: 'text', max: 60 }, { key: 'channel', label: ['Channel', 'القناة'], type: 'text', max: 40 }, { key: 'text', label: ['Message text', 'نص الرسالة'], type: 'text', max: 800 }] }),
      F('faq', 'FAQ (aim for 8, including the awkward ones)', 'الأسئلة الشائعة (المستهدف 8 بما فيها الصعبة)', { type: 'rows', minRows: 1, maxRows: 12, columns: [{ key: 'q', label: ['Question', 'السؤال'], type: 'text', max: 200 }, { key: 'a', label: ['Answer', 'الإجابة'], type: 'text', max: 400 }] })
    ],
    defaults: { msgs: [{ name: ['Managers briefed (talking points)', 'إحاطة المديرين (نقاط الحديث)'], offset: '-3', sender: ['HR', 'الموارد البشرية'], channel: ['Meeting', 'اجتماع'] }, { name: ['Announcement: why, what changes, what does not', 'الإعلان: لماذا وما الذي يتغير وما الذي لا يتغير'], offset: '0', sender: ['Management', 'الإدارة'], channel: ['Email', 'بريد إلكتروني'] }, { name: ['Reminder: training and support', 'تذكير: التدريب والدعم'], offset: '7', sender: ['HR', 'الموارد البشرية'], channel: ['Email', 'بريد إلكتروني'] }, { name: ['Feedback request', 'طلب الملاحظات'], offset: '30', sender: ['HR', 'الموارد البشرية'], channel: ['Survey', 'استبيان'] }] },
    slotLabels: [['The change', 'التغيير'], ['Who is affected', 'المتأثرون'], ['Likely concerns', 'المخاوف المتوقعة']],
    slots: function (v, l) { return [v.change ? v.change + (v.launchDate ? ' (' + D(v.launchDate, l) + ')' : '') : '', v.audience, v.concerns]; },
    live: function (v, l) { var t = B(l), n = nonEmpty(v.faq, 'q').length; return t(n + ' of 8 FAQ entries', n + ' من 8 أسئلة شائعة'); },
    doc: function (v, l) {
      var t = B(l), o = [], ms = nonEmpty(v.msgs, 'name').sort(function (a, b) { return (num(a.offset) || 0) - (num(b.offset) || 0); });
      o.push('# ' + t('Change communication plan', 'خطة الاتصال بشأن التغيير') + ' — ' + plain(v.change));
      o.push(tableLines([[t('Item', 'البند'), t('Detail', 'التفاصيل')], [t('Launch date', 'تاريخ الإطلاق'), D(v.launchDate, l)], [t('Who is affected', 'المتأثرون'), v.audience || ''], [t('Likely concerns', 'المخاوف المتوقعة'), v.concerns || '']].filter(function (r, i) { return i === 0 || r[1]; })));
      var tb = [[t('Message', 'الرسالة'), t('When', 'متى'), t('Date', 'التاريخ'), t('Sender', 'المرسل'), t('Channel', 'القناة')]];
      ms.forEach(function (m) { var o2 = num(m.offset); tb.push([m.name, isFinite(o2) ? 'T' + (o2 >= 0 ? '+' : '') + o2 : '', D(addDays(v.launchDate, o2), l), m.sender, m.channel]); });
      o.push('## ' + t('Sequence', 'التسلسل'), tableLines(tb));
      ms.forEach(function (m, i) { o.push('## ' + (i + 1) + '. ' + plain(m.name), m.text ? plain(m.text) : t('[Write this message]', '[اكتب هذه الرسالة]')); });
      var q = nonEmpty(v.faq, 'q'); if (q.length) o.push('## ' + t('FAQ', 'الأسئلة الشائعة'), tableLines([[t('Question', 'السؤال'), t('Answer', 'الإجابة')]].concat(q.map(function (r) { return [r.q, r.a]; }))));
      return o.join('\n\n');
    },
    validate: function (v, l) {
      var t = B(l), e = rowErrs(v.msgs, 'msgs', 'name', ['offset', 'sender', 'channel', 'text'], t('Name the message.', 'اذكر الرسالة.')).concat(numRange(v.msgs, 'msgs', 'offset', -90, 365, t('Enter days from -90 to 365.', 'أدخل أيامًا من -90 إلى 365.')), rowErrs(v.faq, 'faq', 'q', ['a'], t('Write the question.', 'اكتب السؤال.'))), w = privWarn(t, nonEmpty(v.msgs, 'name').map(function (m) { return m.text; }));
      var n = nonEmpty(v.faq, 'q').length; if (!e.length && n < 8) w.push(t('The FAQ has ' + n + ' entries. Aim for 8, including the awkward questions.', 'الأسئلة الشائعة ' + n + ' والمستهدف 8 بما فيها الأسئلة الصعبة.'));
      return { errors: e, warnings: w };
    }
  };

  // --- 05-3 Team update ---
  CUR['05-3'] = {
    qualifier: function (v) { return v.team; }, hasCalc: true,
    fields: [
      F('team', 'Team', 'الفريق', { required: true, max: 80, example: ['Tendering', 'المناقصات'] }), F('period', 'Week or month', 'الأسبوع أو الشهر', { required: true, max: 40, example: ['Week 12', 'الأسبوع 12'] }),
      F('headlines', 'Three headline lines (one per line)', 'ثلاثة أسطر رئيسية (سطر لكل بند)', { type: 'textarea', required: true, max: 400, example: ['Six offers submitted this week\nTwo new RFQs from existing clients\nCRM follow-ups now logged daily', 'تم تقديم ستة عروض هذا الأسبوع\nطلبان جديدان من عملاء حاليين\nمتابعات العملاء تُسجَّل يوميًا'] }),
      F('metrics', 'Numbers', 'الأرقام', { type: 'rows', minRows: 1, maxRows: 8, columns: [{ key: 'label', label: ['What was counted', 'ما الذي عُدّ'], type: 'text', max: 80 }, { key: 'total', label: ['Total', 'الإجمالي'], type: 'number', min: 0, max: 1e6 }, { key: 'good', label: ['Of which on time / successful', 'منها في الموعد / الناجح'], type: 'number', min: 0, max: 1e6 }] }),
      F('went', 'What went well', 'ما سار جيدًا', { type: 'textarea', max: 500 }),
      F('attn', 'What needs attention', 'ما يحتاج انتباهًا', { type: 'rows', minRows: 1, maxRows: 6, columns: [{ key: 'item', label: ['Issue', 'المشكلة'], type: 'text', max: 160 }, { key: 'owner', label: ['Owner of the fix', 'مسؤول الحل'], type: 'text', max: 60 }] }),
      F('next', 'Next two weeks', 'الأسبوعان القادمان', { type: 'textarea', max: 500 }), F('thanks', 'Thank you', 'شكرًا', { type: 'textarea', max: 300 })
    ],
    example: { metrics: [{ label: ['offers submitted', 'عروض مقدمة'], total: '6', good: '4' }], attn: [{ item: ['Two offers late because specs arrived late', 'عرضان تأخرا لتأخر المواصفات'], owner: ['Tendering Manager', 'مدير المناقصات'] }] },
    slotLabels: [['Team', 'الفريق'], ['Notes', 'الملاحظات']],
    slots: function (v, l) { return [v.team, [v.headlines, v.went, nonEmpty(v.attn, 'item').map(function (a) { return a.item + ' (' + (a.owner || '?') + ')'; }).join('; '), v.next].filter(Boolean).join('\n')]; },
    live: function (v, l) { var t = B(l), n = PH.calc.words(teamText(v, l)); return n ? t(n + ' of 200 words', n + ' من 200 كلمة') + (n > 200 ? ' ⚠' : ' ✓') : ''; },
    doc: function (v, l) {
      var t = B(l), o = [], m = nonEmpty(v.metrics, 'label');
      o.push('# ' + t('Team update', 'تحديث الفريق') + ' — ' + plain(v.team) + ' · ' + plain(v.period));
      o.push('## ' + t('Headlines', 'العناوين'), bullets(v.headlines));
      if (m.length) o.push(bullets(m.map(function (r) { return metricLine(r, l); }).join('\n')));
      if (v.went) o.push('## ' + t('What went well', 'ما سار جيدًا'), plain(v.went));
      var a = nonEmpty(v.attn, 'item'); if (a.length) o.push('## ' + t('What needs attention', 'ما يحتاج انتباهًا'), bullets(a.map(function (r) { return r.item + ' — ' + t('owner: ', 'المسؤول: ') + (r.owner || t('[add owner]', '[أضف المسؤول]')); }).join('\n')));
      if (v.next) o.push('## ' + t('Next two weeks', 'الأسبوعان القادمان'), plain(v.next));
      if (v.thanks) o.push('## ' + t('Thank you', 'شكرًا'), plain(v.thanks));
      return o.join('\n\n');
    },
    validate: function (v, l) {
      var t = B(l), e = rowErrs(v.metrics, 'metrics', 'label', ['total', 'good'], t('Say what was counted.', 'اذكر ما الذي عُدّ.')).concat(rowErrs(v.attn, 'attn', 'item', ['owner'], t('Describe the issue.', 'صِف المشكلة.')), numRange(v.metrics, 'metrics', 'total', 0, 1e6, t('Enter 0 or more.', 'أدخل 0 أو أكثر.')), numRange(v.metrics, 'metrics', 'good', 0, 1e6, t('Enter 0 or more.', 'أدخل 0 أو أكثر.'))), w = [];
      (v.metrics || []).forEach(function (r, i) { var a = num(r.total), b = num(r.good); if (isFinite(a) && isFinite(b) && b > a) e.push({ key: 'metrics', row: i, col: 'good', msg: t('This cannot be more than the total.', 'لا يمكن أن يزيد عن الإجمالي.') }); });
      (v.attn || []).forEach(function (r, i) { if (r.item && !r.owner) e.push({ key: 'attn', row: i, col: 'owner', msg: t('Say who owns the fix.', 'اذكر من يتولى الحل.') }); });
      var n = PH.calc.words(teamText(v, l)); if (!e.length && n > 200) w.push(t('The update is ' + n + ' words. Keep it under 200.', 'التحديث ' + n + ' كلمة والمستهدف أقل من 200.'));
      return { errors: e, warnings: w.concat(privWarn(t, [v.headlines, v.went, v.next])) };
    }
  };
  function metricLine(r, l) { var a = num(r.total), b = num(r.good), t = B(l); return isFinite(a) ? a + ' ' + r.label + (isFinite(b) ? ', ' + b + t(' on time', ' في الموعد') + (a > 0 ? ' (' + Math.round(b / a * 100) + '%)' : '') : '') : r.label; }
  function teamText(v, l) { return [v.headlines, v.went, nonEmpty(v.attn, 'item').map(function (a) { return a.item + ' ' + a.owner; }).join(' '), v.next, v.thanks, nonEmpty(v.metrics, 'label').map(function (r) { return metricLine(r, l); }).join(' ')].join(' '); }

  // --- 05-4 Wellbeing message ---
  CUR['05-4'] = {
    qualifier: function (v) { return v.audience; }, hasCalc: true,
    fields: [
      F('sender', 'Sender (role)', 'المرسل (الدور)', { required: true, max: 80, example: ['Managing Director', 'العضو المنتدب'] }), F('audience', 'Audience', 'الجمهور', { required: true, max: 80, example: ['All staff', 'كل الموظفين'] }),
      F('situation', 'Situation', 'الموقف', { required: true, max: 160, example: ['Tender deadline season', 'موسم مواعيد المناقصات'] }),
      F('why', 'Why now (one sentence)', 'لماذا الآن (جملة واحدة)', { type: 'textarea', max: 250 }),
      F('companyAction', 'One concrete thing the company is doing', 'إجراء واحد ملموس تقوم به الشركة', { type: 'textarea', required: true, max: 300, example: ['A protected lunch break from 1 to 2 pm during the deadline weeks.', 'استراحة غداء محمية من 1 إلى 2 ظهرًا خلال أسابيع المواعيد.'] }),
      F('approved', 'Has management approved that action?', 'هل اعتمدت الإدارة هذا الإجراء؟', { type: 'select', required: true, options: YN }),
      F('youCan', 'One thing employees can do', 'أمر واحد يمكن للموظفين فعله', { type: 'textarea', max: 250 }), F('contact', 'Who they can speak to confidentially', 'من يمكنهم التحدث إليه بسرية', { required: true, max: 160, example: ['HR Manager', 'مدير الموارد البشرية'] }),
      F('thanks', 'Thank you line', 'عبارة الشكر', { max: 160 })
    ],
    example: { approved: 'yes' },
    slotLabels: [['Sender', 'المرسل'], ['Audience', 'الجمهور'], ['Situation', 'الموقف']], slots: function (v) { return [v.sender, v.audience, v.situation]; },
    live: function (v, l) { var t = B(l), n = PH.calc.words(wbText(v)); return n ? t(n + ' of 120 words', n + ' من 120 كلمة') + (n > 120 ? ' ⚠' : ' ✓') : ''; },
    doc: function (v, l) {
      var t = B(l), o = [];
      o.push('# ' + t('Wellbeing message', 'رسالة رفاهية'));
      o.push(t('From: ', 'من: ') + plain(v.sender) + ' · ' + t('To: ', 'إلى: ') + plain(v.audience));
      if (v.why) o.push('## ' + t('Why now', 'لماذا الآن'), plain(v.why));
      if (v.companyAction) o.push('## ' + t('What the company is doing', 'ما تقوم به الشركة'), plain(v.companyAction));
      if (v.youCan) o.push('## ' + t('What you can do', 'ما يمكنك فعله'), plain(v.youCan));
      if (v.contact) o.push('## ' + t('Who to talk to, confidentially', 'مع من تتحدث بسرية'), plain(v.contact));
      if (v.thanks) o.push('## ' + t('Thank you', 'شكرًا'), plain(v.thanks));
      return o.join('\n\n');
    },
    validate: function (v, l) {
      var t = B(l), e = [], w = [], n = PH.calc.words(wbText(v));
      if (v.approved === 'no') e.push({ key: 'approved', msg: t('Do not promise actions management has not approved. Get approval first.', 'لا تَعِد بإجراءات لم تعتمدها الإدارة. احصل على الاعتماد أولًا.') });
      if (PH.calc.health(wbText(v) + ' ' + (v.situation || ''))) e.push({ key: 'why', msg: t('Do not mention or guess anyone\'s health or personal circumstances.', 'لا تذكر أو تخمّن الحالة الصحية أو الظروف الشخصية لأي شخص.') });
      if (n > 120) w.push(t('The message is ' + n + ' words. Keep it under 120.', 'الرسالة ' + n + ' كلمة والمستهدف أقل من 120.'));
      return { errors: e, warnings: w };
    }
  };
  function wbText(v) { return [v.why, v.companyAction, v.youCan, v.contact, v.thanks].join(' '); }

  // --- 07-1 Review form ---
  var RATE = [{ v: 'ni', l: ['Needs improvement', 'يحتاج إلى تحسين'] }, { v: 'meets', l: ['Meets expectations', 'يلبي التوقعات'] }, { v: 'exceeds', l: ['Exceeds expectations', 'يفوق التوقعات'] }];
  CUR['07-1'] = {
    qualifier: function (v) { return v.role; }, hasCalc: true,
    fields: [
      F('role', 'Role', 'الوظيفة', { required: true, max: 80, shared: true, example: ['Tendering Engineer', 'مهندس مناقصات'] }), F('ref', 'Employee reference (a code, not a name)', 'مرجع الموظف (رمز وليس اسمًا)', { max: 40 }), F('reviewer', 'Reviewer (role)', 'المراجع (الدور)', { max: 80 }),
      dateF('periodStart', 'Review period starts', 'بداية فترة التقييم', true, '2026-01-01'), dateF('periodEnd', 'Review period ends', 'نهاية فترة التقييم', true, '2026-12-31'),
      F('goals', 'Goals and results', 'الأهداف والنتائج', { type: 'rows', required: true, minRows: 1, maxRows: 8, columns: [{ key: 'goal', label: ['Goal', 'الهدف'], type: 'text', max: 160 }, { key: 'result', label: ['Result', 'النتيجة'], type: 'text', max: 160 }, { key: 'evidence', label: ['Evidence', 'الدليل'], type: 'text', max: 200 }] }),
      F('behaviours', 'Core behaviours (every rating needs an example)', 'السلوكيات الأساسية (كل تقدير يحتاج مثالًا)', { type: 'rows', required: true, minRows: 1, maxRows: 8, columns: [{ key: 'name', label: ['Behaviour', 'السلوك'], type: 'text', max: 60 }, { key: 'rating', label: ['Rating', 'التقدير'], type: 'select', options: RATE }, { key: 'example', label: ['Example', 'مثال'], type: 'text', max: 300 }] }),
      F('log', 'Evidence log across the year (date and note)', 'سجل الأدلة على مدار العام (التاريخ والملاحظة)', { type: 'rows', minRows: 1, maxRows: 40, columns: [{ key: 'date', label: ['Date', 'التاريخ'], type: 'date' }, { key: 'note', label: ['Note', 'الملاحظة'], type: 'text', max: 200 }] }),
      F('strengths', 'Strengths', 'نقاط القوة', { type: 'textarea', max: 600 }), F('dev', 'Development areas', 'مجالات التطوير', { type: 'textarea', max: 600 }),
      F('self', 'Employee self-review', 'التقييم الذاتي للموظف', { type: 'textarea', max: 800 }), F('mgr', 'Manager comments', 'تعليقات المدير', { type: 'textarea', max: 800 }),
      F('overall', 'Overall rating (your decision)', 'التقدير العام (قرارك)', { type: 'select', options: RATE }), F('actions', 'Agreed actions and dates', 'الإجراءات المتفق عليها والتواريخ', { type: 'textarea', max: 600 })
    ],
    example: { goals: [{ goal: ['Submit offers on time', 'تقديم العروض في موعدها'], result: ['92% on time', '92٪ في الموعد'], evidence: ['Odoo CRM report', 'تقرير أودو CRM'] }],
      behaviours: [{ name: ['Ownership', 'تحمّل المسؤولية'], rating: 'meets', example: ['Chased missing specs without being asked on the Cairo tender', 'تابع المواصفات الناقصة دون طلب في مناقصة القاهرة'] }, { name: ['Quality', 'الجودة'] }, { name: ['Collaboration', 'التعاون'] }, { name: ['Communication', 'التواصل'] }, { name: ['Compliance', 'الالتزام'] }],
      log: [{ date: '2026-02-10', note: ['Offer accepted by client', 'قبول العميل للعرض'] }, { date: '2026-06-15', note: ['Fixed a pricing error before submission', 'صحّح خطأ تسعير قبل التقديم'] }, { date: '2026-10-05', note: ['Trained a new colleague on the CRM', 'درّب زميلًا جديدًا على النظام'] }] },
    defaults: { behaviours: [{ name: ['Ownership', 'تحمّل المسؤولية'] }, { name: ['Quality', 'الجودة'] }, { name: ['Collaboration', 'التعاون'] }, { name: ['Communication', 'التواصل'] }, { name: ['Compliance', 'الالتزام'] }] },
    slotLabels: [['Role', 'الوظيفة'], ['Period', 'الفترة'], ['Goals', 'الأهداف']],
    slots: function (v, l) { return [v.role, period(v, l), nonEmpty(v.goals, 'goal').map(function (g) { return '- ' + g.goal; }).join('\n')]; },
    live: function (v, l) { var t = B(l), r = PH.calc.recency(v.log, v.periodStart, v.periodEnd); return r ? (r.flagged ? t('Recency check: ' + r.last + ' of ' + r.total + ' evidence items fall in the last 8 weeks', 'فحص الحداثة: ' + r.last + ' من ' + r.total + ' دليلًا في آخر 8 أسابيع') + ' ⚠' : t('Recency check: evidence is spread across the year ✓', 'فحص الحداثة: الأدلة موزعة على مدار العام ✓')) : ''; },
    doc: function (v, l) {
      var t = B(l), o = [], r = PH.calc.recency(v.log, v.periodStart, v.periodEnd);
      o.push('# ' + t('Performance review', 'تقييم الأداء') + ' — ' + plain(v.role));
      o.push(tableLines([[t('Item', 'البند'), t('Detail', 'التفاصيل')], [t('Employee reference', 'مرجع الموظف'), v.ref || ''], [t('Reviewer', 'المراجع'), v.reviewer || ''], [t('Period', 'الفترة'), period(v, l)]].filter(function (x, i) { return i === 0 || x[1]; })));
      var g = nonEmpty(v.goals, 'goal'); o.push('## 1. ' + t('Goals and results', 'الأهداف والنتائج'), g.length ? tableLines([[t('Goal', 'الهدف'), t('Result', 'النتيجة'), t('Evidence', 'الدليل')]].concat(g.map(function (x) { return [x.goal, x.result, x.evidence]; }))) : t('[Add goals]', '[أضف الأهداف]'));
      var b = nonEmpty(v.behaviours, 'name'); o.push('## 2. ' + t('Core behaviours', 'السلوكيات الأساسية'), b.length ? tableLines([[t('Behaviour', 'السلوك'), t('Rating', 'التقدير'), t('Example', 'مثال')]].concat(b.map(function (x) { return [x.name, x.rating ? opt(RATE, x.rating, l) : '', x.example]; }))) : t('[Add behaviours]', '[أضف السلوكيات]'));
      o.push('## 3. ' + t('Strengths', 'نقاط القوة'), v.strengths ? plain(v.strengths) : t('[Complete this section]', '[أكمل هذا القسم]'), '## 4. ' + t('Development areas', 'مجالات التطوير'), v.dev ? plain(v.dev) : t('[Complete this section]', '[أكمل هذا القسم]'));
      o.push('## 5. ' + t('Employee self-review', 'التقييم الذاتي'), v.self ? plain(v.self) : t('[Employee to complete]', '[يكمله الموظف]'), '## 6. ' + t('Manager comments', 'تعليقات المدير'), v.mgr ? plain(v.mgr) : t('[Complete this section]', '[أكمل هذا القسم]'));
      o.push('## 7. ' + t('Overall rating', 'التقدير العام'), v.overall ? opt(RATE, v.overall, l) : t('[Manager to decide]', '[يقرره المدير]'), '## 8. ' + t('Agreed actions and dates', 'الإجراءات المتفق عليها'), v.actions ? plain(v.actions) : t('[Complete this section]', '[أكمل هذا القسم]'));
      if (r) o.push(r.flagged ? t('Recency check: ' + r.last + ' of ' + r.total + ' evidence items (' + Math.round(r.share * 100) + '%) are from the last 8 weeks. Look for evidence from earlier in the year before finalising.', 'فحص الحداثة: ' + r.last + ' من ' + r.total + ' دليلًا (' + Math.round(r.share * 100) + '٪) من آخر 8 أسابيع. ابحث عن أدلة من بداية العام قبل الاعتماد.') : t('Recency check passed: evidence is spread across the year.', 'اجتاز فحص الحداثة: الأدلة موزعة على مدار العام.'));
      o.push(tableLines([[t('Signature', 'التوقيع'), t('Name', 'الاسم'), t('Date', 'التاريخ')], [t('Employee', 'الموظف'), '', ''], [t('Manager', 'المدير'), '', ''], [t('HR', 'الموارد البشرية'), '', '']]));
      return o.join('\n\n');
    },
    validate: function (v, l) {
      var t = B(l), e = periodErr(t, v).concat(rowErrs(v.goals, 'goals', 'goal', ['result', 'evidence'], t('Describe the goal.', 'صِف الهدف.')), rowErrs(v.log, 'log', 'date', ['note'], t('Enter the date.', 'أدخل التاريخ.'))), w = [];
      (v.behaviours || []).forEach(function (r, i) { if (r.name && r.rating && !String(r.example || '').trim()) e.push({ key: 'behaviours', row: i, col: 'example', msg: t('Every rating needs at least one example.', 'كل تقدير يحتاج مثالًا واحدًا على الأقل.') }); });
      var rc = PH.calc.recency(v.log, v.periodStart, v.periodEnd); if (!e.length && rc && rc.flagged) w.push(t('Recency bias check: ' + rc.last + ' of ' + rc.total + ' evidence items are from the last 8 weeks.', 'فحص انحياز الحداثة: ' + rc.last + ' من ' + rc.total + ' دليلًا من آخر 8 أسابيع.'));
      return { errors: e, warnings: w };
    }
  };

  // --- 07-2 Goal setting ---
  var KINDS = [{ v: 'result', l: ['Result goal', 'هدف نتائج'] }, { v: 'dev', l: ['Development goal', 'هدف تطويري'] }];
  CUR['07-2'] = {
    qualifier: function (v) { return v.role; }, hasCalc: true,
    fields: [
      F('role', 'Role', 'الوظيفة', { required: true, max: 80, shared: true, example: ['Tendering Engineer', 'مهندس مناقصات'] }), dateF('periodStart', 'Period starts', 'بداية الفترة', true, '2027-01-01'), dateF('periodEnd', 'Period ends', 'نهاية الفترة', true, '2027-12-31'),
      F('priorities', 'Team and company priorities', 'أولويات الفريق والشركة', { type: 'textarea', required: true, max: 800, example: ['Win more tenders and keep offers accurate', 'زيادة الفوز بالمناقصات والحفاظ على دقة العروض'] }), F('resp', 'Current responsibilities', 'المسؤوليات الحالية', { type: 'textarea', required: true, max: 800, example: ['Prepare technical and commercial offers', 'إعداد العروض الفنية والتجارية'] }),
      F('goals', 'Goals (aim for 3 to 5)', 'الأهداف (المستهدف من 3 إلى 5)', { type: 'rows', required: true, minRows: 1, maxRows: 6, columns: [
        { key: 'kind', label: ['Type', 'النوع'], type: 'select', options: KINDS }, { key: 'outcome', label: ['Outcome', 'النتيجة'], type: 'text', max: 160 }, { key: 'measure', label: ['Measure', 'المقياس'], type: 'text', max: 120 }, { key: 'target', label: ['Target', 'المستهدف'], type: 'text', max: 60 },
        { key: 'deadline', label: ['Deadline', 'الموعد النهائي'], type: 'date' }, { key: 'source', label: ['Data source (an existing system)', 'مصدر البيانات (نظام قائم)'], type: 'text', max: 100 }, { key: 'why', label: ['Why it matters to the team', 'أهميته للفريق'], type: 'text', max: 200 },
        { key: 'control', label: ['Within the person\'s control?', 'ضمن سيطرة الشخص؟'], type: 'select', options: YN }, { key: 'gaming', label: ['How it could be gamed', 'كيف يمكن التلاعب به'], type: 'text', max: 160 }] }),
      F('light90', 'Lighter version for the first 90 days (if the person is new)', 'نسخة أخف لأول 90 يومًا (إذا كان الشخص جديدًا)', { type: 'textarea', max: 600 })
    ],
    example: { goals: [{ kind: 'result', outcome: ['Submit offers on time', 'تقديم العروض في موعدها'], measure: ['On-time submission rate', 'نسبة التقديم في الموعد'], target: '90%', deadline: '2027-12-31', source: 'Odoo CRM', why: ['Late offers lose bids', 'العروض المتأخرة تخسر المناقصات'], control: 'yes', gaming: ['Submitting incomplete offers to hit the date', 'تقديم عروض ناقصة لتحقيق الموعد'] }, { kind: 'result', outcome: ['Keep offers accurate', 'دقة العروض'], measure: ['Offers needing correction', 'العروض التي احتاجت تصحيحًا'], target: '<5%', deadline: '2027-12-31', source: 'Odoo CRM', why: ['Errors damage trust', 'الأخطاء تضر بالثقة'], control: 'yes', gaming: ['Not logging corrections', 'عدم تسجيل التصحيحات'] }, { kind: 'dev', outcome: ['Learn commercial bid evaluation', 'تعلّم تقييم العروض التجارية'], measure: ['Course completed and applied', 'إتمام الدورة وتطبيقها'], target: '1', deadline: '2027-09-30', source: 'Training record', why: ['Covers a skill gap', 'يسد فجوة مهارة'], control: 'yes', gaming: '' }] },
    slotLabels: [['Role', 'الوظيفة'], ['Period', 'الفترة'], ['Priorities and responsibilities', 'الأولويات والمسؤوليات']],
    slots: function (v, l) { return [v.role, period(v, l), [v.priorities, v.resp].filter(Boolean).join('\n')]; },
    live: function (v, l) { var t = B(l), g = nonEmpty(v.goals, 'outcome'), d = g.filter(function (x) { return x.kind === 'dev'; }).length; return g.length ? t(g.length + ' goal(s), ' + d + ' development' + (g.length >= 3 && g.length <= 5 && d >= 1 ? ' ✓' : ' (aim for 3 to 5 with at least 1 development goal)'), g.length + ' هدف، منها ' + d + ' تطويري' + (g.length >= 3 && g.length <= 5 && d >= 1 ? ' ✓' : ' (المستهدف من 3 إلى 5 بينها هدف تطويري)')) : ''; },
    doc: function (v, l) {
      var t = B(l), o = [], g = nonEmpty(v.goals, 'outcome');
      o.push('# ' + t('Goals', 'الأهداف') + ' — ' + plain(v.role) + (period(v, l) ? ' · ' + period(v, l) : ''));
      g.forEach(function (x, i) {
        o.push('## ' + t('Goal ', 'الهدف ') + (i + 1) + ': ' + plain(x.outcome));
        o.push(tableLines([[t('Item', 'البند'), t('Detail', 'التفاصيل')], [t('Type', 'النوع'), opt(KINDS, x.kind || 'result', l)], [t('Measure', 'المقياس'), x.measure || ''], [t('Target', 'المستهدف'), x.target || ''], [t('Deadline', 'الموعد النهائي'), D(x.deadline, l)], [t('Data source', 'مصدر البيانات'), x.source || ''], [t('Why it matters to the team', 'أهميته للفريق'), x.why || ''], [t('Within the person\'s control?', 'ضمن سيطرة الشخص؟'), x.control ? opt(YN, x.control, l) : ''], [t('How it could be gamed', 'كيف يمكن التلاعب به'), x.gaming || '']].filter(function (r, k) { return k === 0 || r[1]; })));
      });
      if (v.light90) o.push('## ' + t('Lighter version for the first 90 days', 'نسخة أخف لأول 90 يومًا'), plain(v.light90));
      return o.join('\n\n');
    },
    validate: function (v, l) {
      var t = B(l), e = periodErr(t, v).concat(rowErrs(v.goals, 'goals', 'outcome', ['measure', 'target', 'deadline', 'source', 'why'], t('Describe the outcome.', 'صِف النتيجة.'))), w = [], g = nonEmpty(v.goals, 'outcome'), pe = dparse(v.periodEnd);
      (v.goals || []).forEach(function (x, i) { var d = dparse(x.deadline); if (x.outcome && isFinite(d) && isFinite(pe) && d > pe) e.push({ key: 'goals', row: i, col: 'deadline', msg: t('The deadline is after the end of the period.', 'الموعد النهائي بعد نهاية الفترة.') }); });
      if (!e.length && g.length) {
        if (g.length < 3 || g.length > 5) w.push(t('You have ' + g.length + ' goals. Aim for 3 to 5.', 'لديك ' + g.length + ' أهداف والمستهدف من 3 إلى 5.'));
        if (!g.some(function (x) { return x.kind === 'dev'; })) w.push(t('Add one development goal.', 'أضف هدفًا تطويريًا واحدًا.'));
        g.forEach(function (x) { if (x.control === 'no') w.push(t('"' + x.outcome + '" is outside the person\'s control. Reword it.', '"' + x.outcome + '" خارج سيطرة الشخص. أعد صياغته.')); if (!x.source) w.push(t('"' + x.outcome + '" has no data source from a system we already use.', '"' + x.outcome + '" بلا مصدر بيانات من نظام قائم.')); if (!x.gaming && x.kind !== 'dev') w.push(t('"' + x.outcome + '": say how it could be gamed.', '"' + x.outcome + '": اذكر كيف يمكن التلاعب به.')); });
      }
      return { errors: e, warnings: w };
    }
  };

  // --- 07-3 Rating guidance ---
  CUR['07-3'] = {
    qualifier: function () { return ''; }, hasCalc: true,
    fields: [
      F('outstanding', 'Add an "Outstanding" level?', 'إضافة مستوى "متميز"؟', { type: 'select', options: YN }),
      F('criteria', 'Criteria and what each rating looks like in observable behaviour', 'المعايير وشكل كل تقدير في سلوك ملاحظ', { type: 'rows', required: true, minRows: 1, maxRows: 8, columns: [
        { key: 'criterion', label: ['Criterion', 'المعيار'], type: 'text', max: 60 }, { key: 'ni', label: ['Needs improvement looks like', 'يحتاج إلى تحسين يبدو كـ'], type: 'text', max: 250 }, { key: 'meets', label: ['Meets looks like', 'يلبي يبدو كـ'], type: 'text', max: 250 },
        { key: 'exceeds', label: ['Exceeds looks like', 'يفوق يبدو كـ'], type: 'text', max: 250 }, { key: 'outst', label: ['Outstanding looks like (if used)', 'متميز يبدو كـ (إن استُخدم)'], type: 'text', max: 250 }, { key: 'example', label: ['Example from our business', 'مثال من عملنا'], type: 'text', max: 250 }] }),
      F('script', 'Script for delivering a "Needs improvement" rating', 'نص لإبلاغ تقدير "يحتاج إلى تحسين"', { type: 'textarea', max: 800 })
    ],
    defaults: { criteria: [{ criterion: ['Communication', 'التواصل'] }, { criterion: ['Collaboration', 'التعاون'] }, { criterion: ['Ownership', 'تحمّل المسؤولية'] }, { criterion: ['Delivery', 'الإنجاز'] }, { criterion: ['Quality of work', 'جودة العمل'] }] },
    slotLabels: [['Criteria', 'المعايير']], slots: function (v) { return [nonEmpty(v.criteria, 'criterion').map(function (c) { return c.criterion; }).join(', ')]; },
    live: function (v, l) { var t = B(l), c = nonEmpty(v.criteria, 'criterion'), full = c.filter(function (x) { return x.ni && x.meets && x.exceeds && (v.outstanding !== 'yes' || x.outst); }).length; return c.length ? t(full + ' of ' + c.length + ' criteria fully described', full + ' من ' + c.length + ' معايير موصوفة بالكامل') : ''; },
    doc: function (v, l) {
      var t = B(l), o = [], c = nonEmpty(v.criteria, 'criterion'), os = v.outstanding === 'yes';
      o.push('# ' + t('Rating guide', 'دليل التقدير'));
      var head = [t('Criterion', 'المعيار'), t('Needs improvement', 'يحتاج إلى تحسين'), t('Meets expectations', 'يلبي التوقعات'), t('Exceeds expectations', 'يفوق التوقعات')]; if (os) head.push(t('Outstanding', 'متميز')); head.push(t('Example', 'مثال'));
      o.push('## ' + t('Scale', 'المقياس'), tableLines([head].concat(c.map(function (x) { var r = [x.criterion, x.ni, x.meets, x.exceeds]; if (os) r.push(x.outst); r.push(x.example); return r; }))));
      o.push('## ' + t('Common manager rating mistakes', 'أخطاء شائعة في تقدير المديرين'), bullets([t('Halo effect: one strong trait colours every rating.', 'أثر الهالة: صفة قوية واحدة تلوّن كل التقديرات.'), t('Leniency: rating everyone higher to avoid conflict.', 'التساهل: رفع تقدير الجميع لتجنب الخلاف.'), t('Recency: letting the last weeks outweigh the year.', 'الحداثة: ترك الأسابيع الأخيرة تطغى على العام.'), t('Central tendency: rating everyone as Meets.', 'الميل للوسط: تقدير الجميع بأنه يلبي التوقعات.')].join('\n')));
      o.push('## ' + t('If the rating differs from the self-view', 'إذا اختلف التقدير عن رأي الموظف'), t('Ask for the employee\'s examples, share yours, and record both. Do not change a rating only to avoid disagreement.', 'اطلب أمثلة الموظف وشارك أمثلتك وسجّل الاثنين. لا تغيّر التقدير لمجرد تجنب الخلاف.'));
      o.push('## ' + t('Calibration checklist (HR meeting before ratings are final)', 'قائمة المعايرة (اجتماع الموارد البشرية قبل اعتماد التقديرات)'), bullets(['☐ ' + t('Every rating has evidence', 'كل تقدير له دليل'), '☐ ' + t('Ratings are consistent across managers', 'التقديرات متسقة بين المديرين'), '☐ ' + t('No bias: no age, gender, religion or marital status', 'لا انحياز: لا سن ولا نوع ولا دين ولا حالة اجتماعية'), '☐ ' + t('Recency checked against the whole year', 'جرى فحص الحداثة مقابل العام كله')].join('\n')));
      if (v.script) o.push('## ' + t('Delivering "Needs improvement"', 'إبلاغ "يحتاج إلى تحسين"'), plain(v.script));
      return o.join('\n\n');
    },
    validate: function (v, l) { var t = B(l), w = [], e = rowErrs(v.criteria, 'criteria', 'criterion', ['ni', 'meets', 'exceeds', 'outst', 'example'], t('Name the criterion.', 'اذكر المعيار.')); if (!e.length) nonEmpty(v.criteria, 'criterion').forEach(function (x) { if (!x.ni || !x.meets || !x.exceeds) w.push(t('"' + x.criterion + '" is missing a description for one of the ratings.', '"' + x.criterion + '" ينقصه وصف لأحد التقديرات.')); }); return { errors: e, warnings: w.slice(0, 5) }; }
  };

  // --- 07-4 Development plan ---
  CUR['07-4'] = {
    qualifier: function (v) { return v.who; }, hasCalc: true,
    fields: [
      F('who', 'Role or employee first name only', 'الوظيفة أو الاسم الأول للموظف فقط', { required: true, max: 60, example: ['Tendering Engineer', 'مهندس مناقصات'] }), dateF('startDate', 'Plan starts', 'بداية الخطة', true, '2027-01-01'),
      F('summary', 'Review summary', 'ملخص التقييم', { type: 'textarea', required: true, max: 1000, example: ['Strong technical reading; needs to improve commercial evaluation and client communication.', 'قراءة فنية قوية؛ يحتاج إلى تحسين التقييم التجاري والتواصل مع العميل.'] }),
      F('areas', 'Development areas (choose 2 or 3)', 'مجالات التطوير (اختر 2 أو 3)', { type: 'rows', required: true, minRows: 1, maxRows: 4, columns: [
        { key: 'area', label: ['Area', 'المجال'], type: 'text', max: 100 }, { key: 'goal', label: ['Goal', 'الهدف'], type: 'text', max: 160 }, { key: 'onjob', label: ['On-the-job action', 'إجراء أثناء العمل'], type: 'text', max: 160 }, { key: 'learn', label: ['Learning action', 'إجراء تعلّم'], type: 'text', max: 160 },
        { key: 'feedback', label: ['Feedback action', 'إجراء ملاحظات'], type: 'text', max: 160 }, { key: 'support', label: ['Manager support', 'دعم المدير'], type: 'text', max: 160 }, { key: 'target', label: ['Target date', 'تاريخ المستهدف'], type: 'date' }, { key: 'progress', label: ['How progress will be seen', 'كيف سيظهر التقدم'], type: 'text', max: 160 }] }),
      F('opener', 'Line to open the development conversation', 'عبارة لافتتاح حوار التطوير', { type: 'textarea', max: 300 }),
      F('below', 'Is performance below expectations?', 'هل الأداء أقل من المتوقع؟', { type: 'select', options: YN }),
      F('plan', 'Improvement plan (60 to 90 days)', 'خطة التحسين (60 إلى 90 يومًا)', { type: 'rows', minRows: 1, maxRows: 8, columns: [{ key: 'step', label: ['Measurable step', 'خطوة قابلة للقياس'], type: 'text', max: 200 }, { key: 'support', label: ['Support offered', 'الدعم المقدم'], type: 'text', max: 160 }, { key: 'review', label: ['Review date', 'تاريخ المراجعة'], type: 'date' }] }),
      F('conseq', 'Consequences of not improving (factual and supportive)', 'عواقب عدم التحسن (بأسلوب واقعي وداعم)', { type: 'textarea', max: 500 })
    ],
    example: { areas: [{ area: ['Commercial bid evaluation', 'تقييم العروض التجارية'], goal: ['Evaluate bids independently by Q3', 'تقييم العروض باستقلالية بحلول الربع الثالث'], onjob: ['Shadow a senior on two evaluations', 'مرافقة خبير في تقييمين'], learn: ['Complete a bid evaluation course', 'إتمام دورة تقييم العروض'], feedback: ['Monthly review of one evaluation', 'مراجعة شهرية لتقييم واحد'], support: ['Protect 2 hours a week', 'تخصيص ساعتين أسبوعيًا'], target: '2027-09-30', progress: ['Evaluations accepted without rework', 'تقييمات مقبولة دون إعادة عمل'] }] },
    slotLabels: [['Role or first name', 'الوظيفة أو الاسم الأول'], ['Review summary', 'ملخص التقييم']], slots: function (v) { return [v.who, v.summary]; },
    live: function (v, l) { var t = B(l); return v.startDate ? t('6-month check-in: ' + D(addMonths(v.startDate, 6), 'en'), 'لقاء الستة أشهر: ' + D(addMonths(v.startDate, 6), 'ar')) : ''; },
    doc: function (v, l) {
      var t = B(l), o = [], a = nonEmpty(v.areas, 'area');
      o.push('# ' + t('Development plan', 'خطة التطوير') + ' — ' + plain(v.who));
      o.push(t('Plan period: ', 'فترة الخطة: ') + D(v.startDate, l) + ' – ' + D(addMonths(v.startDate, 12), l));
      a.forEach(function (x, i) {
        o.push('## ' + t('Area ', 'المجال ') + (i + 1) + ': ' + plain(x.area));
        o.push(tableLines([[t('Item', 'البند'), t('Detail', 'التفاصيل')], [t('Goal', 'الهدف'), x.goal || ''], [t('On the job', 'أثناء العمل'), x.onjob || ''], [t('Learning', 'التعلّم'), x.learn || ''], [t('Feedback', 'الملاحظات'), x.feedback || ''], [t('Manager support', 'دعم المدير'), x.support || ''], [t('Target date', 'التاريخ المستهدف'), D(x.target, l)], [t('How progress will be seen', 'كيف سيظهر التقدم'), x.progress || '']].filter(function (r, k) { return k === 0 || r[1]; })));
      });
      o.push('## ' + t('6-month check-in', 'لقاء الستة أشهر'), D(addMonths(v.startDate, 6), l) + '\n\n' + bullets([t('Progress against each area', 'التقدم في كل مجال'), t('What is working and what is not', 'ما ينجح وما لا ينجح'), t('Support still needed', 'الدعم المطلوب'), t('Adjust actions and dates', 'تعديل الإجراءات والتواريخ')].join('\n')));
      if (v.opener) o.push('## ' + t('Opening line', 'عبارة الافتتاح'), plain(v.opener));
      if (v.below === 'yes') {
        var p = nonEmpty(v.plan, 'step'); o.push('## ' + t('Improvement plan', 'خطة التحسين'), p.length ? tableLines([[t('Step', 'الخطوة'), t('Support', 'الدعم'), t('Review date', 'تاريخ المراجعة')]].concat(p.map(function (x) { return [x.step, x.support, D(x.review, l)]; }))) : t('[Add measurable steps]', '[أضف خطوات قابلة للقياس]'));
        if (v.conseq) o.push('## ' + t('If there is no improvement', 'إذا لم يحدث تحسن'), plain(v.conseq));
      }
      return o.join('\n\n');
    },
    validate: function (v, l) {
      var t = B(l), e = rowErrs(v.areas, 'areas', 'area', ['goal', 'onjob', 'learn', 'feedback', 'support', 'target', 'progress'], t('Name the development area.', 'اذكر مجال التطوير.')).concat(rowErrs(v.plan, 'plan', 'step', ['support', 'review'], t('Describe the step.', 'صِف الخطوة.'))), w = [], n = nonEmpty(v.areas, 'area').length, s = dparse(v.startDate);
      (v.areas || []).forEach(function (x, i) { var d = dparse(x.target); if (x.area && isFinite(d) && isFinite(s) && (d < s || d > dparse(addMonths(v.startDate, 12)))) e.push({ key: 'areas', row: i, col: 'target', msg: t('The target date must fall within the 12-month plan.', 'يجب أن يقع التاريخ المستهدف ضمن خطة الـ12 شهرًا.') }); });
      if (v.below === 'yes' && !e.length) {
        var ds = nonEmpty(v.plan, 'step').map(function (x) { return dparse(x.review); }).filter(isFinite); if (!ds.length) w.push(t('Add review dates to the improvement plan.', 'أضف تواريخ مراجعة لخطة التحسين.')); else if (isFinite(s)) { var last = (Math.max.apply(null, ds) - s) / 864e5; if (last < 60 || last > 90) w.push(t('The last review is ' + Math.round(last) + ' days after the start. An improvement plan should run 60 to 90 days.', 'آخر مراجعة بعد ' + Math.round(last) + ' يومًا من البدء، وخطة التحسين تمتد من 60 إلى 90 يومًا.')); }
      }
      if (!e.length && n && (n < 2 || n > 3)) w.push(t('You have ' + n + ' development area(s). Choose 2 or 3.', 'لديك ' + n + ' مجال والمطلوب 2 أو 3.'));
      return { errors: e, warnings: w };
    }
  };

  // ---------- Training (06) and employee feedback (09) ----------
  var QTR = [{ v: 'q1', l: ['Q1', 'الربع 1'] }, { v: 'q2', l: ['Q2', 'الربع 2'] }, { v: 'q3', l: ['Q3', 'الربع 3'] }, { v: 'q4', l: ['Q4', 'الربع 4'] }];
  var QEND = { q1: '03-31', q2: '06-30', q3: '09-30', q4: '12-31' };
  var PRIO = [{ v: 'mand', l: ['Mandatory', 'إلزامي'] }, { v: 'rev', l: ['Revenue-protecting', 'يحمي الإيرادات'] }, { v: 'nice', l: ['Nice to have', 'مفضّل'] }];
  PH.calc.trainPlan = function (rows, budget) {
    var cap = num(budget), tot = 0, by = { mand: 0, rev: 0, nice: 0 };
    nonEmpty(rows, 'need').forEach(function (r) { var c = num(r.cost); if (isFinite(c)) { tot += c; if (by[r.prio] != null) by[r.prio] += c; } });
    return { total: r2(tot), by: by, cap: isFinite(cap) ? cap : null, over: isFinite(cap) ? r2(Math.max(0, tot - cap)) : 0, mandOnly: by.mand };
  };
  PH.calc.checkDate = function (year, q) { return QEND[q] && year ? addMonths(year + '-' + QEND[q], 3) : ''; };

  CUR['06-1'] = {
    qualifier: function (v) { return v.team; }, hasCalc: true,
    fields: [
      F('team', 'Team', 'الفريق', { required: true, max: 80, example: ['Tendering', 'المناقصات'] }), F('year', 'Year', 'السنة', { type: 'number', required: true, min: 2024, max: 2040, example: ['2027', '2027'] }),
      F('roles', 'Team roles and headcount', 'أدوار الفريق وعددهم', { type: 'textarea', max: 600, example: ['4 tendering engineers, 1 coordinator', '4 مهندسي مناقصات ومنسق واحد'] }),
      F('gaps', 'Skill gaps seen in reviews and tenders', 'فجوات المهارات من التقييمات والمناقصات', { type: 'textarea', max: 600, example: ['Commercial bid evaluation; technical clarifications', 'تقييم العروض التجارية والاستيضاحات الفنية'] }),
      F('budget', 'Training budget cap (EGP)', 'سقف ميزانية التدريب (جنيه)', { type: 'number', required: true, min: 0, max: 1e8, example: ['60000', '60000'] }), F('mandatory', 'Mandatory training', 'التدريب الإلزامي', { max: 200, example: ['Safety, anti-corruption, data protection', 'السلامة ومكافحة الفساد وحماية البيانات'] }),
      F('courses', 'Training programme', 'برنامج التدريب', { type: 'rows', required: true, minRows: 1, maxRows: 20, columns: [
        { key: 'need', label: ['Training need', 'الاحتياج التدريبي'], type: 'text', max: 120 }, { key: 'prio', label: ['Priority', 'الأولوية'], type: 'select', options: PRIO }, { key: 'q', label: ['Quarter', 'الربع'], type: 'select', options: QTR }, { key: 'format', label: ['Format / provider type', 'الصيغة / نوع المزوّد'], type: 'text', max: 80 },
        { key: 'who', label: ['Who attends', 'الحضور'], type: 'text', max: 80 }, { key: 'cost', label: ['Cost (EGP)', 'التكلفة (جنيه)'], type: 'number', min: 0, max: 1e8 }, { key: 'measure', label: ['Business measure it should improve', 'المؤشر الذي يجب أن يتحسن'], type: 'text', max: 160 }] })
    ],
    example: { courses: [{ need: ['Anti-corruption awareness', 'التوعية بمكافحة الفساد'], prio: 'mand', q: 'q1', format: ['Internal session', 'جلسة داخلية'], who: ['All team', 'كل الفريق'], cost: '0', measure: ['100% completion', 'إتمام 100٪'] }, { need: ['Commercial bid evaluation', 'تقييم العروض التجارية'], prio: 'rev', q: 'q2', format: ['External course', 'دورة خارجية'], who: ['2 engineers', 'مهندسان'], cost: '30000', measure: ['Fewer commercial clarifications on tenders', 'استيضاحات تجارية أقل في المناقصات'] }, { need: ['Business English writing', 'الكتابة التجارية بالإنجليزية'], prio: 'nice', q: 'q3', format: ['Online course', 'دورة إلكترونية'], who: ['Coordinator', 'المنسق'], cost: '8000', measure: ['Fewer rewrites of offer letters', 'إعادة صياغة أقل لخطابات العروض'] }] },
    slotLabels: [['Team', 'الفريق'], ['Roles and headcount, and skill gaps', 'الأدوار والفجوات'], ['Budget (EGP)', 'الميزانية (جنيه)'], ['Mandatory training', 'التدريب الإلزامي']],
    slots: function (v) { return [v.team, [v.roles, v.gaps].filter(Boolean).join('; '), v.budget, v.mandatory]; },
    live: function (v, l) { var t = B(l), c = PH.calc.trainPlan(v.courses, v.budget); return c.total || c.cap != null ? t('Total ' + c.total + ' of ' + (c.cap == null ? '?' : c.cap) + ' EGP' + (c.over ? ' · over by ' + c.over + ' ⚠' : ' ✓'), 'الإجمالي ' + c.total + ' من ' + (c.cap == null ? '؟' : c.cap) + ' جنيه' + (c.over ? ' · تجاوز بمقدار ' + c.over + ' ⚠' : ' ✓')) : ''; },
    doc: function (v, l) {
      var t = B(l), o = [], c = PH.calc.trainPlan(v.courses, v.budget), rows = nonEmpty(v.courses, 'need');
      o.push('# ' + t('Training plan', 'خطة التدريب') + ' — ' + plain(v.team) + ' · ' + (v.year || ''));
      if (v.roles || v.gaps) o.push('## ' + t('Training needs', 'تحليل الاحتياجات'), bullets([v.roles ? t('Roles: ', 'الأدوار: ') + v.roles : '', v.gaps ? t('Skill gaps: ', 'الفجوات: ') + v.gaps : '', v.mandatory ? t('Mandatory: ', 'الإلزامي: ') + v.mandatory : ''].filter(Boolean).join('\n')));
      ['mand', 'rev', 'nice'].forEach(function (p) {
        var rs = rows.filter(function (r) { return r.prio === p; }); if (!rs.length) return;
        o.push('## ' + opt(PRIO, p, l), tableLines([[t('Need', 'الاحتياج'), t('Quarter', 'الربع'), t('Format', 'الصيغة'), t('Who', 'الحضور'), t('Cost (EGP)', 'التكلفة (جنيه)'), t('Business measure', 'المؤشر'), t('Behaviour check at +3 months', 'فحص السلوك بعد 3 أشهر')]].concat(rs.map(function (r) { return [r.need, r.q ? opt(QTR, r.q, l) : '', r.format, r.who, r.cost, r.measure, D(PH.calc.checkDate(v.year, r.q), l)]; }))));
      });
      var un = rows.filter(function (r) { return !PRIO.some(function (p) { return p.v === r.prio; }); }); if (un.length) o.push('## ' + t('Priority not set', 'الأولوية غير محددة'), bullets(un.map(function (r) { return r.need; }).join('\n')));
      o.push('## ' + t('Budget', 'الميزانية'), tableLines([[t('Item', 'البند'), t('EGP', 'جنيه')], [opt(PRIO, 'mand', l), String(c.by.mand)], [opt(PRIO, 'rev', l), String(c.by.rev)], [opt(PRIO, 'nice', l), String(c.by.nice)], [t('Total', 'الإجمالي'), String(c.total)], [t('Cap', 'السقف'), c.cap == null ? '' : String(c.cap)], [t('Over cap', 'تجاوز السقف'), String(c.over)]]));
      return o.join('\n\n');
    },
    validate: function (v, l) {
      var t = B(l), e = rowErrs(v.courses, 'courses', 'need', ['prio', 'q', 'format', 'who', 'cost', 'measure'], t('Describe the training need.', 'صِف الاحتياج التدريبي.')).concat(numRange(v.courses, 'courses', 'cost', 0, 1e8, t('Enter 0 or more.', 'أدخل 0 أو أكثر.'))), w = [], c = PH.calc.trainPlan(v.courses, v.budget);
      (v.courses || []).forEach(function (r, i) { if (r.need && !r.prio) e.push({ key: 'courses', row: i, col: 'prio', msg: t('Choose a priority.', 'اختر الأولوية.') }); if (r.need && !r.measure) e.push({ key: 'courses', row: i, col: 'measure', msg: t('Name the business measure this course should improve.', 'اذكر المؤشر الذي يجب أن تحسّنه هذه الدورة.') }); });
      if (!e.length) { if (c.over) w.push(t('The plan is ' + c.over + ' EGP over the budget cap. Move or cut nice-to-have items first.', 'الخطة تتجاوز السقف بمقدار ' + c.over + ' جنيه. انقل أو احذف البنود المفضّلة أولًا.')); if (v.mandatory && !nonEmpty(v.courses, 'need').some(function (r) { return r.prio === 'mand'; })) w.push(t('Mandatory training is listed but no course is marked mandatory.', 'التدريب الإلزامي مذكور لكن لا توجد دورة مصنفة إلزامية.')); if (c.cap != null && c.mandOnly > c.cap) w.push(t('Mandatory courses alone exceed the budget.', 'الدورات الإلزامية وحدها تتجاوز الميزانية.')); }
      return { errors: e, warnings: w };
    }
  };

  var LVL = [['Starter', 'مبتدئ'], ['Competent', 'كفء'], ['Expert', 'خبير']];
  CUR['06-2'] = {
    qualifier: function (v) { return v.role; },
    fields: [
      F('role', 'Role', 'الوظيفة', { required: true, max: 80, shared: true, example: ['Tendering Engineer', 'مهندس مناقصات'] }),
      F('grid', 'Competency grid (6 to 8 competencies)', 'شبكة الكفاءات (من 6 إلى 8 كفاءات)', { type: 'rows', required: true, minRows: 1, maxRows: 8, columns: [
        { key: 'comp', label: ['Competency', 'الكفاءة'], type: 'text', max: 80 }, { key: 'starter', label: ['Starter looks like', 'المبتدئ يبدو كـ'], type: 'text', max: 220 }, { key: 'competent', label: ['Competent looks like', 'الكفء يبدو كـ'], type: 'text', max: 220 },
        { key: 'expert', label: ['Expert looks like', 'الخبير يبدو كـ'], type: 'text', max: 220 }, { key: 'up', label: ['Fastest way to move up one level', 'أسرع طريقة للارتقاء مستوى'], type: 'text', max: 200 }] })
    ],
    example: { grid: [{ comp: ['Reading technical datasheets', 'قراءة أوراق البيانات الفنية'], starter: ['Finds the model number but misses the limits', 'يجد رقم الموديل لكنه يغفل الحدود'], competent: ['Checks every limit against the RFQ', 'يطابق كل حد مع طلب العرض'], expert: ['Spots conflicts between datasheet and spec', 'يكتشف التعارض بين ورقة البيانات والمواصفة'], up: ['Shadow a senior on two RFQs', 'مرافقة خبير في طلبين'] }] },
    slotLabels: [['Role', 'الوظيفة']], slots: function (v) { return [v.role]; },
    live: function (v, l) { var t = B(l), n = nonEmpty(v.grid, 'comp').length; return n ? t(n + ' competencies' + (n >= 6 && n <= 8 ? ' ✓' : ' (aim for 6 to 8)'), n + ' كفاءات' + (n >= 6 && n <= 8 ? ' ✓' : ' (المستهدف من 6 إلى 8)')) : ''; },
    doc: function (v, l) {
      var t = B(l), o = [], g = nonEmpty(v.grid, 'comp');
      o.push('# ' + t('Competency grid', 'شبكة الكفاءات') + ' — ' + plain(v.role));
      o.push(tableLines([[t('Competency', 'الكفاءة'), t('Starter', 'مبتدئ'), t('Competent', 'كفء'), t('Expert', 'خبير'), t('How to move up', 'كيف ترتقي')]].concat(g.map(function (r) { return [r.comp, r.starter, r.competent, r.expert, r.up]; }))));
      o.push('## ' + t('Self-assessment', 'التقييم الذاتي'), t('Score each competency 1 (Starter), 2 (Competent) or 3 (Expert) and give one example. Bring this to your development conversation.', 'قيّم كل كفاءة 1 (مبتدئ) أو 2 (كفء) أو 3 (خبير) واذكر مثالًا واحدًا. أحضر هذه الورقة إلى حوار التطوير.'));
      o.push(tableLines([[t('Competency', 'الكفاءة'), t('Score (1–3)', 'الدرجة (1–3)'), t('One example', 'مثال واحد')]].concat(g.map(function (r) { return [r.comp, '', '']; }))));
      return o.join('\n\n');
    },
    validate: function (v, l) {
      var t = B(l), e = rowErrs(v.grid, 'grid', 'comp', ['starter', 'competent', 'expert', 'up'], t('Name the competency.', 'اذكر الكفاءة.')), w = [], n = nonEmpty(v.grid, 'comp').length;
      if (!e.length) { (v.grid || []).forEach(function (r) { if (r.comp && (!r.starter || !r.competent || !r.expert)) { if (w.length < 4) w.push(t('"' + r.comp + '" needs all three levels described in observable behaviour.', '"' + r.comp + '" يحتاج وصف المستويات الثلاثة بسلوك ملاحظ.')); } }); if (n && (n < 6 || n > 8)) w.push(t('You have ' + n + ' competencies. Aim for 6 to 8.', 'لديك ' + n + ' كفاءات والمستهدف من 6 إلى 8.')); }
      return { errors: e, warnings: w };
    }
  };

  PH.calc.pathCheck = function (stages) {
    var ends = nonEmpty(stages, 'name').map(function (s) { return num(s.endMonth); }), ok = ends.every(isFinite), inc = ends.every(function (x, i) { return i === 0 || x > ends[i - 1]; });
    return { ends: ends, valid: ok, increasing: inc, last: ends.length ? ends[ends.length - 1] : null };
  };
  PH.calc.overpromise = function (text) { return /guarantee|will be promoted|automatic(ally)? promot|definitely promot|promised/i.test(String(text || '')) || /نضمن|ضمان|ستتم ترقيتك|ترقية مضمونة|ترقية تلقائية/.test(String(text || '')); };
  CUR['06-3'] = {
    qualifier: function (v) { return v.current + ' → ' + v.next; },
    fields: [
      F('current', 'Current role', 'الوظيفة الحالية', { required: true, max: 80, example: ['Tendering Engineer', 'مهندس مناقصات'] }), F('next', 'Next role', 'الوظيفة التالية', { required: true, max: 80, example: ['Senior Tendering Engineer', 'مهندس مناقصات أول'] }),
      F('gap', 'Gap between the two roles', 'الفجوة بين الوظيفتين', { type: 'textarea', required: true, max: 700, example: ['Leads bids end to end; negotiates with vendors; mentors juniors', 'يقود العطاءات من البداية للنهاية ويتفاوض مع الموردين ويرشد الأحدث'] }),
      F('stages', 'Stages (12 to 24 months in total)', 'المراحل (12 إلى 24 شهرًا إجمالًا)', { type: 'rows', required: true, minRows: 1, maxRows: 4, columns: [
        { key: 'name', label: ['Stage', 'المرحلة'], type: 'text', max: 60 }, { key: 'endMonth', label: ['Ends at month', 'تنتهي عند الشهر'], type: 'number', min: 1, max: 36 }, { key: 'skills', label: ['Skills to build', 'مهارات للبناء'], type: 'text', max: 200 }, { key: 'exp', label: ['Experiences to get', 'خبرات للحصول عليها'], type: 'text', max: 200 },
        { key: 'learn', label: ['Learning to take', 'التعلّم'], type: 'text', max: 200 }, { key: 'evidence', label: ['Evidence of readiness', 'دليل الجاهزية'], type: 'text', max: 200 }, { key: 'mentor', label: ['Mentor type', 'نوع المرشد'], type: 'text', max: 100 }] }),
      F('lateral', 'One lateral option', 'مسار أفقي واحد', { type: 'textarea', max: 500, example: ['Tendering to procurement or account management', 'من المناقصات إلى المشتريات أو إدارة الحسابات'] }),
      F('promise', 'What we can and cannot promise', 'ما يمكننا وما لا يمكننا الوعد به', { type: 'textarea', required: true, max: 700, example: ['We can offer projects, training and mentoring. Promotion depends on readiness evidence and an open role; we cannot give dates.', 'نوفر مشروعات وتدريبًا وإرشادًا. والترقية تعتمد على أدلة الجاهزية ووجود شاغر ولا نعد بمواعيد.'] })
    ],
    defaults: { stages: [{ name: ['Stage 1', 'المرحلة 1'], endMonth: '6' }, { name: ['Stage 2', 'المرحلة 2'], endMonth: '12' }, { name: ['Stage 3', 'المرحلة 3'], endMonth: '24' }] },
    slotLabels: [['Current role', 'الوظيفة الحالية'], ['Next role', 'الوظيفة التالية']], slots: function (v) { return [v.current, v.next]; },
    live: function (v, l) { var t = B(l), c = PH.calc.pathCheck(v.stages); return c.last != null && c.valid ? t('Path length: ' + c.last + ' months' + (c.last >= 12 && c.last <= 24 ? ' ✓' : ' (aim for 12 to 24)'), 'مدة المسار: ' + c.last + ' شهرًا' + (c.last >= 12 && c.last <= 24 ? ' ✓' : ' (المستهدف من 12 إلى 24)')) : ''; },
    doc: function (v, l) {
      var t = B(l), o = [], prev = 0;
      o.push('# ' + t('Development path', 'مسار التطوير') + ' — ' + plain(v.current) + ' → ' + plain(v.next));
      o.push('## ' + t('Gap', 'الفجوة'), plain(v.gap));
      nonEmpty(v.stages, 'name').forEach(function (s, i) {
        var e = num(s.endMonth); o.push('## ' + plain(s.name) + (isFinite(e) ? ' (' + prev + '–' + e + t(' months)', ' شهرًا)') : ''));
        o.push(tableLines([[t('Item', 'البند'), t('Detail', 'التفاصيل')], [t('Skills to build', 'مهارات للبناء'), s.skills || ''], [t('Experiences', 'الخبرات'), s.exp || ''], [t('Learning', 'التعلّم'), s.learn || ''], [t('Evidence of readiness', 'دليل الجاهزية'), s.evidence || ''], [t('Mentor type', 'نوع المرشد'), s.mentor || '']].filter(function (r, k) { return k === 0 || r[1]; })));
        if (isFinite(e)) prev = e;
      });
      if (v.lateral) o.push('## ' + t('Lateral option', 'المسار الأفقي'), plain(v.lateral));
      o.push('## ' + t('What we can and cannot promise', 'ما يمكننا وما لا يمكننا الوعد به'), plain(v.promise));
      return o.join('\n\n');
    },
    validate: function (v, l) {
      var t = B(l), e = rowErrs(v.stages, 'stages', 'name', ['endMonth', 'skills', 'exp', 'learn', 'evidence', 'mentor'], t('Name the stage.', 'اذكر المرحلة.')).concat(numRange(v.stages, 'stages', 'endMonth', 1, 36, t('Enter a month from 1 to 36.', 'أدخل شهرًا من 1 إلى 36.'))), w = [];
      if (!e.length) { var c = PH.calc.pathCheck(v.stages); if (!c.valid) e.push({ key: 'stages', msg: t('Give an end month for every stage.', 'حدد شهر النهاية لكل مرحلة.') }); else if (!c.increasing) e.push({ key: 'stages', msg: t('Stages must end in increasing order of months.', 'يجب أن تنتهي المراحل بترتيب تصاعدي للأشهر.') }); else if (c.last < 12 || c.last > 24) w.push(t('The path is ' + c.last + ' months. Aim for 12 to 24.', 'المسار ' + c.last + ' شهرًا والمستهدف من 12 إلى 24.')); }
      if (PH.calc.overpromise(v.promise)) w.push(t('The promise section sounds like a guarantee. Say what depends on readiness and open roles.', 'قسم الوعود يبدو كضمان. اذكر ما يعتمد على الجاهزية والشواغر.'));
      return { errors: e, warnings: w };
    }
  };

  var RTYPE = [{ v: 'internal', l: ['Internal knowledge', 'معرفة داخلية'] }, { v: 'vendor', l: ['Principal / vendor training', 'تدريب المورّد'] }, { v: 'course', l: ['Short online course', 'دورة إلكترونية قصيرة'] }, { v: 'book', l: ['Book or article', 'كتاب أو مقال'] }, { v: 'task', l: ['Practice task', 'مهمة تطبيقية'] }];
  var VER = [{ v: 'yes', l: ['Verified', 'تم التحقق'] }, { v: 'no', l: ['TO VERIFY', 'للتحقق'] }];
  PH.calc.library = function (rows) {
    var by = {}, hours = 0, cost = 0;
    nonEmpty(rows, 'topic').forEach(function (r) { var k = PH.norm(r.topic); by[k] = by[k] || { name: r.topic, n: 0, types: {} }; by[k].n++; if (r.type) by[k].types[r.type] = 1; var h = num(r.hours), c = num(r.cost); if (isFinite(h)) hours += h; if (isFinite(c)) cost += c; });
    return { topics: Object.keys(by).map(function (k) { return { name: by[k].name, n: by[k].n, kinds: Object.keys(by[k].types).length }; }), hours: r2(hours), cost: r2(cost) };
  };
  CUR['06-4'] = {
    qualifier: function (v) { return v.team; }, hasCalc: true,
    fields: [
      F('team', 'Team or role', 'الفريق أو الوظيفة', { required: true, max: 80, example: ['Tendering team', 'فريق المناقصات'] }),
      F('res', 'Resources (3 per topic, of different types)', 'المصادر (3 لكل موضوع بأنواع مختلفة)', { type: 'rows', required: true, minRows: 1, maxRows: 40, columns: [
        { key: 'topic', label: ['Topic', 'الموضوع'], type: 'text', max: 80 }, { key: 'resource', label: ['Resource (or the kind to look for)', 'المصدر (أو نوعه المطلوب)'], type: 'text', max: 160 }, { key: 'type', label: ['Type', 'النوع'], type: 'select', options: RTYPE },
        { key: 'hours', label: ['Hours', 'الساعات'], type: 'number', min: 0, max: 500 }, { key: 'cost', label: ['Cost (EGP, 0 if free)', 'التكلفة (جنيه، 0 إن كان مجانيًا)'], type: 'number', min: 0, max: 1e7 }, { key: 'ver', label: ['Verified to exist?', 'تم التحقق من وجوده؟'], type: 'select', options: VER }] }),
      F('hours', 'Protected learning hours per week', 'ساعات التعلم المحمية أسبوعيًا', { type: 'number', min: 0, max: 20, example: ['2', '2'] }), F('tool', 'Where learning time is logged', 'أين يُسجَّل وقت التعلم', { max: 80, example: ['Odoo timesheet', 'جدول الوقت في أودو'] })
    ],
    example: { res: [{ topic: ['Commercial terms and incoterms', 'الشروط التجارية والإنكوترمز'], resource: ['Internal walk-through of a past shipment file', 'شرح داخلي لملف شحنة سابقة'], type: 'internal', hours: '3', cost: '0', ver: 'yes' }, { topic: ['Commercial terms and incoterms', 'الشروط التجارية والإنكوترمز'], resource: ['A short online course on incoterms (look for one)', 'دورة إلكترونية قصيرة عن الإنكوترمز (يُبحث عنها)'], type: 'course', hours: '4', cost: '1500', ver: 'no' }, { topic: ['Commercial terms and incoterms', 'الشروط التجارية والإنكوترمز'], resource: ['Practice task: price one RFQ under two incoterms', 'مهمة: تسعير طلب بشرطين مختلفين'], type: 'task', hours: '2', cost: '0', ver: 'yes' }] },
    slotLabels: [['Team or role', 'الفريق أو الوظيفة']], slots: function (v) { return [v.team]; },
    live: function (v, l) { var t = B(l), c = PH.calc.library(v.res); return c.topics.length ? t(c.topics.length + ' topic(s), ' + c.hours + ' hours, ' + c.cost + ' EGP', c.topics.length + ' موضوع، ' + c.hours + ' ساعة، ' + c.cost + ' جنيه') : ''; },
    doc: function (v, l) {
      var t = B(l), o = [], r = nonEmpty(v.res, 'topic');
      o.push('# ' + t('Learning library', 'مكتبة التعلم') + ' — ' + plain(v.team));
      o.push(tableLines([[t('Topic', 'الموضوع'), t('Resource', 'المصدر'), t('Type', 'النوع'), t('Hours', 'الساعات'), t('Cost (EGP)', 'التكلفة (جنيه)'), t('Free?', 'مجاني؟'), t('Verified', 'التحقق')]].concat(r.map(function (x) { var c = num(x.cost); return [x.topic, x.resource, x.type ? opt(RTYPE, x.type, l) : '', x.hours, x.cost, isFinite(c) ? (c === 0 ? t('Yes', 'نعم') : t('No', 'لا')) : '', x.ver === 'yes' ? t('Verified', 'تم التحقق') : t('[TO VERIFY]', '[للتحقق]')]; }))));
      o.push('## ' + t('Weekly learning habit', 'عادة التعلم الأسبوعية'), (v.hours || '2') + t(' protected hours a week, logged in ', ' ساعات محمية أسبوعيًا، تُسجَّل في ') + (v.tool || t('[add tool]', '[أضف الأداة]')));
      o.push(t('Resources marked TO VERIFY are descriptions of what to look for. Confirm they exist before sharing.', 'المصادر المعلّمة للتحقق هي وصف لما يُبحث عنه. تأكد من وجودها قبل المشاركة.'));
      return o.join('\n\n');
    },
    validate: function (v, l) {
      var t = B(l), e = rowErrs(v.res, 'res', 'topic', ['resource', 'type', 'hours', 'cost', 'ver'], t('Name the topic.', 'اذكر الموضوع.')).concat(numRange(v.res, 'res', 'hours', 0, 500, t('Enter 0 to 500.', 'أدخل من 0 إلى 500.')), numRange(v.res, 'res', 'cost', 0, 1e7, t('Enter 0 or more.', 'أدخل 0 أو أكثر.'))), w = [];
      (v.res || []).forEach(function (r, i) { if (r.topic && !r.resource) e.push({ key: 'res', row: i, col: 'resource', msg: t('Describe the resource, or the kind to look for.', 'صِف المصدر أو نوعه المطلوب.') }); if (/https?:\/\/|www\./i.test(r.resource || '') && r.ver !== 'yes') w.push(t('"' + r.topic + '" has a link that is not marked verified. Do not invent URLs.', '"' + r.topic + '" فيه رابط غير مؤكد. لا تخترع روابط.')); });
      if (!e.length) { PH.calc.library(v.res).topics.forEach(function (x) { if (x.n < 3 || x.kinds < 3) w.push(t('"' + x.name + '": ' + x.n + ' resource(s) of ' + x.kinds + ' type(s). Aim for 3 of different types.', '"' + x.name + '": ' + x.n + ' مصدر من ' + x.kinds + ' نوع. المستهدف 3 بأنواع مختلفة.')); }); var u = nonEmpty(v.res, 'topic').filter(function (r) { return r.ver !== 'yes'; }).length; if (u) w.push(t(u + ' resource(s) are marked TO VERIFY.', u + ' مصدر مُعلَّم للتحقق.')); }
      return { errors: e, warnings: w.slice(0, 6) };
    }
  };

  // --- 09 employee feedback ---
  var STYPE = [{ v: 'annual', l: ['Annual engagement', 'المشاركة السنوية'] }, { v: 'onboard', l: ['Onboarding 30-day', 'التهيئة بعد 30 يومًا'] }, { v: 'exit', l: ['Exit', 'الخروج'] }];
  var LEADING = /don'?t you agree|obviously|clearly|everyone knows|as you know|how great|isn'?t it|wouldn'?t you|ألا توافق|بالطبع|من الواضح|كما تعلم/i;
  PH.calc.surveyTime = function (qs, open) { var n = nonEmpty(qs, 'q').length; return { scale: n, open: open, minutes: r2(n * 0.3 + open * 1.5), reverse: nonEmpty(qs, 'q').filter(function (r) { return r.rev === 'yes'; }).length }; };
  CUR['09-1'] = {
    qualifier: function (v) { return opt(STYPE, v.type, 'en'); }, hasCalc: true,
    fields: [
      F('type', 'Survey type', 'نوع الاستبيان', { type: 'select', required: true, options: STYPE }),
      F('qs', 'Scale questions (5-point agreement)', 'أسئلة المقياس (اتفاق من 5 درجات)', { type: 'rows', required: true, minRows: 1, maxRows: 40, columns: [{ key: 'theme', label: ['Theme', 'المحور'], type: 'text', max: 60 }, { key: 'q', label: ['Question (neutral wording)', 'السؤال (صياغة محايدة)'], type: 'text', max: 200 }, { key: 'rev', label: ['Reverse-scored?', 'يُعكس تقديره؟'], type: 'select', options: YN }] }),
      F('open1', 'Open question 1', 'السؤال المفتوح 1', { max: 200, example: ['What should we keep doing?', 'ما الذي ينبغي أن نواصل فعله؟'] }), F('open2', 'Open question 2', 'السؤال المفتوح 2', { max: 200, example: ['What one change would help you most?', 'ما التغيير الواحد الذي سيفيدك أكثر؟'] }),
      F('invite', 'Invitation message', 'رسالة الدعوة', { type: 'textarea', required: true, max: 700, example: ['Please take 5 minutes to complete this survey. It is anonymous, and we will share the results with everyone.', 'نرجو تخصيص 5 دقائق لهذا الاستبيان. وهو مجهول الهوية وسنشارك النتائج مع الجميع.'] }),
      dateF('deadline', 'Deadline', 'الموعد النهائي', true, '2027-03-15'), F('anon', 'Anonymity statement', 'بيان إخفاء الهوية', { type: 'textarea', max: 400, example: ['Answers are anonymous. We report no group smaller than 5 people.', 'الإجابات مجهولة الهوية ولا نعرض أي مجموعة أقل من 5 أشخاص.'] })
    ],
    example: { type: 'annual', qs: [{ theme: ['Role clarity', 'وضوح الدور'], q: ['I understand what is expected of me.', 'أفهم ما هو متوقع مني.'], rev: 'no' }, { theme: ['Manager support', 'دعم المدير'], q: ['My manager supports me when it is busy.', 'يدعمني مديري وقت الضغط.'], rev: 'no' }, { theme: ['Workload', 'عبء العمل'], q: ['My workload during tender peaks is too heavy.', 'عبء العمل في أوقات ذروة المناقصات ثقيل جدًا.'], rev: 'yes' }, { theme: ['Tools', 'الأدوات'], q: ['The systems I use help me do my job.', 'الأنظمة التي أستخدمها تساعدني في عملي.'], rev: 'no' }] },
    slotLabels: [['Survey type', 'نوع الاستبيان'], ['Number of questions', 'عدد الأسئلة'], ['Themes', 'المحاور']],
    slots: function (v, l) { var qs = nonEmpty(v.qs, 'q'), th = []; qs.forEach(function (r) { if (r.theme && th.indexOf(r.theme) < 0) th.push(r.theme); }); return [opt(STYPE, v.type, l), qs.length ? qs.length + 2 : '', th.join(', ')]; },
    live: function (v, l) { var t = B(l), s = PH.calc.surveyTime(v.qs, (v.open1 ? 1 : 0) + (v.open2 ? 1 : 0)); return s.scale ? t(s.scale + ' scale + ' + s.open + ' open · about ' + s.minutes + ' min of 8' + (s.minutes > 8 ? ' ⚠' : ' ✓'), s.scale + ' مقياس + ' + s.open + ' مفتوح · نحو ' + s.minutes + ' دقيقة من 8' + (s.minutes > 8 ? ' ⚠' : ' ✓')) : ''; },
    doc: function (v, l) {
      var t = B(l), o = [], qs = nonEmpty(v.qs, 'q'), s = PH.calc.surveyTime(v.qs, (v.open1 ? 1 : 0) + (v.open2 ? 1 : 0));
      o.push('# ' + t('Survey', 'استبيان') + ' — ' + opt(STYPE, v.type, l) + ' · ' + (s.scale + s.open) + t(' questions · about ', ' سؤالًا · نحو ') + Math.ceil(s.minutes) + t(' min', ' دقيقة'));
      o.push(tableLines([[t('Theme', 'المحور'), t('Question', 'السؤال'), t('Scale', 'المقياس'), t('Reverse?', 'عكسي؟')]].concat(qs.map(function (r) { return [r.theme, r.q, t('1–5 agreement', '1–5 اتفاق'), r.rev === 'yes' ? t('Yes', 'نعم') : t('No', 'لا')]; }))));
      var op = []; if (v.open1) op.push(t('Open Q1: ', 'مفتوح 1: ') + v.open1); if (v.open2) op.push(t('Open Q2: ', 'مفتوح 2: ') + v.open2); if (op.length) o.push('## ' + t('Open questions', 'الأسئلة المفتوحة'), bullets(op.join('\n')));
      o.push('## ' + t('Invitation', 'الدعوة'), plain(v.invite), t('Deadline: ', 'الموعد النهائي: ') + D(v.deadline, l));
      if (v.anon) o.push('## ' + t('Anonymity statement', 'بيان إخفاء الهوية'), plain(v.anon));
      return o.join('\n\n');
    },
    validate: function (v, l) {
      var t = B(l), e = rowErrs(v.qs, 'qs', 'q', ['theme', 'rev'], t('Write the question.', 'اكتب السؤال.')), w = [];
      (v.qs || []).forEach(function (r, i) { if (r.q && !r.theme) e.push({ key: 'qs', row: i, col: 'theme', msg: t('Put the question under a theme.', 'ضع السؤال تحت محور.') }); if (r.q && LEADING.test(r.q)) w.push(t('"' + r.q + '" may be a leading question. Use neutral wording.', '"' + r.q + '" قد يكون سؤالًا موجِّهًا. استخدم صياغة محايدة.')); });
      if (!e.length) { var s = PH.calc.surveyTime(v.qs, (v.open1 ? 1 : 0) + (v.open2 ? 1 : 0)); if (s.minutes > 8) w.push(t('Estimated time is ' + s.minutes + ' minutes. Keep it to 8 or less.', 'الوقت المقدّر ' + s.minutes + ' دقيقة والمطلوب 8 أو أقل.')); if (s.open < 2) w.push(t('Add two open questions.', 'أضف سؤالين مفتوحين.')); if (s.scale && !s.reverse) w.push(t('No question is marked reverse-scored. Add at least one to catch careless answers.', 'لا يوجد سؤال معكوس التقدير. أضف سؤالًا واحدًا على الأقل.')); var inv = String(v.invite || '').toLowerCase(); if (v.invite && !/anonym|مجهول/.test(inv)) w.push(t('The invitation should confirm anonymity.', 'ينبغي أن تؤكد الدعوة إخفاء الهوية.')); if (v.invite && !/result|share|نتائج|نشارك/.test(inv)) w.push(t('The invitation should say results will be shared.', 'ينبغي أن تذكر الدعوة أن النتائج ستُشارَك.')); }
      return { errors: e, warnings: w.slice(0, 6) };
    }
  };

  CUR['09-2'] = {
    qualifier: function (v) { return v.team; },
    fields: [
      F('team', 'Team or company', 'الفريق أو الشركة', { required: true, max: 80, example: ['Whole company', 'الشركة كلها'] }), F('month', 'Month', 'الشهر', { required: true, max: 40, example: ['March 2027', 'مارس 2027'] }),
      F('change', 'Question about a recent change', 'سؤال عن تغيير حديث', { required: true, max: 200, example: ['The move to Odoo CRM has made my follow-ups easier.', 'الانتقال إلى أودو CRM سهّل متابعاتي.'] }),
      F('open', 'One-line open question', 'سؤال مفتوح بسطر واحد', { required: true, max: 200, example: ['One thing that would make next month easier:', 'أمر واحد سيجعل الشهر القادم أسهل:'] }),
      F('core', 'Core scale questions (same every month)', 'أسئلة المقياس الثابتة (نفسها كل شهر)', { type: 'rows', required: true, minRows: 1, maxRows: 6, columns: [{ key: 'q', label: ['Question', 'السؤال'], type: 'text', max: 200 }] }),
      F('bank', 'Rotating bank (15 extra questions)', 'بنك الأسئلة المتغيرة (15 سؤالًا إضافيًا)', { type: 'rows', minRows: 1, maxRows: 20, columns: [{ key: 'theme', label: ['Theme', 'المحور'], type: 'text', max: 60 }, { key: 'q', label: ['Question', 'السؤال'], type: 'text', max: 200 }] }),
      F('msg', 'Message sent with the pulse', 'الرسالة المرسلة مع الاستبيان', { type: 'textarea', max: 500, example: ['This takes 3 minutes. Results go to the management team and we will share the main points and what we do about them.', 'يستغرق 3 دقائق. تصل النتائج للإدارة وسنشارك أهم النقاط وما سنفعله بشأنها.'] })
    ],
    defaults: { core: [{ q: ['My workload this month was manageable.', 'كان عبء عملي هذا الشهر معقولًا.'] }, { q: ['I know my priorities for the next two weeks.', 'أعرف أولوياتي للأسبوعين القادمين.'] }, { q: ['My manager supports me when it is busy.', 'يدعمني مديري وقت الضغط.'] }] },
    slotLabels: [['Team or company', 'الفريق أو الشركة'], ['Recent change', 'التغيير الحديث']], slots: function (v) { return [v.team, v.change]; },
    live: function (v, l) { var t = B(l), n = nonEmpty(v.core, 'q').length + (v.change ? 1 : 0), mins = r2(n * 0.3 + (v.open ? 1 : 0)); return n ? t(n + ' scale + 1 open · about ' + mins + ' min of 3' + (n + (v.open ? 1 : 0) === 5 && mins <= 3 ? ' ✓' : ' (aim for exactly 5 questions)'), n + ' مقياس + 1 مفتوح · نحو ' + mins + ' دقيقة من 3' + (n + (v.open ? 1 : 0) === 5 && mins <= 3 ? ' ✓' : ' (المستهدف 5 أسئلة بالضبط)')) : ''; },
    doc: function (v, l) {
      var t = B(l), o = [], core = nonEmpty(v.core, 'q'), i = 0, b = nonEmpty(v.bank, 'q');
      o.push('# ' + t('Pulse check', 'استطلاع نبض') + ' — ' + plain(v.team) + ' · ' + plain(v.month));
      var lines = core.map(function (r) { return ++i + '. ' + r.q + ' (1–5)'; }); if (v.change) lines.push(++i + '. ' + v.change + ' (1–5)'); if (v.open) lines.push(++i + '. ' + v.open + ' ______');
      o.push(bullets(lines.join('\n')), t('Use the same 1–5 scale (1 = strongly disagree, 5 = strongly agree) every month so trends are comparable.', 'استخدم مقياس 1–5 نفسه كل شهر (1 = لا أوافق بشدة، 5 = أوافق بشدة) لتكون الاتجاهات قابلة للمقارنة.'));
      if (b.length) o.push('## ' + t('Rotating question bank', 'بنك الأسئلة المتغيرة'), tableLines([[t('Theme', 'المحور'), t('Question', 'السؤال')]].concat(b.map(function (r) { return [r.theme, r.q]; }))));
      if (v.msg) o.push('## ' + t('Message to send with the pulse', 'الرسالة المرسلة مع الاستبيان'), plain(v.msg));
      return o.join('\n\n');
    },
    validate: function (v, l) {
      var t = B(l), e = rowErrs(v.core, 'core', 'q', [], t('Write the question.', 'اكتب السؤال.')).concat(rowErrs(v.bank, 'bank', 'q', ['theme'], t('Write the question.', 'اكتب السؤال.'))), w = [], n = nonEmpty(v.core, 'q').length + (v.change ? 1 : 0) + (v.open ? 1 : 0), b = nonEmpty(v.bank, 'q').length;
      if (!e.length) { if (n !== 5) w.push(t('The pulse has ' + n + ' questions. It should have 5 so it takes under 3 minutes.', 'الاستطلاع فيه ' + n + ' أسئلة والمطلوب 5 ليستغرق أقل من 3 دقائق.')); if (b < 15) w.push(t('The rotating bank has ' + b + ' questions. Aim for 15.', 'بنك الأسئلة فيه ' + b + ' والمستهدف 15.')); (v.core || []).concat(v.bank || []).forEach(function (r) { if (r.q && LEADING.test(r.q) && w.length < 5) w.push(t('"' + r.q + '" may be a leading question.', '"' + r.q + '" قد يكون سؤالًا موجِّهًا.')); }); if (v.msg && !/result|share|نتائج|نشارك/i.test(v.msg)) w.push(t('Say what happens with the results.', 'اذكر ما سيحدث بالنتائج.')); }
      return { errors: e, warnings: w };
    }
  };

  PH.calc.survey = function (rows, minGroup) {
    var min = num(minGroup); if (!isFinite(min) || min < 1) min = 5;
    var by = {}, order = [], suppressed = 0;
    nonEmpty(rows, 'theme').forEach(function (r) {
      var n = num(r.n), s = num(r.score), p = num(r.prev); if (!isFinite(n) || !isFinite(s)) return;
      if (n < min) { suppressed++; return; }
      var k = PH.norm(r.theme); if (!by[k]) { by[k] = { theme: r.theme, n: 0, sum: 0, pn: 0, psum: 0, teams: [] }; order.push(k); }
      var b = by[k]; b.n += n; b.sum += n * s; if (isFinite(p)) { b.pn += n; b.psum += n * p; } b.teams.push({ team: r.team || '', score: s });
    });
    var list = order.map(function (k) { var b = by[k], sc = r2(b.sum / b.n), pv = b.pn ? r2(b.psum / b.pn) : null, ts = b.teams.slice().sort(function (x, y) { return y.score - x.score; });
      return { theme: b.theme, score: sc, prev: pv, delta: pv == null ? null : r2(sc - pv), best: ts[0], worst: ts[ts.length - 1], gap: ts.length > 1 ? r2(ts[0].score - ts[ts.length - 1].score) : null, n: b.n }; });
    var sorted = list.slice().sort(function (a, b) { return b.score - a.score; });
    return { list: list, top: sorted.slice(0, 3), bottom: sorted.slice(-3).reverse(), suppressed: suppressed, min: min };
  };
  CUR['09-3'] = {
    qualifier: function () { return ''; }, hasCalc: true,
    fields: [
      F('minGroup', 'Minimum group size to report', 'الحد الأدنى لحجم المجموعة المعروضة', { type: 'number', required: true, min: 5, max: 100, example: ['5', '5'] }),
      F('scores', 'Scores by theme and team (anonymised)', 'الدرجات حسب المحور والفريق (مجهولة)', { type: 'rows', required: true, minRows: 1, maxRows: 60, columns: [{ key: 'theme', label: ['Theme', 'المحور'], type: 'text', max: 60 }, { key: 'team', label: ['Team', 'الفريق'], type: 'text', max: 60 }, { key: 'n', label: ['Respondents (n)', 'عدد المجيبين'], type: 'number', min: 1, max: 100000 }, { key: 'score', label: ['Average (1–5)', 'المتوسط (1–5)'], type: 'number', min: 1, max: 5 }, { key: 'prev', label: ['Last survey average (1–5)', 'متوسط الاستبيان السابق'], type: 'number', min: 1, max: 5 }] }),
      F('comments', 'Comment themes', 'محاور التعليقات', { type: 'rows', minRows: 1, maxRows: 12, columns: [{ key: 'theme', label: ['Theme', 'المحور'], type: 'text', max: 80 }, { key: 'count', label: ['Times mentioned', 'مرات الذكر'], type: 'number', min: 1, max: 100000 }, { key: 'quote1', label: ['Quote 1 (no names)', 'اقتباس 1 (دون أسماء)'], type: 'text', max: 200 }, { key: 'quote2', label: ['Quote 2 (no names)', 'اقتباس 2 (دون أسماء)'], type: 'text', max: 200 }] }),
      F('hyp', 'What may be driving the weakest scores (hypotheses)', 'ما قد يفسر أضعف الدرجات (فرضيات)', { type: 'textarea', max: 800 }), F('hard', 'Findings leadership will find hardest to hear (3)', 'النتائج الأصعب على القيادة (3)', { type: 'textarea', max: 800 })
    ],
    example: { scores: [{ theme: ['Workload', 'عبء العمل'], team: ['Tendering', 'المناقصات'], n: '12', score: '3.1', prev: '3.4' }, { theme: ['Workload', 'عبء العمل'], team: ['Sales', 'المبيعات'], n: '15', score: '3.6', prev: '3.5' }, { theme: ['Manager support', 'دعم المدير'], team: ['Tendering', 'المناقصات'], n: '12', score: '4.2', prev: '4.0' }, { theme: ['Manager support', 'دعم المدير'], team: ['Sales', 'المبيعات'], n: '15', score: '3.9', prev: '3.9' }, { theme: ['Recognition', 'التقدير'], team: ['Finance', 'المالية'], n: '3', score: '2.0', prev: '' }, { theme: ['Recognition', 'التقدير'], team: ['Tendering', 'المناقصات'], n: '12', score: '3.3', prev: '3.2' }, { theme: ['Tools', 'الأدوات'], team: ['Sales', 'المبيعات'], n: '15', score: '3.8', prev: '3.0' }] },
    slotLabels: [['Previous survey results', 'نتائج الاستبيان السابق']], slots: function (v, l) { var r = PH.calc.survey(v.scores, v.minGroup); return [r.list.map(function (x) { return x.theme + ': ' + x.score + (x.prev != null ? ' (last ' + x.prev + ')' : ''); }).join('; ')]; },
    live: function (v, l) { var t = B(l), r = PH.calc.survey(v.scores, v.minGroup); return r.list.length || r.suppressed ? t(r.list.length + ' theme(s) reported' + (r.suppressed ? ' · ' + r.suppressed + ' group(s) under ' + r.min + ' hidden' : ''), r.list.length + ' محور معروض' + (r.suppressed ? ' · ' + r.suppressed + ' مجموعة أقل من ' + r.min + ' مخفية' : '')) : ''; },
    doc: function (v, l) {
      var t = B(l), o = [], r = PH.calc.survey(v.scores, v.minGroup), c = nonEmpty(v.comments, 'theme');
      o.push('# ' + t('Survey analysis', 'تحليل الاستبيان'));
      o.push(tableLines([[t('Theme', 'المحور'), t('Score', 'الدرجة'), t('vs last', 'مقارنة بالسابق'), t('Best team', 'أفضل فريق'), t('Weakest team', 'أضعف فريق'), t('Gap', 'الفجوة')]].concat(r.list.map(function (x) { return [x.theme, String(x.score), x.delta == null ? '' : (x.delta > 0 ? '+' : '') + x.delta, x.best ? x.best.team + ' (' + x.best.score + ')' : '', x.worst && x.gap != null ? x.worst.team + ' (' + x.worst.score + ')' : '', x.gap == null ? '' : String(x.gap)]; }))));
      if (r.list.length) o.push('## ' + t('Strongest and weakest themes', 'أقوى وأضعف المحاور'), bullets(['**' + t('Strongest: ', 'الأقوى: ') + '**' + r.top.map(function (x) { return x.theme + ' (' + x.score + ')'; }).join(', '), '**' + t('Weakest: ', 'الأضعف: ') + '**' + r.bottom.map(function (x) { return x.theme + ' (' + x.score + ')'; }).join(', ')].join('\n')));
      if (c.length) o.push('## ' + t('Comment themes', 'محاور التعليقات'), tableLines([[t('Theme', 'المحور'), t('Count', 'العدد'), t('Quote 1', 'اقتباس 1'), t('Quote 2', 'اقتباس 2')]].concat(c.map(function (x) { return [x.theme, x.count, x.quote1, x.quote2]; }))));
      if (v.hyp) o.push('## ' + t('Hypotheses (not facts)', 'فرضيات (وليست حقائق)'), plain(v.hyp));
      if (v.hard) o.push('## ' + t('Hard-to-hear findings', 'نتائج صعبة'), plain(v.hard));
      o.push(t('Minimum group size reported: ', 'الحد الأدنى لحجم المجموعة المعروضة: ') + r.min + (r.suppressed ? t('. Groups below this were hidden and excluded from every figure above.', '. أُخفيت المجموعات الأقل من ذلك واستُبعدت من كل الأرقام أعلاه.') : ''));
      return o.join('\n\n');
    },
    validate: function (v, l) {
      var t = B(l), e = rowErrs(v.scores, 'scores', 'theme', ['team', 'n', 'score', 'prev'], t('Name the theme.', 'اذكر المحور.')).concat(rowErrs(v.comments, 'comments', 'theme', ['count', 'quote1', 'quote2'], t('Name the comment theme.', 'اذكر محور التعليق.')), numRange(v.scores, 'scores', 'score', 1, 5, t('Enter 1 to 5.', 'أدخل من 1 إلى 5.')), numRange(v.scores, 'scores', 'prev', 1, 5, t('Enter 1 to 5.', 'أدخل من 1 إلى 5.')), numRange(v.scores, 'scores', 'n', 1, 100000, t('Enter 1 or more.', 'أدخل 1 أو أكثر.'))), w = [];
      (v.scores || []).forEach(function (r, i) { if (r.theme && (r.n === '' || r.n == null || r.score === '' || r.score == null)) e.push({ key: 'scores', row: i, col: r.score === '' || r.score == null ? 'score' : 'n', msg: t('Enter the respondents and the average.', 'أدخل عدد المجيبين والمتوسط.') }); });
      var priv = privWarn(t, nonEmpty(v.comments, 'theme').reduce(function (a, c) { return a.concat([c.quote1, c.quote2]); }, []).concat([v.hyp, v.hard])); w = w.concat(priv);
      if (!e.length) { var r = PH.calc.survey(v.scores, v.minGroup); if (r.suppressed) w.push(t(r.suppressed + ' group(s) are below the minimum size and were hidden from the analysis.', r.suppressed + ' مجموعة أقل من الحد الأدنى وأُخفيت من التحليل.')); if (r.list.length && r.list.length < 3) w.push(t('Fewer than 3 themes can be reported.', 'يمكن عرض أقل من 3 محاور فقط.')); }
      return { errors: e, warnings: w };
    }
  };

  CUR['09-4'] = {
    qualifier: function () { return ''; }, hasCalc: true,
    fields: [
      F('findings', 'Survey findings', 'نتائج الاستبيان', { type: 'textarea', required: true, max: 1200, example: ['Workload during tender peaks is the weakest theme (3.1).', 'عبء العمل في ذروة المناقصات أضعف محور (3.1).'] }),
      dateF('startDate', 'Plan starts', 'بداية الخطة', true, '2027-04-01'),
      F('why', 'Why these priorities and not others', 'لماذا هذه الأولويات دون غيرها', { type: 'textarea', max: 700 }),
      F('actions', 'Actions (maximum 3)', 'الإجراءات (3 كحد أقصى)', { type: 'rows', required: true, minRows: 1, maxRows: 3, columns: [{ key: 'change', label: ['What exactly changes', 'ما الذي يتغير بالضبط'], type: 'text', max: 200 }, { key: 'owner', label: ['Owner', 'المسؤول'], type: 'text', max: 60 }, { key: 'date', label: ['Date', 'التاريخ'], type: 'date' }, { key: 'budget', label: ['Budget (EGP, 0 if none)', 'الميزانية (جنيه)'], type: 'number', min: 0, max: 1e8 }, { key: 'measure', label: ['Measure in next pulse', 'القياس في الاستطلاع القادم'], type: 'text', max: 160 }, { key: 'fallback', label: ['What we say if we cannot do it', 'ما نقوله إن لم نستطع'], type: 'text', max: 200 }] }),
      F('said', '"You said, we did" message', 'رسالة "قلتم، فعلنا"', { type: 'textarea', max: 900, example: ['You told us workload peaks during tenders. From May we protect one no-meeting afternoon each tender week.', 'أخبرتمونا أن عبء العمل يرتفع أثناء المناقصات. ابتداءً من مايو نحمي عصرًا بلا اجتماعات في كل أسبوع مناقصة.'] }), F('wont', 'What we will not change, and why', 'ما لن نغيّره ولماذا', { type: 'textarea', max: 500, example: ['We cannot move tender deadlines, which are set by clients.', 'لا نستطيع تغيير مواعيد المناقصات التي يحددها العملاء.'] })
    ],
    example: { actions: [{ change: ['Protect a no-meeting afternoon during tender weeks', 'حماية عصر بلا اجتماعات خلال أسابيع المناقصات'], owner: ['Tendering Manager', 'مدير المناقصات'], date: '2027-05-01', budget: '0', measure: ['Workload score up by 0.3', 'ارتفاع درجة عبء العمل 0.3'], fallback: ['We will explain what blocked it and try again next quarter', 'سنشرح العائق ونحاول في الربع القادم'] }] },
    slotLabels: [['Survey findings', 'نتائج الاستبيان']], slots: function (v) { return [v.findings]; },
    live: function (v, l) { var t = B(l), n = nonEmpty(v.actions, 'change').length; return n ? t(n + ' of 3 actions' + (v.startDate ? ' · 90-day limit: ' + D(addDays(v.startDate, 90), 'en') : ''), n + ' من 3 إجراءات' + (v.startDate ? ' · حد 90 يومًا: ' + D(addDays(v.startDate, 90), 'ar') : '')) : ''; },
    doc: function (v, l) {
      var t = B(l), o = [], a = nonEmpty(v.actions, 'change');
      o.push('# ' + t('Action plan', 'خطة العمل'));
      o.push('## ' + t('Findings', 'النتائج'), plain(v.findings));
      if (v.why) o.push('## ' + t('Why these priorities', 'لماذا هذه الأولويات'), plain(v.why));
      o.push(tableLines([[t('#', '#'), t('What changes', 'ما يتغير'), t('Owner', 'المسؤول'), t('Date', 'التاريخ'), t('Budget (EGP)', 'الميزانية (جنيه)'), t('Measure', 'القياس'), t('If we cannot do it', 'إن لم نستطع')]].concat(a.map(function (r, i) { return [String(i + 1), r.change, r.owner, D(r.date, l), r.budget, r.measure, r.fallback]; }))));
      o.push('## ' + t('You said, we did', 'قلتم، فعلنا'), v.said ? plain(v.said) : t('[Write the message]', '[اكتب الرسالة]'));
      if (v.wont) o.push('## ' + t('What we will not change', 'ما لن نغيّره'), plain(v.wont));
      o.push('## ' + t('Manager 30-minute conversation guide', 'دليل حوار المدير (30 دقيقة)'), tableLines([[t('Minutes', 'الدقائق'), t('Step', 'الخطوة')], ['00–05', t('Explain why we ran the survey and what it covers', 'اشرح سبب الاستبيان وما يغطيه')], ['05–15', t('Share your team\'s results, good and difficult', 'اعرض نتائج فريقك الجيدة والصعبة')], ['15–25', t('Ask: what do you recognise, and what is missing?', 'اسأل: ما الذي تتعرفون عليه وما الناقص؟')], ['25–30', t('Agree one thing the team will try and how you will follow up', 'اتفقوا على أمر واحد وكيف ستتابعون')]]));
      return o.join('\n\n');
    },
    validate: function (v, l) {
      var t = B(l), e = rowErrs(v.actions, 'actions', 'change', ['owner', 'date', 'budget', 'measure', 'fallback'], t('Describe what changes.', 'صِف ما الذي يتغير.')).concat(numRange(v.actions, 'actions', 'budget', 0, 1e8, t('Enter 0 or more.', 'أدخل 0 أو أكثر.'))), w = [], s = dparse(v.startDate);
      if (nonEmpty(v.actions, 'change').length > 3) e.push({ key: 'actions', msg: t('Choose at most 3 priorities.', 'اختر 3 أولويات كحد أقصى.') });
      (v.actions || []).forEach(function (r, i) { if (!r.change) return; if (!r.owner) e.push({ key: 'actions', row: i, col: 'owner', msg: t('Every action needs an owner.', 'كل إجراء يحتاج مسؤولًا.') }); if (!r.date) e.push({ key: 'actions', row: i, col: 'date', msg: t('Every action needs a date.', 'كل إجراء يحتاج تاريخًا.') }); else if (isFinite(s) && (dparse(r.date) < s)) e.push({ key: 'actions', row: i, col: 'date', msg: t('The date is before the plan starts.', 'التاريخ قبل بداية الخطة.') }); else if (isFinite(s) && dparse(r.date) > s + 90 * 864e5) w.push(t('"' + r.change + '" lands after 90 days. Employees may not see it change in time.', '"' + r.change + '" بعد 90 يومًا وقد لا يلمس الموظفون التغيير في الوقت المناسب.')); if (!r.measure) w.push(t('"' + r.change + '" has no measure for the next pulse.', '"' + r.change + '" بلا قياس في الاستطلاع القادم.')); if (!r.fallback) w.push(t('"' + r.change + '": say what you will tell employees if you cannot do it.', '"' + r.change + '": اذكر ما ستخبر به الموظفين إن لم تستطع.')); });
      if (!e.length && v.said && !v.wont) w.push(t('Add what you will not change. Employees notice what is missing.', 'أضف ما لن تغيّره. الموظفون يلاحظون ما يُغفَل.'));
      return { errors: e, warnings: w.slice(0, 6).concat(privWarn(t, [v.said, v.findings])) };
    }
  };

  // ---------- Policies (08) and people reports (10) ----------
  var LEGAL_TRIGGER = /dismiss|terminat|probation|overtime|working hours|salary deduction|deduct|leave|maternity|insurance|notice period|end of service|disciplin|suspend|فصل|إنهاء|تجربة|إضافي|ساعات العمل|خصم|إجازة|أمومة|تأمين|إخطار|جزاء|إيقاف/i;
  PH.calc.policyLegal = function (rows) {
    var list = nonEmpty(rows, 'text'), flagged = [], suspect = [];
    list.forEach(function (r, i) { if (r.legal === 'yes') flagged.push(i + 1); else if (LEGAL_TRIGGER.test(r.text)) suspect.push(i + 1); });
    return { count: list.length, flagged: flagged, suspect: suspect };
  };
  var LEG = [{ v: 'yes', l: ['Depends on labour law [LEGAL CHECK]', 'يعتمد على قانون العمل [مراجعة قانونية]'] }, { v: 'no', l: ['No legal dependency', 'لا اعتماد قانوني'] }];

  CUR['08-1'] = {
    qualifier: function (v) { return v.name; }, hasCalc: true,
    fields: [
      F('name', 'Policy name', 'اسم السياسة', { required: true, max: 100, example: ['Remote Work Policy', 'سياسة العمل عن بعد'] }), F('problem', 'Problem or requirement', 'المشكلة أو المتطلب', { type: 'textarea', required: true, max: 600, example: ['Staff ask to work from home on tender-free days; we need clear rules.', 'يطلب الموظفون العمل من المنزل في أيام خلو المناقصات ونحتاج قواعد واضحة.'] }),
      F('who', 'Applies to', 'تنطبق على', { required: true, max: 120, example: ['Office-based employees after probation', 'موظفو المكتب بعد انتهاء فترة التجربة'] }),
      F('purpose', 'Purpose', 'الغرض', { type: 'textarea', max: 400 }), F('scope', 'Scope', 'النطاق', { type: 'textarea', max: 400 }),
      F('defs', 'Definitions', 'التعريفات', { type: 'rows', minRows: 1, maxRows: 10, columns: [{ key: 'term', label: ['Term', 'المصطلح'], type: 'text', max: 60 }, { key: 'meaning', label: ['Plain-language meaning', 'المعنى بلغة بسيطة'], type: 'text', max: 200 }] }),
      F('stmts', 'Policy statements', 'بنود السياسة', { type: 'rows', required: true, minRows: 1, maxRows: 30, columns: [{ key: 'text', label: ['Statement', 'البند'], type: 'text', max: 300 }, { key: 'legal', label: ['Legal dependency', 'الاعتماد القانوني'], type: 'select', options: LEG }] }),
      F('resEmp', 'Employee responsibilities', 'مسؤوليات الموظف', { type: 'textarea', max: 400 }), F('resMgr', 'Manager responsibilities', 'مسؤوليات المدير', { type: 'textarea', max: 400 }), F('resHr', 'HR responsibilities', 'مسؤوليات الموارد البشرية', { type: 'textarea', max: 400 }),
      F('steps', 'Procedure, step by step', 'الإجراء خطوة بخطوة', { type: 'rows', minRows: 1, maxRows: 15, columns: [{ key: 'step', label: ['Step', 'الخطوة'], type: 'text', max: 200 }] }),
      F('exceptions', 'Exceptions', 'الاستثناءات', { type: 'textarea', max: 400 }), F('approver', 'Who approves exceptions', 'من يعتمد الاستثناءات', { max: 80 }), F('breach', 'Consequences of breach', 'عواقب المخالفة', { type: 'textarea', max: 400 }), F('related', 'Related documents', 'مستندات ذات صلة', { max: 200 }),
      F('owner', 'Policy owner (role)', 'مالك السياسة (الدور)', { max: 80 }), dateF('effective', 'Effective date', 'تاريخ السريان', false, '2027-04-01'), dateF('review', 'Review date', 'تاريخ المراجعة', false, '2028-04-01')
    ],
    example: { stmts: [{ text: ['Employees may work remotely up to two days a week with manager approval.', 'يجوز للموظف العمل عن بعد حتى يومين أسبوعيًا بموافقة المدير.'], legal: 'no' }, { text: ['Remote days do not change working hours or leave entitlements.', 'لا تغيّر أيام العمل عن بعد ساعات العمل أو استحقاقات الإجازات.'], legal: 'yes' }] },
    slotLabels: [['Policy name', 'اسم السياسة'], ['Problem or requirement', 'المشكلة أو المتطلب'], ['Applies to', 'تنطبق على']], slots: function (v) { return [v.name, v.problem, v.who]; },
    live: function (v, l) { var t = B(l), c = PH.calc.policyLegal(v.stmts); return c.count ? t(c.count + ' statement(s) · ' + c.flagged.length + ' marked for legal check' + (c.suspect.length ? ' · ' + c.suspect.length + ' may need it ⚠' : ''), c.count + ' بند · ' + c.flagged.length + ' معلَّم للمراجعة القانونية' + (c.suspect.length ? ' · ' + c.suspect.length + ' قد يحتاجها ⚠' : '')) : ''; },
    doc: function (v, l) {
      var t = B(l), o = [], st = nonEmpty(v.stmts, 'text'), flagged = [];
      o.push('# ' + t('Policy', 'سياسة') + ' — ' + plain(v.name));
      o.push('## 1. ' + t('Purpose', 'الغرض'), v.purpose ? plain(v.purpose) : plain(v.problem), '## 2. ' + t('Scope', 'النطاق'), v.scope ? plain(v.scope) : t('Applies to: ', 'تنطبق على: ') + plain(v.who));
      var d = nonEmpty(v.defs, 'term'); if (d.length) o.push('## 3. ' + t('Definitions', 'التعريفات'), tableLines([[t('Term', 'المصطلح'), t('Meaning', 'المعنى')]].concat(d.map(function (r) { return [r.term, r.meaning]; }))));
      o.push('## 4. ' + t('Policy statements', 'بنود السياسة'), st.map(function (r, i) { var tag = r.legal === 'yes' ? ' [LEGAL CHECK]' : ''; if (tag) flagged.push((i + 1) + '. ' + r.text); return '4.' + (i + 1) + ' ' + plain(r.text) + tag; }).join('\n\n'));
      o.push('## 5. ' + t('Responsibilities', 'المسؤوليات'), bullets([v.resEmp ? t('Employee: ', 'الموظف: ') + v.resEmp : '', v.resMgr ? t('Manager: ', 'المدير: ') + v.resMgr : '', v.resHr ? t('HR: ', 'الموارد البشرية: ') + v.resHr : ''].filter(Boolean).join('\n')) || t('[Add responsibilities]', '[أضف المسؤوليات]'));
      var s = nonEmpty(v.steps, 'step'); o.push('## 6. ' + t('Procedure', 'الإجراء'), s.length ? s.map(function (r, i) { return (i + 1) + '. ' + plain(r.step); }).join('\n\n') : t('[Add the steps]', '[أضف الخطوات]'));
      o.push('## 7. ' + t('Exceptions', 'الاستثناءات'), (v.exceptions ? plain(v.exceptions) : t('[Add exceptions or write "none"]', '[أضف الاستثناءات أو اكتب "لا يوجد"]')) + (v.approver ? '\n\n' + t('Approved by: ', 'يعتمدها: ') + v.approver : ''));
      o.push('## 8. ' + t('Consequences of breach', 'عواقب المخالفة'), v.breach ? plain(v.breach) : t('[Add consequences]', '[أضف العواقب]'));
      if (v.related) o.push('## 9. ' + t('Related documents', 'مستندات ذات صلة'), plain(v.related));
      o.push(tableLines([[t('Item', 'البند'), t('Detail', 'التفاصيل')], [t('Owner', 'المالك'), v.owner || ''], [t('Effective date', 'تاريخ السريان'), D(v.effective, l)], [t('Review date', 'تاريخ المراجعة'), D(v.review, l)], [t('Status', 'الحالة'), t('Draft until HR and legal counsel approve', 'مسودة حتى تعتمدها الموارد البشرية والمستشار القانوني')]].filter(function (r, k) { return k === 0 || r[1]; })));
      o.push('## ' + t('Legal check list for counsel', 'قائمة المراجعة القانونية للمستشار'), flagged.length ? bullets(flagged.join('\n')) : t('No statement has been marked yet. Counsel should still review the whole policy.', 'لم يُعلَّم أي بند بعد. وعلى المستشار مراجعة السياسة كاملة.'));
      return o.join('\n\n');
    },
    validate: function (v, l) {
      var t = B(l), e = rowErrs(v.stmts, 'stmts', 'text', ['legal'], t('Write the statement.', 'اكتب البند.')).concat(rowErrs(v.defs, 'defs', 'term', ['meaning'], t('Enter the term.', 'أدخل المصطلح.')), rowErrs(v.steps, 'steps', 'step', [], t('Write the step.', 'اكتب الخطوة.'))), w = [], s = dparse(v.effective), r = dparse(v.review);
      if (isFinite(s) && isFinite(r) && r <= s) e.push({ key: 'review', msg: t('The review date must be after the effective date.', 'يجب أن يكون تاريخ المراجعة بعد تاريخ السريان.') });
      (v.stmts || []).forEach(function (x, i) { if (x.text && !x.legal) e.push({ key: 'stmts', row: i, col: 'legal', msg: t('Say whether this statement depends on labour law.', 'حدد هل يعتمد هذا البند على قانون العمل.') }); });
      if (!e.length) { var c = PH.calc.policyLegal(v.stmts); if (c.suspect.length) w.push(t('Statement(s) ' + c.suspect.join(', ') + ' mention a topic that labour law usually covers but are not marked for legal check.', 'البنود ' + c.suspect.join('، ') + ' تتناول موضوعًا يغطيه قانون العمل عادة لكنها غير معلَّمة للمراجعة القانونية.')); if (v.breach && LEGAL_TRIGGER.test(v.breach) && !c.flagged.length) w.push(t('Consequences mention dismissal or discipline. Have counsel confirm them.', 'العواقب تذكر الفصل أو التأديب. اطلب تأكيد المستشار.')); [['resEmp', 'Employee responsibilities', 'مسؤوليات الموظف'], ['resMgr', 'Manager responsibilities', 'مسؤوليات المدير'], ['resHr', 'HR responsibilities', 'مسؤوليات الموارد البشرية'], ['owner', 'Policy owner', 'مالك السياسة'], ['effective', 'Effective date', 'تاريخ السريان'], ['review', 'Review date', 'تاريخ المراجعة']].forEach(function (k) { if (!v[k[0]] && w.length < 6) w.push(t('Not filled in yet: ' + k[1], 'لم يُملأ بعد: ' + k[2])); }); }
      return { errors: e, warnings: w };
    }
  };

  var SEV = [{ v: 'high', l: ['High', 'مرتفعة'] }, { v: 'medium', l: ['Medium', 'متوسطة'] }, { v: 'low', l: ['Low', 'منخفضة'] }];
  var OVR = [{ v: 'ready', l: ['Ready for counsel', 'جاهزة للمستشار'] }, { v: 'changes', l: ['Needs changes', 'تحتاج تعديلات'] }, { v: 'rewrite', l: ['Needs legal rewrite', 'تحتاج إعادة صياغة قانونية'] }];
  CUR['08-2'] = {
    qualifier: function (v) { return v.policy; }, hasCalc: true,
    fields: [
      F('policy', 'Policy reviewed', 'السياسة محل المراجعة', { required: true, max: 100, example: ['Remote Work Policy', 'سياسة العمل عن بعد'] }),
      F('text', 'Policy text to review (paste)', 'نص السياسة للمراجعة (الصق)', { type: 'textarea', required: true, max: 6000, example: ['1. Employees may work remotely two days a week.\n2. Remote days may be cancelled at any time without notice.', '1. يجوز العمل عن بعد يومين أسبوعيًا.\n2. يجوز إلغاء أيام العمل عن بعد في أي وقت دون إخطار.'] }),
      F('issues', 'Issues found', 'المسائل المرصودة', { type: 'rows', required: true, minRows: 1, maxRows: 30, columns: [{ key: 'issue', label: ['Statement or issue', 'البند أو المسألة'], type: 'text', max: 250 }, { key: 'sev', label: ['Severity', 'الخطورة'], type: 'select', options: SEV }, { key: 'why', label: ['Why it matters', 'لماذا يهم'], type: 'text', max: 250 }, { key: 'fix', label: ['Proposed wording', 'الصياغة المقترحة'], type: 'text', max: 300 }, { key: 'legal', label: ['Confirm with legal?', 'تأكيد من القانونيين؟'], type: 'select', options: YN }] }),
      F('missing', 'Missing elements', 'عناصر ناقصة', { type: 'textarea', max: 600 }), F('overall', 'Overall (your judgement)', 'التقييم العام (حكمك)', { type: 'select', required: true, options: OVR })
    ],
    example: { overall: 'changes', issues: [{ issue: ['"Remote days may be cancelled at any time without notice"', '"يجوز إلغاء أيام العمل عن بعد في أي وقت دون إخطار"'], sev: 'medium', why: ['May conflict with agreed working terms', 'قد يتعارض مع شروط العمل المتفق عليها'], fix: ['"Remote days may be changed with 5 working days\' notice"', '"يجوز تعديل أيام العمل عن بعد بإخطار 5 أيام عمل"'], legal: 'yes' }] },
    slotLabels: [['Policy text', 'نص السياسة']], slots: function (v) { return [v.text]; },
    live: function (v, l) { var t = B(l), c = sevCount(v.issues); return c.n ? t(c.n + ' issue(s): ' + c.high + ' high, ' + c.medium + ' medium, ' + c.low + ' low', c.n + ' مسألة: ' + c.high + ' مرتفعة، ' + c.medium + ' متوسطة، ' + c.low + ' منخفضة') : ''; },
    doc: function (v, l) {
      var t = B(l), o = [], i = nonEmpty(v.issues, 'issue'), order = { high: 0, medium: 1, low: 2 };
      i = i.slice().sort(function (a, b) { return (order[a.sev] == null ? 3 : order[a.sev]) - (order[b.sev] == null ? 3 : order[b.sev]); });
      o.push('# ' + t('Legal review', 'مراجعة قانونية') + ' — ' + plain(v.policy));
      o.push(t('This is a first filter prepared by HR, not legal advice. Legal counsel approves the policy.', 'هذه تصفية أولية من الموارد البشرية وليست استشارة قانونية. والمستشار القانوني هو من يعتمد السياسة.'));
      o.push(tableLines([[t('Issue', 'المسألة'), t('Severity', 'الخطورة'), t('Why', 'السبب'), t('Proposed wording', 'الصياغة المقترحة'), t('Confirm with legal', 'تأكيد قانوني')]].concat(i.map(function (r) { return [r.issue, r.sev ? opt(SEV, r.sev, l) : '', r.why, r.fix, r.legal ? opt(YN, r.legal, l) : '']; }))));
      if (v.missing) o.push('## ' + t('Missing elements', 'عناصر ناقصة'), plain(v.missing));
      o.push('## ' + t('Overall', 'التقييم العام'), v.overall ? opt(OVR, v.overall, l) : t('[Choose]', '[اختر]'));
      return o.join('\n\n');
    },
    validate: function (v, l) {
      var t = B(l), e = rowErrs(v.issues, 'issues', 'issue', ['sev', 'why', 'fix', 'legal'], t('Describe the issue.', 'صِف المسألة.')), w = [], c = sevCount(v.issues);
      (v.issues || []).forEach(function (r, k) { if (r.issue && !r.sev) e.push({ key: 'issues', row: k, col: 'sev', msg: t('Choose a severity.', 'اختر الخطورة.') }); if (r.issue && !r.fix) e.push({ key: 'issues', row: k, col: 'fix', msg: t('Propose compliant wording.', 'اقترح صياغة متوافقة.') }); });
      if (v.overall === 'ready' && c.high) e.push({ key: 'overall', msg: t('A policy with high-severity issues cannot be "ready for counsel".', 'سياسة بها مسائل عالية الخطورة لا يمكن أن تكون "جاهزة للمستشار".') });
      if (!e.length) { if (v.overall === 'ready' && c.medium) w.push(t('Medium issues remain. Consider "Needs changes".', 'ما زالت هناك مسائل متوسطة. فكّر في "تحتاج تعديلات".')); if (c.high > 2 && v.overall === 'changes') w.push(t('Several high issues. Consider "Needs legal rewrite".', 'مسائل عالية متعددة. فكّر في "تحتاج إعادة صياغة قانونية".')); if (v.overall === 'rewrite' && !c.high) w.push(t('No high-severity issue is listed. Check the overall rating.', 'لا توجد مسألة عالية الخطورة. راجع التقييم العام.')); }
      return { errors: e, warnings: w };
    }
  };
  function sevCount(rows) { var c = { n: 0, high: 0, medium: 0, low: 0 }; nonEmpty(rows, 'issue').forEach(function (r) { c.n++; if (c[r.sev] != null) c[r.sev]++; }); return c; }

  var EXISTS = [{ v: 'yes', l: ['Yes', 'نعم'] }, { v: 'part', l: ['Partly', 'جزئيًا'] }, { v: 'no', l: ['No', 'لا'] }];
  var RISK = [{ v: 'high', l: ['High', 'مرتفع'] }, { v: 'medium', l: ['Medium', 'متوسط'] }, { v: 'low', l: ['Low', 'منخفض'] }];
  var EFF = [{ v: 's', l: ['Small', 'صغير'] }, { v: 'm', l: ['Medium', 'متوسط'] }, { v: 'l', l: ['Large', 'كبير'] }];
  PH.calc.handbook = function (rows) {
    var rk = { high: 0, medium: 1, low: 2 }, ef = { s: 0, m: 1, l: 2 };
    var miss = nonEmpty(rows, 'chapter').filter(function (r) { return r.exists === 'no' || r.exists === 'part'; });
    miss.sort(function (a, b) { return (rk[a.risk] == null ? 3 : rk[a.risk]) - (rk[b.risk] == null ? 3 : rk[b.risk]) || (ef[a.effort] == null ? 3 : ef[a.effort]) - (ef[b.effort] == null ? 3 : ef[b.effort]); });
    return { missing: miss, total: nonEmpty(rows, 'chapter').length };
  };
  PH.calc.countItems = function (s) { return String(s || '').split(/[;\n،,]/).map(function (x) { return x.trim(); }).filter(Boolean).length; };
  CUR['08-3'] = {
    qualifier: function () { return ''; }, hasCalc: true,
    fields: [
      F('existing', 'Existing policies', 'السياسات القائمة', { type: 'textarea', max: 800, example: ['Attendance policy; Code of conduct', 'سياسة الحضور؛ مدونة السلوك'] }),
      F('chapters', 'Chapters', 'الفصول', { type: 'rows', required: true, minRows: 1, maxRows: 20, columns: [{ key: 'chapter', label: ['Chapter', 'الفصل'], type: 'text', max: 80 }, { key: 'purpose', label: ['One-line purpose', 'الغرض في سطر'], type: 'text', max: 160 }, { key: 'policies', label: ['Policies (4 to 6, separate with ;)', 'السياسات (4 إلى 6، افصل بـ ؛)'], type: 'text', max: 400 }, { key: 'exists', label: ['Exists?', 'موجودة؟'], type: 'select', options: EXISTS }, { key: 'risk', label: ['Risk if missing', 'الخطر عند الغياب'], type: 'select', options: RISK }, { key: 'effort', label: ['Effort to write', 'جهد الكتابة'], type: 'select', options: EFF }] })
    ],
    defaults: { chapters: [['Welcome and values', 'الترحيب والقيم'], ['Employment basics', 'أساسيات التوظيف'], ['Pay and benefits', 'الأجور والمزايا'], ['Leave', 'الإجازات'], ['Conduct and ethics', 'السلوك والأخلاقيات'], ['Confidentiality and data protection', 'السرية وحماية البيانات'], ['Safety and site rules', 'السلامة وقواعد المواقع'], ['Remote and hybrid work', 'العمل عن بعد والهجين'], ['Performance and development', 'الأداء والتطوير'], ['Discipline and grievance', 'التأديب والتظلم'], ['Anti-harassment', 'مكافحة التحرش'], ['Use of IT and AI tools', 'استخدام أدوات التقنية والذكاء الاصطناعي'], ['Leaving the company', 'ترك الشركة']].map(function (c) { return { chapter: c }; }) },
    slotLabels: [['Existing policies', 'السياسات القائمة']], slots: function (v) { return [v.existing]; },
    live: function (v, l) { var t = B(l), c = PH.calc.handbook(v.chapters); return c.total ? t(c.total + ' chapters · ' + c.missing.length + ' with missing or partial policies', c.total + ' فصل · ' + c.missing.length + ' بسياسات ناقصة أو جزئية') : ''; },
    doc: function (v, l) {
      var t = B(l), o = [], r = nonEmpty(v.chapters, 'chapter'), c = PH.calc.handbook(v.chapters);
      o.push('# ' + t('Employee handbook outline', 'مخطط دليل الموظف'));
      o.push(tableLines([['#', t('Chapter', 'الفصل'), t('Purpose', 'الغرض'), t('Policies', 'السياسات'), t('Exists?', 'موجودة؟'), t('Risk if missing', 'الخطر عند الغياب'), t('Effort', 'الجهد')]].concat(r.map(function (x, i) { return [String(i + 1), x.chapter, x.purpose, x.policies, x.exists ? opt(EXISTS, x.exists, l) : '', x.risk ? opt(RISK, x.risk, l) : '', x.effort ? opt(EFF, x.effort, l) : '']; }))));
      if (c.missing.length) o.push('## ' + t('Missing policies, ranked by risk', 'السياسات الناقصة مرتبة حسب الخطر'), c.missing.map(function (x, i) { return (i + 1) + '. ' + x.chapter + ' — ' + (x.risk ? opt(RISK, x.risk, l) : '?') + ' / ' + (x.effort ? opt(EFF, x.effort, l) : '?'); }).join('\n\n'));
      return o.join('\n\n');
    },
    validate: function (v, l) {
      var t = B(l), e = rowErrs(v.chapters, 'chapters', 'chapter', ['purpose', 'policies', 'exists', 'risk', 'effort'], t('Name the chapter.', 'اذكر الفصل.')), w = [];
      (v.chapters || []).forEach(function (x, i) { if (!x.chapter) return; if (!x.exists) e.push({ key: 'chapters', row: i, col: 'exists', msg: t('Say whether the policy exists.', 'حدد هل السياسة موجودة.') }); if ((x.exists === 'no' || x.exists === 'part') && (!x.risk || !x.effort)) e.push({ key: 'chapters', row: i, col: x.risk ? 'effort' : 'risk', msg: t('Missing policies need a risk and an effort estimate.', 'السياسات الناقصة تحتاج تقدير خطر وجهد.') }); });
      if (!e.length) { (v.chapters || []).forEach(function (x) { if (x.chapter && x.policies) { var n = PH.calc.countItems(x.policies); if ((n < 4 || n > 6) && w.length < 5) w.push(t('"' + x.chapter + '" lists ' + n + ' policies. Aim for 4 to 6.', '"' + x.chapter + '" فيه ' + n + ' سياسات والمستهدف من 4 إلى 6.')); } else if (x.chapter && w.length < 5) w.push(t('"' + x.chapter + '" has no policies listed.', '"' + x.chapter + '" بلا سياسات.')); }); }
      return { errors: e, warnings: w };
    }
  };

  CUR['08-3'].example = { chapters: CUR['08-3'].defaults.chapters.map(function (r, i) { return { chapter: r.chapter, purpose: ['Sets out the rules for this area', 'يحدد القواعد في هذا المجال'], policies: 'Policy 1; Policy 2; Policy 3; Policy 4', exists: i < 3 ? 'yes' : (i < 6 ? 'part' : 'no'), risk: ['high', 'medium', 'low'][i % 3], effort: ['s', 'm', 'l'][i % 3] }; }) };

  // --- 10-1 Headcount report ---
  PH.calc.headcount = function (rows, asOf, open) {
    var list = nonEmpty(rows, 'dept').map(function (r) {
      var s = num(r.start), j = num(r.joiners) || 0, lv = num(r.leavers) || 0, ti = num(r.tin) || 0, to = num(r.tout) || 0, b = num(r.budget), end = isFinite(s) ? s + j - lv + ti - to : null;
      var variance = end != null && isFinite(b) ? end - b : null, pct = variance != null && b > 0 ? r2(variance / b * 100) : null;
      return { dept: r.dept, start: isFinite(s) ? s : null, joiners: j, leavers: lv, tin: ti, tout: to, end: end, budget: isFinite(b) ? b : null, variance: variance, pct: pct, flag: pct != null && Math.abs(pct) > 10 };
    });
    var tot = { start: 0, joiners: 0, leavers: 0, end: 0, budget: 0 }; list.forEach(function (x) { tot.start += x.start || 0; tot.joiners += x.joiners; tot.leavers += x.leavers; tot.end += x.end || 0; tot.budget += x.budget || 0; });
    var days = nonEmpty(open, 'role').map(function (r) { var a = dparse(r.opened), b = dparse(asOf); return { role: r.role, dept: r.dept || '', days: isFinite(a) && isFinite(b) && b >= a ? Math.round((b - a) / 864e5) : null }; });
    return { list: list, tot: tot, open: days };
  };
  CUR['10-1'] = {
    qualifier: function (v) { return v.month; }, hasCalc: true,
    fields: [
      F('month', 'Month', 'الشهر', { required: true, max: 40, example: ['March 2027', 'مارس 2027'] }), dateF('asOf', 'Report date (for days open)', 'تاريخ التقرير (لحساب الأيام المفتوحة)', true, '2027-03-31'),
      F('depts', 'Headcount by department (no names)', 'العدد حسب الإدارة (دون أسماء)', { type: 'rows', required: true, minRows: 1, maxRows: 20, columns: [{ key: 'dept', label: ['Department', 'الإدارة'], type: 'text', max: 60 }, { key: 'start', label: ['Start of month', 'بداية الشهر'], type: 'number', min: 0, max: 100000 }, { key: 'joiners', label: ['Joiners', 'المنضمون'], type: 'number', min: 0, max: 100000 }, { key: 'leavers', label: ['Leavers', 'المغادرون'], type: 'number', min: 0, max: 100000 }, { key: 'tin', label: ['Transfers in', 'منقولون إليها'], type: 'number', min: 0, max: 100000 }, { key: 'tout', label: ['Transfers out', 'منقولون منها'], type: 'number', min: 0, max: 100000 }, { key: 'budget', label: ['Approved budget', 'العدد المعتمد'], type: 'number', min: 0, max: 100000 }] }),
      F('open', 'Open roles', 'الوظائف الشاغرة', { type: 'rows', minRows: 1, maxRows: 20, columns: [{ key: 'role', label: ['Role', 'الوظيفة'], type: 'text', max: 80 }, { key: 'dept', label: ['Department', 'الإدارة'], type: 'text', max: 60 }, { key: 'opened', label: ['Opened on', 'فُتحت في'], type: 'date' }] }),
      F('lastMonth', 'Total headcount at the end of last month', 'إجمالي العدد في نهاية الشهر السابق', { type: 'number', min: 0, max: 100000 }), F('lastYear', 'Total headcount, same month last year', 'إجمالي العدد في الشهر نفسه العام الماضي', { type: 'number', min: 0, max: 100000 }),
      F('dq', 'Data quality notes', 'ملاحظات جودة البيانات', { type: 'textarea', max: 600 })
    ],
    example: { depts: [{ dept: ['Tendering', 'المناقصات'], start: '8', joiners: '1', leavers: '0', tin: '0', tout: '0', budget: '10' }, { dept: ['Sales', 'المبيعات'], start: '14', joiners: '0', leavers: '2', tin: '1', tout: '0', budget: '15' }, { dept: ['Finance', 'المالية'], start: '6', joiners: '0', leavers: '0', tin: '0', tout: '1', budget: '5' }], open: [{ role: ['Tendering Engineer', 'مهندس مناقصات'], dept: ['Tendering', 'المناقصات'], opened: '2027-02-01' }], lastMonth: '28', lastYear: '24' },
    slotLabels: [['Month', 'الشهر']], slots: function (v) { return [v.month]; },
    live: function (v, l) { var t = B(l), c = PH.calc.headcount(v.depts, v.asOf, v.open), f = c.list.filter(function (x) { return x.flag; }).length; return c.list.length ? t('End ' + c.tot.end + ' vs budget ' + c.tot.budget + (f ? ' · ' + f + ' department(s) over 10% off ⚠' : ' ✓'), 'النهاية ' + c.tot.end + ' مقابل المعتمد ' + c.tot.budget + (f ? ' · ' + f + ' إدارة تجاوزت 10٪ ⚠' : ' ✓')) : ''; },
    doc: function (v, l) {
      var t = B(l), o = [], c = PH.calc.headcount(v.depts, v.asOf, v.open), f = c.list.filter(function (x) { return x.flag; });
      o.push('# ' + t('Headcount report', 'تقرير العدد') + ' — ' + plain(v.month));
      var sm = [t('Headcount moved from ' + c.tot.start + ' to ' + c.tot.end + ' (' + c.tot.joiners + ' joiners, ' + c.tot.leavers + ' leavers).', 'تحرك العدد من ' + c.tot.start + ' إلى ' + c.tot.end + ' (' + c.tot.joiners + ' منضمون، ' + c.tot.leavers + ' مغادرون).'), t('Approved budget is ' + c.tot.budget + '; variance is ' + (c.tot.end - c.tot.budget) + '.', 'العدد المعتمد ' + c.tot.budget + ' والفرق ' + (c.tot.end - c.tot.budget) + '.')];
      if (f.length) sm.push(t('More than 10% off budget: ' + f.map(function (x) { return x.dept + ' (' + x.pct + '%)'; }).join(', ') + '.', 'أكثر من 10٪ عن المعتمد: ' + f.map(function (x) { return x.dept + ' (' + x.pct + '٪)'; }).join('، ') + '.')); else sm.push(t('No department is more than 10% off its budget.', 'لا توجد إدارة تتجاوز 10٪ عن المعتمد.'));
      var ln = num(v.lastMonth), ly = num(v.lastYear); if (isFinite(ln)) sm.push(t('Versus last month: ' + (c.tot.end - ln >= 0 ? '+' : '') + (c.tot.end - ln) + '.', 'مقارنة بالشهر السابق: ' + (c.tot.end - ln >= 0 ? '+' : '') + (c.tot.end - ln) + '.')); if (isFinite(ly)) sm.push(t('Versus same month last year: ' + (c.tot.end - ly >= 0 ? '+' : '') + (c.tot.end - ly) + '.', 'مقارنة بالشهر نفسه العام الماضي: ' + (c.tot.end - ly >= 0 ? '+' : '') + (c.tot.end - ly) + '.'));
      o.push('## ' + t('Summary', 'الملخص'), bullets(sm.slice(0, 5).join('\n')));
      o.push(tableLines([[t('Department', 'الإدارة'), t('Start', 'البداية'), t('Joiners', 'المنضمون'), t('Leavers', 'المغادرون'), t('Transfers (in/out)', 'النقل (داخل/خارج)'), t('End', 'النهاية'), t('Budget', 'المعتمد'), t('Variance', 'الفرق'), t('Flag', 'تنبيه')]].concat(c.list.map(function (x) { return [x.dept, x.start == null ? '' : x.start, x.joiners, x.leavers, x.tin + '/' + x.tout, x.end == null ? '' : x.end, x.budget == null ? '' : x.budget, x.variance == null ? '' : x.variance, x.flag ? t('Over 10%', 'أكثر من 10٪') : '']; }).concat([[t('Total', 'الإجمالي'), c.tot.start, c.tot.joiners, c.tot.leavers, '', c.tot.end, c.tot.budget, c.tot.end - c.tot.budget, '']]))));
      if (c.open.length) o.push('## ' + t('Open roles', 'الوظائف الشاغرة'), tableLines([[t('Role', 'الوظيفة'), t('Department', 'الإدارة'), t('Days open', 'الأيام المفتوحة')]].concat(c.open.map(function (x) { return [x.role, x.dept, x.days == null ? '' : x.days]; }))));
      o.push('## ' + t('Chart to build in Excel', 'مخطط يمكن بناؤه في إكسل'), t('Clustered columns: end headcount and approved budget for each department. Add a line for the variance.', 'أعمدة متجاورة: العدد في النهاية والعدد المعتمد لكل إدارة، مع خط للفرق.'));
      o.push('## ' + t('Data quality notes', 'ملاحظات جودة البيانات'), v.dq ? plain(v.dq) : t('None recorded.', 'لا توجد.'));
      return o.join('\n\n');
    },
    xlsx: function (v, l, meta) {
      var t = B(l), c = PH.calc.headcount(v.depts, v.asOf, v.open), R = [];
      R.push([{ v: t('Headcount report', 'تقرير العدد') + ' — ' + (v.month || ''), s: 'title' }]); R.push([{ v: t('Status: ', 'الحالة: ') + meta.status, s: 'note' }]); R.push([]);
      R.push([t('Department', 'الإدارة'), t('Start', 'البداية'), t('Joiners', 'المنضمون'), t('Leavers', 'المغادرون'), t('Transfers in', 'نقل داخل'), t('Transfers out', 'نقل خارج'), t('End', 'النهاية'), t('Budget', 'المعتمد'), t('Variance', 'الفرق'), t('Variance %', 'الفرق ٪')].map(function (h) { return { v: h, s: 'head' }; }));
      var f = R.length + 1;
      c.list.forEach(function (x) { var n = R.length + 1; R.push([{ v: x.dept, s: 'cell' }, { v: x.start == null ? '' : x.start, s: 'cell' }, { v: x.joiners, s: 'cell' }, { v: x.leavers, s: 'cell' }, { v: x.tin, s: 'cell' }, { v: x.tout, s: 'cell' }, { f: 'B' + n + '+C' + n + '-D' + n + '+E' + n + '-F' + n, v: x.end == null ? '' : x.end, s: 'cell' }, { v: x.budget == null ? '' : x.budget, s: 'cell' }, { f: 'IF(H' + n + '="","",G' + n + '-H' + n + ')', v: x.variance == null ? '' : x.variance, s: 'cell' }, { f: 'IF(OR(H' + n + '="",H' + n + '=0),"",ROUND(I' + n + '/H' + n + '*100,1))', v: x.pct == null ? '' : x.pct, s: 'cell' }]); });
      var la = R.length; R.push([]);
      R.push([{ v: t('Total', 'الإجمالي'), s: 'bold' }].concat(['B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'].map(function (col, i) { var val = [c.tot.start, c.tot.joiners, c.tot.leavers, '', '', c.tot.end, c.tot.budget, c.tot.end - c.tot.budget][i]; return { f: 'SUM(' + col + f + ':' + col + la + ')', v: val, s: 'bold' }; })));
      R.push([]); R.push([{ v: t('Formulas: End = Start + Joiners − Leavers + Transfers in − Transfers out. Variance = End − Budget. Flag departments where |Variance %| > 10.', 'المعادلات: النهاية = البداية + المنضمون − المغادرون + النقل داخل − النقل خارج. الفرق = النهاية − المعتمد. نبّه عند |الفرق ٪| أكبر من 10.'), s: 'note' }]);
      return [{ name: t('Headcount', 'العدد'), rows: R, widths: [24, 9, 9, 9, 11, 11, 9, 10, 10, 11] }];
    },
    validate: function (v, l) {
      var t = B(l), e = rowErrs(v.depts, 'depts', 'dept', ['start', 'joiners', 'leavers', 'tin', 'tout', 'budget'], t('Name the department.', 'اذكر الإدارة.')).concat(rowErrs(v.open, 'open', 'role', ['dept', 'opened'], t('Name the role.', 'اذكر الوظيفة.'))), w = [], seen = {};
      (v.depts || []).forEach(function (r, i) { if (!r.dept) return; var k = PH.norm(r.dept); if (seen[k]) w.push(t('"' + r.dept + '" appears twice. Check for duplicate rows.', '"' + r.dept + '" مكرر. تحقق من الصفوف المكررة.')); seen[k] = 1; if (r.start === '' || r.start == null) e.push({ key: 'depts', row: i, col: 'start', msg: t('Enter the start-of-month headcount.', 'أدخل العدد في بداية الشهر.') }); if (r.budget === '' || r.budget == null) w.push(t('"' + r.dept + '" has no approved budget, so no variance can be shown.', '"' + r.dept + '" بلا عدد معتمد فلا يمكن حساب الفرق.')); });
      if (!e.length) { PH.calc.headcount(v.depts, v.asOf, v.open).list.forEach(function (x) { if (x.end != null && x.end < 0) e.push({ key: 'depts', msg: t('"' + x.dept + '" ends below zero. Check leavers and transfers.', '"' + x.dept + '" ينتهي بأقل من صفر. راجع المغادرين والنقل.') }); if (x.start != null && x.leavers + x.tout > x.start + x.joiners + x.tin) w.push(t('"' + x.dept + '" has more departures than people available.', '"' + x.dept + '" فيها مغادرون أكثر من المتاحين.')); }); (v.open || []).forEach(function (r) { if (r.role && dparse(r.opened) > dparse(v.asOf)) w.push(t('"' + r.role + '" opened after the report date.', '"' + r.role + '" فُتحت بعد تاريخ التقرير.')); }); var tr = 0, to = 0; (v.depts || []).forEach(function (r) { tr += num(r.tin) || 0; to += num(r.tout) || 0; }); if (tr !== to) w.push(t('Transfers in (' + tr + ') do not equal transfers out (' + to + '). Check the data.', 'النقل الداخل (' + tr + ') لا يساوي النقل الخارج (' + to + '). راجع البيانات.')); }
      return { errors: e, warnings: w.slice(0, 6) };
    }
  };

  // --- 10-4 People report template ---
  var CSTAT = [{ v: 'ok', l: ['OK', 'سليم'] }, { v: 'due', l: ['Due soon', 'مستحق قريبًا'] }, { v: 'over', l: ['Overdue', 'متأخر'] }];
  CUR['10-4'] = {
    qualifier: function (v) { return v.month; }, hasCalc: true,
    fields: [
      F('month', 'Month', 'الشهر', { required: true, max: 40, example: ['March 2027', 'مارس 2027'] }),
      F('kpis', 'Headline numbers', 'الأرقام الرئيسية', { type: 'rows', required: true, minRows: 1, maxRows: 8, columns: [{ key: 'metric', label: ['Metric', 'المؤشر'], type: 'text', max: 60 }, { key: 'value', label: ['This month', 'هذا الشهر'], type: 'text', max: 30 }, { key: 'prev', label: ['Last month', 'الشهر السابق'], type: 'text', max: 30 }] }),
      F('movement', 'Movement in the month', 'الحركة خلال الشهر', { type: 'textarea', max: 600 }),
      F('risks', 'Risks and actions', 'المخاطر والإجراءات', { type: 'rows', minRows: 1, maxRows: 8, columns: [{ key: 'risk', label: ['Risk', 'الخطر'], type: 'text', max: 160 }, { key: 'action', label: ['Action', 'الإجراء'], type: 'text', max: 160 }, { key: 'owner', label: ['Owner', 'المسؤول'], type: 'text', max: 60 }] }),
      F('pipeline', 'Hiring pipeline', 'مسار التوظيف', { type: 'textarea', max: 500 }),
      F('compliance', 'Compliance checks', 'فحوص الامتثال', { type: 'rows', minRows: 1, maxRows: 8, columns: [{ key: 'check', label: ['Check', 'الفحص'], type: 'text', max: 80 }, { key: 'status', label: ['Status', 'الحالة'], type: 'select', options: CSTAT }, { key: 'count', label: ['Items affected', 'عدد البنود'], type: 'number', min: 0, max: 100000 }] }),
      F('decisions', 'Decisions needed from management (3)', 'قرارات مطلوبة من الإدارة (3)', { type: 'rows', required: true, minRows: 1, maxRows: 3, columns: [{ key: 'decision', label: ['Decision', 'القرار'], type: 'text', max: 200 }, { key: 'by', label: ['Needed by', 'مطلوب قبل'], type: 'date' }] }),
      F('dict', 'Data dictionary', 'قاموس البيانات', { type: 'rows', required: true, minRows: 1, maxRows: 15, columns: [{ key: 'metric', label: ['Metric', 'المؤشر'], type: 'text', max: 60 }, { key: 'formula', label: ['Formula', 'المعادلة'], type: 'text', max: 200 }, { key: 'source', label: ['Source system', 'النظام المصدر'], type: 'text', max: 80 }, { key: 'owner', label: ['Owner', 'المسؤول'], type: 'text', max: 60 }] })
    ],
    defaults: {
      kpis: [{ metric: ['Headcount', 'العدد'] }, { metric: ['Attrition (annualised)', 'معدل الدوران (سنوي)'] }, { metric: ['Open roles', 'الوظائف الشاغرة'] }, { metric: ['Time to hire (days)', 'مدة التوظيف (أيام)'] }, { metric: ['Pulse score (1–5)', 'درجة الاستطلاع (1–5)'] }],
      compliance: [{ check: ['Contracts signed', 'العقود الموقعة'] }, { check: ['Insurance registration', 'التسجيل التأميني'] }, { check: ['Probation reviews due', 'مراجعات التجربة المستحقة'] }, { check: ['Mandatory training', 'التدريب الإلزامي'] }],
      dict: [{ metric: ['Headcount', 'العدد'], formula: ['Employees on payroll on the last day of the month', 'الموظفون على كشف الرواتب في آخر يوم من الشهر'], source: ['HR system', 'نظام الموارد البشرية'], owner: ['HR', 'الموارد البشرية'] }, { metric: ['Attrition (annualised)', 'معدل الدوران (سنوي)'], formula: ['Leavers in month ÷ average headcount × 12', 'المغادرون في الشهر ÷ متوسط العدد × 12'], source: ['HR system', 'نظام الموارد البشرية'], owner: ['HR', 'الموارد البشرية'] }, { metric: ['Time to hire (days)', 'مدة التوظيف (أيام)'], formula: ['Offer accepted date − role opened date, average', 'تاريخ قبول العرض − تاريخ فتح الوظيفة، المتوسط'], source: ['Recruitment tracker', 'متتبع التوظيف'], owner: ['HR', 'الموارد البشرية'] }, { metric: ['Pulse score (1–5)', 'درجة الاستطلاع (1–5)'], formula: ['Average of pulse answers, groups of 5 or more', 'متوسط إجابات الاستطلاع لمجموعات 5 فأكثر'], source: ['Pulse survey', 'استطلاع النبض'], owner: ['HR', 'الموارد البشرية'] }]
    },
    example: { kpis: [{ metric: ['Headcount', 'العدد'], value: '28', prev: '27' }, { metric: ['Attrition (annualised)', 'معدل الدوران (سنوي)'], value: '8%', prev: '7%' }, { metric: ['Open roles', 'الوظائف الشاغرة'], value: '2', prev: '3' }, { metric: ['Time to hire (days)', 'مدة التوظيف (أيام)'], value: '41', prev: '45' }, { metric: ['Pulse score (1–5)', 'درجة الاستطلاع (1–5)'], value: '3.7', prev: '3.8' }], movement: ['One joiner in Tendering, two leavers in Sales.', 'منضم واحد في المناقصات ومغادران في المبيعات.'], decisions: [{ decision: ['Approve a second Sales backfill', 'اعتماد بديل ثانٍ في المبيعات'], by: '2027-04-10' }], compliance: [{ check: ['Contracts signed', 'العقود الموقعة'], status: 'ok', count: '0' }, { check: ['Probation reviews due', 'مراجعات التجربة المستحقة'], status: 'due', count: '2' }] },
    slotLabels: [], slots: function () { return []; },
    live: function (v, l) { var t = B(l), n = PH.calc.words(reportText(v)); return n ? t(n + ' words (about ' + Math.ceil(n / 450) + ' of 2 pages)' + (n > 900 ? ' ⚠' : ' ✓'), n + ' كلمة (نحو ' + Math.ceil(n / 450) + ' من صفحتين)' + (n > 900 ? ' ⚠' : ' ✓')) : ''; },
    doc: function (v, l) {
      var t = B(l), o = [], k = nonEmpty(v.kpis, 'metric');
      o.push('# ' + t('People report', 'تقرير الموارد البشرية') + ' — ' + plain(v.month));
      o.push('## 1. ' + t('Headline numbers', 'الأرقام الرئيسية'), tableLines([[t('Metric', 'المؤشر'), t('This month', 'هذا الشهر'), t('Last month', 'الشهر السابق')]].concat(k.map(function (r) { return [r.metric, r.value, r.prev]; }))));
      o.push('## 2. ' + t('Movement in the month', 'الحركة خلال الشهر'), v.movement ? plain(v.movement) : t('[Add movement]', '[أضف الحركة]'));
      var r = nonEmpty(v.risks, 'risk'); o.push('## 3. ' + t('Risks and actions', 'المخاطر والإجراءات'), r.length ? tableLines([[t('Risk', 'الخطر'), t('Action', 'الإجراء'), t('Owner', 'المسؤول')]].concat(r.map(function (x) { return [x.risk, x.action, x.owner]; }))) : t('[Add risks]', '[أضف المخاطر]'));
      o.push('## 4. ' + t('Hiring pipeline', 'مسار التوظيف'), v.pipeline ? plain(v.pipeline) : t('[Add pipeline]', '[أضف المسار]'));
      var c = nonEmpty(v.compliance, 'check'); o.push('## 5. ' + t('Compliance checks', 'فحوص الامتثال'), c.length ? tableLines([[t('Check', 'الفحص'), t('Status', 'الحالة'), t('Items', 'البنود')]].concat(c.map(function (x) { return [x.check, x.status ? opt(CSTAT, x.status, l) : '', x.count]; }))) : t('[Add checks]', '[أضف الفحوص]'));
      var d = nonEmpty(v.decisions, 'decision'); o.push('## 6. ' + t('Decisions needed', 'قرارات مطلوبة'), d.map(function (x, i) { return (i + 1) + '. ' + plain(x.decision) + (x.by ? ' (' + t('by ', 'قبل ') + D(x.by, l) + ')' : ''); }).join('\n\n'));
      var dd = nonEmpty(v.dict, 'metric'); o.push('## ' + t('Data dictionary', 'قاموس البيانات'), tableLines([[t('Metric', 'المؤشر'), t('Formula', 'المعادلة'), t('Source', 'المصدر'), t('Owner', 'المسؤول')]].concat(dd.map(function (x) { return [x.metric, x.formula, x.source, x.owner]; }))));
      return o.join('\n\n');
    },
    validate: function (v, l) {
      var t = B(l), e = rowErrs(v.kpis, 'kpis', 'metric', ['value', 'prev'], t('Name the metric.', 'اذكر المؤشر.')).concat(rowErrs(v.risks, 'risks', 'risk', ['action', 'owner'], t('Describe the risk.', 'صِف الخطر.')), rowErrs(v.compliance, 'compliance', 'check', ['status', 'count'], t('Name the check.', 'اذكر الفحص.')), rowErrs(v.decisions, 'decisions', 'decision', ['by'], t('Describe the decision.', 'صِف القرار.')), rowErrs(v.dict, 'dict', 'metric', ['formula', 'source', 'owner'], t('Name the metric.', 'اذكر المؤشر.'))), w = [];
      (v.risks || []).forEach(function (r, i) { if (r.risk && !r.owner) e.push({ key: 'risks', row: i, col: 'owner', msg: t('Every risk needs an owner.', 'كل خطر يحتاج مسؤولًا.') }); });
      (v.dict || []).forEach(function (r, i) { if (r.metric && (!r.formula || !r.source || !r.owner)) e.push({ key: 'dict', row: i, col: !r.formula ? 'formula' : (!r.source ? 'source' : 'owner'), msg: t('Each metric needs a formula, a source system and an owner.', 'كل مؤشر يحتاج معادلة ونظامًا مصدرًا ومسؤولًا.') }); });
      (v.kpis || []).forEach(function (r, i) { if (r.metric && !r.value) e.push({ key: 'kpis', row: i, col: 'value', msg: t('Enter this month\'s value.', 'أدخل قيمة هذا الشهر.') }); });
      if (!e.length) { var inDict = {}; nonEmpty(v.dict, 'metric').forEach(function (x) { inDict[PH.norm(x.metric)] = 1; }); nonEmpty(v.kpis, 'metric').forEach(function (x) { if (!inDict[PH.norm(x.metric)]) w.push(t('"' + x.metric + '" is not in the data dictionary.', '"' + x.metric + '" غير موجود في قاموس البيانات.')); }); var d = nonEmpty(v.decisions, 'decision').length; if (d !== 3) w.push(t('You list ' + d + ' decision(s). The report asks for 3.', 'ذكرت ' + d + ' قرار والتقرير يطلب 3.')); var n = PH.calc.words(reportText(v)); if (n > 900) w.push(t('The report is about ' + n + ' words and may not fit on 2 pages.', 'التقرير نحو ' + n + ' كلمة وقد لا يتسع في صفحتين.')); w = w.concat(privWarn(t, [v.movement, v.pipeline])); if (v.movement && /\b(Mr|Mrs|Ms)\b\.?/i.test(v.movement)) w.push(t('Use numbers and roles, not people\'s names.', 'استخدم أرقامًا وأدوارًا لا أسماء أشخاص.')); }
      return { errors: e, warnings: w.slice(0, 6) };
    }
  };
  function reportText(v) { var p = [v.movement, v.pipeline]; ['kpis', 'risks', 'compliance', 'decisions'].forEach(function (k) { (v[k] || []).forEach(function (r) { Object.keys(r).forEach(function (x) { p.push(r[x]); }); }); }); return p.join(' '); }

  // ---------- Generic tools (placeholder-driven forms) ----------
  function mkField(rawEn, rawAr, key) {
    var le = splitLabel(rawEn, false), la = splitLabel(rawAr || rawEn, true);
    var type = 'text';
    if (/\b(PASTE|LIST|DESCRIBE|NOTES|TABLE|FINDINGS|SUMMARY|SCORES|POLICY|CRITERIA|GOALS|TOPICS|FACTS|PROBLEM|SITUATION|OLD JD)\b/i.test(rawEn) || rawEn.length > 70) type = 'textarea';
    else if (/\bDATE\b/i.test(le.label)) type = 'date';
    return { key: key, label: [le.label, la.label], hint: le.hint || la.hint ? [le.hint, la.hint] : null, type: type, required: true, max: type === 'textarea' ? 4000 : 200, generic: true };
  }
  function deriveGeneric(t) {
    var c = t.comp, i;
    var pe = phList(c.p[0]), pa = phList(c.p[1]);
    var te = phList(c.f[0]), ta = phList(c.f[1]);
    t.aligned = pe.length === pa.length && te.length === ta.length;
    if (pa.length !== pe.length) pa = pe.slice();
    if (ta.length !== te.length) ta = te.slice();
    var fields = [], by = {};
    for (i = 0; i < pe.length; i++) { var k = nk(pe[i]); if (!by[k]) { by[k] = mkField(pe[i], pa[i], k); fields.push(by[k]); } }
    for (i = 0; i < te.length; i++) { var k2 = nk(te[i]); if (!by[k2]) { by[k2] = mkField(te[i], ta[i], k2); by[k2].required = false; fields.push(by[k2]); } }
    t.fields = fields;
    t.pList = [pe, pa]; t.tList = [te, ta];
    t.slotLabels = pe.map(function (raw, ix) { var k3 = nk(raw); return by[k3].label; });
    t.slots = function (v, lang) { return pe.map(function (raw) { return displayValue(by[nk(raw)], v[nk(raw)], lang); }); };
    t.docVals = function (v, lang) { var o = {}; fields.forEach(function (f) { o[f.key] = displayValue(f, v[f.key], lang); }); return o; };
  }
  function displayValue(f, raw, lang) {
    if (raw == null) return '';
    if (f.type === 'date') return PH.fmtDate(raw, lang);
    return String(raw).replace(/\r/g, '').trim();
  }
  function fillByIndex(text, list, slots) {
    return text.replace(RE, function (m) {
      var i = list.indexOf(m);
      if (i < 0) return m;
      var v = slots[i];
      return v != null && String(v).trim() ? String(v).trim() : m;
    });
  }

  // ---------- Registry ----------
  PH.TOOLS = [];
  PH.MODULES = (typeof MODULES !== 'undefined') ? MODULES : window.MODULES;
  (function build() {
    PH.MODULES.forEach(function (m, mi) {
      m.comps.forEach(function (c, ci) {
        var id = m.id + '-' + (ci + 1);
        var t = { id: id, mi: mi, ci: ci, module: m, comp: c, title: c.t, desc: c.d, moduleTitle: m.title, output: OUTPUTS[m.id][ci], curated: CUR[id] || null };
        if (t.curated) {
          t.fields = t.curated.fields;
          var pe = phList(c.p[0]), pa = phList(c.p[1]);
          t.aligned = pe.length === pa.length;
          t.pList = [pe, pa.length === pe.length ? pa : pe.slice()];
          t.tList = [[], []];
          t.slotLabels = t.curated.slotLabels; t.slots = t.curated.slots;
          // The spec's slot count must match the approved prompt, or the build is wrong.
          t.slotsMatch = t.curated.slotLabels.length === pe.length;
        } else { deriveGeneric(t); t.slotsMatch = true; }
        PH.TOOLS.push(t);
      });
    });
  })();
  PH.getTool = function (id) { for (var i = 0; i < PH.TOOLS.length; i++) if (PH.TOOLS[i].id === id) return PH.TOOLS[i]; return null; };

  PH.newDraft = function () { return { v: {}, step: 'understand', preview: '', edited: false, snapshot: '', meta: { owner: '', version: '0.1', reviewer: '' }, checks: {}, saved: false, dirty: false, updated: 0 }; };

  PH.fieldValue = function (t, d, f) { var x = d.v[f.key]; if (f.type === 'rows') return x || []; return x == null ? '' : x; };
  function valuesFor(t, d, lang) { // curated tools read raw values; generic tools get display values
    return t.curated ? d.v : t.docVals(d.v, lang);
  }

  PH.docText = function (t, d, lang) {
    if (t.curated) return t.curated.doc(d.v, lang);
    return fillByIndex(t.comp.f[li(lang)], t.tList[li(lang)], t.fields.filter(function () { return true; }).length ? t.tList[0].map(function (raw) { var f = t.fields.filter(function (x) { return x.key === nk(raw); })[0]; return f ? displayValue(f, d.v[f.key], lang) : ''; }) : []);
  };
  // Template placeholders by index: in Arabic the i-th Arabic placeholder maps to the i-th English one.
  PH.docTextFor = PH.docText;

  var RULES = [
    '\n\nBefore you answer: ask me for any facts that are missing, label every assumption you make, keep all figures and dates exactly as I gave them, and do not invent company policies or legal requirements. Mark anything you are unsure about as TO CONFIRM.',
    '\n\nقبل أن تجيب: اطلب مني أي معلومات ناقصة، ووضّح كل افتراض تفترضه، واحتفظ بكل الأرقام والتواريخ كما أعطيتها لك، ولا تخترع سياسات للشركة أو متطلبات قانونية. ضع علامة «للتأكيد» على أي أمر لست متأكدًا منه.'
  ];
  PH.promptSlots = function (t, d, lang) {
    var vals = t.slots(d.v, lang);
    return t.slotLabels.map(function (label, i) { return { label: label, value: vals[i] == null ? '' : String(vals[i]).trim() }; });
  };
  PH.promptMissing = function (t, d, lang) { return PH.promptSlots(t, d, lang).filter(function (s) { return !s.value; }); };
  PH.promptText = function (t, d, lang) {
    var slots = PH.promptSlots(t, d, lang).map(function (s) { return s.value; });
    return fillByIndex(t.comp.p[li(lang)], t.pList[li(lang)], slots) + RULES[li(lang)];
  };
  PH.originalPrompt = function (t, lang) { return t.comp.p[li(lang)]; };
  PH.unresolved = function (text) { return phList(text); };

  PH.missingRequired = function (t, d) {
    return t.fields.filter(function (f) {
      if (!f.required) return false;
      var x = d.v[f.key];
      if (f.type === 'rows') return !(x || []).some(function (r) { return r[f.columns[0].key] && String(r[f.columns[0].key]).trim(); });
      return !(x != null && String(x).trim());
    });
  };

  PH.validate = function (t, d, lang) {
    var tt = B(lang), errors = [], warnings = [];
    t.fields.forEach(function (f) { // generic limits
      var x = d.v[f.key];
      if (f.type !== 'rows' && typeof x === 'string' && x.length > f.max) errors.push({ key: f.key, msg: tt('This text is too long (maximum ' + f.max + ' characters).', 'النص طويل جدًا (الحد الأقصى ' + f.max + ' حرفًا).') });
      if (f.type === 'number' && x !== '' && x != null) { var n = num(x); if (!isFinite(n) || (f.min != null && n < f.min) || (f.max != null && n > f.max)) errors.push({ key: f.key, msg: tt('Enter a number' + (f.min != null ? ' from ' + f.min + ' to ' + f.max : '') + '.', 'أدخل رقمًا' + (f.min != null ? ' من ' + f.min + ' إلى ' + f.max : '') + '.') }); }
    });
    PH.missingRequired(t, d).forEach(function (f) {
      var msg = tt('This field is required.', 'هذا الحقل مطلوب.');
      if (t.curated) errors.push({ key: f.key, msg: msg, missing: true }); else warnings.push(tt('Still empty: ', 'ما زال فارغًا: ') + f.label[li(lang)]);
    });
    if (t.curated && t.curated.validate) {
      var r = t.curated.validate(d.v, lang) || {};
      if (r.errors) errors = errors.concat(r.errors);
      if (r.warnings) warnings = warnings.concat(r.warnings);
    }
    return { errors: errors, warnings: warnings };
  };

  PH.exportTypes = function (t, text) {
    var types = ['docx', 'print'];
    if (t.curated && t.curated.xlsx) types.push('xlsx');
    else if (/^.* \| .*$/m.test(text || '')) types.push('xlsx');
    return types;
  };

  PH.fileName = function (t, d, lang, ext) {
    var qual = t.curated && t.curated.qualifier ? t.curated.qualifier(d.v) : '';
    var base = [t.title[0], qual].filter(Boolean).join(' ');
    var date = new Date().toISOString().slice(0, 10);
    var slug = String(base).replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'document';
    var ver = String(d.meta.version || '0.1').replace(/[^0-9A-Za-z.]+/g, '').slice(0, 10) || '0.1';
    return slug + '-' + date + '-v' + ver + '.' + ext;
  };

  PH.checklist = function (t, lang) {
    var tt = B(lang), items = [
      { id: 'c1', text: tt('Facts, figures and dates match your source documents.', 'الوقائع والأرقام والتواريخ تطابق المستندات المصدر.') },
      { id: 'c2', text: tt('Names, ID numbers and individual salaries are removed, or approved for this document.', 'الأسماء وأرقام الهوية والرواتب الفردية محذوفة أو معتمدة لهذا المستند.') },
      { id: 'c3', text: tt('Wording is inclusive and does not mention gender, age, religion or marital status.', 'الصياغة شاملة ولا تذكر النوع أو السن أو الدين أو الحالة الاجتماعية.') },
      { id: 'c4', text: tt('An HR reviewer has read this draft.', 'قرأ مراجع من الموارد البشرية هذه المسودة.') },
      { id: 'c5', text: tt('Arabic and English wording has been checked by a bilingual reader (if both are used).', 'راجع قارئ ثنائي اللغة الصياغة العربية والإنجليزية (إذا استُخدمتا معًا).') }
    ];
    t.module.law.forEach(function (x, i) { items.push({ id: 'l' + i, legal: true, text: tt('Legal checkpoint considered: ', 'تم النظر في نقطة الالتزام: ') + x[li(lang)] }); });
    return items;
  };
  PH.statusOf = function (t, d, lang) {
    var v = PH.validate(t, d, lang), items = PH.checklist(t, lang);
    var done = items.every(function (i) { return d.checks[i.id]; });
    return { errors: v.errors, warnings: v.warnings, checklistDone: done, status: (!v.errors.length && done) ? 'ready' : 'draft' };
  };
})();
