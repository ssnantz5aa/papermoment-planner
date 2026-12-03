/* 페이퍼모먼트 맞춤 플래너 — 화면 동작 */
(function () {
  'use strict';
  const C = window.PMConfig;
  const R = window.PMRenderer;
  const STORE_URL = 'https://smartstore.naver.com/papermoment/products/13919214399';

  const $ = function (sel, root) { return (root || document).querySelector(sel); };
  const $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  const form = $('#config');
  const previewCanvas = $('#preview-canvas');
  const caption = $('#preview-caption');
  const codeEl = $('#order-code');
  const dlBtn = $('#download-pdf');
  const dlStatus = $('#download-status');
  const dlSub = $('.dl-sub');
  const biblePanel = $('#bible-panel');
  const bibleCount = $('#bible-count');
  const titleInput = $('#coverTitle');
  const titleCount = $('#title-count');
  const extraTab = $('#tab-extra');

  let cfg = C.defaultConfig();
  let activeTab = 'cover';
  let busy = false;

  /* ── 성경 칩 만들기 ─────────────────────────────────────────── */
  function buildBibleChips() {
    ['ot', 'nt'].forEach(function (t) {
      const host = $('.bible-chips[data-testament="' + t + '"]');
      C.BOOKS.filter(function (b) { return b.testament === t; }).forEach(function (b) {
        const label = document.createElement('label');
        label.className = 'chip';
        label.title = b.name + ' · ' + b.chapters + '장';
        label.innerHTML = '<input type="checkbox" value="' + b.no + '" checked><span>' + b.name + '</span>';
        host.appendChild(label);
      });
    });
  }

  function setBibleSelection(nums) {
    const set = {};
    (nums || []).forEach(function (n) { set[n] = true; });
    $$('.chip input').forEach(function (i) { i.checked = !!set[Number(i.value)]; });
  }

  function selectedBooks() {
    return $$('.chip input:checked').map(function (i) { return Number(i.value); }).sort(function (a, b) { return a - b; });
  }

  function updateBibleCount() {
    bibleCount.textContent = '66권 중 ' + selectedBooks().length + '권';
  }

  /* ── 폼 → 설정 ──────────────────────────────────────────────── */
  function readForm() {
    const fd = new FormData(form);
    cfg.edition = fd.get('edition') || cfg.edition;
    cfg.monthStart = fd.get('monthStart') || cfg.monthStart;
    cfg.weekStart = fd.get('weekStart') || cfg.weekStart;
    cfg.weekly = fd.get('weekly') || cfg.weekly;
    cfg.hand = fd.get('hand') || cfg.hand;
    cfg.paper = fd.get('paper') || cfg.paper;
    cfg.accent = fd.get('accent') || cfg.accent;
    cfg.title = titleInput.value;
    cfg.bible = selectedBooks();
    if (!cfg.bible.length) cfg.bible = [1];
  }

  function applyConfig(c) {
    cfg = Object.assign(C.defaultConfig(), c);
    $$('input[name="edition"]').forEach(function (i) { i.checked = i.value === cfg.edition; });
    $$('input[name="monthStart"]').forEach(function (i) { i.checked = i.value === cfg.monthStart; });
    $$('input[name="weekStart"]').forEach(function (i) { i.checked = i.value === cfg.weekStart; });
    $$('input[name="weekly"]').forEach(function (i) { i.checked = i.value === cfg.weekly; });
    $$('input[name="hand"]').forEach(function (i) { i.checked = i.value === cfg.hand; });
    $$('input[name="paper"]').forEach(function (i) { i.checked = i.value === cfg.paper; });
    $$('input[name="accent"]').forEach(function (i) { i.checked = i.value === cfg.accent; });
    titleInput.value = cfg.title || '';
    setBibleSelection(cfg.bible);
    titleCount.textContent = (cfg.title || '').length + ' / 20';
    updateBiblePanel();
  }

  function updateBiblePanel() {
    biblePanel.hidden = cfg.edition !== 'faithbible';
    updateBibleCount();
    const label = cfg.edition === 'daily' ? '습관·가계부' : cfg.edition === 'faith' ? '통독·묵상' : '통독·본문';
    extraTab.textContent = label;
  }

  /* ── 그리기 ─────────────────────────────────────────────────── */
  function paint(canvas, page, scale, opts) {
    canvas.width = Math.round(R.W * scale);
    canvas.height = Math.round(R.H * scale);
    const g = canvas.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.scale(scale, scale);
    R.render(g, cfg, page, opts || {});
  }

  function currentPreviewPage() {
    const pages = R.previewPages(cfg);
    const idx = { cover: 0, year: 1, month: 2, week: 3, extra: 4 }[activeTab] || 0;
    return pages[idx] || pages[0];
  }

  let rafPending = false;
  function refresh() {
    if (rafPending) return;
    rafPending = true;
    requestAnimationFrame(function () {
      rafPending = false;
      readForm();
      updateBiblePanel();
      const page = currentPreviewPage();
      paint(previewCanvas, page, 2, {});
      caption.innerHTML = '<b>' + R.pageLabel(page) + '</b> · 실물 A4 가로 · 화면의 색은 실제 인쇄와 조금 다를 수 있어요.';
      const code = C.makeCode(cfg);
      codeEl.textContent = code;
      const count = R.buildPages(cfg, 'trial').length;
      dlSub.textContent = '2027년 1–2월 · 약 ' + count + '쪽';
      try { localStorage.setItem('pm-planner', JSON.stringify(cfg)); } catch (e) { /* noop */ }
    });
  }

  /* ── PDF 만들기 ─────────────────────────────────────────────── */
  function tick() {
    return new Promise(function (r) { setTimeout(r, 16); });
  }

  function dataUrlToBytes(dataUrl) {
    return fetch(dataUrl).then(function (r) { return r.arrayBuffer(); });
  }

  async function downloadPdf() {
    if (busy) return;
    readForm();
    if (cfg.edition === 'faithbible' && selectedBooks().length === 0) {
      showToast('성경을 한 권 이상 선택해 주세요.');
      return;
    }
    busy = true;
    dlBtn.classList.add('is-busy');
    dlBtn.disabled = true;
    dlStatus.classList.remove('error');
    const label = $('.dl-label');
    const old = label.textContent;
    const pages = R.buildPages(cfg, 'trial');

    try {
      const PDFDocument = window.PDFLib.PDFDocument;
      const doc = await PDFDocument.create();
      doc.setTitle('페이퍼모먼트 맞춤 플래너 2027 — 체험판');
      doc.setAuthor('Paper Moment');
      doc.setSubject(C.makeCode(cfg));
      doc.setCreator('Paper Moment Custom Planner');

      for (let i = 0; i < pages.length; i++) {
        label.textContent = '만드는 중… ' + (i + 1) + ' / ' + pages.length;
        await tick();
        const cv = R.renderPage(cfg, pages[i], 2.2, { no: i + 1, trial: true });
        const buf = await dataUrlToBytes(cv.toDataURL('image/jpeg', 0.9));
        const img = await doc.embedJpg(buf);
        const p = doc.addPage([R.W, R.H]);
        p.drawImage(img, { x: 0, y: 0, width: R.W, height: R.H });
      }

      label.textContent = '파일 마무리 중…';
      await tick();
      const bytes = await doc.save();
      const blob = new Blob([bytes], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = '페이퍼모먼트_2027_맞춤플래너_체험판.pdf';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 4000);

      dlStatus.textContent = '체험판 PDF를 내려받았어요 · ' + pages.length + '쪽';
    } catch (err) {
      console.error(err);
      dlStatus.classList.add('error');
      dlStatus.textContent = 'PDF를 만들지 못했어요. 잠시 후 다시 시도해 주세요.';
    } finally {
      label.textContent = old;
      dlBtn.classList.remove('is-busy');
      dlBtn.disabled = false;
      busy = false;
    }
  }

  /* ── 복사 · 알림 ────────────────────────────────────────────── */
  let toastTimer = null;
  function showToast(msg) {
    let el = $('.toast');
    if (!el) {
      el = document.createElement('div');
      el.className = 'toast';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    requestAnimationFrame(function () { el.classList.add('show'); });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2200);
  }

  function legacyCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-1000px';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    ta.remove();
    return ok;
  }

  async function copyCode() {
    const text = codeEl.textContent;
    let ok = false;
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch (e) {
      ok = legacyCopy(text);
    }
    if (ok) {
      const btn = $('#copy-code');
      btn.textContent = '복사됨';
      btn.classList.add('done');
      showToast('주문 코드를 복사했어요.');
      setTimeout(function () {
        btn.textContent = '복사';
        btn.classList.remove('done');
      }, 1800);
    } else {
      showToast('복사가 되지 않아요. 코드를 길게 눌러 선택해 주세요.');
    }
  }

  /* ── 이벤트 ─────────────────────────────────────────────────── */
  form.addEventListener('input', function (e) {
    if (e.target === titleInput) {
      titleCount.textContent = titleInput.value.length + ' / 20';
    }
    refresh();
  });
  form.addEventListener('change', refresh);

  $$('.tab').forEach(function (tab) {
    tab.addEventListener('click', function () {
      activeTab = tab.dataset.tab;
      $$('.tab').forEach(function (t) {
        const on = t === tab;
        t.classList.toggle('is-active', on);
        t.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      refresh();
    });
  });

  $$('.chip input').forEach(function (input) {
    input.addEventListener('change', function () {
      if (selectedBooks().length === 0) {
        input.checked = true;
        showToast('성경을 한 권 이상 선택해 주세요.');
        return;
      }
      refresh();
    });
  });

  $$('[data-bible-set]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      const mode = btn.dataset.bibleSet;
      $$('.chip input').forEach(function (i) {
        const b = C.BOOKS[Number(i.value) - 1];
        if (mode === 'all') i.checked = true;
        else if (mode === 'none') i.checked = false;
        else if (mode === 'ot') i.checked = b.testament === 'ot';
        else if (mode === 'nt') i.checked = b.testament === 'nt';
      });
      if (selectedBooks().length === 0) {
        $$('.chip input')[0].checked = true;
        showToast('한 권 이상 선택되어야 해요.');
      }
      refresh();
    });
  });

  dlBtn.addEventListener('click', downloadPdf);
  $('#copy-code').addEventListener('click', copyCode);

  $('#restore-btn').addEventListener('click', function () {
    const input = $('#restore-input');
    const msg = $('#restore-msg');
    const parsed = C.parseCode(input.value);
    msg.classList.remove('error');
    if (!parsed) {
      msg.classList.add('error');
      msg.textContent = '코드를 확인해 주세요. PM27- 으로 시작하는 주문 코드를 붙여넣어 주세요.';
      input.classList.add('shake');
      setTimeout(function () { input.classList.remove('shake'); }, 400);
      return;
    }
    applyConfig(parsed);
    refresh();
    msg.textContent = '불러왔어요 · ' + C.editionLabel(cfg) + ' · ' + C.OPTIONS.weekly[cfg.weekly].label;
    showToast('주문 코드로 옵션을 불러왔어요.');
    document.getElementById('studio').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  $('#restore-input').addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { e.preventDefault(); $('#restore-btn').click(); }
  });

  /* ── 시작 ───────────────────────────────────────────────────── */
  function paintHero() {
    // 히어로 목업
    paint($('#hero-back'), { type: 'week', week: C.yearWeeks('sun').filter(function (w) { return w.days[3].getMonth() === 0; })[0], month: 0, weekOfMonth: 1 }, 1.55, {});
    paint($('#hero-front'), { type: 'cover' }, 1.55, {});
  }

  function drawAll() {
    refresh();
    paintHero();
  }

  async function init() {
    $('#store-link').href = STORE_URL;
    buildBibleChips();
    try {
      const saved = localStorage.getItem('pm-planner');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.edition) cfg = Object.assign(C.defaultConfig(), parsed);
      }
    } catch (e) { /* noop */ }

    applyConfig(cfg);

    // 폰트가 늦게 오거나 응답이 멈춰도 화면이 비어 있지 않도록 2.5초까지만 기다립니다.
    const fontLoad = Promise.all([
      document.fonts.load('400 20px "Nanum Myeongjo"'),
      document.fonts.load('400 20px "Nanum Gothic"'),
      document.fonts.load('700 20px "Nanum Gothic"'),
      document.fonts.load('400 20px "Playfair Display"'),
      document.fonts.load('400 12px "Poppins"'),
      document.fonts.load('500 12px "Poppins"')
    ]).then(function () { return document.fonts.ready; }).catch(function () { /* noop */ });

    await Promise.race([
      fontLoad,
      new Promise(function (resolve) { setTimeout(resolve, 2500); })
    ]);

    drawAll();

    // 폰트가 나중에 도착하면 한 번 더 그려서 글꼴까지 정확하게 보여 줍니다.
    let redrawn = false;
    fontLoad.then(function () {
      if (redrawn) return;
      redrawn = true;
      drawAll();
    });
  }

  init();
})();
