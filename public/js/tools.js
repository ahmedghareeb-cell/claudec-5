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
