const MODULES = [];

// Modules 01-02. Every text leaf is [English, Arabic].
MODULES.push({
  id: '01',
  title: ['Hiring Plans', 'خطط التوظيف'],
  tag: ['Build a winning hiring strategy', 'ابنِ استراتيجية توظيف ناجحة'],
  intro: [
    'Turn tender volume, budget and attrition into a hiring plan management can approve in one meeting.',
    'حوّل حجم المناقصات والميزانية ومعدل ترك العمل إلى خطة توظيف تعتمدها الإدارة في اجتماع واحد.'
  ],
  feed: [
    'Headcount sheet, budget cap, tender and order pipeline, last year\'s resignations.',
    'جدول أعداد الموظفين، سقف الميزانية، خط المناقصات والطلبيات، وحالات الاستقالة في العام الماضي.'
  ],
  comps: [
    {
      t: ['Workforce planning template', 'نموذج تخطيط القوى العاملة'],
      d: ['Current vs needed headcount by department, with cost.', 'العدد الحالي مقابل المطلوب لكل إدارة مع التكلفة.'],
      p: [
`Act as an HR business partner at Power House, an industrial equipment supplier to Egypt's oil and gas sector.
Build a workforce plan for [FISCAL YEAR].

Inputs:
- Current headcount by department: [PASTE TABLE]
- Expected tender and order volume: [DESCRIBE OR PASTE]
- Budget cap: [AMOUNT] EGP
- Expected attrition: [%]

For each department show current headcount, needed headcount, gap, what drives the gap, and the annual cost of closing it.
Flag gaps that come from tender peaks rather than permanent workload and suggest fixed-term or outsourced options for those.
End with 3 risks and 3 decisions I need from management.`,
`تصرّف كشريك أعمال في الموارد البشرية لدى باور هاوس، وهي شركة توريد معدات صناعية لقطاع البترول والغاز في مصر.
أعدّ خطة قوى عاملة للسنة المالية [السنة المالية].

المدخلات:
- العدد الحالي لكل إدارة: [الصق الجدول]
- حجم المناقصات والطلبيات المتوقع: [صِف أو الصق]
- سقف الميزانية: [المبلغ] جنيه مصري
- معدل ترك العمل المتوقع: [النسبة]

لكل إدارة اعرض: العدد الحالي، العدد المطلوب، الفجوة، سبب الفجوة، والتكلفة السنوية لسدّها.
ميّز الفجوات الناتجة عن ذروة المناقصات لا عن عبء دائم، واقترح لها عقودًا محددة المدة أو الاستعانة بمصادر خارجية.
اختم بثلاث مخاطر وثلاثة قرارات أحتاجها من الإدارة.`
      ],
      f: [
`WORKFORCE PLAN — [FY]
Department            | Now | Needed | Gap | Driver | Cost (EGP/yr)
Sales & Tendering     |     |        |     |        |
Procurement & Vendors |     |        |     |        |
Logistics & Customs   |     |        |     |        |
Finance & Collections |     |        |     |        |
Technical / Service   |     |        |     |        |
HR & Admin            |     |        |     |        |
Assumptions: volume · attrition · budget
Risks (3) · Decisions needed (3)`,
`خطة القوى العاملة — [السنة المالية]
الإدارة                 | الحالي | المطلوب | الفجوة | السبب | التكلفة (جنيه/سنة)
المبيعات والمناقصات     |        |         |        |       |
المشتريات والموردون     |        |         |        |       |
اللوجستيات والجمارك     |        |         |        |       |
المالية والتحصيل        |        |         |        |       |
الفني / الخدمة          |        |         |        |       |
الموارد البشرية والإدارة |        |         |        |       |
الافتراضات: الحجم · ترك العمل · الميزانية
المخاطر (3) · القرارات المطلوبة (3)`
      ]
    },
    {
      t: ['Role prioritisation', 'ترتيب أولويات الوظائف'],
      d: ['Score open roles so the budget goes to the right ones first.', 'قيّم الوظائف المطلوبة لتذهب الميزانية إلى الأهم أولًا.'],
      p: [
`I have these open role requests: [LIST ROLES WITH DEPARTMENT AND REASON].
Score each role from 1 to 5 on: revenue impact, urgency, risk if left empty, difficulty of filling, and cost.
Weights: revenue impact 30%, urgency 25%, risk 20%, difficulty 15%, cost 10%.
Show the table, rank the roles, and label each one Hire now, Hire next quarter, or Defer.
Give one sentence of reasoning per role and name the role whose rank is most sensitive to my assumptions.`,
`لدي طلبات الوظائف التالية: [اذكر الوظائف مع الإدارة والسبب].
قيّم كل وظيفة من 1 إلى 5 على: الأثر على الإيرادات، الاستعجال، المخاطر عند الشغور، صعوبة الاستقطاب، والتكلفة.
الأوزان: الأثر على الإيرادات 30%، الاستعجال 25%، المخاطر 20%، الصعوبة 15%، التكلفة 10%.
اعرض الجدول ورتّب الوظائف وصنّف كل وظيفة: توظيف الآن، توظيف الربع القادم، أو تأجيل.
اكتب جملة تبرير لكل وظيفة، وحدّد الوظيفة التي يتغير ترتيبها أكثر عند تغيّر افتراضاتي.`
      ],
      f: [
`ROLE SCORECARD (1–5)
Role | Revenue 30% | Urgency 25% | Risk 20% | Difficulty 15% | Cost 10% | Total | Decision
-----|-------------|-------------|----------|----------------|----------|-------|---------
     |             |             |          |                |          |       | Now / Next Q / Defer`,
`بطاقة تقييم الوظائف (1–5)
الوظيفة | الإيراد 30% | الاستعجال 25% | المخاطر 20% | الصعوبة 15% | التكلفة 10% | المجموع | القرار
--------|-------------|---------------|-------------|-------------|-------------|---------|--------
        |             |               |             |             |             |         | الآن / الربع القادم / تأجيل`
      ]
    },
    {
      t: ['Hiring timeline', 'الجدول الزمني للتوظيف'],
      d: ['Work backwards from the start date, including notice periods.', 'خطط عكسيًا من تاريخ المباشرة مع احتساب فترات الإخطار.'],
      p: [
`Build a hiring timeline for the role [ROLE] that must start working by [TARGET START DATE].
Work backwards through: approval, job posting, sourcing, screening, interviews, final decision, offer and negotiation, notice period of the selected candidate, social insurance registration and contract signing, first day.
Assume the candidate is likely to be employed elsewhere and may owe a notice period of up to [NOTICE] months.
Mark the latest safe date for each step, the owner, and the step most likely to cause a delay.
Add the date of the probation decision (probation cannot exceed 3 months) so the manager can plan the review in advance.`,
`أعدّ جدولًا زمنيًا لتوظيف وظيفة [المسمى الوظيفي] على أن يباشر العمل بحلول [تاريخ المباشرة المستهدف].
خطط عكسيًا عبر: الاعتماد، نشر الإعلان، الاستقطاب، الفرز، المقابلات، القرار النهائي، العرض والتفاوض، فترة إخطار المرشح المختار، التسجيل في التأمينات الاجتماعية وتوقيع العقد، أول يوم عمل.
افترض أن المرشح على الأرجح يعمل في جهة أخرى وقد يلتزم بفترة إخطار تصل إلى [المدة] أشهر.
حدّد آخر موعد آمن لكل خطوة، والمسؤول عنها، والخطوة الأكثر احتمالًا للتأخير.
أضف تاريخ قرار فترة الاختبار (لا تتجاوز 3 أشهر) ليخطط المدير لتقييمه مسبقًا.`
      ],
      f: [
`TIMELINE — [ROLE] · start by [DATE]
Step                         | Owner | Latest date | Risk
Approval & budget            |       |             |
Posting & sourcing           |       |             |
Screening & interviews       |       |             |
Decision & offer             |       |             |
Candidate notice period      |       |             |
Insurance registration & contract |  |             |
Day 1                        |       |             |
Probation decision date: [≤ 3 months from start]`,
`الجدول الزمني — [الوظيفة] · المباشرة بحلول [التاريخ]
الخطوة                          | المسؤول | آخر موعد | المخاطر
الاعتماد والميزانية             |         |          |
النشر والاستقطاب                |         |          |
الفرز والمقابلات                |         |          |
القرار والعرض                   |         |          |
فترة إخطار المرشح               |         |          |
التسجيل التأميني والعقد         |         |          |
أول يوم                         |         |          |
تاريخ قرار فترة الاختبار: [خلال 3 أشهر كحد أقصى من المباشرة]`
      ]
    },
    {
      t: ['Candidate sourcing plan', 'خطة استقطاب المرشحين'],
      d: ['Channels, targets and a weekly funnel for each role.', 'القنوات والمستهدفات ومتابعة أسبوعية لكل وظيفة.'],
      p: [
`Create a candidate sourcing plan for [ROLE] in [CITY] for an oil and gas equipment supplier.
Cover: where this profile is found (job boards such as Wuzzuf, LinkedIn, referrals from our team and vendors, engineering faculties, industry events such as EGYPES, past applicants and past interns), how to approach passive candidates, and what to say in the first message.
Give a weekly funnel target (contacted, replied, screened, interviewed, offered) and the number of candidates we need at the top to fill the role in [WEEKS] weeks.
Write one outreach message in English and one in Arabic.`,
`أعدّ خطة استقطاب مرشحين لوظيفة [المسمى الوظيفي] في [المدينة] لشركة توريد معدات بترولية.
غطِّ: أين يوجد هذا الملف (مواقع التوظيف مثل وظف ولينكدإن، ترشيحات فريقنا وموردينا، كليات الهندسة، الفعاليات الصناعية مثل إيجيبس، المتقدمون السابقون والمتدربون السابقون)، وكيفية التواصل مع المرشحين غير الباحثين عن عمل، وماذا نكتب في الرسالة الأولى.
حدّد مستهدفًا أسبوعيًا للقمع (تواصل، رد، فرز، مقابلة، عرض) وعدد المرشحين المطلوب في بدايته لملء الوظيفة خلال [عدد] أسابيع.
اكتب رسالة تواصل واحدة بالإنجليزية وأخرى بالعربية.`
      ],
      f: [
`SOURCING PLAN — [ROLE]
Channel          | Why it fits | Owner | Target / week
Job boards       |             |       |
LinkedIn search  |             |       |
Employee & vendor referrals |  |       |
Universities & events |        |       |
Past applicants  |             |       |
Funnel: contacted → replied → screened → interviewed → offered
Outreach message (EN / AR)`,
`خطة الاستقطاب — [الوظيفة]
القناة                  | سبب ملاءمتها | المسؤول | المستهدف / أسبوع
مواقع التوظيف           |              |         |
البحث في لينكدإن        |              |         |
ترشيحات الموظفين والموردين |           |         |
الجامعات والفعاليات     |              |         |
المتقدمون السابقون      |              |         |
القمع: تواصل ← رد ← فرز ← مقابلة ← عرض
رسالة التواصل (إنجليزي / عربي)`
      ]
    }
  ],
  ex: {
    s: [
      'Tender volume is up 30%. You need to staff the tendering and procurement teams for next year within a fixed budget.',
      'حجم المناقصات ارتفع 30% وتحتاج إلى تعزيز فريقي المناقصات والمشتريات للعام القادم ضمن ميزانية ثابتة.'
    ],
    o: [
`Result (extract)
Sales & Tendering: now 9, needed 12, gap 3. Driver: 30% more RFQs, estimators at capacity.
 → Hire 2 permanent estimators now; cover the third seat with a fixed-term contract for the Q2 peak.
Procurement & Vendors: now 4, needed 5, gap 1. Driver: vendor onboarding backlog.
 → Hire next quarter.
Logistics: gap 0. Review again after Q1.
Decisions needed: (1) approve 2 permanent estimators, (2) approve a 6-month fixed-term seat, (3) agree the budget reserve for attrition.`,
`النتيجة (مقتطف)
المبيعات والمناقصات: الحالي 9، المطلوب 12، الفجوة 3. السبب: زيادة 30% في طلبات الأسعار واستنفاد طاقة مهندسي التسعير.
 ← توظيف مهندسَي تسعير دائمَين الآن، وتغطية المقعد الثالث بعقد محدد المدة لذروة الربع الثاني.
المشتريات والموردون: الحالي 4، المطلوب 5، الفجوة 1. السبب: تراكم تسجيل الموردين.
 ← توظيف في الربع القادم.
اللوجستيات: لا فجوة. تُراجع بعد الربع الأول.
القرارات المطلوبة: (1) اعتماد مهندسَي تسعير دائمَين، (2) اعتماد مقعد محدد المدة 6 أشهر، (3) الاتفاق على احتياطي ميزانية لترك العمل.`
    ]
  },
  law: [
    ['Employment contracts are written, in Arabic, issued in four copies (employer, employee, Labour Office, social insurance). Plan HR admin time for this.', 'عقود العمل مكتوبة وباللغة العربية وتصدر في أربع نسخ (صاحب العمل، العامل، مكتب العمل، التأمينات). خطط لوقت العمل الإداري اللازم.'],
    ['Fixed-term contracts for tender peaks: if work continues after expiry, or renewals pass 4 cumulative years, the contract is reported to become indefinite. Confirm with legal before relying on this.', 'العقود محددة المدة لذروة المناقصات: إذا استمر العمل بعد انتهائها أو تجاوزت التجديدات 4 سنوات متراكمة فإنها تتحول بحسب ما تفيد به التقارير إلى عقود غير محددة المدة. تأكد من الشؤون القانونية قبل الاعتماد على ذلك.'],
    ['Budget the employer share of social insurance (Law 148 of 2019) and the mandatory annual increase. Confirm the current minimum percentage and floor.', 'ضع في الميزانية حصة صاحب العمل في التأمينات الاجتماعية (القانون 148 لسنة 2019) والزيادة السنوية الإلزامية، وتأكد من الحد الأدنى الحالي للنسبة وللمبلغ.'],
    ['Non-Egyptian hires need a work permit before they start.', 'تعيين غير المصريين يتطلب تصريح عمل قبل المباشرة.']
  ]
});

