// 폰 세로 화면(180 x 320). 위에는 방, 아래에는 조작. 버튼 이름은 가로 화면과 같습니다
(function () {
  window.PhoneUI = function (h) {
    const { D, C, R, S, ui, COL, BIG, rect, text, textC, wrap, width, dark, paper, hit, button, gauge, act } = h;
    const g = () => h.g();
    const st = () => h.state();
    const W = 180, H = 320, VIEW = 180;

    // 가로 장면의 가운데 180칸을 위쪽에 보여 줍니다
    function scene(place, then) {
      const c = g();
      c.save();
      c.beginPath(); c.rect(0, 0, W, VIEW); c.clip();
      c.translate(-70, 0);
      S.draw(c, place, ui.now);
      c.restore();
    }
    const panel = (y = VIEW) => { rect(0, y, W, H - y, COL.base); rect(0, y, W, 2, COL.edge); };

    function hud(y) {
      const s = st();
      dark(4, y, 172, 18);
      text('체력', 9, y + 3, COL.paper);
      gauge(34, y + 6, 34, s.stamina, s.stamina <= D.temp.lowStamina ? '#ff5a4a' : COL.go);
      text('기분', 74, y + 3, COL.paper);
      gauge(99, y + 6, 34, s.mood, s.mood <= D.temp.careMood ? '#ff5a4a' : COL.teal);
      text(R.fmtFans(s.fans), 172 - width(R.fmtFans(s.fans)), y + 3, COL.on);
    }

    // 윗줄 4칸, 아랫줄 3칸
    function week(y, selected, fn) {
      const s = st();
      for (let i = 0; i < D.rules.slots; i++) {
        const x = i < 4 ? 3 + i * 44 : 25 + (i - 4) * 44;
        const yy = y + (i < 4 ? 0 : 21);
        const id = s.plan[i];
        paper(x, yy, 42, 19, i === selected ? COL.on : COL.paper);
        textC(id ? R.SCHED[id].short : h.DAYS[i], x + 21, yy + 3, id ? COL.ink : COL.mute);
        if (fn) hit('week' + i, x, yy, 42, 19, () => fn(i));
      }
    }

    function bubble(cx, y, t) {
      const lines = wrap(t, 150);
      const w = Math.max(...lines.map(l => width(l))) + 14;
      const bh = lines.length * 13 + 5;
      const x = Math.max(3, Math.min(W - 3 - w, Math.round(cx - w / 2)));
      paper(x, y - bh, w, bh);
      lines.forEach((l, i) => text(l, x + 7, y - bh + 3 + i * 13));
      rect(cx - 2, y, 5, 2, COL.paper); rect(cx - 1, y + 2, 3, 2, COL.ink);
      return { x, y: y - bh, w, h: bh };
    }

    function title(saved) {
      scene('concert');
      dark(6, 8, 168, 34);
      textC(C.gameTitle, 90, 13, COL.on, width(C.gameTitle, BIG) > 160 ? undefined : BIG);
      S.character(g(), 48, 140, 'front', false, 2);
      S.character(g(), 132, 140, 'side', true, 2);
      panel();
      button('new', 30, 194, 120, 28, '새로 하기', saved ? '' : 'go', act.newGame);
      button('continue', 30, 230, 120, 28, '이어하기', saved ? 'go' : 'lk', act.resume);
      button('dex', 30, 266, 120, 28, '도감 (준비 중)', 'lk', () => h.toast('도감은 2단계에서 열려요'));
      if (ui.confirmNew) {
        ui.hits = [];
        rect(0, 0, W, H, 'rgba(0,0,0,.6)');
        paper(12, 120, 156, 96);
        textC('저장한 게임이 지워져요.', 90, 132);
        textC('처음부터 할까요?', 90, 148);
        button('newYes', 22, 178, 66, 26, '새로 하기', 'go', act.startNew);
        button('newNo', 94, 178, 66, 26, '그만두기', '', () => { ui.confirmNew = false; });
      }
    }

    function home() {
      const s = st();
      scene('home');
      dark(4, 4, 112, 18, h.dateText());
      if (s.comeback && s.comeback.week >= s.week) {
        const left = s.comeback.week - s.week;
        dark(118, 4, 58, 18, left ? left + '주 뒤' : '컴백 주!', COL.on);
      }
      S.character(g(), 90, 164 - Math.floor(ui.now / 600) % 2 * 2, 'front', false, 2);
      const b = bubble(90, 68, ui.bubble.text);
      hit('bubble', b.x, b.y, b.w, b.h, act.talk);
      panel();
      week(186, -1, () => h.openPlan());
      hud(232);
      button('plan', 4, 256, 170, 28, '스케줄 짜기', 'go', h.openPlan);
      button('status', 4, 290, 54, 24, '상태', '', () => { ui.showStatus = true; });
      button('snack', 62, 290, 54, 24, '간식', 'lk', () => h.toast('간식은 2단계에서'));
      button('praise', 120, 290, 54, 24, '칭찬', s.praised ? 'lk' : '', act.praise);
    }

    function party(kind) {
      const s = st();
      ui.hits = [];
      scene('home');
      const colors = kind === 'gift' ? ['#ff9ac0', '#ffd66b'] : ['#ffd66b', '#ff9a5c', '#5fd0bd', '#d8508f'];
      for (let i = 0; i < 30; i++) rect((i * 83) % W, (i * 47 + Math.floor(ui.now / 45)) % 150, 3, 3, colors[i % colors.length]);
      const p = kind === 'gift' ? s.player : C.birthday;
      paper(8, 8, 164, 48);
      textC(p.month + '월 ' + p.day + '일', 90, 14, COL.mute);
      textC(kind === 'gift' ? p.name + ', 생일 축하해!' : C.name + '의 생일!', 90, 33, '#b8402a');
      S.character(g(), 55, 166 - Math.floor(ui.now / 300) % 2 * 3, 'front', false, 2);
      if (kind === 'gift') {
        rect(102, 138, 40, 24, '#d8508f'); rect(99, 132, 46, 8, '#e8709f');
        rect(119, 132, 6, 30, '#ffd66b'); rect(112, 126, 8, 6, '#ffd66b'); rect(124, 126, 8, 6, '#ffd66b');
      } else {
        rect(100, 148, 56, 18, '#fffdf5'); rect(100, 148, 56, 5, '#d8508f'); rect(108, 136, 40, 12, '#ffd9a0'); rect(108, 136, 40, 3, '#d8508f');
        rect(127, 125, 2, 11, '#5fd0bd'); rect(126, 120 + Math.floor(ui.now / 200) % 2, 4, 5, '#ff9a5c');
      }
      panel();
      const d = R.dateLabel(s.week);
      textC(kind === 'gift' ? '키가 몰래 준비했어요.' : s.week === 1 ? '오늘부터 함께해요.' : d.year + '년차 생일이에요.', 90, 210, COL.paper);
      if (kind === 'gift') button('gift', 30, 244, 120, 32, '선물 받기', 'go', act.gift);
      else button('birthday', 30, 244, 120, 32, '생일 축하해!', 'go', act.celebrate);
    }

    function plan() {
      const s = st();
      rect(0, 0, W, H, COL.base);
      button('back', 3, 4, 58, 20, '< 집으로', '', () => { ui.showPlan = false; });
      dark(66, 4, 111, 20, h.dateText());
      week(29, ui.sel, i => { ui.sel = i; ui.preview = s.plan[i]; ui.note = ''; });
      // 갈래마다 새 줄에서 시작하고 한 줄에 네 칸
      let y = 74;
      D.tabs.forEach(t => {
        const list = D.schedules.filter(x => x.tab === t.id);
        text(t.name, 5, y, COL.on);
        y += 13;
        list.forEach((x, i) => {
          const open = R.isUnlocked(s, x.id);
          button('s_' + x.id, 3 + (i % 4) * 44, y + Math.floor(i / 4) * 23, 41, 20, x.short, !open ? 'lk' : ui.preview === x.id ? 'on' : '', () => act.choose(x.id));
        });
        y += Math.ceil(list.length / 4) * 23;
      });
      paper(3, y + 1, 174, 292 - y - 3);
      let lines = h.previewLines(ui.preview);
      if (ui.note) lines = [lines[0], ui.note];
      let ty = y + 3;
      // 긴 줄은 나눠 담고, 칸을 넘는 줄은 버립니다
      lines.forEach((t, i) => wrap(t.replace('   ', ' '), 166).forEach(l => {
        if (ty + 12 > 290) return;
        text(l, 7, ty, ui.note && i === 1 ? '#b8402a' : COL.ink);
        ty += 12;
      }));
      button('last', 3, 294, 50, 22, '지난 주', s.lastPlan ? '' : 'lk', act.fillLast);
      button('fill', 57, 294, 50, 22, '채우기', act.fillId() ? '' : 'lk', act.fill);
      button('start', 111, 294, 64, 22, '주 시작', R.canStart(s) ? 'go' : 'lk', act.start);
    }

    function watch(v) {
      const s = st();
      const { sc, res } = v;
      scene(v.place);
      S.character(g(), v.x - 70, v.y + 18, v.dir, v.flip, 2);
      const d = R.dateLabel(s.week);
      dark(4, 4, 172, 18, d.week + '주 ' + h.DAYS[sc.index % 7] + ' ' + v.title);
      hit('screen', 0, 0, W, VIEW, act.next);
      const care = sc.stage === 'enter' && sc.next.care;
      if (care) bubble(90, 74, C.lines.care);
      if (sc.stage === 'act') {
        if (res.stars) {
          if (res.stars === 3) for (let i = 0; i < 30; i++) rect((i * 89) % W, (i * 53 + Math.floor(sc.t / 18)) % 150 + 24, i % 3 ? 2 : 4, i % 3 ? 2 : 4, ['#ffd66b', '#fffdf5', '#ff9a5c'][i % 3]);
          if (res.stars === 1) rect(0, 0, W, VIEW, 'rgba(30,50,120,.32)');
          paper(30, 22, 120, 30, ['#44508c', '#fffdf5', '#ffd66b'][res.stars - 1]);
          textC(['실패...', '성공', '대성공!'][res.stars - 1], 90, 25, res.stars === 1 ? COL.paper : COL.ink, BIG);
        } else if (res.low) dark(10, 28, 160, 18, '지쳐서 절반만 늘었어요', COL.go);
        bubble(90, 72, sc.line);
      }
      panel();
      if (sc.stage === 'act') {
        let y = 190;
        Object.keys(res.gains).filter(k => res.gains[k] > 0).forEach(k => { textC(R.abName(k) + ' +' + res.gains[k], 90, y, COL.paper); y += 14; });
        if (res.fans) textC('팬 +' + R.fmtFans(res.fans), 90, y, COL.on);
      }
      hud(252);
      if (care) button('rest', 4, 280, 82, 30, '쉬게 하기', 'go', act.rest);
      button('skip', care ? 92 : 30, 280, care ? 82 : 120, 30, '빨리 넘기기', '', act.skip);
    }

    function stats(withDelta) {
      const s = st();
      rect(0, 0, W, H, COL.base);
      dark(4, 4, 84, 18, withDelta ? '이번 주 결과' : '상태');
      if (!withDelta) dark(92, 4, 84, 18, '친밀도 ' + R.affinityOf(s), '#ff9ac0');
      D.abilities.forEach((a, i) => {
        const y = 28 + i * 17;
        text(a.name, 5, y, COL.paper);
        gauge(60, y + 3, withDelta ? 64 : 88, s.stats[a.id], a.color);
        text(String(Math.floor(s.stats[a.id])), withDelta ? 128 : 154, y, COL.paper);
        if (withDelta) {
          const diff = Math.round((s.stats[a.id] - s.run.stats[a.id]) * 10) / 10;
          if (diff > 0) text('+' + diff, 150, y, COL.on);
        }
      });
      paper(4, 134, 172, 136);
      textC(withDelta ? '이번 주 소식' : '가까운 컨셉', 90, 139);
      rect(10, 153, 160, 1, COL.mute);
      let y = 158;
      if (withDelta) {
        h.newsLines().forEach(n => wrap(n.t, 158).forEach(line => { if (y <= 254) { text(line, 11, y, n.c); y += 14; } }));
      } else {
        h.nearList().forEach(n => {
          text(n.c.name, 11, y, '#b8402a'); y += 14;
          const need = [];
          if (n.main) need.push(R.abName(n.c.main) + ' ' + n.main);
          if (n.sub) need.push(R.abName(n.c.sub) + ' ' + n.sub);
          const msg = n.over ? R.abName(n.c.main) + '를 더 높게' : need.length ? need.join(', ') + ' 더' : '조건 달성!';
          wrap(msg, 154).forEach(line => { text(line, 15, y, need.length || n.over ? COL.ink : '#1f7a6a'); y += 13; });
          y += 6;
        });
      }
      hud(274);
      if (withDelta) {
        const cb = s.comeback && s.comeback.week === s.week;
        button('next', 30, 296, 120, 21, cb ? '컴백 무대로' : s.week >= D.rules.weeks ? '5년의 끝' : '다음 주', 'go', act.afterResult);
      } else button('close', 30, 296, 120, 21, '닫기', 'go', () => { ui.showStatus = false; });
    }

    function pickConcept() {
      const s = st();
      rect(0, 0, W, H, COL.base);
      dark(10, 8, 160, 24, '컴백할 수 있어요');
      const list = R.pickList(s);
      const pages = Math.ceil(list.length / 2);
      if (ui.pickIdx >= list.length) ui.pickIdx = 0;
      list.slice(ui.pickPage * 2, ui.pickPage * 2 + 2).forEach((id, i) => {
        const c = R.ENDING[id];
        const idx = ui.pickPage * 2 + i;
        const y = 40 + i * 104;
        paper(16, y, 148, 96, idx === ui.pickIdx ? COL.on : COL.paper);
        rect(17, y + 1, 146, 4, c.color);
        textC(c.name, 90, y + 12);
        textC(R.abName(c.main) + ' ' + Math.floor(s.stats[c.main]), 90, y + 34);
        textC(R.abName(c.sub) + ' ' + Math.floor(s.stats[c.sub]), 90, y + 50);
        textC('예상 ' + R.rankOf(R.stageScore(s, id)) + '위', 90, y + 74, '#b8402a');
        hit('card' + idx, 16, y, 148, 96, () => { ui.pickIdx = idx; });
      });
      if (pages > 1) {
        const turn = d => { ui.pickPage = (ui.pickPage + d + pages) % pages; ui.pickIdx = ui.pickPage * 2; };
        button('prev', 16, 252, 34, 22, '<', '', () => turn(-1));
        button('nextPage', 128, 252, 34, 22, '>', '', () => turn(1));
        textC((ui.pickPage + 1) + ' / ' + pages, 90, 257, COL.paper);
      }
      button('comeback', 20, 286, 140, 28, '이 컨셉으로 컴백', 'go', () => act.comeback(list[ui.pickIdx]));
    }

    function stage() {
      const s = st();
      const rec = s.comebacks[s.comebacks.length - 1];
      const c = R.ENDING[rec.id];
      scene('stage');
      const beat = Math.floor(ui.now / 280);
      S.character(g(), 90, 160 - (beat % 2) * 4, ['front', 'side', 'back', 'side'][beat % 4], beat % 4 === 3, 2);
      dark(4, 4, 172, 18, c.name + ' 컴백 무대');
      panel();
      paper(8, 188, 164, 82);
      textC(rec.rank + '위!', 90, 193, '#b8402a', BIG);
      textC('음악방송 ' + rec.score + '점', 90, 221, COL.mute);
      textC('팬 +' + R.fmtFans(rec.fans), 90, 235);
      textC('"' + rec.comment + '"', 90, 251);
      hud(274);
      button('stageNext', 30, 296, 120, 21, s.week >= D.rules.weeks ? '5년의 끝' : '다음 주', 'go', act.nextWeek);
    }

    function ending(id, comebacks, fans, preview) {
      const t = R.endingTexts(id, comebacks, fans);
      rect(0, 0, W, H, t.color);
      for (let i = 0; i < 40; i++) rect((i * 83) % W, (i * 47 + Math.floor(ui.now / 60)) % 150, 2, 2, 'rgba(255,255,255,.5)');
      rect(40, 148, 100, 4, 'rgba(0,0,0,.35)');
      S.character(g(), 90, 150, 'front', false, 2);
      dark(4, 160, 172, 132);
      text(t.name, 10, 165, COL.on);
      let y = 183;
      t.lines.forEach(line => { wrap(line, 160).forEach(l => { text(l, 10, y, COL.paper); y += 13; }); y += 4; });
      text(t.summary, 10, 274, COL.teal);
      if (preview) button('endClose', 112, 4, 62, 22, '닫기', '', act.closePreview);
      else {
        textC('플레이 ' + Math.round(st().playMs / 60000) + '분', 90, 300, COL.paper);
        button('toTitle', 112, 4, 62, 22, '타이틀로', '', () => { ui.screen = 'title'; });
      }
    }

    return { title, home, party, plan, watch, stats, pickConcept, stage, ending };
  };
})();
