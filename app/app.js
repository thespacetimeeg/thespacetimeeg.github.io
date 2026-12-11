/* الزمكان — رفيق الطالب | v1 (هيكل) */
(function () {
  'use strict';

  var AI_ENDPOINT = ''; // لما نربط المساعد الذكي نحط رابط الخدمة هنا
  var DEMO_CODES = ['ZM-2026'];

  var LS_STUDENT = 'zmk_student_v1', LS_PROGRESS = 'zmk_progress_v1', LS_UNLOCK = 'zmk_unlock_v1';
  var DATA = null, student = null, progress = {}, unlocks = { codes: [] };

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

  /* ---------- data ---------- */
  function loadData() {
    if (DATA) return Promise.resolve(DATA);
    return fetch('data/lessons.json', { cache: 'no-cache' })
      .then(function (r) { if (!r.ok) throw new Error('data ' + r.status); return r.json(); })
      .then(function (j) { DATA = j; return j; });
  }

  function gradeById(id) {
    if (!DATA) return null;
    for (var i = 0; i < DATA.grades.length; i++) if (DATA.grades[i].id === id) return DATA.grades[i];
    return null;
  }
  function isUnlocked() { return unlocks.codes.length > 0; }

  /* ---------- shell ---------- */
  function setTab(active) {
    var bar = $('#tabbar');
    if (!student) { bar.hidden = true; return; }
    bar.hidden = false;
    Array.prototype.forEach.call(bar.querySelectorAll('button'), function (b) {
      b.classList.toggle('on', b.getAttribute('data-go') === active);
    });
  }

  function view(html) { $('#view').innerHTML = html; }

  /* ---------- views ---------- */
  function renderStart() {
    setTab('');
    var grades = DATA ? DATA.grades : [];
    var opts = grades.map(function (g) {
      return '<option value="' + esc(g.id) + '"' + (g.soon ? ' disabled' : '') + '>' +
        esc(g.name) + (g.soon ? ' — قريبًا' : '') + '</option>';
    }).join('');
    view(
      '<section class="card hero">' +
        '<h2>أهلاً بيك في الزمكان</h2>' +
        '<p class="muted">سجّل بياناتك مرة واحدة، وتابع دروسك، حل الأسئلة، وشوف نتيجتك فورًا.</p>' +
      '</section>' +
      '<form id="regForm" class="card" novalidate>' +
        '<h2>تسجيل سريع</h2>' +
        '<label for="fName">الاسم</label>' +
        '<input id="fName" type="text" autocomplete="name" placeholder="اكتب اسمك" required>' +
        '<label for="fGrade">الصف</label>' +
        '<select id="fGrade" required>' + opts + '</select>' +
        '<label for="fPhone">رقم الموبايل</label>' +
        '<input id="fPhone" type="tel" inputmode="tel" autocomplete="tel" placeholder="01xxxxxxxxx" required>' +
        '<div class="check">' +
          '<input id="fConsent" type="checkbox" required>' +
          '<label for="fConsent" style="margin:0;font-weight:600">أوافق أنا أو ولي أمري على استخدام التطبيق في الدراسة، وعلى حفظ بياناتي للمتابعة.</label>' +
        '</div>' +
        '<p class="small" style="margin-top:10px">أقل بيانات ممكنة: الاسم والصف والموبايل. مش بنطلب إيميل ولا كلمة سر.</p>' +
        '<div class="err" id="regErr"></div>' +
        '<button class="btn btn-primary" type="submit" style="margin-top:8px">يلا نبدأ</button>' +
      '</form>' +
      '<p class="small">التطبيق بيشتغل من غير تحميل من المتجر: من قايمة المتصفح اختار «إضافة إلى الشاشة الرئيسية» وهو هيفتح زي أي تطبيق.</p>'
    );

    $('#regForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var name = $('#fName').value.trim();
      var grade = $('#fGrade').value;
      var phone = $('#fPhone').value.replace(/[^\d+]/g, '');
      var consent = $('#fConsent').checked;
      var err = $('#regErr');
      if (name.length < 3) { err.textContent = 'اكتب اسمك بالكامل.'; return; }
      if (!grade) { err.textContent = 'اختار صفك.'; return; }
      if (!/^(\+?20)?01[0-9]{9}$/.test(phone)) { err.textContent = 'اكتب رقم موبايل مصري صحيح، مثال: 01012345678'; return; }
      if (!consent) { err.textContent = 'لازم توافق أنت أو ولي أمرك قبل ما نبدأ.'; return; }
      student = { name: name, grade: grade, phone: phone, at: new Date().toISOString() };
      write(LS_STUDENT, student);
      location.hash = '#/home';
    });
  }

  function renderHome() {
    setTab('#/home');
    var g = gradeById(student.grade);
    var done = 0, total = 0;
    if (g) g.lessons.forEach(function (l) {
      total++;
      if (progress[l.id] && progress[l.id].done) done++;
    });
    var pct = total ? Math.round(done / total * 100) : 0;
    var list = '';
    if (g) {
      list = g.lessons.map(function (l, i) {
        var locked = l.locked && !isUnlocked();
        return '<a class="lesson' + (locked ? ' locked' : '') + '" href="' + (locked ? '#/unlock' : '#/lesson/' + encodeURIComponent(l.id)) + '">' +
          '<span class="num">' + (locked ? '🔒' : (i + 1)) + '</span>' +
          '<span class="t"><b>' + esc(l.title) + '</b>' +
          '<span>' + esc(l.tag) + ' · ' + esc(l.minutes) + ' دقيقة' + (l.demo ? ' · محتوى تجريبي' : '') + '</span></span>' +
          (progress[l.id] && progress[l.id].done ? '<span class="badge">خلصته</span>' : '') +
        '</a>';
      }).join('');
    }
    var soon = (DATA ? DATA.grades : []).filter(function (x) { return x.soon; })
      .map(function (x) { return '<span class="chip">' + esc(x.name) + ' — قريبًا</span>'; }).join('');

    view(
      '<section class="card hero">' +
        '<h2>أهلاً يا ' + esc(student.name.split(' ')[0]) + '</h2>' +
        '<p class="muted">' + esc(g ? g.name + ' — ' + g.subject : '') + '</p>' +
        '<div class="progressbar"><i style="width:' + pct + '%"></i></div>' +
        '<p class="small" style="color:#cfe0f7;margin:6px 0 0">خلصت ' + done + ' من ' + total + ' دروس</p>' +
      '</section>' +
      '<h2 style="font-size:19px;margin:18px 0 10px">الدروس</h2>' +
      list +
      (soon ? '<p class="small" style="margin:16px 0 8px">هيفتح قريب:</p><div class="chip-row">' + soon + '</div>' : '') +
      '<a class="btn btn-out" href="#/library" style="margin-top:8px">المكتبة المدفوعة 🔒</a>'
    );
  }

  function renderLesson(id) {
    setTab('#/home');
    var g = gradeById(student.grade), lesson = null;
    if (g) g.lessons.forEach(function (l) { if (l.id === id) lesson = l; });
    if (!lesson) { location.hash = '#/home'; return; }
    if (lesson.locked && !isUnlocked()) { location.hash = '#/unlock'; return; }

    var body = lesson.content.map(function (p) {
      if (p.indexOf('## ') === 0) return '<h3 style="font-size:17px;margin:16px 0 6px">' + esc(p.slice(3)) + '</h3>';
      return '<p style="margin:0 0 12px">' + esc(p) + '</p>';
    }).join('');

    var qs = lesson.questions.map(function (q, qi) {
      var opts = q.options.map(function (o, oi) {
        return '<button class="opt" type="button" data-q="' + qi + '" data-o="' + oi + '">' + esc(o) + '</button>';
      }).join('');
      return '<div class="q" data-qbox="' + qi + '">' +
        '<div class="qt">' + (qi + 1) + '. ' + esc(q.q) + '</div>' + opts +
        '<div class="explain" hidden></div></div>';
    }).join('');

    view(
      '<p><a href="#/home" class="small">← رجوع للدروس</a></p>' +
      '<section class="card">' +
        '<span class="badge">' + esc(lesson.tag) + '</span>' +
        '<h2 style="margin-top:10px">' + esc(lesson.title) + '</h2>' +
        '<p class="muted">' + esc(lesson.summary) + '</p>' +
        '<hr class="sep">' + body +
        (lesson.video ? '<div class="video">' + esc(lesson.video) + '</div>' : '') +
      '</section>' +
      '<h2 style="font-size:19px;margin:18px 0 10px">أسئلة على الدرس</h2>' +
      qs +
      '<a class="btn btn-blue" href="#/ask" style="margin-top:6px">في حاجة مش فاهمها؟ اسأل المساعد</a>'
    );

    var answered = (progress[lesson.id] && progress[lesson.id].answered) || {};
    Array.prototype.forEach.call(document.querySelectorAll('.q'), function (box) {
      var qi = +box.getAttribute('data-qbox');
      var q = lesson.questions[qi];
      if (answered[qi] != null) markAnswered(box, q, answered[qi], true);
      box.addEventListener('click', function (e) {
        var b = e.target.closest('.opt');
        if (!b || box.dataset.done === '1') return;
        var oi = +b.getAttribute('data-o');
        markAnswered(box, q, oi, false);
        var pr = progress[lesson.id] || { answered: {} };
        pr.answered = pr.answered || {};
        pr.answered[qi] = oi;
        pr.done = lesson.questions.every(function (_, k) { return pr.answered[k] != null; });
        pr.score = lesson.questions.reduce(function (s, qq, k) { return s + (pr.answered[k] === qq.answer ? 1 : 0); }, 0);
        progress[lesson.id] = pr;
        write(LS_PROGRESS, progress);
      });
    });
  }

  function markAnswered(box, q, chosen, replay) {
    box.dataset.done = '1';
    var btns = box.querySelectorAll('.opt');
    Array.prototype.forEach.call(btns, function (b) {
      var oi = +b.getAttribute('data-o');
      b.disabled = true;
      if (oi === q.answer) b.classList.add('correct');
      else if (oi === chosen) b.classList.add('wrong');
    });
    var ex = box.querySelector('.explain');
    ex.hidden = false;
    ex.textContent = (chosen === q.answer ? '✅ صح. ' : '❌ الإجابة الصح: ' + q.options[q.answer] + '. ') + (q.explain || '');
  }

  function renderAsk() {
    setTab('#/ask');
    view(
      '<section class="card hero">' +
        '<h2>اسأل في الدرس</h2>' +
        '<p class="muted">اكتب سؤالك بالعامية أو بالفصحى، والمساعد يجاوب من الكتاب.</p>' +
      '</section>' +
      '<div class="chat" id="chat"></div>' +
      '<div class="askbar">' +
        '<input id="askInput" type="text" placeholder="اكتب سؤالك هنا…" aria-label="سؤالك">' +
        '<button class="btn btn-primary" id="askSend" style="width:auto;padding:13px 18px">اسأل</button>' +
      '</div>' +
      '<p class="small" style="margin-top:14px">الإجابة من محتوى المنهج، ومش بديل عن المدرس. لو السؤال مش في الدرس، المساعد بيقولك.</p>'
    );

    var chat = $('#chat');
    var log = read('zmk_ask_log', []);
    log.slice(-20).forEach(function (m) { addMsg(chat, m.role, m.text); });
    if (!log.length) addMsg(chat, 'note', 'المساعد الذكي هيتفعّل بعد ربط الخدمة. لحد ساعتها اسأل مستر محمد على واتساب.');

    function send() {
      var inp = $('#askInput');
      var q = inp.value.trim();
      if (!q) return;
      inp.value = '';
      addMsg(chat, 'me', q);
      log.push({ role: 'me', text: q });
      if (!AI_ENDPOINT) {
        addMsg(chat, 'note', 'الخدمة لسه مش متوصلة، سؤالك اتسجل وهيرجعلك عليه.');
        log.push({ role: 'note', text: 'الخدمة لسه مش متوصلة.' });
        write('zmk_ask_log', log);
        return;
      }
      addMsg(chat, 'ai', '…');
      fetch(AI_ENDPOINT, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: q, grade: student.grade })
      }).then(function (r) { return r.json(); })
        .then(function (j) {
          chat.lastElementChild.textContent = j.answer || 'مقدرتش ألاقي إجابة في الدرس.';
          log.push({ role: 'ai', text: j.answer || '' });
          write('zmk_ask_log', log);
        })
        .catch(function () {
          chat.lastElementChild.textContent = 'حصلت مشكلة في الاتصال. جرب تاني.';
        });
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

  function renderLibrary() {
    setTab('#/home');
    var unlocked = isUnlocked();
    view(
      '<p><a href="#/home" class="small">← رجوع</a></p>' +
      '<section class="card">' +
        '<h2>المكتبة المدفوعة</h2>' +
        '<p class="muted">المذكرات وباكات الامتحانات بتتباع من المتجر، ولما تشتري بتاخد كود تفعيل بيفتحها هنا.</p>' +
        '<div class="row"><span>حالة الحساب</span><b>' + (unlocked ? 'مفتوح بكود' : 'مقفول') + '</b></div>' +
        '<a class="btn btn-primary" href="#/unlock" style="margin-top:14px">' + (unlocked ? 'إدخال كود تاني' : 'عندي كود تفعيل') + '</a>' +
        '<a class="btn btn-out" href="https://basata.shop" style="margin-top:10px">اشتري من المتجر</a>' +
      '</section>' +
      '<p class="small">الدفع بيتم في المتجر (إنستاباي أو محفظة موبايل). مفيش أي دفع إلكتروني جوه التطبيق.</p>'
    );
  }

  function renderUnlock() {
    setTab('#/home');
    view(
      '<p><a href="#/home" class="small">← رجوع</a></p>' +
      '<form class="card" id="unlockForm">' +
        '<h2>كود التفعيل</h2>' +
        '<p class="muted">الكود بيجيلك بعد الشراء من المتجر.</p>' +
        '<label for="code">الكود</label>' +
        '<input id="code" type="text" placeholder="ZM-XXXX" autocapitalize="characters">' +
        '<div class="err" id="codeErr"></div>' +
        '<button class="btn btn-primary" type="submit" style="margin-top:8px">افتح</button>' +
      '</form>'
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

  function renderProfile() {
    setTab('#/profile');
    var g = gradeById(student.grade);
    view(
      '<section class="card">' +
        '<h2>حسابي</h2>' +
        '<div class="row"><span>الاسم</span><b>' + esc(student.name) + '</b></div>' +
        '<div class="row"><span>الصف</span><b>' + esc(g ? g.name : student.grade) + '</b></div>' +
        '<div class="row"><span>الموبايل</span><b dir="ltr">' + esc(student.phone) + '</b></div>' +
        '<div class="row"><span>المكتبة</span><b>' + (isUnlocked() ? 'مفتوحة' : 'مقفولة') + '</b></div>' +
      '</section>' +
      '<button class="btn btn-out" id="editBtn">تعديل بياناتي</button>' +
      '<button class="btn btn-out" id="logoutBtn" style="margin-top:10px;border-color:#c0392b;color:#c0392b">تسجيل الخروج</button>' +
      '<p class="small" style="margin-top:16px">بياناتك محفوظة على جهازك بس في النسخة دي. لما نربط الحساب بالسيرفر هنقولك قبل ما نرفع أي حاجة.</p>' +
      '<p class="small">الزمكان — إعداد أ. محمد أشرف · <a href="https://wa.me/201287479146">كلمنا على واتساب</a></p>'
    );
    $('#editBtn').addEventListener('click', function () { location.hash = '#/start'; });
    $('#logoutBtn').addEventListener('click', function () {
      if (!confirm('متأكد إنك عايز تسجل خروج؟ بياناتك هتتشال من الجهاز.')) return;
      localStorage.removeItem(LS_STUDENT);
      student = null;
      location.hash = '#/start';
    });
  }

  /* ---------- router ---------- */
  function route() {
    loadData().then(function () {
      window.scrollTo(0, 0);
      var h = location.hash || '#/start';
      if (!student && h !== '#/start') { location.hash = '#/start'; return; }
      if (student && h === '#/start' && !/edit/.test(location.search)) { location.hash = '#/home'; return; }
      if (h === '#/start') return renderStart();
      if (h === '#/home') return renderHome();
      if (h === '#/ask') return renderAsk();
      if (h === '#/library') return renderLibrary();
      if (h === '#/unlock') return renderUnlock();
      if (h === '#/profile') return renderProfile();
      if (h.indexOf('#/lesson/') === 0) return renderLesson(decodeURIComponent(h.slice(9)));
      renderHome();
    }).catch(function (e) {
      view('<div class="card"><h2>مشكلة في التحميل</h2><p class="muted">جرب تحدّث الصفحة.</p></div>');
    });
  }

  window.addEventListener('hashchange', route);
  window.addEventListener('DOMContentLoaded', function () {
    route();
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    }
  });
  if (document.readyState !== 'loading') { /* already parsed */ }

  /* ---------- install ---------- */
  var deferred = null;
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault(); deferred = e;
    var b = $('#installBtn'); if (b) b.hidden = false;
  });
  document.addEventListener('click', function (e) {
    if (e.target && e.target.id === 'installBtn' && deferred) {
      deferred.prompt();
      deferred = null;
      e.target.hidden = true;
    }
  });
  window.addEventListener('appinstalled', function () { var b = $('#installBtn'); if (b) b.hidden = true; });
})();
