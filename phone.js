// 폰 세로 화면(240 x 420). 위에는 방, 아래에는 조작. 버튼 이름은 가로 화면과 같습니다
(function () {
  window.PhoneUI = function (h) {
    const { D, C, R, S, ui, COL, BIG, SMALL, rect, text, textC, wrap, width, dark, paper, hit, button, gauge, act } = h;
    const g = () => h.g();
    const st = () => h.state();
    const W = 240, H = 420, VIEW = 180, MID = W / 2;

    // 가로 장면의 가운데 240칸을 위쪽에 보여 줍니다
    function scene(place, then) {
      const c = g();
      c.save();
      c.beginPath(); c.rect(0, 0, W, VIEW); c.clip();
      c.translate(-40, 0);
      S.draw(c, place, ui.now);
      c.restore();
    }
    const panel = (y = VIEW) => { h.backdrop(0, y, W, H - y); h.trim(0, y - 2, W); };

    function hud(y) {
      const s = st();
      dark(6, y, 228, 18);
      h.icon('bolt', 10, y + 3, COL.go);
      text('체력', 22, y + 3, COL.paper);
      gauge(45, y + 6, 40, s.stamina, s.stamina <= D.temp.lowStamina ? '#ff5a4a' : COL.go);
      h.icon('heart', 92, y + 4, '#ff7aa8');
      text('기분', 104, y + 3, COL.paper);
      gauge(127, y + 6, 40, s.mood, s.mood <= D.temp.careMood ? '#ff5a4a' : COL.teal);
      const f = R.fmtFans(h.shownFans());
      text(f, 228 - width(f), y + 3, h.fansRolling() ? '#fff0b8' : COL.on);
      h.icon('star', 215 - width(f), y + 4, COL.on);
    }

    // 한 줄에 7칸(2026-12-18 사용자: 두 줄로 나뉘면 보기 싫음). 위에 요일, 아래에 일정. 긴 이름은 두 줄로
    const WEEK_H = 38;
    function week(y, selected, fn) {
      const s = st();
      for (let i = 0; i < D.rules.slots; i++) {
        const x = 6 + i * 33;
        const id = s.plan[i], booked = i === R.bookedDay(s);
        paper(x, y, 30, WEEK_H, i === selected ? COL.on : booked ? '#ffd0e0' : COL.paper);
        if (!id) { textC(h.DAYS[i], x + 15, y + 13, booked ? '#d8508f' : COL.mute, SMALL); }
        else {
          textC(h.DAYS[i], x + 15, y + 3, booked ? '#d8508f' : COL.mute, SMALL);
          rect(x + 5, y + 15, 20, 1, 'rgba(0,0,0,.12)');
          const name = R.SCHED[id].short;
          if (h.width(name, SMALL) <= 27) textC(name, x + 15, y + 21, COL.ink, SMALL);
          else {
            const half = Math.ceil(name.length / 2);
            textC(name.slice(0, half), x + 15, y + 16, COL.ink, SMALL);
            textC(name.slice(half), x + 15, y + 27, COL.ink, SMALL);
          }
        }
        if (fn) hit('week' + i, x, y, 30, WEEK_H, () => fn(i));
      }
    }

    function bubble(cx, y, t) {
      const lines = wrap(t, 200);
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
      dark(20, 24, 200, 34);
      h.logo(MID, 29, 200);
      S.character(g(), 60, 140, 'front', false, 1);
      S.character(g(), 180, 140, 'side', true, 1);
      panel();
      button('new', 60, 222, 120, 28, '새로 하기', saved ? '' : 'go', act.newGame);
      button('continue', 60, 260, 120, 28, '이어하기', saved ? 'go' : 'lk', act.resume);
      button('dex', 60, 298, 120, 28, '도감', '', () => { ui.screen = 'dex'; });
      button('setting', 160, 388, 72, 24, act.soundLabel(), '', act.toggleSound);
      if (D.extras && D.extras.minigame) button('minigame', 64, 388, 90, 24, act.miniLabel(), '', act.toggleMini);
      if (ui.confirmNew) {
        ui.hits = [];
        rect(0, 0, W, H, 'rgba(0,0,0,.6)');
        paper(40, 160, 160, 96);
        textC('저장한 게임이 지워져요.', MID, 172);
        textC('처음부터 할까요?', MID, 188);
        button('newYes', 50, 218, 66, 26, '새로 하기', 'go', act.startNew);
        button('newNo', 124, 218, 66, 26, '그만두기', '', () => { ui.confirmNew = false; });
      }
    }

    function home() {
      const s = st();
      scene('home');
      dark(6, 6, 120, 18, h.dateText());
      if (s.comeback && s.comeback.week >= s.week) {
        const left = s.comeback.week - s.week;
        dark(164, 6, 70, 18, left ? left + '주 뒤' : '컴백 주!', COL.on);
      }
      S.character(g(), MID, 150 - Math.floor(ui.now / 600) % 2, 'front', false, 1);
      const b = bubble(MID, 96, ui.bubble.text);
      hit('bubble', b.x, b.y, b.w, b.h, act.talk);
      panel();
      week(192, -1, () => h.openPlan());
      hud(246);
      button('plan', 30, 282, 180, 28, '스케줄 짜기', 'go', h.openPlan);
      button('status', 30, 322, 56, 24, '상태', '', () => { ui.showStatus = true; });
      button('gifts', 92, 322, 56, 24, '선물', act.canGive() ? '' : 'lk', act.openGift);
      button('praise', 154, 322, 56, 24, '칭찬', s.praised ? 'lk' : '', act.praise);
    }

    function party(kind) {
      const s = st();
      ui.hits = [];
      scene('home');
      const colors = kind === 'gift' ? ['#ff9ac0', '#ffd66b'] : ['#ffd66b', '#ff9a5c', '#5fd0bd', '#d8508f'];
      for (let i = 0; i < 34; i++) rect((i * 83) % W, (i * 47 + Math.floor(ui.now / 45)) % 150, 3, 3, colors[i % colors.length]);
      const p = kind === 'gift' ? s.player : C.birthday;
      paper(20, 10, 200, 48);
      textC(p.month + '월 ' + p.day + '일', MID, 15, COL.mute);
      textC(kind === 'gift' ? p.name + ', 생일 축하해!' : h.callName() + '의 생일!', MID, 33, '#b8402a');
      S.character(g(), 80, 150 - Math.floor(ui.now / 300) % 2 * 3, 'front', false, 1);
      if (kind === 'gift') {
        rect(140, 124, 40, 24, '#d8508f'); rect(137, 118, 46, 8, '#e8709f');
        rect(157, 118, 6, 30, '#ffd66b'); rect(150, 112, 8, 6, '#ffd66b'); rect(162, 112, 8, 6, '#ffd66b');
      } else {
        rect(136, 132, 56, 18, '#fffdf5'); rect(136, 132, 56, 5, '#d8508f'); rect(144, 120, 40, 12, '#ffd9a0'); rect(144, 120, 40, 3, '#d8508f');
        rect(163, 109, 2, 11, '#5fd0bd'); rect(162, 104 + Math.floor(ui.now / 200) % 2, 4, 5, '#ff9a5c');
      }
      panel();
      const d = R.dateLabel(s.week);
      textC(kind === 'gift' ? h.callName(true) + ' 몰래 준비했어요.' : s.week === 1 ? '오늘부터 함께해요.' : d.year + '년차 생일이에요.', MID, 220, COL.paper);
      if (kind === 'gift') button('gift', 50, 262, 140, 32, '선물 받기', 'go', act.gift);
      else button('birthday', 50, 262, 140, 32, '생일 축하해!', 'go', act.celebrate);
    }

    function plan() {
      const s = st();
      h.backdrop(0, 0, W, H);
      const c = g();
      c.save();
      c.beginPath(); c.rect(0, 0, W, 80); c.clip();
      c.translate(-40, -56);
      S.draw(c, 'home', ui.now);
      c.restore();
      S.character(g(), MID, 78 - Math.floor(ui.now / 600) % 2, 'front', false, 1);
      button('back', 6, 6, 70, 20, '< 집으로', '', () => { ui.showPlan = false; });
      dark(150, 6, 84, 20, R.dateLabel(s.week).mon + '월 ' + R.dateLabel(s.week).week + '주');
      week(83, ui.sel, i => { ui.sel = i; ui.preview = s.plan[i]; ui.note = ''; });
      // 갈래마다 새 줄에서 시작하고 한 줄에 네 칸
      let y = 130;
      D.tabs.forEach(t => {
        const list = D.schedules.filter(x => x.tab === t.id);
        text(t.name, 8, y, COL.on);
        y += 14;
        list.forEach((x, i) => {
          const open = R.isUnlocked(s, x.id);
          button('s_' + x.id, 6 + (i % 4) * 58, y + Math.floor(i / 4) * 24, 54, 21, x.short, !open ? 'lk' : ui.preview === x.id ? 'on' : '', () => act.choose(x.id));
        });
        y += Math.ceil(list.length / 4) * 24 + 2;
      });
      paper(6, 300, 228, 60);
      let lines = h.previewLines(ui.preview);
      if (ui.note) lines = [lines[0], ui.note];
      let ty = 303;
      // 긴 줄은 나눠 담고, 칸을 넘는 줄은 버립니다
      lines.forEach((t, i) => wrap(t.replace('   ', ' '), 218).forEach(l => {
        if (ty + 12 > 359) return;
        text(l, 11, ty, ui.note && i === 1 ? '#b8402a' : COL.ink);
        ty += 13;
      }));
      button('last', 6, 366, 66, 26, '지난 주', s.lastPlan ? '' : 'lk', act.fillLast);
      button('fill', 78, 366, 66, 26, '채우기', act.fillId() ? '' : 'lk', act.fill);
      button('start', 150, 366, 82, 26, '주 시작', R.canStart(s) ? 'go' : 'lk', act.start);
    }

    function watch(v) {
      const s = st();
      const { sc, res } = v;
      scene(v.place);
      S.character(g(), v.x - 40, v.y, v.dir, v.flip, 1, v.walk);
      if (v.fx) v.fx(v.x - 40, v.y, 1);
      if (v.say) bubble(Math.max(40, Math.min(W - 40, v.x - 40)), 92, v.say);
      const d = R.dateLabel(s.week);
      dark(6, 6, 228, 18, d.week + '주 ' + h.DAYS[sc.index % 7] + ' ' + v.title);
      if (v.slots) v.slots(6, 28, 14, 4);
      hit('screen', 0, 0, W, VIEW, act.next);
      const care = sc.stage === 'enter' && sc.next.care;
      if (care) bubble(MID, 90, C.lines.care);
      if (sc.stage === 'act') {
        if (res.stars) {
          if (res.stars === 3) for (let i = 0; i < 34; i++) rect((i * 89) % W, (i * 53 + Math.floor(sc.t / 18)) % 150 + 24, i % 3 ? 2 : 4, i % 3 ? 2 : 4, ['#ffd66b', '#fffdf5', '#ff9a5c'][i % 3]);
          if (res.stars === 1) rect(0, 0, W, VIEW, 'rgba(30,50,120,.32)');
          paper(60, 30, 120, 30, ['#44508c', '#fffdf5', '#ffd66b'][res.stars - 1]);
          textC(['실패...', '성공', '대성공!'][res.stars - 1], MID, 33, res.stars === 1 ? COL.paper : COL.ink, BIG);
        } else if (res.low) dark(40, 32, 160, 18, '지쳐서 절반만 늘었어요', COL.go);
        bubble(MID, 88, sc.line);
      }
      if (v.juice) v.juice();
      panel();
      if (sc.stage === 'act') {
        let y = 200;
        Object.keys(res.gains).filter(k => res.gains[k] > 0).forEach(k => { textC(R.abName(k) + ' +' + R.gainShow(res.gains[k]), MID, y, COL.paper); y += 15; });
        if (res.fans) textC('팬 +' + R.fmtFans(res.fans), MID, y, COL.on);
      }
      hud(272);
      if (care) {
        button('rest', 18, 308, 98, 30, '쉬게 하기', 'go', act.rest);
        button('keep', 124, 308, 98, 30, '그대로 하기', '', act.keep);
      } else button('skip', 50, 308, 140, 30, '빨리 넘기기', '', act.skip);
    }

    // 상태 창과 주 결과: 위쪽에 방과 키가 보입니다
    function stats(withDelta) {
      const s = st();
      h.backdrop(0, 0, W, H);
      const c = g();
      c.save();
      c.beginPath(); c.rect(0, 0, W, 80); c.clip();
      c.translate(-40, -56);
      S.draw(c, 'home', ui.now);
      c.restore();
      S.character(g(), MID, 78 - Math.floor(ui.now / 600) % 2, 'front', false, 1);
      h.trim(0, 80, W);
      dark(6, 6, 80, 20, withDelta ? '이번 주 결과' : '상태');
      if (!withDelta && D.extras && D.extras.profile) {   // 친밀도 하트 막대(밤작업 12/18)
        dark(130, 6, 104, 20);
        h.icon('heart', 135, 11, '#ff7aa8', 1);
        gauge(144, 12, 60, R.affinityOf(s), '#ff7aa8');
        text(String(Math.floor(R.affinityOf(s))), 208, 9, '#ff9ac0');
      } else if (!withDelta) dark(150, 6, 84, 20, '친밀도 ' + R.affinityOf(s), '#ff9ac0');
      D.abilities.forEach((a, i) => {
        const y = 88 + i * 19;
        h.icon('gem', 4, y + 1, a.color);
        text(a.name, 16, y, COL.paper);
        const r = h.abilityBar(72, y + 3, withDelta ? 104 : 128, a, i, withDelta);
        text(String(Math.floor(r.cur)), withDelta ? 182 : 208, y, COL.paper);
        if (r.diff > 0) text('+' + r.diff, 206, y - r.rise, COL.on);
      });
      if (withDelta && !h.resultDone()) hit('skipAnim', 0, 80, W, 126, h.skipResult);
      paper(6, 206, 228, 146);
      textC(withDelta ? '이번 주 소식' : '가까운 컨셉', MID, 211);
      rect(14, 227, 212, 1, COL.mute);
      let y = 232;
      if (withDelta) {
        h.newsLines().forEach((n, i) => {
          const p = h.newsShown(i), ix = D.extras && D.extras.newsStep ? 12 : 0;
          const lines = wrap(n.t, 210 - ix);
          if (p > 0) {
            g().globalAlpha = p;
            if (ix && n.ic && y <= 336) h.icon(n.ic[0], 14, y + 2, n.ic[1], 1);
            lines.forEach((line, j) => { if (y + j * 14 <= 336) text(line, 15 + ix, y + j * 14, n.c); });
            g().globalAlpha = 1;
          }
          y += lines.length * 14;
        });
      } else {
        h.nearList().forEach(n => {
          text(n.c.name, 15, y, '#b8402a'); y += 15;
          const need = [];
          if (n.main) need.push(R.abName(n.c.main) + ' ' + n.main);
          if (n.sub) need.push(R.abName(n.c.sub) + ' ' + n.sub);
          const msg = n.over ? R.abName(n.c.main) + '를 더 높게' : need.length ? need.join(', ') + ' 더' : '조건 달성!';
          wrap(msg, 204).forEach(line => { text(line, 19, y, need.length || n.over ? COL.ink : '#1f7a6a'); y += 14; });
          y += 6;
        });
      }
      hud(358);
      if (withDelta) {
        const cb = s.comeback && s.comeback.week === s.week;
        button('next', 50, 384, 140, 28, cb ? '컴백 무대로' : s.week >= D.rules.weeks ? '5년의 끝' : '다음 주', 'go', act.afterResult);
      } else button('close', 50, 384, 140, 28, '닫기', 'go', () => { ui.showStatus = false; });
    }

    function pickConcept() {
      const s = st();
      h.backdrop(0, 0, W, H);
      dark(40, 14, 160, 24, '컴백할 수 있어요');
      const list = R.pickList(s);
      const pages = Math.ceil(list.length / 2);
      if (ui.pickIdx >= list.length) ui.pickIdx = 0;
      list.slice(ui.pickPage * 2, ui.pickPage * 2 + 2).forEach((id, i) => {
        const c = R.ENDING[id];
        const idx = ui.pickPage * 2 + i;
        const y = 56 + i * 124;
        paper(30, y, 180, 108, idx === ui.pickIdx ? COL.on : COL.paper);
        rect(31, y + 1, 178, 4, c.color);
        textC(c.name, MID, y + 14);
        textC(R.abName(c.main) + ' ' + R.abShow(s.stats[c.main]), MID, y + 40);
        textC(R.abName(c.sub) + ' ' + R.abShow(s.stats[c.sub]), MID, y + 56);
        textC('예상 ' + R.rankOf(R.stageScore(s, id)) + '위', MID, y + 84, '#b8402a');
        hit('card' + idx, 30, y, 180, 108, () => { ui.pickIdx = idx; });
      });
      if (pages > 1) {
        const turn = d => { ui.pickPage = (ui.pickPage + d + pages) % pages; ui.pickIdx = ui.pickPage * 2; };
        button('prev', 30, 308, 40, 24, '<', '', () => turn(-1));
        button('nextPage', 170, 308, 40, 24, '>', '', () => turn(1));
        textC((ui.pickPage + 1) + ' / ' + pages, MID, 314, COL.paper);
      }
      button('comeback', 45, 350, 150, 30, '이 컨셉으로 컴백', 'go', () => act.comeback(list[ui.pickIdx]));
    }

    function stage() {
      const s = st();
      const rec = s.comebacks[s.comebacks.length - 1];
      const c = R.ENDING[rec.id];
      scene('stage');
      const beat = Math.floor(ui.now / 280);
      S.character(g(), MID, 148 - (beat % 2) * 4, ['front', 'side', 'back', 'side'][beat % 4], beat % 4 === 3, 1);
      dark(6, 6, 228, 18, c.name + ' 컴백 무대');
      panel();
      paper(24, 196, 192, 104);
      const rr = h.rankRoll(rec);
      if (!rr.done) {   // 순위가 굴러가는 동안(밤작업 12/18)
        textC(rr.rank + '위', MID, 230, COL.mute, BIG);
        hit('rollSkip', 24, 196, 192, 104, h.skipRoll);
      } else {
        if (rec.rank <= 3) for (let i = 0; i < 24; i++) rect((i * 83) % W, (i * 47 + Math.floor(ui.now / 40)) % 170, 3, 3, ['#ffd66b', '#ff9a5c', '#5fd0bd', '#d8508f'][i % 4]);
        textC(rec.rank + '위!', MID, 204 - (rr.t < 300 ? Math.round(Math.sin(rr.t / 300 * Math.PI) * 6) : 0), '#b8402a', BIG);
        textC('음악방송 ' + rec.score + '점' + (rec.bonus != null ? ' (' + (rec.bonus >= 0 ? '+' : '') + Math.round(rec.bonus * 100) + '%)' : ''), MID, 236, COL.mute);
        textC('팬 +' + R.fmtFans(rec.fans), MID, 254);
        textC('"' + rec.comment + '"', MID, 276);
      }
      hud(312);
      button('stageNext', 50, 348, 140, 28, s.week >= D.rules.weeks ? '5년의 끝' : '다음 주', 'go', act.nextWeek);
    }

    function ending(id, comebacks, fans, preview) {
      const t = R.endingTexts(id, comebacks, fans);
      rect(0, 0, W, H, t.color);
      for (let i = 0; i < 50; i++) rect((i * 83) % W, (i * 47 + Math.floor(ui.now / 60)) % 170, 2, 2, 'rgba(255,255,255,.5)');
      rect(70, 150, 100, 4, 'rgba(0,0,0,.35)');
      S.character(g(), MID, 152, 'front', false, 2);
      dark(8, 180, 224, 180);
      text(t.name, 16, 188, COL.on);
      let y = 212;
      t.lines.forEach(line => { wrap(line, 208).forEach(l => { text(l, 16, y, COL.paper); y += 15; }); y += 8; });
      text(t.summary, 16, 338, COL.teal);
      if (preview) button('endClose', 170, 6, 62, 22, '닫기', '', act.closePreview);
      else {
        textC('플레이 ' + Math.round(st().playMs / 60000) + '분', MID, 376, COL.paper);
        button('toTitle', 170, 6, 62, 22, '타이틀로', '', () => { ui.screen = 'title'; });
      }
    }

    return { title, home, party, plan, watch, stats, pickConcept, stage, ending };
  };
})();