MODULES.push({
  id: '02',
  title: ['Job Descriptions', 'الوصف الوظيفي'],
  tag: ['Create clear, effective jobs', 'أنشئ وظائف واضحة وفعّالة'],
  intro: [
    'One consistent structure for every role, so candidates, managers and HR read the job the same way.',
    'هيكل موحّد لكل وظيفة ليفهمها المرشح والمدير والموارد البشرية بالطريقة نفسها.'
  ],
  feed: [
    'The manager\'s notes, the previous job description, the org chart, and two examples of strong performers (no names).',
    'ملاحظات المدير، الوصف الوظيفي السابق، الهيكل التنظيمي، ومثالان لأداء متميز (دون أسماء).'
  ],
  comps: [
    {
      t: ['Role profile template', 'نموذج ملف الوظيفة'],
      d: ['The one-page summary: purpose, level, reporting line, location.', 'الملخص في صفحة واحدة: الغرض والمستوى والتبعية والموقع.'],
      p: [
`Write a role profile for [JOB TITLE] at Power House (industrial equipment supply, oil and gas, Egypt).
Use these notes from the hiring manager: [PASTE NOTES].
Include: purpose of the role in two sentences, department, reports to, grade/level, location and travel (office, client sites, Cairo/Alexandria/Suez fields), working pattern, key internal and external contacts (clients, principals, vendors), tools used (for example Odoo CRM), and what makes this role different from [SIMILAR ROLE].
Use inclusive wording. Do not mention gender, age or marital status.
Produce an English version and an Arabic version.`,
`اكتب ملف وظيفة لمسمى [المسمى الوظيفي] في باور هاوس (توريد معدات صناعية، قطاع البترول والغاز، مصر).
استخدم ملاحظات المدير المباشر التالية: [الصق الملاحظات].
يشمل الملف: غرض الوظيفة في جملتين، الإدارة، تتبع لمن، الدرجة/المستوى، الموقع والسفر (المكتب، مواقع العملاء، حقول القاهرة/الإسكندرية/السويس)، نمط العمل، جهات الاتصال الداخلية والخارجية (العملاء، الشركات الأم، الموردون)، الأدوات المستخدمة (مثل أودو CRM)، وما يميّز هذه الوظيفة عن [وظيفة مشابهة].
استخدم لغة شاملة ولا تذكر النوع أو السن أو الحالة الاجتماعية.
قدّم نسخة إنجليزية ونسخة عربية.`
      ],
      f: [
`ROLE PROFILE
Title · Department · Reports to · Grade
Purpose (2 sentences)
Location & travel · Working pattern
Key contacts: internal / external
Tools & systems
How this role differs from [similar role]`,
`ملف الوظيفة
المسمى · الإدارة · يتبع · الدرجة
الغرض (جملتان)
الموقع والسفر · نمط العمل
جهات الاتصال: داخلية / خارجية
الأدوات والأنظمة
ما يميّز هذه الوظيفة عن [وظيفة مشابهة]`
      ]
    },
    {
      t: ['Key responsibilities', 'المسؤوليات الرئيسية'],
      d: ['6 to 8 outcome-based duties, ordered by time spent.', '6 إلى 8 مهام قائمة على النتائج مرتبة بحسب الوقت المستغرق.'],
      p: [
`From these raw notes about the role [JOB TITLE]: [PASTE NOTES OR OLD JD].
Write 6 to 8 key responsibilities. Each one starts with an action verb, states the output, and says how it is judged.
Order them by share of working time and add an approximate percentage to each.
Group them under 3 headings: core delivery, collaboration, administration and compliance.
Remove anything vague such as "assist with" or "other duties as required" and replace it with a specific task.
Finish with 3 tasks that are often assumed to belong to this role but should not.`,
`من هذه الملاحظات الخام عن وظيفة [المسمى الوظيفي]: [الصق الملاحظات أو الوصف القديم].
اكتب من 6 إلى 8 مسؤوليات رئيسية. تبدأ كل مسؤولية بفعل، وتحدد المخرج، وتوضح كيف يُقيَّم.
رتّبها بحسب نسبة وقت العمل وأضف نسبة تقريبية لكل منها.
قسّمها تحت 3 عناوين: الإنجاز الأساسي، التعاون، الإدارة والالتزام.
احذف العبارات الفضفاضة مثل "المساعدة في" أو "أي مهام أخرى" واستبدلها بمهمة محددة.
اختم بثلاث مهام يُظن أنها من اختصاص هذه الوظيفة وهي ليست كذلك.`
      ],
      f: [
`KEY RESPONSIBILITIES
Core delivery
 1. [Verb] + [output] · judged by [measure] · ~[%]
Collaboration
 2. ...
Administration & compliance
 3. ...
Not part of this role: 1) 2) 3)`,
`المسؤوليات الرئيسية
الإنجاز الأساسي
 1. [فعل] + [المخرج] · يُقاس بـ [المقياس] · ~[%]
التعاون
 2. ...
الإدارة والالتزام
 3. ...
ليست من اختصاص الوظيفة: 1) 2) 3)`
      ]
    },
    {
      t: ['Required skills', 'المهارات المطلوبة'],
      d: ['Must-have vs nice-to-have, with proof you can test.', 'الأساسي مقابل المفضّل، مع دليل يمكن اختباره.'],
      p: [
`For the role [JOB TITLE] list the required skills in four groups: technical knowledge, tools and systems, behaviours, and language and education.
Split each group into Must have and Nice to have. Keep Must have to a maximum of 8 items in total.
For every Must have add how we will verify it (CV evidence, interview question, short test or reference).
Check the list for anything that is a preference disguised as a requirement and for anything that would exclude strong candidates without a good reason, such as an unnecessary degree or years of experience.`,
`لوظيفة [المسمى الوظيفي] اذكر المهارات المطلوبة في أربع مجموعات: المعرفة الفنية، الأدوات والأنظمة، السلوكيات، واللغة والمؤهل.
قسّم كل مجموعة إلى: أساسي ومفضّل. اجعل الأساسي 8 بنود كحد أقصى في المجموع.
لكل بند أساسي أضف طريقة التحقق منه (دليل في السيرة الذاتية، سؤال مقابلة، اختبار قصير أو مرجع).
راجع القائمة بحثًا عن أي تفضيل متنكر في صورة شرط، وعن أي شرط يستبعد مرشحين أقوياء دون سبب وجيه مثل مؤهل أو سنوات خبرة غير ضرورية.`
      ],
      f: [
`REQUIRED SKILLS
Group           | Must have | Nice to have | How we verify
Technical       |           |              |
Tools & systems |           |              |
Behaviours      |           |              |
Language & education |      |              |`,
`المهارات المطلوبة
المجموعة        | أساسي | مفضّل | طريقة التحقق
الفنية          |       |       |
الأدوات والأنظمة |      |       |
السلوكيات       |       |       |
اللغة والمؤهل   |       |       |`
      ]
    },
    {
      t: ['Success criteria', 'معايير النجاح'],
      d: ['What good looks like at 30, 90 and 365 days.', 'ما يعنيه الأداء الجيد بعد 30 و90 و365 يومًا.'],
      p: [
`Define success criteria for [JOB TITLE].
Give 3 to 5 measurable outcomes for the first 90 days and 3 to 5 for the first year.
Each outcome needs a measure, a target and the source of the data (for example Odoo report, tender log, manager observation).
Separate results the person controls from results they only influence.
Add one early-warning sign for each period that tells the manager the hire is off track.
Make sure the criteria can be reused later as the goals in the first performance review.`,
`حدّد معايير النجاح لوظيفة [المسمى الوظيفي].
اذكر من 3 إلى 5 نتائج قابلة للقياس لأول 90 يومًا ومثلها للسنة الأولى.
تحتاج كل نتيجة إلى مقياس ومستهدف ومصدر البيانات (مثل تقرير أودو أو سجل المناقصات أو ملاحظة المدير).
افصل النتائج التي يتحكم فيها الشخص عن تلك التي يؤثر فيها فقط.
أضف مؤشر إنذار مبكر لكل فترة يُنبّه المدير إلى أن التعيين لا يسير كما ينبغي.
تأكد من إمكانية استخدام المعايير لاحقًا كأهداف في أول تقييم أداء.`
      ],
      f: [
`SUCCESS CRITERIA
Period   | Outcome | Measure | Target | Data source
90 days  |         |         |        |
12 months|         |         |        |
Early warning (90d): ...
Early warning (12m): ...`,
`معايير النجاح
الفترة    | النتيجة | المقياس | المستهدف | مصدر البيانات
90 يومًا  |         |         |          |
12 شهرًا  |         |         |          |
إنذار مبكر (90 يومًا): ...
إنذار مبكر (12 شهرًا): ...`
      ]
    }
  ],
  ex: {
    s: [
      'The tendering manager needs a Tendering Engineer for oil and gas equipment RFQs.',
      'يحتاج مدير المناقصات إلى مهندس مناقصات لطلبات عروض أسعار معدات البترول والغاز.'
    ],
    o: [
`Result (extract)
Purpose: Turn client RFQs into compliant, competitive offers on time, with correct technical and commercial terms.
Responsibilities: 1) Review RFQ documents and list requirements, deadlines and deviations within 1 working day (~20%). 2) Coordinate vendor quotations and compare them (~25%). 3) Prepare priced offers and submit before the deadline (~25%).
Must have: bachelor's in engineering; reads datasheets and specs; Excel; Arabic and English drafting.
90 days: submit 100% of assigned offers on time; zero missed mandatory documents.
Early warning: more than one late clarification request in the first 60 days.`,
`النتيجة (مقتطف)
الغرض: تحويل طلبات عروض الأسعار من العملاء إلى عروض مطابقة وتنافسية في موعدها بشروط فنية وتجارية صحيحة.
المسؤوليات: 1) مراجعة مستندات الطلب وحصر المتطلبات والمواعيد والاستثناءات خلال يوم عمل (~20%). 2) تنسيق عروض الموردين ومقارنتها (~25%). 3) إعداد العروض المسعّرة وتسليمها قبل الموعد (~25%).
الأساسي: بكالوريوس هندسة؛ قراءة الكتالوجات والمواصفات؛ إكسل؛ صياغة بالعربية والإنجليزية.
90 يومًا: تسليم 100% من العروض المسندة في موعدها؛ دون نقص في المستندات الإلزامية.
إنذار مبكر: أكثر من طلب توضيح متأخر في أول 60 يومًا.`
    ]
  },
  law: [
    ['Do not state gender, age, religion or marital status as requirements. The law prohibits discrimination in employment.', 'لا تذكر النوع أو السن أو الدين أو الحالة الاجتماعية كشروط. القانون يحظر التمييز في التشغيل.'],
    ['The job title and duties must match what is written in the contract and registered with social insurance.', 'يجب أن يتطابق المسمى الوظيفي والمهام مع ما هو مكتوب في العقد ومسجل في التأمينات.'],
    ['State travel, site visits and hazard exposure clearly so the working conditions in the contract are not a surprise.', 'اذكر السفر وزيارات المواقع والتعرض للمخاطر بوضوح حتى لا تكون ظروف العمل في العقد مفاجأة.'],
    ['If the advert or offer mentions probation, it must match the contract (maximum 3 months, once with the same employer).', 'إذا ذُكرت فترة الاختبار في الإعلان أو العرض فيجب أن تطابق العقد (3 أشهر كحد أقصى ومرة واحدة لدى صاحب العمل نفسه).']
  ]
});

