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

    // 위쪽 띠에 방과 키 (폰 세로)
    function band(tall) {
      if (!tall) return h.band(240);
      const c = g();
      c.save();
      c.beginPath(); c.rect(0, 0, 240, 80); c.clip(); c.translate(-40, -56);
      S.draw(c, 'home', ui.now);
      c.restore();
      S.character(c, 120, 78 - Math.floor(ui.now / 600) % 2, 'front', false, 1);
    }

    function dex(tall) {
      const W = tall ? 240 : 640, H = tall ? 420 : 360;
      const have = loadDex();
      rect(0, 0, W, H, COL.base);
      const n = D.endings.filter(e => have[e.id]).length;
      dark(8, 8, tall ? 110 : 130, 22, '도감 ' + n + ' / ' + D.endings.length);
      button('dexBack', W - (tall ? 70 : 100), 8, tall ? 62 : 92, tall ? 20 : 24, '닫기', 'go', () => { ui.screen = 'title'; });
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
    // ───────── 선물 ─────────
    const canGive = () => window.UNLOCK_ALL || st().gaveWeek !== st().week;

    function give(item) {
      const s = st();
      if (!canGive()) return toast('선물은 일주일에 한 번');
      const r = R.giveGift(s, item.id);
      ui.showGift = false;
      ui.bubble = { text: r.line, week: s.week };
      toast(r.effect);
      save();
    }

    function giftMenu(tall) {
      const W = tall ? 240 : 640, H = tall ? 420 : 360;
      const s = st();
      rect(0, 0, W, H, COL.base);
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
        rect(0, 180, W, 240, COL.base);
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
        ui.bubble = { text: '마음에 들었으면 좋겠다.', week: s.week };
        toast(gift.item + '을(를) 받았어요');
        save();
      }
    }
    return { dex, giftMenu, outing, record, loadDex };
  };
})();
