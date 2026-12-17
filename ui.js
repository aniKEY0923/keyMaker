// 화면. 가로는 640 x 360, 폰 세로는 240 x 420 좌표. 누르기 하나. 640 x 360 에서 글씨 10px 가 창에서 20px 로 보입니다(2배 = 1280 x 720).
(function () {
  const D = window.DATA, C = window.CHARACTER, R = window.Rules, S = window.Scenes;
  const SAVE_KEY = 'mmkiwoogi-proto-save-v2';
  // 효과음(sound.js). 시험 화면처럼 sound.js 가 없으면 조용히 넘어갑니다
  const sfx = name => { if (window.Sfx) window.Sfx.play(name); };
  // 화면이 바뀌는 순간에만 한 번 울립니다(그리기는 매 프레임이라)
  let cueKey = '';
  function cue(key, name) { if (key !== cueKey) { cueKey = key; if (name) sfx(name); } }
  const soundLabel = () => '소리 ' + (window.Sfx && !window.Sfx.on ? '끔' : '켬');
  function toggleSound() { if (window.Sfx) toast(window.Sfx.toggle() ? '소리를 켰어요' : '소리를 껐어요'); }
  const FONT = '10px Galmuri9, Galmuri11, "Malgun Gothic", sans-serif';
  const SMALL = '10px Galmuri9, Galmuri11, "Malgun Gothic", sans-serif';   // 버튼 글씨
  const BIG = '20px Galmuri9, Galmuri11, "Malgun Gothic", sans-serif';

  const COL = {
    base: '#151236', paper: '#fffdf5', ink: '#1c1724', on: '#ffd66b', go: '#ff9a5c',
    dark: 'rgba(21,18,54,.92)', edge: '#3a3480', mute: '#8a84a0', teal: '#5fd0bd'
  };

  let canvas, g;
  let extra = null;           // 도감, 선물, 외출 (extra.js)
  let state = null;
  let tall = false, phone = null;   // 폰 세로 화면
  const ui = {
    screen: 'title',      // title, game, preview
    hits: [],
    now: 0,
    tab: 'work',
    sel: 0,               // 고른 주 칸
    preview: null,        // 효과 미리보기 스케줄
    note: '',             // 미리보기 칸의 안내 글
    broadcast: false,     // 방송 출연 펼침
    showPlan: false,
    showStatus: false,
    showGift: false,
    confirmNew: false,
    toast: null,
    bubble: null,         // 홈 말풍선
    scene: null,          // 한 달 구경 장면
    pickIdx: 0,
    pickPage: 0,
    endingPreview: null,
    lastInput: 0,
    saveKey: SAVE_KEY
  };

  // ───────── 저장 ─────────
  function save() {
    if (!state || ui.noSave) return;
    try { localStorage.setItem(ui.saveKey, JSON.stringify(state)); } catch (e) { /* 저장 불가 환경 */ }
  }
  function loadSave() {
    try {
      const s = JSON.parse(localStorage.getItem(ui.saveKey));
      return s && s.v === 2 ? s : null;
    } catch (e) { return null; }
  }

  // ───────── 그리기 도구 ─────────
  function rect(x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); }
  function frame(x, y, w, h, c) {
    rect(x, y, w, 1, c); rect(x, y + h - 1, w, 1, c); rect(x, y, 1, h, c); rect(x + w - 1, y, 1, h, c);
  }
  const width = (t, font) => { g.font = font || FONT; return Math.ceil(g.measureText(t).width); };
  function text(t, x, y, c, font) {   // x, y: 왼쪽 위
    g.font = font || FONT;
    g.fillStyle = c || COL.ink;
    g.textBaseline = 'alphabetic';
    g.fillText(t, Math.round(x), Math.round(y) + (font === BIG ? 19 : 10));
  }
  function textC(t, cx, y, c, font) { text(t, cx - Math.floor(width(t, font) / 2), y, c, font); }
  function wrap(t, w) {
    const out = [];
    let line = '';
    for (const word of t.split(' ')) {
      const next = line ? line + ' ' + word : word;
      if (width(next) > w && line) { out.push(line); line = word; } else line = next;
    }
    if (line) out.push(line);
    return out;
  }
  // ───────── UI 부품 (2026-12-16 다듬기 1단계) ─────────
  // 남색 창(dark): 늘 떠 있는 정보. 크림색 종이 창(paper): 잠깐 나오는 말, 고를 것, 결과
  // 모든 창과 버튼은 모서리 1px 를 깎고, 안쪽 위에 밝은 선, 아래에 그림자를 둡니다
  const UIC = {
    line: '#0b0920',                       // 남색 창 바깥 선
    rim: '#3e3890', rimHi: '#625cc4',      // 남색 창 안쪽 테
    drop: 'rgba(11,9,32,.35)',             // 창 아래 그림자
    hi: 'rgba(255,255,255,.65)',           // 종이 안쪽 밝은 선
    lo: 'rgba(90,60,30,.13)',              // 종이 아래쪽 어두운 띠
    lock: '#b9b4cc', lockInk: '#6a6480',   // 못 누르는 버튼
    track: '#2a2460'                       // 게이지 빈 칸
  };
  // 모서리를 깎은 상자
  function box(x, y, w, h, fill, line) {
    rect(x + 1, y + 1, w - 2, h - 2, fill);
    rect(x + 1, y, w - 2, 1, line); rect(x + 1, y + h - 1, w - 2, 1, line);
    rect(x, y + 1, 1, h - 2, line); rect(x + w - 1, y + 1, 1, h - 2, line);
  }
  // ───────── 꾸밈 (2026-12-17) ─────────
  // 바탕의 마름모 점 무늬, 창 모서리 금장식, 띠 아래 금줄, 작은 그림 아이콘
  const DECO = {
    gold: '#e8b84a', goldHi: '#fff0b8', goldLo: '#8a5a1c',
    dot: '#211c52', star: '#5a54b0', pink: '#ff9ac0', tan: '#e6d6b4'
  };
  function diamond(cx, cy, r, c) {
    for (let i = -r; i <= r; i++) { const k = r - Math.abs(i); rect(cx - k, cy + i, k * 2 + 1, 1, c); }
  }
  // 남색 바탕 + 마름모 점 + 가끔 반짝이는 별
  function backdrop(x, y, w, h) {
    rect(x, y, w, h, COL.base);
    for (let r = 0, yy = y + 6; yy < y + h; r++, yy += 12) {
      for (let xx = x + (r % 2 ? 12 : 4); xx < x + w; xx += 16) rect(xx, yy, 2, 2, DECO.dot);
    }
    for (let i = 0; i < Math.max(4, Math.round(w * h / 9000)); i++) {
      const sx = x + (i * 137 + 23) % w, sy = y + (i * 89 + 41) % h;
      const on = Math.sin(ui.now / 700 + i * 1.7);
      if (on < 0.2) continue;
      rect(sx, sy, 1, 1, DECO.star);
      if (on > 0.75) { rect(sx - 1, sy, 3, 1, DECO.star); rect(sx, sy - 1, 1, 3, DECO.star); }
    }
  }
  // 금줄: 장면 띠와 아래 칸 사이. 높이 4 + 그림자 2
  function trim(x, y, w) {
    rect(x, y, w, 4, DECO.goldLo);
    rect(x, y + 1, w, 2, DECO.gold);
    rect(x, y + 1, w, 1, DECO.goldHi);
    rect(x, y + 4, w, 2, 'rgba(0,0,0,.35)');
    for (let sx = x + 40; sx < x + w; sx += 80) { diamond(sx, y + 2, 3, DECO.goldLo); diamond(sx, y + 2, 2, DECO.gold); rect(sx, y + 1, 1, 1, DECO.goldHi); }
  }
  // 남색 창 네 모서리의 금색 꺾쇠
  function corners(x, y, w, h, n) {
    const c = DECO.gold;
    rect(x + 3, y + 3, n, 1, c); rect(x + 3, y + 3, 1, n, c);
    rect(x + w - 3 - n, y + 3, n, 1, c); rect(x + w - 4, y + 3, 1, n, c);
    rect(x + 3, y + h - 4, n, 1, c); rect(x + 3, y + h - 3 - n, 1, n, c);
    rect(x + w - 3 - n, y + h - 4, n, 1, c); rect(x + w - 4, y + h - 3 - n, 1, n, c);
  }
  // 작은 그림(1칸 = 화면 2px). 테두리 대신 오른쪽 아래에 그림자
  const ICONS = {
    bolt:  ['..XXX', '.XXX.', 'XXXXX', '..XX.', '.XX..', '.X...'],
    heart: ['.X.X.', 'XXXXX', 'XXXXX', '.XXX.', '..X..'],
    star:  ['..X..', '.XXX.', 'XXXXX', '.XXX.', '.X.X.'],
    gem:   ['.XXX.', 'XXXXX', '.XXX.', '..X..'],
    drop:  ['..X..', '.XXX.', 'XXXXX', 'XXXXX', '.XXX.'],           // 안 좋은 소식
    up:    ['..X..', '.XXX.', 'XXXXX', '.XXX.', '.XXX.'],           // 열림, 오름
    mic:   ['.XXX.', '.XXX.', '.XXX.', 'X...X', '.XXX.', '..X..'],   // 컴백
    cup:   ['XXXXX', 'XXXXX', '.XXX.', '..X..', '.XXX.']            // 트로피
  };
  // [밤작업 12/18] 켜고 끄기(data.js 맨 아래)
  const X = () => D.extras || {};
  // 스케줄 아이콘 7 x 7 (icons). 색은 그 스케줄이 가장 많이 올리는 능력의 색
  const SICON = {
    dance:   ['..XX...', '..XX..X', '.XXXXX.', 'X.XX...', '..XXX..', '.X..X..', '.X...X.'],
    vocal:   ['..XXX..', '.XXXXX.', '.XXXXX.', '..XXX..', '...X...', '...X...', '.XXXXX.'],
    lyrics:  ['.....XX', '....XXX', '...XXX.', '..XXX..', '.XXX...', 'XX.....', 'X......'],
    meeting: ['XXXX...', 'XXXX...', 'X......', '..XXXXX', '..XXXXX', '..XXXXX', '......X'],
    music:   ['..XXXXX', '..XXXXX', '..X...X', '..X...X', 'XXX.XXX', 'XXX.XXX', '.......'],
    variety: ['.XXXXX.', 'XX.X.XX', 'XXXXXXX', 'X.XXX.X', 'XX...XX', '.XXXXX.', '.......'],
    radio:   ['....X..', '...X...', 'XXXXXXX', 'X.XX..X', 'X.XX.XX', 'X.XX..X', 'XXXXXXX'],
    photo:   ['.XX....', 'XXXXXXX', 'XX...XX', 'X..X..X', 'XX...XX', 'XXXXXXX', '.......'],
    drama:   ['X.X.X.X', 'XXXXXXX', 'XXXXXXX', 'X.....X', 'X.....X', 'XXXXXXX', '.......'],
    concert: ['...X...', '..XXX..', 'XXXXXXX', '.XXXXX.', '..XXX..', '.XX.XX.', 'X.....X'],
    walk:    ['..XXX..', '.XXXXX.', 'XXXXXXX', '.XXXXX.', '...X...', '...X...', '..XXX..'],
    bath:    ['..XXX..', '.X...X.', '.X.X.X.', '.X...X.', '..XXX..', '...X...', '..XXX..'],
    exhibit: ['XXXXXXX', 'X.....X', 'X.X...X', 'X.XX.XX', 'XXXXXXX', '...X...', '..XXX..'],
    netflix: ['.X...X.', '..X.X..', 'XXXXXXX', 'X.....X', 'X.....X', 'XXXXXXX', '.X...X.'],
    cook:    ['..X.X..', '.X.X...', 'XXXXXXX', '.XXXXX.', '.XXXXX.', '.XXXXX.', '..XXX..'],
    garden:  ['X.....X', 'XX...XX', '.XX.XX.', '..XXX..', '...X...', 'XXXXXXX', '.XXXXX.'],
    shop:    ['..XXX..', '.X...X.', 'XXXXXXX', 'XXXXXXX', 'XXXXXXX', 'XXXXXXX', 'XXXXXXX'],
    sleep:   ['..XXX..', '.XX....', 'XX.....', 'XX.....', 'XX....X', '.XXXXX.', '..XXX..']
  };
  function schedColor(id) {
    const p = R.SCHED[id].points, top = Object.keys(p).sort((a, b) => p[b] - p[a])[0];
    if (!top) return id === 'sleep' ? '#8ab0ff' : '#ff9ac0';
    return lighten(D.abilities.find(a => a.id === top).color);
  }
  function sicon(id, x, y, k, c) {
    const m = SICON[id];
    if (!m || !X().icons) return;
    const col = c || schedColor(id);
    for (const [d, cc] of [[1, UIC.line], [0, col]]) m.forEach((row, j) => { for (let i = 0; i < 7; i++) if (row[i] === 'X') rect(x + i * k + d, y + j * k + d, k, k, cc); });
  }
  // 테두리 두른 글씨(떠오르는 숫자, FEVER)
  function outlined(t, cx, y, c, font) {
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1]]) textC(t, cx + dx, y + dy, UIC.line, font);
    textC(t, cx, y, c, font);
  }
  // k: 배율(기본 2 = 글씨 높이와 비슷)
  function icon(name, x, y, c, k = 2) {
    const m = ICONS[name];
    for (const [dx, col] of [[1, UIC.line], [0, c]]) {
      m.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] === 'X') rect(x + i * k + dx, y + j * k + dx, k, k, col); });
    }
    rect(x + k, y + k, Math.max(1, k - 1), Math.max(1, k - 1), 'rgba(255,255,255,.7)');
  }

  // 타이틀 글자: 금색 그림자를 겹치고 양옆에 마름모, 위아래로 반짝이는 별
  function logo(cx, y, w) {
    const t = C.gameTitle, half = Math.ceil(width(t, BIG) / 2);
    textC(t, cx + 2, y + 2, UIC.line, BIG);
    textC(t, cx + 1, y + 1, DECO.goldLo, BIG);
    textC(t, cx, y, COL.on, BIG);
    for (const s of [-1, 1]) {
      diamond(cx + s * (half + 18), y + 11, 4, DECO.goldLo); diamond(cx + s * (half + 18), y + 11, 3, DECO.gold); rect(cx + s * (half + 18), y + 9, 1, 1, DECO.goldHi);
      diamond(cx + s * (half + 32), y + 11, 2, DECO.gold);
    }
    for (let i = 0; i < 6; i++) {
      const on = Math.sin(ui.now / 400 + i * 2.1);
      if (on < 0) continue;
      const sx = cx - w / 2 + 16 + (i * 97) % (w - 32), sy = y + (i % 2 ? -8 : 30);
      rect(sx, sy, 1, 1, DECO.goldHi);
      if (on > 0.6) { rect(sx - 2, sy, 5, 1, DECO.goldHi); rect(sx, sy - 2, 1, 5, DECO.goldHi); }
    }
  }

  function dark(x, y, w, h, label, c) {
    rect(x + 1, y + h, w - 1, 2, UIC.drop);
    box(x, y, w, h, COL.dark, UIC.line);
    frame(x + 1, y + 1, w - 2, h - 2, UIC.rim);
    rect(x + 2, y + 1, w - 4, 1, UIC.rimHi);
    if (w >= 40 && h >= 16) corners(x, y, w, h, h >= 30 ? 5 : 3);
    if (label) {
      const ty = y + Math.floor((h - 10) / 2);
      textC(label, x + w / 2, ty, c || COL.paper);
      const half = Math.ceil(width(label) / 2);
      if (w - half * 2 > 40) { diamond(Math.round(x + w / 2 - half - 9), y + Math.floor(h / 2), 2, DECO.gold); diamond(Math.round(x + w / 2 + half + 8), y + Math.floor(h / 2), 2, DECO.gold); }
    }
  }
  function paper(x, y, w, h, fill) {
    rect(x + 1, y + h, w - 1, 2, UIC.drop);
    box(x, y, w, h, fill || COL.paper, COL.ink);
    rect(x + 1, y + 1, w - 2, 1, UIC.hi);
    rect(x + 1, y + 2, 1, h - 4, UIC.hi);
    if (h >= 12) rect(x + 1, y + h - 3, w - 2, 2, UIC.lo);
    // 큰 종이 창은 편지지처럼 안쪽 점선 테두리와 모서리 분홍 마름모
    if (w >= 120 && h >= 60 && (!fill || fill === COL.paper)) {
      for (let i = x + 6; i < x + w - 6; i += 4) { rect(i, y + 4, 2, 1, DECO.tan); rect(i, y + h - 6, 2, 1, DECO.tan); }
      for (let j = y + 6; j < y + h - 6; j += 4) { rect(x + 4, j, 1, 2, DECO.tan); rect(x + w - 5, j, 1, 2, DECO.tan); }
      for (const [cx, cy] of [[x + 4, y + 4], [x + w - 5, y + 4], [x + 4, y + h - 6], [x + w - 5, y + h - 6]]) diamond(cx, cy, 2, DECO.pink);
    }
  }
  function hit(id, x, y, w, h, fn) { ui.hits.push({ id, x, y, w, h, fn }); }
  // style: '', go, on, lk. PC 에서 마우스를 올리면 밝아지고, 누르면 2px 내려앉습니다
  function button(id, x, y, w, h, label, style, fn) {
    const pressed = ui.press && ui.press.id === id && ui.now < ui.press.until;
    const dy = pressed ? 2 : 0;
    if (style === 'lk') {
      box(x, y, w, h, UIC.lock, UIC.lockInk);
      rect(x + 1, y + 1, w - 2, 1, 'rgba(255,255,255,.35)');
    } else {
      if (!pressed) box(x + 2, y + 2, w, h, COL.ink, COL.ink);
      box(x, y + dy, w, h, style === 'go' ? COL.go : style === 'on' ? COL.on : COL.paper, COL.ink);
      rect(x + 1, y + dy + 1, w - 2, 1, UIC.hi);
      rect(x + 1, y + dy + h - 3, w - 2, 2, 'rgba(90,40,10,.16)');
      if (ui.hover === id && !pressed) rect(x + 1, y + 1, w - 2, h - 4, 'rgba(255,255,255,.28)');
    }
    textC(label, x + w / 2, y + dy + Math.floor((h - 10) / 2) - 1, style === 'lk' ? UIC.lockInk : COL.ink, SMALL);
    if (fn) hit(id, x, y, w, h, fn);
  }
  function gauge(x, y, w, v, c) {
    rect(x, y, w, 7, UIC.line);
    rect(x + 1, y + 1, w - 2, 5, UIC.track);
    const f = Math.round((w - 2) * Math.max(0, Math.min(100, v)) / 100);
    if (f > 0) {
      rect(x + 1, y + 1, f, 5, c);
      rect(x + 1, y + 1, f, 1, 'rgba(255,255,255,.45)');
      rect(x + 1, y + 5, f, 1, 'rgba(0,0,0,.2)');
    }
    // 눈금: 10 마다 아래쪽에 작은 금
    if (w >= 60) for (let k = 1; k < 10; k++) rect(x + 1 + Math.round((w - 2) * k / 10), y + 4, 1, 2, 'rgba(0,0,0,.28)');
  }
  // ───────── 가로 화면은 640 x 360 기준 ─────────
  const WW = 640, WH = 360;
  // 배경 장면은 320 x 180 기준이라 2배로 키워 그립니다
  function bg(place, t) { g.save(); g.scale(2, 2); S.draw(g, place, t === undefined ? ui.now : t); g.restore(); }
  function who(x, y, dir, flip, k) { S.character(g, x, y, dir, flip, k || 2); }
  // 위쪽 띠에 방과 키. 스케줄, 상태, 선물 화면이 같이 씁니다
  function band(kx) {
    g.save();
    g.beginPath(); g.rect(0, 0, WW, 130); g.clip();
    g.scale(2, 2); g.translate(0, -80);
    S.draw(g, 'home', ui.now);
    g.restore();
    who(kx || 240, 128 - Math.floor(ui.now / 600) % 2 * 2);
    trim(0, 128, WW);   // 띠 끝에 금줄. 바닥의 깔개 끝이 빨간 선처럼 보이던 것도 가립니다
  }

  function bubble(cx, y, t) {
    const w = width(t) + 20;
    const x = Math.max(8, Math.min(WW - 8 - w, Math.round(cx - w / 2)));
    paper(x, y, w, 24);
    rect(cx - 4, y + 23, 9, 3, COL.paper); rect(cx - 3, y + 26, 7, 3, COL.ink); rect(cx - 1, y + 29, 3, 2, COL.ink);
    text(t, x + 10, y + 7);
    return { x, y, w, h: 24 };
  }
  function toast(msg) { ui.toast = { msg, until: ui.now + 1800 }; }
  // 선물은 주마다 한 번. 이미 줬으면 칭찬처럼 회색 버튼이고 들어가지 않습니다
  function openGift() {
    if (!extra.canGive()) return toast('선물은 일주일에 한 번');
    ui.showGift = true;
  }

  function hud() {
    dark(8, 328, 282, 24);
    const low = (v, k) => v <= k ? '#ff5a4a' : null;
    icon('bolt', 14, 334, COL.go);
    text('체력', 28, 335, COL.paper);
    gauge(52, 338, 48, state.stamina, low(state.stamina, D.temp.lowStamina) || COL.go);
    text(String(Math.round(state.stamina)), 104, 335, low(state.stamina, D.temp.lowStamina) || COL.mute);
    icon('heart', 126, 335, '#ff7aa8');
    text('기분', 140, 335, COL.paper);
    gauge(164, 338, 48, state.mood, low(state.mood, D.temp.careMood) || COL.teal);
    text(String(Math.round(state.mood)), 216, 335, low(state.mood, D.temp.careMood) || COL.mute);
    const f = R.fmtFans(shownFans());
    text(f, 282 - width(f), 335, fansRolling() ? DECO.goldHi : COL.on);
    icon('star', 269 - width(f), 335, COL.on);
  }
  // 아래 팬 숫자는 실제 값을 따라 굴러 올라갑니다(fanRoll)
  const shownFans = () => (X().fanRoll && ui.fanShow != null && state) ? Math.round(ui.fanShow) : state.fans;
  const fansRolling = () => X().fanRoll && ui.fanShow != null && Math.abs(state.fans - ui.fanShow) >= 50;
  function rollFans(dt) {
    if (!state) return;
    if (ui.fanShow == null || !X().fanRoll) { ui.fanShow = state.fans; return; }
    const d = state.fans - ui.fanShow;
    if (Math.abs(d) < 50) { ui.fanShow = state.fans; return; }
    ui.fanShow += d * Math.min(1, dt / 380) + Math.sign(d) * Math.min(Math.abs(d), dt * 10);
    if ((state.fans - ui.fanShow) * d < 0) ui.fanShow = state.fans;
  }

  const DAYS = ['월', '화', '수', '목', '금', '토', '일'];
  const dateText = () => { const d = R.dateLabel(state.week); return d.year + '년차 ' + d.mon + '월 ' + d.week + '주'; };

  function weekSlots(selected, fn, y = 36) {
    for (let i = 0; i < D.rules.slots; i++) {
      const x = 8 + i * 86;
      const id = state.plan[i];
      const booked = i === R.bookedDay(state);
      paper(x, y, 80, 22, i === selected ? COL.on : booked ? '#ffd0e0' : COL.paper);
      if (X().icons) {   // 요일 + 아이콘 + 이름
        text(DAYS[i], x + 5, y + 6, booked ? '#d8508f' : COL.mute);
        if (id) { sicon(id, x + 18, y + 7, 1); textC(R.SCHED[id].short, x + 52, y + 6, COL.ink); }
      } else {
        textC(id ? R.SCHED[id].short : DAYS[i], x + 40, y + 6, id ? COL.ink : COL.mute);
        if (booked) icon('mic', x + 4, y + 6, '#d8508f', 1);
      }
      if (fn) hit('week' + i, x, y, 80, 22, () => fn(i));
    }
  }

  // ───────── 가로와 세로 화면이 같이 쓰는 동작 ─────────
  const fillId = () => ui.preview && R.isUnlocked(state, ui.preview) ? ui.preview : null;
  const act = {
    fillId,
    startNew: () => startNew(),
    newGame() { const saved = loadSave(); if (saved && saved.phase !== 'ending') ui.confirmNew = true; else startNew(); },
    resume() {
      const saved = loadSave();
      if (!saved) return toast('저장된 게임이 없어요');
      state = saved;
      enterGame();
      askProfile();
    },
    talk() { ui.bubble = { text: homeLine(), week: state.week }; sfx('blip'); },
    praise() {
      if (!R.praise(state)) return toast('칭찬은 주마다 한 번');
      sfx('praise');
      ui.bubble = { text: pick(C.lines.praised), week: state.week };
      toast('기분 +' + D.temp.praiseMood);
      save();
    },
    celebrate() {
      const fans = R.celebrate(state);
      ui.bubble = { text: state.hello || pick(C.lines.birthday), week: state.week };
      delete state.hello;
      toast(fans ? '팬 +' + R.fmtFans(fans) : '기분이 좋아졌어요');
      save();
    },
    gift() {
      const item = R.takeGift(state);
      ui.bubble = { text: item + ', 마음에 들어?', week: state.week };
      toast(item + '을(를) 받았어요');
      save();
    },
    choose: id => chooseSchedule(id),
    fillLast() {
      if (!R.fillLast(state)) return toast('지난 주가 아직 없어요');
      ui.sel = 0; ui.preview = state.plan[0]; save();
    },
    fill() {
      const id = fillId();
      if (!id) return toast('스케줄을 먼저 골라 주세요');
      state.plan = state.plan.map(v => v || id);
      save();
    },
    start() {
      if (!R.startMonth(state)) return toast('7일을 모두 채워 주세요');
      ui.showPlan = false;
      ui.scene = null;
      save();
    },
    next: () => tapWatch(),
    keep: () => resolveScene(false),
    rest: () => resolveScene(true),
    openGift: () => openGift(),
    canGive: () => extra.canGive(),
    skip: () => skipMonth(),
    afterResult() { R.afterResult(state); ui.pickIdx = ui.pickPage = 0; save(); },
    comeback(id) { extra.startStage(id); },
    nextWeek() { R.nextMonth(state); save(); },
    closePreview() { ui.screen = ui.endingPreview.back; ui.endingPreview = null; },
    soundLabel, toggleSound,
    miniLabel: () => extra.miniLabel(), toggleMini: () => extra.toggleMini()
  };

  // ───────── 타이틀 ─────────
  function drawTitle() {
    if (tall) return phone.title(loadSave());
    bg('concert', ui.now);
    const tw = Math.max(320, width(C.gameTitle, BIG) + 48);
    dark(320 - tw / 2, 40, tw, 56);
    logo(320, 56, tw);
    who(120, 292);
    who(520, 292, 'side', true);
    const saved = loadSave();
    button('new', 260, 150, 120, 26, '새로 하기', saved ? '' : 'go', () => {
      if (saved && saved.phase !== 'ending') ui.confirmNew = true; else startNew();
    });
    button('continue', 260, 184, 120, 26, '이어하기', saved ? 'go' : 'lk', () => {
      if (!saved) return toast('저장된 게임이 없어요');
      state = saved;
      enterGame();
      askProfile();
    });
    button('dex', 260, 218, 120, 26, '도감', '', () => { ui.screen = 'dex'; });
    button('setting', 560, 324, 72, 24, soundLabel(), '', toggleSound);
    if (X().minigame) button('minigame', 440, 324, 112, 24, extra.miniLabel(), '', extra.toggleMini);

    if (ui.confirmNew) {
      ui.hits = [];
      rect(0, 0, WW, WH, 'rgba(0,0,0,.6)');
      paper(160, 110, 320, 130);
      textC('저장한 게임이 지워져요.', 320, 130);
      textC('처음부터 할까요?', 320, 150);
      button('newYes', 180, 190, 130, 28, '새로 하기', 'go', startNew);
      button('newNo', 330, 190, 130, 28, '그만두기', '', () => { ui.confirmNew = false; });
    }
  }

  function startNew() {
    state = R.newState();
    ui.confirmNew = false;
    enterGame();
    save();
    askProfile();
  }

  // 시험 화면에는 profile.js 가 없어 건너뜁니다
  // 유저가 고른 이름. subject 면 '이', '가' 를 붙입니다 (받침 있는 말만 '이')
  function callName(subject) {
    const n = (state && state.player && state.player.nick) || C.name;
    if (!subject) return n;
    const c = n.charCodeAt(n.length - 1) - 0xac00;
    return n + (c >= 0 && c <= 11171 && c % 28 ? '이' : '가');
  }

  function askProfile() {
    if (!window.Profile || ui.noSave || (state.player && state.player.nick)) return;
    window.Profile.ask(p => {
      if (!state.player) R.applyTrait(state, p.nick);
      state.player = p; ui.bubble = null; save();
    }, state.player);
  }

  function enterGame() {
    ui.screen = 'game';
    ui.fanShow = null;
    ui.mini = null;
    ui.showPlan = ui.showStatus = ui.showGift = ui.broadcast = false;
    ui.scene = null;
    ui.bubble = null;
    ui.sel = 0;
    ui.pickIdx = ui.pickPage = 0;
  }

  // ───────── 홈 ─────────
  const pick = a => a[Math.floor(Math.random() * a.length)];
  function homeLine() {
    const L = C.lines;
    if (state.comeback && state.comeback.week === state.week) return pick(L.comeback);
    if (state.stamina <= D.temp.careStamina) return pick(L.tired);
    if (state.mood <= D.temp.careMood) return pick(L.sad);
    if (state.restQueue.length) return state.restQueue[0] === 'sick' ? L.sick : state.restQueue[0] === 'cold' ? D.newsCards.coldLine : L.burnout;
    return pick(L.home);
  }

  function drawHome() {
    if (!ui.bubble || ui.bubble.week !== state.week) ui.bubble = { text: homeLine(), week: state.week };
    if (tall) return phone.home();
    bg('home', ui.now);
    dark(8, 8, 150, 22, dateText());
    if (state.comeback && state.comeback.week >= state.week) {
      const left = state.comeback.week - state.week;
      dark(472, 8, 160, 22, left ? left + '주 뒤 컴백' : '컴백 주!', COL.on);
    }
    weekSlots(-1, () => openPlan());
    const bob = Math.floor(ui.now / 600) % 2;
    who(300, 292 - bob * 2);
    const b = bubble(300, 150, ui.bubble.text);
    hit('bubble', b.x, b.y, b.w, b.h + 8, act.talk);
    hud();
    button('plan', 300, 328, 100, 24, '스케줄', 'go', openPlan);
    button('status', 408, 328, 64, 24, '상태', '', () => { ui.showStatus = true; });
    button('gifts', 478, 328, 64, 24, '선물', extra.canGive() ? '' : 'lk', openGift);
    button('praise', 548, 328, 84, 24, '칭찬', state.praised ? 'lk' : '', act.praise);
  }

  // 생일 축하. 게임을 시작하는 날이기도 합니다
  function drawBirthday() {
    if (tall) return phone.party('birthday');
    const d = R.dateLabel(state.week);
    const b = C.birthday;
    ui.hits = [];
    bg('home', ui.now);
    for (let i = 0; i < 80; i++) rect((i * 83) % WW, (i * 47 + Math.floor(ui.now / 40)) % 260, 4, 4, ['#ffd66b', '#ff9a5c', '#5fd0bd', '#d8508f'][i % 4]);
    paper(120, 12, 400, 64);
    textC(b.month + '월 ' + b.day + '일', 320, 24, COL.mute);
    textC(callName() + '의 생일!', 320, 46, '#b8402a', BIG);
    who(220, 292 - Math.floor(ui.now / 300) % 2 * 6);
    // 케이크
    rect(352, 256, 112, 36, '#fffdf5'); rect(352, 256, 112, 10, '#d8508f'); rect(368, 232, 80, 24, '#ffd9a0'); rect(368, 232, 80, 6, '#d8508f');
    rect(406, 210, 4, 22, '#5fd0bd'); rect(404, 200 + Math.floor(ui.now / 200) % 2 * 2, 8, 10, '#ff9a5c');
    rect(340, 292, 136, 6, COL.ink);
    dark(180, 86, 280, 22, state.week === 1 ? '오늘부터 함께해요.' : d.year + '년차 생일이에요.');
    button('birthday', 232, 316, 176, 28, '생일 축하해!', 'go', act.celebrate);
  }

  // 유저 생일에 키가 주는 선물
  function drawGift() {
    if (tall) return phone.party('gift');
    const p = state.player;
    ui.hits = [];
    bg('home', ui.now);
    for (let i = 0; i < 56; i++) rect((i * 83) % WW, (i * 47 + Math.floor(ui.now / 50)) % 260, 4, 4, ['#ff9ac0', '#ffd66b'][i % 2]);
    paper(100, 12, 440, 64);
    textC(p.month + '월 ' + p.day + '일', 320, 24, COL.mute);
    textC(p.name + ', 생일 축하해!', 320, 46, '#b8402a');
    who(236, 292 - Math.floor(ui.now / 300) % 2 * 6);
    // 선물 상자
    const y = 240 - Math.floor(ui.now / 400) % 2 * 4;
    rect(344, y + 16, 80, 48, '#d8508f'); rect(338, y + 4, 92, 16, '#e8709f');
    rect(378, y + 4, 12, 60, '#ffd66b'); rect(364, y - 8, 16, 12, '#ffd66b'); rect(388, y - 8, 16, 12, '#ffd66b');
    dark(160, 86, 320, 22, callName(true) + ' 몰래 준비했어요.');
    button('gift', 240, 316, 160, 28, '선물 받기', 'go', act.gift);
  }

  // ───────── 스케줄 짜기 ─────────
  function openPlan() {
    ui.showPlan = true;
    ui.broadcast = false;
    ui.note = '';
    const empty = state.plan.indexOf(null);
    ui.sel = empty < 0 ? 0 : empty;
    ui.preview = state.plan[ui.sel];
  }

  function chooseSchedule(id) {
    ui.preview = id;
    ui.note = '';
    if (!R.isUnlocked(state, id)) { ui.note = R.lockText(id); return; }
    if (ui.sel === R.bookedDay(state)) { ui.note = '이 날은 예능 섭외가 잡혀 있어요'; return; }
    state.plan[ui.sel] = id;
    ui.broadcast = false;
    for (let i = 1; i <= D.rules.slots; i++) {
      const j = (ui.sel + i) % D.rules.slots;
      if (!state.plan[j]) { ui.sel = j; break; }
    }
    save();
  }

  function previewLines(id) {
    if (!id) return ['스케줄을 누르면 고른 날에 들어가요.', '남은 날은 채우기로 한 번에 넣어요.'];
    const s = R.SCHED[id];
    const name = (s.broadcast ? '방송 출연: ' : '') + s.name;
    const gains = Object.keys(s.points).map(k => R.abName(k) + '+' + R.gainShow(R.gainOf(state, k, s.points[k])));
    const sign = v => (v > 0 ? '+' : '') + v;
    return [
      name + '   체력 ' + sign(s.stamina) + ', 기분 ' + sign(s.mood) + (s.fans ? ', 팬 증가' : ''),
      gains.length ? gains.join('  ') : '능력은 오르지 않아요'
    ].concat(s.luck ? ['마음에 드는 걸 사 오면 기분 +' + s.luck.mood + ' 더'] : []);
  }

  function drawPlan() {
    if (tall) return phone.plan();
    backdrop(0, 0, WW, WH);
    band(200);
    button('back', 8, 8, 84, 22, '< 집으로', '', () => { ui.showPlan = false; });
    dark(8, 36, 84, 22, R.dateLabel(state.week).mon + '월 ' + R.dateLabel(state.week).week + '주');

    // 고른 스케줄의 효과는 키 옆에
    paper(256, 8, 376, 118);
    let lines = previewLines(ui.preview);
    if (ui.note) lines = [lines[0], ui.note];
    let ty = 14;
    lines.forEach((t, i) => t.split('   ').forEach(part => wrap(part, 356).forEach(l => {
      if (ty > 104) return;
      text(l, 266, ty, ui.note && i === 1 ? '#b8402a' : COL.ink);
      ty += 15;
    })));

    weekSlots(ui.sel, i => { ui.sel = i; ui.preview = state.plan[i]; ui.note = ''; }, 142);

    // 갈래마다 한 줄. 어느 스케줄이든 한 번 누르면 들어갑니다
    D.tabs.forEach((t, row) => {
      const y = 184 + row * 44;
      diamond(13, y + 13, 2, DECO.gold);
      text(t.name, 20, y + 8, COL.on);
      const list = D.schedules.filter(s => s.tab === t.id);
      const step = list.length > 7 ? 72 : 80;   // 여덟 개면 조금 좁혀 한 줄에
      list.forEach((s, i) => {
        const open = R.isUnlocked(state, s.id);
        const bx = 60 + i * step, bw = step - 6;
        button('s_' + s.id, bx, y, bw, 26, X().icons ? '' : s.short, !open ? 'lk' : ui.preview === s.id ? 'on' : '', () => chooseSchedule(s.id));
        if (X().icons) {
          const dy = ui.press && ui.press.id === 's_' + s.id && ui.now < ui.press.until ? 2 : 0;
          sicon(s.id, bx + 6, y + dy + 9, 1, open ? null : UIC.lockInk);
          textC(s.short, bx + bw / 2 + 5, y + dy + 7, open ? COL.ink : UIC.lockInk, SMALL);
        }
      });
    });
    hud();
    const hasLast = !!state.lastPlan;
    button('last', 300, 328, 100, 24, '지난 주', hasLast ? '' : 'lk', () => {
      if (!R.fillLast(state)) return toast('지난 주가 아직 없어요');
      ui.sel = 0; ui.preview = state.plan[0]; save();
    });
    // 빈 날을 마지막에 고른 스케줄로 채웁니다
    const fillId = ui.preview && R.isUnlocked(state, ui.preview) ? ui.preview : null;
    button('fill', 408, 328, 100, 24, '채우기', fillId ? '' : 'lk', () => {
      if (!fillId) return toast('먼저 스케줄을 하나 골라 주세요');
      state.plan = state.plan.map(v => v || fillId);
      save();
    });
    button('start', 516, 328, 116, 24, '주 시작', R.canStart(state) ? 'go' : 'lk', () => {
      if (!R.startMonth(state)) return toast('7일을 모두 채워 주세요');
      ui.showPlan = false;
      ui.scene = null;
      save();
    });
  }

  // ───────── 한 달 구경 ─────────
  // 왼쪽에서 걸어 들어와(ENTER) 스케줄을 하고(DO: 몸짓 세 박자) 결과를 보이고(ACT) 오른쪽으로 걸어 나갑니다(EXIT)
  // 쉬어도 되냐고 묻는 날은 답할 때까지 기다립니다
  const ENTER_MS = 900, BEAT_MS = 850, ACT_MS = 1500, EXIT_MS = 900, STEP_MS = 110;

  function newScene() {
    const next = R.peekSlot(state);
    ui.scene = { index: state.slot, t: 0, stage: 'enter', next, res: null };
  }

  function resolveScene(rest) {
    const sc = ui.scene;
    sc.res = R.playSlot(state, rest);
    sc.t = 0;
    const res = sc.res;
    // 스케줄을 하는 날은 몸짓 세 박자를 먼저 보여 주고, 쉬는 날(앓음, 번아웃)은 바로 결과
    if (res.kind === 'sched') { sc.stage = 'do'; sc.beats = D.beats[res.id] || [['talk', '']]; sc.lastBeat = -1; sc.lastMark = -1; sc.marks = beatMarks(res, sc.beats.length); }
    else sc.stage = 'act';
    if (res.kind === 'sick') sc.line = C.lines.sick;
    else if (res.kind === 'cold') sc.line = D.newsCards.coldLine;
    else if (res.kind === 'burnout') sc.line = C.lines.burnout;
    else if (res.rested) sc.line = C.lines.rest;
    else if (res.events.includes('burnout')) sc.line = C.lines.burnout;
    else if (res.events.includes('sick')) sc.line = '눈앞이 핑 돌아...';
    else if (res.stars && D.actLines[res.id]) sc.line = D.actLines[res.id][res.stars - 1];
    else if (res.stars === 1) sc.line = pick(D.workFail);
    else if (res.stars === 3) sc.line = pick(D.workGreat);
    else if (res.lucky) sc.line = pick(R.SCHED[res.id].luck.lines);
    else sc.line = pick(R.SCHED[res.id].lines);
    if (sc.stage === 'act') resultSound(res);
    save();
  }
  // 몸짓이 끝나고 결과(별, 대사, 오른 능력)를 보여 줄 때
  function toAct() {
    const sc = ui.scene;
    sc.stage = 'act'; sc.t = 0;
    resultSound(sc.res);
  }
  // 쓰러지는 날만 울리고, 쉬는 날(kind sick, burnout)은 조용히
  function resultSound(res) {
    if (res.events.includes('burnout') || res.events.includes('sick')) sfx('down');
    else if (res.kind !== 'sched') { /* 쉬는 날 */ }
    else if (res.stars === 3 && ui.scene && feverState(ui.scene).start) sfx('fanfare');
    else if (res.stars) sfx(['fail', 'good', 'great'][res.stars - 1]);
    else if (res.lucky) sfx('good');
    else if (!res.rested) sfx('daily');
  }
  // 몸짓 박자가 바뀔 때의 소리
  const BEAT_SFX = { talk: 'blip', laugh: 'blip', cheer: 'blip', memo: 'scribble', sing: 'note', pose: 'shutter', cook: 'splash', water: 'splash', bath: 'splash', comb: 'scribble', mirror: 'ok', dance: 'step', sweat: 'step', eat: 'blip' };

  // 구경 화면 아무 데나 누르기: 다음으로. 들어오는 중이나 몸짓 중이면 바로 결과로.
  // 쉬어도 되냐고 묻는 중에는 답을 기다립니다
  function tapWatch() {
    const sc = ui.scene;
    if (sc.stage === 'enter') {
      if (sc.next.care) return toast('쉬게 할지 골라 주세요');
      resolveScene(false);
      if (sc.stage === 'do') toAct();
    } else if (sc.stage === 'do') toAct();
    else advanceScene();
  }

  function advanceScene() {
    if (state.slot >= D.rules.slots) {
      R.finishMonth(state);
      ui.scene = null;
      save();
    } else newScene();
  }

  function skipMonth() {
    if (ui.scene.stage === 'enter') {
      if (ui.scene.next.care) return toast('쉬게 할지 골라 주세요');
      resolveScene(false);
    }
    // 돌볼 일이 있는 주에서는 멈춥니다
    while (state.slot < D.rules.slots) {
      if (R.peekSlot(state).care) { newScene(); return; }
      R.playSlot(state, false);
      if (state.vacation && state.vacation.pending) break;
    }
    advanceScene();
    save();
  }

  // 번아웃 휴가를 고르는 중인가. 번아웃이 온 장면의 연출이 끝난 뒤에 묻습니다
  function vacationPending() {
    if (!state || !state.vacation || !state.vacation.pending || state.phase === 'ending') return false;
    const sc = ui.scene;
    return !(state.phase === 'watch' && sc && (sc.stage === 'do' || (sc.stage === 'act' && sc.t < ACT_MS)));
  }

  function updateScene(dt) {
    if (!ui.scene) newOrFinish();
    const sc = ui.scene;
    if (!sc) return;
    sc.t += dt;
    if (vacationPending()) return;
    if (sc.stage === 'enter' && !sc.next.care && sc.t >= ENTER_MS) resolveScene(false);
    else if (sc.stage === 'do' && sc.t >= sc.beats.length * BEAT_MS) toAct();
    else if (sc.stage === 'act' && sc.t >= ACT_MS) { sc.stage = 'exit'; sc.t = 0; }
    else if (sc.stage === 'exit' && sc.t >= EXIT_MS) advanceScene();
  }
  // 세 박자의 O, X. 그날 결과(별)는 규칙에서 이미 정해졌고, 박자는 그 결과에 맞게 나눕니다(밸런스 그대로)
  // 대성공 OOO, 성공 O 둘 X 하나, 실패 O 하나 이하. 일상은 모두 O, 쇼핑은 마지막 박자가 '샀는지'
  function beatMarks(res, n) {
    let ok = n;
    if (res.stars === 2) ok = n - 1;
    else if (res.stars === 1) ok = Math.random() < 0.5 ? 1 : 0;
    const marks = Array.from({ length: n }, (_, i) => i < ok);
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [marks[i], marks[j]] = [marks[j], marks[i]]; }
    if (!res.stars && R.SCHED[res.id] && R.SCHED[res.id].luck) marks[n - 1] = !!res.lucky;
    return marks;
  }
  const MARK_AT = 320;   // 박자가 시작하고 이만큼 뒤에 O, X 가 칸에 찍힙니다

  // 지금 몸짓 박자: i 번째, 박자 안에서 t ms. ok: 이 박자가 잘됐는지
  function curBeat(sc) {
    const i = Math.min(sc.beats.length - 1, Math.floor(sc.t / BEAT_MS));
    const [pose, good, bad] = sc.beats[i];
    const ok = sc.marks ? sc.marks[i] : true;
    return { i, pose, ok, say: ok ? good : (bad || good), t: sc.t - i * BEAT_MS };
  }
  // 세 칸: 지난 박자와 지금 박자(찍힌 뒤)는 O 또는 X, 지금 박자는 깜빡이는 테두리, 남은 칸은 비어 있음
  function beatSlots(sc, x, y, s, gap) {
    if (!sc.marks || !['do', 'act', 'exit'].includes(sc.stage)) return;
    const done = sc.stage === 'do' ? Math.floor(sc.t / BEAT_MS) : sc.marks.length;
    const inBeat = sc.stage === 'do' ? sc.t % BEAT_MS : 0;
    sc.marks.forEach((ok, i) => {
      const bx = x + i * (s + gap);
      const shown = i < done || (i === done && inBeat >= MARK_AT);
      if (shown) {
        paper(bx, y, s, s, ok ? '#fff4c8' : '#c8cce8');
        const c = Math.floor(s / 2), r = Math.max(2, Math.floor(s / 2) - 4);
        if (ok) { for (let a = 0; a < 16; a++) { const t = a / 16 * Math.PI * 2; rect(bx + c + Math.round(Math.cos(t) * r) - 1, y + c + Math.round(Math.sin(t) * r) - 1, 2, 2, '#e0662a'); } }
        else for (let d = -r; d <= r; d++) { rect(bx + c + d - 1, y + c + d - 1, 2, 2, '#3a4a9a'); rect(bx + c + d - 1, y + c - d - 1, 2, 2, '#3a4a9a'); }
      } else {
        rect(bx, y, s, s, 'rgba(11,9,32,.55)');
        frame(bx, y, s, s, i === done && Math.floor(ui.now / 250) % 2 ? DECO.gold : UIC.rim);
      }
    });
  }
  // 몸짓마다 서 있는 곳, 보는 방향, 들썩임 (320 x 180 기준)
  function beatMove(pose, i, t, home) {
    const m = { x: home, y: 148, dir: 'front', flip: false, walk: -1 };
    const n = ui.now;
    switch (pose) {
      case 'talk':   // 옆을 보고 떠들다 앞을 보고 떠들기
        m.dir = Math.floor(t / 420) % 2 ? 'side' : 'front'; m.flip = i % 2 === 1; m.y -= Math.floor(n / 140) % 2; break;
      case 'laugh': m.y -= (Math.floor(n / 90) % 2) * 2; break;
      case 'cheer': m.y -= Math.round(Math.abs(Math.sin(t / 130)) * 8); break;
      case 'sing': m.y -= Math.floor(n / 300) % 2; break;
      case 'eat': m.y -= Math.floor(n / 200) % 2; break;
      case 'dance': case 'sweat': {
        const b = Math.floor(n / (pose === 'sweat' ? 420 : 260));
        m.dir = ['front', 'side', 'back', 'side'][b % 4]; m.flip = b % 4 === 3; m.y -= (b % 2) * (pose === 'sweat' ? 1 : 4); break;
      }
      case 'pose': m.dir = t < 300 ? 'side' : 'front'; m.flip = i % 2 === 1; break;
      case 'walk': {   // 조금 걷다 돌아오기
        const p = t / BEAT_MS;
        m.x = home + Math.sin(p * Math.PI * 2) * 34; m.dir = 'side'; m.flip = Math.cos(p * Math.PI * 2) < 0; m.walk = Math.floor(t / STEP_MS) % 4; break;
      }
      case 'look': case 'tv': m.dir = 'back'; m.x = home + (pose === 'look' ? (i % 2 ? 14 : -14) : 0); break;
      case 'cook': case 'water': m.dir = 'side'; m.y -= Math.floor(n / 300) % 2; break;
      case 'bath': m.y -= Math.floor(n / 250) % 2; break;
      case 'comb': m.dir = 'side'; m.flip = true; m.x = home - 22; break;              // 왼쪽 거울을 보며 빗질
      case 'mirror': m.dir = Math.floor(t / 380) % 2 ? 'front' : 'side'; m.flip = true; m.x = home - 22; m.y -= Math.floor(n / 200) % 2; break;
      default: break;   // memo, think, sleep: 가만히
    }
    return m;
  }
  // 몸짓 효과. cx, fy: 캐릭터 발 가운데(캔버스 좌표), k: 배율(가로 2, 폰 1)
  function beatFx(pose, cx, fy, k, t) {
    const head = fy - 45 * k, px = (x, y, w, h, c) => rect(Math.round(cx + x * k), Math.round(fy + y * k), w * k, h * k, c);
    const cyc = (ms, off) => ((t + (off || 0)) % ms) / ms;   // 0 ~ 1 반복
    if (pose === 'sweat') for (let i = 0; i < 2; i++) { const p = cyc(500, i * 250); px(i ? 9 : -11, -40 + p * 10, 1, 2, '#9fd0ff'); }
    if (pose === 'sing' || pose === 'cheer') for (let i = 0; i < 3; i++) {   // 음표가 둥실둥실
      const p = cyc(900, i * 300), nx = 10 + i * 5 + Math.sin(p * 6) * 2, ny = -40 - p * 18;
      px(nx, ny, 2, 2, COL.on); px(nx + 1, ny - 4, 1, 4, COL.on); px(nx + 2, ny - 4, 2, 1, COL.on);
    }
    if (pose === 'memo') {   // 메모장과 움직이는 연필
      px(6, -24, 8, 10, '#fffdf5'); px(6, -24, 8, 1, '#c8402a');
      for (let j = 0; j < 3; j++) px(7, -21 + j * 2, 4 + (j + Math.floor(t / 200)) % 3, 1, '#9a90b0');
      px(10 + Math.floor(t / 90) % 3, -27, 1, 6, '#ffd66b'); px(10 + Math.floor(t / 90) % 3, -21, 1, 1, COL.ink);
    }
    if (pose === 'pose' && t % 600 < 140) {   // 카메라 번쩍
      g.globalAlpha = 0.5; rect(cx - 60 * k, head - 10 * k, 120 * k, 70 * k, '#ffffff'); g.globalAlpha = 1;
    }
    if (pose === 'comb') {   // 빗이 머리 위를 오르내림
      const cy = -46 + Math.abs(((t / 70) % 8) - 4);
      px(-6, cy, 8, 2, '#ff9ac0'); for (let i = 0; i < 4; i++) px(-6 + i * 2, cy + 2, 1, 2, '#ff9ac0');
    }
    if (pose === 'pose' || pose === 'cheer' || pose === 'mirror') for (let i = 0; i < 4; i++) {   // 반짝이
      const a = i * 1.6 + t / 300, r = 22 + (i % 2) * 6, sx = Math.cos(a) * r, sy = -28 + Math.sin(a) * 18;
      px(sx, sy, 1, 1, '#fffdf5'); if ((t / 150 + i) % 2 < 1) { px(sx - 1, sy, 3, 1, '#fff0b8'); px(sx, sy - 1, 1, 3, '#fff0b8'); }
    }
    if (pose === 'cook') for (let i = 0; i < 3; i++) { const p = cyc(800, i * 260); px(14 + i * 3, -14 - p * 16, 2, 2, 'rgba(255,255,255,' + (0.8 - p * 0.7) + ')'); }
    if (pose === 'water') for (let i = 0; i < 3; i++) { const p = cyc(420, i * 140); px(16 + i * 2, -18 + p * 16, 1, 2, '#5ac8e8'); }
    if (pose === 'bath') for (let i = 0; i < 4; i++) { const p = cyc(1000, i * 250); px(-12 + i * 8, -30 - p * 20, 3, 3, 'rgba(255,255,255,' + (0.9 - p * 0.8) + ')'); }
    if (pose === 'sleep') for (let i = 0; i < 2; i++) {   // Z 가 떠오름
      const p = cyc(1400, i * 700), s = 1 + i, zx = 8 + p * 10, zy = -46 - p * 16, c = 'rgba(255,255,255,' + (1 - p) + ')';
      px(zx, zy, 3 * s, s, c); px(zx + s, zy + s, s, s, c); px(zx, zy + 2 * s, 3 * s, s, c);
    }
    if (pose === 'tv') { g.globalAlpha = 0.18 + 0.1 * Math.sin(t / 60); rect(cx - 30 * k, head - 6 * k, 60 * k, 50 * k, '#8ad0ff'); g.globalAlpha = 1; }
    if (pose === 'think') for (let i = 0; i < 3; i++) if (Math.floor(t / 250) % 4 > i) px(8 + i * 3, -48 + 0, 1, 1, '#fffdf5');
    if (pose === 'gloom') {   // 안됐을 때: 머리 위 파란 줄과 식은땀
      for (let i = 0; i < 4; i++) px(-7 + i * 4, -50 + ((Math.floor(t / 120) + i) % 2), 1, 4, '#6a8ad8');
      px(9, -38 + Math.floor((t % 600) / 100), 1, 2, '#9fd0ff');
    }
  }

  function newOrFinish() {
    if (state.slot >= D.rules.slots) { R.finishMonth(state); save(); } else newScene();
  }

  function drawWatch() {
    const sc = ui.scene;
    if (!sc) { rect(0, 0, canvas.width, canvas.height, COL.base); return; }
    const res = sc.res;
    const kind = res ? res.kind : sc.next.kind;
    const id = res ? res.id : sc.next.id;
    const place = kind === 'sched' ? R.SCHED[id].place : 'bed';
    const title = kind === 'sick' ? '앓아눕기' : kind === 'burnout' ? '번아웃' : kind === 'cold' ? '감기로 쉬기' : R.SCHED[id].name;
    if (!tall) bg(place, ui.now);

    // 움직임은 320 x 180 기준으로 계산하고, 가로 화면에서는 2배로 그립니다
    const home = place === 'bath' ? 180 : 160;
    let x = home, y = 148, dir = 'front', flip = false, walk = -1, beat = null;
    if (sc.stage === 'enter' && sc.t < ENTER_MS) {
      x = -16 + (home + 16) * (sc.t / ENTER_MS); dir = 'side'; walk = Math.floor(sc.t / STEP_MS) % 4;
    } else if (sc.stage === 'enter') {
      y = 148 + (Math.floor(ui.now / 700) % 2);   // 답을 기다리며 축 처져 숨쉬기
    } else if (sc.stage === 'do') {
      beat = curBeat(sc);
      const m = beatMove(beat.pose, beat.i, beat.t, home);
      x = m.x; y = m.y; dir = m.dir; flip = m.flip; walk = m.walk;
      // 안된 박자는 O, X 가 찍힌 뒤 축 처집니다
      if (!beat.ok && beat.t >= MARK_AT) { dir = 'front'; flip = false; walk = -1; y = 149; x = m.x; }
      if (sc.lastBeat !== beat.i) { sc.lastBeat = beat.i; if (BEAT_SFX[beat.pose]) sfx(BEAT_SFX[beat.pose]); }
      if (beat.t >= MARK_AT && sc.lastMark !== beat.i) { sc.lastMark = beat.i; sfx(beat.ok ? 'ok' : 'ng'); }
    } else if (kind === 'sched') {
      const beat = Math.floor(ui.now / 280);
      if (['dance', 'concert', 'music'].includes(id)) {
        dir = ['front', 'side', 'back', 'side'][beat % 4]; flip = beat % 4 === 3; y = 148 - (beat % 2) * 4;
      } else if (id === 'walk') {
        x = 160 + Math.sin(ui.now / 900) * 60; dir = 'side'; flip = Math.cos(ui.now / 900) < 0; walk = Math.floor(ui.now / 160) % 4;
      } else y = 148 - (beat % 3 === 0 ? 2 : 0);
    }
    // 결과에 따라 몸짓이 달라집니다
    const shown = res && sc.stage === 'act';
    if (shown && res.stars === 1) { dir = 'front'; flip = false; walk = -1; x = home + (sc.t < 700 ? Math.floor(sc.t / 70) % 2 * 4 - 2 : 0); y = 150; }
    if (shown && res.stars === 3) y -= Math.round(Math.abs(Math.sin(sc.t / 140)) * 10);
    if (sc.stage === 'exit') {
      x = home + (336 - home) * Math.min(1, sc.t / EXIT_MS); y = 148; dir = 'side'; flip = false; walk = Math.floor(sc.t / STEP_MS) % 4;
    }
    // 발소리: 발을 내딛는 프레임(0, 2)으로 바뀔 때
    if (sc.stage !== 'act' && walk % 2 === 0 && sc.lastStep !== sc.stage + walk + Math.floor(sc.t / (STEP_MS * 4))) {
      sc.lastStep = sc.stage + walk + Math.floor(sc.t / (STEP_MS * 4));
      sfx('step');
    }
    // 몸짓 효과(땀, 음표, 메모장...)와 머리 위 말. 말은 박자가 시작하고 조금 뒤에
    const say = beat && beat.say && beat.t > 120 ? beat.say : '';
    const fx = beat ? (cx, fy, k) => beatFx(!beat.ok && beat.t >= MARK_AT ? 'gloom' : beat.pose, cx, fy, k, beat.t) : null;
    const slots = (sx, sy, s, gap) => beatSlots(sc, sx, sy, s, gap);
    const fv = feverState(sc);
    if (tall) {
      // 폰: 구경 장면(240 x 180) 위에 같은 손맛을 1배로
      const juice = () => {
        if (fv.on) feverLayer(fv, sc, 240, 180, 1);
        if (sc.stage === 'act' && res.stars && X().flash) starPop(res.stars, sc.t, 120, 63, 1);
        if (sc.stage === 'act' && X().floatNums) floatGains(res, sc.t, x - 40, 98, 22);
        if (sc.stage === 'act' && X().flash) flashLayer(res, sc.t, 240, 180);
        if (fv.on && fv.start && sc.stage === 'act') feverBanner(sc.t, 120, 64);
      };
      return phone.watch({ sc, res, place, title, x, y, dir, flip, walk, say, fx, slots, juice });
    }
    S.character(g, x * 2, y * 2, dir, flip, 2, walk);
    if (fx) fx(x * 2, y * 2, 2);
    if (say) bubble(x * 2, 118, say);

    const d = R.dateLabel(state.week);
    const head = d.mon + '월 ' + d.week + '주 ' + DAYS[sc.index % 7] + ' ' + title;
    dark(8, 8, Math.max(200, width(head) + 24), 22, head);
    slots(8, 36, 24, 6);

    hit('screen', 0, 0, WW, WH, tapWatch);
    button('skip', 516, 8, 116, 22, '빨리 넘기기', '', skipMonth);

    if (sc.stage === 'enter' && sc.next.care) {
      const b = bubble(320, 118, C.lines.care);
      hit('careBubble', b.x, b.y, b.w, b.h + 8, () => resolveScene(true));
      button('rest', 196, 168, 120, 24, '쉬게 하기', 'go', () => resolveScene(true));
      button('keep', 324, 168, 120, 24, '그대로 하기', '', () => resolveScene(false));
    }
    if (fv.on) feverLayer(fv, sc, WW, 300, 2);
    if (sc.stage === 'act') {
      bubble(320, 118, sc.line);
      if (res.stars) {
        if (res.stars === 3) {
          const shine = ['#ffd66b', '#fffdf5', '#ff9a5c'];
          for (let i = 0; i < 72; i++) rect((i * 89) % WW, (i * 53 + Math.floor(sc.t / 18)) % 300 + 40, i % 3 ? 4 : 8, i % 3 ? 4 : 8, shine[i % 3]);
        } else if (res.stars === 1) {
          rect(0, 0, WW, WH, 'rgba(30,50,120,.32)');
          for (let i = 0; i < 3; i++) rect(344 + i * 12, 208 + (Math.floor(sc.t / 60) + i * 5) % 28, 4, 8, '#9fd0ff');
        }
        const label = ['실패...', '성공', '대성공!'][res.stars - 1];
        const bgc = ['#44508c', '#fffdf5', '#ffd66b'][res.stars - 1];
        const drop = Math.max(0, 16 - Math.floor(sc.t / 10));
        paper(240, 58 - drop, 160, 38, bgc);
        textC(label, 320, 66 - drop, res.stars === 1 ? COL.paper : COL.ink, BIG);
        if (X().flash) starPop(res.stars, sc.t, 320, 40 - drop, 3);
      } else if (res.low) {
        dark(200, 58, 240, 22, '지쳐서 절반만 늘었어요', COL.go);
      }
      const parts = Object.keys(res.gains).filter(k => res.gains[k] > 0).map(k => R.abName(k) + ' +' + R.gainShow(res.gains[k]));
      if (parts.length) {
        const t = parts.join('  ');
        const w = width(t) + 20;
        dark(320 - w / 2, 298, w, 22, t);
      }
      if (res.fans) {
        const t = '팬 +' + R.fmtFans(res.fans);
        const w = width(t) + 20;
        dark(632 - w, 328, w, 24, t, COL.on);
      }
      if (X().floatNums) floatGains(res, sc.t, x * 2, 196, 40, BIG);
      if (X().flash) flashLayer(res, sc.t, WW, WH);
    }
    if (fv.on && fv.start && sc.stage === 'act') feverBanner(sc.t, 150, 210, BIG);
    hud();
  }

  // ───────── [밤작업 12/18] 한 주 구경 손맛 ─────────
  // 오른 능력이 머리 위에서 하나씩 떠올라 사라집니다. 대성공이면 노란색
  function floatGains(res, t, cx, top, rise, font) {
    const keys = Object.keys(res.gains).filter(k => res.gains[k] > 0);
    const gap = font === BIG ? 130 : 64;   // 여럿이면 옆으로 나란히
    const maxX = tall ? 240 : WW, half = (font === BIG ? 60 : 30);
    keys.forEach((k, j) => {
      const tt = t - 150 - j * 160, LIFE = 1100;
      const x = Math.max(half, Math.min(maxX - half, cx + Math.round((j - (keys.length - 1) / 2) * gap)));
      if (tt < 0 || tt > LIFE) return;
      const p = tt / LIFE, e = 1 - Math.pow(1 - p, 2);
      const a = D.abilities.find(v => v.id === k);
      g.globalAlpha = p > 0.75 ? (1 - p) / 0.25 : 1;
      outlined(a.name + ' +' + R.gainShow(res.gains[k]), x, top - Math.round(e * rise), res.stars === 3 ? COL.on : lighten(a.color), font);
      g.globalAlpha = 1;
    });
  }
  const lighten = c => { const n = parseInt(c.slice(1), 16), f = v => Math.min(255, Math.round(v + (255 - v) * 0.45)); return 'rgb(' + f(n >> 16) + ',' + f((n >> 8) & 255) + ',' + f(n & 255) + ')'; };
  // 대성공: 흰빛 한 번. 실패는 흔들림(draw 에서)
  function flashLayer(res, t, w, h) {
    if (res.stars === 3 && t < 220) { g.globalAlpha = 0.75 * (1 - t / 220); rect(0, 0, w, h, '#ffffff'); g.globalAlpha = 1; }
  }
  // 결과 표시 위로 별이 하나씩 튀어나옵니다(별 수 = 결과)
  function starPop(n, t, cx, y, k) {
    for (let i = 0; i < 3; i++) {
      const tt = t - 120 - i * 130;
      const sx = cx + (i - 1) * 12 * k - Math.round(2.5 * k);
      if (i >= n) { icon('star', sx, y, '#5a5488', k); continue; }
      if (tt < 0) continue;
      const jump = tt < 260 ? Math.round(Math.sin(tt / 260 * Math.PI) * 5 * k) : 0;
      icon('star', sx, y - jump, COL.on, k);
    }
  }
  // 실패한 결과가 나올 때 화면이 잠깐 흔들립니다
  function shakeOffset() {
    const sc = ui.scene;
    if (!X().flash || !state || state.phase !== 'watch' || !sc || sc.stage !== 'act' || !sc.res || sc.res.stars !== 1 || sc.t > 320) return 0;
    return Math.round(Math.sin(sc.t / 22) * 4 * (1 - sc.t / 320));
  }
  // FEVER: 이번 주에 대성공이 두 번 연달아 나면 시작, 실패가 나오면 끝. 보여 주기만 합니다(수치는 그대로)
  function feverState(sc) {
    const out = { on: false, start: false };
    if (!X().fever || !state.run) return out;
    const log = state.run.log;
    const shown = sc.res && (sc.stage === 'act' || sc.stage === 'exit') ? log.length : log.length - (sc.res ? 1 : 0);
    let streak = 0, on = false;
    for (let i = 0; i < shown; i++) {
      const r = log[i];
      if (!r.stars) continue;
      const was = on;
      if (r.stars === 3) { streak++; if (streak >= 2) on = true; }
      else { streak = 0; if (r.stars === 1) on = false; }
      if (i === shown - 1) out.start = on && !was && sc.res === r;
    }
    out.on = on;
    return out;
  }
  // 화면 위아래 무지개 띠와 반짝이, 왼쪽 위 FEVER 표
  function feverLayer(fv, sc, w, h, k) {
    const cols = ['#ff6a8a', '#ffb84a', '#ffe66a', '#6ae8a0', '#6ac8ff', '#b88aff'];
    const off = Math.floor(ui.now / 90);
    for (let i = 0; i < w; i += 8 * k / 2) rect(i, 0, 8 * k / 2, 3 * k / 2, cols[(Math.floor(i / (8 * k / 2)) + off) % 6]);
    for (let i = 0; i < 14; i++) {
      const sx = (i * 97 + off * 3) % w, sy = 40 * k / 2 + (i * 61 + off * 2) % (h - 60 * k / 2);
      rect(sx, sy, k, k, cols[i % 6]);
    }
    const bx = tall ? 160 : 112, by = tall ? 28 : 38;
    const c = cols[off % 6];
    if (tall) { rect(bx, by, 74, 14, UIC.line); textC('FEVER!', bx + 37, by + 2, c); }
    else { rect(bx, by, 96, 20, UIC.line); frame(bx, by, 96, 20, c); textC('FEVER!', bx + 48, by + 5, c); }
  }
  // FEVER 가 막 시작된 날: 가운데 큰 글씨
  function feverBanner(t, cx, y, font) {
    if (t > 1300) return;
    const cols = ['#ff6a8a', '#ffb84a', '#ffe66a', '#6ae8a0', '#6ac8ff', '#b88aff'];
    const s = Math.min(1, t / 160);
    g.globalAlpha = t > 1000 ? (1300 - t) / 300 : 1;
    outlined('FEVER TIME!', cx, y + Math.round((1 - s) * 20), cols[Math.floor(t / 80) % 6], font);
    g.globalAlpha = 1;
  }

  // ───────── 달 끝 결과와 상태 ─────────
  function newsLines() {
    const out = [];
    const gained = state.fans - state.run.fans;
    // ic: 줄 앞 아이콘과 색 (newsStep 이 켜져 있을 때)
    out.push({ t: '팬 +' + R.fmtFans(gained), ic: ['star', '#e8a020'] });
    const great = state.run.log.filter(r => r.stars === 3).length;
    const fail = state.run.log.filter(r => r.stars === 1).length;
    if (great) out.push({ t: '대성공 ' + great + '번', c: '#1f7a6a', ic: ['star', '#ffd66b'] });
    if (fail) out.push({ t: '실패 ' + fail + '번', c: '#44508c', ic: ['drop', '#6a8ad8'] });
    for (const n of state.run.news) {
      if (n.type === 'comebackNow') out.push({ t: '이번 주는 컴백!', c: '#b8402a', ic: ['mic', '#ff7aa8'] });
      if (n.type === 'comebackNext') out.push({ t: D.comeback.lead + '주 뒤에 컴백해요!', c: '#b8402a', ic: ['mic', '#ff7aa8'] });
      if (n.type === 'unlock') out.push({ t: R.SCHED[n.id].short + ' 스케줄이 열렸어요', c: '#1f7a6a', ic: ['up', '#5fd0bd'] });
      if (n.type === 'sick') out.push({ t: '앓아누웠어요', ic: ['drop', '#6a8ad8'] });
      if (n.type === 'burnout') out.push({ t: '번아웃이 왔어요 (' + state.burnouts + '번째)', ic: ['drop', '#6a8ad8'] });
    }
    return out;
  }
  // 소식 i 번째 줄이 보일 때인가(막대가 거의 다 찰 무렵부터 한 줄씩). 0 ~ 1 은 나타나는 중
  function newsShown(i) {
    if (!X().newsStep) return 1;
    const t = resultClock() - (barEnd() - 500) - i * 180;
    return Math.max(0, Math.min(1, t / 160));
  }

  // 상태 창과 주 결과: 스케줄 짜기처럼 위쪽에 방과 키가 보입니다
  // 주 결과: 능력 막대가 위에서부터 하나씩 차오릅니다. 이번 주에 오른 부분은 흰색으로 반짝인 뒤 노란색으로 남습니다
  const BAR_WAIT = 250, BAR_ROW = 260, BAR_FILL = 450;
  const barEnd = () => BAR_WAIT + (D.abilities.length - 1) * BAR_ROW + BAR_FILL;
  function resultClock() {
    if (!ui.resAnim || ui.resAnim.week !== state.week) ui.resAnim = { week: state.week, t0: ui.now, played: {} };
    return ui.now - ui.resAnim.t0;
  }
  const resultDone = () => resultClock() >= barEnd();
  function skipResult() {
    resultClock();
    ui.resAnim.t0 = ui.now - 99999;
    if (!ui.resAnim.played.end) { ui.resAnim.played.end = true; sfx('result'); }
  }
  // 능력 한 줄의 막대. 반환값(cur, diff, rise)으로 숫자를 그립니다
  function abilityBar(x, y, w, a, i, withDelta) {
    const v = state.stats[a.id];
    if (!withDelta) { gauge(x, y, w, v, a.color); return { cur: R.abShow(v), diff: 0, rise: 0 }; }
    const clock = resultClock(), pl = ui.resAnim.played;
    const old = state.run.stats[a.id], t = clock - BAR_WAIT - i * BAR_ROW;
    const p = Math.max(0, Math.min(1, t / BAR_FILL)), e = 1 - Math.pow(1 - p, 3);
    const cur = old + (v - old) * e;
    gauge(x, y, w, cur, a.color);
    const diff = R.abShow(v) - R.abShow(old);
    if (diff > 0 && p > 0) {
      const x0 = x + 1 + Math.round((w - 2) * old / 100), x1 = x + 1 + Math.round((w - 2) * cur / 100);
      // 한 주에 오르는 양은 막대로 1~2px 라서, 차는 동안 막대 전체가 빛나고 끝에서 반짝이가 튑니다
      const glow = BAR_FILL + 300;
      if (t < glow) {
        const q = t / glow;
        g.globalAlpha = 0.55 * (1 - q);
        rect(x + 1, y + 1, Math.max(0, x1 - x - 1), 5, '#ffffff');
        g.globalAlpha = 1;
        for (let k = 0; k < 5; k++) {
          const ang = -Math.PI / 2 + (k - 2) * 0.55;
          const d = 4 + q * 14;
          rect(Math.round(x1 + Math.cos(ang) * d) - 1, Math.round(y + 3 + Math.sin(ang) * d) - 1, 2, 2, k % 2 ? COL.on : '#fffdf5');
        }
      }
      rect(x0, y + 1, Math.max(2, x1 - x0), 5, t < BAR_FILL + 250 ? '#fffdf5' : COL.on);
      if (!pl[i]) { pl[i] = true; if (t < 200) sfx('rise', i); }
    }
    if (i === D.abilities.length - 1 && clock >= barEnd() && !pl.end) { pl.end = true; if (clock - barEnd() < 300) sfx('result'); }
    return { cur: R.abShow(old) + Math.round(diff * e), diff: p > 0 ? Math.round(diff * e) : 0, rise: p > 0 && p < 1 ? Math.round(4 * (1 - p)) : 0 };
  }

  function drawStats(withDelta) {
    if (tall) return phone.stats(withDelta);
    backdrop(0, 0, WW, WH);
    band(250);
    if (!withDelta && X().profile) profileHead();
    else {
      dark(8, 8, withDelta ? 120 : 80, 22, withDelta ? '이번 주 결과' : '상태');
      if (!withDelta) dark(8, 36, 120, 22, '친밀도 ' + R.affinityOf(state), '#ff9ac0');
    }
    D.abilities.forEach((a, i) => {
      const y = 146 + i * 26;
      icon('gem', 12, y + 1, a.color);
      text(a.name, 26, y, COL.paper);
      const r = abilityBar(96, y + 3, 150, a, i, withDelta);
      text(String(Math.floor(r.cur)), 256, y, COL.paper);
      if (r.diff > 0) text('+' + r.diff, 296, y - r.rise, COL.on);
    });
    // 막대가 차는 동안 화면을 누르면 바로 끝까지
    if (withDelta && !resultDone()) hit('skipAnim', 0, 134, 340, 190, skipResult);
    if (withDelta) {
      paper(344, 140, 288, 180);
      textC('이번 주 소식', 488, 148);
      rect(352, 166, 272, 1, COL.mute);
      let y = 174;
      newsLines().forEach((n, i) => {
        const p = newsShown(i);
        const ix = X().newsStep ? 16 : 0;
        if (p > 0) {
          g.globalAlpha = p;
          const dx = Math.round((1 - p) * 12);
          if (ix && n.ic) icon(n.ic[0], 354 + dx, y + 1, n.ic[1], 2);
          let yy = y;
          for (const line of wrap(n.t, 264 - ix)) { if (yy > 296) break; text(line, 354 + ix + dx, yy, n.c); yy += 15; }
          g.globalAlpha = 1;
        }
        y += wrap(n.t, 264 - ix).length * 15 + 5;
      });
      const cb = state.comeback && state.comeback.week === state.week;
      button('next', 524, 8, 108, 24, cb ? '컴백 무대로' : state.week >= D.rules.weeks ? '5년의 끝' : '다음 주', 'go', () => {
        R.afterResult(state);
        ui.pickIdx = ui.pickPage = 0;
        save();
      });
    } else {
      drawNear();
      button('close', 524, 8, 108, 24, '닫기', 'go', () => { ui.showStatus = false; });
    }
    hud();
  }

  // [밤작업 12/18] 상태 화면 머리: '○○ 프로필', 친밀도 하트 막대, 지금까지의 기록(profile)
  function profileHead() {
    dark(8, 8, Math.max(120, width(callName() + ' 프로필') + 40), 22, callName() + ' 프로필');
    const af = R.affinityOf(state);
    dark(8, 36, 190, 22);
    icon('heart', 14, 42, '#ff7aa8');
    text('친밀도', 28, 41, COL.paper);
    gauge(66, 44, 90, af, '#ff7aa8');
    text(String(Math.floor(af)), 162, 41, '#ff9ac0');
    const lines = [
      '함께한 지 ' + state.week + '주',
      '컴백 ' + state.comebacks.length + '번' + (state.comebacks.length ? ', 최고 ' + Math.min.apply(null, state.comebacks.map(c => c.rank)) + '위' : ''),
      '연말 수상 ' + (state.awardsWon || 0) + '개, 대성공 ' + (state.greats || 0) + '번'
    ];
    dark(436, 42, 196, 62);
    lines.forEach((l, i) => text(l, 448, 49 + i * 15, i ? COL.paper : COL.on));
  }

  // 아직 안 한 컨셉 가운데 조건에 가장 가까운 두 개
  function nearList() {
    const used = state.comebacks.map(c => c.id);
    const cb = D.comeback;
    const needs = c => {
      const main = Math.max(0, R.abShow(cb.mainMin) - R.abShow(state.stats[c.main]));
      const sub = Math.max(0, R.abShow(cb.subMin) - R.abShow(state.stats[c.sub]));
      return { c, main, sub, over: state.stats[c.sub] > Math.max(state.stats[c.main], cb.mainMin) };
    };
    const near = R.CONCEPTS.filter(c => !used.includes(c.id)).map(needs)
      .sort((a, b) => (a.main + a.sub + (a.over ? 100 : 0)) - (b.main + b.sub + (b.over ? 100 : 0))).slice(0, 2);
    return near;
  }
  function drawNear() {
    paper(344, 140, 288, 180);
    textC('가까운 컨셉', 488, 148);
    rect(352, 166, 272, 1, COL.mute);
    nearList().forEach((n, i) => {
      let y = 176 + i * 70;
      text(n.c.name, 354, y, '#b8402a'); y += 16;
      if (n.main) { text(R.abName(n.c.main) + ' ' + n.main + ' 더', 364, y); y += 15; }
      if (n.sub) { text(R.abName(n.c.sub) + ' ' + n.sub + ' 더', 364, y); y += 15; }
      if (n.over) text(R.abName(n.c.main) + '를 더 높게', 364, y);
      else if (!n.main && !n.sub) text('조건 달성!', 364, y, '#1f7a6a');
    });
  }

  // ───────── 컴백 ─────────
  function drawPick() {
    if (tall) return phone.pickConcept();
    backdrop(0, 0, WW, WH);
    dark(180, 12, 280, 26, '컴백할 수 있어요');
    const list = R.pickList(state);
    const pages = Math.ceil(list.length / 2);
    const shown = list.slice(ui.pickPage * 2, ui.pickPage * 2 + 2);
    if (ui.pickIdx >= list.length) ui.pickIdx = 0;
    shown.forEach((id, i) => {
      const c = R.ENDING[id];
      const idx = ui.pickPage * 2 + i;
      const x = list.length === 1 ? 192 : 56 + i * 272;
      paper(x, 60, 256, 200, idx === ui.pickIdx ? COL.on : COL.paper);
      rect(x + 1, 61, 254, 6, c.color);
      textC(c.name, x + 128, 82);
      textC(R.abName(c.main) + ' ' + R.abShow(state.stats[c.main]), x + 128, 124);
      textC(R.abName(c.sub) + ' ' + R.abShow(state.stats[c.sub]), x + 128, 150);
      textC('예상 ' + R.rankOf(R.stageScore(state, id)) + '위', x + 128, 214, '#b8402a');
      hit('card' + idx, x, 60, 256, 200, () => { ui.pickIdx = idx; });
    });
    if (pages > 1) {
      const turn = d => { ui.pickPage = (ui.pickPage + d + pages) % pages; ui.pickIdx = ui.pickPage * 2; };
      button('prev', 8, 148, 36, 28, '<', '', () => turn(-1));
      button('nextPage', 596, 148, 36, 28, '>', '', () => turn(1));
      textC((ui.pickPage + 1) + ' / ' + pages, 320, 336, COL.paper);
    }
    button('comeback', 230, 284, 180, 32, '이 컨셉으로 컴백', 'go', () => {
      extra.startStage(list[ui.pickIdx]);
    });
  }

  // [밤작업 12/18] 순위가 10위부터 한 칸씩 올라가다 멈춥니다(rankRoll). 누르면 바로 멈춤
  function rankRoll(rec) {
    if (!X().rankRoll) return { rank: rec.rank, done: true, t: 9999 };
    if (!ui.stageAnim || ui.stageAnim.week !== rec.week) ui.stageAnim = { week: rec.week, t0: ui.now, last: 11 };
    const t = ui.now - ui.stageAnim.t0;
    let at = 300, r = 10;
    while (r > rec.rank) { const gap = 70 + (10 - r) * 14 + (r - rec.rank <= 2 ? 160 : 0); if (t < at + gap) break; at += gap; r--; }
    const done = r === rec.rank && t >= at;
    if (r !== ui.stageAnim.last) { ui.stageAnim.last = r; if (!done && t >= 300) sfx('roll'); }
    return { rank: r, done, t: t - at };
  }
  const skipRoll = () => { if (ui.stageAnim) ui.stageAnim.t0 = ui.now - 99999; };

  function drawStage() {
    if (tall) return phone.stage();
    const rec = state.comebacks[state.comebacks.length - 1];
    const c = R.ENDING[rec.id];
    const rr = rankRoll(rec);
    bg('stage', ui.now);
    const beat = Math.floor(ui.now / 280);
    who(104, 292 - (beat % 2) * 8, ['front', 'side', 'back', 'side'][beat % 4], beat % 4 === 3);
    if (rr.done && rec.rank <= 3) for (let i = 0; i < 60; i++) rect((i * 83) % WW, (i * 47 + Math.floor(ui.now / 40)) % 300, 4, 4, ['#ffd66b', '#ff9a5c', '#5fd0bd', '#d8508f'][i % 4]);
    dark(8, 8, Math.max(260, width(c.name + ' 컴백 무대') + 24), 22, c.name + ' 컴백 무대');
    paper(192, 56, 424, 230);
    textC('음악방송', 404, 72);
    const bounce = rr.done && rr.t < 300 ? Math.round(Math.sin(rr.t / 300 * Math.PI) * 10) : 0;
    textC(rr.rank + '위' + (rr.done ? '!' : ''), 404, 104 - bounce, rr.done ? '#b8402a' : COL.mute, BIG);
    if (rr.done && rec.rank === 1) { icon('cup', 330, 100, '#e8a020', 3); icon('cup', 462, 100, '#e8a020', 3); }
    if (rr.done) {
      g.globalAlpha = Math.min(1, rr.t / 250);
      textC('무대 점수 ' + rec.score + '점' + bonusText(rec), 404, 152, COL.mute);
      textC('팬 +' + R.fmtFans(rec.fans), 404, 182);
      textC('"' + rec.comment + '"', 404, 232);
      g.globalAlpha = 1;
    } else hit('rollSkip', 192, 56, 424, 230, skipRoll);
    button('stageNext', 488, 328, 144, 28, state.week >= D.rules.weeks ? '5년의 끝' : '다음 주', 'go', () => {
      R.nextMonth(state);
      save();
    });
    hud();
  }

  // 미니게임으로 더하고 뺀 몫 (켜고 했을 때만)
  const bonusText = rec => rec.bonus == null ? '' : ' (미니게임 ' + (rec.bonus >= 0 ? '+' : '') + Math.round(rec.bonus * 100) + '%)';

  // ───────── 엔딩 ─────────
  function drawEnding(id, comebacks, fans, preview) {
    if (tall) return phone.ending(id, comebacks, fans, preview);
    const t = R.endingTexts(id, comebacks, fans);
    rect(0, 0, WW, WH, t.color);
    for (let i = 0; i < 80; i++) rect((i * 83) % WW, (i * 47 + Math.floor(ui.now / 60)) % 192, 3, 3, 'rgba(255,255,255,.5)');
    rect(220, 184, 200, 8, 'rgba(0,0,0,.35)');
    who(320, 188, 'front', false, 4);

    dark(16, 200, 608, 152);
    if (X().endSummary) {   // 이름표, 도감 기록 표, 5년 요약(밤작업 12/18)
      const nw = width(t.name) + 24;
      rect(24, 204, nw + 2, 22, UIC.line); rect(25, 205, nw, 20, t.color); rect(25, 205, nw, 1, 'rgba(255,255,255,.4)');
      text(t.name, 37, 210, '#fffdf5');
      if (!preview) {
        paper(484, 206, 128, 20, '#fff4c8');
        icon('cup', 492, 211, '#e8a020', 2);
        text('도감에 기록됨', 508, 210, COL.ink);
        t.summary += ', 연말 수상 ' + (state.awardsWon || 0) + '개, 대성공 ' + (state.greats || 0) + '번';
      }
    } else text(t.name, 28, 210, COL.on);
    let y = 236;
    t.lines.forEach(line => { wrap(line, 584).forEach(l => { text(l, 28, y, COL.paper); y += 15; }); y += 3; });
    text(t.summary, 28, 330, COL.teal);
    if (preview) {
      button('endClose', 540, 12, 92, 24, '닫기', '', () => { ui.screen = ui.endingPreview.back; ui.endingPreview = null; });
    } else {
      const min = Math.round(state.playMs / 60000);
      const pt = '플레이 ' + min + '분';
      text(pt, 612 - width(pt), 330, COL.mute);
      button('toTitle', 540, 12, 92, 24, '타이틀로', '', () => { ui.screen = 'title'; });
    }
  }

  // ───────── 돌리기 ─────────
  function draw() {
    ui.hits = [];
    g.imageSmoothingEnabled = false;
    extra.record();
    if (ui.screen === 'game') extra.checkAch();
    if (ui.screen === 'title') drawTitle();
    else if (ui.screen === 'dex') extra.dex(tall);
    else if (ui.screen === 'preview') {
      const p = ui.endingPreview;
      drawEnding(p.id, p.comebacks, p.fans, true);
    } else if (vacationPending()) {
      extra.vacation(tall);
    } else if (state.phase === 'home' && state.ceremony) {
      extra.ceremony(tall);
    } else if (state.phase === 'home') {
      if (R.isBirthday(state)) drawBirthday();
      else if (R.giftReady(state) && !ui.showPlan && !ui.showStatus && !ui.showGift) drawGift();
      else if (state.outing && !ui.showPlan && !ui.showStatus && !ui.showGift) extra.outing(tall);
      else if (state.card && !ui.showPlan && !ui.showStatus && !ui.showGift) extra.newsCard(tall);
      else if (ui.showGift) extra.giftMenu(tall);
      else if (ui.showPlan) drawPlan(); else if (ui.showStatus) drawStats(false); else drawHome();
    } else if (state.phase === 'watch') {
      const sh = shakeOffset();
      g.save(); g.translate(sh, 0); drawWatch(); g.restore();
    } else if (state.phase === 'result') drawStats(true);
    else if (state.phase === 'pick') { if (ui.mini) extra.mini(tall); else drawPick(); }
    else if (state.phase === 'stage') drawStage();
    else if (state.phase === 'ending') drawEnding(state.ending, state.comebacks.length, state.fans, false);
    screenSound();
    fadeLayer();
    extra.achBanner(tall);

    if (ui.toast && ui.now < ui.toast.until) {
      const w = width(ui.toast.msg) + 16;
      dark(canvas.width / 2 - w / 2, tall ? 156 : 280, w, tall ? 18 : 22, ui.toast.msg, COL.on);
    }
  }

  // [밤작업 12/18] 화면이 바뀌면 0.24초 동안 어둠에서 밝아집니다(fade)
  let fadeKey = '', fadeAt = -1000;
  function fadeLayer() {
    const s = state;
    const k = ui.screen + (ui.screen === 'game' && s ? s.phase + ui.showPlan + ui.showStatus + ui.showGift +
      (s.ceremony ? 'c' : '') + (ui.mini ? 'm' : '') + (s.outing ? 'o' : '') + (s.card ? 'n' : '') + (vacationPending() ? 'v' : '') +
      (s.phase === 'home' && (R.isBirthday(s) || R.giftReady(s)) ? 'b' : '') : '');
    if (k !== fadeKey) { if (fadeKey) fadeAt = ui.now; fadeKey = k; }
    const t = ui.now - fadeAt, F = 240;
    if (!X().fade || t >= F) return;
    g.globalAlpha = 1 - t / F;
    rect(0, 0, canvas.width, canvas.height, '#0b0920');
    g.globalAlpha = 1;
  }

  // 화면이 바뀌는 순간의 소리: 주 결과, 컴백 무대, 시상식, 생일, 선물, 엔딩
  function screenSound() {
    if (ui.screen !== 'game' || !state) return cue(ui.screen);
    const s = state, w = s.week;
    if (vacationPending()) return cue('vac' + w);
    if (s.phase === 'home' && s.ceremony) {
      const c = s.ceremony, n = c.awards.length, st = Math.min(ui.cerStep || 0, n + 1);
      const flipping = X().awardFlip && st >= 1 && st <= n && ui.now - (ui.cerAt == null ? -1e9 : ui.cerAt) < 520;
      if (flipping) return cue('cer' + c.week + '-' + st + 'f', 'flip');
      return cue('cer' + c.week + '-' + st, st === 0 ? 'result' : st <= n ? (c.awards[st - 1].won ? 'award' : 'miss') : 'fanfare');
    }
    if (s.phase === 'home' && R.isBirthday(s)) return cue('bday' + w, 'birthday');
    if (s.phase === 'home' && R.giftReady(s)) return cue('ugift' + w, 'birthday');
    if (s.phase === 'home' && s.outing) return cue('outing' + w, 'gift');
    if (s.phase === 'home' && s.card) return cue('card' + w, s.card.id === 'cold' || s.card.id === 'allnight' ? 'miss' : 'news');
    if (s.phase === 'result') return cue('result' + w);   // 소리는 막대가 다 찬 뒤(abilityBar)
    if (s.phase === 'stage') {
      const rec = s.comebacks[s.comebacks.length - 1];
      if (rec && !rankRoll(rec).done) return cue('stageRoll' + w);   // 순위가 멈출 때 울립니다
      return cue('stage' + w, rec && rec.rank <= 3 ? 'fanfare' : 'result');
    }
    if (s.phase === 'ending') return cue('ending', 'ending');
    cue(s.phase + w);
  }

  function update(dt) {
    ui.now += dt;
    if (ui.screen !== 'game' || !state) return;
    if (state.phase !== 'ending' && !document.hidden && ui.now - ui.lastInput < 60000) state.playMs += dt;
    rollFans(dt);
    if (ui.mini) extra.miniUpdate(dt);
    if (state.phase === 'watch') updateScene(dt);
  }

  // 화면이 바뀐 바로 뒤에 같은 자리를 또 누르는 실수를 막습니다
  let screenKey = '', changedAt = -1000;
  const keyNow = () => ui.screen + (state ? state.phase : '') + ui.showPlan + ui.showStatus + ui.showGift;

  function tapAt(x, y) {
    ui.lastInput = ui.now;
    if (performance.now() - changedAt < 180) return;
    for (let i = ui.hits.length - 1; i >= 0; i--) {
      const h = ui.hits[i];
      if (x >= h.x && x < h.x + h.w && y >= h.y && y < h.y + h.h) {
        // 자기 소리가 따로 있는 것(칭찬, 말 걸기, 선물 주기...)은 딸깍 소리를 빼서 겹치지 않게
        const own = ['screen', 'setting', 'skipAnim', 'bubble', 'outing', 'mini_tap', 'news_ok', 'news_yes', 'news_no'].includes(h.id) || /^(give_|vac_)/.test(h.id) || (h.id === 'praise' && !state.praised);
        if (!own) sfx('tap');
        ui.press = { id: h.id, until: ui.now + 130 };
        h.fn();
        if (keyNow() !== screenKey) { screenKey = keyNow(); changedAt = performance.now(); }
        draw();
        return;
      }
    }
  }

  // 손가락으로 쓰는 기기를 세로로 들면 세로 화면. ?phone=1 로도 볼 수 있습니다
  const forced = /[?&]phone=1/.test(location.search);
  function fit() {
    // 폰에서 글자 입력 중에는 키보드가 화면을 가려 보이는 높이가 줄어듭니다. 그때 크기를 다시 재면
    // 입력창과 게임이 작아졌다 커졌다 하므로, 입력 중에는 크기를 그대로 둡니다(12/18 아이폰)
    const ae = document.activeElement;
    if (canvas.width && ae && /^(INPUT|SELECT|TEXTAREA)$/.test(ae.tagName) && window.matchMedia('(pointer:coarse)').matches) return;
    const dpr = window.devicePixelRatio || 1;
    const view = window.visualViewport || { width: window.innerWidth, height: window.innerHeight };
    tall = forced || (window.matchMedia('(pointer:coarse)').matches && view.height > view.width);
    const W = tall ? 240 : 640, H = tall ? 420 : 360;
    if (canvas.width !== W) { canvas.width = W; canvas.height = H; }
    let k = Math.min(view.width * dpr / W, view.height * dpr / H);
    // 반 칸 단위(1, 1.5, 2배...)로 키웁니다. 가로도 창이 2배보다 조금 작을 때 1배로 뚝 떨어지지 않게(12/17)
    k = Math.max(1, Math.floor(k * 2) / 2);
    // PC 에서는 전체 화면이어도 화면에서 2배(1280 x 720) 안팎까지만 키웁니다
    if (!tall && !window.matchMedia('(pointer:coarse)').matches) k = Math.min(k, Math.max(1, Math.floor(2.25 * dpr)));
    document.documentElement.style.setProperty('--k', String(k / dpr));   // 입력창 글씨가 게임 글씨와 같은 크기가 되게
    canvas.style.width = (W * k / dpr) + 'px';
    canvas.style.height = (H * k / dpr) + 'px';
  }

  function init(el, opts) {
    canvas = el;
    g = canvas.getContext('2d');
    extra = window.ExtraUI({
      D, C, R, S, ui, COL, BIG, SMALL, SAVE_KEY, rect, text, textC, wrap, dark, paper, hit, button, toast, save,
      g: () => g, state: () => state, band, bg, who, backdrop, trim, icon, diamond, outlined
    });
    phone = window.PhoneUI({
      D, C, R, S, ui, COL, BIG, DAYS, rect, text, textC, wrap, width, dark, paper, hit, button, gauge, act,
      g: () => g, state: () => state, SMALL, callName, toast, dateText, openPlan, previewLines, newsLines, nearList,
      abilityBar, resultDone, skipResult, backdrop, trim, icon, diamond, logo, shownFans, fansRolling, newsShown, outlined, rankRoll, skipRoll
    });
    fit();
    window.addEventListener('resize', fit);
    if (window.visualViewport) window.visualViewport.addEventListener('resize', fit);
    document.addEventListener('focusout', () => setTimeout(fit, 400));   // 입력을 마치고 키보드가 내려간 뒤 한 번 다시 맞춤
    canvas.addEventListener('pointerdown', e => {
      const r = canvas.getBoundingClientRect();
      tapAt((e.clientX - r.left) * canvas.width / r.width, (e.clientY - r.top) * canvas.height / r.height);
      e.preventDefault();
    });
    // PC: 마우스를 올린 버튼을 밝게, 누를 수 있는 곳에서만 손가락 모양
    canvas.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      const r = canvas.getBoundingClientRect();
      const x = (e.clientX - r.left) * canvas.width / r.width, y = (e.clientY - r.top) * canvas.height / r.height;
      let id = null;
      for (let i = ui.hits.length - 1; i >= 0; i--) {
        const h = ui.hits[i];
        if (x >= h.x && x < h.x + h.w && y >= h.y && y < h.y + h.h) { id = h.id; break; }
      }
      ui.hover = id;
      canvas.style.cursor = id ? 'pointer' : 'default';
    });
    canvas.addEventListener('pointerleave', () => { ui.hover = null; });
    window.addEventListener('beforeunload', () => { if (ui.screen === 'game') save(); });

    const font = new FontFace('Galmuri11', 'url(' + window.FONT_DATA + ')');
    const small = window.FONT9_DATA ? new FontFace('Galmuri9', 'url(' + window.FONT9_DATA + ')').load().then(f => document.fonts.add(f)).catch(() => {}) : null;
    return Promise.all([font.load().then(f => document.fonts.add(f)).catch(() => {}), small]).then(() => {
      if (opts && opts.manual) return;
      let last = performance.now();
      const loop = now => {
        update(Math.min(100, now - last));
        last = now;
        draw();
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    });
  }

  window.UI = {
    init, draw, update, tapAt, ui, save, loadSave, enterGame, openPlan,
    get state() { return state; },
    set state(s) { state = s; },
    // 시험용: 이름으로 누르기
    tap(id) {
      ui.lastInput = ui.now;
      const h = [...ui.hits].reverse().find(v => v.id === id);
      if (!h) return false;
      h.fn(); draw();
      return true;
    }
  };
})();
