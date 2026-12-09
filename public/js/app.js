(function () {
  'use strict';
  var PH = window.PH;
  var lang = 'en';
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } },
    del: function (k) { try { localStorage.removeItem(k); } catch (e) {} }
  };
  (function () {
    var s = store.get('phhr-lang');
    if (s === 'ar' || s === 'en') lang = s; else if ((navigator.language || '').toLowerCase().indexOf('ar') === 0) lang = 'ar';
  })();
  var query = '';
  var L = function () { return lang === 'ar' ? 1 : 0; };
  var T = function (a) { return a[L()]; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var ph = function (s) { return esc(s).replace(/\[[^\]\n]{1,160}\]/g, function (m) { return '<span class="ph">' + m + '</span>'; }); };
  var tt = function (en, ar) { return lang === 'ar' ? ar : en; };
  var ARROW = function () { return lang === 'ar' ? '←' : '→'; };
  var BACK = function () { return lang === 'ar' ? '→' : '←'; };
  var today = function () { return new Date().toISOString().slice(0, 10); };

  /* ---------- 1. Interface text ---------- */
  var U = {
    h1: ['Power House HR Toolkit', 'حقيبة أدوات الموارد البشرية في باور هاوس'],
    lede: ['Create consistent HR documents with guided templates, practical examples, and bilingual prompts.', 'أنشئ مستندات موارد بشرية متسقة بقوالب موجَّهة وأمثلة عملية وأوامر ثنائية اللغة.'],
    stats: ['10 modules', '10 وحدات', '40 tools', '40 أداة', 'English + العربية', 'English + العربية'],
    browse: ['Browse tools', 'تصفّح الأدوات'], choose: ['Help me choose', 'ساعدني في الاختيار'], cont: ['Continue a draft', 'تابع مسودة'],
    search: ['Search tools, e.g. job description, scorecard', 'ابحث في الأدوات، مثل: وصف وظيفي، بطاقة تقييم'],
    startBtn: ['Start here', 'ابدأ هنا'], clear: ['Clear search', 'مسح البحث'],
    reviewed: ['Last reviewed: 4 Nov 2026', 'آخر مراجعة: 4 نوفمبر 2026'], sources: ['Sources', 'المصادر'],
    modules: ['The 10 modules', 'الوحدات العشر'], openModule: ['Open module', 'افتح الوحدة'], all: ['All modules', 'كل الوحدات'],
    tools: ['Tools in this module', 'أدوات هذه الوحدة'], example: ['Worked example', 'مثال تطبيقي'], scen: ['Scenario', 'الموقف'], res: ['Example output', 'مثال للمخرج'],
    law: ['Egypt checkpoints', 'نقاط الالتزام في مصر'],
    lawNote: ['Guidance based on public summaries of Labour Law No. 14 of 2025 (in force since 1 September 2025). Implementing decisions are still being issued. These points are recommendations to check, not legal advice. Confirm every point with legal counsel before acting.', 'إرشادات مبنية على ملخصات عامة لقانون العمل رقم 14 لسنة 2025 (ساري منذ 1 سبتمبر 2025). القرارات التنفيذية ما زالت تصدر. هذه النقاط توصيات للتحقق وليست استشارة قانونية. أكّد كل نقطة مع الشؤون القانونية قبل التنفيذ.'],
    next: ['Next module', 'الوحدة التالية'], prev: ['Previous module', 'الوحدة السابقة'],
    footer: ['Drafts are a starting point. HR and legal review every document before it reaches employees.', 'المسودات نقطة بداية. تراجع الموارد البشرية والشؤون القانونية كل مستند قبل وصوله إلى الموظفين.'],
    purpose: ['Purpose', 'الغرض'], output: ['Output', 'المخرج'], langs: ['Languages', 'اللغات'], exports: ['Exports', 'التصدير'],
    copy: ['Copy', 'نسخ'], copied: ['Copied', 'تم النسخ'], copyOther: ['Copy in Arabic', 'نسخ بالإنجليزية'],
    fav: ['Add to favourites', 'أضف إلى المفضلة'], unfav: ['Remove from favourites', 'أزل من المفضلة'],
    recent: ['Recently opened', 'فُتحت مؤخرًا'], favs: ['Favourites', 'المفضلة'], drafts: ['Your drafts in this session', 'مسوداتك في هذه الجلسة'],
    skip: ['Skip to main content', 'تخطَّ إلى المحتوى الرئيسي'], about: ['About and privacy', 'حول الأداة والخصوصية'],
    notFound: ['This page does not exist.', 'هذه الصفحة غير موجودة.'], toHome: ['Back to the homepage', 'العودة إلى الصفحة الرئيسية']
  };
  var STEPS = [
    ['understand', ['Understand', 'افهم'], 'a'], ['prepare', ['Prepare', 'جهّز'], 'b'], ['fill', ['Fill', 'املأ'], 'c'],
    ['preview', ['Preview', 'عاين'], 'd'], ['review', ['Review', 'راجع'], 'e'], ['export', ['Export', 'صدّر'], 'f']
  ];
  var CHOOSER = {
    root: { q: ['What do you need to do?', 'ماذا تريد أن تنجز؟'], o: [
      { l: ['Hire someone', 'توظيف شخص'], next: 'hire' }, { l: ['Onboard a new joiner', 'تهيئة موظف جديد'], tools: ['04-1', '04-2', '04-3', '04-4'] },
      { l: ['Plan training', 'التخطيط للتدريب'], tools: ['06-1', '06-2', '06-3', '06-4'] }, { l: ['Review performance', 'تقييم الأداء'], tools: ['07-1', '07-2', '07-3', '07-4'] },
      { l: ['Write to employees', 'مراسلة الموظفين'], tools: ['05-1', '05-2', '05-3', '05-4'] }, { l: ['Write or update a policy', 'كتابة سياسة أو تحديثها'], tools: ['08-1', '08-2', '08-3', '08-4'] },
      { l: ['Ask employees for feedback', 'أخذ رأي الموظفين'], tools: ['09-1', '09-2', '09-3', '09-4'] }, { l: ['Report on people data', 'تقرير عن بيانات الموظفين'], next: 'report' }
    ] },
    hire: { q: ['Where are you in hiring?', 'في أي مرحلة من التوظيف أنت؟'], o: [
      { l: ['Deciding how many people to hire', 'أحدد عدد من سأوظفهم'], tools: ['01-1', '01-2', '01-3', '01-4'] },
      { l: ['Writing the role', 'أكتب وصف الوظيفة'], tools: ['02-1', '02-2', '02-3', '02-4'] },
      { l: ['Preparing interviews and scoring', 'أجهّز المقابلات والتقييم'], tools: ['03-1', '03-2', '03-3', '03-4'] }
    ] },
    report: { q: ['Which report?', 'أي تقرير؟'], o: [
      { l: ['Headcount', 'عدد الموظفين'], tools: ['10-1'] }, { l: ['Attrition (people leaving)', 'ترك العمل'], tools: ['10-2', '10-1'] },
      { l: ['Diversity summary', 'ملخص التنوع'], tools: ['10-3'] }, { l: ['Something else', 'تقرير آخر'], tools: ['10-4', '10-1', '10-2', '10-3'] }
    ] }
  };

  var START = {
    ctxTitle: ['Company context block', 'كتلة سياق الشركة'],
    ctxHelp: ['Paste this at the start of any chat in your company-approved AI tool. Edit the brackets once and reuse it. Use is optional and separate from this app.', 'الصق هذا في بداية أي محادثة في أداة الذكاء الاصطناعي المعتمدة في شركتك. عدّل ما بين الأقواس مرة واحدة وأعد استخدامه. الاستخدام اختياري ومنفصل عن هذا التطبيق.'],
    ctx: [
'You are supporting the HR team at Power House (Egypt). We supply industrial equipment to the oil and gas sector. Our clients include public-sector oil and gas companies and EPC contractors, and we work with international principals and vendors.\n\nTeams: Sales and Account Management, Tendering, Procurement and Vendor Management, Logistics and Customs, Finance and Collections, Technical and Service, HR and Admin. We use Odoo CRM. Headcount: [NUMBER].\n\nRules for every answer:\n- Write in [ENGLISH / ARABIC / BOTH]. Use plain, professional, warm language and short sentences.\n- Follow Egyptian Labour Law No. 14 of 2025. Mark anything legal you are unsure about with [LEGAL CHECK].\n- Never invent facts about our company. Write [TO CONFIRM] for anything I have not given you.\n- Never use gender, age, religion or marital status in any decision logic.\n- You draft. HR and managers decide.',
'أنت تدعم فريق الموارد البشرية في باور هاوس (مصر). نورّد معدات صناعية لقطاع البترول والغاز. من عملائنا شركات بترول وغاز من القطاع العام ومقاولو الهندسة والتوريد والإنشاء، ونعمل مع شركات أم دولية وموردين.\n\nالفرق: المبيعات وإدارة الحسابات، المناقصات، المشتريات وإدارة الموردين، اللوجستيات والجمارك، المالية والتحصيل، الفني والخدمة، الموارد البشرية والإدارة. نستخدم أودو CRM. عدد الموظفين: [العدد].\n\nقواعد لكل إجابة:\n- اكتب بـ [الإنجليزية / العربية / كلتيهما]. استخدم لغة بسيطة ومهنية ودودة وجملًا قصيرة.\n- التزم بقانون العمل المصري رقم 14 لسنة 2025. ضع [مراجعة قانونية] على أي أمر قانوني لست متأكدًا منه.\n- لا تخترع معلومات عن شركتنا. اكتب [للتأكيد] لأي معلومة لم أعطها لك.\n- لا تستخدم النوع أو السن أو الدين أو الحالة الاجتماعية في أي منطق قرار.\n- أنت تصيغ والموارد البشرية والمديرون يقررون.'
    ],
    stepsTitle: ['How to use the toolkit', 'كيف تستخدم الحقيبة'],
    steps: [
      ['Find a tool by search, by module, or with "Help me choose".', 'ابحث عن الأداة بالبحث أو بالوحدة أو بزر "ساعدني في الاختيار".'],
      ['Fill the form, check the preview, and review the checklist. Edit the preview if you need to.', 'املأ النموذج وراجع المعاينة وقائمة المراجعة. عدّل المعاينة إذا لزم.'],
      ['Download the document, or build a prompt and copy it into your approved AI tool if you want. This app never sends your text anywhere.', 'نزّل المستند، أو ابنِ أمرًا وانسخه إلى أداة الذكاء الاصطناعي المعتمدة إن رغبت. هذا التطبيق لا يرسل نصك إلى أي جهة.']
    ],
    rulesTitle: ['Golden rules', 'القواعد الذهبية'],
    rules: [
      ['Drafts are suggestions, people decide', 'المسودات اقتراحات والناس يقررون'],
      ['Hiring, discipline, pay and termination decisions stay with HR and line managers.', 'قرارات التعيين والتأديب والأجور وإنهاء الخدمة تبقى لدى الموارد البشرية والمديرين المباشرين.'],
      ['Protect people data', 'احمِ بيانات الموظفين'],
      ['Remove names, national ID numbers and individual salaries before sharing a file, unless the task truly needs them and you use an approved account.', 'احذف الأسماء وأرقام البطاقات القومية والرواتب الفردية قبل مشاركة أي ملف، إلا إذا احتاجتها المهمة فعلًا وتستخدم حسابًا معتمدًا.'],
      ['Legal flags are not optional', 'العلامات القانونية ليست اختيارية'],
      ['Every legal check goes to legal counsel before publication. Articles and ministerial decisions are still being clarified.', 'كل مراجعة قانونية تُرسل إلى الشؤون القانونية قبل النشر. المواد والقرارات الوزارية ما زالت تتضح.'],
      ['Close every bracket', 'أغلق كل قوس'],
      ['Replace each placeholder in square brackets before anything is sent.', 'استبدل كل عنصر نائب بين أقواس مربعة قبل إرسال أي شيء.'],
      ['Read Arabic with native eyes', 'اقرأ العربية بعين أهل اللغة'],
      ['Have an Arabic speaker on the team review tone and terminology before it reaches employees.', 'اطلب من زميل عربي مراجعة النبرة والمصطلحات قبل أن تصل إلى الموظفين.']
    ],
    srcTitle: ['Legal sources checked', 'المصادر القانونية التي روجعت'],
    src: [
      ['Clyde & Co: New Labour Law issued in Egypt', 'https://www.clydeco.com/en/insights/2025/05/egypt-new-labour-law'],
      ['Deloitte: Egypt new labor law entering into effect', 'https://www.deloitte.com/middle-east/en/services/tax/perspectives/egypt-new-labor-law-entering-into-effect.html'],
      ['EY: Egypt enacts new labor law', 'https://www.ey.com/en_gl/technical/tax-alerts/egypt-enacts-new-labor-law-with-changes-affecting-employers-beginning-1-september-2025'],
      ['ZenHR: Egypt Labor Law at a glance', 'https://www.zenhr.com/en/egypt-labor-law'],
      ['Teamed: Egypt hiring guide', 'https://www.teamed.global/country-hiring-guides/egypt/hiring-guide']
    ]
  };

  var CHECK = '<svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true"><circle cx="9" cy="9" r="7.5" stroke="currentColor" stroke-width="1.6"/><path d="M5.6 9.2l2.4 2.4 4.4-4.8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  /* ---------- 2. Session state ---------- */
  var DR = {};                        // tool id -> draft (in this tab only unless "Saved on this device" is on)
  var saveOn = store.get('phhr-save') === '1';
  var favs = [], recents = [];
  try { favs = JSON.parse(store.get('phhr-fav') || '[]'); recents = JSON.parse(store.get('phhr-recent') || '[]'); } catch (e) { favs = []; recents = []; }
  if (saveOn) { try { var sd = JSON.parse(store.get('phhr-drafts') || '{}'); if (sd && typeof sd === 'object') DR = sd; } catch (e) { DR = {}; } }
  var chooserPath = [];
  var lastStatus = null;
  var curTool = null;
  var saveTimer = null;

  function draftOf(t) { if (!DR[t.id]) DR[t.id] = PH.newDraft(); var d = DR[t.id]; if (!d.checks) d.checks = {}; if (!d.meta) d.meta = { owner: '', version: '0.1', reviewer: '' }; return d; }
  function hasContent(d) {
    if (!d) return false;
    return Object.keys(d.v || {}).some(function (k) {
      var x = d.v[k];
      if (Array.isArray(x)) return x.some(function (r) { return Object.keys(r).some(function (c) { return String(r[c] || '').trim(); }); });
      return String(x == null ? '' : x).trim();
    });
  }
  function anyDirty() { return Object.keys(DR).some(function (k) { return DR[k].dirty && hasContent(DR[k]); }); }
  function persist() {
    if (!saveOn) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () { if (!store.set('phhr-drafts', JSON.stringify(DR))) say(tt('Could not save on this device. Your entries are still in this tab.', 'تعذّر الحفظ على هذا الجهاز. ما زالت إدخالاتك في هذه الصفحة.'), 'err'); else Object.keys(DR).forEach(function (k) { DR[k].dirty = false; }); }, 400);
  }
  function remember(list, key, id, max) { var i = list.indexOf(id); if (i >= 0) list.splice(i, 1); list.unshift(id); if (list.length > max) list.length = max; store.set(key, JSON.stringify(list)); }

  /* ---------- 3. Announcements ---------- */
  function say(msg, kind) {
    var s = document.getElementById('status');
    if (s) { s.textContent = ''; setTimeout(function () { s.textContent = msg; }, 30); }
    var tEl = document.getElementById('toast');
    if (tEl) { tEl.textContent = msg; tEl.className = 'toast show ' + (kind || 'ok'); clearTimeout(say.t); say.t = setTimeout(function () { tEl.className = 'toast'; }, 5000); }
  }

  /* ---------- 4. Views ---------- */
  function exportLabels(t) { return PH.exportTypes(t, t.comp.f[0]).map(function (e) { return e === 'print' ? 'PDF' : e.toUpperCase(); }).join(' · '); }
  function toolCard(t, withModule) {
    var isFav = favs.indexOf(t.id) !== -1;
    return '<article class="tcard"><div class="tc-top"><span class="tnum">' + t.id.replace('-', '.').replace(/^0/, '') + '</span><h3><a href="#tool-' + t.id + '">' + esc(T(t.title)) + '</a></h3>' +
      '<button type="button" class="star" data-fav="' + t.id + '" aria-pressed="' + isFav + '" aria-label="' + esc(T(isFav ? U.unfav : U.fav)) + '">' + (isFav ? '★' : '☆') + '</button></div>' +
      (withModule ? '<p class="tc-mod">' + esc(T(t.moduleTitle)) + '</p>' : '') +
      '<p class="tc-desc">' + esc(T(t.desc)) + '</p>' +
      '<dl class="tc-meta"><div><dt>' + esc(T(U.output)) + '</dt><dd>' + esc(T(t.output)) + '</dd></div><div><dt>' + esc(T(U.langs)) + '</dt><dd>EN · AR</dd></div><div><dt>' + esc(T(U.exports)) + '</dt><dd>' + exportLabels(t) + '</dd></div></dl></article>';
  }

  function viewHome() {
    var stats = U.stats, s = '';
    for (var i = 0; i < 3; i++) s += '<li>' + esc(stats[i * 2 + L()]) + '</li>';
    var draftTools = PH.TOOLS.filter(function (t) { return hasContent(DR[t.id]); });
    var cards = PH.MODULES.map(function (m) {
      var items = m.comps.map(function (c) { return '<li>' + CHECK + '<span>' + esc(T(c.t)) + '</span></li>'; }).join('');
      return '<a class="card" href="#module-' + m.id + '"><div class="card-top"><span class="num">' + m.id + '</span><h3>' + esc(T(m.title)) + '</h3></div>' +
        '<p class="tag">' + esc(T(m.tag)) + '</p><ul class="checks">' + items + '</ul><span class="go">' + esc(T(U.openModule)) + ' ' + ARROW() + '</span></a>';
    }).join('');
    function mini(title, ids) {
      var ts = ids.map(PH.getTool).filter(Boolean);
      if (!ts.length) return '';
      return '<section class="sec"><div class="sec-h"><h2>' + esc(title) + '</h2></div><ul class="mini">' + ts.map(function (t) { return '<li><a href="#tool-' + t.id + '"><b>' + esc(T(t.title)) + '</b><small>' + esc(T(t.moduleTitle)) + '</small></a></li>'; }).join('') + '</ul></section>';
    }
    return '<section class="hero"><h1 tabindex="-1">' + esc(T(U.h1)) + '</h1>' +
      '<p class="lede">' + esc(T(U.lede)) + '</p><ul class="stats">' + s + '</ul>' +
      '<div class="actions"><button type="button" class="btn fill" data-act="browse">' + esc(T(U.browse)) + '</button><a class="btn" href="#choose">' + esc(T(U.choose)) + '</a>' +
      (draftTools.length ? '<a class="btn ghost" href="#tool-' + draftTools[0].id + '">' + esc(T(U.cont)) + '</a>' : '') + '</div>' +
      '<div class="searchrow"><div class="search"><input id="q" type="search" autocomplete="off" placeholder="' + esc(T(U.search)) + '" aria-label="' + esc(tt('Search tools', 'ابحث في الأدوات')) + '" value="' + esc(query) + '" aria-controls="results"></div><a class="btn start-btn" href="#start-here">' + esc(T(U.startBtn)) + ' ' + ARROW() + '</a></div></section>' +
      '<section class="sec" id="results" hidden></section>' +
      '<div id="homebody">' + mini(T(U.drafts), draftTools.map(function (t) { return t.id; })) + mini(T(U.favs), favs) + mini(T(U.recent), recents.filter(function (r) { return favs.indexOf(r) === -1; }).slice(0, 4)) +
      '<section class="sec" id="modules"><div class="sec-h"><h2>' + esc(T(U.modules)) + '</h2></div><div class="grid">' + cards + '</div></section></div>';
  }

  function viewChoose() {
    var node = CHOOSER.root, i;
    for (i = 0; i < chooserPath.length; i++) { var o = node.o[chooserPath[i]]; if (o && o.next) node = CHOOSER[o.next]; else if (o && o.tools) { node = { leaf: o }; break; } }
    var h = '<div class="crumb"><a class="btn ghost" href="#home">' + BACK() + ' ' + esc(tt('Home', 'الرئيسية')) + '</a></div><section class="mh"><h1 tabindex="-1">' + esc(tt('Help me choose a tool', 'ساعدني في اختيار أداة')) + '</h1>';
    if (node.leaf) {
      var ts = node.leaf.tools.map(PH.getTool).filter(Boolean);
      h += '<p class="lede">' + esc(tt('You chose: ', 'اخترت: ') + T(node.leaf.l)) + '. ' + esc(ts.length > 1 ? tt('These tools fit best. The first is the usual starting point.', 'هذه الأدوات الأنسب، والأولى هي نقطة البداية المعتادة.') : tt('This tool fits best.', 'هذه الأداة هي الأنسب.')) + '</p></section><section class="sec"><div class="tgrid">' + ts.map(function (t) { return toolCard(t, true); }).join('') + '</div></section>';
    } else {
      h += '<p class="lede" id="cq">' + esc(T(node.q)) + '</p></section><section class="sec"><ul class="choices" aria-labelledby="cq">' + node.o.map(function (o, ix) { return '<li><button type="button" class="choice" data-choose="' + ix + '">' + esc(T(o.l)) + ' <span aria-hidden="true">' + ARROW() + '</span></button></li>'; }).join('') + '</ul></section>';
    }
    h += '<div class="actions">' + (chooserPath.length ? '<button type="button" class="btn" data-act="cback">' + BACK() + ' ' + esc(tt('Back', 'رجوع')) + '</button><button type="button" class="btn ghost" data-act="crestart">' + esc(tt('Start again', 'ابدأ من جديد')) + '</button>' : '') + '</div>';
    return h;
  }

  function viewModule(mi) {
    var m = PH.MODULES[mi], dir = lang === 'ar' ? 'rtl' : 'ltr';
    var tools = PH.TOOLS.filter(function (t) { return t.mi === mi; }).map(function (t) { return toolCard(t, false); }).join('');
    var law = m.law.map(function (x) { return '<li><span>' + esc(T(x)) + '</span></li>'; }).join('');
    var prev = PH.MODULES[mi - 1], next = PH.MODULES[mi + 1];
    var pn = '<nav class="pn" aria-label="' + esc(tt('Modules', 'الوحدات')) + '">' +
      (prev ? '<a href="#module-' + prev.id + '"><small>' + esc(T(U.prev)) + '</small>' + prev.id + ' ' + esc(T(prev.title)) + '</a>' : '<span></span>') +
      (next ? '<a class="nx" href="#module-' + next.id + '"><small>' + esc(T(U.next)) + '</small>' + next.id + ' ' + esc(T(next.title)) + '</a>' : '<span></span>') + '</nav>';
    return crumbs([[T(U.all), '#home'], [T(m.title), null]]) +
      '<section class="mh"><span class="num">' + m.id + '</span><h1 tabindex="-1">' + esc(T(m.title)) + '</h1><p class="tag">' + esc(T(m.tag)) + '</p><p class="lede">' + esc(T(m.intro)) + '</p></section>' +
      '<section class="sec"><div class="sec-h"><h2>' + esc(T(U.tools)) + '</h2></div><div class="tgrid">' + tools + '</div></section>' +
      '<section class="sec"><div class="sec-h"><h2>' + esc(T(U.example)) + '</h2></div><div class="ex"><div class="s"><b>' + esc(T(U.scen)) + '</b>' + esc(T(m.ex.s)) + '</div><div class="o"><b>' + esc(T(U.res)) + '</b><pre dir="' + dir + '">' + esc(m.ex.o[L()]) + '</pre></div></div></section>' +
      '<section class="sec"><div class="sec-h"><h2>' + esc(T(U.law)) + '</h2></div><p class="kind"><span class="pill legal">' + esc(tt('Legal checkpoints', 'نقاط قانونية')) + '</span> ' + esc(tt('Check each with legal counsel. They are separate from company policy and recommended practice.', 'راجع كل نقطة مع الشؤون القانونية. وهي منفصلة عن سياسة الشركة والممارسات الموصى بها.')) + '</p><ul class="law">' + law + '</ul><p class="note">' + esc(T(U.lawNote)) + '</p>' + lawMeta() + '</section>' + pn;
  }
  function crumbs(list) {
    return '<nav class="crumb" aria-label="' + esc(tt('Breadcrumb', 'مسار التنقل')) + '"><ol>' + list.map(function (c, i) { return '<li>' + (c[1] ? '<a href="' + c[1] + '">' + esc(c[0]) + '</a>' : '<span aria-current="page">' + esc(c[0]) + '</span>') + '</li>'; }).join('') + '</ol></nav>';
  }
  function lawMeta() {
    var links = START.src.map(function (s) { return '<a href="' + s[1] + '" rel="noopener" target="_blank">' + esc(s[0].split(':')[0]) + '</a>'; }).join(' · ');
    return '<p class="note lawmeta"><b>' + esc(T(U.reviewed)) + '</b> · ' + esc(tt('Next review: 4 May 2027', 'المراجعة التالية: 4 مايو 2027')) + '<br>' + esc(T(U.sources)) + ': ' + links + '</p>';
  }

  function copyBtnCtx(li, label, cls) { return '<button type="button" class="btn ' + (cls || '') + '" data-copyctx="' + li + '">' + esc(label) + '</button>'; }
  function viewStart() {
    var steps = START.steps.map(function (s) { return '<li><span>' + esc(T(s)) + '</span></li>'; }).join('');
    var rules = '';
    for (var i = 0; i < START.rules.length; i += 2) rules += '<li><b>' + esc(T(START.rules[i])) + '</b>' + ph(T(START.rules[i + 1])) + '</li>';
    var src = START.src.map(function (s) { return '<li><a href="' + s[1] + '" rel="noopener" target="_blank">' + esc(s[0]) + '</a></li>'; }).join('');
    return crumbs([[T(U.all), '#home'], [T(U.startBtn), null]]) +
      '<section class="mh"><h1 tabindex="-1">' + esc(T(U.startBtn)) + '</h1></section>' +
      '<section class="sec"><div class="sec-h"><h2>' + esc(T(START.stepsTitle)) + '</h2></div><ol class="steps">' + steps + '</ol></section>' +
      '<section class="sec"><div class="sec-h"><h2>' + esc(T(START.ctxTitle)) + '</h2></div><p class="lede">' + esc(T(START.ctxHelp)) + '</p>' +
      '<div class="block"><div class="bhead"><span class="blabel">' + esc(T(START.ctxTitle)) + '</span><span class="acts">' + copyBtnCtx(L(), T(U.copy), '') + copyBtnCtx(1 - L(), T(U.copyOther), 'ghost') + '</span></div>' +
      '<pre class="code" dir="' + (lang === 'ar' ? 'rtl' : 'ltr') + '">' + ph(START.ctx[L()]) + '</pre></div></section>' +
      '<section class="sec"><div class="sec-h"><h2>' + esc(T(START.rulesTitle)) + '</h2></div><ul class="rules">' + rules + '</ul></section>' +
      '<section class="sec"><div class="sec-h"><h2>' + esc(T(START.srcTitle)) + '</h2></div><ul class="src">' + src + '</ul><p class="note">' + esc(T(U.lawNote)) + '</p><p class="note lawmeta"><b>' + esc(T(U.reviewed)) + '</b></p></section>';
  }

  function viewAbout() {
    var p = [
      [tt('What this app does', 'ماذا يفعل هذا التطبيق'), tt('It helps you find HR tools, fill structured templates, preview and review a document, and export it. It also builds copy-ready prompts that you may paste into a company-approved AI tool yourself.', 'يساعدك على إيجاد أدوات الموارد البشرية وتعبئة القوالب ومعاينة المستند ومراجعته وتصديره. ويبني أيضًا أوامر جاهزة للنسخ يمكنك لصقها بنفسك في أداة ذكاء اصطناعي معتمدة في شركتك.')],
      [tt('No AI inside', 'لا ذكاء اصطناعي داخل التطبيق'), tt('This app does not generate AI responses, does not ask for an AI key, and does not send what you type to any AI provider. Documents are assembled from approved templates and your entries, and calculations use fixed formulas shown in the export.', 'لا يولّد هذا التطبيق ردودًا بالذكاء الاصطناعي ولا يطلب مفتاحًا ولا يرسل ما تكتبه إلى أي مزوّد. تُجمَّع المستندات من قوالب معتمدة وإدخالاتك، وتستخدم الحسابات معادلات ثابتة تظهر في الملف المصدّر.')],
      [tt('Your data', 'بياناتك'), tt('What you type stays in this browser tab. It is not uploaded, not placed in links, and not sent to analytics. Drafts are not saved unless you switch on "Saved on this device" on a tool page; browser storage is not an encrypted vault, so do not use it on a shared computer. You can delete saved drafts at any time. Favourites and recent tools store tool IDs only.', 'ما تكتبه يبقى في صفحة المتصفح هذه. لا يُرفع ولا يوضع في الروابط ولا يُرسل إلى أي تحليلات. لا تُحفظ المسودات إلا إذا فعّلت "محفوظ على هذا الجهاز" في صفحة الأداة، وذاكرة المتصفح ليست خزينة مشفّرة فلا تستخدمها على جهاز مشترك. يمكنك حذف المسودات المحفوظة في أي وقت. المفضلة والأدوات الأخيرة تحفظ أرقام الأدوات فقط.')],
      [tt('External services', 'الخدمات الخارجية'), tt('The page loads fonts from Google Fonts and makes one read-only connectivity check to the company database service. Neither receives your entries.', 'تحمّل الصفحة خطوطًا من Google Fonts وتجري فحص اتصال واحدًا للقراءة فقط مع خدمة قاعدة بيانات الشركة. لا تتلقى أي منهما إدخالاتك.')],
      [tt('Content review', 'مراجعة المحتوى'), tt('Each tool has a version, an owner and review dates. Legal checkpoints are recommendations to confirm with counsel; they have not been verified by this project.', 'لكل أداة إصدار ومالك وتواريخ مراجعة. النقاط القانونية توصيات للتأكد منها مع الشؤون القانونية ولم يتحقق منها هذا المشروع.')],
      [tt('Built with Claude', 'بُني بالاستعانة بكلود'), tt('This toolkit was built with the help of Claude. Content owners remain responsible for approving it.', 'بُنيت هذه الحقيبة بالاستعانة بكلود. يظل مالكو المحتوى مسؤولين عن اعتماده.')]
    ];
    return crumbs([[T(U.all), '#home'], [T(U.about), null]]) + '<section class="mh"><h1 tabindex="-1">' + esc(T(U.about)) + '</h1></section><section class="sec prose">' +
      p.map(function (x) { return '<h2>' + esc(x[0]) + '</h2><p>' + esc(x[1]) + '</p>'; }).join('') + '<h2>' + esc(tt('Saved drafts', 'المسودات المحفوظة')) + '</h2><p>' + esc(saveOn ? tt('Saving on this device is ON.', 'الحفظ على هذا الجهاز مفعّل.') : tt('Saving on this device is OFF.', 'الحفظ على هذا الجهاز متوقف.')) + '</p><button type="button" class="btn" data-act="wipe">' + esc(tt('Delete all saved drafts and settings', 'احذف كل المسودات والإعدادات المحفوظة')) + '</button></section>';
  }

  function viewNotFound() {
    return '<section class="mh"><h1 tabindex="-1">' + esc(T(U.notFound)) + '</h1><p><a class="btn fill" href="#home">' + esc(T(U.toHome)) + '</a></p></section>';
  }

  /* ---------- 5. Tool workflow ---------- */
  function viewTool(t) {
    var d = draftOf(t), m = t.module, step = d.step || 'understand';
    var stepper = '<ol class="stepper" aria-label="' + esc(tt('Steps', 'الخطوات')) + '">' + STEPS.map(function (s, i) {
      var cur = s[0] === step;
      return '<li><button type="button" data-step="' + s[0] + '"' + (cur ? ' aria-current="step"' : '') + ' class="' + (cur ? 'on' : '') + '"><span class="sn">' + (i + 1) + '</span> ' + esc(T(s[1])) + '</button></li>';
    }).join('') + '</ol>';
    var idx = STEPS.map(function (s) { return s[0]; }).indexOf(step);
    var nav = '<div class="actions stepnav">' + (idx > 0 ? '<button type="button" class="btn" data-go="' + STEPS[idx - 1][0] + '">' + BACK() + ' ' + esc(T(STEPS[idx - 1][1])) + '</button>' : '') +
      (idx < STEPS.length - 1 ? '<button type="button" class="btn fill" data-go="' + STEPS[idx + 1][0] + '">' + esc(T(STEPS[idx + 1][1])) + ' ' + ARROW() + '</button>' : '') + '</div>';
    var panel = { understand: pUnderstand, prepare: pPrepare, fill: pFill, preview: pPreview, review: pReview, 'export': pExport }[step](t, d);
    var isFav = favs.indexOf(t.id) !== -1;
    return crumbs([[T(U.all), '#home'], [T(t.moduleTitle), '#module-' + m.id], [T(t.title), null]]) +
      '<section class="th"><div><span class="num">' + t.id.replace('-', '.').replace(/^0/, '') + '</span><h1 tabindex="-1">' + esc(T(t.title)) + '</h1><p class="lede">' + esc(T(t.desc)) + '</p></div>' +
      '<button type="button" class="star lg" data-fav="' + t.id + '" aria-pressed="' + isFav + '">' + (isFav ? '★ ' + esc(T(U.unfav)) : '☆ ' + esc(T(U.fav))) + '</button></section>' +
      stepper + '<div class="tool-panel" id="panel">' + panel + '</div>' + nav + saveBox(t, d);
  }
  function saveBox(t, d) {
    return '<section class="savebox"><label class="chk"><input type="checkbox" id="saveOn"' + (saveOn ? ' checked' : '') + '> <span><b>' + esc(tt('Saved on this device (optional)', 'محفوظ على هذا الجهاز (اختياري)')) + '</b><br><small>' + esc(tt('Off by default. Your entries stay in this tab only. If you turn this on, drafts are kept in this browser without encryption, so avoid it on shared computers.', 'متوقف افتراضيًا. تبقى إدخالاتك في هذه الصفحة فقط. إذا فعّلته تُحفظ المسودات في هذا المتصفح دون تشفير، فتجنّبه على الأجهزة المشتركة.')) + '</small></span></label>' +
      '<div class="actions"><button type="button" class="btn ghost" data-act="reset">' + esc(tt('Reset this tool', 'إعادة ضبط هذه الأداة')) + '</button></div></section>';
  }

  function pUnderstand(t, d) {
    var gov = PH.GOV, due = gov.nextReview < today();
    return '<h2>' + esc(tt('Understand', 'افهم')) + '</h2>' +
      '<p>' + esc(T(t.module.intro)) + '</p>' +
      '<dl class="facts"><div><dt>' + esc(T(U.purpose)) + '</dt><dd>' + esc(T(t.desc)) + '</dd></div><div><dt>' + esc(T(U.output)) + '</dt><dd>' + esc(T(t.output)) + '</dd></div><div><dt>' + esc(T(U.langs)) + '</dt><dd>English, العربية</dd></div><div><dt>' + esc(T(U.exports)) + '</dt><dd>' + exportLabels(t) + '</dd></div></dl>' +
      '<p class="note">' + esc(tt('Worked example', 'مثال تطبيقي')) + ': ' + esc(T(t.module.ex.s)) + '</p>' +
      '<p class="govline"><span class="pill ' + (due ? 'due' : 'ok') + '">' + esc(due ? tt('Review due', 'المراجعة مستحقة') : tt('Published', 'منشور')) + '</span> ' + esc(tt('Tool', 'الأداة')) + ' <bdi>' + t.id + '</bdi> · ' + esc(tt('version', 'الإصدار')) + ' <bdi>' + gov.version + '</bdi> · ' + esc(tt('owner: ', 'المالك: ') + T(gov.owner)) + ' · ' + esc(tt('last reviewed', 'آخر مراجعة')) + ' <bdi>' + gov.lastReviewed + '</bdi> · ' + esc(tt('next review', 'المراجعة التالية')) + ' <bdi>' + gov.nextReview + '</bdi></p>';
  }
  function pPrepare(t, d) {
    var req = t.fields.filter(function (f) { return f.required; }), opt = t.fields.filter(function (f) { return !f.required; });
    return '<h2>' + esc(tt('Prepare', 'جهّز')) + '</h2><p>' + esc(T(t.module.feed)) + '</p>' +
      '<h3>' + esc(tt('Details you need to hand', 'تفاصيل يجب أن تكون جاهزة')) + '</h3><ul class="plain">' + req.map(function (f) { return '<li>' + esc(T(f.label)) + '</li>'; }).join('') + '</ul>' +
      (opt.length ? '<h3>' + esc(tt('Optional details', 'تفاصيل اختيارية')) + '</h3><ul class="plain">' + opt.map(function (f) { return '<li>' + esc(T(f.label)) + '</li>'; }).join('') + '</ul>' : '') +
      '<p class="note">' + esc(tt('You may consult source documents yourself. Do not upload CVs or employee files here; type only what the document needs.', 'يمكنك الرجوع إلى مستندات المصدر بنفسك. لا ترفع سير ذاتية أو ملفات موظفين هنا، واكتب فقط ما يحتاجه المستند.')) + '</p>';
  }

  function errFor(errs, key, row, col) {
    var out = errs.filter(function (e) { return e.key === key && (row == null ? e.row == null : (e.row === row && e.col === col)); });
    return out;
  }
  function fieldHtml(t, d, f, i, errs) {
    var id = 'f' + i, v = PH.fieldValue(t, d, f), e = errFor(errs, f.key, null);
    var req = f.required ? ' <span class="req" aria-hidden="true">*</span><span class="sr"> ' + esc(tt('required', 'مطلوب')) + '</span>' : '';
    var hint = f.hint ? '<small id="' + id + 'h" class="hint">' + esc(T(f.hint)) + '</small>' : '';
    var ex = f.example && !f.hint ? '<small id="' + id + 'h" class="hint">' + esc(tt('Example: ', 'مثال: ') + T(f.example)) + '</small>' : '';
    var err = e.length ? '<small id="' + id + 'e" class="err">' + esc(e[0].msg) + '</small>' : '';
    var desc = (hint || ex ? id + 'h ' : '') + (e.length ? id + 'e' : '');
    var attrs = ' id="' + id + '" data-k="' + esc(f.key) + '"' + (f.required ? ' aria-required="true"' : '') + (e.length ? ' aria-invalid="true"' : '') + (desc ? ' aria-describedby="' + desc.trim() + '"' : '') + ' dir="auto"';
    var ctl;
    if (f.type === 'rows') return rowsHtml(t, d, f, i, errs);
    if (f.type === 'textarea') ctl = '<textarea rows="4"' + attrs + ' maxlength="' + (f.max || 4000) + '">' + esc(v) + '</textarea>';
    else if (f.type === 'select') ctl = '<select' + attrs + '><option value="">—</option>' + f.options.map(function (o) { return '<option value="' + o.v + '"' + (v === o.v ? ' selected' : '') + '>' + esc(T(o.l)) + '</option>'; }).join('') + '</select>';
    else if (f.type === 'number') ctl = '<input type="number" inputmode="decimal" step="any"' + attrs + (f.min != null ? ' min="' + f.min + '" max="' + f.max + '"' : '') + ' value="' + esc(v) + '">';
    else if (f.type === 'date') ctl = '<input type="date"' + attrs + ' value="' + esc(v) + '">';
    else ctl = '<input type="text"' + attrs + ' maxlength="' + (f.max || 200) + '" value="' + esc(v) + '">';
    return '<div class="fld' + (e.length ? ' bad' : '') + '"><label for="' + id + '">' + esc(T(f.label)) + req + '</label>' + ctl + hint + ex + err + '</div>';
  }
  function rowsHtml(t, d, f, i, errs) {
    var rows = d.v[f.key];
    if (!rows || !rows.length) {
      rows = d.v[f.key] = []; var def = t.curated && t.curated.defaults && t.curated.defaults[f.key];
      if (def) def.forEach(function (r) { var o = {}; Object.keys(r).forEach(function (c) { o[c] = Array.isArray(r[c]) ? r[c][L()] : r[c]; }); rows.push(o); });
      else for (var k = 0; k < (f.minRows || 1); k++) rows.push({});
    }
    var gerr = errFor(errs, f.key, null);
    var body = rows.map(function (r, ri) {
      var cells = f.columns.map(function (c, ci) {
        var id = 'f' + i + 'r' + ri + 'c' + ci, v = r[c.key] == null ? '' : r[c.key], e = errFor(errs, f.key, ri, c.key);
        var attrs = ' id="' + id + '" data-k="' + esc(f.key) + '" data-r="' + ri + '" data-c="' + c.key + '"' + (e.length ? ' aria-invalid="true" aria-describedby="' + id + 'e"' : '') + ' dir="auto"';
        var ctl;
        if (c.type === 'select') ctl = '<select' + attrs + '><option value="">—</option>' + c.options.map(function (o) { return '<option value="' + o.v + '"' + (v === o.v ? ' selected' : '') + '>' + esc(T(o.l)) + '</option>'; }).join('') + '</select>';
        else if (c.type === 'number') ctl = '<input type="number" inputmode="decimal" step="any"' + attrs + (c.min != null ? ' min="' + c.min + '" max="' + c.max + '"' : '') + ' value="' + esc(v) + '">';
        else if (c.type === 'date') ctl = '<input type="date"' + attrs + ' value="' + esc(v) + '">';
        else ctl = '<input type="text"' + attrs + ' maxlength="' + (c.max || 200) + '" value="' + esc(v) + '">';
        return '<div class="rc"><label for="' + id + '">' + esc(T(c.label)) + '</label>' + ctl + (e.length ? '<small id="' + id + 'e" class="err">' + esc(e[0].msg) + '</small>' : '') + '</div>';
      }).join('');
      return '<fieldset class="row"><legend>' + esc(tt('Row ', 'الصف ')) + (ri + 1) + '</legend>' + cells + (rows.length > (f.minRows || 1) ? '<button type="button" class="btn ghost sm" data-rowdel="' + f.key + ':' + ri + '">' + esc(tt('Remove row ', 'احذف الصف ')) + (ri + 1) + '</button>' : '') + '</fieldset>';
    }).join('');
    return '<div class="fld rows' + (gerr.length ? ' bad' : '') + '" role="group" aria-labelledby="f' + i + 'l"><div class="lab" id="f' + i + 'l">' + esc(T(f.label)) + (f.required ? ' <span class="req" aria-hidden="true">*</span><span class="sr"> ' + esc(tt('required', 'مطلوب')) + '</span>' : '') + '</div>' +
      (gerr.length ? '<small class="err">' + esc(gerr[0].msg) + '</small>' : '') + body +
      (rows.length < (f.maxRows || 10) ? '<button type="button" class="btn sm" data-rowadd="' + f.key + '">+ ' + esc(tt('Add row', 'أضف صفًا')) + '</button>' : '<small class="hint">' + esc(tt('Maximum rows reached.', 'بلغت الحد الأقصى للصفوف.')) + '</small>') + '</div>';
  }
  function liveText(t, d) {
    var v = d.v;
    if (t.curated && t.curated.live) return t.curated.live(v, lang);
    if (t.id === '03-3') { var c = PH.calc.scorecard((v.criteria || []).filter(function (r) { return r.criterion; })); if (!c.n) return ''; return tt('Weights total ', 'مجموع الأوزان ') + c.sumW + '%' + (c.weightsOk ? ' ✓' : tt(' (must be 100%)', ' (يجب أن يكون 100٪)')) + ' · ' + tt('Weighted total: ', 'المجموع الموزون: ') + (c.complete && c.weightsOk ? c.total.toFixed(2) + ' / 5' : '—'); }
    if (t.id === '10-2') { var a = PH.calc.attrition(v); return a.annual != null ? tt('Annualised attrition rate: ', 'معدل ترك العمل السنوي: ') + a.annual.toFixed(1) + '%' : tt('Annualised attrition rate: — (enter all figures)', 'معدل ترك العمل السنوي: — (أدخل كل الأرقام)'); }
    if (t.id === '02-2') { var s = PH.calc.timeShare(v.duties || []); return s.entered ? tt('Time share total: ', 'إجمالي نسبة الوقت: ') + s.total + '%' + (Math.abs(s.total - 100) < 0.001 ? ' ✓' : tt(' (aim for 100%)', ' (المستهدف 100٪)')) : ''; }
    return '';
  }
  function pFill(t, d) {
    var errs = d.showErrors ? PH.validate(t, d, lang).errors : [];
    var sum = errs.length ? '<div class="errsum" role="alert" tabindex="-1" id="errsum"><b>' + esc(tt('Please fix ' + errs.length + ' item(s) before continuing:', 'يرجى تصحيح ' + errs.length + ' بند قبل المتابعة:')) + '</b><ul>' + errs.slice(0, 6).map(function (e) { var f = t.fields.filter(function (x) { return x.key === e.key; })[0]; return '<li>' + (f ? '<b>' + esc(T(f.label)) + ':</b> ' : '') + esc(e.msg) + '</li>'; }).join('') + '</ul></div>' : '';
    var exBtn = (t.curated && (t.curated.fields.some(function (f) { return f.example; }) || t.curated.example)) ? '<button type="button" class="btn ghost sm" data-act="example">' + esc(tt('Fill with synthetic example', 'املأ بمثال افتراضي')) + '</button>' : '';
    var live = liveText(t, d);
    return '<h2>' + esc(tt('Fill', 'املأ')) + '</h2><p class="note">' + esc(tt('Fields marked * are required. Your entries are kept if something goes wrong.', 'الحقول المعلَّمة بـ * مطلوبة. تُحفظ إدخالاتك إذا حدث خطأ.')) + ' ' + exBtn + '</p>' + sum +
      '<form id="fillform" novalidate onsubmit="return false">' + t.fields.map(function (f, i) { return fieldHtml(t, d, f, i, errs); }).join('') + '</form>' +
      '<p class="live" id="live" aria-live="polite">' + esc(live) + '</p>';
  }

  function generated(t, d) { return PH.docText(t, d, lang).replace(/\n{3,}/g, '\n\n').trim(); }
  function ensurePreview(t, d) {
    var g = generated(t, d);
    if (!d.edited) { d.preview = g; d.snapshot = g; d.stale = false; d.snapLang = lang; }
    else d.stale = (g !== d.snapshot);
  }
  function pPreview(t, d) {
    ensurePreview(t, d);
    var v = PH.validate(t, d, lang);
    var note = '';
    if (d.stale) note = '<div class="notice" role="status"><b>' + esc(tt('Your form values or language changed after you edited this preview.', 'تغيّرت قيم النموذج أو اللغة بعد تعديلك على المعاينة.')) + '</b> ' + esc(tt('Your edits are kept. Regenerate to replace them with the updated text.', 'تعديلاتك محفوظة. أعد الإنشاء لاستبدالها بالنص المحدَّث.')) + '<div class="actions"><button type="button" class="btn" data-act="regen">' + esc(tt('Regenerate and discard my edits', 'أعد الإنشاء وتجاهل تعديلاتي')) + '</button><button type="button" class="btn ghost" data-act="keep">' + esc(tt('Keep my edits', 'احتفظ بتعديلاتي')) + '</button></div></div>';
    return '<h2>' + esc(tt('Preview', 'عاين')) + ' <span class="pill draft">' + esc(tt('Draft', 'مسودة')) + '</span>' + (d.edited ? ' <span class="pill edit">' + esc(tt('Manually edited', 'معدَّل يدويًا')) + '</span>' : '') + '</h2>' +
      (v.errors.length ? '<p class="note warn">' + esc(tt('Some required details are missing, so this preview may contain gaps. Go back to Fill to complete them.', 'بعض التفاصيل المطلوبة ناقصة، فقد تظهر في المعاينة فجوات. ارجع إلى خطوة التعبئة لإكمالها.')) + '</p>' : '') + note +
      '<div class="split"><div><label for="pv" class="lab">' + esc(tt('Editable text', 'النص القابل للتعديل')) + '</label><textarea id="pv" class="pv" rows="18" dir="auto">' + esc(d.preview) + '</textarea>' +
      '<div class="actions"><button type="button" class="btn ghost sm" data-act="regen">' + esc(tt('Regenerate from form', 'أعد الإنشاء من النموذج')) + '</button></div></div>' +
      '<div><div class="lab">' + esc(tt('Formatted view', 'العرض المنسَّق')) + '</div><div class="doc" id="docview" dir="auto">' + blocksHtml(d.preview) + '</div></div></div>';
  }
  function blocksHtml(text) {
    return PH.parseBlocks(text).map(function (b) {
      if (b.k === 'h') return '<h' + (b.n + 1) + '>' + ph(b.t) + '</h' + (b.n + 1) + '>';
      if (b.k === 't') return '<div class="tw"><table><thead><tr>' + b.rows[0].map(function (c) { return '<th>' + ph(c) + '</th>'; }).join('') + '</tr></thead><tbody>' + b.rows.slice(1).map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + ph(c) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
      if (b.k === 'b') return '<ul>' + b.items.map(function (i) { return '<li>' + ph(i) + '</li>'; }).join('') + '</ul>';
      return '<p>' + ph(b.t) + '</p>';
    }).join('');
  }

  function pReview(t, d) {
    ensurePreview(t, d);
    var st = PH.statusOf(t, d, lang), items = PH.checklist(t, lang), un = PH.unresolved(d.preview);
    var miss = PH.missingRequired(t, d);
    var blocks = [];
    if (st.errors.length) blocks.push('<div class="notice bad"><b>' + esc(tt('Must fix before export', 'يجب تصحيحه قبل التصدير')) + '</b><ul>' + st.errors.map(function (e) { return '<li>' + esc(e.msg) + '</li>'; }).join('') + '</ul></div>');
    if (miss.length) blocks.push('<div class="notice"><b>' + esc(tt('Missing information', 'معلومات ناقصة')) + '</b><ul>' + miss.map(function (f) { return '<li>' + esc(T(f.label)) + '</li>'; }).join('') + '</ul></div>');
    if (st.warnings.length) blocks.push('<div class="notice"><b>' + esc(tt('Check these', 'تحقق من هذه')) + '</b><ul>' + st.warnings.map(function (w) { return '<li>' + esc(w) + '</li>'; }).join('') + '</ul></div>');
    if (un.length) blocks.push('<div class="notice"><b>' + esc(tt('Open placeholders in the document', 'عناصر نائبة مفتوحة في المستند')) + '</b><p>' + un.slice(0, 12).map(function (x) { return '<span class="ph">' + esc(x) + '</span>'; }).join(' ') + '</p></div>');
    if (!blocks.length) blocks.push('<div class="notice ok"><b>' + esc(tt('No missing information found.', 'لا توجد معلومات ناقصة.')) + '</b></div>');
    var explicit = t.curated && t.curated.hasCalc ? '<div class="notice ok"><b>' + esc(tt('Calculations', 'الحسابات')) + '</b><p>' + esc(liveText(t, d) || '—') + '</p><small>' + esc(tt('Formulas are shown in the exported spreadsheet. People make the decisions.', 'تظهر المعادلات في الجدول المصدَّر. والقرار للأشخاص.')) + '</small></div>' : '';
    return '<h2>' + esc(tt('Review', 'راجع')) + ' <span class="pill ' + (st.status === 'ready' ? 'ok' : 'draft') + '">' + esc(st.status === 'ready' ? tt('Ready for review', 'جاهز للمراجعة') : tt('Draft', 'مسودة')) + '</span></h2>' + blocks.join('') + explicit +
      '<h3>' + esc(tt('Checklist', 'قائمة المراجعة')) + '</h3><ul class="checklist">' + items.map(function (it) { return '<li><label class="chk"><input type="checkbox" data-chk="' + it.id + '"' + (d.checks[it.id] ? ' checked' : '') + '> <span>' + (it.legal ? '<span class="pill legal">' + esc(tt('Legal', 'قانوني')) + '</span> ' : '') + esc(it.text) + '</span></label></li>'; }).join('') + '</ul>' +
      '<p class="note">' + esc(tt('Ticking boxes marks this draft "Ready for review". It never means "Approved"; approval happens outside this app.', 'تحديد المربعات يجعل المسودة "جاهزة للمراجعة" ولا يعني "معتمدة"؛ فالاعتماد يتم خارج هذا التطبيق.')) + '</p>' +
      '<h3>' + esc(tt('Document details', 'بيانات المستند')) + '</h3><div class="metaform"><div class="fld"><label for="m-owner">' + esc(tt('Owner', 'المالك')) + '</label><input id="m-owner" data-meta="owner" type="text" maxlength="80" dir="auto" value="' + esc(d.meta.owner) + '"></div><div class="fld"><label for="m-ver">' + esc(tt('Version', 'الإصدار')) + '</label><input id="m-ver" data-meta="version" type="text" maxlength="10" value="' + esc(d.meta.version) + '"></div><div class="fld"><label for="m-rev">' + esc(tt('Reviewer', 'المراجع')) + '</label><input id="m-rev" data-meta="reviewer" type="text" maxlength="80" dir="auto" value="' + esc(d.meta.reviewer) + '"></div></div>';
  }

  function exportBlock(t, d) {
    ensurePreview(t, d);
    var st = PH.statusOf(t, d, lang), un = PH.unresolved(d.preview), types = PH.exportTypes(t, d.preview);
    var reason = '';
    if (st.errors.length) reason = tt('Export is blocked: ' + st.errors.length + ' required item(s) need fixing. Go to Review.', 'التصدير متوقف: يلزم تصحيح ' + st.errors.length + ' بند مطلوب. انتقل إلى المراجعة.');
    else if (un.length && !d.allowPh) reason = tt('This document still has ' + un.length + ' open placeholder(s). Complete them, or tick the box below to export anyway.', 'ما زال في المستند ' + un.length + ' عنصر نائب مفتوح. أكملها أو فعّل المربع أدناه للتصدير على أي حال.');
    var disabled = reason ? ' disabled aria-disabled="true"' : '';
    var btns = '<button type="button" class="btn fill" data-exp="docx"' + disabled + '>DOCX ' + esc(tt('(Word)', '(وورد)')) + '</button>' +
      (types.indexOf('xlsx') !== -1 ? '<button type="button" class="btn fill" data-exp="xlsx"' + disabled + '>XLSX ' + esc(tt('(Excel)', '(إكسل)')) + '</button>' : '') +
      '<button type="button" class="btn" data-exp="print"' + disabled + '>' + esc(tt('Print or save as PDF', 'اطبع أو احفظ كـ PDF')) + '</button>';
    return '<div class="actions">' + btns + '</div>' +
      (reason ? '<p class="note warn" id="exreason">' + esc(reason) + '</p>' : '') +
      (un.length && !st.errors.length ? '<label class="chk"><input type="checkbox" id="allowPh"' + (d.allowPh ? ' checked' : '') + '> <span>' + esc(tt('Export with open placeholders', 'صدّر مع وجود عناصر نائبة مفتوحة')) + '</span></label>' : '') +
      '<p class="note">' + esc(tt('File name: ', 'اسم الملف: ')) + '<code>' + esc(PH.fileName(t, d, lang, 'docx')) + '</code></p>' +
      '<p class="note">' + esc(tt('The exported document matches the preview above, is marked Draft, and needs HR and legal review.', 'يطابق المستند المصدَّر المعاينة أعلاه ومعلَّم كمسودة ويحتاج إلى مراجعة الموارد البشرية والشؤون القانونية.')) + '</p>';
  }
  function promptBlock(t, d) {
    var slots = PH.promptSlots(t, d, lang), miss = slots.filter(function (s) { return !s.value; });
    var out = d.promptOut ? '<div class="block"><div class="bhead"><span class="blabel">' + esc(tt('Your prompt', 'الأمر الخاص بك')) + '</span><span class="acts"><button type="button" class="btn" data-copyp="built">' + esc(T(U.copy)) + '</button></span></div><pre class="code" id="promptpre" dir="auto" tabindex="0">' + ph(d.promptOut) + '</pre></div>' : '';
    return '<p class="note">' + esc(tt('Copy into your approved AI tool; this app does not generate AI responses. Nothing is sent from this page.', 'انسخه إلى أداة الذكاء الاصطناعي المعتمدة لديك؛ هذا التطبيق لا يولّد ردودًا بالذكاء الاصطناعي. لا يُرسل أي شيء من هذه الصفحة.')) + '</p>' +
      (miss.length ? '<p class="note warn">' + esc(tt('Still empty in the prompt: ', 'ما زال فارغًا في الأمر: ') + miss.map(function (s) { return T(s.label); }).join('، ')) + '</p>' : '') +
      '<div class="actions"><button type="button" class="btn fill" data-act="buildprompt">' + esc(tt('Build prompt', 'ابنِ الأمر')) + '</button><button type="button" class="btn" data-act="origprompt" aria-expanded="' + (d.showOrig ? 'true' : 'false') + '">' + esc(tt('View original prompt', 'اعرض الأمر الأصلي')) + '</button></div>' + out +
      (d.showOrig ? '<div class="block"><div class="bhead"><span class="blabel">' + esc(tt('Original prompt', 'الأمر الأصلي')) + '</span><span class="acts"><button type="button" class="btn" data-copyp="orig">' + esc(T(U.copy)) + '</button></span></div><pre class="code" dir="' + (lang === 'ar' ? 'rtl' : 'ltr') + '">' + ph(PH.originalPrompt(t, lang)) + '</pre></div>' : '') +
      '<div id="copyfb"></div>';
  }
  function pExport(t, d) {
    return '<h2>' + esc(tt('Export', 'صدّر')) + '</h2><section><h3>' + esc(tt('Download the document', 'نزّل المستند')) + '</h3>' + exportBlock(t, d) + '</section>' +
      '<section><h3>' + esc(tt('Prompt for an external AI tool (optional)', 'أمر لأداة ذكاء اصطناعي خارجية (اختياري)')) + '</h3>' + promptBlock(t, d) + '</section>';
  }

  /* ---------- 6. Export and copy actions ---------- */
  function metaFor(t, d) {
    var st = PH.statusOf(t, d, lang), q = t.curated && t.curated.qualifier ? t.curated.qualifier(d.v) : '';
    return { title: T(t.title) + (q ? ' — ' + q : ''), status: st.status, owner: d.meta.owner, version: d.meta.version, reviewer: d.meta.reviewer, date: today(), lang: lang, statusLabel: st.status === 'ready' ? tt('Ready for review', 'جاهز للمراجعة') : tt('Draft', 'مسودة') };
  }
  function runExport(kind) {
    var t = curTool, d = draftOf(t);
    ensurePreview(t, d);
    var st = PH.statusOf(t, d, lang), un = PH.unresolved(d.preview);
    if (st.errors.length || (un.length && !d.allowPh)) { say(tt('Export is blocked. See the reason below the buttons.', 'التصدير متوقف. راجع السبب أسفل الأزرار.'), 'err'); return; }
    var meta = metaFor(t, d);
    try {
      if (kind === 'print') {
        document.getElementById('printArea').innerHTML = '<h1>' + esc(meta.title) + '</h1><p><b>' + esc(meta.statusLabel) + '</b> · ' + esc(meta.owner || '') + ' · v' + esc(meta.version) + ' · ' + esc(meta.date) + '</p>' + blocksHtml(d.preview) + '<p class="note">' + esc(tt('This draft needs HR and legal review before use.', 'هذه مسودة تتطلب مراجعة الموارد البشرية والشؤون القانونية قبل الاستخدام.')) + '</p>';
        document.getElementById('printArea').setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
        window.print();
        say(tt('Print dialog opened. Choose "Save as PDF" to make a PDF.', 'فُتح مربع الطباعة. اختر "حفظ كـ PDF" لإنشاء ملف PDF.'));
        return;
      }
      var blob, ext = kind;
      if (kind === 'docx') blob = PH.buildDocx(d.preview, meta);
      else {
        var sheets = t.curated && t.curated.xlsx ? t.curated.xlsx(d.v, lang, { status: meta.statusLabel }) : PH.sheetsFromText(d.preview, meta);
        blob = PH.buildXlsx(sheets, lang);
      }
      PH.download(blob, PH.fileName(t, d, lang, ext));
      say(tt('Downloaded ' + PH.fileName(t, d, lang, ext) + '. Open it to check it before sharing.', 'تم تنزيل ' + PH.fileName(t, d, lang, ext) + '. افتحه وتحقق منه قبل مشاركته.'));
    } catch (e) {
      say(tt('The export failed. Your entries are still here. Try again, or use Print.', 'فشل التصدير. ما زالت إدخالاتك هنا. حاول مرة أخرى أو استخدم الطباعة.'), 'err');
    }
  }
  function doCopy(text, after) {
    function fb() {
      var ok = false;
      try { var ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;opacity:0;top:0;left:0'; document.body.appendChild(ta); ta.select(); ok = document.execCommand('copy'); document.body.removeChild(ta); } catch (e) {}
      after(ok);
    }
    try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { after(true); }, fb); else fb(); } catch (e) { fb(); }
  }
  function copyWithFallback(text) {
    doCopy(text, function (ok) {
      var box = document.getElementById('copyfb');
      if (ok) { say(tt('Copied to the clipboard.', 'تم النسخ إلى الحافظة.')); if (box) box.innerHTML = ''; return; }
      say(tt('Copying was blocked. Select the text below and copy it yourself (Ctrl+C).', 'تم حظر النسخ. حدّد النص أدناه وانسخه بنفسك (Ctrl+C).'), 'err');
      if (box) { box.innerHTML = '<label class="lab" for="fbta">' + esc(tt('Select and copy', 'حدّد وانسخ')) + '</label><textarea id="fbta" readonly rows="8" dir="auto">' + esc(text) + '</textarea>'; var ta = document.getElementById('fbta'); ta.focus(); ta.select(); }
    });
  }

  /* ---------- 7. Search ---------- */
  function runSearch() {
    var box = document.getElementById('results'), body = document.getElementById('homebody');
    if (!box || !body) return;
    var q = query.trim();
    if (!q) { box.hidden = true; body.hidden = false; box.innerHTML = ''; return; }
    var hits = PH.search(q, lang);
    body.hidden = true; box.hidden = false;
    var head = '<div class="sec-h"><h2 id="rc" aria-live="polite">' + esc(hits.length ? tt(hits.length + ' result' + (hits.length > 1 ? 's' : '') + ' for "' + q + '"', hits.length + ' نتيجة عن "' + q + '"') : tt('No results for "' + q + '"', 'لا توجد نتائج عن "' + q + '"')) + '</h2><button type="button" class="btn ghost sm" data-act="clearq">' + esc(T(U.clear)) + '</button></div>';
    if (!hits.length) {
      var sug = ['job description', 'scorecard', 'onboarding', 'attrition', 'وصف وظيفي', 'استبيان'];
      box.innerHTML = head + '<p class="empty">' + esc(tt('Try a shorter word, a synonym, or one of these:', 'جرّب كلمة أقصر أو مرادفًا أو إحدى هذه:')) + '</p><p class="chips">' + sug.map(function (s) { return '<button type="button" class="chip" data-sug="' + esc(s) + '">' + esc(s) + '</button>'; }).join('') + '</p><p><a href="#choose">' + esc(T(U.choose)) + '</a></p>';
      return;
    }
    box.innerHTML = head + '<ul class="hits">' + hits.slice(0, 20).map(function (h) {
      var t = h.tool;
      return '<li><a class="hit" href="#tool-' + t.id + '"><small>' + t.id.replace('-', '.').replace(/^0/, '') + ' · ' + esc(T(t.moduleTitle)) + '</small><b>' + esc(T(t.title)) + '</b><span class="tdesc">' + esc(h.context) + '</span></a></li>';
    }).join('') + '</ul>';
  }

  /* ---------- 8. Router ---------- */
  function render(routeChanged) {
    var h = (location.hash || '').replace('#', ''), html, mm;
    curTool = null;
    if ((mm = /^module-(\d\d)\/(\d)$/.exec(h))) { location.replace('#tool-' + mm[1] + '-' + mm[2]); return; }
    if ((mm = /^tool-(\d\d)-(\d)$/.exec(h))) {
      var t = PH.getTool(mm[1] + '-' + mm[2]);
      if (t) { curTool = t; remember(recents, 'phhr-recent', t.id, 8); html = viewTool(t); } else html = viewNotFound();
    } else if ((mm = /^module-(\d\d)$/.exec(h))) {
      var idx = -1; PH.MODULES.forEach(function (m, i) { if (m.id === mm[1]) idx = i; });
      html = idx >= 0 ? viewModule(idx) : viewNotFound();
    } else if (h === 'start-here') html = viewStart();
    else if (h === 'choose') html = viewChoose();
    else if (h === 'about') html = viewAbout();
    else if (h === '' || h === 'home' || h === 'browse') html = viewHome();
    else html = viewNotFound();
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.title = (curTool ? T(curTool.title) + ' · ' : '') + T(U.h1);
    document.getElementById('brand1').textContent = lang === 'ar' ? 'باور هاوس' : 'Power House';
    document.getElementById('brand2').textContent = lang === 'ar' ? 'الموارد البشرية' : 'HR Toolkit';
    document.getElementById('skip').textContent = T(U.skip);
    document.getElementById('app').innerHTML = html;
    document.getElementById('foot').innerHTML = esc(T(U.footer)) + ' · <a href="#about">' + esc(T(U.about)) + '</a>';
    document.querySelectorAll('.seg button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.lang === lang ? 'true' : 'false'); });
    if (routeChanged) { window.scrollTo(0, 0); var h1 = document.querySelector('#app h1'); if (h1) h1.focus({ preventScroll: true }); }
    if (document.getElementById('q')) runSearch();
  }
  function rerenderKeep() { // re-render in place, keep scroll and focus on the same control
    var ae = document.activeElement, id = ae && ae.id, y = window.scrollY;
    render(false); window.scrollTo(0, y);
    if (id) { var n = document.getElementById(id); if (n) n.focus(); }
  }
  function goStep(step, focusErr) {
    var d = draftOf(curTool), prev = d.step || 'understand';
    if (prev === 'fill' && step !== 'fill' && STEPS.map(function (s) { return s[0]; }).indexOf(step) > 2) {
      var v = PH.validate(curTool, d, lang);
      if (v.errors.length) { d.showErrors = true; d.step = 'fill'; render(false); var es = document.getElementById('errsum'); if (es) es.focus(); say(tt('Please fix the highlighted items first.', 'يرجى تصحيح البنود المعلَّمة أولًا.'), 'err'); return; }
    }
    d.step = step; d.showErrors = false; render(false); window.scrollTo(0, 0);
    var hh = document.querySelector('#panel h2'); if (hh) { hh.setAttribute('tabindex', '-1'); hh.focus({ preventScroll: true }); }
  }

  /* ---------- 9. Dialog ---------- */
  function confirmDialog(title, text, ok) {
    return new Promise(function (resolve) {
      var dlg = document.getElementById('dlg');
      if (!dlg || !dlg.showModal) { resolve(window.confirm(title + '\n' + text)); return; }
      dlg.innerHTML = '<form method="dialog"><h2>' + esc(title) + '</h2><p>' + esc(text) + '</p><div class="actions"><button class="btn" value="no">' + esc(tt('Cancel', 'إلغاء')) + '</button><button class="btn fill" value="yes">' + esc(ok) + '</button></div></form>';
      dlg.onclose = function () { resolve(dlg.returnValue === 'yes'); };
      dlg.returnValue = 'no'; dlg.showModal();
    });
  }

  /* ---------- 10. Events ---------- */
  function setValue(el) {
    var t = curTool; if (!t) return;
    var d = draftOf(t), k = el.getAttribute('data-k');
    if (k == null) return;
    if (el.hasAttribute('data-r')) {
      var rows = d.v[k] || (d.v[k] = []), r = +el.getAttribute('data-r'); rows[r] = rows[r] || {};
      rows[r][el.getAttribute('data-c')] = el.value;
    } else d.v[k] = el.value;
    d.dirty = true; persist();
    var lv = document.getElementById('live'); if (lv) lv.textContent = liveText(t, d);
  }
  document.addEventListener('input', function (e) {
    var el = e.target;
    if (el.id === 'q') { query = el.value; runSearch(); return; }
    if (el.id === 'pv' && curTool) {
      var d = draftOf(curTool); d.preview = el.value; d.edited = (el.value !== d.snapshot) || d.edited; d.dirty = true; persist();
      var dv = document.getElementById('docview'); if (dv) dv.innerHTML = blocksHtml(el.value);
      return;
    }
    if (el.hasAttribute && el.hasAttribute('data-k')) setValue(el);
    if (el.hasAttribute && el.hasAttribute('data-meta') && curTool) { var dd = draftOf(curTool); dd.meta[el.getAttribute('data-meta')] = el.value; dd.dirty = true; persist(); }
  });
  document.addEventListener('change', function (e) {
    var el = e.target;
    if (el.id === 'saveOn') {
      saveOn = el.checked; store.set('phhr-save', saveOn ? '1' : '0');
      if (saveOn) { persist(); say(tt('Saved on this device is on. Avoid this on shared computers.', 'الحفظ على هذا الجهاز مفعّل. تجنّبه على الأجهزة المشتركة.')); }
      else { store.del('phhr-drafts'); say(tt('Saving is off and saved drafts were deleted. Your entries stay in this tab.', 'توقف الحفظ وحُذفت المسودات المحفوظة. تبقى إدخالاتك في هذه الصفحة.')); }
    } else if (el.id === 'allowPh' && curTool) { draftOf(curTool).allowPh = el.checked; rerenderKeep(); }
    else if (el.hasAttribute && el.hasAttribute('data-chk') && curTool) {
      var d = draftOf(curTool); d.checks[el.getAttribute('data-chk')] = el.checked; d.dirty = true; persist();
      var st = PH.statusOf(curTool, d, lang), pill = document.querySelector('#panel h2 .pill');   // update in place so keyboard focus stays on the checkbox
      if (pill) { pill.className = 'pill ' + (st.status === 'ready' ? 'ok' : 'draft'); pill.textContent = st.status === 'ready' ? tt('Ready for review', 'جاهز للمراجعة') : tt('Draft', 'مسودة'); }
    }
  });
  document.addEventListener('keydown', function (e) {
    var a = document.activeElement;
    if (e.key === 'ArrowDown' && a && a.id === 'q') { var f = document.querySelector('#results .hit'); if (f) { e.preventDefault(); f.focus(); } }
    else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && a && a.classList && a.classList.contains('hit')) {
      var hits = Array.prototype.slice.call(document.querySelectorAll('#results .hit')), i = hits.indexOf(a);
      e.preventDefault();
      if (e.key === 'ArrowDown') (hits[i + 1] || hits[i]).focus(); else if (i === 0) document.getElementById('q').focus(); else hits[i - 1].focus();
    } else if (e.key === 'Escape' && a && a.id === 'q' && query) { query = ''; a.value = ''; runSearch(); }
  });
  document.addEventListener('click', function (e) {
    var b = e.target.closest('button, a');
    if (!b) return;
    var t = curTool, d = t ? draftOf(t) : null;
    if (b.dataset.lang) { lang = b.dataset.lang; store.set('phhr-lang', lang); rerenderKeep(); return; }
    if (b.dataset.copyctx !== undefined && b.dataset.copyctx !== '') { doCopy(START.ctx[+b.dataset.copyctx], function (ok) { say(ok ? tt('Copied to the clipboard.', 'تم النسخ إلى الحافظة.') : tt('Copying was blocked. Select the text and copy it yourself.', 'تم حظر النسخ. حدّد النص وانسخه بنفسك.'), ok ? 'ok' : 'err'); }); return; }
    if (b.dataset.fav) { var id = b.dataset.fav, i = favs.indexOf(id); if (i >= 0) favs.splice(i, 1); else favs.push(id); store.set('phhr-fav', JSON.stringify(favs)); rerenderKeep(); say(i >= 0 ? tt('Removed from favourites.', 'أُزيلت من المفضلة.') : tt('Added to favourites.', 'أُضيفت إلى المفضلة.')); return; }
    if (b.dataset.step) { goStep(b.dataset.step); return; }
    if (b.dataset.go) { goStep(b.dataset.go); return; }
    if (b.dataset.choose !== undefined) { chooserPath.push(+b.dataset.choose); render(false); var hh = document.querySelector('#app h1'); if (hh) hh.focus(); return; }
    if (b.dataset.sug) { query = b.dataset.sug; var q = document.getElementById('q'); if (q) { q.value = query; q.focus(); } runSearch(); return; }
    if (b.dataset.rowadd && d) { var f = t.fields.filter(function (x) { return x.key === b.dataset.rowadd; })[0]; (d.v[f.key] = d.v[f.key] || []).push({}); d.dirty = true; rerenderKeep(); return; }
    if (b.dataset.rowdel && d) { var p = b.dataset.rowdel.split(':'); d.v[p[0]].splice(+p[1], 1); d.dirty = true; persist(); rerenderKeep(); return; }
    if (b.dataset.exp && d) { runExport(b.dataset.exp); return; }
    if (b.dataset.copyp && d) {
      var txt = b.dataset.copyp === 'orig' ? PH.originalPrompt(t, lang) : d.promptOut;
      copyWithFallback(txt); return;
    }
    switch (b.dataset.act) {
      case 'browse': var m = document.getElementById('modules'); if (m) { m.scrollIntoView({ block: 'start' }); var fl = m.querySelector('a'); if (fl) fl.focus({ preventScroll: true }); } break;
      case 'cback': chooserPath.pop(); render(false); break;
      case 'crestart': chooserPath = []; render(false); break;
      case 'clearq': query = ''; var qi = document.getElementById('q'); if (qi) { qi.value = ''; qi.focus(); } runSearch(); break;
      case 'regen': if (d) { d.edited = false; ensurePreview(t, d); render(false); say(tt('Preview regenerated from the form.', 'أُعيد إنشاء المعاينة من النموذج.')); } break;
      case 'keep': if (d) { d.snapshot = generated(t, d); render(false); } break;
      case 'example': if (d) { applyExample(t, d); d.showErrors = false; render(false); say(tt('Synthetic example loaded. Replace it with your own details.', 'تم تحميل مثال افتراضي. استبدله بتفاصيلك.')); } break;
      case 'buildprompt': if (d) {
        d.promptOut = PH.promptText(t, d, lang); render(false);
        var un = PH.unresolved(d.promptOut).filter(function (x) { return PH.promptMissing(t, d, lang).length; });
        say(PH.promptMissing(t, d, lang).length ? tt('Prompt built, but some details are still empty.', 'تم بناء الأمر لكن بعض التفاصيل ما زالت فارغة.') : tt('Prompt built.', 'تم بناء الأمر.'));
        var pp = document.getElementById('promptpre'); if (pp) pp.focus({ preventScroll: false });
      } break;
      case 'origprompt': if (d) { d.showOrig = !d.showOrig; rerenderKeep(); } break;
      case 'reset': if (d) confirmDialog(tt('Reset this tool?', 'إعادة ضبط هذه الأداة؟'), tt('All entries, edits and checklist ticks for this tool will be cleared. This cannot be undone.', 'ستُمسح كل الإدخالات والتعديلات وعلامات القائمة لهذه الأداة. لا يمكن التراجع.'), tt('Reset', 'إعادة ضبط')).then(function (ok) { if (ok) { DR[t.id] = PH.newDraft(); persist(); render(false); say(tt('Tool reset.', 'تمت إعادة ضبط الأداة.')); } }); break;
      case 'wipe': confirmDialog(tt('Delete saved data?', 'حذف البيانات المحفوظة؟'), tt('Saved drafts, favourites, recent tools and settings in this browser will be deleted.', 'ستُحذف المسودات المحفوظة والمفضلة والأدوات الأخيرة والإعدادات في هذا المتصفح.'), tt('Delete', 'احذف')).then(function (ok) { if (ok) { ['phhr-drafts', 'phhr-fav', 'phhr-recent', 'phhr-save'].forEach(store.del); DR = {}; favs = []; recents = []; saveOn = false; say(tt('Saved data deleted.', 'حُذفت البيانات المحفوظة.')); render(false); } }); break;
    }
  });
  function applyExample(t, d) {
    var ex = t.curated.example || {};
    t.fields.forEach(function (f) {
      if (f.type === 'rows') { var src = ex[f.key]; if (src) d.v[f.key] = src.map(function (r) { var o = {}; Object.keys(r).forEach(function (k) { o[k] = Array.isArray(r[k]) ? r[k][L()] : r[k]; }); return o; }); }
      else if (f.example) d.v[f.key] = f.example[L()];
      else if (ex[f.key]) d.v[f.key] = ex[f.key][L()];
    });
    if (t.id === '10-2') { d.v.months = '6'; d.v.hcStart = '40'; d.v.hcEnd = '44'; d.v.leavers = '3'; d.v.voluntary = '2'; }
    if (t.id === '02-2') d.v.duties = [{ duty: tt('Prepare technical and commercial offers', 'إعداد العروض الفنية والتجارية'), output: tt('Submitted offer', 'عرض مقدَّم'), measure: tt('On-time submission', 'التسليم في الموعد'), share: '60' }, { duty: tt('Track bid status in the CRM', 'متابعة حالة العطاءات في النظام'), output: tt('Updated pipeline', 'قائمة محدَّثة'), measure: tt('Weekly update', 'تحديث أسبوعي'), share: '40' }];
    if (t.id === '02-3') d.v.skills = [{ skill: tt('Reading technical specifications', 'قراءة المواصفات الفنية'), group: 'technical', level: 'must', verify: tt('Short exercise', 'تمرين قصير') }, { skill: 'Excel', group: 'tools', level: 'must', verify: tt('Practical test', 'اختبار عملي') }];
    if (t.id === '02-4') d.v.outcomes = [{ period: 'd90', outcome: tt('Submits offers without supervision', 'يقدّم العروض دون إشراف'), measure: tt('Offers submitted on time', 'العروض المقدَّمة في موعدها'), target: '90%', source: 'CRM' }];
    d.dirty = true; persist();
  }
  window.addEventListener('hashchange', function () { render(true); });
  window.addEventListener('beforeunload', function (e) { if (anyDirty() && !saveOn) { e.preventDefault(); e.returnValue = ''; } });
  window.addEventListener('afterprint', function () { var p = document.getElementById('printArea'); if (p) p.innerHTML = ''; });

  PH.buildIndex(PH.TOOLS);
  // Neutral wording for the shared context block text
  START.steps = START.steps; // (kept explicit for the content inventory)
  render(true);
  window.PH_APP = { render: render, state: function () { return DR; } };
})();