// Modules 03-04. Every text leaf is [English, Arabic].
MODULES.push({
  id: '03',
  title: ['Interview Preparation', 'التحضير للمقابلات'],
  tag: ['Structured, fair interviews', 'مقابلات منظّمة وعادلة'],
  intro: [
    'Same questions, same scoring, written evidence. This is how a panel compares candidates fairly and defends the decision later.',
    'الأسئلة نفسها والتقييم نفسه وأدلة مكتوبة. هكذا تقارن اللجنة بين المرشحين بعدل وتدافع عن قرارها لاحقًا.'
  ],
  feed: [
    'The job description from Module 02, the candidate\'s CV, and the 3 to 5 criteria that matter most.',
    'الوصف الوظيفي من الوحدة 02، السيرة الذاتية للمرشح، والمعايير الثلاثة إلى الخمسة الأهم.'
  ],
  comps: [
    {
      t: ['Interview guides', 'أدلة المقابلة'],
      d: ['A timed running order for each interview round.', 'تسلسل زمني محدد لكل جولة مقابلة.'],
      p: [
`Create an interview guide for [ROLE] using this job description: [PASTE JD].
Plan [NUMBER] rounds (for example HR screen 30 min, technical 60 min, manager and panel 45 min).
For each round give: goal, who attends, minute-by-minute running order, which criteria it assesses, and what the interviewer must not ask.
Add an opening script that explains the process to the candidate and a closing script that tells them what happens next and when.
Make sure each criterion is covered in at least two rounds by different interviewers.`,
`أنشئ دليل مقابلة لوظيفة [المسمى الوظيفي] اعتمادًا على هذا الوصف الوظيفي: [الصق الوصف].
خطط لعدد [العدد] جولات (مثلًا فرز الموارد البشرية 30 دقيقة، فنية 60 دقيقة، المدير واللجنة 45 دقيقة).
لكل جولة اذكر: الهدف، الحضور، التسلسل دقيقة بدقيقة، المعايير التي تقيّمها، وما يُمنع على المحاور سؤاله.
أضف نصًا افتتاحيًا يشرح العملية للمرشح ونصًا ختاميًا يخبره بما سيحدث ومتى.
تأكد أن كل معيار يُغطى في جولتين على الأقل بواسطة محاورين مختلفين.`
      ],
      f: [
`INTERVIEW GUIDE — [ROLE] · Round [#]
Goal · Attendees · Duration
00–05  Welcome and process
05–35  Competency questions (criteria: ...)
35–50  Role scenario
50–55  Candidate questions
55–60  Close: next steps and date
Do not ask: ...`,
`دليل المقابلة — [الوظيفة] · الجولة [#]
الهدف · الحضور · المدة
00–05  الترحيب وشرح العملية
05–35  أسئلة الكفاءات (المعايير: ...)
35–50  سيناريو من الوظيفة
50–55  أسئلة المرشح
55–60  الختام: الخطوات التالية والموعد
يُمنع السؤال عن: ...`
      ]
    },
    {
      t: ['Sample questions', 'نماذج الأسئلة'],
      d: ['Behavioural and scenario questions, with what to listen for.', 'أسئلة سلوكية وسيناريوهات مع ما يجب الإنصات إليه.'],
      p: [
`Write interview questions for [ROLE] covering these criteria: [LIST 4-5 CRITERIA, e.g. attention to detail under deadline, vendor negotiation, technical reading, client communication, ownership].
For each criterion give: one behavioural question ("Tell me about a time..."), one scenario question set in our business (for example an RFQ received with a 48-hour deadline and missing technical data), and a follow-up probe.
For each question add "Strong answer looks like" and "Warning signs" in one line each.
Provide the whole set in English and in Arabic so the panel can use either language.`,
`اكتب أسئلة مقابلة لوظيفة [المسمى الوظيفي] تغطي هذه المعايير: [اذكر 4-5 معايير، مثل الدقة تحت ضغط الموعد، التفاوض مع الموردين، قراءة المستندات الفنية، التواصل مع العميل، تحمّل المسؤولية].
لكل معيار اذكر: سؤالًا سلوكيًا ("حدّثني عن موقف...")، وسؤال سيناريو من طبيعة عملنا (مثل طلب عرض أسعار بمهلة 48 ساعة وبيانات فنية ناقصة)، وسؤال متابعة.
لكل سؤال أضف "الإجابة القوية" و"علامات التحذير" في سطر لكل منهما.
قدّم المجموعة كاملة بالإنجليزية والعربية ليستخدم الفريق أيًّا منهما.`
      ],
      f: [
`QUESTION SET — [CRITERION]
Q1 (behavioural): Tell me about a time...
Q2 (scenario): ...
Probe: What exactly did you do? What was the result?
Strong answer: ...
Warning signs: ...`,
`مجموعة الأسئلة — [المعيار]
س1 (سلوكي): حدّثني عن موقف...
س2 (سيناريو): ...
متابعة: ماذا فعلت تحديدًا؟ وما النتيجة؟
الإجابة القوية: ...
علامات التحذير: ...`
      ]
    },
    {
      t: ['Evaluation scorecards', 'بطاقات التقييم'],
      d: ['A 1–5 scale with anchors, filled in before the debrief.', 'مقياس 1–5 بوصف لكل درجة، يُعبّأ قبل جلسة المناقشة.'],
      p: [
`Build an interview scorecard for [ROLE].
Use the criteria: [LIST CRITERIA] with weights that add to 100%.
For each criterion write behavioural anchors for scores 1, 3 and 5 so two interviewers would score the same answer the same way.
Include a field for evidence (what the candidate actually said or did), a field for concerns, and an overall recommendation: Strong yes, Yes, No, Strong no.
Add a rule that each interviewer submits the scorecard before the group discussion.
Also produce a one-page comparison table for [NUMBER] candidates with weighted totals.`,
`أنشئ بطاقة تقييم مقابلة لوظيفة [المسمى الوظيفي].
استخدم المعايير: [اذكر المعايير] بأوزان مجموعها 100%.
لكل معيار اكتب أوصافًا سلوكية للدرجات 1 و3 و5 ليمنح محاوران الدرجة نفسها للإجابة نفسها.
أضف خانة للدليل (ما قاله المرشح أو فعله فعلًا)، وخانة للملاحظات، وتوصية عامة: نعم بقوة، نعم، لا، لا بقوة.
أضف قاعدة بأن يسلّم كل محاور بطاقته قبل النقاش الجماعي.
وأعدّ أيضًا جدول مقارنة في صفحة واحدة لعدد [العدد] مرشحين بالمجاميع الموزونة.`
      ],
      f: [
`SCORECARD — [ROLE] · Candidate · Interviewer · Date
Criterion (weight) | 1–5 | Evidence | Concern
...
Weighted total: __ / 5
Recommendation: Strong yes · Yes · No · Strong no
Submitted before debrief: ☐`,
`بطاقة التقييم — [الوظيفة] · المرشح · المحاور · التاريخ
المعيار (الوزن) | 1–5 | الدليل | ملاحظة
...
المجموع الموزون: __ / 5
التوصية: نعم بقوة · نعم · لا · لا بقوة
سُلّمت قبل المناقشة: ☐`
      ]
    },
    {
      t: ['Hiring decision framework', 'إطار قرار التعيين'],
      d: ['Debrief, compare, decide, and record the reasons.', 'مناقشة ومقارنة وقرار وتوثيق الأسباب.'],
      p: [
`Prepare the hiring decision pack for [ROLE].
Here are the scorecards for [NUMBER] finalists: [PASTE SCORES AND EVIDENCE].
Summarise each candidate in 5 lines: strengths with evidence, concerns, risk of failing in the first 90 days, and expected salary against our band [BAND].
Rank the candidates and list where interviewers disagreed and why.
Draft the decision record: chosen candidate, reasons linked to the criteria, reasons the others were not selected, reference check status, offer terms proposed.
Do not use age, gender, marital status or religion in any reasoning.
The final decision stays with the hiring manager and HR.`,
`جهّز ملف قرار التعيين لوظيفة [المسمى الوظيفي].
هذه بطاقات التقييم لعدد [العدد] مرشحين نهائيين: [الصق الدرجات والأدلة].
لخّص كل مرشح في 5 أسطر: نقاط القوة مع الدليل، التحفظات، خطر الإخفاق في أول 90 يومًا، والراتب المتوقع مقابل نطاقنا [النطاق].
رتّب المرشحين واذكر مواضع اختلاف المحاورين وأسبابها.
صُغ محضر القرار: المرشح المختار، الأسباب المرتبطة بالمعايير، أسباب عدم اختيار الآخرين، حالة التحقق من المراجع، شروط العرض المقترحة.
لا تستخدم السن أو النوع أو الحالة الاجتماعية أو الدين في أي تبرير.
القرار النهائي يبقى للمدير المباشر والموارد البشرية.`
      ],
      f: [
`DECISION RECORD — [ROLE]
Chosen: [name]
Why (linked to criteria): ...
Why not the others: ...
Disagreements and how resolved: ...
References: ☐ done  ☐ pending
Offer: salary band · start date · probation per contract
Approved by: HR · Hiring manager · Date`,
`محضر القرار — [الوظيفة]
المختار: [الاسم]
السبب (مرتبط بالمعايير): ...
سبب عدم اختيار الآخرين: ...
الخلافات وكيف حُسمت: ...
المراجع: ☐ تمت  ☐ معلّقة
العرض: نطاق الراتب · تاريخ المباشرة · فترة الاختبار وفق العقد
اعتماد: الموارد البشرية · المدير المباشر · التاريخ`
      ]
    }
  ],
  ex: {
    s: [
      'Three finalists for a Sales Engineer role. The panel disagrees on whether technical depth or client skills matters more.',
      'ثلاثة مرشحين نهائيين لوظيفة مهندس مبيعات، واللجنة مختلفة حول أيهما أهم: العمق الفني أم مهارات العميل.'
    ],
    o: [
`Result (extract)
Weights agreed before scoring: technical 35%, client communication 30%, commercial sense 20%, ownership 15%.
Candidate B: 4.3 / 5. Evidence: explained a heat exchanger spec deviation to a non-technical buyer in plain terms. Concern: no CRM experience.
Candidate A: 3.9 / 5. Strong technically, vague on follow-up discipline.
Disagreement: technical score for A (panel gave 3, 4, 5). Cause: the technical interviewer asked a harder question. Fix: same question for all.
Recommendation: B, with CRM training in the first 30 days.`,
`النتيجة (مقتطف)
الأوزان المتفق عليها قبل التقييم: الفني 35%، التواصل مع العميل 30%، الحس التجاري 20%، تحمّل المسؤولية 15%.
المرشح ب: 4.3 / 5. الدليل: شرح استثناءً في مواصفة مبادل حراري لمشترٍ غير فني ببساطة. تحفظ: لا خبرة في أنظمة CRM.
المرشح أ: 3.9 / 5. قوي فنيًا وغير واضح في الانضباط بالمتابعة.
الخلاف: الدرجة الفنية للمرشح أ (منحتها اللجنة 3 و4 و5). السبب: سأله المحاور الفني سؤالًا أصعب. الحل: السؤال نفسه للجميع.
التوصية: المرشح ب مع تدريب على CRM في أول 30 يومًا.`
    ]
  },
  law: [
    ['Do not ask about marital status, pregnancy or plans to have children, religion, or family circumstances. Keep every question tied to the job.', 'لا تسأل عن الحالة الاجتماعية أو الحمل أو نية الإنجاب أو الدين أو الظروف العائلية. اربط كل سؤال بالوظيفة.'],
    ['Keep scorecards and decision records for every candidate. They are your evidence if a decision is challenged.', 'احتفظ ببطاقات التقييم ومحاضر القرار لكل مرشح. فهي دليلك إذا جرى الاعتراض على قرار.'],
    ['Candidate data is personal data: collect only what you need, limit who sees it, and set a deletion date (Personal Data Protection Law 151 of 2020).', 'بيانات المرشحين بيانات شخصية: اجمع ما تحتاجه فقط، وقيّد من يطّلع عليها، وحدّد موعد حذفها (قانون حماية البيانات الشخصية 151 لسنة 2020).'],
    ['Get the candidate\'s permission before contacting a current employer for a reference.', 'احصل على إذن المرشح قبل الاتصال بجهة عمله الحالية للاستعلام عنه.']
  ]
});

MODULES.push({
  id: '04',
  title: ['Onboarding Checklists', 'قوائم التهيئة الوظيفية'],
  tag: ['Set new hires up for success', 'هيّئ الموظفين الجدد للنجاح'],
  intro: [
    'From signed offer to confident contributor. One plan covers the paperwork, the people and the first 90 days.',
    'من العرض الموقّع إلى مساهم واثق. خطة واحدة تغطي الأوراق والأشخاص وأول 90 يومًا.'
  ],
  feed: [
    'Role, start date, manager, success criteria from Module 02, and the current list of systems the person needs.',
    'الوظيفة وتاريخ المباشرة والمدير ومعايير النجاح من الوحدة 02 وقائمة الأنظمة التي يحتاجها الموظف.'
  ],
  comps: [
    {
      t: ['30-60-90 day plan', 'خطة 30-60-90 يومًا'],
      d: ['Learn, contribute, own, with a check-in each period.', 'يتعلم ثم يساهم ثم يتحمل المسؤولية، مع لقاء متابعة لكل مرحلة.'],
      p: [
`Create a 30-60-90 day plan for a new [ROLE] at Power House starting on [DATE], reporting to [MANAGER ROLE].
Day 1-30: learn (company, products, principals, clients, systems, process). Day 31-60: contribute with support. Day 61-90: own a defined piece of work.
For each period give: goals, specific activities by week, who they meet, what they deliver, how we measure progress, and the agenda for the check-in.
Link the 90-day goals to these success criteria: [PASTE CRITERIA].
Include the probation review date (probation cannot exceed 3 months) and what evidence the manager will use.
Write it in a friendly tone addressed to the new hire, in English and in Arabic.`,
`أنشئ خطة 30-60-90 يومًا لموظف جديد في وظيفة [المسمى الوظيفي] بباور هاوس يبدأ في [التاريخ] ويتبع [وظيفة المدير].
من اليوم 1 إلى 30: التعلّم (الشركة، المنتجات، الشركات الأم، العملاء، الأنظمة، الإجراءات). من 31 إلى 60: المساهمة بدعم. من 61 إلى 90: تولّي جزء محدد من العمل.
لكل مرحلة اذكر: الأهداف، الأنشطة بحسب الأسبوع، من يقابل، ما يسلّمه، كيف نقيس التقدم، وجدول لقاء المتابعة.
اربط أهداف 90 يومًا بمعايير النجاح التالية: [الصق المعايير].
أدرج تاريخ تقييم فترة الاختبار (لا تتجاوز 3 أشهر) والأدلة التي سيستند إليها المدير.
اكتبها بنبرة ودودة موجهة للموظف الجديد بالإنجليزية والعربية.`
      ],
      f: [
`30-60-90 PLAN — [NAME / ROLE]
Days 1–30 LEARN: goals · weekly activities · people to meet · check-in
Days 31–60 CONTRIBUTE: goals · deliverables · check-in
Days 61–90 OWN: goals · measures · final review
Probation review date: [date]`,
`خطة 30-60-90 — [الاسم / الوظيفة]
الأيام 1–30 التعلّم: الأهداف · أنشطة الأسابيع · من يقابل · لقاء المتابعة
الأيام 31–60 المساهمة: الأهداف · المخرجات · لقاء المتابعة
الأيام 61–90 تحمّل المسؤولية: الأهداف · المقاييس · التقييم النهائي
تاريخ تقييم فترة الاختبار: [التاريخ]`
      ]
    },
    {
      t: ['Onboarding checklist', 'قائمة التهيئة'],
      d: ['Before day 1, day 1, week 1 and month 1, with an owner for each item.', 'قبل اليوم الأول واليوم الأول والأسبوع الأول والشهر الأول، ولكل بند مسؤول.'],
      p: [
`Build an onboarding checklist for a new [ROLE] starting [DATE] in [LOCATION].
Organise it in four stages: before day 1, day 1, week 1, month 1.
Give each item an owner (HR, IT, manager, finance, admin, buddy) and a due date relative to the start date.
Cover: signed contract and copies, social insurance registration, medical insurance, personal file documents (collect only what is needed), email and Odoo access, laptop and phone, access card or site permit, safety induction for any site visits, company policies to read and sign, introductions, buddy assignment.
End with a "Day 1 should feel like" paragraph the manager can read before the new hire arrives.`,
`أنشئ قائمة تهيئة لموظف جديد في وظيفة [المسمى الوظيفي] يبدأ في [التاريخ] في [الموقع].
نظّمها في أربع مراحل: قبل اليوم الأول، اليوم الأول، الأسبوع الأول، الشهر الأول.
لكل بند حدّد المسؤول (الموارد البشرية، تقنية المعلومات، المدير، المالية، الشؤون الإدارية، الزميل المرشد) وموعدًا نسبةً إلى تاريخ المباشرة.
غطِّ: العقد الموقع ونسخه، التسجيل في التأمينات الاجتماعية، التأمين الطبي، مستندات الملف الشخصي (اجمع المطلوب فقط)، البريد وحساب أودو، الحاسوب والهاتف، بطاقة الدخول أو تصريح الموقع، التوعية بالسلامة لأي زيارات ميدانية، السياسات المطلوب قراءتها وتوقيعها، التعارف، تعيين الزميل المرشد.
اختم بفقرة "كيف ينبغي أن يبدو اليوم الأول" يقرؤها المدير قبل وصول الموظف.`
      ],
      f: [
`ONBOARDING CHECKLIST — [NAME] · start [date]
BEFORE DAY 1   ☐ Contract signed (4 copies) – HR
               ☐ Insurance registration – HR
               ☐ Laptop, email, Odoo – IT
DAY 1          ☐ Welcome and office tour – Manager
               ☐ Policies read and signed – HR
WEEK 1         ☐ Safety induction – HSE
               ☐ Meet key stakeholders – Manager
MONTH 1        ☐ 30-day check-in – Manager + HR`,
`قائمة التهيئة — [الاسم] · المباشرة [التاريخ]
قبل اليوم الأول  ☐ توقيع العقد (4 نسخ) – الموارد البشرية
                 ☐ التسجيل التأميني – الموارد البشرية
                 ☐ الحاسوب والبريد وأودو – تقنية المعلومات
اليوم الأول      ☐ الترحيب وجولة المكتب – المدير
                 ☐ قراءة السياسات وتوقيعها – الموارد البشرية
الأسبوع الأول    ☐ التوعية بالسلامة – السلامة والصحة المهنية
                 ☐ مقابلة أصحاب المصلحة – المدير
الشهر الأول      ☐ لقاء متابعة 30 يومًا – المدير والموارد البشرية`
      ]
    },
    {
      t: ['Key stakeholders', 'أصحاب المصلحة الرئيسيون'],
      d: ['Who the new hire must meet, why, and what to ask each person.', 'من يجب أن يقابله الموظف، ولماذا، وماذا يسأل كلًّا منهم.'],
      p: [
`Create a stakeholder introduction plan for a new [ROLE].
List the 8 to 12 people or teams they need to meet in the first 30 days, such as direct manager, tendering, procurement and vendor management, logistics and customs, finance and collections, technical team, HR, top management, and one key principal or client contact where appropriate.
For each: why the meeting matters, what the new hire should ask (3 questions), what the stakeholder should share, and the ideal week to meet.
Add a one-paragraph email the manager can send to introduce the new hire to the team.`,
`أنشئ خطة تعارف مع أصحاب المصلحة لموظف جديد في وظيفة [المسمى الوظيفي].
اذكر من 8 إلى 12 شخصًا أو فريقًا يجب أن يقابلهم في أول 30 يومًا، مثل المدير المباشر، المناقصات، المشتريات وإدارة الموردين، اللوجستيات والجمارك، المالية والتحصيل، الفريق الفني، الموارد البشرية، الإدارة العليا، وجهة اتصال رئيسية لدى شركة أم أو عميل عند الاقتضاء.
لكل منهم: أهمية اللقاء، وما يسأله الموظف (3 أسئلة)، وما ينبغي أن يشاركه صاحب المصلحة، والأسبوع المثالي للقاء.
أضف رسالة بريد من فقرة واحدة يرسلها المدير لتقديم الموظف الجديد للفريق.`
      ],
      f: [
`STAKEHOLDER MAP — [NAME]
Person / team | Why meet | 3 questions | Week | Done
Direct manager |  |  | 1 | ☐
Tendering |  |  | 1 | ☐
Procurement & vendors |  |  | 2 | ☐
Finance & collections |  |  | 3 | ☐`,
`خريطة أصحاب المصلحة — [الاسم]
الشخص / الفريق | سبب اللقاء | 3 أسئلة | الأسبوع | تم
المدير المباشر |  |  | 1 | ☐
المناقصات |  |  | 1 | ☐
المشتريات والموردون |  |  | 2 | ☐
المالية والتحصيل |  |  | 3 | ☐`
      ]
    },
    {
      t: ['New hire resources', 'مصادر الموظف الجديد'],
      d: ['A welcome guide: who to ask, what to read, where things are.', 'دليل ترحيب: من تسأل، ماذا تقرأ، وأين تجد الأشياء.'],
      p: [
`Write a welcome guide for new employees at Power House.
Use these facts about us: [PASTE COMPANY FACTS, DEPARTMENTS, OFFICE LOCATION, WORKING HOURS, SYSTEMS, BENEFITS].
Sections: Who we are and what we supply, how we are organised, a glossary of 25 terms new people hear in the first week (for example RFQ, BOQ, principal, vendor, incoterms, TBE, CBE, PO, LC), your first week, who to ask for what, systems and logins, working hours and leave, safety basics, and what to do if something goes wrong.
Keep it to 2 pages in plain language.
Mark any fact I have not given you as [TO CONFIRM] rather than guessing.`,
`اكتب دليل ترحيب للموظفين الجدد في باور هاوس.
استخدم هذه المعلومات عنا: [الصق معلومات الشركة والإدارات وموقع المكتب وساعات العمل والأنظمة والمزايا].
الأقسام: من نحن وماذا نورّد، كيف نتنظم، قاموس من 25 مصطلحًا يسمعه الجدد في الأسبوع الأول (مثل RFQ وBOQ والشركة الأم والمورد والإنكوتيرمز وTBE وCBE وPO وLC)، أسبوعك الأول، من تسأل عن ماذا، الأنظمة وحسابات الدخول، ساعات العمل والإجازات، أساسيات السلامة، وماذا تفعل إذا حدث خطأ.
اجعله صفحتين بلغة بسيطة.
ضع علامة [للتأكيد] على أي معلومة لم أعطها لك بدل التخمين.`
      ],
      f: [
`WELCOME GUIDE
1. Who we are · 2. How we are organised · 3. Glossary (25 terms)
4. Your first week · 5. Who to ask for what
6. Systems & logins · 7. Hours & leave · 8. Safety basics
9. If something goes wrong`,
`دليل الترحيب
1. من نحن · 2. هيكلنا · 3. القاموس (25 مصطلحًا)
4. أسبوعك الأول · 5. من تسأل عن ماذا
6. الأنظمة وحسابات الدخول · 7. الساعات والإجازات · 8. أساسيات السلامة
9. إذا حدث خطأ`
      ]
    }
  ],
  ex: {
    s: [
      'A new Procurement Specialist starts on Sunday. The manager wants a plan that avoids a slow first month.',
      'يبدأ أخصائي مشتريات جديد يوم الأحد، ويريد المدير خطة تتجنب بطء الشهر الأول.'
    ],
    o: [
`Result (extract)
Days 1–30 LEARN: week 1 vendor master and approval workflow in Odoo; week 2 shadow two live RFQs end to end; week 3 meet logistics and finance; week 4 present what was learned.
Days 31–60 CONTRIBUTE: manage 5 vendor quotations with review; build the comparison sheet.
Days 61–90 OWN: run one tender package independently, 100% of deadlines met.
Probation review: week 11. Evidence: RFQ log, vendor feedback, manager notes.`,
`النتيجة (مقتطف)
الأيام 1–30 التعلّم: الأسبوع 1 بيانات الموردين الرئيسية ومسار الموافقات في أودو؛ الأسبوع 2 متابعة طلبَي أسعار فعليين من البداية للنهاية؛ الأسبوع 3 لقاء اللوجستيات والمالية؛ الأسبوع 4 عرض ما تعلّمه.
الأيام 31–60 المساهمة: إدارة 5 عروض موردين مع مراجعة؛ إعداد جدول المقارنة.
الأيام 61–90 تحمّل المسؤولية: تشغيل حزمة مناقصة بشكل مستقل مع الالتزام بكل المواعيد.
تقييم فترة الاختبار: الأسبوع 11. الأدلة: سجل طلبات الأسعار وملاحظات الموردين وملاحظات المدير.`
    ]
  },
  law: [
    ['Sign the contract and register the employee with social insurance at the start. Do not leave the employee uninsured while "waiting for paperwork".', 'وقّع العقد وسجّل الموظف في التأمينات الاجتماعية عند المباشرة. لا تترك الموظف دون تأمين "في انتظار الأوراق".'],
    ['Probation is a maximum of 3 months and happens once with the same employer. Diary the review date in week 1.', 'فترة الاختبار 3 أشهر كحد أقصى ومرة واحدة لدى صاحب العمل نفسه. دوّن موعد التقييم في الأسبوع الأول.'],
    ['Give a safety induction before any site visit. Record attendance.', 'قدّم توعية بالسلامة قبل أي زيارة ميدانية وسجّل الحضور.'],
    ['Collect only the documents you need for the personal file and store them securely.', 'اجمع المستندات اللازمة للملف الشخصي فقط واحفظها بشكل آمن.']
  ]
});

