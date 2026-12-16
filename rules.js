// 게임 규칙. 화면과 무관해서 도구/시험.html 에서 자동으로 여러 판을 돌릴 수 있습니다.
(function () {
  const D = window.DATA, C = window.CHARACTER, R = D.rules, T = D.temp;
  const AB = D.abilities.map(a => a.id);
  const SCHED = {};
  D.schedules.forEach(s => { SCHED[s.id] = s; });
  const ENDING = {};
  D.endings.forEach(e => { ENDING[e.id] = e; });
  const CONCEPTS = D.endings.filter(e => !e.special);

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const round2 = v => Math.round(v * 100) / 100;
  const abName = id => D.abilities.find(a => a.id === id).name;
  // 화면에는 능력을 10배(0 ~ 1000) 정수로 보여 줍니다. 속값은 0 ~ 100 그대로
  const abShow = v => Math.floor(v * 10 + 1e-6);
  const gainShow = v => Math.round(v * 10);
  const emptyPlan = () => new Array(R.slots).fill(null);

  let rng = Math.random;

  // 능력이 높을수록 덜 오릅니다. 0 에서 gainCurve.low 배, 100 에서 gainCurve.high 배
  const curveAt = v => R.gainCurve ? R.gainCurve.low + (R.gainCurve.high - R.gainCurve.low) * v / R.abilityMax : 1;
  const gainOf = (state, k, pts) => pts * R.gainRate * curveAt(state.stats[k]);

  function newState() {
    const stats = {}, raised = {};
    AB.forEach(a => { stats[a] = C.start[a] || 0; raised[a] = 0; });
    return {
      v: 2,
      week: 1,
      stats,
      affinity: T.affinity.start,
      player: null,        // { name, month, day }
      gifts: [],           // { month, item }
      raised,              // 능력을 올린 스케줄 횟수 (엔딩 동점 처리)
      stamina: R.startStamina,
      mood: R.startMood,
      fans: C.startFans,
      plan: emptyPlan(),
      lastPlan: null,
      praised: false,
      restQueue: [],       // 앓아눕기, 번아웃으로 쉴 칸
      sickCount: 0,
      burnouts: 0,
      snacks: 0,           // 2단계 간식
      comeback: null,      // { month, list }
      lastComeback: null,
      comebacks: [],       // { month, id, rank, score, fans }
      phase: 'home',       // home, watch, result, pick, stage, ending
      slot: 0,
      run: null,
      ending: null,
      playMs: 0
    };
  }

  function giveGift(state, id) {
    const x = D.giftItems.find(i => i.id === id);
    state.gaveWeek = state.week;
    state.mood = clamp(state.mood + x.mood, 0, 100);
    state.stamina = clamp(state.stamina + (x.stamina || 0), 0, 100);
    bond(state, x.affinity);
    if (x.kind === 'food') state.snacks++;
    if (x.ability) state.stats[x.ability] = round2(Math.min(R.abilityMax, state.stats[x.ability] + D.giftAbilityUp));
    let effect = '기분 ' + (x.mood > 0 ? '+' : '') + x.mood;
    if (x.stamina) effect += ', 체력 +' + x.stamina;
    if (x.ability) effect += ', ' + abName(x.ability) + ' +' + gainShow(D.giftAbilityUp);
    return { line: x.line, effect };
  }

  // 번아웃 휴가 고르기
  function chooseVacation(state, id) {
    const v = D.vacations.find(x => x.id === id);
    state.vacation = { pending: false, id };
    if (v.affinity) bond(state, v.affinity);
    return v;
  }

  // 새 주가 시작될 때 가끔, 키가 혼자 외출해서 선물을 사 옵니다
  function tryOuting(state) {
    const O = D.outing;
    if (state.outing || (state.lastOuting && state.week - state.lastOuting < O.gap)) return;
    const top = rankedAbilities(state)[0];
    if (affinityOf(state) < O.affinity || state.mood < O.mood || state.stats[top] < O.ability) return;
    if (rng() < O.chance) state.outing = { week: state.week, ability: top };
  }

  function takeOuting(state) {
    if (!state.outing) return;
    state.gifts = (state.gifts || []).concat({ week: state.week, item: D.outing.gifts[state.outing.ability].item });
    state.lastOuting = state.week;
    state.outing = null;
    state.mood = clamp(state.mood + T.gift.moodUp, 0, 100);
    bond(state, T.affinity.gift);
  }

  // ───────── 소식 카드 [기획 제안 24] (밤작업 12/18) ─────────
  // 새 주가 시작될 때 가끔 한 장. 시상식, 외출, 생일처럼 다른 일이 있는 주에는 나오지 않습니다
  const cardOf = id => D.newsCards.list.find(c => c.id === id);
  function tryCard(state) {
    const N = D.newsCards;
    if (!N || !D.extras || !D.extras.newsCards || state.card || state.ceremony || state.outing) return;
    if (isBirthday(state) || giftReady(state)) return;
    if (state.lastCard && state.week - state.lastCard < N.gap) return;
    if (rng() >= N.chance) return;
    const c = N.list[Math.floor(rng() * N.list.length)];
    state.card = { id: c.id, week: state.week, fans: cardFans(state, c) };
  }
  function cardFans(state, c) {
    let f = c.fans || 0;
    for (const k in (c.per || {})) f += c.per[k] * state.stats[k];
    return Math.round(f / 100) * 100;
  }
  // 카드에 적힌 효과 글
  function cardEffect(state) {
    const card = state.card, c = cardOf(card.id), out = [];
    if (c.choice) return ['수락하면 이번 주 하루가 예능', '거절하면 기분 ' + c.declineMood];
    if (card.fans) out.push('팬 +' + fmtFans(card.fans));
    if (c.mood) out.push('기분 ' + (c.mood > 0 ? '+' : '') + c.mood);
    if (c.stamina) out.push('체력 ' + (c.stamina > 0 ? '+' : '') + c.stamina);
    if (c.affinity) out.push('친밀도 +' + c.affinity);
    if (c.rest) out.push('이번 주 첫날은 쉬어요');
    return [out.join(', ')];
  }
  // 카드 넘기기. accept 는 섭외 수락 여부. 키의 한마디를 돌려줍니다
  function takeCard(state, accept) {
    const card = state.card;
    if (!card) return '';
    const c = cardOf(card.id);
    let line = c.line;
    if (c.choice) {
      if (accept) {
        const day = Math.floor(rng() * R.slots);
        state.booked = { week: state.week, day, id: c.sched };
        applyBooking(state);
      } else { state.mood = clamp(state.mood + c.declineMood, 0, 100); line = c.noLine; }
    } else {
      state.fans += card.fans || 0;
      if (c.mood) state.mood = clamp(state.mood + c.mood, 0, 100);
      if (c.stamina) state.stamina = clamp(state.stamina + c.stamina, 0, 100);
      if (c.affinity) bond(state, c.affinity);
      for (let i = 0; i < (c.rest || 0); i++) state.restQueue.push('cold');
    }
    state.cards = (state.cards || []).concat(c.id);
    state.lastCard = state.week;
    state.card = null;
    return line;
  }
  // 섭외가 잡힌 날은 그 스케줄로 고정
  const bookedDay = state => state.booked && state.booked.week === state.week ? state.booked.day : -1;
  function applyBooking(state) {
    const d = bookedDay(state);
    if (d >= 0) state.plan[d] = state.booked.id;
  }

  // 부를 이름에 따른 타고난 능력. 새 게임 첫 주에 한 번만
  function applyTrait(state, nick) {
    if (state.trait || state.week !== 1) return;
    const known = nick !== 'custom' && Object.prototype.hasOwnProperty.call(D.traits, nick);
    const t = D.traits[known ? nick : 'custom'];
    let add = t.add;
    if (!add) {
      const a = AB[Math.floor(rng() * AB.length)];
      const rest = AB.filter(x => x !== a);
      add = { [a]: 8, [rest[Math.floor(rng() * rest.length)]]: 4 };
    }
    for (const k in add) state.stats[k] = Math.min(R.abilityMax, state.stats[k] + add[k]);
    state.trait = nick;
    state.hello = t.line;
  }

  function isUnlocked(state, id) {
    const u = SCHED[id].unlock;
    if (!u || window.UNLOCK_ALL) return true;   // UNLOCK_ALL 은 개발 메뉴의 디버그용
    if (u.fans != null) return state.fans >= u.fans;
    return state.stats[u.ability] >= u.value;
  }

  function lockText(id) {
    const u = SCHED[id].unlock;
    if (!u) return '';
    if (u.fans != null) return '팬 ' + fmtFans(u.fans) + '이면 열려요';
    return abName(u.ability) + ' ' + abShow(u.value) + '이면 열려요';
  }

  function fmtFans(n) {
    if (n < 10000) return Math.round(n).toLocaleString('en-US');
    const man = n / 10000;
    if (man >= 100) return Math.floor(man) + '만';
    return (Math.floor(man * 10) / 10) + '만';
  }

  // 1주차는 키의 생일에 시작합니다. 해는 계산용이라 화면에 보이지 않습니다
  const DAY = 86400000;
  const BASE = Date.UTC(2001, C.birthday.month - 1, C.birthday.day);
  function dateLabel(week) {
    const w = Math.min(week, R.weeks);
    const d = new Date(BASE + (w - 1) * 7 * DAY);
    return { year: Math.floor((w - 1) / 52) + 1, mon: d.getUTCMonth() + 1, week: Math.floor((d.getUTCDate() - 1) / 7) + 1 };
  }
  // 그 주 7일 안에 월, 일이 들어 있는지. 2월 29일은 없는 해에 28일로 칩니다
  function weekHas(week, month, day) {
    for (let i = 0; i < 7; i++) {
      const d = new Date(BASE + ((week - 1) * 7 + i) * DAY);
      if (d.getUTCMonth() + 1 !== month) continue;
      const last = new Date(Date.UTC(d.getUTCFullYear(), month, 0)).getUTCDate();
      if (d.getUTCDate() === Math.min(day, last)) return true;
    }
    return false;
  }

  const canStart = state => state.plan.every(Boolean);

  const affinityOf = state => state.affinity == null ? T.affinity.start : state.affinity;
  const bond = (state, v) => { state.affinity = clamp(affinityOf(state) + v, 0, 100); };

  // 유저 생일이 있는 달, 친밀도와 컨디션이 좋으면 선물. 그 달에 한 번
  function giftReady(state) {
    const p = state.player, G = T.gift;
    if (!p || !weekHas(state.week, p.month, p.day)) return false;
    if ((state.gifts || []).some(x => x.week === state.week)) return false;
    return affinityOf(state) >= G.affinity && state.mood >= G.mood && state.stamina >= G.stamina;
  }

  function takeGift(state) {
    if (!giftReady(state)) return null;
    const list = C.lines.gifts;
    const item = list[(state.gifts || []).length % list.length];
    state.gifts = (state.gifts || []).concat({ week: state.week, item });
    state.mood = clamp(state.mood + T.gift.moodUp, 0, 100);
    bond(state, T.affinity.gift);
    return item;
  }

  function praise(state) {
    if (state.praised) return false;
    state.praised = true;
    state.mood = clamp(state.mood + T.praiseMood, 0, 100);
    bond(state, T.affinity.praise);
    return true;
  }

  // 생일이 있는 달에 아직 축하하지 않았는지
  const isBirthday = state => weekHas(state.week, C.birthday.month, C.birthday.day) && state.birthday !== state.week;

  function celebrate(state) {
    if (!isBirthday(state)) return 0;
    state.birthday = state.week;
    state.mood = clamp(state.mood + T.birthdayMood, 0, 100);
    const fans = state.week > 1 ? T.birthdayFans : 0;
    state.fans += fans;
    bond(state, T.affinity.birthday);
    return fans;
  }

  function startMonth(state) {
    if (!canStart(state)) return false;
    state.phase = 'watch';
    state.slot = 0;
    state.run = {
      stats: Object.assign({}, state.stats),
      fans: state.fans,
      unlocked: D.schedules.filter(s => isUnlocked(state, s.id)).map(s => s.id),
      log: [],
      news: []
    };
    return true;
  }

  // 다음에 지나갈 칸이 무엇인지
  function peekSlot(state) {
    if (state.restQueue.length) return { kind: state.restQueue[0], id: null, care: false };
    const id = state.plan[state.slot];
    const care = id !== 'sleep' && (state.stamina <= T.careStamina || state.mood <= T.careMood);
    return { kind: 'sched', id, care };
  }

  function rollStars(state, s) {
    let sum = 0, w = 0;
    for (const k in s.points) { sum += state.stats[k] * s.points[k]; w += s.points[k]; }
    const score = ((w ? sum / w : 0) + state.mood) / 2 / 100;
    const p3 = T.star3Base + T.star3Per * score;
    let p1 = T.star1Base - T.star1Per * score;
    if (state.mood < T.star1LowMood) p1 += T.star1LowMoodAdd;
    const r = rng();
    if (r < p3) return 3;
    if (r > 1 - p1) return 1;
    return 2;
  }

  function playSlot(state, rest) {
    const next = peekSlot(state);
    const res = { kind: next.kind, id: null, stars: 0, gains: {}, fans: 0, rested: false, low: false, events: [] };

    if (next.kind === 'sick') {
      state.restQueue.shift();
      state.stamina = R.sickRestStamina;
    } else if (next.kind === 'cold') {   // 소식 카드 '감기': 하루 쉬며 체력 조금
      state.restQueue.shift();
      state.stamina = clamp(state.stamina + 10, 0, 100);
    } else if (next.kind === 'burnout') {
      state.restQueue.shift();
      const v = state.vacation && state.vacation.id ? D.vacations.find(x => x.id === state.vacation.id) : null;
      state.stamina = v ? v.stamina : R.burnoutRecover.stamina;
      state.mood = v ? v.mood : R.burnoutRecover.mood;
      if (v && v.ability) {
        const top = rankedAbilities(state)[0];
        state.stats[top] = round2(Math.min(R.abilityMax, state.stats[top] + v.ability / R.burnoutSlots));
      }
      if (!state.restQueue.length) state.vacation = null;
    } else {
      let id = next.id;
      if (rest && id !== 'sleep') { id = 'sleep'; res.rested = true; bond(state, T.affinity.rest); }
      const s = SCHED[id];
      res.id = id;
      const factor = state.stamina <= T.lowStamina ? T.lowStaminaFactor : 1;
      res.low = factor < 1 && Object.keys(s.points).length > 0;
      // 작업과 활동은 성공 여부가 있습니다. 작업은 오르는 양, 활동은 팬이 달라집니다
      if (s.act || s.tab === 'work') res.stars = rollStars(state, s);
      const quality = s.tab === 'work' ? T.starGain[res.stars - 1] : 1;
      for (const k in s.points) {
        const before = state.stats[k];
        state.stats[k] = round2(Math.min(R.abilityMax, before + s.points[k] * R.gainRate * factor * quality * curveAt(before)));
        res.gains[k] = round2(state.stats[k] - before);
        state.raised[k]++;
      }
      if (s.fans) {
        res.fans = Math.round(s.fans * R.fanScale * T.starFans[res.stars - 1] * factor / 100) * 100;
        state.fans += res.fans;
      }
      // 쇼핑처럼 운이 따르는 일상: 마음에 드는 걸 사 오면 기분이 더 오릅니다
      if (s.luck) res.lucky = rng() < s.luck.chance;
      const dMood = s.mood + (res.stars === 1 ? T.star1Mood : res.stars === 3 ? T.star3Mood : 0) + (res.lucky ? s.luck.mood : 0);
      state.stamina = clamp(state.stamina + s.stamina, 0, 100);
      state.mood = clamp(state.mood + dMood, 0, 100);

      // 번아웃이 앓아눕기보다 먼저
      if (state.stamina <= R.burnoutStamina && state.mood <= R.burnoutMood) {
        state.burnouts++;
        for (let i = 0; i < R.burnoutSlots; i++) state.restQueue.push('burnout');
        state.vacation = { pending: true, id: null };
        res.events.push('burnout');
        bond(state, T.affinity.collapse);
      } else if (state.stamina <= 0) {
        state.sickCount++;
        for (let i = 0; i < R.sickSlots; i++) state.restQueue.push('sick');
        res.events.push('sick');
        bond(state, T.affinity.collapse);
      }
    }
    // 도전과제용 기록(밤작업 12/18): 해 본 스케줄, 대성공 수
    if (res.id) { state.did = state.did || {}; state.did[res.id] = 1; }
    if (res.stars === 3) state.greats = (state.greats || 0) + 1;
    state.run.log.push(res);
    state.slot++;
    return res;
  }

  function eligibleConcepts(state) {
    const used = state.comebacks.map(c => c.id);
    const cb = D.comeback;
    return CONCEPTS.filter(c =>
      !used.includes(c.id) &&
      state.stats[c.main] >= cb.mainMin &&
      state.stats[c.sub] >= cb.subMin &&
      state.stats[c.main] >= state.stats[c.sub]
    ).map(c => c.id);
  }

  function finishMonth(state) {
    const news = state.run.news;
    news.length = 0;
    if (state.run.log.some(r => r.events.includes('burnout'))) news.push({ type: 'burnout' });
    if (state.run.log.some(r => r.events.includes('sick'))) news.push({ type: 'sick' });

    if (state.comeback && state.comeback.week === state.week) {
      news.push({ type: 'comebackNow' });
    } else if (!state.comeback && state.week + D.comeback.lead <= R.weeks &&
      (state.lastComeback == null || state.week + D.comeback.lead - state.lastComeback >= D.comeback.gap)) {
      const list = eligibleConcepts(state);
      if (list.length) {
        state.comeback = { week: state.week + D.comeback.lead, list };
        news.push({ type: 'comebackNext' });
      }
    }
    D.schedules.forEach(s => {
      if (s.unlock && isUnlocked(state, s.id) && !state.run.unlocked.includes(s.id)) news.push({ type: 'unlock', id: s.id });
    });
    state.phase = 'result';
  }

  // 컴백 고르기 목록: 예고 때 조건이 맞은 것 + 그 사이에 새로 맞은 것
  function pickList(state) {
    const set = new Set(state.comeback ? state.comeback.list : []);
    eligibleConcepts(state).forEach(id => set.add(id));
    return CONCEPTS.map(c => c.id).filter(id => set.has(id))
      .sort((a, b) => stageScore(state, b) - stageScore(state, a));
  }

  function stageScore(state, id) {
    const c = ENDING[id];
    return state.stats[c.main] * 2 + state.stats[c.sub] + state.mood / D.comeback.moodDivisor;
  }

  function rankOf(score) {
    const i = D.comeback.rankScore.findIndex(v => score >= v);
    return i < 0 ? D.comeback.rankScore.length + 1 : i + 1;
  }

  function afterResult(state) {
    if (state.comeback && state.comeback.week === state.week) state.phase = 'pick';
    else nextMonth(state);
  }

  // bonus: 미니게임 결과(-0.1 ~ +0.1). 없으면 0
  function doComeback(state, id, bonus) {
    const score = stageScore(state, id) * (1 + (bonus || 0));
    const rank = rankOf(score);
    const fans = D.comeback.rankFans[rank - 1];
    const group = D.comeback.comments[rank <= 3 ? 0 : rank <= 7 ? 1 : 2];
    const rec = { week: state.week, id, rank, score: Math.round(score), fans, comment: group[Math.floor(rng() * group.length)] };
    if (bonus != null) rec.bonus = bonus;
    state.fans += fans;
    state.comebacks.push(rec);
    state.lastComeback = state.week;
    state.comeback = null;
    state.phase = 'stage';
    return rec;
  }

  function nextMonth(state) {
    state.lastPlan = state.plan.slice();
    state.plan = emptyPlan();
    state.praised = false;
    state.run = null;
    state.slot = 0;
    if (state.week >= R.weeks) {
      state.ending = judge(state);
      state.phase = 'ending';
      return;
    }
    state.week++;
    state.phase = 'home';
    tryOuting(state);
    if (weekHas(state.week, 12, 31) && state.ceremonyWeek !== state.week) state.ceremony = makeCeremony(state);
    tryCard(state);
  }

  // 연말 시상식과 콘서트. 12월 31일이 든 주가 시작될 때 열립니다
  function makeCeremony(state) {
    const A = D.awards;
    const since = state.yearStart || { week: 0, fans: C.startFans };
    const cbs = state.comebacks.filter(c => c.week > since.week);
    const best = cbs.length ? Math.min.apply(null, cbs.map(c => c.rank)) : 0;
    const gain = state.fans - since.fans;
    const top = rankedAbilities(state)[0];
    const awards = [
      { name: '올해의 가수상', won: !!best && best <= A.grandRank, hint: best ? '컴백 최고 ' + best + '위' : '올해 컴백이 없었어요' },
      { name: '인기상', won: gain >= A.fansGain, hint: '올해 팬 +' + fmtFans(Math.max(0, gain)) },
      { name: abName(top) + '상', won: state.stats[top] >= A.abilityMin, hint: abName(top) + ' ' + abShow(state.stats[top]) },
      { name: '베스트 파트너상', won: affinityOf(state) >= A.affinity, hint: '친밀도 ' + Math.floor(affinityOf(state)) }
    ];
    const wins = awards.filter(a => a.won).length;
    return { week: state.week, year: dateLabel(state.week).year, awards, wins, fans: A.concertFans + wins * A.winFans };
  }

  function finishCeremony(state) {
    const c = state.ceremony;
    if (!c) return;
    state.fans += c.fans;
    state.mood = clamp(state.mood + c.wins * D.awards.winMood, 0, 100);
    bond(state, c.wins * 0.5);
    state.awardsWon = (state.awardsWon || 0) + c.wins;
    state.awardNames = (state.awardNames || []).concat(c.awards.filter(a => a.won).map(a => a.name));
    state.yearStart = { week: state.week, fans: state.fans };
    state.ceremonyWeek = state.week;
    state.ceremony = null;
  }

  function fillLast(state) {
    if (!state.lastPlan || !state.lastPlan.every(Boolean)) return false;
    state.plan = state.lastPlan.slice();
    applyBooking(state);
    return true;
  }

  // 능력 높은 순. 같은 값이면 그 능력을 올린 스케줄을 더 많이 한 쪽 (제안 35)
  function rankedAbilities(state) {
    return AB.slice().sort((a, b) => (state.stats[b] - state.stats[a]) || (state.raised[b] - state.raised[a]) || (AB.indexOf(a) - AB.indexOf(b)));
  }

  // 엔딩 판정 (제안 29, 34, 49)
  function judge(state) {
    const E = D.endingRules;
    if (state.burnouts >= E.burnouts) return 'rest';
    if (state.snacks >= E.snacks) return 'chubby';
    if (AB.every(a => state.stats[a] >= E.allMin) && state.comebacks.length >= E.allComebacks) return 'allround';
    if (!state.comebacks.length) return 'preparing';
    // [조정 12/12] 컴백한 컨셉과 상관없이 키운 능력으로 정합니다.
    // 1등 능력이 주 능력인 컨셉 가운데 보조 능력이 가장 높은 것 (1, 2등 짝이 있으면 그 컨셉)
    const order = rankedAbilities(state);
    return CONCEPTS.filter(c => c.main === order[0])
      .sort((x, y) => order.indexOf(x.sub) - order.indexOf(y.sub))[0].id;
  }

  function endingTexts(id, comebackCount, fans) {
    const e = ENDING[id];
    const fanLine = D.endingFanLines.filter(f => fans >= f.min).pop().text;
    return {
      name: e.name,
      color: e.color,
      lines: [e.text, D.endingComebackLines[Math.min(comebackCount, 3)], fanLine],
      summary: '컴백 ' + comebackCount + '번, 팬 ' + fmtFans(fans)
    };
  }

  window.Rules = {
    tryCard, takeCard, cardEffect, cardOf, bookedDay,
    AB, gainOf, applyTrait, giveGift, chooseVacation, makeCeremony, finishCeremony, tryOuting, takeOuting, SCHED, ENDING, CONCEPTS,
    setRng: f => { rng = f; },
    abName, abShow, gainShow, fmtFans, dateLabel, weekHas, newState, isUnlocked, lockText, canStart, praise,
    startMonth, peekSlot, playSlot, finishMonth, afterResult, eligibleConcepts, pickList,
    stageScore, rankOf, doComeback, nextMonth, isBirthday, celebrate, affinityOf, giftReady, takeGift, fillLast, rankedAbilities, judge, endingTexts
  };
})();
