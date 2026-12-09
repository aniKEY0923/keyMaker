// 화면. 320 x 180 좌표, 누르기 하나. 배치는 기획메모.html 의 목업(제안 56~65)을 따릅니다.
(function () {
  const D = window.DATA, C = window.CHARACTER, R = window.Rules, S = window.Scenes;
  const SAVE_KEY = 'mmkiwoogi-proto-save-v1';
  const FONT = '12px Galmuri11, "Malgun Gothic", sans-serif';
  const BIG = '24px Galmuri11, "Malgun Gothic", sans-serif';

  const COL = {
    base: '#151236', paper: '#fffdf5', ink: '#1c1724', on: '#ffd66b', go: '#ff9a5c',
    dark: 'rgba(21,18,54,.92)', edge: '#3a3480', mute: '#8a84a0', teal: '#5fd0bd'
  };

  let canvas, g;
  let state = null;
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
      return s && s.v === 1 ? s : null;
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
    g.fillText(t, Math.round(x), Math.round(y) + (font === BIG ? 21 : 11));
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
    textC(label, x + w / 2, y + Math.floor((h - 12) / 2), style === 'lk' ? '#6a6480' : COL.ink);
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

  function weekSlots(selected, fn) {
    for (let i = 0; i < D.rules.slots; i++) {
      const x = 104 + i * 54;
      const id = state.plan[i];
      paper(x, 4, 52, 18, i === selected ? COL.on : COL.paper);
      textC(id ? R.SCHED[id].short : (i + 1) + '주', x + 26, 7, id ? COL.ink : COL.mute);
      if (fn) hit('week' + i, x, 4, 52, 18, () => fn(i));
    }
  }

  // ───────── 타이틀 ─────────
  function drawTitle() {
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
    });
    button('dex', 110, 126, 100, 20, '도감 (준비 중)', 'lk', () => toast('도감은 2단계에서 열려요'));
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
  }

  function enterGame() {
    ui.screen = 'game';
    ui.showPlan = ui.showStatus = ui.broadcast = false;
    ui.scene = null;
    ui.bubble = null;
    ui.sel = 0;
    ui.pickIdx = ui.pickPage = 0;
  }

  // ───────── 홈 ─────────
  const pick = a => a[Math.floor(Math.random() * a.length)];
  function homeLine() {
    const L = C.lines;
    if (state.comeback && state.comeback.month === state.month) return pick(L.comeback);
    if (state.stamina <= D.temp.careStamina) return pick(L.tired);
    if (state.mood <= D.temp.careMood) return pick(L.sad);
    if (state.restQueue.length) return state.restQueue[0] === 'sick' ? L.sick : L.burnout;
    return pick(L.home);
  }

  function drawHome() {
    S.draw(g, 'home', ui.now);
    const d = R.dateLabel(state.month);
    dark(4, 4, 96, 18, d.year + '년차 ' + d.mon + '월');
    weekSlots(-1, () => openPlan());
    if (!ui.bubble || ui.bubble.month !== state.month) ui.bubble = { text: homeLine(), month: state.month };
    const bob = Math.floor(ui.now / 600) % 2;
    S.character(g, 150, 146 - bob, 'front', false, 1);
    const b = bubble(150, 74, ui.bubble.text);
    hit('bubble', b.x, b.y, b.w, b.h, () => { ui.bubble = { text: homeLine(), month: state.month }; });
    hud();
    button('plan', 144, 156, 48, 20, '스케줄', 'go', openPlan);
    button('status', 196, 156, 36, 20, '상태', '', () => { ui.showStatus = true; });
    button('snack', 236, 156, 36, 20, '간식', 'lk', () => toast('간식은 2단계에서'));
    button('praise', 276, 156, 40, 20, '칭찬', state.praised ? 'lk' : '', () => {
      if (!R.praise(state)) return toast('칭찬은 달마다 한 번');
      ui.bubble = { text: pick(C.lines.praised), month: state.month };
      toast('기분 +' + D.temp.praiseMood);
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
    if (!id) return ['스케줄을 누르면 고른 주에 들어가요.'];
    const s = R.SCHED[id];
    const name = (s.broadcast ? '방송 출연: ' : '') + s.name;
    const gains = Object.keys(s.points).map(k => R.abName(k) + '+' + (Math.round(s.points[k] * D.rules.gainRate * 10) / 10));
    const sign = v => (v > 0 ? '+' : '') + v;
    return [
      name,
      gains.length ? gains.join('  ') : '능력은 오르지 않아요',
      '체력 ' + sign(s.stamina) + ', 기분 ' + sign(s.mood) + (s.fans ? ', 팬 증가' : '')
    ];
  }

  function drawPlan() {
    rect(0, 0, 320, 180, COL.base);
    dark(4, 4, 96, 18, R.dateLabel(state.month).mon + '월 스케줄');
    weekSlots(ui.sel, i => { ui.sel = i; ui.preview = state.plan[i]; ui.note = ''; ui.broadcast = false; });

    D.tabs.forEach((t, i) => button('tab_' + t.id, 4, 28 + i * 24, 60, 20, t.name, ui.tab === t.id ? 'on' : '', () => {
      ui.tab = t.id; ui.broadcast = false;
    }));
    button('back', 4, 108, 60, 20, '집으로', '', () => { ui.showPlan = false; });

    const daily = ui.tab === 'daily';
    let items = D.schedules.filter(s => s.tab === ui.tab && !s.broadcast).map(s => ({ s }));
    if (ui.tab === 'act') items.unshift({ group: true });
    items.forEach((it, i) => {
      const x = i % 2 ? 196 : 72;
      const y = daily ? 28 + Math.floor(i / 2) * 21 : 28 + Math.floor(i / 2) * 30;
      const h = daily ? 18 : 26;
      if (it.group) {
        button('broadcast', x, y, 120, h, '방송 출연', ui.broadcast ? 'on' : '', () => { ui.broadcast = !ui.broadcast; });
        return;
      }
      const s = it.s;
      const open = R.isUnlocked(state, s.id);
      const label = (s.button || s.name) + (open ? '' : ' (잠김)');
      button('s_' + s.id, x, y, 120, h, label, !open ? 'lk' : ui.preview === s.id ? 'on' : '', () => chooseSchedule(s.id));
    });

    const py = daily ? 112 : 92;
    const ph = 42;
    paper(72, py, 244, ph);
    let lines = previewLines(ui.preview);
    if (ui.note) lines = [lines[0], ui.note];
    lines.forEach((t, i) => text(t, 77, py + 3 + i * 13, ui.note && i === 1 ? '#b8402a' : COL.ink));

    if (ui.broadcast && ui.tab === 'act') {
      hit('shade', 72, 28, 244, 112, () => { ui.broadcast = false; });
      rect(70, 54, 248, 82, COL.base); frame(70, 54, 248, 82, COL.on);
      text('어느 방송에 나갈까요?', 78, 59, COL.paper);
      D.schedules.filter(s => s.broadcast).forEach((s, i) => {
        button('s_' + s.id, 76 + i * 80, 76, 74, 20, s.name, '', () => chooseSchedule(s.id));
        // 가장 많이 오르는 능력
        const top = Object.keys(s.points).sort((a, b) => s.points[b] - s.points[a])[0];
        textC(R.abName(top) + ' ↑', 113 + i * 80, 100, COL.paper);
      });
    }

    hud();
    const hasLast = !!state.lastPlan;
    button('last', 144, 156, 92, 20, '지난 달 그대로', hasLast ? '' : 'lk', () => {
      if (!R.fillLast(state)) return toast('지난 달이 아직 없어요');
      ui.sel = 0; ui.preview = state.plan[0]; save();
    });
    button('start', 244, 156, 72, 20, '한 달 시작', R.canStart(state) ? 'go' : 'lk', () => {
      if (!R.startMonth(state)) return toast('네 주를 모두 채워 주세요');
      ui.showPlan = false;
      ui.scene = null;
      save();
    });
  }

  // ───────── 한 달 구경 ─────────
  const ENTER_MS = 800, CARE_MS = 3200, ACT_MS = 2300;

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
    else if (res.stars) sc.line = D.actLines[res.id][res.stars - 1];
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
    if (!sc) { rect(0, 0, 320, 180, COL.base); return; }
    const res = sc.res;
    const kind = res ? res.kind : sc.next.kind;
    const id = res ? res.id : sc.next.id;
    const place = kind === 'sched' ? R.SCHED[id].place : 'bed';
    const title = kind === 'sick' ? '앓아눕기' : kind === 'burnout' ? '번아웃' : R.SCHED[id].name;
    S.draw(g, place, ui.now);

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
    S.character(g, x, y, dir, flip, 1);

    const d = R.dateLabel(state.month);
    const week = sc.index + 1;
    dark(4, 4, Math.max(128, width(d.mon + '월 ' + week + '주 ' + title) + 16), 18, d.mon + '월 ' + week + '주 ' + title);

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
        dark(110, 28, 100, 18);
        for (let i = 0; i < 3; i++) textC('★', 135 + i * 25, 31, i < res.stars ? COL.on : COL.edge);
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
    for (const n of state.run.news) {
      if (n.type === 'comebackNow') out.push({ t: '이번 달은 컴백!', c: '#b8402a' });
      if (n.type === 'comebackNext') out.push({ t: '다음 달 끝에 컴백해요!', c: '#b8402a' });
      if (n.type === 'unlock') out.push({ t: R.SCHED[n.id].short + ' 스케줄이 열렸어요', c: '#1f7a6a' });
      if (n.type === 'sick') out.push({ t: '앓아누웠어요' });
      if (n.type === 'burnout') out.push({ t: '번아웃이 왔어요 (' + state.burnouts + '번째)' });
    }
    return out;
  }

  function drawStats(withDelta) {
    rect(0, 0, 320, 180, COL.base);
    dark(4, 4, 96, 18, withDelta ? R.dateLabel(state.month).mon + '월 결과' : '상태');
    D.abilities.forEach((a, i) => {
      const y = 28 + i * 21;
      const v = state.stats[a.id];
      text(a.name, 6, y, COL.paper);
      gauge(58, y + 3, 86, v, a.color);
      text(String(Math.floor(v)), 149, y, COL.paper);
      if (withDelta) {
        const diff = Math.round((v - state.run.stats[a.id]) * 10) / 10;
        if (diff > 0) text('+' + diff, 172, y, COL.on);
      }
    });
    if (withDelta) {
      paper(204, 28, 112, 122);
      textC('이달의 소식', 260, 33);
      rect(210, 47, 100, 1, COL.mute);
      let y = 52;
      for (const n of newsLines()) {
        for (const line of wrap(n.t, 102)) { if (y > 136) break; text(line, 210, y, n.c); y += 13; }
        y += 4;
      }
    }
    hud();
    if (withDelta) {
      const cb = state.comeback && state.comeback.month === state.month;
      button('next', 244, 156, 72, 20, cb ? '컴백 무대로' : state.month >= D.rules.months ? '5년의 끝' : '다음 달', 'go', () => {
        R.afterResult(state);
        ui.pickIdx = ui.pickPage = 0;
        save();
      });
    } else button('close', 244, 156, 72, 20, '닫기', 'go', () => { ui.showStatus = false; });
  }

  // ───────── 컴백 ─────────
  function drawPick() {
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
    button('stageNext', 244, 156, 72, 20, state.month >= D.rules.months ? '5년의 끝' : '다음 달', 'go', () => {
      R.nextMonth(state);
      save();
    });
    hud();
  }

  // ───────── 엔딩 ─────────
  function drawEnding(id, comebacks, fans, preview) {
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
    if (ui.screen === 'title') drawTitle();
    else if (ui.screen === 'preview') {
      const p = ui.endingPreview;
      drawEnding(p.id, p.comebacks, p.fans, true);
    } else if (state.phase === 'home') {
      if (ui.showPlan) drawPlan(); else if (ui.showStatus) drawStats(false); else drawHome();
    } else if (state.phase === 'watch') drawWatch();
    else if (state.phase === 'result') drawStats(true);
    else if (state.phase === 'pick') drawPick();
    else if (state.phase === 'stage') drawStage();
    else if (state.phase === 'ending') drawEnding(state.ending, state.comebacks.length, state.fans, false);

    if (ui.toast && ui.now < ui.toast.until) {
      const w = width(ui.toast.msg) + 16;
      dark(160 - w / 2, 136, w, 18, ui.toast.msg, COL.on);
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
  const keyNow = () => ui.screen + (state ? state.phase : '') + ui.showPlan + ui.showStatus;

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

  function fit() {
    const dpr = window.devicePixelRatio || 1;
    const k = Math.max(1, Math.floor(Math.min(window.innerWidth * dpr / 320, window.innerHeight * dpr / 180)));
    canvas.style.width = (320 * k / dpr) + 'px';
    canvas.style.height = (180 * k / dpr) + 'px';
  }

  function init(el, opts) {
    canvas = el;
    g = canvas.getContext('2d');
    fit();
    window.addEventListener('resize', fit);
    canvas.addEventListener('pointerdown', e => {
      const r = canvas.getBoundingClientRect();
      tapAt((e.clientX - r.left) * 320 / r.width, (e.clientY - r.top) * 180 / r.height);
      e.preventDefault();
    });
    window.addEventListener('beforeunload', () => { if (ui.screen === 'game') save(); });

    const font = new FontFace('Galmuri11', 'url(' + window.FONT_DATA + ')');
    return font.load().then(f => document.fonts.add(f)).catch(() => {}).then(() => {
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
