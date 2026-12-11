// 화면. 320 x 180 좌표, 누르기 하나. 배치는 기획메모.html 의 목업(제안 56~65)을 따릅니다.
(function () {
  const D = window.DATA, C = window.CHARACTER, R = window.Rules, S = window.Scenes;
  const SAVE_KEY = 'mmkiwoogi-proto-save-v2';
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
  function dark(x, y, w, h, label, c) {
    rect(x, y, w, h, COL.dark);
    frame(x, y, w, h, COL.edge);
    if (label) textC(label, x + w / 2, y + Math.floor((h - 12) / 2), c || COL.paper);
  }
  function paper(x, y, w, h, fill) {
    rect(x, y, w, h, fill || COL.paper);
    frame(x, y, w, h, COL.ink);
  }
  function hit(id, x, y, w, h, fn) { ui.hits.push({ id, x, y, w, h, fn }); }
  // style: '', go, on, lk
  function button(id, x, y, w, h, label, style, fn) {
    if (style === 'lk') {
      rect(x, y, w, h, '#d8d4e4');
      g.setLineDash([3, 2]); g.strokeStyle = COL.mute; g.lineWidth = 1; g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); g.setLineDash([]);
    } else {
      rect(x + 2, y + 2, w, h, COL.ink);
      paper(x, y, w, h, style === 'go' ? COL.go : style === 'on' ? COL.on : COL.paper);
    }
    textC(label, x + w / 2, y + Math.floor((h - 10) / 2) - 1, style === 'lk' ? '#6a6480' : COL.ink, SMALL);
    if (fn) hit(id, x, y, w, h, fn);
  }
  function gauge(x, y, w, v, c) {
    rect(x, y, w, 7, COL.edge);
    rect(x, y, Math.round(w * Math.max(0, Math.min(100, v)) / 100), 7, c);
  }
  function bubble(cx, y, t) {
    const w = width(t) + 14;
    const x = Math.max(4, Math.min(316 - w, Math.round(cx - w / 2)));
    paper(x, y, w, 18);
    rect(cx - 3, y + 17, 7, 2, COL.paper); rect(cx - 2, y + 19, 5, 2, COL.ink); rect(cx - 1, y + 21, 3, 1, COL.ink);
    text(t, x + 7, y + 3);
    return { x, y, w, h: 18 };
  }
  function toast(msg) { ui.toast = { msg, until: ui.now + 1800 }; }

  function hud() {
    dark(4, 160, 136, 16);
    text('체력', 8, 162, COL.paper);
    gauge(31, 165, 22, state.stamina, state.stamina <= D.temp.lowStamina ? '#ff5a4a' : COL.go);
    text('기분', 57, 162, COL.paper);
    gauge(80, 165, 22, state.mood, state.mood <= D.temp.careMood ? '#ff5a4a' : COL.teal);
    text(R.fmtFans(state.fans), 106, 162, COL.on);
  }

  const DAYS = ['월', '화', '수', '목', '금', '토', '일'];
  const dateText = () => { const d = R.dateLabel(state.week); return d.year + '년차 ' + d.mon + '월 ' + d.week + '주'; };

  function weekSlots(selected, fn, y = 24) {
    for (let i = 0; i < D.rules.slots; i++) {
      const x = 6 + i * 44;
      const id = state.plan[i];
      paper(x, y, 42, 17, i === selected ? COL.on : COL.paper);
      textC(id ? R.SCHED[id].short : DAYS[i], x + 21, y + 2, id ? COL.ink : COL.mute, SMALL);
      if (fn) hit('week' + i, x, y, 42, 17, () => fn(i));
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
    closePreview() { ui.screen = ui.endingPreview.back; ui.endingPreview = null; }
  };

  // ───────── 타이틀 ─────────
  function drawTitle() {
    if (tall) return phone.title(loadSave());
    S.draw(g, 'concert', ui.now);
    const tw = Math.max(200, width(C.gameTitle, BIG) + 24);
    dark(160 - tw / 2, 24, tw, 34);
    textC(C.gameTitle, 160, 29, COL.on, BIG);
    S.character(g, 62, 140, 'front', false, 1);
    S.character(g, 258, 140, 'side', true, 1);
    const saved = loadSave();
    button('new', 110, 78, 100, 20, '새로 하기', saved ? '' : 'go', () => {
      if (saved && saved.phase !== 'ending') ui.confirmNew = true; else startNew();
    });
    button('continue', 110, 102, 100, 20, '이어하기', saved ? 'go' : 'lk', () => {
      if (!saved) return toast('저장된 게임이 없어요');
      state = saved;
      enterGame();
      askProfile();
    });
    button('dex', 110, 126, 100, 20, '도감', '', () => { ui.screen = 'dex'; });
    button('setting', 284, 154, 32, 20, '설정', 'lk', () => toast('설정은 다음 단계에서'));

    if (ui.confirmNew) {
      ui.hits = [];
      rect(0, 0, 320, 180, 'rgba(0,0,0,.6)');
      paper(50, 56, 220, 70);
      textC('저장한 게임이 지워져요.', 160, 66);
      textC('처음부터 할까요?', 160, 80);
      button('newYes', 82, 98, 70, 20, '새로 하기', 'go', startNew);
      button('newNo', 168, 98, 70, 20, '그만두기', '', () => { ui.confirmNew = false; });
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
    S.draw(g, 'home', ui.now);
    dark(4, 4, 112, 17, dateText());
    if (state.comeback && state.comeback.week >= state.week) {
      const left = state.comeback.week - state.week;
      dark(228, 4, 88, 17, left ? left + '주 뒤 컴백' : '컴백 주!', COL.on);
    }
    weekSlots(-1, () => openPlan());
    if (!ui.bubble || ui.bubble.week !== state.week) ui.bubble = { text: homeLine(), week: state.week };
    const bob = Math.floor(ui.now / 600) % 2;
    S.character(g, 150, 146 - bob, 'front', false, 1);
    const b = bubble(150, 74, ui.bubble.text);
    hit('bubble', b.x, b.y, b.w, b.h, () => { ui.bubble = { text: homeLine(), week: state.week }; });
    hud();
    button('plan', 144, 156, 48, 20, '스케줄', 'go', openPlan);
    button('status', 196, 156, 36, 20, '상태', '', () => { ui.showStatus = true; });
    button('gifts', 236, 156, 36, 20, '선물', '', () => { ui.showGift = true; });
    button('praise', 276, 156, 40, 20, '칭찬', state.praised ? 'lk' : '', () => {
      if (!R.praise(state)) return toast('칭찬은 달마다 한 번');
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
    S.draw(g, 'home', ui.now);
    for (let i = 0; i < 40; i++) rect((i * 83) % 320, (i * 47 + Math.floor(ui.now / 40)) % 130, 3, 3, ['#ffd66b', '#ff9a5c', '#5fd0bd', '#d8508f'][i % 4]);
    paper(60, 8, 200, 48);
    textC(b.month + '월 ' + b.day + '일', 160, 13, COL.mute);
    textC(callName() + '의 생일!', 160, 27, '#b8402a', BIG);
    S.character(g, 110, 146 - Math.floor(ui.now / 300) % 2 * 3, 'front', false, 1);
    // 케이크
    rect(176, 128, 56, 18, '#fffdf5'); rect(176, 128, 56, 5, '#d8508f'); rect(184, 116, 40, 12, '#ffd9a0'); rect(184, 116, 40, 3, '#d8508f');
    rect(203, 105, 2, 11, '#5fd0bd'); rect(202, 100 + Math.floor(ui.now / 200) % 2, 4, 5, '#ff9a5c');
    rect(170, 146, 68, 3, COL.ink);
    dark(90, 60, 140, 16, state.week === 1 ? '오늘부터 함께해요.' : d.year + '년차 생일이에요.');
    button('birthday', 116, 154, 88, 20, '생일 축하해!', 'go', () => {
      const fans = R.celebrate(state);
      ui.bubble = { text: state.hello || pick(C.lines.birthday), week: state.week };
      delete state.hello;
      toast(fans ? '기분이 좋아졌어요. 팬 +' + R.fmtFans(fans) : '기분이 좋아졌어요');
      save();
    });
  }

  // 유저 생일에 키가 주는 선물
  function drawGift() {
    if (tall) return phone.party('gift');
    const p = state.player;
    ui.hits = [];
    S.draw(g, 'home', ui.now);
    for (let i = 0; i < 28; i++) rect((i * 83) % 320, (i * 47 + Math.floor(ui.now / 50)) % 130, 3, 3, ['#ff9ac0', '#ffd66b'][i % 2]);
    paper(50, 8, 220, 48);
    textC(p.month + '월 ' + p.day + '일', 160, 13, COL.mute);
    textC(p.name + ', 생일 축하해!', 160, 31, '#b8402a');
    S.character(g, 118, 146 - Math.floor(ui.now / 300) % 2 * 3, 'front', false, 1);
    // 선물 상자
    const y = 120 - Math.floor(ui.now / 400) % 2 * 2;
    rect(172, y + 8, 40, 24, '#d8508f'); rect(169, y + 2, 46, 8, '#e8709f');
    rect(189, y + 2, 6, 30, '#ffd66b'); rect(182, y - 4, 8, 6, '#ffd66b'); rect(194, y - 4, 8, 6, '#ffd66b');
    dark(80, 60, 160, 16, callName(true) + ' 몰래 준비했어요.');
    button('gift', 120, 154, 80, 20, '선물 받기', 'go', () => {
      const item = R.takeGift(state);
      ui.bubble = { text: item + ', 마음에 들어?', week: state.week };
      toast(item + '을(를) 받았어요');
      save();
    });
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
    rect(0, 0, 320, 180, COL.base);
    // 방을 위로 당겨 바닥과 키가 위쪽 띠에 보이게 합니다
    g.save();
    g.beginPath(); g.rect(0, 0, 320, 67); g.clip();
    g.translate(0, -80);
    S.draw(g, 'home', ui.now);
    g.restore();
    S.character(g, 106, 64 - Math.floor(ui.now / 600) % 2, 'front', false, 1);
    button('back', 4, 4, 68, 17, '< 집으로', '', () => { ui.showPlan = false; });
    dark(4, 25, 84, 17, R.dateLabel(state.week).mon + '월 ' + R.dateLabel(state.week).week + '주');

    // 고른 스케줄의 효과는 키 옆에
    paper(128, 4, 188, 59);
    let lines = previewLines(ui.preview);
    if (ui.note) lines = [lines[0], ui.note];
    let ty = 6;
    lines.forEach((t, i) => t.split('   ').forEach(part => wrap(part, 180).forEach(l => {
      if (ty > 50) return;
      text(l, 132, ty, ui.note && i === 1 ? '#b8402a' : COL.ink);
      ty += 13;
    })));

    weekSlots(ui.sel, i => { ui.sel = i; ui.preview = state.plan[i]; ui.note = ''; }, 70);

    // 갈래마다 한 줄. 어느 스케줄이든 한 번 누르면 들어갑니다
    D.tabs.forEach((t, row) => {
      const y = 91 + row * 21;
      text(t.name, 4, y + 3, COL.paper);
      D.schedules.filter(s => s.tab === t.id).forEach((s, i) => {
        const open = R.isUnlocked(state, s.id);
        button('s_' + s.id, 30 + i * 41, y, 39, 18, s.short, !open ? 'lk' : ui.preview === s.id ? 'on' : '', () => chooseSchedule(s.id));
      });
    });
    hud();
    const hasLast = !!state.lastPlan;
    button('last', 142, 156, 52, 20, '지난 주', hasLast ? '' : 'lk', () => {
      if (!R.fillLast(state)) return toast('지난 주가 아직 없어요');
      ui.sel = 0; ui.preview = state.plan[0]; save();
    });
    // 빈 날을 마지막에 고른 스케줄로 채웁니다
    const fillId = ui.preview && R.isUnlocked(state, ui.preview) ? ui.preview : null;
    button('fill', 198, 156, 52, 20, '채우기', fillId ? '' : 'lk', () => {
      if (!fillId) return toast('먼저 스케줄을 하나 골라 주세요');
      state.plan = state.plan.map(v => v || fillId);
      save();
    });
    button('start', 254, 156, 62, 20, '주 시작', R.canStart(state) ? 'go' : 'lk', () => {
      if (!R.startMonth(state)) return toast('7일을 모두 채워 주세요');
      ui.showPlan = false;
      ui.scene = null;
      save();
    });
  }

  // ───────── 한 달 구경 ─────────
  const ENTER_MS = 350, CARE_MS = 3200, ACT_MS = 1500;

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
    }
    advanceScene();
    save();
  }

  function updateScene(dt) {
    if (!ui.scene) newOrFinish();
    const sc = ui.scene;
    if (!sc) return;
    sc.t += dt;
    if (sc.stage === 'enter' && sc.t >= (sc.next.care ? CARE_MS : ENTER_MS)) resolveScene(false);
    else if (sc.stage === 'act' && sc.t >= ACT_MS) advanceScene();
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
    if (!tall) S.draw(g, place, ui.now);

    let x = 160, y = 148, dir = 'front', flip = false;
    if (sc.stage === 'enter' && sc.t < ENTER_MS) {
      const p = sc.t / ENTER_MS;
      x = -16 + 176 * p; y = 148 - Math.floor(sc.t / 120) % 2 * 2; dir = 'side';
    } else if (kind === 'sched') {
      const beat = Math.floor(ui.now / 280);
      if (['dance', 'concert', 'music'].includes(id)) {
        dir = ['front', 'side', 'back', 'side'][beat % 4]; flip = beat % 4 === 3; y = 148 - (beat % 2) * 4;
      } else if (id === 'walk') {
        x = 160 + Math.sin(ui.now / 900) * 60; dir = 'side'; flip = Math.cos(ui.now / 900) < 0; y = 148 - beat % 2;
      } else y = 148 - (beat % 3 === 0 ? 2 : 0);
    }
    if (place === 'bath') x += 20;
    // 결과에 따라 몸짓이 달라집니다
    if (res && res.stars === 1) { dir = 'front'; flip = false; x = 160 + (sc.t < 700 ? Math.floor(sc.t / 70) % 2 * 4 - 2 : 0); y = 150; }
    if (res && res.stars === 3) y -= Math.round(Math.abs(Math.sin(sc.t / 140)) * 10);
    if (tall) return phone.watch({ sc, res, place, title, x, y, dir, flip });
    S.character(g, x, y, dir, flip, 1);

    const d = R.dateLabel(state.week);
    const head = d.mon + '월 ' + d.week + '주 ' + DAYS[sc.index % 7] + ' ' + title;
    dark(4, 4, Math.max(128, width(head) + 16), 18, head);

    hit('screen', 0, 0, 320, 180, () => {
      if (sc.stage === 'enter') resolveScene(false); else advanceScene();
    });
    button('skip', 236, 4, 80, 18, '빨리 넘기기', '', skipMonth);

    if (sc.stage === 'enter' && sc.next.care) {
      const b = bubble(160, 62, C.lines.care);
      hit('careBubble', b.x, b.y, b.w, b.h + 6, () => resolveScene(true));
      button('rest', 120, 114 - 22, 80, 18, '쉬게 하기', 'go', () => resolveScene(true));
    }
    if (sc.stage === 'act') {
      bubble(160, 62, sc.line);
      if (res.stars) {
        if (res.stars === 3) {
          const shine = ['#ffd66b', '#fffdf5', '#ff9a5c'];
          for (let i = 0; i < 36; i++) rect((i * 89) % 320, (i * 53 + Math.floor(sc.t / 18)) % 150 + 20, i % 3 ? 2 : 4, i % 3 ? 2 : 4, shine[i % 3]);
        } else if (res.stars === 1) {
          rect(0, 0, 320, 180, 'rgba(30,50,120,.32)');
          for (let i = 0; i < 3; i++) rect(172 + i * 6, 104 + (Math.floor(sc.t / 60) + i * 5) % 14, 2, 4, '#9fd0ff');
        }
        const label = ['실패...', '성공', '대성공!'][res.stars - 1];
        const bg = ['#44508c', '#fffdf5', '#ffd66b'][res.stars - 1];
        const drop = Math.max(0, 8 - Math.floor(sc.t / 20));
        paper(100, 28 - drop, 120, 30, bg);
        textC(label, 160, 31 - drop, res.stars === 1 ? COL.paper : COL.ink, BIG);
      } else if (res.low) {
        dark(80, 28, 160, 18, '지쳐서 절반만 늘었어요', COL.go);
      }
      const parts = Object.keys(res.gains).filter(k => res.gains[k] > 0).map(k => R.abName(k) + ' +' + res.gains[k]);
      if (parts.length) {
        const t = parts.join('  ');
        const w = width(t) + 12;
        dark(160 - w / 2, 152 - 12, w, 16, t);
      }
      if (res.fans) {
        const t = '팬 +' + R.fmtFans(res.fans);
        dark(316 - width(t) - 12, 160, width(t) + 12, 16, t, COL.on);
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
    rect(0, 0, 320, 180, COL.base);
    g.save();
    g.beginPath(); g.rect(0, 0, 320, 67); g.clip();
    g.translate(0, -80);
    S.draw(g, 'home', ui.now);
    g.restore();
    S.character(g, 120, 64 - Math.floor(ui.now / 600) % 2, 'front', false, 1);
    dark(4, 4, withDelta ? 84 : 68, 17, withDelta ? '이번 주 결과' : '상태');
    if (!withDelta) dark(4, 25, 84, 17, '친밀도 ' + R.affinityOf(state), '#ff9ac0');
    D.abilities.forEach((a, i) => {
      const y = 72 + i * 14;
      const v = state.stats[a.id];
      text(a.name, 6, y, COL.paper);
      gauge(58, y + 3, withDelta ? 86 : 90, v, a.color);
      text(String(Math.floor(v)), withDelta ? 149 : 152, y, COL.paper);
      if (withDelta) {
        const diff = Math.round((v - state.run.stats[a.id]) * 10) / 10;
        if (diff > 0) text('+' + diff, 172, y, COL.on);
      }
    });
    if (withDelta) {
      paper(204, 70, 112, 106);
      textC('이번 주 소식', 260, 72);
      rect(210, 86, 100, 1, COL.mute);
      let y = 89;
      for (const n of newsLines()) {
        for (const line of wrap(n.t, 102)) { if (y > 163) break; text(line, 210, y, n.c); y += 12; }
        y += 3;
      }
      const cb = state.comeback && state.comeback.week === state.week;
      button('next', 244, 4, 72, 20, cb ? '컴백 무대로' : state.week >= D.rules.weeks ? '5년의 끝' : '다음 주', 'go', () => {
        R.afterResult(state);
        ui.pickIdx = ui.pickPage = 0;
        save();
      });
    } else {
      drawNear();
      button('close', 244, 4, 72, 20, '닫기', 'go', () => { ui.showStatus = false; });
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
    paper(180, 70, 136, 106);
    textC('가까운 컨셉', 248, 72);
    rect(186, 86, 124, 1, COL.mute);
    nearList().forEach((n, i) => {
      let y = 89 + i * 43;
      text(n.c.name, 186, y, '#b8402a'); y += 13;
      if (n.main) { text(R.abName(n.c.main) + ' ' + n.main + ' 더', 190, y); y += 13; }
      if (n.sub) { text(R.abName(n.c.sub) + ' ' + n.sub + ' 더', 190, y); y += 13; }
      if (n.over) text(R.abName(n.c.main) + '를 더 높게', 190, y);
      else if (!n.main && !n.sub) text('조건 달성!', 190, y, '#1f7a6a');
    });
  }

  // ───────── 컴백 ─────────
  function drawPick() {
    if (tall) return phone.pickConcept();
    rect(0, 0, 320, 180, COL.base);
    dark(60, 6, 200, 22, '컴백할 수 있어요');
    const list = R.pickList(state);
    const pages = Math.ceil(list.length / 2);
    const shown = list.slice(ui.pickPage * 2, ui.pickPage * 2 + 2);
    if (ui.pickIdx >= list.length) ui.pickIdx = 0;
    shown.forEach((id, i) => {
      const c = R.ENDING[id];
      const idx = ui.pickPage * 2 + i;
      const x = list.length === 1 ? 96 : 26 + i * 140;
      paper(x, 38, 128, 100, idx === ui.pickIdx ? COL.on : COL.paper);
      rect(x + 1, 39, 126, 4, c.color);
      textC(c.name, x + 64, 49);
      textC(R.abName(c.main) + ' ' + Math.floor(state.stats[c.main]), x + 64, 71);
      textC(R.abName(c.sub) + ' ' + Math.floor(state.stats[c.sub]), x + 64, 87);
      textC('예상 ' + R.rankOf(R.stageScore(state, id)) + '위', x + 64, 115, '#b8402a');
      hit('card' + idx, x, 38, 128, 100, () => { ui.pickIdx = idx; });
    });
    if (pages > 1) {
      const turn = d => { ui.pickPage = (ui.pickPage + d + pages) % pages; ui.pickIdx = ui.pickPage * 2; };
      button('prev', 4, 78, 18, 20, '<', '', () => turn(-1));
      button('nextPage', 298, 78, 18, 20, '>', '', () => turn(1));
      text((ui.pickPage + 1) + ' / ' + pages, 276, 155, COL.paper);
    }
    button('comeback', 100, 150, 120, 22, '이 컨셉으로 컴백', 'go', () => {
      R.doComeback(state, list[ui.pickIdx]);
      save();
    });
  }

  function drawStage() {
    if (tall) return phone.stage();
    const rec = state.comebacks[state.comebacks.length - 1];
    const c = R.ENDING[rec.id];
    S.draw(g, 'stage', ui.now);
    const beat = Math.floor(ui.now / 280);
    S.character(g, 52, 146 - (beat % 2) * 4, ['front', 'side', 'back', 'side'][beat % 4], beat % 4 === 3, 1);
    dark(4, 4, Math.max(128, width(c.name + ' 컴백 무대') + 16), 18, c.name + ' 컴백 무대');
    paper(96, 30, 212, 110);
    textC('음악방송', 202, 36);
    textC(rec.rank + '위!', 202, 53, '#b8402a', BIG);
    textC('무대 점수 ' + rec.score + '점', 202, 80, COL.mute);
    textC('팬 +' + R.fmtFans(rec.fans), 202, 96);
    textC('"' + rec.comment + '"', 202, 118);
    button('stageNext', 244, 156, 72, 20, state.week >= D.rules.weeks ? '5년의 끝' : '다음 주', 'go', () => {
      R.nextMonth(state);
      save();
    });
    hud();
  }

  // ───────── 엔딩 ─────────
  function drawEnding(id, comebacks, fans, preview) {
    if (tall) return phone.ending(id, comebacks, fans, preview);
    const t = R.endingTexts(id, comebacks, fans);
    rect(0, 0, 320, 180, t.color);
    for (let i = 0; i < 40; i++) rect((i * 83) % 320, (i * 47 + Math.floor(ui.now / 60)) % 96, 2, 2, 'rgba(255,255,255,.5)');
    rect(110, 92, 100, 4, 'rgba(0,0,0,.35)');
    S.character(g, 160, 94, 'front', false, 2);

    dark(8, 98, 304, 79);
    text(t.name, 14, 101, COL.on);
    t.lines.forEach((line, i) => text(line, 14, 117 + i * 13, COL.paper));
    text(t.summary, 14, 161, COL.teal);
    if (preview) {
      button('endClose', 250, 6, 62, 20, '닫기', '', () => { ui.screen = ui.endingPreview.back; ui.endingPreview = null; });
    } else {
      const min = Math.round(state.playMs / 60000);
      const pt = '플레이 ' + min + '분';
      text(pt, 306 - width(pt), 161, COL.mute);
      button('toTitle', 250, 6, 62, 20, '타이틀로', '', () => { ui.screen = 'title'; });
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

    if (ui.toast && ui.now < ui.toast.until) {
      const w = width(ui.toast.msg) + 16;
      dark(canvas.width / 2 - w / 2, tall ? 156 : 136, w, 18, ui.toast.msg, COL.on);
    }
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
    const W = tall ? 240 : 320, H = tall ? 420 : 180;
    if (canvas.width !== W) { canvas.width = W; canvas.height = H; }
    let k = Math.min(view.width * dpr / W, view.height * dpr / H);
    // 가로는 정수 배, 세로는 화면이 작아서 반 칸 단위까지 키웁니다
    k = Math.max(1, tall ? Math.floor(k * 2) / 2 : Math.floor(k));
    // PC 에서는 전체 화면이어도 화면에서 3배(가로 960px)까지만 키웁니다
    if (!tall && !window.matchMedia('(pointer:coarse)').matches) k = Math.min(k, Math.max(1, Math.floor(3 * dpr)));
    document.documentElement.style.setProperty('--k', String(k / dpr));   // 입력창 글씨가 게임 글씨와 같은 크기가 되게
    canvas.style.width = (W * k / dpr) + 'px';
    canvas.style.height = (H * k / dpr) + 'px';
  }

  function init(el, opts) {
    canvas = el;
    g = canvas.getContext('2d');
    extra = window.ExtraUI({
      D, C, R, S, ui, COL, BIG, SMALL, SAVE_KEY, rect, text, textC, wrap, dark, paper, hit, button, toast, save,
      g: () => g, state: () => state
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