// Modules 05-06. Every text leaf is [English, Arabic].
MODULES.push({
  id: '05',
  title: ['Employee Communications', 'الاتصال الداخلي مع الموظفين'],
  tag: ['Templates for every stage', 'قوالب لكل مرحلة'],
  intro: [
    'Clear, human messages for announcements, changes, team updates and wellbeing, written once in both languages.',
    'رسائل واضحة وإنسانية للإعلانات والتغييرات وتحديثات الفرق والرفاهية، تُكتب مرة واحدة باللغتين.'
  ],
  feed: [
    'The facts of the news, the date it applies from, who is affected, and what you want people to do.',
    'وقائع الخبر، وتاريخ سريانه، ومن يتأثر به، وما تريد من الموظفين فعله.'
  ],
  comps: [
    {
      t: ['Announcement templates', 'قوالب الإعلانات'],
      d: ['New joiners, promotions, new policies, office notices.', 'تعيينات جديدة وترقيات وسياسات جديدة وإشعارات المكتب.'],
      p: [
`Write an internal announcement for Power House employees.
Type: [NEW JOINER / PROMOTION / NEW POLICY / OFFICE NOTICE / HOLIDAY SCHEDULE].
Facts: [PASTE FACTS].
Tone: warm, direct, professional. No jargon.
Structure: subject line, one-sentence summary, what is happening, what it means for you, what you need to do and by when, who to ask.
Keep it under 150 words.
Give me the email version in English and Arabic, and a 2-line version for the staff WhatsApp group.
Check that nothing in it reveals private information about any individual.`,
`اكتب إعلانًا داخليًا لموظفي باور هاوس.
النوع: [تعيين جديد / ترقية / سياسة جديدة / إشعار مكتب / جدول إجازات].
الوقائع: [الصق الوقائع].
النبرة: دافئة ومباشرة ومهنية دون مصطلحات معقدة.
الهيكل: سطر الموضوع، ملخص في جملة، ما الذي يحدث، ماذا يعني لك، ما المطلوب منك وبحلول متى، من تسأل.
في أقل من 150 كلمة.
أعطني نسخة البريد بالإنجليزية والعربية ونسخة من سطرين لمجموعة الواتساب.
تأكد أنه لا يكشف معلومات خاصة عن أي فرد.`
      ],
      f: [
`SUBJECT: [Clear and specific]
Summary: [one sentence]
What is happening: ...
What it means for you: ...
What to do, by when: ...
Questions: [name, contact]`,
`الموضوع: [واضح ومحدد]
الملخص: [جملة واحدة]
ما الذي يحدث: ...
ماذا يعني لك: ...
المطلوب ومتى: ...
للاستفسار: [الاسم، وسيلة التواصل]`
      ]
    },
    {
      t: ['Change communications', 'الاتصال أثناء التغيير'],
      d: ['A short sequence: why, what, when, support, follow-up.', 'تسلسل قصير: لماذا وماذا ومتى والدعم والمتابعة.'],
      p: [
`Plan the communication for this change at Power House: [DESCRIBE CHANGE, e.g. moving all customer follow-ups into Odoo CRM from a set date].
Audience: [WHO IS AFFECTED]. Likely concerns: [LIST OR ASK ME TO GUESS].
Create a 4-message sequence: 1) manager briefing before the announcement, 2) the announcement explaining why, what changes and what does not, 3) a reminder with training or support details one week later, 4) a follow-up asking for feedback after 30 days.
For each message give the date relative to launch, sender, channel, and the full text in English and Arabic.
Add an FAQ with the 8 questions people will really ask, including the awkward ones.`,
`خطط للاتصال حول هذا التغيير في باور هاوس: [صِف التغيير، مثل نقل متابعات العملاء كلها إلى أودو CRM اعتبارًا من تاريخ محدد].
الفئة المستهدفة: [من يتأثر]. المخاوف المحتملة: [اذكرها أو اطلب مني توقعها].
أنشئ تسلسلًا من 4 رسائل: 1) إحاطة المديرين قبل الإعلان، 2) الإعلان الذي يشرح لماذا وما الذي يتغير وما الذي لا يتغير، 3) تذكير بتفاصيل التدريب أو الدعم بعد أسبوع، 4) متابعة تطلب الملاحظات بعد 30 يومًا.
لكل رسالة اذكر التاريخ نسبةً إلى الإطلاق والمرسل والقناة والنص الكامل بالإنجليزية والعربية.
أضف أسئلة شائعة تضم 8 أسئلة سيطرحها الموظفون فعلًا، بما فيها المحرجة.`
      ],
      f: [
`CHANGE PLAN — [change]
T-3 days  Managers briefed (talking points)
T-0       Announcement: why · what changes · what does not
T+7 days  Reminder: training and support
T+30 days Feedback request
FAQ: 8 questions with answers`,
`خطة التغيير — [التغيير]
قبل 3 أيام  إحاطة المديرين (نقاط الحديث)
يوم الإطلاق  الإعلان: لماذا · ما الذي يتغير · ما الذي لا يتغير
بعد 7 أيام   تذكير: التدريب والدعم
بعد 30 يومًا طلب الملاحظات
الأسئلة الشائعة: 8 أسئلة بإجاباتها`
      ]
    },
    {
      t: ['Team updates', 'تحديثات الفريق'],
      d: ['A weekly or monthly note people actually read.', 'نشرة أسبوعية أو شهرية يقرؤها الناس فعلًا.'],
      p: [
`Turn these notes into a team update for [TEAM]: [PASTE NOTES: wins, tenders submitted or won, delays, people news, priorities, deadlines].
Format: 3 headline lines, then "What went well", "What needs attention", "Next two weeks", "Thank you".
Keep it under 200 words. Use plain numbers (for example "6 offers submitted, 4 on time").
Be honest about delays and say who owns the fix.
Provide English and Arabic versions.`,
`حوّل هذه الملاحظات إلى تحديث لفريق [الفريق]: [الصق الملاحظات: الإنجازات، المناقصات المقدمة أو الفائزة، التأخيرات، أخبار الأشخاص، الأولويات، المواعيد].
الشكل: 3 أسطر رئيسية، ثم "ما سار جيدًا"، "ما يحتاج انتباهًا"، "الأسبوعان القادمان"، "شكرًا".
في أقل من 200 كلمة. استخدم أرقامًا بسيطة (مثل "6 عروض مقدمة، 4 في موعدها").
كن صريحًا بشأن التأخيرات وحدّد من يتولى الحل.
قدّم نسختين بالإنجليزية والعربية.`
      ],
      f: [
`TEAM UPDATE — [team] · [week/month]
Headlines (3)
What went well
What needs attention (owner)
Next two weeks
Thank you`,
`تحديث الفريق — [الفريق] · [الأسبوع/الشهر]
العناوين الرئيسية (3)
ما سار جيدًا
ما يحتاج انتباهًا (المسؤول)
الأسبوعان القادمان
شكرًا`
      ]
    },
    {
      t: ['Employee wellbeing messages', 'رسائل رفاهية الموظفين'],
      d: ['Supportive messages for pressure periods, Ramadan, and long site rotations.', 'رسائل داعمة لفترات الضغط ورمضان والتناوب الطويل في المواقع.'],
      p: [
`Write a wellbeing message from [SENDER] to [AUDIENCE] for this situation: [e.g. tender deadline season / Ramadan working hours / long site rotation].
It must be sincere, specific and short (under 120 words). Avoid slogans and avoid promising things the company has not approved.
Include one concrete action the company is taking (for example a protected lunch break, flexible start, a day to rest after a rush) and one thing employees can do.
Say clearly who they can speak to confidentially.
Produce English and Arabic versions.
Do not mention or guess any individual's health or personal circumstances.`,
`اكتب رسالة رفاهية من [المرسل] إلى [الفئة] بخصوص هذا الموقف: [مثل موسم مواعيد المناقصات / ساعات العمل في رمضان / تناوب طويل في المواقع].
يجب أن تكون صادقة ومحددة وقصيرة (أقل من 120 كلمة). تجنّب الشعارات ولا تعد بما لم تعتمده الشركة.
اذكر إجراءً ملموسًا تتخذه الشركة (مثل استراحة غداء محمية أو بدء مرن أو يوم راحة بعد ضغط العمل) وشيئًا يمكن للموظفين فعله.
اذكر بوضوح من يمكنهم التحدث إليه بسرية.
قدّم نسختين بالإنجليزية والعربية.
لا تذكر ولا تخمّن أي ظروف صحية أو شخصية لأي فرد.`
      ],
      f: [
`WELLBEING MESSAGE
Why now (1 sentence)
What the company is doing (1 concrete action)
What you can do (1 action)
Who to talk to, confidentially
Thank you`,
`رسالة الرفاهية
لماذا الآن (جملة)
ما تفعله الشركة (إجراء ملموس)
ما يمكنك فعله (إجراء)
من تتحدث إليه بسرية
شكرًا`
      ]
    }
  ],
  ex: {
    s: [
      'Management decides that every client follow-up must be logged in Odoo CRM from the first of next month. Sales is worried it means extra work.',
      'قررت الإدارة تسجيل كل متابعات العملاء في أودو CRM اعتبارًا من أول الشهر القادم، وفريق المبيعات قلق من أنه عمل إضافي.'
    ],
    o: [
`Result (extract)
Subject: From 1 December, client follow-ups live in Odoo
Why: when we cannot see the full history, we repeat questions to clients and lose tender context.
What changes: log calls and emails in Odoo within 24 hours. What does not change: how you speak to clients.
Support: two 45-minute sessions in week 1 and a short guide in Arabic.
FAQ: "Is this to monitor me?" It is to protect continuity when someone is on leave or travelling.`,
`النتيجة (مقتطف)
الموضوع: ابتداءً من 1 ديسمبر، متابعات العملاء في أودو
لماذا: عندما لا نرى السجل كاملًا نكرر الأسئلة على العملاء ونفقد سياق المناقصات.
ما يتغير: تسجيل المكالمات والرسائل في أودو خلال 24 ساعة. ما لا يتغير: طريقة حديثك مع العملاء.
الدعم: جلستان مدة كل منهما 45 دقيقة في الأسبوع الأول ودليل مختصر بالعربية.
سؤال شائع: "هل الهدف مراقبتي؟" الهدف حماية استمرارية العمل عند إجازة أحد الزملاء أو سفره.`
    ]
  },
  law: [
    ['Changes that affect contract terms (pay, hours, location, duties) cannot be imposed by announcement alone. Check the contract and agree changes properly.', 'التغييرات التي تمس شروط العقد (الأجر، الساعات، المكان، المهام) لا تُفرض بإعلان فقط. راجع العقد واتفق على التغيير بالطريقة الصحيحة.'],
    ['Never announce a disciplinary action, health matter or personal situation to a group.', 'لا تعلن أبدًا إجراءً تأديبيًا أو أمرًا صحيًا أو وضعًا شخصيًا أمام مجموعة.'],
    ['Check the official rules for Ramadan working hours and public holiday dates before you publish a schedule.', 'راجع القواعد الرسمية لساعات العمل في رمضان ومواعيد الإجازات الرسمية قبل نشر أي جدول.'],
    ['Use official company channels for formal notices so there is a record.', 'استخدم قنوات الشركة الرسمية للإشعارات الرسمية ليبقى لها سجل.']
  ]
});

