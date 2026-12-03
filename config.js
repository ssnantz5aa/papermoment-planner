/* 페이퍼모먼트 맞춤 플래너 — 옵션 정의 · 주문 코드 · 달력 데이터 */
(function (global) {
  'use strict';

  /* ── 성경 66권 (대한성서공회 개역한글 표준 권명 · 장 수) ───────────── */
  const BOOKS = [
    ['창세기', '창', 50], ['출애굽기', '출', 40], ['레위기', '레', 27], ['민수기', '민', 36],
    ['신명기', '신', 34], ['여호수아', '수', 24], ['사사기', '삿', 21], ['룻기', '룻', 4],
    ['사무엘상', '삼상', 31], ['사무엘하', '삼하', 24], ['열왕기상', '왕상', 22], ['열왕기하', '왕하', 25],
    ['역대상', '대상', 29], ['역대하', '대하', 36], ['에스라', '스', 10], ['느헤미야', '느', 13],
    ['에스더', '에', 10], ['욥기', '욥', 42], ['시편', '시', 150], ['잠언', '잠', 31],
    ['전도서', '전', 12], ['아가', '아', 8], ['이사야', '사', 66], ['예레미야', '렘', 52],
    ['예레미야애가', '애', 5], ['에스겔', '겔', 48], ['다니엘', '단', 12], ['호세아', '호', 14],
    ['요엘', '욜', 3], ['아모스', '암', 9], ['오바댜', '옵', 1], ['요나', '욘', 4],
    ['미가', '미', 7], ['나훔', '나', 3], ['하박국', '합', 3], ['스바냐', '습', 3],
    ['학개', '학', 2], ['스가랴', '슥', 14], ['말라기', '말', 4],
    ['마태복음', '마', 28], ['마가복음', '막', 16], ['누가복음', '눅', 24], ['요한복음', '요', 21],
    ['사도행전', '행', 28], ['로마서', '롬', 16], ['고린도전서', '고전', 16], ['고린도후서', '고후', 13],
    ['갈라디아서', '갈', 6], ['에베소서', '엡', 6], ['빌립보서', '빌', 4], ['골로새서', '골', 4],
    ['데살로니가전서', '살전', 5], ['데살로니가후서', '살후', 3], ['디모데전서', '딤전', 6],
    ['디모데후서', '딤후', 4], ['디도서', '딛', 3], ['빌레몬서', '몬', 1], ['히브리서', '히', 13],
    ['야고보서', '약', 5], ['베드로전서', '벧전', 5], ['베드로후서', '벧후', 3], ['요한1서', '요1', 5],
    ['요한2서', '요2', 1], ['요한3서', '요3', 1], ['유다서', '유', 1], ['요한계시록', '계', 22]
  ].map(function (b, i) {
    return { no: i + 1, name: b[0], abbr: b[1], chapters: b[2], testament: i < 39 ? 'ot' : 'nt' };
  });

  const OT_GROUPS = [
    ['율법서', 0, 5], ['역사서', 5, 17], ['시가서', 17, 22], ['대선지서', 22, 27], ['소선지서', 27, 39]
  ];
  const NT_GROUPS = [
    ['복음서', 39, 43], ['역사서', 43, 44], ['바울서신', 44, 57], ['일반서신', 57, 65], ['예언서', 65, 66]
  ];

  /* ── 2027 공휴일 (우주항공청 2027년 월력요항) ────────────────────── */
  const HOLIDAYS = {
    '2027-01-01': '신정',
    '2027-02-06': '설 연휴', '2027-02-07': '설날', '2027-02-08': '설 연휴', '2027-02-09': '대체휴일',
    '2027-03-01': '삼일절',
    '2027-05-01': '노동절', '2027-05-03': '대체휴일', '2027-05-05': '어린이날', '2027-05-13': '부처님오신날',
    '2027-06-06': '현충일',
    '2027-07-17': '제헌절', '2027-07-19': '대체휴일',
    '2027-08-15': '광복절', '2027-08-16': '대체휴일',
    '2027-09-14': '추석 연휴', '2027-09-15': '추석', '2027-09-16': '추석 연휴',
    '2027-10-03': '개천절', '2027-10-04': '대체휴일', '2027-10-09': '한글날', '2027-10-11': '대체휴일',
    '2027-12-25': '성탄절', '2027-12-27': '대체휴일'
  };

  const WEEKDAY_KR = ['일', '월', '화', '수', '목', '금', '토'];
  const WEEKDAY_EN = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
  const MONTH_KR = ['1월', '2월', '3월', '4월', '5월', '6월', '7월', '8월', '9월', '10월', '11월', '12월'];
  const MONTH_EN = ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST',
    'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'];

  const OPTIONS = {
    edition: {
      daily: { label: '일상 플래너', code: 'DAILY' },
      faith: { label: '신앙 플래너', code: 'FAITH' },
      faithbible: { label: '신앙 플래너 + 성경', code: 'FAITHBIBLE' }
    },
    weekly: {
      time: { label: '세로 타임라인', code: 'TIME' },
      grid: { label: '가로 모눈', code: 'GRID' },
      '2x4': { label: '2×4형', code: '2X4' },
      free: { label: '자유형', code: 'FREE' }
    },
    paper: {
      white: { label: '화이트', code: 'WHITE', base: '#FCFCFA', deep: '#F1F1EC', edge: '#E7E7E0' },
      ivory: { label: '웜아이보리', code: 'IVORY', base: '#FBF6EC', deep: '#F1E8D8', edge: '#E6DAC4' },
      sage: { label: '세이지그레이', code: 'SAGE', base: '#EDF0EA', deep: '#DFE5DA', edge: '#D2DACF' }
    },
    accent: {
      charcoal: { label: '차콜', code: 'CHARCOAL', hex: '#2E332F' },
      sage: { label: '세이지', code: 'SAGE', hex: '#4F6D5D' },
      rose: { label: '로즈', code: 'ROSE', hex: '#B07A70' },
      navy: { label: '네이비', code: 'NAVY', hex: '#2B3A4D' },
      lavender: { label: '라벤더', code: 'LAVENDER', hex: '#81779E' }
    }
  };

  const YEAR = 2027;

  function defaultConfig() {
    return {
      edition: 'daily',
      monthStart: 'sun',
      weekStart: 'sun',
      weekly: 'time',
      hand: 'right',
      paper: 'white',
      accent: 'charcoal',
      title: '',
      bible: BOOKS.map(function (b) { return b.no; })
    };
  }

  /* ── 날짜 도우미 ──────────────────────────────────────────────── */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function dkey(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function addDays(d, n) { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() + n); return x; }
  function daysInMonth(y, m) { return new Date(y, m + 1, 0).getDate(); }
  function weekdayIndex(d) { return d.getDay(); }
  /** weekStart: 'sun' | 'mon' → 해당 주의 시작일 */
  function startOfWeek(d, weekStart) {
    const ws = weekStart === 'mon' ? 1 : 0;
    const diff = (d.getDay() - ws + 7) % 7;
    return addDays(d, -diff);
  }
  function holidayOf(d) { return HOLIDAYS[dkey(d)] || ''; }
  function isRed(d) { return d.getDay() === 0 || !!holidayOf(d); }

  /** 2027년 1~12월의 주차 목록 (달력 주 단위, weekStart 기준) */
  function yearWeeks(weekStart) {
    const start = startOfWeek(new Date(YEAR, 0, 1), weekStart);
    const lastDay = new Date(YEAR, 11, 31);
    const weeks = [];
    let s = start;
    while (s <= lastDay) {
      const days = [];
      for (let i = 0; i < 7; i++) days.push(addDays(s, i));
      weeks.push({ start: s, end: days[6], days: days, no: weeks.length + 1 });
      s = addDays(s, 7);
    }
    return weeks;
  }

  function weeksOfMonth(y, m, weekStart) {
    const first = new Date(y, m, 1);
    const last = new Date(y, m, daysInMonth(y, m));
    const ws = startOfWeek(first, weekStart);
    const out = [];
    let s = ws;
    while (s <= last) {
      const days = [];
      for (let i = 0; i < 7; i++) days.push(addDays(s, i));
      out.push({ start: s, end: days[6], days: days });
      s = addDays(s, 7);
    }
    return out;
  }

  /* ── 주문 코드 ────────────────────────────────────────────────── */
  function sanitizeTitle(t) {
    return String(t || '')
      .replace(/\s+/g, '_')
      .replace(/[^가-힣a-zA-Z0-9_]/g, '')
      .slice(0, 16);
  }

  function bibleSpec(nums) {
    const set = {};
    nums.forEach(function (n) { set[n] = true; });
    const sorted = Object.keys(set).map(Number).sort(function (a, b) { return a - b; });
    if (sorted.length === 0) return 'BR0';
    if (sorted.length === BOOKS.length) return 'BALL';
    const ranges = [];
    let a = sorted[0], b = sorted[0];
    for (let i = 1; i < sorted.length; i++) {
      if (sorted[i] === b + 1) { b = sorted[i]; continue; }
      ranges.push(a === b ? String(a) : a + '~' + b);
      a = b = sorted[i];
    }
    ranges.push(a === b ? String(a) : a + '~' + b);
    const plain = 'BR' + ranges.join('+');
    if (plain.length <= 52) return plain;
    let bits = 0n;
    sorted.forEach(function (n) { bits |= (1n << BigInt(n - 1)); });
    return 'BX' + bits.toString(36).toUpperCase();
  }

  function booksFromSpec(spec) {
    if (!spec) return null;
    if (spec === 'BALL') return BOOKS.map(function (b) { return b.no; });
    if (spec.indexOf('BX') === 0) {
      let bits = 0n;
      const s = spec.slice(2);
      for (let i = 0; i < s.length; i++) {
        const v = parseInt(s[i], 36);
        if (isNaN(v)) return null;
        bits = bits * 36n + BigInt(v);
      }
      const out = [];
      for (let n = 1; n <= 66; n++) if ((bits >> BigInt(n - 1)) & 1n) out.push(n);
      return out;
    }
    if (spec.indexOf('BR') === 0) {
      const out = {};
      spec.slice(2).split('+').forEach(function (part) {
        if (!part) return;
        const m = part.split('~').map(Number);
        if (m.length === 1) { if (m[0] >= 1 && m[0] <= 66) out[m[0]] = true; }
        else if (m.length === 2) { for (let n = m[0]; n <= m[1]; n++) if (n >= 1 && n <= 66) out[n] = true; }
      });
      return Object.keys(out).map(Number).sort(function (a, b) { return a - b; });
    }
    return null;
  }

  function makeCode(cfg) {
    const parts = ['PM27', OPTIONS.edition[cfg.edition].code];
    parts.push(cfg.monthStart === 'mon' ? 'MMON' : 'MSUN');
    parts.push(cfg.weekStart === 'mon' ? 'WMON' : 'WSUN');
    parts.push(OPTIONS.weekly[cfg.weekly].code);
    parts.push(cfg.hand === 'left' ? 'L' : 'R');
    parts.push(OPTIONS.paper[cfg.paper].code);
    parts.push(OPTIONS.accent[cfg.accent].code);
    if (cfg.edition === 'faithbible') parts.push(bibleSpec(cfg.bible));
    const t = sanitizeTitle(cfg.title);
    if (t) parts.push(t);
    return parts.join('-');
  }

  function parseCode(raw) {
    const code = String(raw || '').trim();
    const re = /^PM27-(DAILY|FAITH|FAITHBIBLE)-(MSUN|MMON)-(WSUN|WMON)-(TIME|GRID|2X4|FREE)-([RL])-(WHITE|IVORY|SAGE)-(CHARCOAL|SAGE|ROSE|NAVY|LAVENDER)(?:-(BALL|BR[0-9~+]*|BX[0-9A-Z]+))?(?:-([가-힣a-zA-Z0-9_]{1,16}))?$/i;
    const m = code.match(re);
    if (!m) return null;
    const edition = m[1].toLowerCase();
    const cfg = defaultConfig();
    cfg.edition = edition;
    cfg.monthStart = m[2].toUpperCase() === 'MMON' ? 'mon' : 'sun';
    cfg.weekStart = m[3].toUpperCase() === 'WMON' ? 'mon' : 'sun';
    cfg.weekly = m[4].toLowerCase();
    cfg.hand = m[5].toUpperCase() === 'L' ? 'left' : 'right';
    cfg.paper = m[6].toLowerCase();
    cfg.accent = m[7].toLowerCase();
    if (edition === 'faithbible') {
      const books = booksFromSpec(m[8]);
      if (!books || !books.length) return null;
      cfg.bible = books;
    } else {
      cfg.bible = BOOKS.map(function (b) { return b.no; });
    }
    cfg.title = (m[9] || '').replace(/_/g, ' ');
    return cfg;
  }

  function editionLabel(cfg) { return OPTIONS.edition[cfg.edition].label; }

  global.PMConfig = {
    YEAR: YEAR, BOOKS: BOOKS, OT_GROUPS: OT_GROUPS, NT_GROUPS: NT_GROUPS,
    HOLIDAYS: HOLIDAYS, WEEKDAY_KR: WEEKDAY_KR, WEEKDAY_EN: WEEKDAY_EN,
    MONTH_KR: MONTH_KR, MONTH_EN: MONTH_EN, OPTIONS: OPTIONS,
    defaultConfig: defaultConfig, makeCode: makeCode, parseCode: parseCode,
    sanitizeTitle: sanitizeTitle, bibleSpec: bibleSpec, booksFromSpec: booksFromSpec,
    editionLabel: editionLabel,
    dkey: dkey, addDays: addDays, daysInMonth: daysInMonth, startOfWeek: startOfWeek,
    holidayOf: holidayOf, isRed: isRed, yearWeeks: yearWeeks, weeksOfMonth: weeksOfMonth
  };
})(window);
