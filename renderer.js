/* 페이퍼모먼트 맞춤 플래너 — 페이지 렌더러 (Canvas 842 × 595 pt) */
(function (global) {
  'use strict';
  const C = global.PMConfig;

  const W = 842, H = 595, M = 44, RIGHT = W - 44, BOT = 540;
  const F = {
    serif: '"Nanum Myeongjo","Playfair Display",Georgia,serif',
    sans: '"Nanum Gothic","Poppins",-apple-system,BlinkMacSystemFont,sans-serif',
    latin: '"Playfair Display","Nanum Myeongjo",Georgia,serif',
    label: '"Poppins","Nanum Gothic",sans-serif'
  };

  /* ── 색 계산 ─────────────────────────────────────────────────── */
  function rgb(hex) {
    const h = hex.replace('#', '');
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  function mix(fg, bg, a) {
    const f = rgb(fg), b = rgb(bg);
    const r = Math.round(f[0] * a + b[0] * (1 - a));
    const g2 = Math.round(f[1] * a + b[1] * (1 - a));
    const bl = Math.round(f[2] * a + b[2] * (1 - a));
    return 'rgb(' + r + ',' + g2 + ',' + bl + ')';
  }
  function alpha(hex, a) {
    const c = rgb(hex);
    return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')';
  }

  function palette(cfg) {
    const paperOpt = C.OPTIONS.paper[cfg.paper];
    const accent = C.OPTIONS.accent[cfg.accent].hex;
    const paper = paperOpt.base;
    const ink = '#262B27';
    return {
      paper: paper,
      deep: paperOpt.deep,
      edge: paperOpt.edge,
      ink: ink,
      ink2: mix(ink, paper, 0.76),
      muted: mix(ink, paper, 0.52),
      faint: mix(ink, paper, 0.36),
      hair: mix(ink, paper, 0.19),
      hairSoft: mix(ink, paper, 0.095),
      accent: accent,
      accentSoft: mix(accent, paper, 0.14),
      accentPale: mix(accent, paper, 0.035),
      accentMid: mix(accent, paper, 0.42),
      white: '#FFFFFF',
      red: mix('#A85B4F', paper, 0.9)
    };
  }

  /* ── 그리기 도우미 ───────────────────────────────────────────── */
  function fontStr(size, font, weight) {
    return (weight || 400) + ' ' + size + 'px ' + (F[font] || F.sans);
  }
  function measure(g, s, size, font, weight, ls) {
    g.font = fontStr(size, font, weight);
    return g.measureText(s).width + (ls || 0) * Math.max(0, s.length - 1);
  }
  function txt(g, s, x, y, o) {
    o = o || {};
    if (s === undefined || s === null || s === '') return 0;
    s = String(s);
    let size = o.size || 10;
    const font = o.font || 'sans', weight = o.weight || 400, ls = o.ls || 0;
    if (o.maxWidth) {
      let w = measure(g, s, size, font, weight, ls);
      while (w > o.maxWidth && size > (o.minSize || 5)) {
        size -= 0.2;
        w = measure(g, s, size, font, weight, ls);
      }
    }
    g.font = fontStr(size, font, weight);
    g.fillStyle = o.color || '#000';
    g.textBaseline = o.baseline || 'alphabetic';
    const w = measure(g, s, size, font, weight, ls);
    let sx = x;
    if (o.align === 'center') sx = x - w / 2;
    else if (o.align === 'right') sx = x - w;
    if (ls) {
      for (let i = 0; i < s.length; i++) {
        g.fillText(s[i], sx, y);
        sx += g.measureText(s[i]).width + ls;
      }
    } else {
      g.fillText(s, sx, y);
    }
    return w;
  }
  function line(g, x1, y1, x2, y2, color, lw, dash) {
    g.save();
    g.strokeStyle = color;
    g.lineWidth = lw === undefined ? 0.6 : lw;
    if (dash) g.setLineDash(dash);
    g.beginPath();
    g.moveTo(x1, y1);
    g.lineTo(x2, y2);
    g.stroke();
    g.restore();
  }
  function rect(g, x, y, w, h, o) {
    o = o || {};
    g.save();
    if (o.radius) {
      const r = Math.min(o.radius, w / 2, h / 2);
      g.beginPath();
      g.moveTo(x + r, y);
      g.arcTo(x + w, y, x + w, y + h, r);
      g.arcTo(x + w, y + h, x, y + h, r);
      g.arcTo(x, y + h, x, y, r);
      g.arcTo(x, y, x + w, y, r);
      g.closePath();
    } else {
      g.beginPath();
      g.rect(x, y, w, h);
    }
    if (o.fill) { g.fillStyle = o.fill; g.fill(); }
    if (o.stroke) {
      g.strokeStyle = o.stroke;
      g.lineWidth = o.lw === undefined ? 0.6 : o.lw;
      if (o.dash) g.setLineDash(o.dash);
      g.stroke();
    }
    g.restore();
  }
  function circle(g, x, y, r, o) {
    o = o || {};
    g.save();
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    if (o.fill) { g.fillStyle = o.fill; g.fill(); }
    if (o.stroke) { g.strokeStyle = o.stroke; g.lineWidth = o.lw || 0.6; g.stroke(); }
    g.restore();
  }
  function hlines(g, x, y, w, h, gap, color, lw) {
    for (let yy = y; yy <= y + h + 0.01; yy += gap) line(g, x, yy, x + w, yy, color, lw || 0.5);
  }
  function dotGrid(g, x, y, w, h, gap, color, r) {
    g.save();
    g.fillStyle = color;
    for (let yy = y; yy <= y + h; yy += gap) {
      for (let xx = x; xx <= x + w; xx += gap) {
        g.beginPath();
        g.arc(xx, yy, r || 0.55, 0, Math.PI * 2);
        g.fill();
      }
    }
    g.restore();
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  /* ── 공통 프레임 ─────────────────────────────────────────────── */
  function pageBase(g, P) {
    g.fillStyle = P.paper;
    g.fillRect(0, 0, W, H);
  }

  function footer(g, P, opts, label) {
    line(g, M, 552, RIGHT, 552, P.hair, 0.6);
    txt(g, 'PAPER MOMENT', M, 568, { size: 7, font: 'label', ls: 3, color: P.faint, baseline: 'middle' });
    if (label) txt(g, label, W / 2, 568, { size: 7, font: 'label', ls: 1.5, color: P.faint, align: 'center', baseline: 'middle' });
    if (opts && opts.no) txt(g, String(opts.no).padStart(2, '0'), RIGHT, 568, { size: 8, font: 'latin', color: P.muted, align: 'right', baseline: 'middle' });
    if (opts && opts.trial) {
      txt(g, '체험판 · 2027년 1–2월', W / 2, 583, { size: 6.5, font: 'sans', ls: 0.6, color: P.faint, align: 'center', baseline: 'middle' });
    }
  }

  function indexTabs(g, P, cfg, activeMonth) {
    const tabW = 16, tabH = 30, gap = 3.5;
    const total = 12 * tabH + 11 * gap;
    let y = (H - total) / 2 + 2;
    const left = cfg.hand === 'left';
    const x = left ? 0 : W - tabW;
    for (let i = 0; i < 12; i++) {
      const active = i === activeMonth;
      g.save();
      g.beginPath();
      if (left) {
        g.moveTo(x, y);
        g.lineTo(x + tabW - 4, y);
        g.arcTo(x + tabW, y, x + tabW, y + 4, 4);
        g.lineTo(x + tabW, y + tabH - 4);
        g.arcTo(x + tabW, y + tabH, x + tabW - 4, y + tabH, 4);
        g.lineTo(x, y + tabH);
      } else {
        g.moveTo(x + tabW, y);
        g.lineTo(x + 4, y);
        g.arcTo(x, y, x, y + 4, 4);
        g.lineTo(x, y + tabH - 4);
        g.arcTo(x, y + tabH, x + 4, y + tabH, 4);
        g.lineTo(x + tabW, y + tabH);
      }
      g.closePath();
      g.fillStyle = active ? P.accent : P.deep;
      g.fill();
      g.restore();
      txt(g, String(i + 1), left ? x + tabW / 2 - 1 : x + tabW / 2 + 1, y + tabH / 2,
        { size: 7.2, font: 'sans', weight: active ? 700 : 400, color: active ? P.paper : P.muted, align: 'center', baseline: 'middle' });
      y += tabH + gap;
    }
  }

  function pageHead(g, P, kicker, title, right, sub) {
    txt(g, kicker, M, 58, { size: 7.4, font: 'label', weight: 500, ls: 3, color: P.accent });
    txt(g, title, M, 92, { size: 25, font: 'serif', color: P.ink });
    if (sub) txt(g, sub, M, 108, { size: 8, font: 'sans', color: P.muted });
    if (right) txt(g, right, RIGHT, 60, { size: 7.4, font: 'label', ls: 2.4, color: P.faint, align: 'right' });
  }

  /* ── 01 표지 ─────────────────────────────────────────────────── */
  function drawCover(g, cfg, P, page, opts) {
    pageBase(g, P);
    // 은은한 원형 포인트
    g.save();
    g.beginPath();
    g.arc(W - 40, H + 10, 165, 0, Math.PI * 2);
    g.fillStyle = alpha(C.OPTIONS.accent[cfg.accent].hex, 0.055);
    g.fill();
    g.restore();

    rect(g, 26.5, 26.5, W - 53, H - 53, { stroke: P.hair, lw: 0.8 });

    txt(g, 'PAPER MOMENT', W / 2, 88, { size: 9, font: 'label', weight: 500, ls: 6, color: P.muted, align: 'center' });
    txt(g, 'CUSTOM PLANNER', W / 2, 104, { size: 6.6, font: 'label', ls: 4, color: P.faint, align: 'center' });

    const custom = String(cfg.title || '').trim();
    if (custom) {
      txt(g, custom, W / 2, 266, { size: 42, font: 'serif', color: P.ink, align: 'center', maxWidth: 620, minSize: 20 });
      line(g, W / 2 - 18, 292, W / 2 + 18, 292, P.accent, 1.2);
      txt(g, '2027 CUSTOM PLANNER', W / 2, 318, { size: 8, font: 'label', ls: 5, color: P.accent, align: 'center' });
    } else {
      txt(g, '2027', W / 2, 280, { size: 84, font: 'latin', color: P.ink, align: 'center' });
      line(g, W / 2 - 22, 300, W / 2 + 22, 300, P.accent, 1.2);
      txt(g, 'CUSTOM PLANNER', W / 2, 326, { size: 8, font: 'label', ls: 5, color: P.accent, align: 'center' });
    }

    txt(g, '2027년 1월 — 12월', W / 2, 360, { size: 10, font: 'sans', color: P.muted, align: 'center' });
    txt(g, '매일의 기록이 한 해를 만듭니다', W / 2, 418, { size: 11.5, font: 'serif', color: P.faint, align: 'center' });

    // 하단 정보
    const spec = [
      ['구성', C.OPTIONS.edition[cfg.edition].label, 'left'],
      ['주간 양식', C.OPTIONS.weekly[cfg.weekly].label, 'center'],
      ['인덱스', cfg.hand === 'left' ? '왼손 · 왼쪽' : '오른손 · 오른쪽', 'right']
    ];
    spec.forEach(function (it, i) {
      const x = i === 0 ? M + 30 : i === 1 ? W / 2 : RIGHT - 30;
      txt(g, it[0], x, 474, { size: 6.2, font: 'label', ls: 2, color: P.faint, align: it[2] });
      txt(g, it[1], x, 490, { size: 9, font: 'sans', color: P.ink2, align: it[2] });
    });
    line(g, M + 30, 504, RIGHT - 30, 504, P.hairSoft, 0.6);
    txt(g, 'A4 가로 · 12개월 · 하이퍼링크 PDF', W / 2, 522, { size: 7.2, font: 'sans', ls: 0.6, color: P.faint, align: 'center' });

    g.fillStyle = P.accent;
    g.fillRect(0, H - 5, W, 5);
  }

  /* ── 02 연간 ─────────────────────────────────────────────────── */
  function drawYear(g, cfg, P, page, opts) {
    pageBase(g, P);
    txt(g, 'YEARLY OVERVIEW', M, 58, { size: 7.4, font: 'label', weight: 500, ls: 3, color: P.accent });
    txt(g, '2027', M - 2, 100, { size: 44, font: 'latin', color: P.ink });
    txt(g, '한 해의 흐름을 한눈에', M + 2, 120, { size: 9, font: 'sans', color: P.muted });
    txt(g, C.OPTIONS.edition[cfg.edition].label, RIGHT, 60, { size: 7.4, font: 'label', ls: 2.4, color: P.faint, align: 'right' });

    const cols = 4, gapX = 10, gapY = 10;
    const cw = (RIGHT - M - gapX * (cols - 1)) / cols;
    const ch = 118;
    const y0 = 132;

    for (let m = 0; m < 12; m++) {
      const col = m % cols, row = Math.floor(m / cols);
      const x = M + col * (cw + gapX);
      const y = y0 + row * (ch + gapY);
      const first = new Date(2027, m, 1);
      const offset = (first.getDay() - (cfg.monthStart === 'mon' ? 1 : 0) + 7) % 7;
      const dim = C.daysInMonth(2027, m);

      txt(g, String(m + 1).padStart(2, '0'), x, y + 2, { size: 7.2, font: 'latin', color: P.accent });
      txt(g, C.MONTH_KR[m], x + 17, y + 2, { size: 9.6, font: 'serif', color: P.ink });
      line(g, x, y + 7, x + cw, y + 7, P.hairSoft, 0.5);
      const wkStart = cfg.monthStart === 'mon' ? 1 : 0;
      for (let i = 0; i < 7; i++) {
        const wd = (wkStart + i) % 7;
        txt(g, C.WEEKDAY_KR[wd], x + i * (cw / 7) + cw / 14, y + 17,
          { size: 5.6, font: 'sans', color: wd === 0 ? P.red : P.faint, align: 'center' });
      }
      const cellH = 14.6;
      for (let d = 1; d <= dim; d++) {
        const idx = offset + d - 1;
        const cx = x + (idx % 7) * (cw / 7) + cw / 14;
        const cy = y + 26 + Math.floor(idx / 7) * cellH;
        const date = new Date(2027, m, d);
        const red = date.getDay() === 0 || !!C.holidayOf(date);
        txt(g, String(d), cx, cy, { size: 6.8, font: 'sans', color: red ? P.red : P.ink2, align: 'center', baseline: 'middle' });
        if (C.holidayOf(date)) circle(g, cx, cy + 5.2, 0.8, { fill: P.accentMid });
      }
      line(g, x, y + 21, x + cw, y + 21, P.hairSoft, 0.5);
    }

    // 올해의 세 가지
    const gy = 524;
    txt(g, '올해의 세 가지', M, gy, { size: 8, font: 'label', weight: 500, ls: 2, color: P.accent });
    for (let i = 0; i < 3; i++) {
      const bx = M + 108 + i * 216;
      line(g, bx, gy + 1, bx + 190, gy + 1, P.hair, 0.5);
      txt(g, String(i + 1), bx - 10, gy, { size: 7, font: 'latin', color: P.faint, baseline: 'middle' });
    }
    footer(g, P, opts);
  }

  /* ── 03 먼슬리 ───────────────────────────────────────────────── */
  function drawMonth(g, cfg, P, page, opts) {
    pageBase(g, P);
    const m = page.month;
    indexTabs(g, P, cfg, m);

    txt(g, String(m + 1).padStart(2, '0'), M - 1, 102, { size: 50, font: 'latin', color: P.accent });
    txt(g, C.MONTH_EN[m] + ' 2027', M + 68, 74, { size: 8.4, font: 'label', weight: 500, ls: 3.4, color: P.ink2 });
    txt(g, C.MONTH_KR[m] + ' · ' + C.OPTIONS.weekly[cfg.weekly].label, M + 68, 96, { size: 9.6, font: 'sans', color: P.muted });
    txt(g, 'PAPER MOMENT', RIGHT, 60, { size: 7, font: 'label', ls: 2.6, color: P.faint, align: 'right' });

    const gx = M, gy = 118, gw = 524;
    const wdStart = cfg.monthStart === 'mon' ? 1 : 0;
    const cw = gw / 7;

    // 요일 헤더
    for (let i = 0; i < 7; i++) {
      const wd = (wdStart + i) % 7;
      txt(g, C.WEEKDAY_KR[wd], gx + i * cw + cw / 2, gy + 11,
        { size: 8.2, font: 'sans', weight: wd === 0 ? 700 : 400, color: wd === 0 ? P.red : P.muted, align: 'center' });
    }
    line(g, gx, gy + 18, gx + gw, gy + 18, P.hair, 0.7);

    const first = new Date(2027, m, 1);
    const offset = (first.getDay() - wdStart + 7) % 7;
    const dim = C.daysInMonth(2027, m);
    const rows = Math.ceil((offset + dim) / 7);
    const rowH = 63;

    for (let r = 0; r <= rows; r++) {
      line(g, gx, gy + 18 + r * rowH, gx + gw, gy + 18 + r * rowH, P.hairSoft, 0.5);
    }
    for (let i = 0; i <= 7; i++) {
      line(g, gx + i * cw, gy + 18, gx + i * cw, gy + 18 + rows * rowH, P.hairSoft, 0.5);
    }

    for (let d = 1; d <= dim; d++) {
      const idx = offset + d - 1;
      const cx = gx + (idx % 7) * cw;
      const cy = gy + 18 + Math.floor(idx / 7) * rowH;
      const date = new Date(2027, m, d);
      const wd = date.getDay();
      const hol = C.holidayOf(date);
      const red = wd === 0 || !!hol;
      if (wd === 0) {
        g.save();
        g.fillStyle = P.accentPale;
        g.fillRect(cx + 0.5, cy + 0.5, cw - 1, rowH - 1);
        g.restore();
      }
      txt(g, String(d), cx + 7, cy + 18, { size: 10.4, font: 'latin', weight: 500, color: red ? P.red : P.ink });
      if (wd === 6) txt(g, 'SAT', cx + cw - 7, cy + 16, { size: 4.8, font: 'label', ls: 0.8, color: P.faint, align: 'right' });
      if (hol) {
        txt(g, hol, cx + 7, cy + 33, { size: 6.6, font: 'sans', color: P.red, maxWidth: cw - 14 });
      }
    }

    // 오른쪽 패널
    const px = 586, pw = RIGHT - px;
    line(g, px - 14, gy + 2, px - 14, BOT, P.hairSoft, 0.6);

    txt(g, '이달의 목표', px, gy + 12, { size: 8, font: 'label', weight: 500, ls: 2.2, color: P.accent });
    for (let i = 0; i < 3; i++) {
      const yy = gy + 32 + i * 24;
      rect(g, px, yy - 7, 7, 7, { stroke: P.hair, lw: 0.6 });
      line(g, px + 13, yy, px + pw, yy, P.hairSoft, 0.6);
    }

    txt(g, '기억할 날', px, gy + 128, { size: 8, font: 'label', weight: 500, ls: 2.2, color: P.accent });
    for (let i = 0; i < 4; i++) {
      const yy = gy + 148 + i * 22;
      line(g, px, yy, px + 34, yy, P.hair, 0.6);
      line(g, px + 40, yy, px + pw, yy, P.hairSoft, 0.6);
    }

    txt(g, '메모', px, gy + 246, { size: 8, font: 'label', weight: 500, ls: 2.2, color: P.accent });
    hlines(g, px, gy + 264, pw, 132, 21, P.hairSoft, 0.5);

    txt(g, '작은 기록이 모여 한 해가 됩니다.', px, 536, { size: 6.8, font: 'serif', color: P.faint });
    footer(g, P, opts, C.MONTH_EN[m]);
  }

  /* ── 04 위클리 ───────────────────────────────────────────────── */
  function weekDayHeader(g, P, days, y, colW, x0) {
    days.forEach(function (d, i) {
      const x = x0 + i * colW;
      const red = d.getDay() === 0 || !!C.holidayOf(d);
      const mono = d.getFullYear() !== 2027;
      txt(g, C.WEEKDAY_KR[d.getDay()], x + colW / 2, y, { size: 7.6, font: 'sans', weight: d.getDay() === 0 ? 700 : 400, color: d.getDay() === 0 ? P.red : P.muted, align: 'center' });
      txt(g, String(d.getDate()), x + colW / 2, y + 19, { size: 14.5, font: 'latin', weight: 500, color: red ? P.red : (mono ? P.faint : P.ink), align: 'center' });
      if (C.holidayOf(d)) txt(g, C.holidayOf(d), x + colW / 2, y + 31, { size: 5.8, font: 'sans', color: P.red, align: 'center', maxWidth: colW - 6 });
    });
  }

  function drawWeek(g, cfg, P, page, opts) {
    pageBase(g, P);
    const week = page.week, m = page.month;
    indexTabs(g, P, cfg, m);

    txt(g, 'WEEK ' + pad2(week.no), M, 58, { size: 7.4, font: 'label', weight: 500, ls: 3, color: P.accent });
    const s0 = week.start, e0 = week.end;
    txt(g, (s0.getMonth() + 1) + '. ' + s0.getDate() + '  —  ' + (e0.getMonth() + 1) + '. ' + e0.getDate(), M, 92,
      { size: 24, font: 'serif', color: P.ink });
    txt(g, C.MONTH_KR[m] + ' ' + page.weekOfMonth + '주 · ' + C.MONTH_EN[m] + ' 2027', M, 108, { size: 8, font: 'sans', color: P.muted });
    txt(g, C.OPTIONS.weekly[cfg.weekly].label, RIGHT, 60, { size: 7.4, font: 'label', ls: 2.4, color: P.faint, align: 'right' });

    const x0 = M, x1 = RIGHT, top = 126, bottom = BOT - 16;
    const days = week.days;

    if (cfg.weekly === '2x4') {
      drawWeek2x4(g, P, days, x0, top, x1 - x0, bottom - top + 8);
    } else if (cfg.weekly === 'free') {
      drawWeekFree(g, P, days, x0, top, x1 - x0, bottom - top + 8);
    } else {
      const gutter = cfg.weekly === 'time' ? 36 : 0;
      const gx0 = x0 + gutter;
      const colW = (x1 - gx0) / 7;
      weekDayHeader(g, P, days, top + 4, colW, gx0);
      line(g, gx0, top + 42, x1, top + 42, P.hair, 0.8);
      const bodyTop = top + 42;
      days.forEach(function (d, i) {
        if (d.getDay() === 0) {
          g.save();
          g.fillStyle = P.accentPale;
          g.fillRect(gx0 + i * colW + 0.3, bodyTop + 0.3, colW - 0.6, bottom - bodyTop - 0.3);
          g.restore();
        }
      });
      if (cfg.weekly === 'time') {
        const h0 = 6, h1 = 24;
        const rowH = (bottom - bodyTop - 4) / (h1 - h0);
        txt(g, '시간', x0 + 30, bodyTop - 10, { size: 6, font: 'label', ls: 1.4, color: P.faint, align: 'right' });
        for (let hr = h0; hr <= h1; hr++) {
          const yy = bodyTop + 4 + (hr - h0) * rowH;
          line(g, gx0, yy, x1, yy, P.hairSoft, hr % 2 === 0 ? 0.6 : 0.35);
          if (hr % 2 === 0) {
            txt(g, pad2(hr), x0 + 28, yy + 2.2, { size: 6.3, font: 'label', color: P.muted, align: 'right' });
          }
        }
        line(g, gx0, bodyTop, gx0, bottom, P.hair, 0.6);
        days.forEach(function (d, i) {
          if (i > 0) line(g, gx0 + i * colW, bodyTop, gx0 + i * colW, bottom, P.hairSoft, 0.5);
        });
        line(g, gx0, bottom, x1, bottom, P.hair, 0.6);
      } else {
        hlines(g, gx0, bodyTop + 10, x1 - gx0, bottom - bodyTop - 10, 13, P.hairSoft, 0.45);
        days.forEach(function (d, i) {
          if (i > 0) line(g, gx0 + i * colW, bodyTop, gx0 + i * colW, bottom, P.hair, 0.5);
        });
        line(g, gx0, bottom, x1, bottom, P.hair, 0.6);
        line(g, gx0, bodyTop, gx0, bottom, P.hair, 0.6);
      }
    }
    footer(g, P, opts, C.MONTH_EN[m]);
  }

  function drawWeek2x4(g, P, days, x0, top, width, height) {
    const gap = 8, cols = 2, rows = 4;
    const bw = (width - gap) / cols;
    const bh = (height - gap * (rows - 1)) / rows;
    const items = days.concat([null]);
    items.forEach(function (d, i) {
      const cx = x0 + (i % cols) * (bw + gap);
      const cy = top + Math.floor(i / cols) * (bh + gap);
      rect(g, cx, cy, bw, bh, { stroke: P.hair, lw: 0.6, radius: 3, fill: d && d.getDay() === 0 ? P.accentPale : null });
      if (!d) {
        txt(g, '주간 메모', cx + 10, cy + 15, { size: 7.4, font: 'label', weight: 500, ls: 1.4, color: P.muted });
        hlines(g, cx + 10, cy + 31, bw - 20, bh - 38, 12, P.hairSoft, 0.45);
      } else {
        const red = d.getDay() === 0 || !!C.holidayOf(d);
        txt(g, C.WEEKDAY_KR[d.getDay()], cx + 10, cy + 15, { size: 7, font: 'sans', color: d.getDay() === 0 ? P.red : P.muted });
        txt(g, String(d.getDate()), cx + 26, cy + 16, { size: 12, font: 'latin', color: red ? P.red : P.ink });
        if (C.holidayOf(d)) txt(g, C.holidayOf(d), cx + bw - 10, cy + 15, { size: 5.6, font: 'sans', color: P.red, align: 'right' });
        hlines(g, cx + 10, cy + 32, bw - 20, bh - 38, 12, P.hairSoft, 0.45);
      }
    });
  }

  function drawWeekFree(g, P, days, x0, top, width, height) {
    // 요일 스트립
    const cw = width / 7;
    days.forEach(function (d, i) {
      const x = x0 + i * cw;
      const red = d.getDay() === 0 || !!C.holidayOf(d);
      txt(g, C.WEEKDAY_KR[d.getDay()], x + cw / 2, top + 8, { size: 6.6, font: 'sans', color: d.getDay() === 0 ? P.red : P.muted, align: 'center' });
      txt(g, String(d.getDate()), x + cw / 2, top + 26, { size: 12, font: 'latin', color: red ? P.red : P.ink, align: 'center' });
      if (i > 0) line(g, x, top + 2, x, top + 32, P.hairSoft, 0.5);
    });
    line(g, x0, top + 38, x0 + width, top + 38, P.hair, 0.7);
    dotGrid(g, x0 + 4, top + 48, width - 8, height - 58, 12, P.hair, 0.55);
    txt(g, '자유롭게 기록하는 한 주', x0, top + 44, { size: 6.6, font: 'sans', color: P.faint });
  }

  /* ── 05 습관 트래커 ──────────────────────────────────────────── */
  function drawHabit(g, cfg, P, page, opts) {
    pageBase(g, P);
    const m = page.month;
    indexTabs(g, P, cfg, m);
    pageHead(g, P, 'HABIT TRACKER', '습관 트래커', (m + 1) + '월 · ' + C.MONTH_EN[m],
      '작게 시작해 오래 이어가는 습관');

    const x0 = M, y0 = 144, habitW = 176, days = C.daysInMonth(2027, m);
    const dw = (RIGHT - x0 - habitW) / 31;
    const rowH = 27;

    rect(g, x0 - 2, y0 - 15, RIGHT - x0 + 4, 24, { fill: P.accentPale, radius: 2 });
    txt(g, '습관 이름', x0 + 2, y0, { size: 7, font: 'label', weight: 500, ls: 1.6, color: P.muted });
    for (let d = 1; d <= days; d++) {
      const cx = x0 + habitW + (d - 0.5) * dw;
      const wd = new Date(2027, m, d).getDay();
      txt(g, String(d), cx, y0, { size: 6.2, font: 'sans', weight: wd === 0 ? 700 : 400, color: wd === 0 ? P.red : (wd === 6 ? P.faint : P.muted), align: 'center' });
    }
    const gridBottom = y0 + 22 + 12 * rowH;
    for (let d = 1; d <= days; d++) {
      if (new Date(2027, m, d).getDay() === 0) {
        const x = x0 + habitW + (d - 1) * dw;
        line(g, x, y0 + 8, x, gridBottom - 6, P.hair, 0.55);
      }
    }
    line(g, x0, y0 + 8, RIGHT, y0 + 8, P.hair, 0.7);

    for (let r = 0; r < 12; r++) {
      const y = y0 + 30 + r * rowH;
      txt(g, String(r + 1).padStart(2, '0'), x0 + 2, y + 3, { size: 6.4, font: 'latin', color: P.faint });
      line(g, x0 + 18, y, x0 + habitW - 16, y, P.hair, 0.55);
      for (let d = 1; d <= days; d++) {
        const cx = x0 + habitW + (d - 0.5) * dw;
        const wd = new Date(2027, m, d).getDay();
        circle(g, cx, y - 3, 5, { stroke: P.hair, lw: 0.65, fill: wd === 0 ? P.accentPale : null });
      }
      line(g, x0, y + rowH / 2 - 1, RIGHT, y + rowH / 2 - 1, P.hairSoft, 0.4);
    }

    const fy = y0 + 30 + 12 * rowH + 14;
    txt(g, '이번 달 실천', x0, fy, { size: 7.6, font: 'label', ls: 1.6, color: P.accent });
    line(g, x0 + 80, fy, x0 + 178, fy, P.hair, 0.6);
    txt(g, '%', x0 + 184, fy, { size: 7.6, font: 'sans', color: P.muted });
    txt(g, '가장 오래 이어간 습관', x0 + 240, fy, { size: 7.6, font: 'label', ls: 1.6, color: P.accent });
    line(g, x0 + 384, fy, x0 + 640, fy, P.hair, 0.6);
    footer(g, P, opts, C.MONTH_EN[m]);
  }

  /* ── 06 가계부 ───────────────────────────────────────────────── */
  function drawBudget(g, cfg, P, page, opts) {
    pageBase(g, P);
    const m = page.month;
    indexTabs(g, P, cfg, m);
    pageHead(g, P, 'HOUSEHOLD LEDGER', '가계부', (m + 1) + '월 · ' + C.MONTH_EN[m],
      '쓰는 돈을 알아야 남는 돈이 보입니다');

    const boxes = ['수입', '지출', '저축'];
    const bw = 146;
    boxes.forEach(function (b, i) {
      const x = M + i * (bw + 10);
      rect(g, x, 122, bw, 52, { stroke: P.hair, lw: 0.6, radius: 3, fill: i === 2 ? P.accentPale : null });
      txt(g, b, x + 11, 141, { size: 7.2, font: 'label', ls: 1.8, color: P.muted });
      txt(g, '원', x + bw - 11, 141, { size: 6.6, font: 'sans', color: P.faint, align: 'right' });
      line(g, x + 11, 162, x + bw - 11, 162, P.hairSoft, 0.6);
    });

    // 카테고리 표
    const tx = M, ty = 200, tw = 444, colx = [0, 176, 266, 356, 444];
    txt(g, '카테고리', tx, ty - 10, { size: 7.4, font: 'label', weight: 500, ls: 2, color: P.accent });
    rect(g, tx, ty, tw, 24, { fill: P.deep });
    const heads = ['항목', '예산', '실제', '차액'];
    heads.forEach(function (h, i) {
      const right = i > 0;
      txt(g, h, right ? tx + colx[i + 1] - 10 : tx + 10, ty + 16, { size: 6.8, font: 'sans', color: P.muted, align: right ? 'right' : 'left' });
    });
    const cats = ['식비', '교통', '생활', '쇼핑', '문화', '건강', '기타'];
    const rowH = 34;
    cats.forEach(function (c, i) {
      const yy = ty + 24 + i * rowH;
      txt(g, c, tx + 10, yy + 21, { size: 9, font: 'sans', color: P.ink2 });
      line(g, tx, yy + rowH, tx + tw, yy + rowH, P.hairSoft, 0.55);
    });
    const totY = ty + 24 + cats.length * rowH;
    rect(g, tx, totY, tw, 30, { fill: P.deep });
    txt(g, '합계', tx + 10, totY + 20, { size: 9, font: 'sans', weight: 700, color: P.ink });
    for (let i = 0; i < colx.length; i++) {
      if (i > 0 && i < colx.length - 1) line(g, tx + colx[i], ty, tx + colx[i], totY + 30, P.hairSoft, 0.55);
    }
    line(g, tx, ty, tx, totY + 30, P.hair, 0.6);
    line(g, tx + tw, ty, tx + tw, totY + 30, P.hair, 0.6);

    // 일별 기록
    const rx = 518, rw = RIGHT - rx;
    txt(g, '일별 기록', rx, ty - 10, { size: 7.4, font: 'label', weight: 500, ls: 2, color: P.accent });
    rect(g, rx, ty, rw, 24, { fill: P.deep });
    txt(g, '날짜', rx + 8, ty + 16, { size: 6.8, font: 'sans', color: P.muted });
    txt(g, '내용', rx + 52, ty + 16, { size: 6.8, font: 'sans', color: P.muted });
    txt(g, '금액', RIGHT - 8, ty + 16, { size: 6.8, font: 'sans', color: P.muted, align: 'right' });
    for (let i = 0; i < 9; i++) {
      const yy = ty + 24 + i * 30;
      line(g, rx, yy + 30, RIGHT, yy + 30, P.hairSoft, 0.5);
    }
    line(g, rx + 44, ty, rx + 44, ty + 24 + 9 * 30, P.hairSoft, 0.5);
    line(g, RIGHT - 66, ty, RIGHT - 66, ty + 24 + 9 * 30, P.hairSoft, 0.5);

    const my = ty + 24 + 9 * 30 + 22;
    txt(g, '이번 달 메모', rx, my, { size: 7.4, font: 'label', weight: 500, ls: 2, color: P.accent });
    hlines(g, rx, my + 14, rw, 12, 13, P.hairSoft, 0.45);
    footer(g, P, opts, C.MONTH_EN[m]);
  }

  /* ── 07 66권 통독 체크 ───────────────────────────────────────── */
  function drawReading(g, cfg, P, page, opts) {
    pageBase(g, P);
    pageHead(g, P, 'BIBLE READING', '66권 통독 체크', '개역한글 · 1,189장', '한 권을 마칠 때마다 표시해 보세요');

    const groups = C.OT_GROUPS.concat(C.NT_GROUPS);
    const cols = [
      C.OT_GROUPS.slice(0, 2), C.OT_GROUPS.slice(2, 4), C.OT_GROUPS.slice(4, 5),
      C.NT_GROUPS.slice(0, 3), C.NT_GROUPS.slice(3, 5)
    ];
    const colW = (RIGHT - M - 4 * 8) / 5;
    const rowH = 15.0;

    cols.forEach(function (gs, ci) {
      const x = M + ci * (colW + 8);
      let y = 132;
      gs.forEach(function (grp, gi) {
        const a = grp[1], b = grp[2];
        const books = C.BOOKS.slice(a, b);
        if (gi > 0) {
          y += 8;
          line(g, x, y - 2, x + colW, y - 2, P.hairSoft, 0.5);
          y += 6;
        }
        txt(g, grp[0], x, y, { size: 7, font: 'label', weight: 500, ls: 1.6, color: P.accent });
        line(g, x, y + 5, x + colW, y + 5, P.hair, 0.5);
        y += 21;
        books.forEach(function (bk) {
          rect(g, x, y - 6.5, 7, 7, { stroke: P.hair, lw: 0.55 });
          txt(g, bk.name, x + 12, y, { size: 7.6, font: 'sans', color: P.ink2, maxWidth: colW - 42, minSize: 5.6 });
          txt(g, bk.chapters, x + colW, y, { size: 5.8, font: 'sans', color: P.faint, align: 'right' });
          y += rowH;
        });
      });
    });

    line(g, M, 530, RIGHT, 530, P.hair, 0.6);
    txt(g, '읽은 장', M, 542, { size: 7.2, font: 'label', ls: 1.6, color: P.muted });
    line(g, M + 40, 542, M + 100, 542, P.hairSoft, 0.5);
    txt(g, '/ 1,189장', M + 106, 542, { size: 7.2, font: 'sans', color: P.faint });
    txt(g, '완독한 권', M + 200, 542, { size: 7.2, font: 'label', ls: 1.6, color: P.muted });
    line(g, M + 252, 542, M + 310, 542, P.hairSoft, 0.5);
    txt(g, '/ 66권', M + 316, 542, { size: 7.2, font: 'sans', color: P.faint });
    footer(g, P, opts);
  }

  /* ── 08 묵상 ─────────────────────────────────────────────────── */
  function drawMeditation(g, cfg, P, page, opts) {
    pageBase(g, P);
    pageHead(g, P, 'MEDITATION', '묵상', '2027', '말씀을 읽고, 마음에 남은 것을 적습니다');

    const x1 = M, w1 = 360, x2 = 424, w2 = RIGHT - x2;
    txt(g, '날짜', x1, 128, { size: 7, font: 'label', ls: 1.6, color: P.muted });
    line(g, x1 + 30, 128, x1 + 130, 128, P.hairSoft, 0.5);
    txt(g, '본문', x1 + 150, 128, { size: 7, font: 'label', ls: 1.6, color: P.muted });
    line(g, x1 + 180, 128, x1 + w1, 128, P.hairSoft, 0.5);

    // 오늘의 말씀
    rect(g, x1, 146, w1, 148, { stroke: P.hair, lw: 0.6, radius: 3, fill: P.accentPale });
    txt(g, '오늘의 말씀', x1 + 12, 164, { size: 7.2, font: 'label', weight: 500, ls: 2, color: P.accent });
    hlines(g, x1 + 12, 182, w1 - 24, 96, 20, P.hairSoft, 0.4);

    txt(g, '적용할 한 가지', x1, 322, { size: 7.2, font: 'label', weight: 500, ls: 2, color: P.accent });
    hlines(g, x1, 338, w1, 92, 22, P.hairSoft, 0.5);

    txt(g, '감사', x1, 456, { size: 7.2, font: 'label', weight: 500, ls: 2, color: P.accent });
    hlines(g, x1, 472, w1, 50, 22, P.hairSoft, 0.5);

    txt(g, '묵상 기록', x2, 128, { size: 7.2, font: 'label', weight: 500, ls: 2, color: P.accent });
    hlines(g, x2, 146, w2, 372, 21.5, P.hairSoft, 0.5);
    footer(g, P, opts);
  }

  /* ── 09 기도 ─────────────────────────────────────────────────── */
  function drawPrayer(g, cfg, P, page, opts) {
    pageBase(g, P);
    pageHead(g, P, 'PRAYER', '기도 노트', '2027', '기도 제목을 적고 응답을 함께 기록합니다');

    const cols = [{ x: M, w: 360 }, { x: 424, w: RIGHT - 424 }];
    cols.forEach(function (c, ci) {
      txt(g, ci === 0 ? '기도 제목' : '이어서 기도', c.x, 132, { size: 7.2, font: 'label', weight: 500, ls: 2, color: P.accent });
      txt(g, '응답', c.x + c.w, 132, { size: 6.4, font: 'sans', color: P.faint, align: 'right' });
      line(g, c.x, 139, c.x + c.w, 139, P.hair, 0.6);
      for (let i = 0; i < 11; i++) {
        const y = 166 + i * 31;
        rect(g, c.x, y - 7, 7.5, 7.5, { stroke: P.hair, lw: 0.6 });
        line(g, c.x + 14, y, c.x + c.w - 58, y, P.hairSoft, 0.55);
        line(g, c.x + c.w - 50, y, c.x + c.w, y, P.hairSoft, 0.45);
      }
    });

    line(g, M, 512, RIGHT, 512, P.hair, 0.6);
    txt(g, '응답받은 기도', M, 528, { size: 7, font: 'label', ls: 1.8, color: P.accent });
    line(g, M + 80, 528, M + 500, 528, P.hairSoft, 0.5);
    footer(g, P, opts);
  }

  /* ── 10 성경 읽기 계획 ───────────────────────────────────────── */
  function flattenChapters(nums) {
    const out = [];
    nums.forEach(function (n) {
      const b = C.BOOKS[n - 1];
      if (!b) return;
      for (let c = 1; c <= b.chapters; c++) out.push({ book: b, chapter: c });
    });
    return out;
  }
  function chapterPlan(nums, days) {
    const flat = flattenChapters(nums);
    const plan = [];
    let idx = 0;
    for (let d = 0; d < days; d++) {
      const remain = flat.length - idx;
      const take = Math.ceil(remain / (days - d));
      plan.push(flat.slice(idx, idx + take));
      idx += take;
    }
    return plan;
  }

  function drawPlan(g, cfg, P, page, opts) {
    pageBase(g, P);
    const m = page.month;
    indexTabs(g, P, cfg, m);
    const sel = cfg.bible || [];
    const flat = flattenChapters(sel);
    pageHead(g, P, 'BIBLE READING PLAN', '성경 읽기 계획', C.MONTH_EN[m] + ' 2027',
      '1월 1일부터 12월 31일까지, 선택한 본문을 매일 나눠 담았습니다');

    const plan = chapterPlan(sel, 365);
    const first = new Date(2027, m, 1);
    const offset = first.getDay();
    const dim = C.daysInMonth(2027, m);
    const x0 = M, y0 = 134, cw = (RIGHT - M) / 7, ch = 65;
    txt(g, '일', x0 + cw / 2, y0, { size: 7, font: 'sans', color: P.red, align: 'center' });
    for (let i = 1; i < 7; i++) {
      txt(g, C.WEEKDAY_KR[i], x0 + i * cw + cw / 2, y0, { size: 7, font: 'sans', color: P.muted, align: 'center' });
    }

    for (let d = 1; d <= dim; d++) {
      const idx = offset + d - 1;
      const cx = x0 + (idx % 7) * cw;
      const cy = y0 + 12 + Math.floor(idx / 7) * ch;
      const wd = new Date(2027, m, d).getDay();
      const hol = C.holidayOf(new Date(2027, m, d));
      const red = wd === 0 || !!hol;
      rect(g, cx, cy, cw, ch, { stroke: P.hairSoft, lw: 0.5, fill: wd === 0 ? P.accentPale : null });
      txt(g, String(d), cx + 6, cy + 15, { size: 8.2, font: 'latin', weight: 500, color: red ? P.red : P.ink });
      if (hol) txt(g, hol, cx + cw - 5, cy + 13, { size: 5, font: 'sans', color: P.red, align: 'right', maxWidth: cw - 26 });

      const dayIdx = dayOfYear(2027, m, d) - 1;
      const chs = plan[dayIdx] || [];
      const lines = refsByBook(chs);
      lines.slice(0, 3).forEach(function (ln, i) {
        txt(g, ln, cx + 6, cy + 29 + i * 11, { size: 6.6, font: 'sans', color: P.ink2, maxWidth: cw - 10, minSize: 4.8 });
      });
      if (lines.length > 3) txt(g, '+ ' + (lines.length - 3) + '구절', cx + 6, cy + 62, { size: 5, font: 'sans', color: P.faint });
    }
    txt(g, '총 ' + flat.length.toLocaleString('ko-KR') + '장 · 365일', RIGHT, 543, { size: 7, font: 'label', ls: 1.2, color: P.muted, align: 'right' });
    footer(g, P, opts, C.MONTH_EN[m]);
  }

  function dayOfYear(y, m, d) {
    return Math.round((new Date(y, m, d) - new Date(y, 0, 0)) / 86400000);
  }
  function refsByBook(chs) {
    const out = [];
    let cur = null;
    chs.forEach(function (c) {
      if (!cur || cur.book !== c.book) {
        cur = { book: c.book, from: c.chapter, to: c.chapter };
        out.push(cur);
      } else {
        cur.to = c.chapter;
      }
    });
    return out.map(function (r) {
      return r.book.abbr + ' ' + r.from + (r.to > r.from ? '–' + r.to : '') + '장';
    });
  }

  /* ── 11 본문 예시 ───────────────────────────────────────────── */
  const SAMPLE = ['태초에 하나님이 천지를 창조하시니라','땅이 혼돈하고 공허하며 흑암이 깊음 위에 있고 하나님의 신은 수면에 운행하시니라','하나님이 가라사대 빛이 있으라 하시매 빛이 있었고','그 빛이 하나님의 보시기에 좋았더라 하나님이 빛과 어두움을 나누사','빛을 낮이라 칭하시고 어두움을 밤이라 칭하시니라 저녁이 되며 아침이 되니 이는 첫째 날이니라','하나님이 가라사대 물 가운데 궁창이 있어 물과 물로 나뉘게 하리라 하시고','하나님이 궁창을 만드사 궁창 아래의 물과 궁창 위의 물로 나뉘게 하시매 그대로 되니라','하나님이 궁창을 하늘이라 칭하시니라 저녁이 되며 아침이 되니 이는 둘째 날이니라','하나님이 가라사대 천하의 물이 한곳으로 모이고 뭍이 드러나라 하시매 그대로 되니라','하나님이 뭍을 땅이라 칭하시고 모인 물을 바다라 칭하시니라 하나님의 보시기에 좋았더라','하나님이 가라사대 땅은 풀과 씨 맺는 채소와 각기 종류대로 씨 가진 열매 맺는 과목을 내라 하시매 그대로 되어','땅이 풀과 각기 종류대로 씨 맺는 채소와 각기 종류대로 씨 가진 열매 맺는 나무를 내니 하나님의 보시기에 좋았더라','저녁이 되며 아침이 되니 이는 세째 날이니라','하나님이 가라사대 하늘의 궁창에 광명이 있어 주야를 나뉘게 하라 또 그 광명으로 하여 징조와 사시와 일자와 연한이 이루라','또 그 광명이 하늘의 궁창에 있어 땅에 비취라 하시고 (그대로 되니라)','하나님이 두 큰 광명을 만드사 큰 광명으로 낮을 주관하게 하시고 작은 광명으로 밤을 주관하게 하시며 또 별들을 만드시고','하나님이 그것들을 하늘의 궁창에 두어 땅에 비취게 하시며','주야를 주관하게 하시며 빛과 어두움을 나뉘게 하시니라 하나님의 보시기에 좋았더라','저녁이 되며 아침이 되니 이는 네째 날이니라','하나님이 가라사대 물들은 생물로 번성케 하라 땅위 하늘의 궁창에는 새가 날으라 하시고','하나님이 큰 물고기와 물에서 번성하여 움직이는 모든 생물을 그 종류대로, 날개 있는 모든 새를 그 종류대로 창조하시니 하나님의 보시기에 좋았더라','하나님이 그들에게 복을 주어 가라사대 생육하고 번성하여 여러 바다 물에 충만하라 새들도 땅에 번성하라 하시니라','저녁이 되며 아침이 되니 이는 다섯째 날이니라','하나님이 가라사대 땅은 생물을 그 종류대로 내되 육축과 기는 것과 땅의 짐승을 종류대로 내라 하시고 (그대로 되니라)','하나님이 땅의 짐승을 그 종류대로, 육축을 그 종류대로, 땅에 기는 모든 것을 그 종류대로 만드시니 하나님의 보시기에 좋았더라','하나님이 가라사대 우리의 형상을 따라 우리의 모양대로 우리가 사람을 만들고 그로 바다의 고기와 공중의 새와 육축과 온 땅과 땅에 기는 모든 것을 다스리게 하자 하시고','하나님이 자기 형상 곧 하나님의 형상대로 사람을 창조하시되 남자와 여자를 창조하시고','하나님이 그들에게 복을 주시며 그들에게 이르시되 생육하고 번성하여 땅에 충만하라, 땅을 정복하라, 바다의 고기와 공중의 새와 땅에 움직이는 모든 생물을 다스리라 하시니라','하나님이 가라사대 내가 온 지면의 씨 맺는 모든 채소와 씨 가진 열매 맺는 모든 나무를 너희에게 주노니 너희 식물이 되리라','또 땅의 모든 짐승과 공중의 모든 새와 생명이 있어 땅에 기는 모든 것에게는 내가 모든 푸른 풀을 식물로 주노라 하시니 그대로 되니라','하나님이 그 지으신 모든 것을 보시니 보시기에 심히 좋았더라 저녁이 되며 아침이 되니 이는 여섯째 날이니라'];

  function wrap(g, text, maxW, size, font) {
    g.font = fontStr(size, font || 'serif');
    const lines = [];
    let cur = '';
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (g.measureText(cur + ch).width > maxW && cur) {
        lines.push(cur);
        cur = ch;
      } else {
        cur += ch;
      }
    }
    if (cur) lines.push(cur);
    return lines;
  }

  function drawSample(g, cfg, P, page, opts) {
    pageBase(g, P);
    pageHead(g, P, 'BIBLE TEXT · SAMPLE', '성경 본문 예시', '창세기 1장', '개역한글(1961) · 풀버전에는 선택한 권의 본문이 모두 들어갑니다');

    const colW = (RIGHT - M - 26) / 2;
    const top = 138, bottom = BOT - 6;
    const size = 8.4, lh = 13.4;
    const xOf = function (c) { return M + c * (colW + 26); };

    // 각 절의 줄 수를 먼저 계산해 두 단을 고르게 나눕니다
    const prepared = SAMPLE.map(function (v, i) {
      const no = String(i + 1);
      const indent = measure(g, no, 5.6, 'sans', 400) + 4;
      const lines = wrap(g, v, colW - indent, size, 'serif');
      return { no: no, indent: indent, lines: lines, h: lines.length * lh + 2.2 };
    });
    const total = prepared.reduce(function (a, p) { return a + p.h; }, 0);
    let acc = 0, split = prepared.length;
    for (let i = 0; i < prepared.length; i++) {
      acc += prepared[i].h;
      if (acc >= total / 2) { split = i + 1; break; }
    }

    line(g, M + colW + 13, top - 8, M + colW + 13, bottom, P.hairSoft, 0.5);

    [prepared.slice(0, split), prepared.slice(split)].forEach(function (list, c) {
      let y = top;
      list.forEach(function (p) {
        txt(g, p.no, xOf(c), y, { size: 5.6, font: 'sans', color: P.accent });
        p.lines.forEach(function (ln, li) {
          txt(g, ln, xOf(c) + p.indent, y + li * lh, { size: size, font: 'serif', color: P.ink2 });
        });
        y += p.h;
      });
    });
    footer(g, P, opts, '창세기 1장');
  }

  /* ── 12 체험판 안내 ─────────────────────────────────────────── */
  function drawBack(g, cfg, P, page, opts) {
    pageBase(g, P);
    rect(g, 26.5, 26.5, W - 53, H - 53, { stroke: P.hair, lw: 0.8 });
    txt(g, 'PAPER MOMENT', M + 8, 82, { size: 8.4, font: 'label', weight: 500, ls: 4.4, color: P.muted });
    txt(g, '체험판 안내', M + 8, 136, { size: 30, font: 'serif', color: P.ink });
    txt(g, '2027년 1월 — 2월 · ' + C.OPTIONS.edition[cfg.edition].label, M + 8, 160, { size: 10, font: 'sans', color: P.muted });

    const items = [
      ['담긴 범위', '표지, 연간, 1–2월 먼슬리와 위클리, 그리고 선택한 구성의 부가 페이지입니다.'],
      ['풀버전', '같은 옵션으로 1월부터 12월까지 12개월 전체를 제작합니다. 하이퍼링크와 선택한 성경 본문이 포함됩니다.'],
      ['주문 방법', '아래 주문 코드를 복사해 스마트스토어 주문 시 배송메모에 붙여넣어 주세요.']
    ];
    let y = 208;
    items.forEach(function (it) {
      txt(g, it[0], M + 8, y, { size: 7.4, font: 'label', weight: 500, ls: 1.8, color: P.accent });
      wrap(g, it[1], 470, 9.2, 'sans').forEach(function (ln, i) {
        txt(g, ln, M + 92, y + i * 16, { size: 9.2, font: 'sans', color: P.ink2 });
      });
      y += 58;
    });

    rect(g, M + 8, 386, 560, 62, { fill: P.deep, radius: 4, stroke: P.edge, lw: 0.6 });
    txt(g, '주문 코드', M + 22, 406, { size: 6.6, font: 'label', ls: 2, color: P.muted });
    txt(g, C.makeCode(cfg), M + 22, 428, { size: 10, font: 'sans', color: P.ink, maxWidth: 530, minSize: 6.4 });

    txt(g, 'smartstore.naver.com/papermoment', M + 8, 480, { size: 9, font: 'label', color: P.accent });
    txt(g, '문의는 스마트스토어 상품 문의로 남겨 주세요.', M + 8, 498, { size: 8, font: 'sans', color: P.muted });

    txt(g, '2027, 당신의 하루를 위해.', W - 58, 520, { size: 12, font: 'serif', color: P.ink2, align: 'right' });

    if (opts && opts.no) txt(g, String(opts.no).padStart(2, '0'), M + 8, 560, { size: 7, font: 'latin', color: P.faint });
    g.fillStyle = P.accent;
    g.fillRect(0, H - 5, W, 5);
  }

  /* ── 페이지 목록 ─────────────────────────────────────────────── */
  function buildPages(cfg, mode) {
    const weeks = C.yearWeeks(cfg.weekStart);
    const monthOfWeek = function (w) {
      if (w.start.getFullYear() < 2027) return 0;
      if (w.start.getFullYear() > 2027) return 11;
      return w.start.getMonth();
    };
    const months = mode === 'trial' ? [0, 1] : [0,1,2,3,4,5,6,7,8,9,10,11];
    const pages = [{ type: 'cover' }, { type: 'year' }];
    months.forEach(function (m) {
      pages.push({ type: 'month', month: m });
      const ws = weeks.filter(function (w) { return monthOfWeek(w) === m; });
      ws.forEach(function (w, i) {
        pages.push({ type: 'week', week: w, month: m, weekOfMonth: i + 1 });
      });
      if (cfg.edition === 'daily') {
        pages.push({ type: 'habit', month: m });
        pages.push({ type: 'budget', month: m });
      }
    });
    if (cfg.edition !== 'daily') {
      pages.push({ type: 'reading' });
      pages.push({ type: 'meditation' });
      pages.push({ type: 'prayer' });
    }
    if (cfg.edition === 'faithbible') {
      months.forEach(function (m) { pages.push({ type: 'plan', month: m }); });
      pages.push({ type: 'sample' });
    }
    pages.push({ type: 'back' });
    return pages;
  }

  function previewPages(cfg) {
    const weeks = C.yearWeeks(cfg.weekStart);
    const firstWeek = weeks[0];
    const extra = cfg.edition === 'daily' ? { type: 'habit', month: 0 }
      : cfg.edition === 'faith' ? { type: 'reading' }
        : { type: 'plan', month: 0 };
    return [
      { type: 'cover' }, { type: 'year' }, { type: 'month', month: 0 },
      { type: 'week', week: firstWeek, month: 0, weekOfMonth: 1 }, extra
    ];
  }

  function pageLabel(page) {
    switch (page.type) {
      case 'cover': return '표지';
      case 'year': return '연간';
      case 'month': return C.MONTH_KR[page.month] + ' 먼슬리';
      case 'week': return C.MONTH_KR[page.month] + ' 위클리';
      case 'habit': return '습관 트래커';
      case 'budget': return '가계부';
      case 'reading': return '통독 체크';
      case 'meditation': return '묵상';
      case 'prayer': return '기도';
      case 'plan': return '성경 읽기 계획';
      case 'sample': return '본문 예시';
      default: return '안내';
    }
  }

  function render(g, cfg, page, opts) {
    const P = palette(cfg);
    g.save();
    g.clearRect(0, 0, W, H);
    const fn = {
      cover: drawCover, year: drawYear, month: drawMonth, week: drawWeek,
      habit: drawHabit, budget: drawBudget, reading: drawReading,
      meditation: drawMeditation, prayer: drawPrayer, plan: drawPlan,
      sample: drawSample, back: drawBack
    }[page.type];
    if (fn) fn(g, cfg, P, page, opts || {});
    g.restore();
  }

  function renderPage(cfg, page, scale, opts) {
    const cv = document.createElement('canvas');
    cv.width = Math.round(W * scale);
    cv.height = Math.round(H * scale);
    const g = cv.getContext('2d');
    g.scale(scale, scale);
    render(g, cfg, page, opts);
    return cv;
  }

  global.PMRenderer = {
    W: W, H: H,
    palette: palette,
    render: render,
    renderPage: renderPage,
    buildPages: buildPages,
    previewPages: previewPages,
    pageLabel: pageLabel,
    chapterPlan: chapterPlan,
    flattenChapters: flattenChapters
  };
})(window);
