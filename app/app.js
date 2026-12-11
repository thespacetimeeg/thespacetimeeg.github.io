/* الزمكان — التطبيق | v2: براندات + أقسام */
(function () {
  'use strict';

  var APP_VERSION = 15;               // يترفع مع كل نشر، ويقارن بـversion.json
  var AI_ENDPOINT = ''; // لما نربط «دردش مع الكتاب» نحط رابط الخدمة هنا
  var DEMO_CODES = ['ZM-2026'];

  var LS_STUDENT = 'zmk_student_v1', LS_PROGRESS = 'zmk_progress_v1',
      LS_UNLOCK = 'zmk_unlock_v1', LS_BRAND = 'zmk_brand_v1', LS_ASK = 'zmk_ask_log';

  var DATA = null, student = null, progress = {}, unlocks = { codes: [] };
  var brand = localStorage.getItem(LS_BRAND) || 'zamakan';

  var BRANDS = [
    { id: 'zamakan', name: 'الزمكان', sub: 'دراسات اجتماعية' },
    { id: 'volt', name: 'Volt', sub: 'علوم' },
    { id: 'deutsch', name: 'Deutsch Academy', sub: 'ألماني' }
  ];


  var ICONS = {
    quiz: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1"/><path d="m9 13 2 2 4-4"/>',
    explain: '<path d="M12 6c-2-1.5-4.5-2-8-2v14c3.5 0 6 .5 8 2 2-1.5 4.5-2 8-2V4c-3.5 0-6 .5-8 2Z"/><path d="M12 6v14"/>',
    review: '<path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 4v5h-5"/>',
    chat: '<path d="M21 12a8 8 0 0 1-8 8H7l-4 3v-4.5A8 8 0 0 1 13 4a8 8 0 0 1 8 8Z"/>',
    maps: '<path d="m9 4 6 2 6-2v14l-6 2-6-2-6 2V6l6-2Z"/><path d="M9 4v14"/><path d="M15 6v14"/>',
    labs: '<path d="M9 3h6"/><path d="M10 3v6L5 18a2 2 0 0 0 1.7 3h10.6A2 2 0 0 0 19 18L14 9V3"/>',
    langs: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3c3 3.5 3 14 0 18-3-4-3-14.5 0-18Z"/>',
    notes: '<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 13 9 5 9-5"/>',
    fun: '<circle cx="12" cy="12" r="9"/><path d="m10 8 6 4-6 4V8Z"/>',
    extras: '<path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 2-2s-.5-2 1-2h2a4 4 0 0 0 4-4 9 9 0 0 0-9-10Z"/><circle cx="8" cy="10" r="1"/><circle cx="12" cy="7.5" r="1"/><circle cx="16" cy="10" r="1"/>'
  };
  function ico(name) {
    return '<svg class="ico-svg" viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[name] || '') + '</svg>';
  }

  var SECTIONS = [
    { id: 'quiz', title: 'اختبر نفسك', icon: 'quiz', desc: 'أسئلة بتصحيح فوري', route: '#/quiz' },
    { id: 'explain', title: 'شرح', icon: 'explain', desc: 'دروس مشروحة', route: '#/lessons' },
    { id: 'review', title: 'مراجعة', icon: 'review', desc: 'مراجعة سريعة قبل الامتحان' },
    { id: 'chat', title: 'دردش مع الكتاب', icon: 'chat', desc: 'مساعد يجاوب من مناهج الوزارة' },
    { id: 'maps', title: 'اعرف الحكاية على الخريطة', icon: 'maps', desc: 'خرائط تفاعلية للحكايات' },
    { id: 'labs', title: 'التجارب العلمية', icon: 'labs', desc: 'تجارب مشروحة خطوة بخطوة' },
    { id: 'langs', title: 'تعليم اللغات', icon: 'langs', desc: 'ألماني متاح · إنجليزي قريبًا' },
    { id: 'notes', title: 'المذكرات', icon: 'notes', desc: 'صف ← مادة ← ترم' },
    { id: 'fun', title: 'ترفيه', icon: 'fun', desc: 'ألعاب ومعلومات وفيديوهات' },
    { id: 'extras', title: 'منوعات', icon: 'extras', desc: 'تلوين واستيكرات' }
  ];

  // الأقسام المفتوحة لكل براند (الباقي قريبًا)
  var OPEN = { zamakan: { quiz: '#/quiz', explain: '#/lessons' }, volt: {}, deutsch: {} };

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  function read(key, fallback) {
    try { var v = JSON.parse(localStorage.getItem(key)); return v == null ? fallback : v; }
    catch (e) { return fallback; }
  }
  function write(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {} }

  student = read(LS_STUDENT, null);
  progress = read(LS_PROGRESS, {});
  unlocks = read(LS_UNLOCK, { codes: [] });
  if (!Array.isArray(unlocks.codes)) unlocks.codes = [];

  function loadData() {
    if (DATA) return Promise.resolve(DATA);
    return fetch('data/lessons.json', { cache: 'no-cache' })
      .then(function (r) { if (!r.ok) throw new Error('data'); return r.json(); })
      .then(function (j) { DATA = j; return j; });
  }
  function gradeById(id) {
    if (!DATA) return null;
    for (var i = 0; i < DATA.grades.length; i++) if (DATA.grades[i].id === id) return DATA.grades[i];
    return null;
  }
  function isUnlocked() { return unlocks.codes.length > 0; }
  function todayLine() {
    try {
      return new Intl.DateTimeFormat('ar-EG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
        .format(new Date());
    } catch (e) { return new Date().toLocaleDateString('ar-EG'); }
  }
  function view(html) { var v = $('#view'); v.innerHTML = html; v.classList.remove('view-in'); void v.offsetWidth; v.classList.add('view-in'); }
  function setTab(active) {
    var bar = $('#tabbar');
    if (!student) { bar.hidden = true; return; }
    bar.hidden = false;
    Array.prototype.forEach.call(bar.querySelectorAll('button'), function (b) {
      b.classList.toggle('on', b.getAttribute('data-go') === active);
    });
  }

  /* ---------------- بداية: اختيار الصف (التسجيل اختياري) ---------------- */
  function renderStart() {
    setTab('');
    var grades = DATA ? DATA.grades : [];
    var cards = grades.map(function (g) {
      return '<button class="grade-card" type="button" data-grade="' + esc(g.id) + '"' + (g.soon ? ' disabled' : '') + '>' +
        '<span><b>' + esc(g.name) + '</b><span>' + esc(g.subject) + (g.soon ? ' · قريبًا' : '') + '</span></span>' +
        (g.soon ? '' : '<span class="arrow"><svg class="ico-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></span>') + '</button>';
    }).join('');
    view(
      '<section class="hero-card hero-art">' +
        '<img class="hero-img" src="assets/hero-a.webp" alt="محمد علي بيه بيعمل التجربة قصاد جدار برلين" width="1400" height="788" fetchpriority="high">' +
        '<div class="hero-txt"><h2>أهلاً بيك في Three ⚟ Academy</h2>' +
        '<p class="muted">اختار صفك وابدأ على طول.</p></div>' +
      '</section>' +
      '<div class="card">' +
        '<h2>اختار صفك</h2>' +
        '<p class="muted">الدروس والأسئلة مفتوحة من غير اسم ولا موبايل.</p>' +
        '<div class="grade-list">' + cards + '</div>' +
      '</div>' +
      '<form class="card" id="nameForm" novalidate>' +
        '<h2>اسمك (اختياري)</h2>' +
        '<p class="muted">لو حبيت اسمك يبان في حسابك على الجهاز.</p>' +
        '<label for="fName">الاسم</label>' +
        '<input id="fName" type="text" autocomplete="name" placeholder="اكتب اسمك" value="' + esc(student && student.name ? student.name : '') + '">' +
        '<label for="fPhone">رقم الموبايل (اختياري)</label>' +
        '<input id="fPhone" type="tel" inputmode="tel" placeholder="01xxxxxxxxx" value="' + esc(student && student.phone ? student.phone : '') + '">' +
        '<div class="check"><input id="fConsent" type="checkbox"' + (student && student.consent ? ' checked' : '') + '>' +
          '<label for="fConsent" style="margin:0;font-weight:600">أوافق أنا أو ولي أمري على حفظ الاسم والموبايل على الجهاز.</label></div>' +
        '<div class="err" id="nameErr"></div>' +
        '<button class="btn btn-out" type="submit" style="margin-top:12px">حفظ الاسم</button>' +
      '</form>'
    );

    Array.prototype.forEach.call(document.querySelectorAll('.grade-card'), function (c) {
      c.addEventListener('click', function () {
        if (c.disabled) return;
        student = Object.assign({}, student || {}, { grade: c.getAttribute('data-grade'), at: (student && student.at) || new Date().toISOString() });
        write(LS_STUDENT, student);
        location.hash = '#/home';
      });
    });

    $('#nameForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var name = $('#fName').value.trim();
      var phone = $('#fPhone').value.replace(/[^\d+]/g, '');
      var consent = $('#fConsent').checked;
      var err = $('#nameErr');
      if (!name && !phone) { err.textContent = 'مفيش حاجة مكتوبة. الحفظ اختياري.'; return; }
      if (name && name.length < 3) { err.textContent = 'اكتب اسمك بالكامل.'; return; }
      if (phone && !/^(\+?20)?01[0-9]{9}$/.test(phone)) { err.textContent = 'رقم الموبايل مش صحيح، مثال: 01012345678'; return; }
      if (!consent) { err.textContent = 'لازم توافق أنت أو ولي أمرك قبل الحفظ.'; return; }
      student = Object.assign({}, student || {}, {
        name: name || null, phone: phone || null, consent: true,
        at: (student && student.at) || new Date().toISOString()
      });
      write(LS_STUDENT, student);
      location.hash = '#/home';
    });
  }

  /* ---------------- الرئيسية: براندات + أقسام ---------------- */
  function renderHome() {
    setTab('#/home');
    var b = BRANDS.filter(function (x) { return x.id === brand; })[0] || BRANDS[0];
    var tabs = BRANDS.map(function (x) {
      return '<button class="brand-tab' + (x.id === brand ? ' on' : '') + '" data-brand="' + x.id + '">' +
        esc(x.name) + '<small>' + esc(x.sub) + '</small></button>';
    }).join('');

    var open = OPEN[brand] || {};
    var grid = SECTIONS.map(function (s) {
      var route = open[s.id];
      if (route) {
        return '<a class="sec" href="' + route + '">' +
          '<span class="sec-ico">' + ico(s.icon) + '</span>' +
          '<span class="sec-t">' + esc(s.title) + '</span>' +
          '<span class="sec-d">' + esc(s.desc) + '</span></a>';
      }
      return '<div class="sec soon" aria-disabled="true">' +
        '<span class="soon-badge">قريبًا</span>' +
        '<span class="sec-ico">' + ico(s.icon) + '</span>' +
        '<span class="sec-t">' + esc(s.title) + '</span>' +
        '<span class="sec-d">' + esc(s.desc) + '</span></div>';
    }).join('');

    var brandNote = brand === 'zamakan' ? '' :
      '<div class="card" style="background:#f8e6e9;border-color:rgba(15,191,159,.40)">' +
        '<b style="color:#6f2f42">' + esc(b.name) + ' لسه بيتجهز.</b>' +
        '<p class="small" style="margin:6px 0 0">المحتوى الشغال دلوقتي في الزمكان بس. الأقسام هتفتح هنا واحدة واحدة.</p>' +
      '</div>';

    view(
      '<div class="brands">' + tabs + '</div>' +
      '<div class="today"><b>' + esc(todayLine()) + '</b><span>' + esc(b.sub) + '</span></div>' +
      brandNote +
      '<h2 style="font-size:19px;margin:4px 0 10px">الأقسام</h2>' +
      '<div class="sec-grid">' + grid + '</div>' +
      '<p class="note-line">الأقسام اللي عليها «قريبًا» لسه بتتجهز، وهنفتحها واحدة واحدة زي ما اتفقنا.</p>'
    );

    Array.prototype.forEach.call(document.querySelectorAll('.brand-tab'), function (t) {
      t.addEventListener('click', function () {
        brand = t.getAttribute('data-brand');
        localStorage.setItem(LS_BRAND, brand);
        renderHome();
      });
    });
  }

  /* ---------------- قايمة الدروس ---------------- */
  function renderLessons() {
    setTab('#/home');
    var g = gradeById(student.grade);
    var done = 0, total = 0;
    if (g) g.lessons.forEach(function (l) { total++; if (progress[l.id] && progress[l.id].done) done++; });
    var pct = total ? Math.round(done / total * 100) : 0;
    var list = g ? g.lessons.map(function (l, i) {
      var locked = l.locked && !isUnlocked();
      return '<a class="lesson' + (locked ? ' locked' : '') + '" href="' + (locked ? '#/unlock' : '#/lesson/' + encodeURIComponent(l.id)) + '">' +
        '<span class="num">' + (locked ? '🔒' : (i + 1)) + '</span>' +
        '<span class="t"><b>' + esc(l.title) + '</b><span>' + esc(l.tag) + ' · ' + esc(l.minutes) + ' دقيقة' +
        (l.demo ? ' · محتوى تجريبي' : '') + '</span></span>' +
        (progress[l.id] && progress[l.id].done ? '<span class="pill">خلصته</span>' : '') + '</a>';
    }).join('') : '';

    view(
      '<p><a href="#/home" class="small">← الرئيسية</a></p>' +
      '<section class="hero-card"><h2>شرح</h2>' +
        '<p class="muted">' + esc(g ? g.name + ' — ' + g.subject : '') + '</p>' +
        '<div class="progressbar"><i style="width:' + pct + '%"></i></div>' +
        '<p class="small" style="color:#7a4a58;margin:6px 0 0">خلصت ' + done + ' من ' + total + ' دروس</p>' +
      '</section>' + list
    );
  }

  /* ---------------- الدرس ---------------- */
  function lessonById(id) {
    var g = gradeById(student.grade);
    var found = null;
    if (g) g.lessons.forEach(function (l) { if (l.id === id) found = l; });
    return found;
  }

  function renderLesson(id) {
    setTab('#/home');
    var lesson = lessonById(id);
    if (!lesson) { location.hash = '#/home'; return; }
    if (lesson.locked && !isUnlocked()) { location.hash = '#/unlock'; return; }

    var body = lesson.content.map(function (p) {
      if (p.indexOf('## ') === 0) return '<h3 style="font-size:17px;margin:16px 0 6px">' + esc(p.slice(3)) + '</h3>';
      return '<p style="margin:0 0 12px">' + esc(p) + '</p>';
    }).join('');

    view(
      '<p><a href="#/lessons" class="small">← رجوع للدروس</a></p>' +
      '<section class="card">' +
        '<span class="pill">' + esc(lesson.tag) + '</span>' +
        '<h2 style="margin-top:10px">' + esc(lesson.title) + '</h2>' +
        '<p class="muted">' + esc(lesson.summary) + '</p>' +
        '<hr class="sep">' + body +
        (lesson.video ? '<div class="video">' + esc(lesson.video) + '</div>' : '') +
      '</section>' +
      '<a class="btn btn-blue" href="#/quiz/' + encodeURIComponent(lesson.id) + '">اختبر نفسك على الدرس</a>'
    );
  }

  /* ---------------- اختبر نفسك ---------------- */
  function renderQuizList() {
    setTab('#/quiz');
    var g = gradeById(student.grade);
    var list = g ? g.lessons.map(function (l, i) {
      var pr = progress[l.id] || {};
      var score = pr.score != null ? pr.score + '/' + l.questions.length : '';
      var locked = l.locked && !isUnlocked();
      return '<a class="lesson' + (locked ? ' locked' : '') + '" href="' + (locked ? '#/unlock' : '#/quiz/' + encodeURIComponent(l.id)) + '">' +
        '<span class="num">' + (i + 1) + '</span>' +
        '<span class="t"><b>' + esc(l.title) + '</b><span>' + esc(l.questions.length) + ' أسئلة · ' + esc(l.tag) + '</span></span>' +
        (score ? '<span class="pill">' + esc(score) + '</span>' : '') + '</a>';
    }).join('') : '';
    view(
      '<p><a href="#/home" class="small">← الرئيسية</a></p>' +
      '<section class="hero-card"><h2>اختبر نفسك</h2>' +
        '<p class="muted">اختار درس، جاوب، واعرف نتيجتك على طول.</p></section>' + list
    );
  }

  function renderQuiz(id) {
    setTab('#/quiz');
    var lesson = lessonById(id);
    if (!lesson) { location.hash = '#/quiz'; return; }
    if (lesson.locked && !isUnlocked()) { location.hash = '#/unlock'; return; }

    var qs = lesson.questions.map(function (q, qi) {
      var opts = q.options.map(function (o, oi) {
        return '<button class="opt" type="button" data-q="' + qi + '" data-o="' + oi + '">' + esc(o) + '</button>';
      }).join('');
      return '<div class="q" data-qbox="' + qi + '">' +
        '<div class="qt">' + (qi + 1) + '. ' + esc(q.q) + '</div>' + opts +
        '<div class="explain" hidden></div></div>';
    }).join('');

    view(
      '<p><a href="#/quiz" class="small">← رجوع</a></p>' +
      '<section class="card"><span class="pill">' + esc(lesson.tag) + '</span>' +
        '<h2 style="margin-top:8px">' + esc(lesson.title) + '</h2>' +
        '<p class="muted">' + esc(lesson.questions.length) + ' أسئلة · التصحيح فوري</p></section>' +
      qs + '<div id="scoreBox"></div>'
    );

    var pr = progress[lesson.id] || { answered: {} };
    pr.answered = pr.answered || {};
    Array.prototype.forEach.call(document.querySelectorAll('.q'), function (box) {
      var qi = +box.getAttribute('data-qbox');
      var q = lesson.questions[qi];
      if (pr.answered[qi] != null) markAnswered(box, q, pr.answered[qi]);
      box.addEventListener('click', function (e) {
        var b = e.target.closest('.opt');
        if (!b || box.dataset.done === '1') return;
        var oi = +b.getAttribute('data-o');
        markAnswered(box, q, oi);
        pr.answered[qi] = oi;
        pr.done = lesson.questions.every(function (_, k) { return pr.answered[k] != null; });
        pr.score = lesson.questions.reduce(function (s, qq, k) { return s + (pr.answered[k] === qq.answer ? 1 : 0); }, 0);
        progress[lesson.id] = pr;
        write(LS_PROGRESS, progress);
        if (pr.done) {
          $('#scoreBox').innerHTML = '<div class="card" style="background:#f8e6e9;border-color:rgba(15,191,159,.40)">' +
            '<b>نتيجتك: ' + pr.score + ' من ' + lesson.questions.length + '</b>' +
            '<p class="small" style="margin:6px 0 0">' + (pr.score === lesson.questions.length ? 'ممتاز، خلصت الدرس صح.' : 'راجع الشرح وحاول تاني في اللي غلط.') + '</p></div>';
        }
      });
    });
  }

  function markAnswered(box, q, chosen) {
    box.dataset.done = '1';
    Array.prototype.forEach.call(box.querySelectorAll('.opt'), function (b) {
      var oi = +b.getAttribute('data-o');
      b.disabled = true;
      if (oi === q.answer) b.classList.add('correct');
      else if (oi === chosen) b.classList.add('wrong');
    });
    var ex = box.querySelector('.explain');
    ex.hidden = false;
    ex.textContent = (chosen === q.answer ? '✅ صح. ' : '❌ الإجابة الصح: ' + q.options[q.answer] + '. ') + (q.explain || '');
  }

  /* ---------------- دردش مع الكتاب (واجهة، الخدمة لسه) ---------------- */
  function renderAsk() {
    setTab('');
    view(
      '<p><a href="#/home" class="small">← الرئيسية</a></p>' +
      '<section class="hero-card"><h2>دردش مع الكتاب</h2>' +
        '<p class="muted">اسأل من مناهج الوزارة، والمساعد يجاوب من الكتاب.</p></section>' +
      '<div class="chat" id="chat"></div>' +
      '<div class="askbar"><input id="askInput" type="text" placeholder="اكتب سؤالك هنا…" aria-label="سؤالك">' +
        '<button class="btn btn-primary" id="askSend" style="width:auto;padding:13px 18px">اسأل</button></div>' +
      '<p class="small" style="margin-top:14px">الإجابة من محتوى المنهج، ومش بديل عن المدرس.</p>'
    );
    var chat = $('#chat');
    var log = read(LS_ASK, []);
    log.slice(-20).forEach(function (m) { addMsg(chat, m.role, m.text); });
    if (!log.length) addMsg(chat, 'note', 'القسم ده هيتفعّل قريب. لحد ساعتها اسأل مستر محمد على واتساب.');

    function send() {
      var inp = $('#askInput'), q = inp.value.trim();
      if (!q) return;
      inp.value = '';
      addMsg(chat, 'me', q); log.push({ role: 'me', text: q });
      if (!AI_ENDPOINT) {
        addMsg(chat, 'note', 'الخدمة لسه مش متوصلة، سؤالك اتسجل.');
        log.push({ role: 'note', text: 'الخدمة لسه مش متوصلة.' });
        write(LS_ASK, log); return;
      }
      addMsg(chat, 'ai', '…');
      fetch(AI_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: q, grade: student.grade }) })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          chat.lastElementChild.textContent = j.answer || 'مقدرتش ألاقي إجابة في الدرس.';
          log.push({ role: 'ai', text: j.answer || '' }); write(LS_ASK, log);
        })
        .catch(function () { chat.lastElementChild.textContent = 'حصلت مشكلة في الاتصال. جرب تاني.'; });
    }
    $('#askSend').addEventListener('click', send);
    $('#askInput').addEventListener('keydown', function (e) { if (e.key === 'Enter') send(); });
  }

  function addMsg(chat, role, text) {
    var d = document.createElement('div');
    d.className = 'msg ' + (role === 'me' ? 'me' : role === 'ai' ? 'ai' : 'note');
    d.textContent = text;
    chat.appendChild(d);
  }

  /* ---------------- المكتبة وكود التفعيل ---------------- */
  function renderLibrary() {
    setTab('');
    var unlocked = isUnlocked();
    view(
      '<p><a href="#/home" class="small">← الرئيسية</a></p>' +
      '<section class="card"><h2>المذكرات</h2>' +
        '<p class="muted">المذكرات وباكات الامتحانات بتتباع من المتجر، ولما تشتري بتاخد كود تفعيل بيفتحها هنا.</p>' +
        '<div class="row"><span>حالة الحساب</span><b>' + (unlocked ? 'مفتوح بكود' : 'مقفول') + '</b></div>' +
        '<a class="btn btn-primary" href="#/unlock" style="margin-top:14px">' + (unlocked ? 'إدخال كود تاني' : 'عندي كود تفعيل') + '</a>' +
        '<a class="btn btn-out" href="https://basata.shop" style="margin-top:10px">اشتري من المتجر</a>' +
      '</section><p class="small">الدفع في المتجر (إنستاباي أو محفظة موبايل). مفيش دفع إلكتروني جوه التطبيق.</p>'
    );
  }

  function renderUnlock() {
    setTab('');
    view(
      '<p><a href="#/home" class="small">← رجوع</a></p>' +
      '<form class="card" id="unlockForm"><h2>كود التفعيل</h2>' +
        '<p class="muted">الكود بيجيلك بعد الشراء من المتجر.</p>' +
        '<label for="code">الكود</label><input id="code" type="text" placeholder="ZM-XXXX" autocapitalize="characters">' +
        '<div class="err" id="codeErr"></div>' +
        '<button class="btn btn-primary" type="submit" style="margin-top:8px">افتح</button></form>'
    );
    $('#unlockForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var c = $('#code').value.trim().toUpperCase();
      if (DEMO_CODES.indexOf(c) === -1) { $('#codeErr').textContent = 'الكود مش صح. راجع المتجر أو كلمنا على واتساب.'; return; }
      if (unlocks.codes.indexOf(c) === -1) unlocks.codes.push(c);
      write(LS_UNLOCK, unlocks);
      location.hash = '#/home';
    });
  }

  /* ---------------- حسابي ---------------- */
  function renderProfile() {
    setTab('#/profile');
    var g = gradeById(student.grade);
    var hasName = !!(student && student.name);
    view(
      '<section class="card"><h2>حسابي</h2>' +
        '<span class="pill">نسخة تجريبية</span>' +
        '<div class="row"><span>الاسم</span><b>' + (hasName ? esc(student.name) : 'مش مسجل') + '</b></div>' +
        '<div class="row"><span>الموبايل</span><b dir="ltr">' + (student.phone ? esc(student.phone) : '—') + '</b></div>' +
        '<div class="row"><span>الصف</span><b>' + esc(g ? g.name : student.grade) + '</b></div>' +
        '<div class="row"><span>التقدم</span><b>محفوظ على الجهاز</b></div>' +
      '</section>' +
      '<div class="card" style="background:#f8e6e9;border-color:rgba(15,191,159,.40)">' +
        '<b style="color:#6f2f42">اللي في النسخة دي تجريبي</b>' +
        '<p class="small" style="margin:6px 0 0;color:#6f2f42">مفيش حساب على سيرفر، ومفيش دفع، والمساعد الذكي لسه مش شغال. اسمك (لو كتبته) وتقدمك محفوظين على الجهاز بس، ولو غيّرت الموبايل أو مسحت بيانات المتصفح هيضيعوا.</p>' +
      '</div>' +
      '<a class="btn btn-primary" href="#/start">تعديل الصف أو الاسم</a>' +
      '<button class="btn btn-out" id="logoutBtn" style="margin-top:10px;border-color:rgba(255,92,122,.6);color:#d97a8e">مسح بياناتي من الجهاز</button>' +
      '<p class="small" style="margin-top:16px">Three ⚟ Academy — إعداد أ. محمد أشرف · <a href="https://wa.me/201287479146">كلمنا على واتساب</a></p>'
    );
    $('#logoutBtn').addEventListener('click', function () {
      if (!confirm('هيتشال اسمك وتقدمك من الجهاز. متأكد؟')) return;
      localStorage.removeItem(LS_STUDENT);
      student = null;
      location.hash = '#/start';
    });
  }

  /* ---------------- router ---------------- */
  function route() {
    loadData().then(function () {
      window.scrollTo(0, 0);
      var h = location.hash || '#/start';
      if (!student && h !== '#/start') { location.hash = '#/start'; return; }
      if (h === '#/start') return renderStart();
      if (h === '#/home') return renderHome();
      if (h === '#/lessons') return renderLessons();
      if (h === '#/quiz') return renderQuizList();
      if (h.indexOf('#/quiz/') === 0) return renderQuiz(decodeURIComponent(h.slice(7)));
      if (h.indexOf('#/lesson/') === 0) return renderLesson(decodeURIComponent(h.slice(9)));
      if (h === '#/ask') return renderAsk();
      if (h === '#/library') return renderLibrary();
      if (h === '#/unlock') return renderUnlock();
      if (h === '#/profile') return renderProfile();
      renderHome();
    }).catch(function () {
      view('<div class="card"><h2>مشكلة في التحميل</h2><p class="muted">جرب تحدّث الصفحة.</p></div>');
    });
  }

  window.addEventListener('hashchange', route);
  window.addEventListener('DOMContentLoaded', route);

  /* ---------------- إشعار تحديث ---------------- */
  function checkUpdate() {
    if (!window.fetch) return;
    fetch('version.json?t=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (v) {
        if (!v || !v.versionCode || v.versionCode <= APP_VERSION) return;
        showUpdateBar(v);
      })
      .catch(function () { /* مفيش نت أو الطلب فشل: مفيش إشعار */ });
  }

  function showUpdateBar(v) {
    if (document.getElementById('updateBar')) return;
    var bar = document.createElement('div');
    bar.id = 'updateBar';
    bar.className = 'update-bar';
    bar.innerHTML = '<span>فيه نسخة جديدة (' + esc(v.versionName || '') + ')</span>' +
      '<button type="button" id="updateBtn">نزّل التحديث</button>' +
      '<button type="button" class="x" id="updateClose" aria-label="إغلاق">×</button>';
    document.body.appendChild(bar);
    document.getElementById('updateClose').addEventListener('click', function () { bar.remove(); });
    document.getElementById('updateBtn').addEventListener('click', function () {
      var btn = this;
      btn.disabled = true;
      btn.textContent = 'بيحدّث…';
      var done = function () { location.href = (v.url && v.url !== './' ? v.url : './') + '?u=' + Date.now(); };
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.getRegistrations()
          .then(function (rs) { return Promise.all(rs.map(function (r) { return r.update(); })); })
          .then(done).catch(done);
      } else { done(); }
    });
  }

  window.addEventListener('DOMContentLoaded', function () { setTimeout(checkUpdate, 1200); });


  var deferred = null;
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault(); deferred = e;
    var b = $('#installBtn'); if (b) b.hidden = false;
  });
  document.addEventListener('click', function (e) {
    if (e.target && e.target.id === 'installBtn' && deferred) {
      deferred.prompt(); deferred = null; e.target.hidden = true;
    }
  });
  window.addEventListener('appinstalled', function () { var b = $('#installBtn'); if (b) b.hidden = true; });
})();