MODULES.push({
  id: '06',
  title: ['Training Plans', 'خطط التدريب'],
  tag: ['Develop skills and capabilities', 'طوّر المهارات والقدرات'],
  intro: [
    'Link training to the work: what each role must be able to do, where the gaps are, and how to close them within budget.',
    'اربط التدريب بالعمل: ما الذي يجب أن يتقنه كل دور، وأين الفجوات، وكيف تُسدّ ضمن الميزانية.'
  ],
  feed: [
    'Role list, performance review themes, training budget, and any compliance training that is mandatory.',
    'قائمة الأدوار، ومحاور تقييمات الأداء، وميزانية التدريب، وأي تدريب إلزامي.'
  ],
  comps: [
    {
      t: ['Training plan template', 'نموذج خطة التدريب'],
      d: ['One plan per team: needs, programme, budget, measures.', 'خطة لكل فريق: الاحتياجات والبرنامج والميزانية والمقاييس.'],
      p: [
`Create an annual training plan for [TEAM] at Power House.
Inputs: team roles and headcount [LIST]; skill gaps seen in reviews and tenders [LIST]; training budget [AMOUNT] EGP; mandatory training [e.g. safety, anti-corruption, data protection].
Output: training needs analysis, a quarter-by-quarter programme (topic, format, duration, who attends, cost estimate, provider type), and the business measure each course should improve (for example fewer technical clarifications on tenders, faster vendor onboarding).
Prioritise: what is mandatory, what protects revenue, what is nice to have.
Include how we check, 3 months after each course, that it changed behaviour.`,
`أنشئ خطة تدريب سنوية لفريق [الفريق] في باور هاوس.
المدخلات: أدوار الفريق وعدده [اذكرها]؛ فجوات المهارات الظاهرة في التقييمات والمناقصات [اذكرها]؛ ميزانية التدريب [المبلغ] جنيه؛ التدريب الإلزامي [مثل السلامة، مكافحة الفساد، حماية البيانات].
المخرجات: تحليل الاحتياجات التدريبية، وبرنامج ربع سنوي (الموضوع، الصيغة، المدة، الحضور، التكلفة التقديرية، نوع المزوّد)، والمقياس التجاري الذي ينبغي أن تحسّنه كل دورة (مثل تقليل الاستفسارات الفنية في المناقصات أو تسريع تسجيل الموردين).
رتّب الأولويات: الإلزامي، ما يحمي الإيرادات، ما هو مفضّل.
أضف كيف نتحقق بعد 3 أشهر من كل دورة أنها غيّرت السلوك.`
      ],
      f: [
`TRAINING PLAN — [team] · [year]
Need | Quarter | Format | Who | Cost (EGP) | Business measure | Check at +3 months
Mandatory: ...
Revenue-protecting: ...
Nice to have: ...
Budget total vs cap`,
`خطة التدريب — [الفريق] · [السنة]
الاحتياج | الربع | الصيغة | الحضور | التكلفة (جنيه) | المقياس التجاري | التحقق بعد 3 أشهر
إلزامي: ...
يحمي الإيرادات: ...
مفضّل: ...
إجمالي الميزانية مقابل السقف`
      ]
    },
    {
      t: ['Role-based learning', 'التعلّم القائم على الدور'],
      d: ['What each role must know at starter, competent and expert level.', 'ما يجب أن يعرفه كل دور في مستوى المبتدئ والكفء والخبير.'],
      p: [
`Define role-based learning for [ROLE] at Power House.
Create a competency grid with 6 to 8 competencies (for example reading technical datasheets, incoterms and shipping terms, vendor negotiation, tender documentation, Odoo CRM discipline, client communication, commercial writing in Arabic and English).
For each competency describe what Starter, Competent and Expert look like in observable behaviour.
Add the fastest way to move up one level (shadowing, practice task, short course, mentor).
Finish with a 1-page self-assessment the employee can complete before a development conversation.`,
`حدّد التعلّم القائم على الدور لوظيفة [المسمى الوظيفي] في باور هاوس.
أنشئ شبكة كفاءات من 6 إلى 8 كفاءات (مثل قراءة الكتالوجات الفنية، الإنكوتيرمز وشروط الشحن، التفاوض مع الموردين، توثيق المناقصات، انضباط أودو CRM، التواصل مع العميل، الكتابة التجارية بالعربية والإنجليزية).
لكل كفاءة صِف مستوى المبتدئ والكفء والخبير بسلوك يمكن ملاحظته.
أضف أسرع طريقة للانتقال مستوى واحدًا (مرافقة، مهمة تدريبية، دورة قصيرة، مرشد).
اختم بنموذج تقييم ذاتي من صفحة واحدة يكمله الموظف قبل جلسة التطوير.`
      ],
      f: [
`COMPETENCY GRID — [role]
Competency | Starter | Competent | Expert | How to move up
...
Self-assessment: 1–3 per competency + one example`,
`شبكة الكفاءات — [الوظيفة]
الكفاءة | مبتدئ | كفء | خبير | كيف ترتقي
...
التقييم الذاتي: 1–3 لكل كفاءة مع مثال`
      ]
    },
    {
      t: ['Skill development paths', 'مسارات تطوير المهارات'],
      d: ['A 12 to 24 month path from the current role to the next.', 'مسار من 12 إلى 24 شهرًا من الدور الحالي إلى الدور التالي.'],
      p: [
`Design a career and skill development path from [CURRENT ROLE] to [NEXT ROLE] at Power House.
Show the gap between the two roles, then a 12 to 24 month path in 3 stages.
For each stage give: the skills to build, the experiences to get (projects, tenders, client meetings, vendor visits), the learning to take, the evidence that shows readiness, and a mentor type.
Also show one lateral path (for example from tendering to procurement or to account management).
Keep it honest: say what the company can and cannot promise in terms of promotion and timing.`,
`صمّم مسار تطوير وظيفي ومهاري من [الوظيفة الحالية] إلى [الوظيفة التالية] في باور هاوس.
اعرض الفجوة بين الدورين ثم مسارًا من 12 إلى 24 شهرًا في 3 مراحل.
لكل مرحلة اذكر: المهارات المطلوب بناؤها، الخبرات المطلوب اكتسابها (مشروعات، مناقصات، اجتماعات عملاء، زيارات موردين)، التعلّم المطلوب، الدليل على الجاهزية، ونوع المرشد.
اعرض أيضًا مسارًا أفقيًا واحدًا (مثل الانتقال من المناقصات إلى المشتريات أو إلى إدارة الحسابات).
كن صريحًا: وضّح ما تستطيع الشركة وما لا تستطيع الوعد به بشأن الترقية وتوقيتها.`
      ],
      f: [
`PATH — [current] → [next]
Gap: ...
Stage 1 (0–6m): skills · experiences · learning · evidence
Stage 2 (6–12m): ...
Stage 3 (12–24m): ...
Lateral option: ...
What we can and cannot promise: ...`,
`المسار — [الحالي] ← [التالي]
الفجوة: ...
المرحلة 1 (0–6 أشهر): المهارات · الخبرات · التعلّم · الدليل
المرحلة 2 (6–12 شهرًا): ...
المرحلة 3 (12–24 شهرًا): ...
مسار أفقي: ...
ما نستطيع وما لا نستطيع الوعد به: ...`
      ]
    },
    {
      t: ['Learning resources', 'مصادر التعلّم'],
      d: ['A curated library by topic, with time and cost for each item.', 'مكتبة منتقاة حسب الموضوع مع الوقت والتكلفة لكل مورد.'],
      p: [
`Build a learning resource library for [TEAM/ROLE] at Power House, organised by topic: [LIST TOPICS, e.g. oil and gas equipment basics, commercial terms and incoterms, tender writing, negotiation, Excel and data, Odoo, business English and Arabic writing, leadership].
For each topic recommend 3 resources of different types (internal knowledge, principal or vendor product training, short online course, book or article, practice task).
Give estimated time and cost, and mark which are free.
Do not invent course names or URLs. If you are unsure a resource exists, describe the kind of resource to look for instead and mark it [TO VERIFY].
Add a simple weekly learning habit: 2 hours protected time and how to record it.`,
`أنشئ مكتبة مصادر تعلّم لفريق/وظيفة [الفريق/الوظيفة] في باور هاوس، مرتبة حسب الموضوع: [اذكر المواضيع، مثل أساسيات معدات البترول والغاز، الشروط التجارية والإنكوتيرمز، كتابة المناقصات، التفاوض، إكسل والبيانات، أودو، الكتابة بالإنجليزية والعربية، القيادة].
لكل موضوع رشّح 3 مصادر من أنواع مختلفة (معرفة داخلية، تدريب منتجات من الشركة الأم أو المورد، دورة قصيرة عبر الإنترنت، كتاب أو مقال، مهمة تطبيقية).
اذكر الوقت والتكلفة التقديرية وحدّد المجاني منها.
لا تخترع أسماء دورات أو روابط. إذا لم تتأكد من وجود مصدر فصِف نوع المصدر المطلوب البحث عنه وضع عليه علامة [للتحقق].
أضف عادة تعلّم أسبوعية بسيطة: ساعتان محميتان وكيفية تسجيلها.`
      ],
      f: [
`LEARNING LIBRARY — [team]
Topic | Resource | Type | Time | Cost | Free? | Verified
...
Weekly habit: 2 protected hours · logged in [tool]`,
`مكتبة التعلّم — [الفريق]
الموضوع | المصدر | النوع | الوقت | التكلفة | مجاني؟ | تم التحقق
...
العادة الأسبوعية: ساعتان محميتان · تُسجّل في [الأداة]`
      ]
    }
  ],
  ex: {
    s: [
      'Account managers are losing time because offers go out with technical gaps. The training budget is small.',
      'مديرو الحسابات يفقدون وقتًا لأن العروض تخرج بثغرات فنية، وميزانية التدريب صغيرة.'
    ],
    o: [
`Result (extract)
Need: technical literacy on core product families and spec deviations.
Q1: 4 internal sessions led by the technical team (free, 2 hours each); principal product training for the top 2 product lines.
Q2: incoterms and shipping terms workshop (half day, external).
Measure: technical clarification requests per tender, from 3.1 to under 1.5 by Q3.
Check at +3 months: review 10 offers before and after training.`,
`النتيجة (مقتطف)
الاحتياج: إلمام فني بعائلات المنتجات الأساسية والاستثناءات في المواصفات.
الربع 1: 4 جلسات داخلية يقودها الفريق الفني (مجانية، ساعتان لكل جلسة)؛ تدريب منتجات من الشركة الأم لأهم خطَّي إنتاج.
الربع 2: ورشة الإنكوتيرمز وشروط الشحن (نصف يوم، خارجية).
المقياس: طلبات التوضيح الفني لكل مناقصة من 3.1 إلى أقل من 1.5 بحلول الربع 3.
التحقق بعد 3 أشهر: مراجعة 10 عروض قبل التدريب وبعده.`
    ]
  },
  law: [
    ['Training attended by instruction is working time. Record attendance.', 'التدريب الذي يحضره الموظف بتكليف من الشركة يُعدّ وقت عمل. سجّل الحضور.'],
    ['Safety and compliance training for site and hazardous work is mandatory and must be documented.', 'التدريب على السلامة والالتزام لأعمال المواقع والأعمال الخطرة إلزامي ويجب توثيقه.'],
    ['Get legal advice before using any clause that makes an employee repay training costs if they resign.', 'استشر الشؤون القانونية قبل استخدام أي بند يلزم الموظف برد تكلفة التدريب عند استقالته.'],
    ['Offer development opportunities on the same criteria to everyone in the same role.', 'قدّم فرص التطوير بالمعايير نفسها لجميع شاغلي الدور نفسه.']
  ]
});

