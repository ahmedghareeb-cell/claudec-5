(function () {
  'use strict';
  var lang = 'en';
  try {
    var saved = localStorage.getItem('phhr-lang');
    if (saved === 'ar' || saved === 'en') lang = saved;
    else if ((navigator.language || '').toLowerCase().indexOf('ar') === 0) lang = 'ar';
  } catch (e) {}
  var openSet = {};          // "m:c" keys of open tools
  var query = '';
  var L = function () { return lang === 'ar' ? 1 : 0; };
  var T = function (a) { return a[L()]; };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var ph = function (s) { return esc(s).replace(/\[[^\]\n]{1,90}\]/g, function (m) { return '<span class="ph">' + m + '</span>'; }); };

  var U = {
    heroEyebrow: ['A complete HR toolkit built with Claude', 'حقيبة موارد بشرية متكاملة مبنية بالاستعانة بكلود'],
    h1a: ['The Power House', 'حقيبة أدوات'],
    h1b: ['HR Toolkit', 'الموارد البشرية'],
    lede: ['Copy-paste prompts, fill-in templates and worked examples for every stage of the employee lifecycle, in English and Arabic, with Egyptian labour-law checkpoints.', 'أوامر جاهزة للنسخ وقوالب قابلة للتعبئة وأمثلة تطبيقية لكل مرحلة من دورة حياة الموظف، بالعربية والإنجليزية، مع نقاط التزام بقانون العمل المصري.'],
    stats: ['10 modules', '10 وحدات', '40 tools', '40 أداة', 'English + العربية', 'English + العربية'],
    search: ['Search prompts and templates', 'ابحث في الأوامر والقوالب'],
    startBtn: ['Start here', 'ابدأ هنا'],
    reviewed: ['Last reviewed: 4 Nov 2026', 'آخر مراجعة: 4 نوفمبر 2026'],
    sources: ['Sources', 'المصادر'],
    modules: ['The 10 modules', 'الوحدات العشر'],
    startTitle: ['Start here', 'ابدأ من هنا'],
    startText: ['Paste the company context into Claude once, then run any module. Includes the golden rules for using AI with people data.', 'الصق سياق الشركة في كلود مرة واحدة ثم شغّل أي وحدة. يتضمن القواعد الذهبية لاستخدام الذكاء الاصطناعي مع بيانات الموظفين.'],
    open: ['Open the guide', 'افتح الدليل'],
    openModule: ['Open module', 'افتح الوحدة'],
    all: ['All modules', 'كل الوحدات'],
    feed: ['Attach to Claude', 'أرفق مع كلود'],
    tools: ['The four tools', 'الأدوات الأربع'],
    prompt: ['Prompt for Claude', 'الأمر الموجَّه إلى كلود'],
    tpl: ['Template', 'القالب'],
    copy: ['Copy', 'نسخ'],
    copied: ['Copied', 'تم النسخ'],
    copyOther: ['Copy in Arabic', 'نسخ بالإنجليزية'],
    select: ['Select the text to copy', 'حدّد النص لنسخه'],
    example: ['Worked example', 'مثال تطبيقي'],
    scen: ['Scenario', 'الموقف'],
    res: ['What Claude produces', 'ما ينتجه كلود'],
    law: ['Egypt checkpoints', 'نقاط الالتزام في مصر'],
    lawNote: ['Guidance based on public summaries of Labour Law No. 14 of 2025 (in force since 1 September 2025). Implementing decisions are still being issued. Confirm every point with legal counsel before acting.', 'إرشادات مبنية على ملخصات عامة لقانون العمل رقم 14 لسنة 2025 (ساري منذ 1 سبتمبر 2025). القرارات التنفيذية ما زالت تصدر. أكّد كل نقطة مع الشؤون القانونية قبل التنفيذ.'],
    next: ['Next module', 'الوحدة التالية'],
    prev: ['Previous module', 'الوحدة السابقة'],
    none: ['No results. Try a shorter word.', 'لا توجد نتائج. جرّب كلمة أقصر.'],
    footer: ['Drafts from Claude are a starting point. HR and legal review every document before it reaches employees.', 'مسودات كلود نقطة بداية. تراجع الموارد البشرية والشؤون القانونية كل مستند قبل وصوله إلى الموظفين.']
  };

  var START = {
    ctxTitle: ['Company context block', 'كتلة سياق الشركة'],
    ctxHelp: ['Paste this at the start of any HR chat with Claude. Edit the brackets once and reuse it.', 'الصق هذا في بداية أي محادثة موارد بشرية مع كلود. عدّل ما بين الأقواس مرة واحدة وأعد استخدامه.'],
    ctx: [
`You are supporting the HR team at Power House (Egypt). We supply industrial equipment to the oil and gas sector. Our clients include public-sector oil and gas companies and EPC contractors, and we work with international principals and vendors.

Teams: Sales and Account Management, Tendering, Procurement and Vendor Management, Logistics and Customs, Finance and Collections, Technical and Service, HR and Admin. We use Odoo CRM. Headcount: [NUMBER].

Rules for every answer:
- Write in [ENGLISH / ARABIC / BOTH]. Use plain, professional, warm language and short sentences.
- Follow Egyptian Labour Law No. 14 of 2025. Mark anything legal you are unsure about with [LEGAL CHECK].
- Never invent facts about our company. Write [TO CONFIRM] for anything I have not given you.
- Never use gender, age, religion or marital status in any decision logic.
- You draft. HR and managers decide.`,
`أنت تدعم فريق الموارد البشرية في باور هاوس (مصر). نورّد معدات صناعية لقطاع البترول والغاز. من عملائنا شركات بترول وغاز من القطاع العام ومقاولو الهندسة والتوريد والإنشاء، ونعمل مع شركات أم دولية وموردين.

الفرق: المبيعات وإدارة الحسابات، المناقصات، المشتريات وإدارة الموردين، اللوجستيات والجمارك، المالية والتحصيل، الفني والخدمة، الموارد البشرية والإدارة. نستخدم أودو CRM. عدد الموظفين: [العدد].

قواعد لكل إجابة:
- اكتب بـ [الإنجليزية / العربية / كلتيهما]. استخدم لغة بسيطة ومهنية ودودة وجملًا قصيرة.
- التزم بقانون العمل المصري رقم 14 لسنة 2025. ضع [مراجعة قانونية] على أي أمر قانوني لست متأكدًا منه.
- لا تخترع معلومات عن شركتنا. اكتب [للتأكيد] لأي معلومة لم أعطها لك.
- لا تستخدم النوع أو السن أو الدين أو الحالة الاجتماعية في أي منطق قرار.
- أنت تصيغ والموارد البشرية والمديرون يقررون.`
    ],
    stepsTitle: ['How to use any module', 'كيف تستخدم أي وحدة'],
    steps: [
      ['Open a module and read the "Attach to Claude" note. Gather those inputs first.', 'افتح وحدة واقرأ ملاحظة "أرفق مع كلود". اجمع هذه المدخلات أولًا.'],
      ['Copy the prompt, paste it into Claude after your context block, fill every highlighted bracket and attach the data.', 'انسخ الأمر والصقه في كلود بعد كتلة السياق، واملأ كل قوس مميّز وأرفق البيانات.'],
      ['Ask Claude: "What would make this unfair, unclear or non-compliant?" Then edit, get legal review where flagged, and save the final version.', 'اسأل كلود: "ما الذي قد يجعل هذا غير عادل أو غير واضح أو غير متوافق؟" ثم عدّل، واطلب مراجعة قانونية حيث نُبّه، واحفظ النسخة النهائية.']
    ],
    rulesTitle: ['Golden rules', 'القواعد الذهبية'],
    rules: [
      ['Claude drafts, people decide', 'كلود يصيغ والناس يقررون'],
      ['Hiring, discipline, pay and termination decisions stay with HR and line managers.', 'قرارات التعيين والتأديب والأجور وإنهاء الخدمة تبقى لدى الموارد البشرية والمديرين المباشرين.'],
      ['Protect people data', 'احمِ بيانات الموظفين'],
      ['Remove names, national ID numbers and individual salaries before sharing a file, unless the task truly needs them and you use an approved account.', 'احذف الأسماء وأرقام البطاقات القومية والرواتب الفردية قبل مشاركة أي ملف، إلا إذا احتاجتها المهمة فعلًا وتستخدم حسابًا معتمدًا.'],
      ['Legal flags are not optional', 'العلامات القانونية ليست اختيارية'],
      ['Every [LEGAL CHECK] goes to legal counsel before publication. Articles and ministerial decisions are still being clarified.', 'كل [مراجعة قانونية] تُرسل إلى الشؤون القانونية قبل النشر. المواد والقرارات الوزارية ما زالت تتضح.'],
      ['Close every bracket', 'أغلق كل قوس'],
      ['Replace each [PLACEHOLDER] and [TO CONFIRM] before anything is sent.', 'استبدل كل [عنصر نائب] و[للتأكيد] قبل إرسال أي شيء.'],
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
  var CHEV = '<svg class="chev" width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M5 7.5l5 5 5-5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var ARROW = function () { return lang === 'ar' ? '←' : '→'; };

  function copyBtn(m, c, kind, li, label, cls) {
    return '<button type="button" class="btn ' + (cls || '') + '" data-copy="' + m + ':' + c + ':' + kind + ':' + li + '">' + esc(label) + '</button>';
  }
  function copyCtx(li, label, cls) {
    return '<button type="button" class="btn ' + (cls || '') + '" data-copyctx="' + li + '">' + esc(label) + '</button>';
  }

  // Sources and review date shown under every module's Egypt checkpoints.
  function lawMeta() {
    var links = START.src.map(function (s) { return '<a href="' + s[1] + '" rel="noopener" target="_blank">' + esc(s[0].split(':')[0]) + '</a>'; }).join(' · ');
    return '<p class="note lawmeta"><b>' + esc(U.reviewed[L()]) + '</b><br>' + esc(U.sources[L()]) + ': ' + links + '</p>';
  }

  /* ---------- views ---------- */
  function viewHome() {
    var stats = U.stats, s = '';
    for (var i = 0; i < 3; i++) s += '<li>' + esc(stats[i * 2 + L()]) + '</li>';
    var cards = MODULES.map(function (m, mi) {
      var items = m.comps.map(function (c) { return '<li>' + CHECK + '<span>' + esc(T(c.t)) + '</span></li>'; }).join('');
      return '<a class="card" href="#module-' + m.id + '"><div class="card-top"><span class="num">' + m.id + '</span><h3>' + esc(T(m.title)) + '</h3></div>' +
        '<p class="tag">' + esc(T(m.tag)) + '</p><ul class="checks">' + items + '</ul><span class="go">' + esc(U.openModule[L()]) + ' ' + ARROW() + '</span></a>';
    }).join('');
    return '<section class="hero"><p class="eyebrow">' + esc(U.heroEyebrow[L()]) + '</p>' +
      '<h1>' + esc(U.h1a[L()]) + '<em>' + esc(U.h1b[L()]) + '</em></h1><hr class="rule">' +
      '<p class="lede">' + esc(U.lede[L()]) + '</p><ul class="stats">' + s + '</ul>' +
      '<div class="searchrow"><div class="search"><input id="q" type="search" autocomplete="off" placeholder="' + esc(U.search[L()]) + '" aria-label="' + esc(U.search[L()]) + '" value="' + esc(query) + '"></div><a class="btn fill start-btn" href="#start-here">' + esc(U.startBtn[L()]) + ' ' + ARROW() + '</a></div></section>' +
      '<section class="sec" id="results" hidden></section>' +
      '<div id="homebody">' +
      '<section class="sec"><div class="sec-h"><h2>' + esc(U.modules[L()]) + '</h2></div><div class="grid">' + cards + '</div></section></div>';
  }

  function viewStart() {
    var steps = START.steps.map(function (s) { return '<li><span>' + esc(T(s)) + '</span></li>'; }).join('');
    var rules = '';
    for (var i = 0; i < START.rules.length; i += 2) rules += '<li><b>' + esc(T(START.rules[i])) + '</b>' + ph(T(START.rules[i + 1])) + '</li>';
    var src = START.src.map(function (s) { return '<li><a href="' + s[1] + '" rel="noopener" target="_blank">' + esc(s[0]) + '</a></li>'; }).join('');
    return '<div class="crumb"><a class="btn ghost" href="#home">' + (lang === 'ar' ? '→ ' : '← ') + esc(U.all[L()]) + '</a></div>' +
      '<section class="mh"><h1>' + esc(U.startTitle[L()]) + '</h1></section>' +
      '<section class="sec"><div class="sec-h"><h2>' + esc(START.ctxTitle[L()]) + '</h2></div><p class="lede">' + esc(START.ctxHelp[L()]) + '</p>' +
      '<div class="block"><div class="bhead"><span class="blabel">' + esc(START.ctxTitle[L()]) + '</span><span class="acts">' + copyCtx(L(), U.copy[L()], '') + copyCtx(1 - L(), U.copyOther[L()], 'ghost') + '</span></div>' +
      '<pre class="code" dir="' + (lang === 'ar' ? 'rtl' : 'ltr') + '">' + ph(START.ctx[L()]) + '</pre></div></section>' +
      '<section class="sec"><div class="sec-h"><h2>' + esc(START.stepsTitle[L()]) + '</h2></div><ol class="steps">' + steps + '</ol></section>' +
      '<section class="sec"><div class="sec-h"><h2>' + esc(START.rulesTitle[L()]) + '</h2></div><ul class="rules">' + rules + '</ul></section>' +
      '<section class="sec"><div class="sec-h"><h2>' + esc(START.srcTitle[L()]) + '</h2></div><ul class="src">' + src + '</ul><p class="note">' + esc(U.lawNote[L()]) + '</p><p class="note lawmeta"><b>' + esc(U.reviewed[L()]) + '</b></p></section>';
  }

  function viewModule(mi, deepCi) {
    var m = MODULES[mi], dir = lang === 'ar' ? 'rtl' : 'ltr';
    if (deepCi !== null && deepCi >= 0 && deepCi < m.comps.length) {
      for (var dk in openSet) if (dk.indexOf(mi + ':') === 0) delete openSet[dk];
      openSet[mi + ':' + deepCi] = true;
    }
    var has = false;
    for (var k in openSet) if (k.indexOf(mi + ':') === 0) { has = true; break; }
    if (!has) openSet[mi + ':0'] = true;
    var tools = m.comps.map(function (c, ci) {
      var open = openSet[mi + ':' + ci] ? ' open' : '';
      return '<details class="tool" data-key="' + mi + ':' + ci + '"' + open + '><summary><span class="tnum">' + m.id.replace(/^0/, '') + '.' + (ci + 1) + '</span><span><span class="ttitle">' + esc(T(c.t)) + '</span><br><span class="tdesc">' + esc(T(c.d)) + '</span></span>' + CHEV + '</summary>' +
        '<div class="tbody">' +
        '<div class="block"><div class="bhead"><span class="blabel">' + esc(U.prompt[L()]) + '</span><span class="acts">' + copyBtn(mi, ci, 'p', L(), U.copy[L()]) + copyBtn(mi, ci, 'p', 1 - L(), U.copyOther[L()], 'ghost') + '</span></div><pre class="code" dir="' + dir + '">' + ph(c.p[L()]) + '</pre></div>' +
        '<div class="block"><div class="bhead"><span class="blabel">' + esc(U.tpl[L()]) + '</span><span class="acts">' + copyBtn(mi, ci, 'f', L(), U.copy[L()]) + copyBtn(mi, ci, 'f', 1 - L(), U.copyOther[L()], 'ghost') + '</span></div><pre class="code tpl" dir="' + dir + '">' + ph(c.f[L()]) + '</pre></div>' +
        '</div></details>';
    }).join('');
    var law = m.law.map(function (x) { return '<li><span>' + esc(T(x)) + '</span></li>'; }).join('');
    var prev = MODULES[mi - 1], next = MODULES[mi + 1];
    var pn = '<nav class="pn" aria-label="Modules">' +
      (prev ? '<a href="#module-' + prev.id + '"><small>' + esc(U.prev[L()]) + '</small>' + prev.id + ' ' + esc(T(prev.title)) + '</a>' : '<span></span>') +
      (next ? '<a class="nx" href="#module-' + next.id + '"><small>' + esc(U.next[L()]) + '</small>' + next.id + ' ' + esc(T(next.title)) + '</a>' : '<span></span>') + '</nav>';
    return '<div class="crumb"><a class="btn ghost" href="#home">' + (lang === 'ar' ? '→ ' : '← ') + esc(U.all[L()]) + '</a></div>' +
      '<section class="mh"><span class="num">' + m.id + '</span><h1>' + esc(T(m.title)) + '</h1><p class="tag">' + esc(T(m.tag)) + '</p><p class="lede">' + esc(T(m.intro)) + '</p>' +
      '<div class="feed"><b>' + esc(U.feed[L()]) + '</b>' + esc(T(m.feed)) + '</div></section>' +
      '<section class="sec"><div class="sec-h"><h2>' + esc(U.tools[L()]) + '</h2></div>' + tools + '</section>' +
      '<section class="sec"><div class="sec-h"><h2>' + esc(U.example[L()]) + '</h2></div><div class="ex"><div class="s"><b>' + esc(U.scen[L()]) + '</b>' + esc(T(m.ex.s)) + '</div><div class="o"><b>' + esc(U.res[L()]) + '</b><pre dir="' + dir + '">' + esc(m.ex.o[L()]) + '</pre></div></div></section>' +
      '<section class="sec"><div class="sec-h"><h2>' + esc(U.law[L()]) + '</h2></div><ul class="law">' + law + '</ul><p class="note">' + esc(U.lawNote[L()]) + '</p>' + lawMeta() + '</section>' + pn;
  }

  /* ---------- search ---------- */
  function runSearch() {
    var box = document.getElementById('results'), body = document.getElementById('homebody');
    if (!box || !body) return;
    var q = query.trim().toLowerCase();
    if (!q) { box.hidden = true; body.hidden = false; return; }
    var hits = [];
    MODULES.forEach(function (m, mi) {
      m.comps.forEach(function (c, ci) {
        var hay = (T(c.t) + ' ' + T(c.d) + ' ' + T(c.p) + ' ' + T(c.f) + ' ' + T(m.title)).toLowerCase();
        if (hay.indexOf(q) !== -1) hits.push({ mi: mi, ci: ci, m: m, c: c });
      });
    });
    body.hidden = true; box.hidden = false;
    box.innerHTML = hits.length ? hits.slice(0, 24).map(function (h) {
      return '<a class="hit" href="#module-' + h.m.id + '/' + (h.ci + 1) + '"><small>' + h.m.id.replace(/^0/, '') + '.' + (h.ci + 1) + ' · ' + esc(T(h.m.title)) + '</small><br><b>' + esc(T(h.c.t)) + '</b><br><span class="tdesc">' + esc(T(h.c.d)) + '</span></a>';
    }).join('') : '<p class="empty">' + esc(U.none[L()]) + '</p>';
  }

  /* ---------- router ---------- */
  function render(routeChanged) {
    var h = (location.hash || '').replace('#', '');
    var html, deepKey = null;
    var mm = /^module-(\d\d)(?:\/(\d+))?$/.exec(h);
    if (mm) {
      var idx = -1;
      MODULES.forEach(function (m, i) { if (m.id === mm[1]) idx = i; });
      var deepCi = (routeChanged && idx >= 0 && mm[2]) ? +mm[2] - 1 : null;
      if (deepCi !== null && deepCi >= 0 && deepCi < MODULES[idx].comps.length) deepKey = idx + ':' + deepCi; else deepCi = null;
      html = idx >= 0 ? viewModule(idx, deepCi) : viewHome();
    } else if (h === 'start-here') html = viewStart();
    else html = viewHome();
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.getElementById('brand1').textContent = lang === 'ar' ? 'باور هاوس' : 'Power House';
    document.getElementById('brand2').textContent = lang === 'ar' ? 'الموارد البشرية' : 'HR Toolkit';
    document.getElementById('app').innerHTML = html;
    if (routeChanged) {
      var target = deepKey && document.querySelector('details.tool[data-key="' + deepKey + '"]');
      if (target) {
        target.classList.add('flash');
        target.scrollIntoView({ block: 'start' });
        setTimeout(function () { target.classList.remove('flash'); }, 1800);
      } else window.scrollTo(0, 0);
    }
    document.getElementById('foot').textContent = U.footer[L()];
    document.querySelectorAll('.seg button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.lang === lang ? 'true' : 'false'); });
    if (document.getElementById('q')) runSearch();
  }

  /* ---------- events ---------- */
  function flash(btn, text) {
    var old = btn.textContent;
    btn.textContent = text; btn.classList.add('done');
    setTimeout(function () { btn.textContent = old; btn.classList.remove('done'); }, 1500);
  }
  function selectPre(btn) {
    try {
      var pre = btn.closest('.block').querySelector('pre');
      var r = document.createRange(); r.selectNodeContents(pre);
      var s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
    } catch (e) {}
  }
  function doCopy(text, btn) {
    function fallback() {
      var ok = false;
      try {
        var ta = document.createElement('textarea');
        ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;opacity:0;top:0;left:0';
        document.body.appendChild(ta); ta.select(); ok = document.execCommand('copy'); document.body.removeChild(ta);
      } catch (e) {}
      if (ok) flash(btn, U.copied[L()]); else { selectPre(btn); flash(btn, U.select[L()]); }
    }
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { flash(btn, U.copied[L()]); }, fallback);
      else fallback();
    } catch (e) { fallback(); }
  }

  document.addEventListener('click', function (e) {
    var t = e.target.closest('button, a');
    if (!t) return;
    if (t.dataset.lang) {
      lang = t.dataset.lang;
      try { localStorage.setItem('phhr-lang', lang); } catch (x) {}
      var y = window.scrollY; render(); window.scrollTo(0, y);
    } else if (t.dataset.copy) {
      var p = t.dataset.copy.split(':');
      doCopy(MODULES[+p[0]].comps[+p[1]][p[2]][+p[3]], t);
    } else if (t.dataset.copyctx !== undefined) {
      doCopy(START.ctx[+t.dataset.copyctx], t);
    }
  });
  document.addEventListener('toggle', function (e) {
    var d = e.target;
    if (d && d.matches && d.matches('details.tool')) { if (d.open) openSet[d.dataset.key] = true; else delete openSet[d.dataset.key]; }
  }, true);
  document.addEventListener('input', function (e) {
    if (e.target && e.target.id === 'q') { query = e.target.value; runSearch(); }
  });
  window.addEventListener('hashchange', function () { render(true); });
  render(true);
})();
