// 효과음. 소리 파일 없이 브라우저에서 8비트 소리를 바로 만듭니다(Web Audio).
// 브라우저는 사람이 화면을 누르기 전에는 소리를 막으므로, 처음 누를 때 켭니다.
// 끄고 켜기는 타이틀의 '소리' 버튼. 저장 키 keymaker-sound
(function () {
  const KEY = 'keymaker-sound';
  let ctx = null, master = null;
  let on = true;
  try { on = localStorage.getItem(KEY) !== 'off'; } catch (e) {}

  // 아이폰(12/18): 무음 모드(벨 끔)이면 Web Audio 가 통째로 꺼집니다.
  // 소리를 '재생' 종류로 알려 주면 무음 모드에서도 납니다(음악 앱처럼). 새 iOS 는 audioSession, 예전 iOS 는 무음 <audio> 를 한 번 틀어 같은 효과
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
  let silentEl = null;
  function silentAudio() {
    if (silentEl || navigator.audioSession) return;
    // 0.1초 무음 wav 를 그 자리에서 만듭니다
    const n = 800, buf = new ArrayBuffer(44 + n), dv = new DataView(buf);
    const str = (o, s) => { for (let i = 0; i < s.length; i++) dv.setUint8(o + i, s.charCodeAt(i)); };
    str(0, 'RIFF'); dv.setUint32(4, 36 + n, true); str(8, 'WAVEfmt '); dv.setUint32(16, 16, true);
    dv.setUint16(20, 1, true); dv.setUint16(22, 1, true); dv.setUint32(24, 8000, true); dv.setUint32(28, 8000, true);
    dv.setUint16(32, 1, true); dv.setUint16(34, 8, true); str(36, 'data'); dv.setUint32(40, n, true);
    for (let i = 0; i < n; i++) dv.setUint8(44 + i, 128);
    silentEl = new Audio(URL.createObjectURL(new Blob([buf], { type: 'audio/wav' })));
    silentEl.setAttribute('playsinline', '');
    silentEl.loop = true;
    const p = silentEl.play();
    if (p && p.catch) p.catch(() => { silentEl = null; });
  }

  function unlock() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!ctx) {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.22;
      master.connect(ctx.destination);
    }
    if (ctx.state !== 'running') {
      ctx.resume();
      // 아이폰은 누르는 순간 아주 짧은 소리를 한 번 내야 풀립니다
      const b = ctx.createBufferSource();
      b.buffer = ctx.createBuffer(1, 1, 22050);
      b.connect(ctx.destination);
      b.start(0);
    }
    silentAudio();
  }
  // 아이폰은 손을 뗄 때(touchend, click)만 소리를 풀어 줍니다. pointerdown 만으로는 안 됨
  document.addEventListener('pointerdown', unlock, true);
  document.addEventListener('touchend', unlock, true);
  document.addEventListener('click', unlock, true);
  document.addEventListener('keydown', unlock, true);
  // 다른 앱에 갔다 오면 다시 멈춰 있을 수 있어 돌아올 때 풀기
  document.addEventListener('visibilitychange', () => { if (!document.hidden && ctx && ctx.state !== 'running') ctx.resume(); });

  // 음 하나. at: 지금부터 몇 초 뒤, dur: 길이(초), slide: 끝 음높이
  function tone(freq, at, dur, type, vol, slide) {
    const t = ctx.currentTime + at;
    const o = ctx.createOscillator(), v = ctx.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.linearRampToValueAtTime(slide, t + dur);
    v.gain.setValueAtTime(0, t);
    v.gain.linearRampToValueAtTime(vol || 0.2, t + 0.008);
    v.gain.setValueAtTime(vol || 0.2, t + dur * 0.6);
    v.gain.linearRampToValueAtTime(0, t + dur);
    o.connect(v); v.connect(master);
    o.start(t); o.stop(t + dur + 0.02);
  }

  let noiseBuf = null;
  function noise(at, dur, vol, cut) {
    if (!noiseBuf) {
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.3, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const t = ctx.currentTime + at;
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), v = ctx.createGain();
    s.buffer = noiseBuf;
    f.type = 'lowpass'; f.frequency.value = cut || 1500;
    v.gain.setValueAtTime(vol, t);
    v.gain.linearRampToValueAtTime(0, t + dur);
    s.connect(f); f.connect(v); v.connect(master);
    s.start(t); s.stop(t + dur + 0.02);
  }

  // 음 여러 개를 차례로. notes: [주파수, 길이] 목록
  function seq(notes, type, vol, gap) {
    let at = 0;
    for (const [f, d] of notes) { if (f) tone(f, at, d, type, vol); at += d + (gap || 0); }
  }

  const N = { G3: 196, C4: 262, D4: 294, E4: 330, F4: 349, G4: 392, A4: 440, B4: 494, C5: 523, D5: 587, E5: 659, F5: 698, G5: 784, A5: 880, B5: 988, C6: 1047, E6: 1319, G6: 1568 };

  const SOUNDS = {
    tap() { tone(N.A5, 0, 0.035, 'square', 0.07); },
    step() { noise(0, 0.03, 0.05, 900); },
    good() { seq([[N.E5, 0.06], [N.A5, 0.09]], 'square', 0.1); },
    daily() { seq([[N.G5, 0.07], [N.B5, 0.1]], 'triangle', 0.18); },
    great() {
      seq([[N.C5, 0.06], [N.E5, 0.06], [N.G5, 0.06], [N.C6, 0.16]], 'square', 0.11);
      tone(N.G6, 0.26, 0.08, 'triangle', 0.12); tone(N.C6 * 2, 0.34, 0.12, 'triangle', 0.1);
    },
    fail() { tone(N.E4, 0, 0.14, 'square', 0.1); tone(N.C4, 0.15, 0.3, 'square', 0.1, N.G3); },
    down() { seq([[N.G4, 0.16], [N.E4, 0.16], [N.C4, 0.34]], 'triangle', 0.22); },
    // 주 결과에서 능력 막대가 찰 때. i 번째 줄일수록 음이 높아집니다
    rise(i) {
      const f = [N.C5, N.D5, N.E5, N.G5, N.A5, N.C6][(i || 0) % 6];
      tone(f, 0, 0.1, 'square', 0.07, f * 1.5);
      tone(f * 2, 0.07, 0.06, 'triangle', 0.1);
    },
    result() { seq([[N.C5, 0.08], [N.E5, 0.08], [N.G5, 0.08], [N.C6, 0.22]], 'triangle', 0.2); },
    award() {
      seq([[N.C5, 0.07], [N.C5, 0.07], [N.C5, 0.07], [N.F5, 0.3]], 'square', 0.11, 0.02);
      tone(N.A5, 0.3, 0.3, 'triangle', 0.12);
    },
    miss() { seq([[N.G4, 0.12], [N.F4, 0.24]], 'triangle', 0.18); },
    fanfare() {
      seq([[N.C5, 0.09], [N.E5, 0.09], [N.G5, 0.09], [N.C6, 0.09], [0, 0.04], [N.G5, 0.09]], 'square', 0.1);
      for (const f of [N.C6, N.E5, N.G5]) tone(f, 0.5, 0.5, f === N.C6 ? 'square' : 'triangle', 0.09);
    },
    birthday() { seq([[N.G5, 0.1], [N.G5, 0.1], [N.A5, 0.18], [N.G5, 0.18], [N.C6, 0.18], [N.B5, 0.3]], 'triangle', 0.2, 0.02); },
    gift() { seq([[N.C6, 0.06], [N.E6, 0.06], [N.G6, 0.14]], 'triangle', 0.18); },
    // ── 버튼 행동 ──
    praise() {   // 칭찬: 반짝이며 올라가는 소리
      seq([[N.G5, 0.05], [N.C6, 0.05], [N.E6, 0.05], [N.G6, 0.14]], 'triangle', 0.17);
      tone(N.C6 * 2, 0.2, 0.12, 'square', 0.04);
    },
    present() { seq([[N.E5, 0.07], [N.G5, 0.07], [N.C6, 0.07], [N.E6, 0.22]], 'square', 0.09); },   // 선물 건네기
    // ── 한 주 구경의 몸짓 ──
    ok() { tone(N.C6, 0, 0.05, 'square', 0.07); tone(N.G6, 0.05, 0.09, 'triangle', 0.12); },   // 박자 O
    ng() { tone(N.D4, 0, 0.08, 'square', 0.08); tone(N.G3 * 0.9, 0.08, 0.14, 'square', 0.07); },   // 박자 X
    blip() {     // 떠들기: 높낮이가 조금씩 다른 짧은 소리 셋
      for (let i = 0; i < 3; i++) tone(620 + Math.random() * 360, i * 0.07, 0.04, 'square', 0.05);
    },
    scribble() { for (let i = 0; i < 4; i++) noise(i * 0.07, 0.045, 0.07, 5000); },   // 메모
    note() { tone(N.E5, 0, 0.12, 'triangle', 0.15); tone(N.A5, 0.13, 0.18, 'triangle', 0.15); },   // 노래
    shutter() { noise(0, 0.03, 0.18, 7000); noise(0.05, 0.06, 0.1, 2500); },   // 사진
    splash() { noise(0, 0.12, 0.08, 1200); noise(0.1, 0.1, 0.05, 2000); },     // 물, 요리
    // ── 밤작업 12/18 ──
    news() { noise(0, 0.08, 0.08, 3500); seq([[0, 0.06], [N.E5, 0.07], [N.B5, 0.14]], 'triangle', 0.16); },   // 소식 카드: 종이 소리와 딩동
    achieve() {   // 도전과제
      seq([[N.G5, 0.06], [N.B5, 0.06], [N.D5 * 2, 0.06], [N.G6, 0.2]], 'square', 0.08);
      tone(N.G6 * 1.5, 0.26, 0.16, 'triangle', 0.08);
    },
    roll() { tone(N.A5 + Math.random() * 200, 0, 0.025, 'square', 0.05); },   // 순위 굴러가기 한 칸
    flip() { noise(0, 0.05, 0.12, 4500); tone(N.D5, 0.03, 0.05, 'triangle', 0.08); },   // 카드 뒤집기
    hit() { tone(N.C6, 0, 0.04, 'square', 0.1); tone(N.E6, 0.04, 0.08, 'triangle', 0.12); },   // 미니게임 맞춤
    whiff() { noise(0, 0.08, 0.06, 900); },   // 미니게임 놓침
    ending() {
      seq([[N.G4, 0.14], [N.C5, 0.14], [N.E5, 0.14], [N.G5, 0.28], [N.E5, 0.14], [N.G5, 0.14], [N.C6, 0.6]], 'triangle', 0.2);
      seq([[N.C4, 0.56], [N.G4, 0.42], [N.C5, 0.6]], 'square', 0.05);
    }
  };

  window.Sfx = {
    play(name, arg) {
      if (!on || !ctx || ctx.state !== 'running' || !SOUNDS[name]) return;
      try { SOUNDS[name](arg); } catch (e) {}
    },
    get on() { return on; },
    toggle() {
      on = !on;
      try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch (e) {}
      if (on) { unlock(); setTimeout(() => SOUNDS.good && window.Sfx.play('good'), 30); }
      return on;
    }
  };
})();