// Modules 07-08. Every text leaf is [English, Arabic].
MODULES.push({
  id: '07',
  title: ['Performance Reviews', 'تقييمات الأداء'],
  tag: ['Drive meaningful growth', 'حفّز نموًا حقيقيًا'],
  intro: [
    'Goals set early, ratings backed by evidence, and a development plan at the end of every conversation.',
    'أهداف تُحدَّد مبكرًا، وتقييمات مدعومة بالأدلة، وخطة تطوير في نهاية كل حوار.'
  ],
  feed: [
    'The employee\'s goals, tender and CRM data, manager notes from the year, and peer or client feedback.',
    'أهداف الموظف، وبيانات المناقصات والـ CRM، وملاحظات المدير على مدار العام، وآراء الزملاء أو العملاء.'
  ],
  comps: [
    {
      t: ['Review templates', 'نماذج التقييم'],
      d: ['Mid-year and annual review forms, with evidence fields.', 'نماذج التقييم النصف سنوي والسنوي مع خانات للأدلة.'],
      p: [
`Create a performance review form for [ROLE] at Power House for the period [PERIOD].
Sections: goals and results (with evidence), core behaviours (ownership, quality, collaboration, communication, compliance), strengths, development areas, employee self-review, manager comments, overall rating, agreed actions.
Pre-fill the goals section from these goals: [PASTE GOALS].
Add guidance notes for the manager under each section, a rule that every rating must cite at least one example, and a check for recency bias (the last 8 weeks should not outweigh the first 40).
Produce English and Arabic versions.`,
`أنشئ نموذج تقييم أداء لوظيفة [المسمى الوظيفي] في باور هاوس عن الفترة [الفترة].
الأقسام: الأهداف والنتائج (مع الأدلة)، السلوكيات الأساسية (تحمّل المسؤولية، الجودة، التعاون، التواصل، الالتزام)، نقاط القوة، مجالات التطوير، التقييم الذاتي للموظف، تعليقات المدير، التقييم العام، الإجراءات المتفق عليها.
عبّئ قسم الأهداف مسبقًا من هذه الأهداف: [الصق الأهداف].
أضف ملاحظات إرشادية للمدير تحت كل قسم، وقاعدة بأن يستند كل تقييم إلى مثال واحد على الأقل، وفحصًا لانحياز الأحدث (ألا تطغى آخر 8 أسابيع على الـ40 الأولى).
قدّم نسختين بالإنجليزية والعربية.`
      ],
      f: [
`PERFORMANCE REVIEW — [name] · [role] · [period]
1 Goals and results (evidence)
2 Core behaviours (example required)
3 Strengths · 4 Development areas
5 Employee self-review
6 Manager comments · 7 Overall rating
8 Agreed actions and dates
Signatures: employee · manager · HR`,
`تقييم الأداء — [الاسم] · [الوظيفة] · [الفترة]
1 الأهداف والنتائج (الأدلة)
2 السلوكيات الأساسية (مثال مطلوب)
3 نقاط القوة · 4 مجالات التطوير
5 التقييم الذاتي للموظف
6 تعليقات المدير · 7 التقييم العام
8 الإجراءات المتفق عليها ومواعيدها
التوقيعات: الموظف · المدير · الموارد البشرية`
      ]
    },
    {
      t: ['Goal setting framework', 'إطار وضع الأهداف'],
      d: ['3 to 5 goals per person, linked to team targets.', '3 إلى 5 أهداف لكل شخص مرتبطة بمستهدفات الفريق.'],
      p: [
`Help me set goals for [ROLE] for [PERIOD].
Team and company priorities: [PASTE]. Employee's current responsibilities: [PASTE].
Write 3 to 5 goals using this format: outcome, measure, target, deadline, data source, why it matters to the team.
Mix result goals (for example tender on-time rate, offer accuracy, vendor lead times, collection follow-up closed) with 1 development goal.
Check each goal: is it within the person's control, can it be measured from a system we already use, and could it be gamed in a way that hurts quality.
Suggest a lighter version for the first 90 days if the person is new.`,
`ساعدني في وضع أهداف لوظيفة [المسمى الوظيفي] للفترة [الفترة].
أولويات الفريق والشركة: [الصق]. مسؤوليات الموظف الحالية: [الصق].
اكتب من 3 إلى 5 أهداف بهذا الشكل: النتيجة، المقياس، المستهدف، الموعد، مصدر البيانات، أهميتها للفريق.
امزج أهداف النتائج (مثل نسبة المناقصات المسلّمة في موعدها، دقة العروض، مدد توريد الموردين، متابعات التحصيل المغلقة) مع هدف تطوير واحد.
افحص كل هدف: هل هو في حدود تحكم الشخص، وهل يمكن قياسه من نظام نستخدمه فعلًا، وهل يمكن التلاعب به بما يضر بالجودة.
اقترح نسخة أخف لأول 90 يومًا إذا كان الشخص جديدًا.`
      ],
      f: [
`GOAL — [title]
Outcome · Measure · Target · Deadline
Data source · Why it matters to the team
Within employee control? Y / N
Support needed: ...`,
`الهدف — [العنوان]
النتيجة · المقياس · المستهدف · الموعد
مصدر البيانات · أهميته للفريق
ضمن تحكم الموظف؟ نعم / لا
الدعم المطلوب: ...`
      ]
    },
    {
      t: ['Rating guidance', 'إرشادات التقدير'],
      d: ['Clear definitions so ratings mean the same in every team.', 'تعريفات واضحة لتعني التقديرات الشيء نفسه في كل فريق.'],
      p: [
`Write rating guidance for Power House performance reviews.
Scale: Needs improvement, Meets expectations, Exceeds expectations. (Add "Outstanding" only if I ask.)
For each of these criteria: [LIST CRITERIA, e.g. quality of work, ownership, collaboration, communication, leadership], describe what each rating looks like in observable behaviour, with one example from our business.
Add: how to handle a rating that differs from the employee's self-view, the most common manager rating mistakes (halo effect, leniency, recency, central tendency), and a calibration checklist for the HR meeting before ratings are final.
Add a short script for delivering a "Needs improvement" rating respectfully.`,
`اكتب إرشادات التقدير لتقييمات الأداء في باور هاوس.
المقياس: يحتاج إلى تحسين، يلبي التوقعات، يتجاوز التوقعات. (أضف "متميز" فقط إذا طلبت.)
لكل معيار من: [اذكر المعايير، مثل جودة العمل، تحمّل المسؤولية، التعاون، التواصل، القيادة]، صِف كل تقدير بسلوك يمكن ملاحظته مع مثال من عملنا.
أضف: كيفية التعامل مع تقدير يختلف عن رؤية الموظف لنفسه، أكثر أخطاء المديرين شيوعًا (أثر الهالة، التساهل، الانحياز للأحدث، الميل للوسط)، وقائمة معايرة لاجتماع الموارد البشرية قبل اعتماد التقديرات.
أضف نصًا مختصرًا لإبلاغ تقدير "يحتاج إلى تحسين" باحترام.`
      ],
      f: [
`RATING GUIDE
Criteria     | Needs improvement | Meets | Exceeds
Communication|                   |       |
Collaboration|                   |       |
Ownership    |                   |       |
Delivery     |                   |       |
Calibration checklist ☐ evidence ☐ consistency ☐ no bias`,
`دليل التقدير
المعيار      | يحتاج إلى تحسين | يلبي | يتجاوز
التواصل      |                 |      |
التعاون      |                 |      |
تحمّل المسؤولية |              |      |
الإنجاز      |                 |      |
قائمة المعايرة ☐ الأدلة ☐ الاتساق ☐ عدم التحيز`
      ]
    },
    {
      t: ['Development planning', 'التخطيط للتطوير'],
      d: ['Turn review findings into 3 actions with dates and support.', 'حوّل نتائج التقييم إلى 3 إجراءات بمواعيد ودعم.'],
      p: [
`Create an individual development plan for [ROLE/EMPLOYEE FIRST NAME ONLY] based on this review summary: [PASTE SUMMARY].
Pick the 2 to 3 development areas that will matter most over the next 12 months.
For each: the goal, 3 actions (on-the-job, learning, feedback), support from manager, target date, and how progress will be seen.
Add a 6-month check-in agenda and a line the manager can use to open the development conversation.
If performance is below expectations, add a clear 60 to 90 day improvement plan with measurable steps, support offered, review dates, and the consequences of not improving, written in a supportive and factual tone.`,
`أنشئ خطة تطوير فردية لـ [الوظيفة/الاسم الأول فقط] اعتمادًا على ملخص التقييم هذا: [الصق الملخص].
اختر مجالَي أو ثلاثة مجالات تطوير هي الأهم خلال 12 شهرًا القادمة.
لكل منها: الهدف، 3 إجراءات (أثناء العمل، تعلّم، تغذية راجعة)، دعم المدير، الموعد المستهدف، وكيف سيظهر التقدم.
أضف جدول لقاء متابعة بعد 6 أشهر وجملة يفتتح بها المدير حوار التطوير.
إذا كان الأداء دون التوقعات فأضف خطة تحسين واضحة من 60 إلى 90 يومًا بخطوات قابلة للقياس والدعم المقدّم ومواعيد المراجعة وعواقب عدم التحسن، بنبرة داعمة وواقعية.`
      ],
      f: [
`DEVELOPMENT PLAN — [name] · [12 months]
Area 1: goal · actions (job / learning / feedback) · support · date
Area 2: ...
6-month check-in: [date]
Improvement plan (only if needed): steps · reviews · consequences`,
`خطة التطوير — [الاسم] · [12 شهرًا]
المجال 1: الهدف · الإجراءات (عمل / تعلّم / تغذية راجعة) · الدعم · الموعد
المجال 2: ...
لقاء متابعة بعد 6 أشهر: [التاريخ]
خطة التحسين (عند الحاجة فقط): الخطوات · المراجعات · العواقب`
      ]
    }
  ],
  ex: {
    s: [
      'Annual review for a Sales Engineer. Results are good but offers often go out with small technical errors.',
      'تقييم سنوي لمهندس مبيعات: النتائج جيدة لكن العروض كثيرًا ما تخرج بأخطاء فنية صغيرة.'
    ],
    o: [
`Result (extract)
Goals: 14 of 15 offers on time (93%); client response time 6 hours against a 8-hour target.
Rating: Meets expectations, close to Exceeds on delivery. Quality of work: Needs improvement. Evidence: 4 of 15 offers needed a technical correction after submission.
Development area: technical check before submission. Actions: peer review of the first 5 offers each quarter; one product training session.
Check-in: month 6, review corrections per offer (target: under 1 in 10).`,
`النتيجة (مقتطف)
الأهداف: 14 من 15 عرضًا في موعدها (93%)؛ زمن الرد على العميل 6 ساعات مقابل مستهدف 8 ساعات.
التقدير: يلبي التوقعات وقريب من يتجاوز في الإنجاز. جودة العمل: تحتاج إلى تحسين. الدليل: 4 من 15 عرضًا احتاجت تصحيحًا فنيًا بعد التسليم.
مجال التطوير: فحص فني قبل التسليم. الإجراءات: مراجعة الزملاء لأول 5 عروض كل ربع؛ جلسة تدريب على المنتج.
المتابعة: الشهر 6، مراجعة التصحيحات لكل عرض (المستهدف: أقل من 1 من كل 10).`
    ]
  },
  law: [
    ['The law reportedly requires a minimum annual increase (3% of the social insurance wage, with a monthly floor). Reviews cannot be used to avoid it. Confirm the current figures with legal and payroll.', 'يُشار إلى أن القانون يفرض حدًا أدنى للزيادة السنوية (3% من الأجر التأميني مع حد أدنى شهري). لا يجوز استخدام التقييم لتفاديها. تأكد من الأرقام الحالية مع الشؤون القانونية والرواتب.'],
    ['Poor performance alone is not automatically a ground for dismissal. Document the improvement plan and take legal advice before any termination.', 'ضعف الأداء وحده ليس سببًا تلقائيًا للفصل. وثّق خطة التحسين واستشر الشؤون القانونية قبل أي إنهاء للعقد.'],
    ['Never let a rating depend on gender, religion, marital status, pregnancy, leave taken or union or complaint activity.', 'لا تجعل التقدير يعتمد على النوع أو الدين أو الحالة الاجتماعية أو الحمل أو الإجازات المأخوذة أو النشاط النقابي أو تقديم الشكاوى.'],
    ['Give the employee a copy of the signed review and keep the original in the personal file.', 'سلّم الموظف نسخة من التقييم الموقع واحتفظ بالأصل في ملفه الشخصي.']
  ]
});

MODULES.push({
  id: '08',
  title: ['HR Policies', 'سياسات الموارد البشرية'],
  tag: ['Practical, compliant policies', 'سياسات عملية ومتوافقة مع القانون'],
  intro: [
    'Draft policies in plain language, check them against Egyptian law, and keep them current. Claude drafts, legal approves.',
    'صِغ السياسات بلغة بسيطة وراجعها على القانون المصري وحافظ على تحديثها. كلود يصيغ والشؤون القانونية تعتمد.'
  ],
  feed: [
    'Your current policy (if any), contract template, internal work regulations, and the situations that triggered the need.',
    'السياسة الحالية إن وُجدت، ونموذج العقد، ولائحة تنظيم العمل، والمواقف التي استدعت الحاجة.'
  ],
  comps: [
    {
      t: ['Policy templates', 'نماذج السياسات'],
      d: ['A standard layout so every policy reads the same way.', 'هيكل موحّد لتُقرأ كل السياسات بالطريقة نفسها.'],
      p: [
`Draft the policy "[POLICY NAME]" for Power House, an industrial equipment supplier in Egypt.
Context: [DESCRIBE THE PROBLEM OR REQUIREMENT]. Applies to: [WHO].
Use this structure: purpose, scope, definitions, policy statements (numbered), responsibilities (employee, manager, HR), procedure step by step, exceptions and who approves them, consequences of breach, related documents, owner, effective date, review date.
Use plain language, short sentences, and no unexplained legal terms.
Mark every statement that depends on Egyptian labour law with [LEGAL CHECK] and list these at the end for our legal counsel.
Provide English and Arabic versions with identical numbering.`,
`صِغ سياسة "[اسم السياسة]" لباور هاوس، شركة توريد معدات صناعية في مصر.
السياق: [صِف المشكلة أو المتطلب]. تنطبق على: [من].
استخدم هذا الهيكل: الغرض، النطاق، التعريفات، بنود السياسة (مرقمة)، المسؤوليات (الموظف، المدير، الموارد البشرية)، الإجراء خطوة بخطوة، الاستثناءات ومن يعتمدها، عواقب المخالفة، المستندات ذات الصلة، المالك، تاريخ السريان، تاريخ المراجعة.
استخدم لغة بسيطة وجملًا قصيرة ودون مصطلحات قانونية غير مشروحة.
ضع علامة [مراجعة قانونية] على كل بند يعتمد على قانون العمل المصري واذكرها في النهاية لمستشارنا القانوني.
قدّم نسختين بالإنجليزية والعربية بترقيم متطابق.`
      ],
      f: [
`POLICY — [name]
Purpose · Scope · Definitions
Policy statements (numbered)
Responsibilities: employee · manager · HR
Procedure · Exceptions · Consequences
Owner · Effective date · Review date
Legal check list`,
`سياسة — [الاسم]
الغرض · النطاق · التعريفات
بنود السياسة (مرقمة)
المسؤوليات: الموظف · المدير · الموارد البشرية
الإجراء · الاستثناءات · العواقب
المالك · تاريخ السريان · تاريخ المراجعة
قائمة المراجعة القانونية`
      ]
    },
    {
      t: ['Key legal considerations', 'الاعتبارات القانونية الرئيسية'],
      d: ['A pre-publication check against Law 14 of 2025.', 'فحص قبل الإصدار على القانون 14 لسنة 2025.'],
      p: [
`Review this draft policy against Egyptian employment law, in particular Labour Law No. 14 of 2025 and related regulations: [PASTE POLICY].
List: statements that may conflict with the law, statements that depend on a specific article or ministerial decision and need confirmation, missing elements a policy of this type usually needs, and wording that could be read as discriminatory or as penalising employees for using a legal right.
For each issue say how serious it is (high, medium, low) and propose compliant wording.
Be clear about what you are unsure of. You are not a lawyer, and this review is a first filter before our legal counsel approves the policy.`,
`راجع مسودة السياسة هذه على قانون العمل المصري، ولا سيما قانون العمل رقم 14 لسنة 2025 واللوائح المرتبطة به: [الصق السياسة].
اذكر: البنود التي قد تتعارض مع القانون، والبنود المعتمدة على مادة أو قرار وزاري محدد وتحتاج إلى تأكيد، والعناصر الناقصة التي تحتاجها عادة سياسة من هذا النوع، والصياغات التي قد تُفهم على أنها تمييزية أو معاقبة للموظف على استخدام حق قانوني.
لكل ملاحظة بيّن درجة خطورتها (عالية، متوسطة، منخفضة) واقترح صياغة متوافقة.
كن واضحًا فيما لا تتأكد منه. أنت لست محاميًا وهذه المراجعة مرشّح أولي قبل اعتماد مستشارنا القانوني للسياسة.`
      ],
      f: [
`LEGAL REVIEW — [policy]
Issue | Severity | Why | Proposed wording | Confirm with legal
...
Missing elements: ...
Overall: ready / needs changes / needs legal rewrite`,
`المراجعة القانونية — [السياسة]
الملاحظة | الخطورة | السبب | الصياغة المقترحة | التأكيد من القانونية
...
العناصر الناقصة: ...
الخلاصة: جاهزة / تحتاج تعديلات / تحتاج إعادة صياغة قانونية`
      ]
    },
    {
      t: ['Employee handbook outline', 'هيكل دليل الموظف'],
      d: ['The chapters and policies a complete handbook needs.', 'الفصول والسياسات التي يحتاجها دليل متكامل.'],
      p: [
`Create the outline of an employee handbook for Power House in Egypt.
Include chapters for: welcome and values, employment basics (contracts, probation, working hours, attendance), pay and benefits, leave, conduct and ethics (including gifts and hospitality, conflicts of interest, anti-corruption when dealing with public-sector clients), confidentiality and data protection, safety and site rules, remote and hybrid work, performance and development, discipline and grievance, anti-harassment, use of IT and AI tools, leaving the company.
For each chapter give a one-line purpose, the 4 to 6 policies it contains, and whether a policy already exists in [LIST EXISTING POLICIES].
Rank the missing policies by risk if they do not exist.
Estimate the effort to write each one (small, medium, large).`,
`أنشئ هيكل دليل موظف لباور هاوس في مصر.
ضمّنه فصولًا عن: الترحيب والقيم، أساسيات التوظيف (العقود، فترة الاختبار، ساعات العمل، الحضور)، الأجر والمزايا، الإجازات، السلوك والأخلاقيات (بما فيها الهدايا والضيافة وتعارض المصالح ومكافحة الفساد عند التعامل مع عملاء القطاع العام)، السرية وحماية البيانات، السلامة وقواعد المواقع، العمل عن بُعد والهجين، الأداء والتطوير، التأديب والتظلمات، مكافحة التحرش، استخدام أدوات تقنية المعلومات والذكاء الاصطناعي، ترك الشركة.
لكل فصل اذكر الغرض في سطر، و4 إلى 6 سياسات يحتويها، وهل توجد سياسة بالفعل ضمن [اذكر السياسات الموجودة].
رتّب السياسات الناقصة بحسب الخطر عند غيابها.
قدّر مجهود كتابة كل منها (صغير، متوسط، كبير).`
      ],
      f: [
`HANDBOOK OUTLINE
Chapter | Purpose | Policies | Exists? | Risk if missing | Effort
1 Welcome & values
2 Employment basics
3 Pay & benefits
4 Leave
5 Conduct & ethics
...`,
`هيكل الدليل
الفصل | الغرض | السياسات | موجودة؟ | الخطر عند الغياب | المجهود
1 الترحيب والقيم
2 أساسيات التوظيف
3 الأجر والمزايا
4 الإجازات
5 السلوك والأخلاقيات
...`
      ]
    },
    {
      t: ['Update and review guidance', 'إرشادات التحديث والمراجعة'],
      d: ['A review calendar, version control and sign-off routine.', 'جدول مراجعة وإدارة إصدارات وإجراء اعتماد.'],
      p: [
`Create a policy review and update procedure for Power House HR.
Include: review frequency by risk level (annual for high-risk policies, every two years for others), triggers for an immediate review (new law or ministerial decision, incident, audit finding, change in business), who drafts, who checks legally, who approves, and how employees are told and acknowledge it.
Add a version control format, a policy register template (name, owner, version, last review, next review, status), and a 1-page checklist for communicating a changed policy.
Add a section on how to track changes in Egyptian labour regulations, including who is responsible and which official sources to check each quarter.`,
`أنشئ إجراءً لمراجعة السياسات وتحديثها في الموارد البشرية بباور هاوس.
يشمل: وتيرة المراجعة بحسب درجة الخطر (سنويًا للسياسات عالية الخطر وكل عامين لغيرها)، ومحفزات المراجعة الفورية (قانون جديد أو قرار وزاري، حادثة، ملاحظة تدقيق، تغيّر في النشاط)، ومن يصيغ ومن يراجع قانونيًا ومن يعتمد، وكيف يُبلَّغ الموظفون ويُقرّون بالاطلاع.
أضف صيغة لإدارة الإصدارات، ونموذج سجل للسياسات (الاسم، المالك، الإصدار، آخر مراجعة، المراجعة القادمة، الحالة)، وقائمة تحقق من صفحة لإبلاغ سياسة معدّلة.
أضف قسمًا عن متابعة التغييرات في لوائح العمل المصرية، يحدد المسؤول والمصادر الرسمية التي تُراجع كل ربع سنة.`
      ],
      f: [
`POLICY REGISTER
Policy | Owner | Version | Last review | Next review | Status
Triggers for immediate review: new law · incident · audit · business change
Roll-out: announce → acknowledge → file`,
`سجل السياسات
السياسة | المالك | الإصدار | آخر مراجعة | المراجعة القادمة | الحالة
محفزات المراجعة الفورية: قانون جديد · حادثة · تدقيق · تغيّر في النشاط
الإصدار: إعلان ← إقرار بالاطلاع ← حفظ`
      ]
    }
  ],
  ex: {
    s: [
      'Sales and tendering staff deal with state-owned clients. Management wants a clear gifts and hospitality policy.',
      'يتعامل فريق المبيعات والمناقصات مع عملاء من القطاع العام، وتريد الإدارة سياسة واضحة للهدايا والضيافة.'
    ],
    o: [
`Result (extract)
Purpose: protect employees and the company from any appearance of improper influence.
Rule 1: Do not offer or accept cash or cash equivalents, in any amount.
Rule 2: Modest hospitality is allowed only if it is infrequent, open, and related to genuine business. Record it in the register within 3 days.
Rule 3: Any gift above [EGP LIMIT TO BE SET BY MANAGEMENT] needs written approval from the department head and HR.
Rule 4: Never offer anything during an open tender with that client. [LEGAL CHECK] on public-sector rules.`,
`النتيجة (مقتطف)
الغرض: حماية الموظفين والشركة من أي شبهة تأثير غير سليم.
القاعدة 1: لا تقدّم ولا تقبل نقدًا أو ما يعادله بأي مبلغ.
القاعدة 2: يُسمح بضيافة بسيطة فقط إذا كانت غير متكررة وعلنية ومرتبطة بعمل حقيقي. تُسجَّل في السجل خلال 3 أيام.
القاعدة 3: أي هدية تتجاوز [الحد بالجنيه تحدده الإدارة] تحتاج موافقة كتابية من رئيس الإدارة والموارد البشرية.
القاعدة 4: لا تقدّم أي شيء أثناء مناقصة مفتوحة مع هذا العميل. [مراجعة قانونية] لقواعد القطاع العام.`
    ]
  },
  law: [
    ['Employers above the headcount threshold must have internal work regulations and disciplinary rules approved by the competent authority. Confirm the threshold and approval path under Law 14 of 2025.', 'يجب على أصحاب العمل الذين يتجاوزون حد العمالة أن يكون لديهم لائحة تنظيم عمل وجزاءات معتمدة من الجهة المختصة. تأكد من الحد ومسار الاعتماد وفق القانون 14 لسنة 2025.'],
    ['Disciplinary penalties must follow the approved regulations. Dismissal without notice is allowed only for the grounds listed in the law, and procedures are still being clarified by implementing decisions.', 'يجب أن تتبع الجزاءات التأديبية اللائحة المعتمدة. الفصل دون إخطار جائز فقط في الحالات المذكورة في القانون، وإجراءاته ما زالت تتضح بقرارات تنفيذية.'],
    ['Remote and hybrid work is formally recognised. A remote-work policy should cover equipment, hours, data protection and who pays for what.', 'العمل عن بُعد والهجين معترف به رسميًا. يجب أن تغطي سياسة العمل عن بُعد المعدات والساعات وحماية البيانات ومن يتحمل أي تكلفة.'],
    ['Personal data in HR files is covered by the Personal Data Protection Law 151 of 2020.', 'البيانات الشخصية في ملفات الموارد البشرية يحكمها قانون حماية البيانات الشخصية 151 لسنة 2020.']
  ]
});

