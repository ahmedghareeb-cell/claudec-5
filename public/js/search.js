// Local, deterministic search: Arabic/English normalisation, curated synonyms, simple typo tolerance.
// Plain string matching only: no AI, no network. Only approved tool content is ever indexed (never user drafts).
(function () {
  'use strict';
  var PH = (window.PH = window.PH || {});

  // Lowercase, strip diacritics and tatweel, unify Arabic letter variants, drop punctuation.
  // Used for matching only; displayed wording is never changed.
  PH.norm = function (s) {
    return String(s == null ? '' : s)
      .toLowerCase()
      .normalize('NFKD').replace(/[̀-ͯ]/g, '')
      .replace(/[ً-ٰٟـ]/g, '')   // Arabic marks and tatweel
      .replace(/[آأإ]/g, 'ا')      // alef variants -> alef
      .replace(/ى/g, 'ي')                    // alef maksura -> yeh
      .replace(/ة/g, 'ه')                    // teh marbuta -> heh
      .replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
      .replace(/[^a-z0-9؀-ۿ]+/g, ' ')
      .trim();
  };

  // Curated synonym groups (English, Arabic, abbreviations). Reviewed content, not generated.
  var GROUPS = [
    ['jd', 'job description', 'job descriptions', 'role profile', 'وصف وظيفي', 'الوصف الوظيفي', 'توصيف وظيفي'],
    ['scorecard', 'score card', 'interview evaluation', 'interview scorecard', 'evaluation form', 'بطاقة تقييم', 'تقييم المقابلة', 'تقييم المقابلات'],
    ['onboarding', 'induction', 'new hire', 'new joiner', 'تهيئة', 'استقبال موظف جديد', 'موظف جديد'],
    ['attrition', 'turnover', 'resignations', 'leavers', 'ترك العمل', 'دوران العمالة', 'استقالات'],
    ['headcount', 'workforce', 'staffing', 'عدد الموظفين', 'القوى العاملة'],
    ['hiring', 'recruitment', 'recruiting', 'sourcing', 'توظيف', 'تعيين', 'استقطاب'],
    ['interview', 'interviews', 'مقابلة', 'مقابلات'],
    ['training', 'learning', 'development', 'upskilling', 'تدريب', 'تعلم', 'تطوير'],
    ['performance review', 'appraisal', 'annual review', 'تقييم الاداء', 'تقييم الأداء', 'تقييمات الاداء'],
    ['goal', 'goals', 'objectives', 'okr', 'هدف', 'اهداف', 'أهداف'],
    ['policy', 'policies', 'handbook', 'سياسة', 'سياسات', 'دليل الموظف', 'لائحة'],
    ['announcement', 'communication', 'communications', 'internal email', 'message', 'اعلان', 'إعلان', 'اتصال', 'رسالة'],
    ['survey', 'pulse', 'feedback', 'engagement', 'استبيان', 'نبض', 'اراء الموظفين', 'آراء'],
    ['report', 'reports', 'analytics', 'people report', 'تقرير', 'تقارير'],
    ['diversity', 'inclusion', 'dei', 'تنوع', 'شمول'],
    ['checklist', 'check list', 'قائمة تحقق', 'قوائم التهيئة'],
    ['probation', 'فترة الاختبار', 'فتره الاختبار']
  ];
  var GROUP_NORM = GROUPS.map(function (g) { return g.map(PH.norm); });

  function lev1(a, b) { // true when edit distance <= 1
    if (a === b) return true;
    var la = a.length, lb = b.length;
    if (Math.abs(la - lb) > 1) return false;
    var i = 0, j = 0, edits = 0;
    while (i < la && j < lb) {
      if (a[i] === b[j]) { i++; j++; continue; }
      if (++edits > 1) return false;
      if (la > lb) i++; else if (lb > la) j++; else { i++; j++; }
    }
    return edits + (la - i) + (lb - j) <= 1;
  }

  var INDEX = [];
  PH.buildIndex = function (tools) {
    INDEX = tools.map(function (t) {
      var f = {
        title: PH.norm(t.title[0] + ' ' + t.title[1] + ' ' + t.moduleTitle[0] + ' ' + t.moduleTitle[1]),
        desc: PH.norm(t.desc[0] + ' ' + t.desc[1] + ' ' + t.output[0] + ' ' + t.output[1]),
        body: PH.norm(t.comp.p[0] + ' ' + t.comp.p[1] + ' ' + t.comp.f[0] + ' ' + t.comp.f[1] + ' ' + t.module.ex.o[0] + ' ' + t.module.ex.o[1])
      };
      var all = f.title + ' ' + f.desc + ' ' + f.body;
      var kw = [];
      GROUP_NORM.forEach(function (g) { if (g.some(function (term) { return term && (' ' + all + ' ').indexOf(' ' + term + ' ') !== -1; })) kw = kw.concat(g); });
      f.kw = kw.join(' ');
      f.words = {};
      all.split(' ').forEach(function (w) { if (w.length >= 4) f.words[w] = true; });
      return { tool: t, f: f };
    });
  };

  function queryVariants(q) {
    var variants = [q];
    GROUP_NORM.forEach(function (g) {
      var hit = g.some(function (term) { return term && (' ' + q + ' ').indexOf(' ' + term + ' ') !== -1; });
      if (hit) g.forEach(function (term) { if (term && variants.indexOf(term) === -1) variants.push(term); });
    });
    return variants;
  }

  function scoreVariant(entry, v) {
    var tokens = v.split(' ').filter(Boolean);
    if (!tokens.length) return 0;
    var total = 0;
    for (var i = 0; i < tokens.length; i++) {
      var tk = tokens[i], s = 0;
      if (entry.f.title.indexOf(tk) !== -1) s = Math.max(s, 10);
      if (entry.f.kw.indexOf(tk) !== -1) s = Math.max(s, 6);
      if (entry.f.desc.indexOf(tk) !== -1) s = Math.max(s, 5);
      if (entry.f.body.indexOf(tk) !== -1) s = Math.max(s, 1);
      if (!s && tk.length >= 5) { // simple typo tolerance, only for longer words
        for (var w in entry.f.words) { if (lev1(tk, w)) { s = 2; break; } }
      }
      if (!s) return 0; // every token must match somewhere
      total += s;
    }
    return total;
  }

  // Returns [{tool, score, context}] sorted by score then tool order.
  PH.search = function (query, lang) {
    var q = PH.norm(query);
    if (!q) return [];
    var variants = queryVariants(q);
    var out = [];
    INDEX.forEach(function (entry, order) {
      var best = 0;
      variants.forEach(function (v) { best = Math.max(best, scoreVariant(entry, v)); });
      if (best > 0) out.push({ tool: entry.tool, score: best, order: order, context: contextFor(entry.tool, variants, lang) });
    });
    out.sort(function (a, b) { return b.score - a.score || a.order - b.order; });
    return out;
  };

  function contextFor(tool, variants, lang) {
    var li = lang === 'ar' ? 1 : 0;
    var sources = [tool.desc[li], tool.comp.p[li], tool.comp.f[li]];
    for (var s = 0; s < sources.length; s++) {
      var text = sources[s], nt = PH.norm(text);
      for (var v = 0; v < variants.length; v++) {
        var first = variants[v].split(' ')[0];
        if (!first || nt.indexOf(first) === -1) continue;
        var idx = text.toLowerCase().indexOf(first);
        if (idx === -1) return text.slice(0, 110);
        var start = Math.max(0, idx - 40);
        return (start ? '…' : '') + text.slice(start, start + 110).replace(/\s+/g, ' ') + '…';
      }
    }
    return tool.desc[li];
  };

  PH.__lev1 = lev1;
})();
