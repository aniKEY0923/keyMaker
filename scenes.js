// 장면 배경(단색 도형)과 캐릭터 그리기. 장면 그림은 3단계에서 갈아 끼웁니다.
(function () {
  const C = window.CHARACTER;
  const sprite = new Image();
  sprite.src = C.sprite.src;

  function r(g, x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); }

  // 걷기용: 옆모습의 다리는 34줄부터(정강이), 39줄부터(발목 아래)
  const LEG_TOP = 34, LEG_MID = 39;
  let backLegCanvas = null;
  function backLeg() {
    if (backLegCanvas) return backLegCanvas;
    const s = C.sprite, c = document.createElement('canvas');
    c.width = s.w; c.height = s.h - LEG_TOP;
    const x = c.getContext('2d');
    x.drawImage(sprite, s.side * s.w, LEG_TOP, s.w, s.h - LEG_TOP, 0, 0, s.w, s.h - LEG_TOP);
    x.globalCompositeOperation = 'source-atop';
    x.fillStyle = 'rgba(20,10,40,.45)';
    x.fillRect(0, 0, c.width, c.height);
    return (backLegCanvas = c);
  }

  function room(g, wall, floor, line) {
    r(g, 0, 0, 320, 132, wall);
    r(g, 0, 132, 320, 48, floor);
    r(g, 0, 132, 320, 2, line);
  }

  function windowAt(g, x, y, sky) {
    r(g, x, y, 50, 36, '#6a4a3a');
    r(g, x + 3, y + 3, 44, 30, sky);
    r(g, x + 24, y + 3, 2, 30, '#6a4a3a');
    r(g, x + 3, y + 17, 44, 2, '#6a4a3a');
  }

  function plant(g, x, y) {
    r(g, x + 4, y + 14, 14, 12, '#b06a3a');
    r(g, x, y + 4, 10, 10, '#3a8a5a');
    r(g, x + 10, y, 12, 14, '#4aa86a');
  }

  function lights(g, t, colors) {
    for (let i = 0; i < 6; i++) {
      const x = 20 + i * 56;
      r(g, x, 0, 8, 6, '#fffdf5');
      g.globalAlpha = 0.14 + 0.06 * Math.sin(t / 300 + i);
      g.fillStyle = colors[i % colors.length];
      g.beginPath();
      g.moveTo(x, 6); g.lineTo(x + 8, 6); g.lineTo(x + 28, 132); g.lineTo(x - 20, 132);
      g.fill();
      g.globalAlpha = 1;
    }
  }

  function crowd(g, t, y) {
    for (let i = 0; i < 22; i++) {
      const bob = Math.floor((t / 250 + i * 1.7) % 2);
      const x = i * 15 - 3;
      r(g, x + 2, y + bob, 9, 9, '#0e0b24');
      r(g, x, y + 8 + bob, 13, 30, '#0e0b24');
      if (i % 4 === 1) r(g, x + 11, y - 6 + bob, 2, 8, '#ffd66b');
    }
  }

  const SCENES = {
    home(g) {
      room(g, '#e8dcc8', '#b88a5a', '#8a6a48');
      windowAt(g, 30, 36, '#9ad0f0');
      r(g, 196, 94, 92, 38, '#5a7aa8'); r(g, 192, 86, 12, 46, '#4a6a98'); r(g, 280, 86, 12, 46, '#4a6a98'); r(g, 204, 94, 76, 12, '#6a8ab8');
      r(g, 108, 40, 30, 38, '#6a4a3a'); r(g, 111, 43, 24, 32, '#f0c86a');
      plant(g, 8, 106);
      r(g, 96, 146, 128, 10, '#c85a5a');
    },
    bed(g) {
      room(g, '#3a3868', '#5a4a58', '#2a2438');
      windowAt(g, 34, 34, '#1a1c48'); r(g, 62, 42, 6, 6, '#ffe8a0');
      r(g, 188, 106, 110, 26, '#e8e4f0'); r(g, 188, 94, 8, 44, '#6a4a3a'); r(g, 198, 100, 30, 10, '#fffdf5'); r(g, 232, 104, 66, 28, '#6a8ac8');
    },
    practice(g) {
      room(g, '#c8d0d8', '#c89a62', '#8a6a48');
      r(g, 24, 24, 272, 108, '#8aa8c0');
      for (let x = 24; x <= 296; x += 68) r(g, x, 24, 3, 108, '#5a6a80');
      r(g, 40, 30, 3, 40, '#b8d0e0'); r(g, 112, 40, 3, 60, '#b8d0e0');
      r(g, 24, 92, 272, 3, '#6a4a3a');
    },
    studio(g) {
      room(g, '#4a4058', '#6a5a48', '#2a2430');
      for (let x = 12; x < 320; x += 24) for (let y = 30; y < 74; y += 22) r(g, x, y, 16, 16, '#3a3048');
      r(g, 186, 104, 118, 10, '#8a6a48'); r(g, 192, 114, 6, 18, '#6a4a3a'); r(g, 290, 114, 6, 18, '#6a4a3a');
      r(g, 214, 76, 44, 28, '#1a1830'); r(g, 217, 79, 38, 22, '#5ac8c0');
      r(g, 270, 88, 18, 16, '#2a2430');
    },
    stage(g, t) {
      room(g, '#1a1440', '#3a2a68', '#ff5fa2');
      r(g, 60, 26, 200, 70, '#2a2060');
      for (let i = 0; i < 18; i++) {
        const h = 10 + Math.floor(28 * Math.abs(Math.sin(t / 220 + i * 0.8)));
        r(g, 66 + i * 11, 92 - h, 7, h, i % 2 ? '#8a5ad8' : '#5ac8e8');
      }
      lights(g, t, ['#ff5fa2', '#5ac8e8', '#ffd66b']);
    },
    concert(g, t) {
      room(g, '#100c28', '#2a1c48', '#ffd66b');
      lights(g, t, ['#ffd66b', '#ff9a5c', '#8a5ad8']);
      r(g, 8, 56, 28, 76, '#05040f'); r(g, 284, 56, 28, 76, '#05040f');
      for (const x of [14, 290]) for (const y of [64, 88, 112]) r(g, x, y, 16, 14, '#2a2840');
    },
    variety(g) {
      room(g, '#ffd66b', '#e87a5a', '#b85a3a');
      for (let x = 0; x < 320; x += 40) r(g, x, 0, 20, 132, '#ffc84a');
      r(g, 196, 96, 100, 36, '#5ac8a0'); r(g, 196, 96, 100, 6, '#fffdf5');
      r(g, 30, 36, 56, 26, '#fffdf5'); r(g, 36, 42, 44, 4, '#e0662a'); r(g, 36, 52, 30, 4, '#8a5ad8');
    },
    radio(g, t) {
      room(g, '#5a6a78', '#4a4048', '#2a2430');
      r(g, 40, 28, 240, 66, '#2a3a48'); r(g, 44, 32, 232, 58, '#6a8a98');
      r(g, 128, 36, 64, 16, '#2a2430'); r(g, 134, 40, 52, 8, Math.floor(t / 600) % 2 ? '#ff5a4a' : '#8a2a24');
      r(g, 0, 124, 320, 8, '#8a6a48');
      r(g, 190, 96, 4, 28, '#1a1830'); r(g, 180, 90, 16, 10, '#c8c8d8');
    },
    photo(g, t) {
      room(g, '#8a8a98', '#b8b8c4', '#6a6a78');
      r(g, 96, 16, 128, 130, '#e8e8f0');
      for (const x of [34, 272]) { r(g, x + 6, 64, 3, 68, '#2a2830'); r(g, x - 4, 44, 24, 22, '#2a2830'); r(g, x, 48, 16, 14, '#fffdf5'); }
      if (t % 1400 < 90) { g.globalAlpha = 0.55; r(g, 0, 0, 320, 180, '#ffffff'); g.globalAlpha = 1; }
    },
    park(g, t) {
      room(g, '#a8d8f0', '#7ab86a', '#5a9a4a');
      const c = (t / 80) % 380;
      r(g, c - 50, 30, 40, 10, '#fffdf5'); r(g, c - 42, 24, 22, 8, '#fffdf5');
      for (const x of [26, 256]) { r(g, x + 14, 96, 8, 36, '#7a5a3a'); r(g, x, 56, 36, 44, '#4a8a4a'); r(g, x + 6, 48, 24, 12, '#4a8a4a'); }
      r(g, 0, 150, 320, 12, '#d8c8a0');
    },
    garden(g) {
      room(g, '#bce4f4', '#a87a52', '#7a5a3a');
      for (let x = 0; x < 320; x += 20) { r(g, x + 4, 96, 12, 36, '#f0e8d8'); r(g, x + 7, 92, 6, 4, '#f0e8d8'); }
      r(g, 0, 108, 320, 5, '#d8d0c0');
      for (const x of [24, 62, 222, 262]) { plant(g, x, 106); r(g, x + 8, 100, 6, 6, '#e86a8a'); }
    },
    gallery(g) {
      room(g, '#f0ece4', '#8a7a6a', '#5a4a3a');
      const frames = [[30, 36, 54, 42, '#c8402a'], [110, 30, 40, 54, '#2f6fe0'], [200, 38, 70, 40, '#1f9a86']];
      for (const [x, y, w, h, c] of frames) { r(g, x - 3, y - 3, w + 6, h + 6, '#2a2430'); r(g, x, y, w, h, c); r(g, x + 8, y + 8, w / 2, h / 3, '#ffd66b'); }
    },
    bath(g, t) {
      room(g, '#cce8e8', '#a8c0c8', '#7a98a0');
      for (let x = 0; x < 320; x += 20) r(g, x, 0, 1, 132, '#a8d0d0');
      for (let y = 20; y < 132; y += 20) r(g, 0, y, 320, 1, '#a8d0d0');
      // 왼쪽 벽: 거울과 세면대(자기관리)
      r(g, 96, 34, 40, 50, '#c8a878'); r(g, 99, 37, 34, 44, '#bfe6f4'); r(g, 104, 42, 4, 16, '#ffffff'); r(g, 110, 42, 2, 8, '#ffffff');
      r(g, 92, 92, 48, 6, '#fffdf5'); r(g, 112, 98, 8, 34, '#e0e4f0'); r(g, 114, 86, 4, 6, '#a8b0c0');
      r(g, 196, 106, 96, 30, '#fffdf5'); r(g, 192, 102, 104, 6, '#e0e4f0');
      for (let i = 0; i < 9; i++) r(g, 198 + i * 10, 96 + Math.floor((t / 300 + i) % 3) - 2, 8, 8, '#ffffff');
    },
    kitchen(g, t) {
      room(g, '#f4e4c8', '#c8a478', '#8a6a48');
      r(g, 180, 98, 132, 34, '#6a9a8a'); r(g, 180, 94, 132, 6, '#e8e0d0');
      r(g, 208, 80, 30, 14, '#4a4858'); r(g, 216, 66 - Math.floor(t / 200 % 4), 4, 10, '#ffffff'); r(g, 228, 70 - Math.floor(t / 260 % 4), 4, 8, '#ffffff');
      r(g, 184, 30, 120, 30, '#8a6a48'); r(g, 243, 30, 2, 30, '#6a4a3a');
    },
    // 옷 가게: 옷걸이, 진열대, 쇼핑백
    shop(g, t) {
      room(g, '#f6dce4', '#d8c0b0', '#a88a7a');
      r(g, 0, 0, 320, 10, '#e87aa0');
      for (let i = 0; i < 4; i++) { r(g, 36 + i * 80, 10, 2, 8, '#a88a7a'); r(g, 30 + i * 80, 18, 14, 4, Math.floor(t / 500 + i) % 2 ? '#fff4b0' : '#fffdf5'); }
      // 옷걸이와 옷
      r(g, 20, 50, 110, 3, '#6a4a3a'); r(g, 22, 53, 3, 79, '#6a4a3a'); r(g, 125, 53, 3, 79, '#6a4a3a');
      const cloth = ['#c8402a', '#2f6fe0', '#1f9a86', '#ffd66b', '#8a5ad8', '#2a2430'];
      cloth.forEach((c, i) => { const x = 30 + i * 16; r(g, x + 5, 53, 2, 4, '#8a8a98'); r(g, x, 57, 12, 26 + (i % 2) * 6, c); });
      // 진열대와 상자
      r(g, 196, 70, 110, 62, '#fffdf5'); r(g, 196, 70, 110, 4, '#e8c8d0');
      for (const y of [92, 114]) r(g, 196, y, 110, 3, '#e8c8d0');
      [[204, 80, '#ff9ac0'], [236, 82, '#5ac8e8'], [270, 78, '#ffd66b'], [210, 100, '#8a5ad8'], [250, 102, '#ff9a5c'], [280, 100, '#4aa86a']].forEach(([x, y, c]) => r(g, x, y, 18, 92 > y ? 92 - y : 114 - y, c));
      // 쇼핑백
      r(g, 140, 116, 18, 16, '#e87aa0'); r(g, 144, 110, 10, 2, '#a85a7a'); r(g, 144, 110, 2, 6, '#a85a7a'); r(g, 152, 110, 2, 6, '#a85a7a');
      r(g, 176, 120, 14, 12, '#5ac8e8'); r(g, 179, 115, 8, 2, '#3a88a8'); r(g, 179, 115, 2, 5, '#3a88a8'); r(g, 185, 115, 2, 5, '#3a88a8');
    }
  };

  window.Scenes = {
    sprite,
    draw(g, place, t) {
      (SCENES[place] || SCENES.home)(g, t || 0);
      if (place === 'concert') crowd(g, t || 0, 150);
      if (place === 'stage') crowd(g, t || 0, 158);
    },
    // x, y 는 발 가운데. dir: front, side, back
    // walk: 0~3 이면 옆모습으로 걷기(걷는 그림이 따로 없어 다리를 잘라 앞뒤로 움직입니다)
    character(g, x, y, dir, flip, scale, walk) {
      const s = C.sprite, k = scale || 1;
      if (!sprite.complete || !sprite.naturalWidth) return;
      const sx = s[dir || 'front'] * s.w;
      const left = -Math.floor(s.w * k / 2), top = -s.h * k;
      g.save();
      g.translate(Math.round(x), Math.round(y));
      if (flip) g.scale(-1, 1);
      if (dir !== 'side' || walk == null || walk < 0) {
        g.drawImage(sprite, sx, 0, s.w, s.h, left, top, s.w * k, s.h * k);
      } else {
        // 0: 앞발 내딛기, 1: 모음(살짝 뜸), 2: 뒷발 내딛기, 3: 모음
        const f = walk % 4, step = f === 0 ? 3 : f === 2 ? -3 : 0, bob = f % 2 ? k : 0;
        const legs = (src, sxx, dx) => {
          g.drawImage(src, sxx, LEG_TOP - (src === sprite ? 0 : LEG_TOP), s.w, LEG_MID - LEG_TOP, left + Math.sign(dx) * k, top + LEG_TOP * k - bob, s.w * k, (LEG_MID - LEG_TOP) * k);
          g.drawImage(src, sxx, LEG_MID - (src === sprite ? 0 : LEG_TOP), s.w, s.h - LEG_MID, left + dx * k, top + LEG_MID * k - bob, s.w * k, (s.h - LEG_MID) * k);
        };
        if (step) legs(backLeg(), 0, -step);   // 뒤쪽 다리(어둡게)
        g.drawImage(sprite, sx, 0, s.w, LEG_TOP, left, top - bob, s.w * k, LEG_TOP * k);
        legs(sprite, sx, step);
      }
      g.restore();
    }
  };
})();
