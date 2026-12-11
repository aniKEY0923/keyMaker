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

    // 위쪽 띠에 방과 키
    function band(tall) {
      const c = g();
      c.save();
      c.beginPath();
      if (tall) { c.rect(0, 0, 240, 80); c.clip(); c.translate(-40, -56); }
      else { c.rect(0, 0, 320, 67); c.clip(); c.translate(0, -80); }
      S.draw(c, 'home', ui.now);
      c.restore();
      S.character(c, tall ? 120 : 120, (tall ? 78 : 64) - Math.floor(ui.now / 600) % 2, 'front', false, 1);
    }

    function dex(tall) {
      const W = tall ? 240 : 320, H = tall ? 420 : 180;
      const have = loadDex();
      rect(0, 0, W, H, COL.base);
      const n = D.endings.filter(e => have[e.id]).length;
      dark(4, 4, 110, 18, '도감 ' + n + ' / ' + D.endings.length);
      button('dexBack', W - 66, 4, 62, 18, '닫기', 'go', () => { ui.screen = 'title'; });
      const cols = tall ? 2 : 4, cw = tall ? 112 : 76, ch = tall ? 27 : 21, gx = tall ? 6 : 3, gy = tall ? 4 : 4;
      const x0 = Math.floor((W - cols * cw - (cols - 1) * gx) / 2);
      D.endings.forEach((e, i) => {
        const x = x0 + (i % cols) * (cw + gx);
        const y = (tall ? 32 : 27) + Math.floor(i / cols) * (ch + gy);
        const got = have[e.id];
        paper(x, y, cw, ch, got ? COL.paper : '#5a5488');
        if (got) rect(x + 1, y + 1, cw - 2, 3, e.color);
        textC(got ? e.name : '???', x + cw / 2, y + Math.floor((ch - 10) / 2), got ? COL.ink : '#c8c4e0', SMALL);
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
      const W = tall ? 240 : 320, H = tall ? 420 : 180;
      const s = st();
      rect(0, 0, W, H, COL.base);
      band(tall);
      dark(4, 4, 68, 17, '선물');
      button('giftClose', W - 76, 4, 72, 20, '닫기', 'go', () => { ui.showGift = false; });
      if (!canGive()) dark(4, 25, tall ? 150 : 100, 17, '이번 주는 이미 줬어요', COL.on);

      let y = tall ? 90 : 72;
      [['food', '음식'], ['thing', '물건']].forEach(([kind, label]) => {
        const list = D.giftItems.filter(x => x.kind === kind);
        text(label, 8, tall ? y : y + 4, COL.on);
        if (tall) y += 16;
        list.forEach((x, i) => {
          const cols = tall ? 2 : 4;
          const bx = (tall ? 8 : 34) + (i % cols) * (tall ? 114 : 70);
          const by = y + Math.floor(i / cols) * 26;
          button('give_' + x.id, bx, by, tall ? 108 : 64, 21, x.name, canGive() ? '' : 'lk', () => give(x));
        });
        y += Math.ceil(list.length / (tall ? 2 : 4)) * 26 + 4;
      });

      // 받은 선물: 가장 최근 것부터
      const got = (s.gifts || []).map(x => x.item).reverse();
      const py = tall ? y + 8 : 134;
      const ph = H - py - 6;
      paper(6, py, W - 12, ph);
      text('받은 선물 ' + got.length + '개', 12, py + 4, '#b8402a');
      const lines = got.length ? wrap(got.join(', '), W - 28) : ['아직 없어요'];
      lines.slice(0, Math.floor((ph - 18) / 12)).forEach((l, i) => text(l, 12, py + 18 + i * 12, COL.ink));
    }

    // ───────── 외출 선물: 키 혼자 다녀와서 건넵니다 ─────────
    function outing(tall) {
      const W = tall ? 240 : 320;
      const s = st();
      const o = s.outing;
      const gift = D.outing.gifts[o.ability];
      const mid = W / 2;
      ui.hits = [];
      const c = g();
      if (tall) { c.save(); c.beginPath(); c.rect(0, 0, W, 180); c.clip(); c.translate(-40, 0); S.draw(c, 'home', ui.now); c.restore(); rect(0, 180, W, 240, COL.base); }
      else S.draw(c, 'home', ui.now);
      for (let i = 0; i < 24; i++) rect((i * 83) % W, (i * 47 + Math.floor(ui.now / 50)) % 120, 3, 3, ['#ff9ac0', '#ffd66b'][i % 2]);
      paper(mid - 110, 8, 220, 46);
      textC('다녀왔어! ...아, 맞다!', mid, 15, COL.mute);
      textC('"' + gift.line + '"', mid, 33, '#b8402a');
      S.character(c, mid - 36, (tall ? 150 : 146) - Math.floor(ui.now / 300) % 2 * 3, 'front', false, 1);
      // 선물 상자
      const bx = mid + 14, by = (tall ? 122 : 118) - Math.floor(ui.now / 400) % 2 * 2;
      rect(bx, by + 8, 40, 24, '#d8508f'); rect(bx - 3, by + 2, 46, 8, '#e8709f');
      rect(bx + 17, by + 2, 6, 30, '#ffd66b'); rect(bx + 10, by - 4, 8, 6, '#ffd66b'); rect(bx + 22, by - 4, 8, 6, '#ffd66b');
      dark(mid - 80, tall ? 220 : 60, 160, 18, gift.item);
      button('outing', mid - 50, tall ? 262 : 154, 100, tall ? 30 : 20, '고마워!', 'go', () => {
        R.takeOuting(s);
        ui.bubble = { text: '마음에 들었으면 좋겠다.', week: s.week };
        toast(gift.item + '을(를) 받았어요');
        save();
      });
    }

    return { dex, giftMenu, outing, record, loadDex };
  };
})();