// Modules 09-10. Every text leaf is [English, Arabic].
MODULES.push({
  id: '09',
  title: ['Employee Feedback', 'آراء الموظفين'],
  tag: ['Listen, understand, take action', 'استمع وافهم واتخذ إجراءً'],
  intro: [
    'Ask fewer, better questions, protect anonymity, and always tell people what changed because they spoke up.',
    'اطرح أسئلة أقل وأفضل، واحمِ سرية الإجابات، وأخبر الناس دائمًا بما تغيّر لأنهم تكلموا.'
  ],
  feed: [
    'The survey goal, the teams to include, last survey\'s results (if any), and what you can realistically act on.',
    'هدف الاستبيان، والفرق المشمولة، ونتائج الاستبيان السابق إن وُجد، وما يمكنك التحرك بشأنه فعلًا.'
  ],
  comps: [
    {
      t: ['Survey templates', 'نماذج الاستبيانات'],
      d: ['Annual engagement, onboarding and exit surveys.', 'استبيانات المشاركة السنوية والتهيئة والخروج.'],
      p: [
`Design a [ANNUAL ENGAGEMENT / ONBOARDING 30-DAY / EXIT] survey for Power House employees.
Length: [NUMBER] questions, maximum 8 minutes.
Cover these themes: [e.g. clarity of role, manager support, workload during tender peaks, tools and systems, development, recognition, pay fairness, safety, trust in leadership].
Use a 5-point agreement scale for most questions plus 2 open questions.
Write neutral wording (no leading questions). Put each question under a theme and mark which are reverse-scored.
Write the invitation message that explains the purpose, confirms anonymity, says that results will be shared, and gives the deadline.
Provide everything in English and Arabic.`,
`صمّم استبيان [المشاركة السنوية / التهيئة بعد 30 يومًا / الخروج] لموظفي باور هاوس.
الطول: [العدد] سؤالًا، بحد أقصى 8 دقائق.
غطِّ المحاور: [مثل وضوح الدور، دعم المدير، عبء العمل في ذروة المناقصات، الأدوات والأنظمة، التطوير، التقدير، عدالة الأجور، السلامة، الثقة في القيادة].
استخدم مقياس موافقة من 5 درجات لمعظم الأسئلة مع سؤالين مفتوحين.
اكتب صياغة محايدة (دون أسئلة موجِّهة). ضع كل سؤال تحت محوره وحدّد الأسئلة ذات التقييم العكسي.
اكتب رسالة الدعوة التي تشرح الغرض وتؤكد السرية وتذكر أن النتائج ستُشارك وتحدد الموعد النهائي.
قدّم كل شيء بالإنجليزية والعربية.`
      ],
      f: [
`SURVEY — [type] · [N] questions · ~[X] min
Theme | Question | Scale | Reverse?
Role clarity | I understand what is expected of me. | 1–5 |
Manager support | ...
Open Q1: What should we keep doing?
Open Q2: What one change would help you most?
Invitation text · Deadline · Anonymity statement`,
`الاستبيان — [النوع] · [عدد] سؤالًا · ~[X] دقيقة
المحور | السؤال | المقياس | عكسي؟
وضوح الدور | أفهم ما هو متوقع مني. | 1–5 |
دعم المدير | ...
سؤال مفتوح 1: ما الذي يجب أن نستمر فيه؟
سؤال مفتوح 2: ما التغيير الواحد الذي سيساعدك أكثر؟
نص الدعوة · الموعد النهائي · بيان السرية`
      ]
    },
    {
      t: ['Pulse check questions', 'أسئلة النبض السريع'],
      d: ['A 3-minute monthly check that tracks mood and workload.', 'فحص شهري من 3 دقائق يتتبع المعنويات وعبء العمل.'],
      p: [
`Create a monthly pulse check for [TEAM/COMPANY] with 5 questions that take under 3 minutes.
Include: workload (rotate in a question on tender peaks), clarity of priorities, support from manager, one question about a recent change at Power House [CHANGE], and a one-line open question.
Use the same scale every month so we can see trends.
Give a rotating bank of 15 extra questions I can swap in, grouped by theme.
Add a short message to send with the pulse so people know what happens with the results.
Provide English and Arabic versions.`,
`أنشئ فحص نبض شهريًا لـ [الفريق/الشركة] من 5 أسئلة تستغرق أقل من 3 دقائق.
يشمل: عبء العمل (بدّل بسؤال عن ذروة المناقصات)، وضوح الأولويات، دعم المدير، سؤال عن تغيير حديث في باور هاوس [التغيير]، وسؤال مفتوح من سطر واحد.
استخدم المقياس نفسه كل شهر لنرى الاتجاهات.
قدّم بنك أسئلة متناوبة من 15 سؤالًا إضافيًا أستبدل بها، مصنفة حسب المحور.
أضف رسالة قصيرة ترافق الاستبيان ليعرف الناس ما يحدث بالنتائج.
قدّم نسختين بالإنجليزية والعربية.`
      ],
      f: [
`PULSE — [month]
1 My workload this month was manageable. (1–5)
2 I know my priorities for the next two weeks. (1–5)
3 My manager supports me when it is busy. (1–5)
4 [Question about recent change] (1–5)
5 One thing that would make next month easier: ______`,
`النبض — [الشهر]
1 كان عبء عملي هذا الشهر قابلًا للإدارة. (1–5)
2 أعرف أولوياتي للأسبوعين القادمين. (1–5)
3 يدعمني مديري عندما يشتد الضغط. (1–5)
4 [سؤال عن تغيير حديث] (1–5)
5 شيء واحد يجعل الشهر القادم أسهل: ______`
      ]
    },
    {
      t: ['Analysis framework', 'إطار التحليل'],
      d: ['Turn scores and comments into themes, priorities and risks.', 'حوّل الدرجات والتعليقات إلى محاور وأولويات ومخاطر.'],
      p: [
`I am attaching the anonymised results of our employee survey (scores by theme and team, plus open-text comments). Group size rule: do not show or infer results for any group smaller than 5 people.
Analyse them:
1) Overall score by theme, versus last survey [PASTE] if available.
2) The 3 strongest and 3 weakest themes, and the gap between teams.
3) Group the open-text comments into themes, count how often each appears, and give 2 short representative quotes per theme (no names or identifying details).
4) What is likely driving the weakest scores, labelled clearly as a hypothesis, not a fact.
5) The 3 findings leadership will find hardest to hear.
Finish with a one-page summary for the management team.`,
`أرفقت النتائج المجهولة لاستبيان الموظفين (درجات حسب المحور والفريق مع تعليقات نصية). قاعدة حجم المجموعة: لا تعرض ولا تستنتج نتائج أي مجموعة أقل من 5 أشخاص.
حلّل النتائج:
1) الدرجة العامة لكل محور مقارنةً بالاستبيان السابق [الصق] إن وُجد.
2) أقوى 3 محاور وأضعف 3 محاور والفجوة بين الفرق.
3) صنّف التعليقات النصية إلى محاور وأحصِ تكرار كل منها وأعطِ اقتباسين قصيرين ممثلين لكل محور (دون أسماء أو تفاصيل تكشف الهوية).
4) ما الذي يُرجَّح أنه وراء أضعف الدرجات، مع التنبيه بوضوح أنه فرضية لا حقيقة.
5) أصعب 3 نتائج على القيادة سماعها.
اختم بملخص من صفحة للإدارة.`
      ],
      f: [
`SURVEY ANALYSIS
Theme | Score | vs last | Best team | Weakest team
Top 3 strengths · Bottom 3 themes
Comment themes (count + 2 quotes)
Hypotheses (labelled)
Hard-to-hear findings (3)
Min. group size reported: 5`,
`تحليل الاستبيان
المحور | الدرجة | مقارنة بالسابق | أفضل فريق | أضعف فريق
أقوى 3 جوانب · أضعف 3 محاور
محاور التعليقات (العدد + اقتباسان)
الفرضيات (موضّحة)
نتائج صعبة السماع (3)
أدنى حجم مجموعة مُبلَّغ عنه: 5`
      ]
    },
    {
      t: ['Action planning', 'التخطيط للإجراءات'],
      d: ['3 visible actions, owners, dates, and a "you said, we did" message.', '3 إجراءات ظاهرة بمسؤولين ومواعيد ورسالة "قلتم وفعلنا".'],
      p: [
`Based on these survey findings: [PASTE FINDINGS], build an action plan.
Pick at most 3 priorities that employees will see change within 90 days, and explain why those and not others.
For each action give: what exactly changes, owner, date, budget if any, how we will measure improvement in the next pulse, and what we will tell employees if we cannot do it.
Add a "You said, we did" message for the whole company, in English and Arabic, that is honest about what we will not change.
Add a manager conversation guide so each team lead can discuss the results with their own team in 30 minutes.`,
`اعتمادًا على نتائج الاستبيان هذه: [الصق النتائج]، ابنِ خطة إجراءات.
اختر 3 أولويات كحد أقصى يرى الموظفون تغيّرها خلال 90 يومًا، واشرح لماذا هي دون غيرها.
لكل إجراء اذكر: ما الذي سيتغير تحديدًا، المسؤول، الموعد، الميزانية إن وُجدت، كيف سنقيس التحسن في النبض القادم، وماذا سنقول للموظفين إذا لم نستطع تنفيذه.
أضف رسالة "قلتم وفعلنا" لكل الشركة بالإنجليزية والعربية، صريحة بشأن ما لن نغيّره.
أضف دليل حوار للمديرين ليناقش كل رئيس فريق النتائج مع فريقه في 30 دقيقة.`
      ],
      f: [
`ACTION PLAN
Priority | What changes | Owner | Date | Budget | Measure
1 |  |  |  |  |
2 |  |  |  |  |
3 |  |  |  |  |
YOU SAID → WE DID message
Manager 30-minute conversation guide`,
`خطة الإجراءات
الأولوية | ما الذي يتغير | المسؤول | الموعد | الميزانية | المقياس
1 |  |  |  |  |
2 |  |  |  |  |
3 |  |  |  |  |
رسالة قلتم ← فعلنا
دليل حوار المدير (30 دقيقة)`
      ]
    }
  ],
  ex: {
    s: [
      'The pulse score for "my workload is manageable" falls from 3.8 to 3.1 during tender season in the tendering team.',
      'انخفضت درجة "عبء عملي قابل للإدارة" من 3.8 إلى 3.1 في فريق المناقصات خلال موسم المناقصات.'
    ],
    o: [
`Result (extract)
Finding: the drop appears in 3 of 4 teams that handle RFQs. Comments mention late-night revisions and unclear priorities between tenders.
Hypothesis (to test): priorities change after the RFQ is released, with no single decision-maker.
Actions: 1) a daily 10-minute tender stand-up with one owner who sets order of work. 2) a rest day after each submission deadline. 3) review workload in next month's pulse.
You said, we did: "You told us priorities shift mid-tender. From next week one person sets the order of work each morning."`,
`النتيجة (مقتطف)
النتيجة: الانخفاض ظاهر في 3 من 4 فرق تتعامل مع طلبات الأسعار. وتذكر التعليقات تعديلات في وقت متأخر من الليل وأولويات غير واضحة بين المناقصات.
الفرضية (للاختبار): الأولويات تتغير بعد صدور الطلب دون صاحب قرار واحد.
الإجراءات: 1) اجتماع يومي لمدة 10 دقائق للمناقصات برئاسة مسؤول واحد يحدد ترتيب العمل. 2) يوم راحة بعد كل موعد تسليم. 3) مراجعة عبء العمل في نبض الشهر القادم.
قلتم وفعلنا: "أخبرتمونا أن الأولويات تتغير أثناء المناقصة. من الأسبوع القادم يحدد شخص واحد ترتيب العمل كل صباح."`
    ]
  },
  law: [
    ['Keep surveys voluntary and anonymous. Never try to identify who wrote a comment.', 'اجعل الاستبيانات طوعية ومجهولة. لا تحاول معرفة كاتب أي تعليق.'],
    ['Report only groups of 5 or more. Smaller groups make individuals identifiable.', 'اعرض نتائج المجموعات من 5 أشخاص فأكثر فقط. المجموعات الأصغر تكشف الأفراد.'],
    ['Do not penalise anyone for critical feedback or for filing a complaint. Retaliation is a legal risk.', 'لا تعاقب أحدًا على ملاحظة نقدية أو على تقديم شكوى. الانتقام خطر قانوني.'],
    ['Survey data is personal data. Choose a tool, store results securely and set a retention period (Law 151 of 2020).', 'بيانات الاستبيان بيانات شخصية. اختر أداة، واحفظ النتائج بأمان وحدّد مدة الاحتفاظ (القانون 151 لسنة 2020).']
  ]
});

