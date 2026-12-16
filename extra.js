// 도감, 선물, 외출 선물 화면. 가로(320 x 180)와 폰 세로(240 x 420)를 함께 그립니다
(function () {
  // 도감 기록은 게임 저장과 따로 남깁니다. 후속작 KEY:VERSE 가 이 기록을 읽을 예정입니다
  const DEX_KEY = 'keymaker-dex-v1';

  window.ExtraUI = function (h) {
    const { D, C, R, S, ui, COL, BIG, SMALL, rect, text, textC, wrap, dark, paper, hit, button, toast, save } = h;
    const g = () => h.g();
    const st = () => h.state();
    // 자동 시험은 저장 이름이 달라서 실제 도감을 건드리지 않습니다
    const dexKey = () => ui.saveKey === h.SAVE_KEY ? DEX_KEY : ui.saveKey + '-dex';

    function loadDex() {
      try { return JSON.parse(localStorage.getItem(dexKey())) || {}; } catch (e) { return {}; }
    }
    // 엔딩에 닿으면 한 번 기록합니다
    function record() {
      const s = st();
      if (!s || s.phase !== 'ending' || s.dexSaved || ui.noSave) return;
      const dex = loadDex();
      const old = dex[s.ending];
      dex[s.ending] = { count: (old ? old.count : 0) + 1, comebacks: s.comebacks.length, fans: s.fans };
      try { localStorage.setItem(dexKey(), JSON.stringify(dex)); } catch (e) { return; }
      s.dexSaved = true;
      save();
    }

    // ───────── 도전과제 [기획 제안 38] (밤작업 12/18) ─────────
    // 판을 넘어 남습니다. 저장 키는 도감처럼 시험과 따로
    const achKey = () => ui.saveKey === h.SAVE_KEY ? 'keymaker-ach-v1' : ui.saveKey + '-ach';
    function loadAch() {
      try { return JSON.parse(localStorage.getItem(achKey())) || { got: {}, awards: [] }; } catch (e) { return { got: {}, awards: [] }; }
    }
    let achCache = null;
    const achOn = () => D.extras && D.extras.achieve && D.achievements;
    // 이룬 것을 찾아 기록하고, 새로 이룬 것은 알림 줄에 넣습니다. 매 화면 부릅니다(가벼운 검사뿐)
    function checkAch() {
      const s = st();
      if (!achOn() || !s || ui.noSave) return;
      if (!achCache || achCache.key !== achKey()) { achCache = loadAch(); achCache.key = achKey(); }
      const A = achCache, now = [];
      const give = id => { if (!A.got[id]) { A.got[id] = { at: Date.now() }; now.push(id); } };
      if (s.comebacks.some(c => c.rank === 1)) give('first1');
      if (s.did && s.did.concert) give('concert');
      if (s.fans >= 1000000) give('million');
      const names = s.awardNames || [];
      if (names.includes('올해의 가수상')) give('grand');
      let changed = false;
      names.forEach(n => { if (!A.awards.includes(n)) { A.awards.push(n); changed = true; } });
      if (A.awards.length >= 6) give('awards6');
      if (s.phase === 'ending' && !s.sickCount && !s.burnouts) give('safe');
      if (s.did && D.schedules.every(x => s.did[x.id])) give('allSched');
      if ((s.greats || 0) >= 10) give('great10');
      if (R.AB.some(k => s.stats[k] >= 100)) give('oneWell');
      if (s.perfectStage) give('perfect');
      const ends = Object.keys(loadDex()).length;
      if (ends >= Math.ceil(D.endings.length / 2)) give('half');
      if (ends >= D.endings.length) give('allEnd');
      if (now.length || changed) {
        try { localStorage.setItem(achKey(), JSON.stringify(A)); } catch (e) {}
      }
      now.forEach(id => { ui.achQueue = (ui.achQueue || []).concat(id); });
    }
    // 화면 위쪽 가운데에 '도전과제 달성!' 띠. 하나씩 2.4초
    function achBanner(tall) {
      const q = ui.achQueue;
      if (!q || !q.length) return;
      if (!ui.achShow || ui.achShow.id !== q[0]) { ui.achShow = { id: q[0], t0: ui.now }; if (window.Sfx) window.Sfx.play('achieve'); }
      const t = ui.now - ui.achShow.t0, LIFE = 2400;
      if (t > LIFE) { ui.achQueue = q.slice(1); ui.achShow = null; return; }
      const a = D.achievements.find(x => x.id === q[0]);
      const W = tall ? 240 : 640, bw = tall ? 200 : 300, bh = tall ? 30 : 40;
      const slide = t < 200 ? (1 - t / 200) : t > LIFE - 200 ? (t - (LIFE - 200)) / 200 : 0;
      const bx = (W - bw) / 2, by = (tall ? 6 : 8) - Math.round(slide * (bh + 10));
      dark(bx, by, bw, bh);
      h.icon('cup', bx + (tall ? 8 : 12), by + (tall ? 8 : 10), '#ffd66b', tall ? 2 : 3);
      text('도전과제 달성!', bx + (tall ? 26 : 40), by + (tall ? 3 : 6), '#ffd66b');
      text(a.name, bx + (tall ? 26 : 40), by + (tall ? 16 : 22), COL.paper);
    }

    // 위쪽 띠에 방과 키 (폰 세로)
    function band(tall) {
      if (!tall) return h.band(240);
      const c = g();
      c.save();
      c.beginPath(); c.rect(0, 0, 240, 80); c.clip(); c.translate(-40, -56);
      S.draw(c, 'home', ui.now);
      c.restore();
      S.character(c, 120, 78 - Math.floor(ui.now / 600) % 2, 'front', false, 1);
      h.trim(0, 80, 240);
    }

    function dex(tall) {
      const W = tall ? 240 : 640, H = tall ? 420 : 360;
      const have = loadDex();
      h.backdrop(0, 0, W, H);
      const n = D.endings.filter(e => have[e.id]).length;
      const achN = achOn() ? D.achievements.filter(a => loadAch().got[a.id]).length : 0;
      dark(8, 8, tall ? 110 : 130, 22, ui.dexAch && achOn() ? '도전과제 ' + achN + ' / ' + D.achievements.length : '도감 ' + n + ' / ' + D.endings.length);
      button('dexBack', W - (tall ? 70 : 100), 8, tall ? 62 : 92, tall ? 20 : 24, '닫기', 'go', () => { ui.screen = 'title'; });
      // 도전과제 탭(밤작업 12/18)
      if (achOn()) {
        button('dexTab', tall ? 122 : 146, 8, tall ? 44 : 100, tall ? 20 : 24, ui.dexAch ? '엔딩' : (tall ? '과제' : '도전과제'), '', () => { ui.dexAch = !ui.dexAch; });
        if (ui.dexAch) return achList(tall);
      }
      const cols = tall ? 2 : 6, cw = tall ? 112 : 96, ch = tall ? 27 : 44, gx = tall ? 6 : 8, gy = tall ? 4 : 10;
      const x0 = Math.floor((W - cols * cw - (cols - 1) * gx) / 2);
      D.endings.forEach((e, i) => {
        const x = x0 + (i % cols) * (cw + gx);
        const y = (tall ? 36 : 52) + Math.floor(i / cols) * (ch + gy);
        const got = have[e.id];
        paper(x, y, cw, ch, got ? COL.paper : '#5a5488');
        if (got) rect(x + 1, y + 1, cw - 2, tall ? 3 : 5, e.color);
        textC(got ? e.name : '???', x + cw / 2, y + Math.floor((ch - 10) / 2) + (tall ? 0 : 2), got ? COL.ink : '#c8c4e0');
        hit('dex_' + e.id, x, y, cw, ch, () => {
          if (!got) return toast('아직 만나지 못한 키예요');
          ui.endingPreview = { id: e.id, comebacks: got.comebacks, fans: got.fans, back: 'dex' };
          ui.screen = 'preview';
        });
      });
    }
    // 도전과제 목록: 이룬 것은 금색 트로피, 못 이룬 것은 흐리게
    function achList(tall) {
      const W = tall ? 240 : 640;
      const A = loadAch();
      const got = D.achievements.filter(a => A.got[a.id]).length;
      const cols = tall ? 1 : 2, cw = tall ? 224 : 304, ch = tall ? 28 : 42, gx = 8, gy = tall ? 2 : 6;
      const x0 = Math.floor((W - cols * cw - (cols - 1) * gx) / 2), y0 = tall ? 36 : 40;
      D.achievements.forEach((a, i) => {
        const x = x0 + (i % cols) * (cw + gx), y = y0 + Math.floor(i / cols) * (ch + gy);
        const ok = !!A.got[a.id];
        paper(x, y, cw, ch, ok ? COL.paper : '#5a5488');
        h.icon('cup', x + 6, y + (tall ? 8 : 12), ok ? '#e8a020' : '#7a74a8', tall ? 2 : 3);
        text(a.name, x + (tall ? 22 : 30), y + (tall ? 2 : 6), ok ? '#b8402a' : '#c8c4e0');
        text(a.desc, x + (tall ? 22 : 30), y + (tall ? 14 : 22), ok ? COL.ink : '#9a94c0');
      });
    }
    // ───────── 선물 ─────────
    const canGive = () => window.UNLOCK_ALL || st().gaveWeek !== st().week;

    function give(item) {
      const s = st();
      if (!canGive()) return toast('선물은 일주일에 한 번');
      const r = R.giveGift(s, item.id);
      if (window.Sfx) window.Sfx.play('present');
      ui.showGift = false;
      ui.bubble = { text: r.line, week: s.week };
      toast(r.effect);
      save();
    }

    function giftMenu(tall) {
      const W = tall ? 240 : 640, H = tall ? 420 : 360;
      const s = st();
      h.backdrop(0, 0, W, H);
      band(tall);
      dark(8, 8, 70, 22, '선물');
      button('giftClose', W - (tall ? 76 : 100), 8, tall ? 72 : 92, tall ? 20 : 24, '닫기', 'go', () => { ui.showGift = false; });
      if (!canGive()) dark(8, 36, tall ? 150 : 170, 22, '이번 주는 이미 줬어요', COL.on);

      let y = tall ? 90 : 150;
      [['food', '음식'], ['thing', '물건']].forEach(([kind, label]) => {
        const list = D.giftItems.filter(x => x.kind === kind);
        text(label, 10, tall ? y : y + 8, COL.on);
        if (tall) y += 16;
        list.forEach((x, i) => {
          const cols = tall ? 2 : 4;
          const bx = (tall ? 8 : 64) + (i % cols) * (tall ? 114 : 130);
          const by = y + Math.floor(i / cols) * (tall ? 26 : 34);
          button('give_' + x.id, bx, by, tall ? 108 : 120, tall ? 21 : 26, x.name, canGive() ? '' : 'lk', () => give(x));
        });
        y += Math.ceil(list.length / (tall ? 2 : 4)) * (tall ? 26 : 34) + 6;
      });

      // 받은 선물: 가장 최근 것부터
      const got = (s.gifts || []).map(x => x.item).reverse();
      const py = tall ? y + 8 : 244;
      const ph = H - py - 8;
      paper(8, py, W - 16, ph);
      text('받은 선물 ' + got.length + '개', 18, py + 8, '#b8402a');
      const lines = got.length ? wrap(got.join(', '), W - 40) : ['아직 없어요'];
      lines.slice(0, Math.floor((ph - 26) / 14)).forEach((l, i) => text(l, 18, py + 26 + i * 14, COL.ink));
    }

    // ───────── 외출 선물: 키 혼자 다녀와서 건넵니다 ─────────
    function outing(tall) {
      const W = tall ? 240 : 640;
      const s = st();
      const o = s.outing;
      const gift = D.outing.gifts[o.ability];
      const mid = W / 2;
      ui.hits = [];
      const c = g();
      if (tall) {
        c.save(); c.beginPath(); c.rect(0, 0, W, 180); c.clip(); c.translate(-40, 0); S.draw(c, 'home', ui.now); c.restore();
        h.backdrop(0, 180, W, 240); h.trim(0, 178, W);
        for (let i = 0; i < 24; i++) rect((i * 83) % W, (i * 47 + Math.floor(ui.now / 50)) % 120, 3, 3, ['#ff9ac0', '#ffd66b'][i % 2]);
        paper(mid - 110, 8, 220, 46);
        textC('다녀왔어! ...아, 맞다!', mid, 15, COL.mute);
        textC('"' + gift.line + '"', mid, 33, '#b8402a');
        S.character(c, mid - 36, 150 - Math.floor(ui.now / 300) % 2 * 3, 'front', false, 1);
        const bx = mid + 14, by = 122 - Math.floor(ui.now / 400) % 2 * 2;
        rect(bx, by + 8, 40, 24, '#d8508f'); rect(bx - 3, by + 2, 46, 8, '#e8709f');
        rect(bx + 17, by + 2, 6, 30, '#ffd66b'); rect(bx + 10, by - 4, 8, 6, '#ffd66b'); rect(bx + 22, by - 4, 8, 6, '#ffd66b');
        dark(mid - 80, 220, 160, 18, gift.item);
        button('outing', mid - 50, 262, 100, 30, '고마워!', 'go', take);
        return;
      }
      h.bg('home', ui.now);
      for (let i = 0; i < 48; i++) rect((i * 83) % W, (i * 47 + Math.floor(ui.now / 50)) % 240, 4, 4, ['#ff9ac0', '#ffd66b'][i % 2]);
      paper(180, 12, 280, 70);
      textC('다녀왔어! ...아, 맞다!', mid, 24, COL.mute);
      textC('"' + gift.line + '"', mid, 52, '#b8402a');
      h.who(250, 292 - Math.floor(ui.now / 300) % 2 * 6);
      const bx = 350, by = 244 - Math.floor(ui.now / 400) % 2 * 4;
      rect(bx, by + 16, 80, 48, '#d8508f'); rect(bx - 6, by + 4, 92, 16, '#e8709f');
      rect(bx + 34, by + 4, 12, 60, '#ffd66b'); rect(bx + 20, by - 8, 16, 12, '#ffd66b'); rect(bx + 44, by - 8, 16, 12, '#ffd66b');
      dark(mid - 100, 100, 200, 22, gift.item);
      button('outing', mid - 70, 316, 140, 28, '고마워!', 'go', take);

      function take() {
        R.takeOuting(s);
        if (window.Sfx) window.Sfx.play('present');
        ui.bubble = { text: '마음에 들었으면 좋겠다.', week: s.week };
        toast(gift.item + '을(를) 받았어요');
        save();
      }
    }
    // ───────── 소식 카드 [기획 제안 24] (밤작업 12/18) ─────────
    // 집 화면 위에 신문 같은 카드 한 장. 섭외는 수락/거절, 나머지는 확인
    function newsCard(tall) {
      const W = tall ? 240 : 640, H = tall ? 420 : 360;
      const s = st(), card = s.card, c = R.cardOf(card.id);
      const eff = R.cardEffect(s);
      const t = ui.now - (ui.cardAt && ui.cardWeek === s.week ? ui.cardAt : (ui.cardWeek = s.week, ui.cardAt = ui.now));
      const pop = Math.max(0, 1 - t / 260), dy = Math.round(pop * pop * (tall ? 40 : 80));
      ui.hits = [];
      const cv = g();
      if (tall) {
        cv.save(); cv.beginPath(); cv.rect(0, 0, W, 180); cv.clip(); cv.translate(-40, 0); S.draw(cv, 'home', ui.now); cv.restore();
        S.character(cv, 60, 150 - Math.floor(ui.now / 500) % 2, 'front', false, 1);
        h.backdrop(0, 180, W, 240); h.trim(0, 178, W);
      } else {
        h.bg('home', ui.now);
        h.who(120, 292 - Math.floor(ui.now / 500) % 2 * 2);
        rect(0, 0, W, H, 'rgba(11,9,32,.35)');
      }
      // 카드: 위 띠(소식), 제목, 글, 효과
      const cw = tall ? 216 : 340, ch = tall ? 170 : 220;
      const cx = tall ? 12 : 230, cy = (tall ? 192 : 40) + dy;
      paper(cx, cy, cw, ch);
      rect(cx + 1, cy + 1, cw - 2, tall ? 16 : 22, '#2a2460');
      h.icon('star', cx + 8, cy + (tall ? 5 : 6), '#ffd66b', tall ? 1 : 2);
      text('이번 주 소식', cx + (tall ? 18 : 26), cy + (tall ? 3 : 6), '#ffd66b');
      if (c.extra) text('밤작업 추가', cx + cw - (tall ? 56 : 70), cy + (tall ? 3 : 6), '#8a84a0');
      textC(c.title, cx + cw / 2, cy + (tall ? 26 : 38), '#b8402a', tall ? undefined : BIG);
      let y = cy + (tall ? 48 : 72);
      wrap(c.text, cw - 24).forEach(l => { textC(l, cx + cw / 2, y, COL.ink); y += 15; });
      y += tall ? 6 : 10;
      rect(cx + 16, y, cw - 32, 1, '#e6d6b4'); y += tall ? 6 : 10;
      eff.forEach(l => { wrap(l, cw - 24).forEach(x => { textC(x, cx + cw / 2, y, '#1f7a6a'); y += 15; }); });
      const by = cy + ch - (tall ? 34 : 40);
      if (c.choice) {
        button('news_yes', cx + cw / 2 - (tall ? 96 : 130), by, tall ? 90 : 120, 26, '수락', 'go', () => done(true));
        button('news_no', cx + cw / 2 + (tall ? 6 : 10), by, tall ? 90 : 120, 26, '거절', '', () => done(false));
      } else button('news_ok', cx + cw / 2 - 60, by, 120, 26, '확인', 'go', () => done(true));

      function done(yes) {
        const line = R.takeCard(s, yes);
        if (window.Sfx) window.Sfx.play(yes ? 'good' : 'miss');
        ui.bubble = { text: line, week: s.week };
        save();
      }
    }
    // ───────── 컴백 무대 미니게임 [기획 제안 26, 27] (밤작업 12/18) ─────────
    // 신호(바깥 고리가 줄어들어 과녁에 닿는 순간)에 맞춰 누르면 키가 포즈를 잡고 객석이 환호합니다
    const MINI_KEY = 'keymaker-mini';
    const miniOn = () => {
      if (!D.extras || !D.extras.minigame || !D.minigame) return false;
      try { return localStorage.getItem(MINI_KEY) !== 'off'; } catch (e) { return true; }
    };
    const miniLabel = () => '미니게임 ' + (miniOn() ? '켬' : '끔');
    function toggleMini() {
      try { localStorage.setItem(MINI_KEY, miniOn() ? 'off' : 'on'); } catch (e) {}
      toast(miniOn() ? '컴백 무대에서 미니게임을 해요' : '미니게임 없이 바로 결과가 나와요');
    }
    const M = () => D.minigame;
    const sigAt = i => M().first + i * M().gap;
    const miniEnd = () => sigAt(M().signals - 1) + M().window + M().outro;
    // 컴백 컨셉을 고른 뒤: 미니게임을 켰으면 시작, 아니면 바로 결과
    function startStage(id) {
      const s = st();
      if (!miniOn()) { R.doComeback(s, id); save(); return; }
      ui.mini = { id, week: s.week, t: 0, res: new Array(M().signals).fill(null), fx: [] };
      if (window.Sfx) window.Sfx.play('result');
    }
    function finishMini(skip) {
      const m = ui.mini, s = st();
      const hits = m.res.filter(r => r && r !== 'miss').length;
      const bonus = skip ? 0 : Math.round(((hits / M().signals) * 2 - 1) * M().bonus * 100) / 100;
      if (!skip && hits === M().signals) s.perfectStage = true;
      ui.mini = null;
      R.doComeback(s, m.id, bonus);
      save();
    }
    function miniUpdate(dt) {
      const m = ui.mini;
      if (!m) return;
      if (m.week !== st().week || st().phase !== 'pick') { ui.mini = null; return; }
      m.t += dt;
      m.res.forEach((r, i) => { if (!r && m.t > sigAt(i) + M().window) { m.res[i] = 'miss'; m.fx.push({ t: m.t, kind: 'miss' }); if (window.Sfx) window.Sfx.play('whiff'); } });
      if (m.t >= miniEnd()) finishMini(false);
    }
    function miniTap() {
      const m = ui.mini;
      let best = -1, gap = 1e9;
      m.res.forEach((r, i) => { const d = Math.abs(m.t - sigAt(i)); if (!r && d < gap) { gap = d; best = i; } });
      if (best < 0 || gap > M().window) return;
      m.res[best] = gap < M().window * 0.45 ? 'perfect' : 'good';
      m.fx.push({ t: m.t, kind: m.res[best] });
      if (window.Sfx) window.Sfx.play('hit');
    }
    function mini(tall) {
      const m = ui.mini, s = st(), c = R.ENDING[m.id];
      const W = tall ? 240 : 640, H = tall ? 420 : 360, k = tall ? 1 : 2;
      const cv = g();
      const vw = tall ? 240 : 640, vh = tall ? 180 : 360;
      if (tall) { cv.save(); cv.beginPath(); cv.rect(0, 0, W, 180); cv.clip(); cv.translate(-40, 0); S.draw(cv, 'stage', ui.now); cv.restore(); }
      else h.bg('stage', ui.now);
      // 마지막으로 맞춘 신호 뒤 0.6초 동안 포즈와 반짝이
      const last = m.fx.filter(f => f.kind !== 'miss').pop();
      const posing = last && m.t - last.t < 600;
      const beat = Math.floor(ui.now / 300);
      const cx = tall ? 90 : 240, fy = tall ? 150 : 296;
      const jump = posing ? Math.round(Math.sin(Math.min(1, (m.t - last.t) / 300) * Math.PI) * 8 * k) : (beat % 2) * k;
      S.character(cv, cx, fy - jump, posing ? 'front' : ['front', 'side', 'back', 'side'][beat % 4], !posing && beat % 4 === 3, k);
      if (posing) for (let i = 0; i < 6; i++) {
        const a = i / 6 * Math.PI * 2 + m.t / 200, r = (14 + (m.t - last.t) / 30) * k;
        rect(Math.round(cx + Math.cos(a) * r), Math.round(fy - 26 * k + Math.sin(a) * r), 2 * k, 2 * k, i % 2 ? '#ffd66b' : '#fffdf5');
      }
      // 객석 응원봉: 맞추면 높이 든다
      const cheer = posing ? 1 : 0;
      for (let i = 0; i < (tall ? 12 : 26); i++) {
        const lx = 8 * k + i * (tall ? 20 : 25), ly = vh - (tall ? 18 : 30) - ((i + beat) % 2) * k * 2 - cheer * 6 * k;
        rect(lx, ly, 2 * k, 6 * k, '#3a3060'); rect(lx - k, ly - 3 * k, 4 * k, 4 * k, ['#ff7aa8', '#ffd66b', '#6ac8ff'][i % 3]);
      }
      // 과녁과 줄어드는 고리
      const tx = tall ? 170 : 440, ty = tall ? 96 : 170, R0 = 14 * k;
      ring(tx, ty, R0, '#fffdf5', k);
      h.icon('star', tx - Math.round(2.5 * k), ty - Math.round(2.5 * k), '#ffd66b', k);
      m.res.forEach((r, i) => {
        const d = sigAt(i) - m.t;
        if (r || d > M().approach || d < -M().window) return;
        const rr = R0 + Math.max(0, d) / M().approach * 44 * k;
        ring(tx, ty, Math.round(rr), Math.abs(d) <= M().window ? '#ffd66b' : '#ff9a5c', k);
      });
      // 판정 글씨
      const fx = m.fx[m.fx.length - 1];
      if (fx && m.t - fx.t < 700) {
        const txt = fx.kind === 'perfect' ? '완벽해!' : fx.kind === 'good' ? '좋아!' : '놓쳤다...';
        const col = fx.kind === 'miss' ? '#9fb0e8' : '#ffd66b';
        h.outlined(txt, tx, ty - (tall ? 40 : 76) - Math.round((m.t - fx.t) / 40), col, tall ? undefined : BIG);
      }
      if (m.t < 1500) h.outlined(m.t < 900 ? '무대 시작!' : '신호에 맞춰 눌러 주세요', vw / 2, tall ? 46 : 96, '#fffdf5', tall ? undefined : BIG);
      dark(tall ? 6 : 8, tall ? 6 : 8, tall ? 228 : 300, tall ? 18 : 22, c.name + ' 컴백 무대');
      // 맞춘 표시 다섯 칸
      const dx0 = tall ? 6 : 8, dy0 = tall ? 28 : 38, ds = tall ? 14 : 22;
      m.res.forEach((r, i) => {
        const bx = dx0 + i * (ds + 4);
        paper(bx, dy0, ds, ds, r === 'miss' ? '#c8cce8' : r ? '#fff4c8' : '#5a5488');
        if (r && r !== 'miss') h.icon('star', bx + Math.floor(ds / 2) - Math.round(2.5 * (tall ? 2 : 3)), dy0 + Math.floor(ds / 2) - Math.round(2.5 * (tall ? 2 : 3)), '#e8a020', tall ? 2 : 3);
        if (r === 'miss') textC('X', bx + ds / 2, dy0 + Math.floor((ds - 10) / 2), '#3a4a9a');
      });
      hit('mini_tap', 0, 0, W, tall ? 180 : H, miniTap);
      if (tall) {
        h.backdrop(0, 180, W, 240); h.trim(0, 178, W);
        textC('과녁에 고리가 닿을 때 화면을 눌러요', W / 2, 200, COL.paper);
        textC('다섯 번 다 맞추면 무대 점수 +10%', W / 2, 218, '#8a84a0');
        button('mini_skip', 70, 360, 100, 26, '건너뛰기', '', () => finishMini(true));
      } else button('mini_skip', 532, 324, 100, 26, '건너뛰기', '', () => finishMini(true));
    }
    // 1칸 두께 고리(배율 k)
    function ring(cx, cy, r, c, k) {
      const n = Math.max(24, Math.round(r * 1.2));
      for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; rect(Math.round(cx + Math.cos(a) * r) - k, Math.round(cy + Math.sin(a) * r) - k, 2 * k, 2 * k, c); }
    }
    // ───────── 번아웃 휴가 고르기 ─────────
    function vacation(tall) {
      const W = tall ? 240 : 640, H = tall ? 420 : 360;
      const s = st();
      h.backdrop(0, 0, W, H);
      band(tall);
      if (tall) {
        paper(8, 88, 224, 40);
        textC('번아웃이 왔어요', W / 2, 94, '#b8402a');
        textC('어떻게 쉬게 할까요? (닷새)', W / 2, 110, COL.mute);
      } else {
        dark(8, 8, 250, 22, '번아웃이 왔어요. 어떻게 쉬게 할까요?', COL.on);
      }
      D.vacations.forEach((v, i) => {
        const bw = tall ? 224 : 300, bh = tall ? 52 : 70;
        const bx = tall ? 8 : 16 + (i % 2) * 308;
        const by = tall ? 136 + i * (bh + 6) : 152 + Math.floor(i / 2) * (bh + 8);
        paper(bx, by, bw, bh);
        // 카드마다 장면 작은 그림(vacThumbs, 밤작업 12/18). 가로 화면만
        let tx = bx + 8;
        if (!tall && D.extras && D.extras.vacThumbs) {
          const place = { home: 'bed', sea: 'park', eat: 'kitchen', study: 'practice' }[v.id] || 'home';
          const cv = g(), tw = 84, th = bh - 10;
          cv.save(); cv.beginPath(); cv.rect(bx + 5, by + 5, tw, th); cv.clip();
          cv.translate(bx + 5 - 60 * 0.5, by + 5 - 40 * 0.5); cv.scale(0.5, 0.5); S.draw(cv, place, ui.now); cv.restore();
          rect(bx + 5, by + 5, tw, 1, COL.ink); rect(bx + 5, by + 4 + th, tw, 1, COL.ink); rect(bx + 5, by + 5, 1, th, COL.ink); rect(bx + 4 + tw, by + 5, 1, th, COL.ink);
          tx = bx + 5 + tw + 8;
        }
        text(v.name, tx, by + 6, COL.ink);
        text(v.desc, tx, by + (tall ? 20 : 26), COL.mute);
        text('체력 ' + v.stamina + ' 기분 ' + v.mood + (v.ability ? ' 능력+' + R.gainShow(v.ability) : ''), tx, by + (tall ? 34 : 46), '#1f7a6a');
        hit('vac_' + v.id, bx, by, bw, bh, () => {
          R.chooseVacation(s, v.id);
          if (window.Sfx) window.Sfx.play('good');
          ui.bubble = { text: v.line, week: s.week };
          toast(v.name);
          save();
        });
      });
    }
    // ───────── 연말 시상식과 콘서트 ─────────
    function ceremony(tall) {
      const W = tall ? 240 : 640, H = tall ? 420 : 360;
      const s = st(), c = s.ceremony, n = c.awards.length;
      if (ui.cerWeek !== c.week) { ui.cerWeek = c.week; ui.cerStep = 0; }
      const step = Math.min(ui.cerStep || 0, n + 1);
      const beat = Math.floor(ui.now / 280);
      const cv = g();
      h.backdrop(0, 0, W, H);
      if (tall) {
        cv.save(); cv.beginPath(); cv.rect(0, 0, W, 180); cv.clip(); cv.translate(-40, 0); S.draw(cv, 'stage', ui.now); cv.restore();
        S.character(cv, 150, 168 - (beat % 2) * 3, ['front', 'side', 'back', 'side'][beat % 4], beat % 4 === 3, 1);
      } else {
        h.bg('stage', ui.now);
        h.who(104, 292 - (beat % 2) * 8, ['front', 'side', 'back', 'side'][beat % 4], beat % 4 === 3);
      }
      for (let i = 0; i < (tall ? 20 : 40); i++) rect((i * 83) % W, (i * 47 + Math.floor(ui.now / 45)) % (tall ? 180 : 270), 3, 3, ['#ffd66b', '#ff9a5c', '#5fd0bd', '#d8508f'][i % 4]);
      const px = tall ? 8 : 192, pw = tall ? 224 : 424, py = tall ? 190 : 40, ph = tall ? 170 : 230, mx = px + pw / 2;
      paper(px, py, pw, ph);
      const next = () => { ui.cerStep = step + 1; ui.cerAt = ui.now; };
      // [밤작업 12/18] 상 카드가 뒷면에서 앞면으로 뒤집힌 뒤 결과가 나옵니다(awardFlip)
      const FLIP = 520, ft = D.extras && D.extras.awardFlip ? ui.now - (ui.cerAt == null ? -1e9 : ui.cerAt) : 1e9;
      if (step >= 1 && step <= n && ft < FLIP) {
        const p = ft / FLIP, sx = Math.abs(1 - p * 2), back = p < 0.5;
        const cw = Math.max(2, Math.round((tall ? 120 : 180) * sx)), chh = tall ? 100 : 140;
        const x0 = Math.round(mx - cw / 2), y0 = py + (tall ? 30 : 46);
        paper(x0, y0, cw, chh, back ? '#3e3890' : '#fff4c8');
        if (cw > 40) h.icon('cup', mx - (tall ? 5 : 8), y0 + chh / 2 - (tall ? 5 : 8), back ? '#ffd66b' : '#e8a020', tall ? 2 : 3);
        textC(step + ' / ' + n, mx, py + 12, COL.mute);
        button('cer_next', mx - 50, py + ph - 38, 100, 28, '...', '', () => { ui.cerAt = -1e9; });   // 누르면 바로 앞면
        return;
      }
      if (step === 0) {
        textC(c.year + '년차', mx, py + 16, COL.mute);
        textC('연말 시상식', mx, py + 40, '#b8402a', tall ? undefined : h.BIG);
        textC('올해의 후보 ' + n + '개', mx, py + (tall ? 80 : 110), COL.ink);
        textC('두근두근...', mx, py + (tall ? 104 : 150), COL.mute);
        button('cer_next', mx - 50, py + ph - 38, 100, 28, '입장', 'go', next);
      } else if (step <= n) {
        const a = c.awards[step - 1];
        textC(step + ' / ' + n, mx, py + 12, COL.mute);
        textC(a.name, mx, py + (tall ? 38 : 50), COL.ink);
        textC(a.hint, mx, py + (tall ? 62 : 84), COL.mute);
        textC(a.won ? '수상!' : '아쉽게 놓쳤어요', mx, py + (tall ? 98 : 130), a.won ? '#b8402a' : COL.mute, a.won && !tall ? h.BIG : undefined);
        if (a.won && D.extras && D.extras.awardFlip) {
          h.icon('cup', mx - (tall ? 46 : 70), py + (tall ? 96 : 130), '#e8a020', tall ? 2 : 4);
          h.icon('cup', mx + (tall ? 36 : 50), py + (tall ? 96 : 130), '#e8a020', tall ? 2 : 4);
        }
        button('cer_next', mx - 50, py + ph - 38, 100, 28, step === n ? '콘서트로' : '다음', 'go', next);
      } else {
        textC('연말 콘서트', mx, py + 14, '#b8402a');
        textC('수상 ' + c.wins + ' / ' + n, mx, py + (tall ? 44 : 60), COL.ink);
        textC('팬 +' + R.fmtFans(c.fans), mx, py + (tall ? 70 : 96), COL.ink);
        if (c.wins) textC('기분 +' + c.wins * D.awards.winMood, mx, py + (tall ? 92 : 124), '#1f7a6a');
        textC(c.wins >= 3 ? '"올해 최고의 무대였어!"' : c.wins ? '"내년엔 더 많이 받자."' : '"내년엔 꼭 받을 거야."', mx, py + (tall ? 118 : 160), COL.mute);
        button('cer_next', mx - 50, py + ph - 38, 100, 28, '집으로', 'go', () => {
          R.finishCeremony(s);
          ui.bubble = { text: c.wins ? '상 받았다! 같이 있어서 가능했어.' : '다음 해엔 더 잘할게.', week: s.week };
          ui.cerStep = 0;
          save();
        });
      }
    }
    return { dex, giftMenu, canGive, outing, newsCard, vacation, ceremony, record, loadDex, checkAch, achBanner, mini, miniUpdate, startStage, miniLabel, toggleMini };
  };
})();
