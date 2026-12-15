// 확인용 개발 메뉴. 화면 오른쪽 아래 "개발" 버튼이나 ` 키로 엽니다.
(function () {
  const D = window.DATA, R = window.Rules, UI = window.UI;

  const css = document.createElement('style');
  css.textContent = `
    #devBtn{position:fixed;right:4px;bottom:4px;font-size:11px;opacity:.35;padding:2px 6px;z-index:3}
    #dev{position:fixed;right:4px;top:4px;bottom:28px;width:260px;overflow:auto;background:#fffdf5;color:#1c1724;border:2px solid #1c1724;padding:8px;font:13px/1.5 "Malgun Gothic",sans-serif;z-index:3}
    #dev h4{margin:10px 0 4px;font-size:13px}
    #dev input[type=number]{width:76px}
    #dev label{display:flex;justify-content:space-between;gap:6px}
    #dev button{margin:2px 2px 2px 0}
    #dev select{max-width:100%}
    #dev .info{white-space:pre-wrap;background:#eee9f6;padding:4px}`;
  document.head.appendChild(css);

  const btn = document.createElement('button');
  btn.id = 'devBtn';
  btn.textContent = '개발';
  const box = document.createElement('div');
  box.id = 'dev';
  box.hidden = true;
  document.body.append(btn, box);

  const toggle = () => { box.hidden = !box.hidden; if (!box.hidden) render(); };
  btn.onclick = toggle;
  window.addEventListener('keydown', e => { if (e.key === '`') toggle(); });

  function el(tag, props, ...kids) {
    const n = Object.assign(document.createElement(tag), props || {});
    n.append(...kids);
    return n;
  }

  function reset() {
    Object.assign(UI.ui, { showPlan: false, showStatus: false, showGift: false, broadcast: false, scene: null, bubble: null, pickIdx: 0, pickPage: 0 });
  }

  // 달만 넘깁니다(능력은 그대로)
  function jump(n) {
    const s = UI.state;
    for (let i = 0; i < n && s.phase !== 'ending'; i++) R.nextMonth(s);
    if (s.comeback && s.comeback.week < s.week) s.comeback = null;
    reset(); UI.save(); render();
  }

  // 아무 스케줄이나 골라 실제 규칙대로 진행합니다. 지치면 푹 자기
  function auto(n) {
    const s = UI.state;
    for (let i = 0; i < n && s.phase !== 'ending'; i++) {
      if (s.phase === 'home') {
        const open = D.schedules.filter(x => x.id !== 'sleep' && R.isUnlocked(s, x.id));
        s.plan = s.plan.map(() => open[Math.floor(Math.random() * open.length)].id);
        R.startMonth(s);
      }
      if (s.phase === 'watch') {
        while (s.slot < D.rules.slots) R.playSlot(s, R.peekSlot(s).care);
        R.finishMonth(s);
      }
      if (s.phase === 'result') R.afterResult(s);
      if (s.phase === 'pick') R.doComeback(s, R.pickList(s)[0]);
      if (s.phase === 'stage') R.nextMonth(s);
    }
    reset(); UI.save(); render();
  }

  // 조건을 건너뛰고 컴백 고르기 화면을 바로 엽니다
  function forceComeback() {
    const s = UI.state;
    if (s.phase !== 'home') return alert('집 화면에서 눌러 주세요');
    const used = s.comebacks.map(c => c.id);
    const list = R.CONCEPTS.filter(c => !used.includes(c.id))
      .sort((a, b) => R.stageScore(s, b.id) - R.stageScore(s, a.id)).slice(0, 4).map(c => c.id);
    if (!list.length) return alert('남은 컨셉이 없어요');
    s.comeback = { week: s.week, list };
    s.phase = 'pick';
    reset(); UI.save(); toggle();
  }

  function render() {
    box.textContent = '';
    const s = UI.state;
    box.append(el('button', { textContent: '닫기', onclick: toggle }),
      el('button', { textContent: '타이틀로', onclick: () => { UI.ui.screen = 'title'; render(); } }));

    const unlock = el('input', { type: 'checkbox', checked: !!window.UNLOCK_ALL });
    unlock.onchange = () => { window.UNLOCK_ALL = unlock.checked; };
    box.append(el('h4', { textContent: '디버그' }), el('label', {}, '잠긴 요소 모두 열기', unlock));

    if (s && UI.ui.screen === 'game') {
      const d = R.dateLabel(s.week);
      const judge = R.ENDING[R.judge(s)].name;
      box.append(el('div', { className: 'info', textContent:
        `${s.week}번째 주 (${d.year}년차 ${d.mon}월 ${d.week}주), 상태 ${s.phase}\n컴백 ${s.comebacks.length}번, 번아웃 ${s.burnouts}, 앓음 ${s.sickCount}\n플레이 ${(s.playMs / 60000).toFixed(1)}분\n지금 끝나면: ${judge}` }));

      box.append(el('h4', { textContent: '외출 선물' }),
        el('button', { textContent: '외출 선물 받아 보기', onclick: () => { if (s.phase !== 'home') return alert('집 화면에서 눌러 주세요'); s.outing = { week: s.week, ability: R.rankedAbilities(s)[0] }; reset(); UI.save(); toggle(); } }));

      box.append(el('h4', { textContent: '연말 시상식' }),
        el('button', { textContent: '연말 시상식과 콘서트 보기', onclick: () => { if (s.phase !== 'home') return alert('집 화면에서 눌러 주세요'); s.ceremony = R.makeCeremony(s); reset(); UI.save(); toggle(); } }));

      box.append(el('h4', { textContent: '컴백' }),
        el('button', { textContent: '지금 컴백해 보기', onclick: forceComeback }));

      box.append(el('h4', { textContent: '주 건너뛰기' }),
        ...[1, 4, 52].map(n => el('button', { textContent: `자동 ${n}주`, onclick: () => auto(n) })),
        el('button', { textContent: '자동 끝까지', onclick: () => auto(999) }),
        el('br'),
        ...[1, 52].map(n => el('button', { textContent: `날짜만 +${n}`, onclick: () => jump(n) })));

      box.append(el('h4', { textContent: '능력치 바꾸기' }));
      const field = (name, get, set) => {
        const input = el('input', { type: 'number', value: get() });
        input.onchange = () => { set(Number(input.value) || 0); UI.save(); render(); };
        box.append(el('label', {}, name, input));
      };
      D.abilities.forEach(a => field(a.name, () => s.stats[a.id], v => { s.stats[a.id] = Math.max(0, Math.min(100, v)); }));
      field('체력', () => s.stamina, v => { s.stamina = Math.max(0, Math.min(100, v)); });
      field('기분', () => s.mood, v => { s.mood = Math.max(0, Math.min(100, v)); });
      field('친밀도', () => R.affinityOf(s), v => { s.affinity = Math.max(0, Math.min(100, v)); });
      field('팬', () => s.fans, v => { s.fans = Math.max(0, v); });
      field('번아웃 횟수', () => s.burnouts, v => { s.burnouts = Math.max(0, v); });
    } else {
      box.append(el('p', { textContent: '게임을 시작하면 달 건너뛰기와 능력치 바꾸기가 나옵니다.' }));
    }

    box.append(el('h4', { textContent: '엔딩 미리보기' }));
    const sel = el('select', {}, ...D.endings.map(e => el('option', { value: e.id, textContent: e.name })));
    const cb = el('select', {}, ...[0, 1, 2, 3].map(n => el('option', { value: n, textContent: `컴백 ${n}번` })));
    cb.value = '3';
    const fans = el('select', {}, ...[300000, 800000, 1500000].map(n => el('option', { value: n, textContent: `팬 ${R.fmtFans(n)}` })));
    const show = () => {
      const back = UI.ui.screen === 'preview' ? UI.ui.endingPreview.back : UI.ui.screen;
      UI.ui.endingPreview = { id: sel.value, comebacks: Number(cb.value), fans: Number(fans.value), back };
      UI.ui.screen = 'preview';
    };
    if (UI.ui.endingPreview) sel.value = UI.ui.endingPreview.id;
    sel.onchange = cb.onchange = fans.onchange = show;
    box.append(sel, el('br'), cb, fans, el('br'), el('button', { textContent: '보기', onclick: show }));
  }

  // 화면 찍기용: index.html?shot=home 처럼 열면 그 화면을 바로 보여 줍니다(저장은 안 건드림)
  window.DevShot = function (name) {
    if (!name) return;
    UI.ui.noSave = true;
    UI.ui.toast = null;
    if (name === 'title') return;
    if (name === 'profile') return window.Profile.ask(() => {});
    const s = R.newState();
    UI.state = s;
    UI.enterGame();
    Object.assign(s.stats, { perf: 56, myst: 41, soc: 36, cute: 33, scary: 18, humor: 22 });
    s.fans = 320000; s.week = 29; s.stamina = 60; s.mood = 80;
    s.lastPlan = ['photo', 'variety', 'vocal', 'bath', 'dance', 'music', 'sleep'];
    if (name === 'home') s.plan = s.lastPlan.slice();
    if (['plan', 'broadcast', 'daily'].includes(name)) {
      s.plan = ['photo', 'variety', 'vocal', null, null, null, null];
      UI.openPlan();
      UI.ui.tab = name === 'daily' ? 'daily' : 'act';
      UI.ui.preview = name === 'daily' ? 'garden' : 'concert';
      UI.ui.broadcast = name === 'broadcast';
    }
    if (name === 'status') UI.ui.showStatus = true;
    if (name === 'birthday') { s.week = 105; }
    if (name === 'gift') { s.player = { name: '친구', month: 4, day: 8 }; s.affinity = 50; }
    if (name === 'great' || name === 'fail') {
      s.plan = ['dance', 'variety', 'vocal', 'bath', 'dance', 'radio', 'sleep'];
      R.startMonth(s);
      R.setRng(() => name === 'great' ? 0.01 : 0.99);
      const res = R.playSlot(s, false);
      UI.ui.scene = { index: 0, t: 900, stage: 'act', next: { kind: 'sched', id: 'dance' }, res, line: (name === 'great' ? D.workGreat : D.workFail)[0] };
    }
    if (['watch', 'care', 'result', 'pick', 'stage'].includes(name)) {
      s.plan = ['music', 'variety', 'vocal', 'bath', 'dance', 'radio', 'sleep'];
      if (name === 'care') s.stamina = 20;
      R.startMonth(s);
    }
    if (['result', 'pick', 'stage'].includes(name)) {
      while (s.slot < D.rules.slots) R.playSlot(s, false);
      R.finishMonth(s);
    }
    if (['pick', 'stage'].includes(name)) { s.week = s.comeback.week; R.afterResult(s); }
    if (name === 'stage') R.doComeback(s, R.pickList(s)[0]);
    if (name === 'vacation') { s.vacation = { pending: true, id: null }; s.restQueue = ['burnout', 'burnout']; }
    if (name === 'ceremony' || name === 'ceremony2') { s.comebacks = [{ week: 20, id: 'badlove', rank: 2 }]; s.affinity = 70; s.ceremony = R.makeCeremony(s); UI.ui.cerStep = name === 'ceremony' ? 1 : 5; UI.ui.cerWeek = s.week; }
    if (name === 'ending') { s.comebacks = [{ id: 'badlove' }, { id: 'gasoline' }, { id: 'unreal' }]; s.fans = 1200000; s.phase = 'ending'; s.ending = 'badlove'; s.playMs = 31 * 60000; }
  };
})();