MODULES.push({
  id: '10',
  title: ['People Reports', 'تقارير الموارد البشرية'],
  tag: ['Turn people data into insights', 'حوّل بيانات الموظفين إلى رؤى'],
  intro: [
    'Monthly numbers that management actually uses: headcount, attrition, and who is at risk, with the story behind each number.',
    'أرقام شهرية تستخدمها الإدارة فعلًا: العدد، ومعدل ترك العمل، ومن هم في دائرة الخطر، مع القصة وراء كل رقم.'
  ],
  feed: [
    'An anonymised export from your HR sheet or Odoo: department, role level, hire date, exit date, exit reason. Remove names, national IDs and individual salaries.',
    'ملف مجهول من جدول الموارد البشرية أو أودو: الإدارة، مستوى الوظيفة، تاريخ التعيين، تاريخ الخروج، سبب الخروج. احذف الأسماء والأرقام القومية والرواتب الفردية.'
  ],
  comps: [
    {
      t: ['Headcount reports', 'تقارير العدد'],
      d: ['Month-end headcount by department, movements and open roles.', 'العدد في نهاية الشهر بحسب الإدارة والحركات والوظائف الشاغرة.'],
      p: [
`I am attaching an anonymised HR export for [MONTH]. Build the monthly headcount report.
Show: headcount at start and end of month by department, joiners, leavers, transfers, open roles with days open, and headcount against approved budget.
Highlight any department that is more than 10% under or over its approved headcount.
Compare to last month and the same month last year if the data allows.
Give a 5-line summary for management, a table, and a simple chart description I can reproduce in Excel.
List any data quality problems you found (missing dates, duplicate rows) instead of guessing.`,
`أرفقت ملف موارد بشرية مجهولًا لشهر [الشهر]. أعدّ تقرير العدد الشهري.
اعرض: العدد في بداية الشهر ونهايته لكل إدارة، المعيّنون، المغادرون، المنقولون، الوظائف الشاغرة مع عدد الأيام المفتوحة، والعدد مقابل الميزانية المعتمدة.
أبرز أي إدارة تزيد أو تنقص أكثر من 10% عن عددها المعتمد.
قارن بالشهر السابق وبالشهر نفسه من العام الماضي إن سمحت البيانات.
قدّم ملخصًا من 5 أسطر للإدارة وجدولًا ووصفًا لرسم بياني بسيط أستطيع إعادة إنشائه في إكسل.
اذكر أي مشكلات في جودة البيانات وجدتها (تواريخ ناقصة، صفوف مكررة) بدل التخمين.`
      ],
      f: [
`HEADCOUNT REPORT — [month]
Department | Start | Joiners | Leavers | Transfers | End | Budget | Variance
...
Open roles: role · days open
Summary (5 lines) · Data quality notes`,
`تقرير العدد — [الشهر]
الإدارة | البداية | المعيّنون | المغادرون | المنقولون | النهاية | الميزانية | الفرق
...
الوظائف الشاغرة: الوظيفة · أيام الشغور
الملخص (5 أسطر) · ملاحظات جودة البيانات`
      ]
    },
    {
      t: ['Attrition analysis', 'تحليل ترك العمل'],
      d: ['Who leaves, when, why, and what it costs.', 'من يغادر ومتى ولماذا وكم يكلف.'],
      p: [
`Analyse attrition from this anonymised export covering [PERIOD].
Calculate: annualised attrition rate (leavers divided by average headcount), voluntary vs involuntary, attrition by department, by tenure band (0-3 months, 3-12 months, 1-3 years, 3+ years), and by exit reason.
Identify patterns, such as early exits after probation, or one team or manager with higher exits. Describe patterns as observations, not causes.
Estimate the replacement cost using this rule: [e.g. 1.5 x annual salary, or my own estimate] and state the assumption clearly.
List the 3 most useful questions to ask in the next exit interviews or stay conversations.
Do not name or try to identify individuals.`,
`حلّل ترك العمل من هذا الملف المجهول عن الفترة [الفترة].
احسب: معدل ترك العمل السنوي (المغادرون ÷ متوسط العدد)، الطوعي مقابل غير الطوعي، حسب الإدارة، وحسب فئة المدة الوظيفية (0-3 أشهر، 3-12 شهرًا، 1-3 سنوات، أكثر من 3 سنوات)، وحسب سبب الخروج.
حدّد الأنماط، مثل الخروج المبكر بعد فترة الاختبار أو فريق أو مدير بخروج أعلى. صِف الأنماط كملاحظات لا كأسباب.
قدّر تكلفة الاستبدال بهذه القاعدة: [مثل 1.5 × الراتب السنوي أو تقديري الخاص] واذكر الافتراض بوضوح.
اذكر أهم 3 أسئلة تُطرح في مقابلات الخروج أو حوارات البقاء القادمة.
لا تذكر أفرادًا ولا تحاول التعرف عليهم.`
      ],
      f: [
`ATTRITION — [period]
Rate (annualised) = leavers ÷ average headcount × 100
By department · by tenure band · by reason
Voluntary vs involuntary
Patterns (observations only)
Estimated replacement cost (assumption stated)
3 questions for stay / exit conversations`,
`ترك العمل — [الفترة]
المعدل (سنوي) = المغادرون ÷ متوسط العدد × 100
حسب الإدارة · حسب فئة المدة · حسب السبب
طوعي مقابل غير طوعي
الأنماط (ملاحظات فقط)
تكلفة الاستبدال التقديرية (مع بيان الافتراض)
3 أسئلة لحوارات البقاء / الخروج`
      ]
    },
    {
      t: ['Diversity metrics', 'مؤشرات التنوع'],
      d: ['Simple, aggregated measures of balance and inclusion.', 'مقاييس بسيطة ومجمّعة للتوازن والشمول.'],
      p: [
`Help me design diversity and inclusion metrics for Power House that are appropriate for Egypt and for our size and sector.
Use only aggregated data and never report a group smaller than 5. Suggested measures: gender balance by department and level, representation in hiring (applicants, interviewed, hired), pay band distribution, promotion and attrition rates by group, age and tenure distribution, and a short inclusion question in the pulse survey.
For each measure say what data we need, whether we should already collect it, how to calculate it, and what a concerning pattern looks like.
Tell me what we should not collect and why.
Add a paragraph that explains to employees why this data is used and how it is protected.`,
`ساعدني في تصميم مؤشرات للتنوع والشمول في باور هاوس تناسب مصر وحجمنا وقطاعنا.
استخدم بيانات مجمّعة فقط ولا تُبلغ عن أي مجموعة أقل من 5. المقاييس المقترحة: التوازن بين الجنسين حسب الإدارة والمستوى، التمثيل في التوظيف (المتقدمون، من أُجريت معهم مقابلات، المعيّنون)، توزيع شرائح الأجور، معدلات الترقية وترك العمل حسب المجموعة، توزيع السن والمدة الوظيفية، وسؤال قصير عن الشمول في استبيان النبض.
لكل مقياس اذكر البيانات المطلوبة، وهل ينبغي أن نجمعها بالفعل، وطريقة الحساب، وشكل النمط المقلق.
أخبرني بما لا ينبغي أن نجمعه ولماذا.
أضف فقرة تشرح للموظفين لماذا تُستخدم هذه البيانات وكيف تُحمى.`
      ],
      f: [
`D&I METRICS
Measure | Data needed | Collect now? | Formula | Concerning pattern
Gender balance by level
Hiring funnel by group
Pay band distribution
Promotion / attrition by group
Rule: aggregate only · minimum group 5`,
`مؤشرات التنوع والشمول
المقياس | البيانات المطلوبة | نجمعها الآن؟ | المعادلة | النمط المقلق
التوازن بين الجنسين حسب المستوى
قمع التوظيف حسب المجموعة
توزيع شرائح الأجور
الترقية / ترك العمل حسب المجموعة
القاعدة: بيانات مجمّعة فقط · أدنى مجموعة 5`
      ]
    },
    {
      t: ['Custom report templates', 'قوالب التقارير المخصصة'],
      d: ['A reusable monthly pack for management, built once.', 'حزمة شهرية قابلة لإعادة الاستخدام للإدارة، تُبنى مرة واحدة.'],
      p: [
`Design a reusable monthly People Report for the Power House management team.
It must fit on 2 pages and answer these questions: Are we staffed for the work ahead? Who are we losing and why? Are we hiring fast enough? Are people coping? Are we compliant?
Sections: headline numbers (headcount, attrition, open roles, time to hire, pulse score), movement in the month, risks and actions, hiring pipeline, compliance checks (contracts, insurance registration, probation reviews due, mandatory training), and the 3 decisions needed from management.
Define each metric (formula, source system, owner) in a data dictionary.
Give me an Excel layout I can build and a prompt I can reuse every month together with the new data file.`,
`صمّم تقرير موارد بشرية شهريًا قابلًا لإعادة الاستخدام لإدارة باور هاوس.
يجب أن يكفيه صفحتان وأن يجيب عن الأسئلة: هل لدينا الأعداد الكافية للعمل القادم؟ من نفقد ولماذا؟ هل نوظف بسرعة كافية؟ هل يتحمل الناس الضغط؟ هل نحن ملتزمون؟
الأقسام: الأرقام الرئيسية (العدد، ترك العمل، الوظائف الشاغرة، زمن التعيين، درجة النبض)، حركة الشهر، المخاطر والإجراءات، خط التوظيف، فحوص الالتزام (العقود، التسجيل التأميني، تقييمات فترة الاختبار المستحقة، التدريب الإلزامي)، والقرارات الثلاثة المطلوبة من الإدارة.
عرّف كل مقياس (المعادلة، النظام المصدر، المسؤول) في قاموس بيانات.
أعطني تصميمًا لجدول إكسل أستطيع بناءه وprompt أعيد استخدامه كل شهر مع ملف البيانات الجديد.`
      ],
      f: [
`PEOPLE REPORT — [month] · 2 pages
1 Headline numbers
2 Movement in the month
3 Risks and actions
4 Hiring pipeline
5 Compliance checks
6 Decisions needed (3)
Data dictionary: metric · formula · source · owner`,
`تقرير الموارد البشرية — [الشهر] · صفحتان
1 الأرقام الرئيسية
2 حركة الشهر
3 المخاطر والإجراءات
4 خط التوظيف
5 فحوص الالتزام
6 القرارات المطلوبة (3)
قاموس البيانات: المقياس · المعادلة · المصدر · المسؤول`
      ]
    }
  ],
  ex: {
    s: [
      'Management asks why 5 people left in 6 months. The export shows 4 of the 5 left within 4 months of joining.',
      'تسأل الإدارة لماذا غادر 5 أشخاص خلال 6 أشهر. يُظهر الملف أن 4 من الخمسة غادروا خلال 4 أشهر من التعيين.'
    ],
    o: [
`Result (extract)
Annualised attrition: 17%. Voluntary: 4 of 5.
Pattern: 4 exits within 4 months of joining, all in roles hired during the Q2 tender peak. Observation, not cause.
Possible reasons to test: rushed onboarding, unclear role expectations, mismatch between offer and role.
Next step: review the onboarding checklist for those hires and ask the 3 exit questions with the one leaver still reachable.
Replacement cost estimate: [assumption: 1.5 x annual salary].`,
`النتيجة (مقتطف)
معدل ترك العمل السنوي: 17%. الطوعي: 4 من 5.
النمط: 4 حالات خروج خلال 4 أشهر من التعيين، كلها في وظائف عُيّن لها في ذروة مناقصات الربع الثاني. ملاحظة وليست سببًا.
أسباب محتملة للاختبار: تهيئة متعجلة، توقعات غير واضحة للدور، عدم تطابق بين العرض والوظيفة.
الخطوة التالية: مراجعة قائمة التهيئة لهؤلاء المعيّنين وطرح الأسئلة الثلاثة على المغادر الذي يمكن الوصول إليه.
تقدير تكلفة الاستبدال: [افتراض: 1.5 × الراتب السنوي].`
    ]
  },
  law: [
    ['Strip names, national ID numbers and individual salaries before sharing data with any AI tool. Aggregate wherever you can.', 'احذف الأسماء وأرقام البطاقات القومية والرواتب الفردية قبل مشاركة البيانات مع أي أداة ذكاء اصطناعي. اجمّع البيانات كلما أمكن.'],
    ['Report groups of 5 or more only. A small group makes a person identifiable.', 'اعرض المجموعات من 5 أشخاص فأكثر فقط. المجموعة الصغيرة تكشف الشخص.'],
    ['Do not collect religion, health or political data for diversity reporting. Collect only what you need and can protect (Law 151 of 2020).', 'لا تجمع بيانات الدين أو الصحة أو الانتماء السياسي لتقارير التنوع. اجمع ما تحتاجه وتستطيع حمايته فقط (القانون 151 لسنة 2020).'],
    ['Track compliance items monthly: signed contracts, insurance registration, probation reviews due, mandatory training.', 'تابع بنود الالتزام شهريًا: العقود الموقعة، التسجيل التأميني، تقييمات فترة الاختبار المستحقة، التدريب الإلزامي.']
  ]
});
