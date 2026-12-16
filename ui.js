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
  function dark(x, y, w, h, label, c) {
    rect(x + 1, y + h, w - 1, 2, UIC.drop);
    box(x, y, w, h, COL.dark, UIC.line);
    frame(x + 1, y + 1, w - 2, h - 2, UIC.rim);
    rect(x + 2, y + 1, w - 4, 1, UIC.rimHi);
    if (label) textC(label, x + w / 2, y + Math.floor((h - 10) / 2), c || COL.paper);
  }
  function paper(x, y, w, h, fill) {
    rect(x + 1, y + h, w - 1, 2, UIC.drop);
    box(x, y, w, h, fill || COL.paper, COL.ink);
    rect(x + 1, y + 1, w - 2, 1, UIC.hi);
    rect(x + 1, y + 2, 1, h - 4, UIC.hi);
    if (h >= 12) rect(x + 1, y + h - 3, w - 2, 2, UIC.lo);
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
  }
  // ───────── 가로 화면은 640 x 360 기준 ─────────
  const WW = 640, WH = 360;
  // 배경 장면은 320 x 180 기준이라 2배로 키워 그립니다
  function bg(place, t) { g.save(); g.scale(2, 2); S.draw(g, place, t === undefined ? ui.now : t); g.restore(); }
  function who(x, y, dir, flip, k) { S.character(g, x, y, dir, flip, k || 2); }
  // 위쪽 띠에 방과 키. 스케줄, 상태, 선물 화면이 같이 씁니다
  function band(kx) {
    g.save();
    g.beginPath(); g.rect(0, 0, WW, 134); g.clip();
    g.scale(2, 2); g.translate(0, -80);
    S.draw(g, 'home', ui.now);
    g.restore();
    who(kx || 240, 128 - Math.floor(ui.now / 600) % 2 * 2);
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

  function hud() {
    dark(8, 328, 282, 24);
    const low = (v, k) => v <= k ? '#ff5a4a' : null;
    text('체력', 16, 335, COL.paper);
    gauge(42, 338, 56, state.stamina, low(state.stamina, D.temp.lowStamina) || COL.go);
    text(String(Math.round(state.stamina)), 102, 335, low(state.stamina, D.temp.lowStamina) || COL.mute);
    text('기분', 128, 335, COL.paper);
    gauge(154, 338, 56, state.mood, low(state.mood, D.temp.careMood) || COL.teal);
    text(String(Math.round(state.mood)), 214, 335, low(state.mood, D.temp.careMood) || COL.mute);
    const f = R.fmtFans(state.fans);
    text(f, 282 - width(f), 335, COL.on);
  }

  const DAYS = ['월', '화', '수', '목', '금', '토', '일'];
  const dateText = () => { const d = R.dateLabel(state.week); return d.year + '년차 ' + d.mon + '월 ' + d.week + '주'; };

  function weekSlots(selected, fn, y = 36) {
    for (let i = 0; i < D.rules.slots; i++) {
      const x = 8 + i * 86;
      const id = state.plan[i];
      paper(x, y, 80, 22, i === selected ? COL.on : COL.paper);
      textC(id ? R.SCHED[id].short : DAYS[i], x + 40, y + 6, id ? COL.ink : COL.mute);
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
    talk() { ui.bubble = { text: homeLine(), week: state.week }; },
    praise() {
      if (!R.praise(state)) return toast('칭찬은 주마다 한 번');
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
    next() { if (ui.scene.stage === 'enter') resolveScene(false); else advanceScene(); },
    rest: () => resolveScene(true),
    skip: () => skipMonth(),
    afterResult() { R.afterResult(state); ui.pickIdx = ui.pickPage = 0; save(); },
    comeback(id) { R.doComeback(state, id); save(); },
    nextWeek() { R.nextMonth(state); save(); },
    closePreview() { ui.screen = ui.endingPreview.back; ui.endingPreview = null; },
    soundLabel, toggleSound
  };

  // ───────── 타이틀 ─────────
  function drawTitle() {
    if (tall) return phone.title(loadSave());
    bg('concert', ui.now);
    const tw = Math.max(320, width(C.gameTitle, BIG) + 48);
    dark(320 - tw / 2, 40, tw, 56);
    textC(C.gameTitle, 320, 56, COL.on, BIG);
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
    if (state.restQueue.length) return state.restQueue[0] === 'sick' ? L.sick : L.burnout;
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
    hit('bubble', b.x, b.y, b.w, b.h + 8, () => { ui.bubble = { text: homeLine(), week: state.week }; });
    hud();
    button('plan', 300, 328, 100, 24, '스케줄', 'go', openPlan);
    button('status', 408, 328, 64, 24, '상태', '', () => { ui.showStatus = true; });
    button('gifts', 478, 328, 64, 24, '선물', '', () => { ui.showGift = true; });
    button('praise', 548, 328, 84, 24, '칭찬', state.praised ? 'lk' : '', () => {
      if (!R.praise(state)) return toast('칭찬은 주마다 한 번');
      ui.bubble = { text: pick(C.lines.praised), week: state.week };
      toast('기분 +' + D.temp.praiseMood);
      save();
    });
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
    const gains = Object.keys(s.points).map(k => R.abName(k) + '+' + (Math.round(R.gainOf(state, k, s.points[k]) * 100) / 100));
    const sign = v => (v > 0 ? '+' : '') + v;
    return [
      name + '   체력 ' + sign(s.stamina) + ', 기분 ' + sign(s.mood) + (s.fans ? ', 팬 증가' : ''),
      gains.length ? gains.join('  ') : '능력은 오르지 않아요'
    ];
  }

  function drawPlan() {
    if (tall) return phone.plan();
    rect(0, 0, WW, WH, COL.base);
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
      text(t.name, 10, y + 8, COL.paper);
      D.schedules.filter(s => s.tab === t.id).forEach((s, i) => {
        const open = R.isUnlocked(state, s.id);
        button('s_' + s.id, 60 + i * 80, y, 74, 26, s.short, !open ? 'lk' : ui.preview === s.id ? 'on' : '', () => chooseSchedule(s.id));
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
  // 왼쪽에서 걸어 들어와(ENTER) 스케줄을 하고(ACT) 오른쪽으로 걸어 나갑니다(EXIT)
  const ENTER_MS = 900, CARE_MS = 3200, ACT_MS = 1500, EXIT_MS = 900, STEP_MS = 110;

  function newScene() {
    const next = R.peekSlot(state);
    ui.scene = { index: state.slot, t: 0, stage: 'enter', next, res: null };
  }

  function resolveScene(rest) {
    const sc = ui.scene;
    sc.res = R.playSlot(state, rest);
    sc.stage = 'act';
    sc.t = 0;
    const res = sc.res;
    if (res.kind === 'sick') sc.line = C.lines.sick;
    else if (res.kind === 'burnout') sc.line = C.lines.burnout;
    else if (res.rested) sc.line = C.lines.rest;
    else if (res.events.includes('burnout')) sc.line = C.lines.burnout;
    else if (res.events.includes('sick')) sc.line = '눈앞이 핑 돌아...';
    else if (res.stars && D.actLines[res.id]) sc.line = D.actLines[res.id][res.stars - 1];
    else if (res.stars === 1) sc.line = pick(D.workFail);
    else if (res.stars === 3) sc.line = pick(D.workGreat);
    else sc.line = pick(R.SCHED[res.id].lines);
    // 쓰러지는 날만 울리고, 쉬는 날(kind sick, burnout)은 조용히
    if (res.events.includes('burnout') || res.events.includes('sick')) sfx('down');
    else if (res.kind !== 'sched') { /* 쉬는 날 */ }
    else if (res.stars) sfx(['fail', 'good', 'great'][res.stars - 1]);
    else if (!res.rested) sfx('daily');
    save();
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
      if (ui.scene.next.care) return toast('말풍선에 답해 주세요');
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
    return !(state.phase === 'watch' && sc && sc.stage === 'act' && sc.t < ACT_MS);
  }

  function updateScene(dt) {
    if (!ui.scene) newOrFinish();
    const sc = ui.scene;
    if (!sc) return;
    sc.t += dt;
    if (vacationPending()) return;
    if (sc.stage === 'enter' && sc.t >= (sc.next.care ? CARE_MS : ENTER_MS)) resolveScene(false);
    else if (sc.stage === 'act' && sc.t >= ACT_MS) { sc.stage = 'exit'; sc.t = 0; }
    else if (sc.stage === 'exit' && sc.t >= EXIT_MS) advanceScene();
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
    const title = kind === 'sick' ? '앓아눕기' : kind === 'burnout' ? '번아웃' : R.SCHED[id].name;
    if (!tall) bg(place, ui.now);

    // 움직임은 320 x 180 기준으로 계산하고, 가로 화면에서는 2배로 그립니다
    const home = place === 'bath' ? 180 : 160;
    let x = home, y = 148, dir = 'front', flip = false, walk = -1;
    if (sc.stage === 'enter' && sc.t < ENTER_MS) {
      x = -16 + (home + 16) * (sc.t / ENTER_MS); dir = 'side'; walk = Math.floor(sc.t / STEP_MS) % 4;
    } else if (kind === 'sched') {
      const beat = Math.floor(ui.now / 280);
      if (['dance', 'concert', 'music'].includes(id)) {
        dir = ['front', 'side', 'back', 'side'][beat % 4]; flip = beat % 4 === 3; y = 148 - (beat % 2) * 4;
      } else if (id === 'walk') {
        x = 160 + Math.sin(ui.now / 900) * 60; dir = 'side'; flip = Math.cos(ui.now / 900) < 0; walk = Math.floor(ui.now / 160) % 4;
      } else y = 148 - (beat % 3 === 0 ? 2 : 0);
    }
    // 결과에 따라 몸짓이 달라집니다
    if (res && res.stars === 1) { dir = 'front'; flip = false; walk = -1; x = home + (sc.t < 700 ? Math.floor(sc.t / 70) % 2 * 4 - 2 : 0); y = 150; }
    if (res && res.stars === 3) y -= Math.round(Math.abs(Math.sin(sc.t / 140)) * 10);
    if (sc.stage === 'exit') {
      x = home + (336 - home) * Math.min(1, sc.t / EXIT_MS); y = 148; dir = 'side'; flip = false; walk = Math.floor(sc.t / STEP_MS) % 4;
    }
    // 발소리: 발을 내딛는 프레임(0, 2)으로 바뀔 때
    if (sc.stage !== 'act' && walk % 2 === 0 && sc.lastStep !== sc.stage + walk + Math.floor(sc.t / (STEP_MS * 4))) {
      sc.lastStep = sc.stage + walk + Math.floor(sc.t / (STEP_MS * 4));
      sfx('step');
    }
    if (tall) return phone.watch({ sc, res, place, title, x, y, dir, flip, walk });
    S.character(g, x * 2, y * 2, dir, flip, 2, walk);

    const d = R.dateLabel(state.week);
    const head = d.mon + '월 ' + d.week + '주 ' + DAYS[sc.index % 7] + ' ' + title;
    dark(8, 8, Math.max(200, width(head) + 24), 22, head);

    hit('screen', 0, 0, WW, WH, () => {
      if (sc.stage === 'enter') resolveScene(false); else advanceScene();
    });
    button('skip', 516, 8, 116, 22, '빨리 넘기기', '', skipMonth);

    if (sc.stage === 'enter' && sc.next.care) {
      const b = bubble(320, 118, C.lines.care);
      hit('careBubble', b.x, b.y, b.w, b.h + 8, () => resolveScene(true));
      button('rest', 260, 168, 120, 24, '쉬게 하기', 'go', () => resolveScene(true));
    }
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
      } else if (res.low) {
        dark(200, 58, 240, 22, '지쳐서 절반만 늘었어요', COL.go);
      }
      const parts = Object.keys(res.gains).filter(k => res.gains[k] > 0).map(k => R.abName(k) + ' +' + res.gains[k]);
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
    }
    hud();
  }

  // ───────── 달 끝 결과와 상태 ─────────
  function newsLines() {
    const out = [];
    const gained = state.fans - state.run.fans;
    out.push({ t: '팬 +' + R.fmtFans(gained) });
    const great = state.run.log.filter(r => r.stars === 3).length;
    const fail = state.run.log.filter(r => r.stars === 1).length;
    if (great) out.push({ t: '대성공 ' + great + '번', c: '#1f7a6a' });
    if (fail) out.push({ t: '실패 ' + fail + '번', c: '#44508c' });
    for (const n of state.run.news) {
      if (n.type === 'comebackNow') out.push({ t: '이번 주는 컴백!', c: '#b8402a' });
      if (n.type === 'comebackNext') out.push({ t: D.comeback.lead + '주 뒤에 컴백해요!', c: '#b8402a' });
      if (n.type === 'unlock') out.push({ t: R.SCHED[n.id].short + ' 스케줄이 열렸어요', c: '#1f7a6a' });
      if (n.type === 'sick') out.push({ t: '앓아누웠어요' });
      if (n.type === 'burnout') out.push({ t: '번아웃이 왔어요 (' + state.burnouts + '번째)' });
    }
    return out;
  }

  // 상태 창과 주 결과: 스케줄 짜기처럼 위쪽에 방과 키가 보입니다
  function drawStats(withDelta) {
    if (tall) return phone.stats(withDelta);
    rect(0, 0, WW, WH, COL.base);
    band(250);
    dark(8, 8, withDelta ? 120 : 80, 22, withDelta ? '이번 주 결과' : '상태');
    if (!withDelta) dark(8, 36, 120, 22, '친밀도 ' + R.affinityOf(state), '#ff9ac0');
    D.abilities.forEach((a, i) => {
      const y = 146 + i * 26;
      const v = state.stats[a.id];
      text(a.name, 12, y, COL.paper);
      gauge(96, y + 3, 150, v, a.color);
      text(String(Math.floor(v)), 256, y, COL.paper);
      if (withDelta) {
        const diff = Math.round((v - state.run.stats[a.id]) * 10) / 10;
        if (diff > 0) text('+' + diff, 296, y, COL.on);
      }
    });
    if (withDelta) {
      paper(344, 140, 288, 180);
      textC('이번 주 소식', 488, 148);
      rect(352, 166, 272, 1, COL.mute);
      let y = 174;
      for (const n of newsLines()) {
        for (const line of wrap(n.t, 264)) { if (y > 296) break; text(line, 354, y, n.c); y += 15; }
        y += 5;
      }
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

  // 아직 안 한 컨셉 가운데 조건에 가장 가까운 두 개
  function nearList() {
    const used = state.comebacks.map(c => c.id);
    const cb = D.comeback;
    const needs = c => {
      const main = Math.max(0, Math.ceil(cb.mainMin - state.stats[c.main]));
      const wantSub = cb.subMin - state.stats[c.sub];
      return { c, main, sub: Math.max(0, Math.ceil(wantSub)), over: state.stats[c.sub] > Math.max(state.stats[c.main], cb.mainMin) };
    };
    const near = R.CONCEPTS.filter(c => !used.includes(c.id)).map(needs)
      .sort((a, b) => (a.main + a.sub + (a.over ? 10 : 0)) - (b.main + b.sub + (b.over ? 10 : 0))).slice(0, 2);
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
    rect(0, 0, WW, WH, COL.base);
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
      textC(R.abName(c.main) + ' ' + Math.floor(state.stats[c.main]), x + 128, 124);
      textC(R.abName(c.sub) + ' ' + Math.floor(state.stats[c.sub]), x + 128, 150);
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
      R.doComeback(state, list[ui.pickIdx]);
      save();
    });
  }

  function drawStage() {
    if (tall) return phone.stage();
    const rec = state.comebacks[state.comebacks.length - 1];
    const c = R.ENDING[rec.id];
    bg('stage', ui.now);
    const beat = Math.floor(ui.now / 280);
    who(104, 292 - (beat % 2) * 8, ['front', 'side', 'back', 'side'][beat % 4], beat % 4 === 3);
    dark(8, 8, Math.max(260, width(c.name + ' 컴백 무대') + 24), 22, c.name + ' 컴백 무대');
    paper(192, 56, 424, 230);
    textC('음악방송', 404, 72);
    textC(rec.rank + '위!', 404, 104, '#b8402a', BIG);
    textC('무대 점수 ' + rec.score + '점', 404, 152, COL.mute);
    textC('팬 +' + R.fmtFans(rec.fans), 404, 182);
    textC('"' + rec.comment + '"', 404, 232);
    button('stageNext', 488, 328, 144, 28, state.week >= D.rules.weeks ? '5년의 끝' : '다음 주', 'go', () => {
      R.nextMonth(state);
      save();
    });
    hud();
  }

  // ───────── 엔딩 ─────────
  function drawEnding(id, comebacks, fans, preview) {
    if (tall) return phone.ending(id, comebacks, fans, preview);
    const t = R.endingTexts(id, comebacks, fans);
    rect(0, 0, WW, WH, t.color);
    for (let i = 0; i < 80; i++) rect((i * 83) % WW, (i * 47 + Math.floor(ui.now / 60)) % 192, 3, 3, 'rgba(255,255,255,.5)');
    rect(220, 184, 200, 8, 'rgba(0,0,0,.35)');
    who(320, 188, 'front', false, 4);

    dark(16, 200, 608, 152);
    text(t.name, 28, 210, COL.on);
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
      else if (ui.showGift) extra.giftMenu(tall);
      else if (ui.showPlan) drawPlan(); else if (ui.showStatus) drawStats(false); else drawHome();
    } else if (state.phase === 'watch') drawWatch();
    else if (state.phase === 'result') drawStats(true);
    else if (state.phase === 'pick') drawPick();
    else if (state.phase === 'stage') drawStage();
    else if (state.phase === 'ending') drawEnding(state.ending, state.comebacks.length, state.fans, false);
    screenSound();

    if (ui.toast && ui.now < ui.toast.until) {
      const w = width(ui.toast.msg) + 16;
      dark(canvas.width / 2 - w / 2, tall ? 156 : 280, w, tall ? 18 : 22, ui.toast.msg, COL.on);
    }
  }

  // 화면이 바뀌는 순간의 소리: 주 결과, 컴백 무대, 시상식, 생일, 선물, 엔딩
  function screenSound() {
    if (ui.screen !== 'game' || !state) return cue(ui.screen);
    const s = state, w = s.week;
    if (vacationPending()) return cue('vac' + w);
    if (s.phase === 'home' && s.ceremony) {
      const c = s.ceremony, n = c.awards.length, st = Math.min(ui.cerStep || 0, n + 1);
      return cue('cer' + c.week + '-' + st, st === 0 ? 'result' : st <= n ? (c.awards[st - 1].won ? 'award' : 'miss') : 'fanfare');
    }
    if (s.phase === 'home' && R.isBirthday(s)) return cue('bday' + w, 'birthday');
    if (s.phase === 'home' && R.giftReady(s)) return cue('ugift' + w, 'birthday');
    if (s.phase === 'home' && s.outing) return cue('outing' + w, 'gift');
    if (s.phase === 'result') return cue('result' + w, 'result');
    if (s.phase === 'stage') {
      const rec = s.comebacks[s.comebacks.length - 1];
      return cue('stage' + w, rec && rec.rank <= 3 ? 'fanfare' : 'result');
    }
    if (s.phase === 'ending') return cue('ending', 'ending');
    cue(s.phase + w);
  }

  function update(dt) {
    ui.now += dt;
    if (ui.screen !== 'game' || !state) return;
    if (state.phase !== 'ending' && !document.hidden && ui.now - ui.lastInput < 60000) state.playMs += dt;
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
        if (h.id !== 'screen' && h.id !== 'setting') sfx('tap');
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
    const dpr = window.devicePixelRatio || 1;
    const view = window.visualViewport || { width: window.innerWidth, height: window.innerHeight };
    tall = forced || (window.matchMedia('(pointer:coarse)').matches && view.height > view.width);
    const W = tall ? 240 : 640, H = tall ? 420 : 360;
    if (canvas.width !== W) { canvas.width = W; canvas.height = H; }
    let k = Math.min(view.width * dpr / W, view.height * dpr / H);
    // 가로는 정수 배, 세로는 화면이 작아서 반 칸 단위까지 키웁니다
    k = Math.max(1, tall ? Math.floor(k * 2) / 2 : Math.floor(k));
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
      g: () => g, state: () => state, band, bg, who
    });
    phone = window.PhoneUI({
      D, C, R, S, ui, COL, BIG, DAYS, rect, text, textC, wrap, width, dark, paper, hit, button, gauge, act,
      g: () => g, state: () => state, SMALL, callName, toast, dateText, openPlan, previewLines, newsLines, nearList
    });
    fit();
    window.addEventListener('resize', fit);
    if (window.visualViewport) window.visualViewport.addEventListener('resize', fit);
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
