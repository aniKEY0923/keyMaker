// 효과음. 소리 파일 없이 브라우저에서 8비트 소리를 바로 만듭니다(Web Audio).
// 브라우저는 사람이 화면을 누르기 전에는 소리를 막으므로, 처음 누를 때 켭니다.
// 끄고 켜기는 타이틀의 '소리' 버튼. 저장 키 keymaker-sound
(function () {
  const KEY = 'keymaker-sound';
  let ctx = null, master = null;
  let on = true;
  try { on = localStorage.getItem(KEY) !== 'off'; } catch (e) {}

  function unlock() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!ctx) {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.22;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
  }
  document.addEventListener('pointerdown', unlock, true);
  document.addEventListener('keydown', unlock, true);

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
    ending() {
      seq([[N.G4, 0.14], [N.C5, 0.14], [N.E5, 0.14], [N.G5, 0.28], [N.E5, 0.14], [N.G5, 0.14], [N.C6, 0.6]], 'triangle', 0.2);
      seq([[N.C4, 0.56], [N.G4, 0.42], [N.C5, 0.6]], 'square', 0.05);
    }
  };

  window.Sfx = {
    play(name) {
      if (!on || !ctx || ctx.state !== 'running' || !SOUNDS[name]) return;
      try { SOUNDS[name](); } catch (e) {}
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
