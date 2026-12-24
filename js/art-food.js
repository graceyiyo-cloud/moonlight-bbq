// 食材插畫：以 (0,0) 為中心、約 64×64，d 是朝上那面的熟度
(function (root) {
  const BBQ = root.BBQ, clamp = BBQ.clamp;
  const cache = {};
  const rgb = (h) => cache[h] || (cache[h] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));
  const mix = (a, b, t) => {
    const x = typeof a === 'string' ? rgb(a) : a, y = typeof b === 'string' ? rgb(b) : b;
    return [0, 1, 2].map((i) => x[i] + (y[i] - x[i]) * t);
  };
  const css = (c, a) => typeof c === 'string' ? c : `rgba(${c.map((v) => Math.round(v)).join(',')},${a == null ? 1 : a})`;
  const BURN = '#463a36';
  // 生 → 熟 → 焦
  const tone = (raw, done, d, burn) => d < 1
    ? mix(raw, done, d * d * (3 - 2 * d))
    : mix(done, burn || BURN, clamp((d - 1.15) / 0.5, 0, 1) * 0.9);

  function marks(c, d, gap, ang, w) {
    const a = clamp((d - 0.45) / 0.45, 0, 1) * 0.5;
    if (a <= 0) return;
    c.save();
    c.rotate(ang == null ? -0.6 : ang);
    c.strokeStyle = `rgba(92,54,38,${a})`;
    c.lineWidth = w || 4;
    c.lineCap = 'round';
    c.beginPath();
    for (let x = -48; x <= 48; x += gap || 14) { c.moveTo(x, -50); c.lineTo(x, 50); }
    c.stroke();
    c.restore();
  }
  function char(c, d, pts) {
    const a = clamp((d - 1.2) / 0.4, 0, 1);
    if (a <= 0) return;
    c.fillStyle = `rgba(48,38,36,${a * 0.6})`;
    for (const [x, y, r] of pts) { c.beginPath(); c.ellipse(x, y, r * 1.3, r, 0.4, 0, 7); c.fill(); }
  }
  const SPOTS = [[-16, -6, 6], [10, 5, 7], [20, -9, 5], [-4, 10, 5], [-24, 9, 5]];
  function glaze(c, s) {
    if (!s) return;
    c.fillStyle = `rgba(122,62,34,${0.42 * s})`;
    c.fillRect(-50, -50, 100, 100);
    if (s > 0.45) {
      c.fillStyle = `rgba(255,240,205,${0.85 * s})`;
      for (const [x, y, r] of [[-14, -5, 0.5], [2, 3, 1.2], [14, -4, 2], [-5, 9, 0.2], [20, 5, 2.6], [-22, 5, 1.8]]) {
        c.beginPath(); c.ellipse(x, y, 2, 1.1, r, 0, 7); c.fill();
      }
    }
  }
  function shine(c, x, y, w, rot, a) {
    c.strokeStyle = `rgba(255,255,255,${a == null ? 0.42 : a})`;
    c.lineWidth = 3; c.lineCap = 'round';
    c.save(); c.translate(x, y); c.rotate(rot || 0);
    c.beginPath(); c.moveTo(-w / 2, 0); c.quadraticCurveTo(0, -2.5, w / 2, 0); c.stroke();
    c.restore();
  }
  // 填色 → 內部細節（裁在外形內）→ 描邊
  function solid(c, path, color, d, sauce, inside, o) {
    o = o || {};
    path(c); c.fillStyle = css(color); c.fill();
    c.save(); path(c); c.clip();
    if (inside) inside();
    if (o.marks !== false) marks(c, d, o.gap, o.ang, o.w);
    char(c, d, o.spots || SPOTS);
    glaze(c, sauce);
    c.restore();
    path(c);
    c.strokeStyle = css(mix(color, '#4c352c', 0.5), 0.75);
    c.lineWidth = 1.8; c.lineJoin = 'round'; c.stroke();
  }

  const P = {
    pork(c) {
      c.beginPath(); c.moveTo(-31, -13);
      c.bezierCurveTo(-21, -22, -11, -13, 0, -17); c.bezierCurveTo(12, -22, 20, -14, 30, -17);
      c.bezierCurveTo(35, -6, 30, 4, 33, 13); c.bezierCurveTo(20, 20, 12, 12, 0, 17);
      c.bezierCurveTo(-12, 22, -20, 13, -31, 17); c.bezierCurveTo(-36, 6, -29, -2, -31, -13); c.closePath();
    },
    pepper(c) {
      c.beginPath(); c.moveTo(-5, -25);
      c.bezierCurveTo(-18, -31, -30, -20, -27, -4); c.bezierCurveTo(-26, 10, -24, 22, -14, 26);
      c.bezierCurveTo(-9, 28, -6, 23, -1, 24); c.bezierCurveTo(4, 28, 9, 28, 14, 25);
      c.bezierCurveTo(25, 20, 27, 8, 28, -5); c.bezierCurveTo(29, -20, 18, -31, 6, -25);
      c.bezierCurveTo(3, -23, -2, -23, -5, -25); c.closePath();
    },
    toast(c) {
      c.beginPath(); c.moveTo(-23, 25); c.lineTo(-23, -5);
      c.bezierCurveTo(-34, -11, -30, -27, -15, -26); c.lineTo(15, -26);
      c.bezierCurveTo(30, -27, 34, -11, 23, -5); c.lineTo(23, 25);
      c.quadraticCurveTo(23, 28, 19, 28); c.lineTo(-19, 28); c.quadraticCurveTo(-23, 28, -23, 25); c.closePath();
    },
    toastIn(c) {
      c.beginPath(); c.moveTo(-18.5, 21); c.lineTo(-18.5, -8);
      c.bezierCurveTo(-27, -12, -24, -22, -14, -21.5); c.lineTo(14, -21.5);
      c.bezierCurveTo(24, -22, 27, -12, 18.5, -8); c.lineTo(18.5, 21);
      c.quadraticCurveTo(18.5, 23.5, 16, 23.5); c.lineTo(-16, 23.5); c.quadraticCurveTo(-18.5, 23.5, -18.5, 21); c.closePath();
    },
    corn(c) { c.beginPath(); c.roundRect(-30, -15, 60, 30, [13, 11, 11, 13]); },
    jiaobai(c) {
      c.beginPath(); c.moveTo(-33, -2); c.bezierCurveTo(-31, -13, -14, -14, 0, -11);
      c.bezierCurveTo(12, -9, 22, -6, 34, -7); c.lineTo(34, 7);
      c.bezierCurveTo(22, 7, 12, 10, 0, 12); c.bezierCurveTo(-15, 15, -31, 11, -33, -2); c.closePath();
    },
    wing(c) {
      c.beginPath(); c.moveTo(-29, 5);
      c.bezierCurveTo(-34, -8, -25, -21, -10, -20); c.bezierCurveTo(-1, -19.5, 4, -11, 11, -11);
      c.bezierCurveTo(18, -11, 22, -20, 29, -18); c.bezierCurveTo(37, -15, 32, -3, 26, 3);
      c.bezierCurveTo(17, 13, 6, 12, -1, 16); c.bezierCurveTo(-11, 22, -25, 18, -29, 5); c.closePath();
    },
  };
  function sausagePath(c) {
    c.beginPath(); c.moveTo(-25, 0); c.quadraticCurveTo(0, 10, 25, 0);
  }

  const DRAW = {
    pork(c, d, s) {
      const k = 1 - 0.09 * Math.min(d, 1);
      c.save(); c.scale(k, k * 1.02);
      const fat = tone('#fbeee3', '#efcf9f', d);
      solid(c, P.pork, tone('#e7aaa4', '#c08259', d), d, s, () => {
        c.strokeStyle = css(fat); c.lineCap = 'round';
        const band = (y, w) => { c.lineWidth = w; c.beginPath(); c.moveTo(-40, y); c.bezierCurveTo(-20, y - 7, -10, y + 5, 2, y); c.bezierCurveTo(14, y - 6, 24, y + 4, 40, y - 1); c.stroke(); };
        band(-9, 5.5); band(3.5, 7); band(14, 3.5);
      }, { gap: 15 });
      if (d < 1.3) shine(c, -12, -12, 13, -0.1, 0.4);
      c.restore();
    },
    pepper(c, d, s) {
      const col = tone('#a3bd80', '#8c9f5d', d);
      solid(c, P.pepper, col, d, s, () => {
        c.strokeStyle = css(mix(col, '#5f7440', 0.45), 0.7); c.lineWidth = 2; c.lineCap = 'round';
        c.beginPath(); c.moveTo(-9, -21); c.bezierCurveTo(-14, -6, -13, 10, -7, 23);
        c.moveTo(9, -21); c.bezierCurveTo(14, -6, 13, 10, 7, 23); c.stroke();
      }, { gap: 15 });
      c.strokeStyle = css(tone('#7f9a5f', '#77854c', d)); c.lineWidth = 6; c.lineCap = 'round';
      c.beginPath(); c.moveTo(0, -24); c.quadraticCurveTo(1, -30, 5, -32); c.stroke();
      if (d < 1.3) shine(c, -19, -9, 13, -1.35, 0.45);
    },
    sausage(c, d, s) {
      const col = tone('#df9d92', '#b4604a', d), line = css(mix(col, '#4c352c', 0.5), 0.8);
      c.save(); c.translate(0, -3); c.rotate(-0.12);
      c.lineCap = 'round';
      c.strokeStyle = css(mix(col, '#f0d8b8', 0.35)); c.lineWidth = 3;
      c.beginPath(); c.moveTo(-37, -7); c.lineTo(-33, -2); c.moveTo(-39, 0); c.lineTo(-33, -1); c.moveTo(37, -7); c.lineTo(33, -2); c.moveTo(39, 0); c.lineTo(33, -1); c.stroke();
      sausagePath(c); c.strokeStyle = line; c.lineWidth = 25.5; c.stroke();
      sausagePath(c); c.strokeStyle = css(col); c.lineWidth = 22; c.stroke();
      const cut = clamp((d - 0.35) / 0.4, 0, 1);
      if (cut) {
        c.strokeStyle = css(mix(tone('#f3cdb4', '#e9b48c', d), col, 0.1), cut); c.lineWidth = 4.2;
        c.beginPath(); for (const x of [-18, -6, 6, 18]) { const y = 5 - x * x / 120; c.moveTo(x - 3.5, y - 5.5); c.lineTo(x + 3.5, y + 5.5); } c.stroke();
        c.strokeStyle = `rgba(92,54,38,${0.45 * cut})`; c.lineWidth = 1.4;
        c.beginPath(); for (const x of [-18, -6, 6, 18]) { const y = 5 - x * x / 120; c.moveTo(x - 5.5, y - 5); c.lineTo(x + 1.5, y + 6); } c.stroke();
      }
      const burnt = clamp((d - 1.2) / 0.4, 0, 1);
      if (burnt) { sausagePath(c); c.strokeStyle = `rgba(48,38,36,${burnt * 0.45})`; c.lineWidth = 12; c.setLineDash([9, 13]); c.stroke(); c.setLineDash([]); }
      if (s) {
        sausagePath(c); c.strokeStyle = `rgba(122,62,34,${0.4 * s})`; c.lineWidth = 22; c.stroke();
        if (s > 0.45) { c.fillStyle = `rgba(255,240,205,${0.85 * s})`; for (const [x, y] of [[-20, -1], [-9, 6], [1, 0], [12, 7], [22, -2]]) { c.beginPath(); c.ellipse(x, y, 2, 1.1, x, 0, 7); c.fill(); } }
      }
      if (d < 1.4) shine(c, -8, -2.5, 20, 0.08, 0.42);
      c.restore();
    },
    mushroom(c, d, s, o) {
      const k = 1 - 0.08 * Math.min(d, 1);
      c.save(); c.scale(k, k);
      const cap = (x) => { x.beginPath(); x.ellipse(0, 0, 28, 26, 0.1, 0, Math.PI * 2); };
      if (o.side === 1) {
        const col = tone('#e9dac4', '#d3ad7e', d);
        solid(c, cap, col, d, s, () => {
          c.strokeStyle = css(mix(col, '#7a5a43', 0.4), 0.55); c.lineWidth = 1.3;
          c.beginPath(); for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2; c.moveTo(Math.cos(a) * 9, Math.sin(a) * 8.5); c.lineTo(Math.cos(a) * 25, Math.sin(a) * 23); } c.stroke();
        }, { marks: false });
        c.beginPath(); c.ellipse(0, 0, 8.5, 8, 0, 0, 7); c.fillStyle = css(mix(col, '#fff4e2', 0.45)); c.fill();
        c.strokeStyle = css(mix(col, '#4c352c', 0.4), 0.6); c.lineWidth = 1.4; c.stroke();
      } else {
        const col = tone('#ab8a6c', '#86603f', d);
        solid(c, cap, col, d, s, () => {
          c.fillStyle = css(tone('#f1e3cd', '#e4c395', d));
          for (let i = 0; i < 3; i++) { c.save(); c.rotate(i * Math.PI / 3 + 0.2); c.beginPath(); c.moveTo(-17, 0); c.quadraticCurveTo(0, -5, 17, 0); c.quadraticCurveTo(0, 5, -17, 0); c.fill(); c.restore(); }
        }, { marks: false });
        if (d < 1.4) shine(c, -14, -16, 13, -0.7, 0.35);
      }
      c.restore();
    },
    toast(c, d, s) {
      solid(c, P.toast, tone('#d9ae7c', '#c08d57', d), 0, 0, null, { marks: false });
      P.toastIn(c); c.fillStyle = css(tone('#fbf0dc', '#e8bd7d', d)); c.fill();
      c.save(); P.toastIn(c); c.clip(); marks(c, d, 13, -0.6, 3.6); char(c, d, SPOTS);
      c.fillStyle = 'rgba(160,110,70,.16)'; for (const [x, y] of [[-9, -10], [6, -13], [12, 3], [-12, 8], [2, 14], [-1, -2]]) { c.beginPath(); c.ellipse(x, y, 1.6, 1.1, 0.3, 0, 7); c.fill(); }
      c.restore();
    },
    corn(c, d, s) {
      c.save(); c.rotate(-0.12);
      const col = tone('#f5e3a6', '#e6b252', d);
      solid(c, P.corn, col, d, s, () => {
        c.fillStyle = css(mix(col, '#fff6d6', 0.38)); c.strokeStyle = css(mix(col, '#8a5a2c', 0.45), 0.55); c.lineWidth = 1.1;
        for (let r = 0; r < 4; r++) for (let i = -4; i < 5; i++) { c.beginPath(); c.roundRect(i * 7.4 - 3 + (r % 2) * 3.4, -14 + r * 7.3, 6.6, 6.5, 2.4); c.fill(); c.stroke(); }
        const a = clamp((d - 0.5) / 0.5, 0, 1) * 0.55;
        c.fillStyle = `rgba(110,64,36,${a})`;
        for (const [x, y] of [[-19, -4], [-4, -11], [10, 3], [18, -4], [-11, 10], [3, 3]]) { c.beginPath(); c.roundRect(x - 3, y - 3, 6.4, 6, 2.2); c.fill(); }
      }, { marks: false });
      c.beginPath(); c.ellipse(30, 0, 5, 13.5, 0, 0, 7); c.fillStyle = css(tone('#fbf3d8', '#eed9a4', d)); c.fill();
      c.strokeStyle = css(mix(col, '#4c352c', 0.45), 0.7); c.lineWidth = 1.6; c.stroke();
      c.beginPath(); c.ellipse(30, 0, 2, 6, 0, 0, 7); c.stroke();
      c.restore();
    },
    shrimp(c, d, s) {
      const col = tone('#bcc4c6', '#e79a7c', d), line = css(mix(col, '#4c352c', 0.5), 0.75);
      const curl = 0.25 * Math.min(d, 1);
      c.save(); c.translate(1, 4); c.scale(1.02, 1.02);
      const A0 = -2.75 - curl * 0.5, A1 = 0.95 + curl, R = 18, n = 7;
      c.lineJoin = 'round'; c.lineCap = 'round';
      // 尾巴
      const tx = Math.cos(A1) * R, ty = Math.sin(A1) * R;
      c.save(); c.translate(tx, ty); c.rotate(A1 + 1.75);
      c.fillStyle = css(tone('#a9b3b7', '#dc7f62', d)); c.strokeStyle = line; c.lineWidth = 1.6;
      for (const r of [-0.5, 0.45]) { c.save(); c.rotate(r); c.beginPath(); c.ellipse(11, 0, 9.5, 4.6, 0, 0, 7); c.fill(); c.stroke(); c.restore(); }
      c.restore();
      // 蝦身一節一節，頭粗尾細
      for (let i = n - 1; i >= 0; i--) {
        const a = A0 + (A1 - A0) * i / (n - 1), r = 13.2 - i * 1.05;
        c.beginPath(); c.arc(Math.cos(a) * R, Math.sin(a) * R, r, 0, 7);
        c.fillStyle = css(i % 2 ? mix(col, '#fff3e6', 0.32) : col); c.fill(); c.strokeStyle = line; c.lineWidth = 1.6; c.stroke();
      }
      const hx = Math.cos(A0) * R, hy = Math.sin(A0) * R;
      c.strokeStyle = css(tone('#a9b3b7', '#dc7f62', d)); c.lineWidth = 1.7;
      c.beginPath(); c.moveTo(hx - 6, hy + 9); c.quadraticCurveTo(hx - 13, hy + 20, hx - 3, hy + 27); c.moveTo(hx, hy + 11); c.quadraticCurveTo(hx - 3, hy + 20, hx + 6, hy + 22); c.stroke();
      c.fillStyle = '#4c3b36'; c.beginPath(); c.arc(hx - 4, hy + 4, 2.1, 0, 7); c.fill();
      const b = clamp((d - 1.2) / 0.4, 0, 1);
      if (b) { c.strokeStyle = `rgba(48,38,36,${b * 0.5})`; c.lineWidth = 11; c.setLineDash([8, 12]); c.beginPath(); c.arc(0, 0, R, A0, A1); c.stroke(); c.setLineDash([]); }
      if (d < 1.3) { c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, R + 6, -2.1, -1.2); c.stroke(); }
      c.restore();
    },
    jiaobai(c, d, s) {
      c.save(); c.rotate(-0.14);
      const col = tone('#f4f1da', '#e6cd90', d);
      solid(c, P.jiaobai, col, d, s, () => {
        c.strokeStyle = css(mix(col, '#a99a66', 0.5), 0.6); c.lineWidth = 1.3;
        c.beginPath(); for (const y of [-5, 0, 5]) { c.moveTo(-26, y); c.quadraticCurveTo(0, y * 1.5, 24, y * 0.7); } c.stroke();
        c.fillStyle = css(tone('#b9cb98', '#a5ac6c', d), 0.95); c.beginPath(); c.moveTo(16, -14); c.quadraticCurveTo(24, 0, 17, 14); c.lineTo(40, 14); c.lineTo(40, -14); c.fill();
        c.strokeStyle = css(tone('#8fa671', '#838b51', d), 0.8); c.beginPath(); c.moveTo(24, -10); c.lineTo(36, -3); c.moveTo(24, 1); c.lineTo(38, 1); c.moveTo(24, 9); c.lineTo(36, 4); c.stroke();
      }, { gap: 13, ang: 0.35 });
      if (d < 1.3) shine(c, -16, -8, 14, -0.08, 0.6);
      c.restore();
    },
    wing(c, d, s) {
      const col = tone('#f3cfbc', '#c9853f', d);
      c.save(); c.translate(0, 1);
      solid(c, P.wing, col, d, s, () => {
        c.fillStyle = css(mix(col, '#fff1dc', 0.3), 0.7); c.beginPath(); c.ellipse(-15, -6, 11, 8, -0.4, 0, 7); c.fill();
        c.strokeStyle = css(mix(col, '#7c4a2c', 0.45), 0.6); c.lineWidth = 1.8; c.lineCap = 'round';
        c.beginPath(); c.moveTo(1, -12); c.quadraticCurveTo(9, -3, 6, 8); c.stroke();
        c.fillStyle = css(mix(col, '#7c4a2c', 0.4), 0.45);
        for (const [x, y] of [[-20, 4], [-12, 9], [-6, 3], [14, 1], [21, -8], [-24, -5], [-3, -7]]) { c.beginPath(); c.arc(x, y, 1.3, 0, 7); c.fill(); }
      }, { gap: 15 });
      if (d < 1.3) shine(c, -17, -13, 11, -0.35, 0.5);
      c.restore();
    },
    marsh(c, d) {
      c.save(); c.rotate(-0.5);
      c.strokeStyle = '#a98462'; c.lineWidth = 3.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(-36, 0); c.lineTo(38, 0); c.stroke();
      const swell = 1 + 0.1 * Math.min(d, 1.2);
      for (const [x, t] of [[-18, '#fffaf2'], [1, '#f7dcd8'], [20, '#fffaf2']]) {
        const col = tone(t, '#e8b97e', d);
        c.save(); c.translate(x, 0); c.scale(1, swell);
        solid(c, (k) => { k.beginPath(); k.roundRect(-9, -13, 18, 26, 6); }, col, 0, 0, () => {
          const a = clamp((d - 0.4) / 0.6, 0, 1);
          c.fillStyle = `rgba(170,104,58,${a * 0.42})`; c.beginPath(); c.ellipse(2, -9, 8, 5, 0.2, 0, 7); c.ellipse(-3, 9, 6, 4, 0, 0, 7); c.fill();
          char(c, d, [[0, -6, 6], [2, 7, 5]]);
        }, { marks: false });
        if (d < 1.2) shine(c, -4, -6, 5, -1.4, 0.7);
        c.restore();
      }
      c.restore();
    },
    sandwich(c, d, s, o) {
      const crust = '#c08d57', crumb = '#efcc92', line = 'rgba(96,62,44,.75)';
      const tri = (y) => { c.beginPath(); c.moveTo(-30, y + 10); c.quadraticCurveTo(-32, y + 6, -27, y + 3); c.lineTo(-2, y - 17); c.quadraticCurveTo(1, y - 19, 4, y - 17); c.lineTo(28, y + 3); c.quadraticCurveTo(32, y + 7, 29, y + 10); c.closePath(); };
      const side = (y, col, h) => { c.beginPath(); c.roundRect(-30, y, 60, h, 3.5); c.fillStyle = col; c.fill(); c.strokeStyle = line; c.lineWidth = 1.7; c.stroke(); };
      side(15, crumb, 8);
      c.beginPath(); c.moveTo(-32, 13); for (let i = 0; i < 6; i++) c.quadraticCurveTo(-27 + i * 10.8, i % 2 ? 10 : 20, -21 + i * 10.6, 14); c.lineTo(31, 8); c.lineTo(-31, 8); c.closePath();
      c.fillStyle = '#a6bd84'; c.fill(); c.strokeStyle = 'rgba(96,110,60,.7)'; c.lineWidth = 1.4; c.stroke();
      side(5, css(tone('#e7aaa4', s > 0.5 ? '#9c5c3a' : '#b9784f', Math.min(o.porkD || 1, 1.3))), 7);
      c.strokeStyle = 'rgba(245,220,180,.8)'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(-26, 8.6); c.lineTo(26, 8.6); c.stroke();
      side(-2, crumb, 8);
      tri(-9); c.fillStyle = '#eac18a'; c.fill(); c.strokeStyle = line; c.lineWidth = 1.7; c.stroke();
      c.save(); tri(-9); c.clip(); marks(c, 0.9, 13, -0.6, 3.4); c.strokeStyle = crust; c.lineWidth = 4; c.beginPath(); c.moveTo(-29, -4); c.lineTo(1, -28); c.lineTo(31, -4); c.stroke(); c.restore();
      if (s > 0.5) { c.fillStyle = '#8a4a2c'; c.beginPath(); c.ellipse(-14, 13, 3, 4.5, 0, 0, 7); c.ellipse(12, 12.5, 2.6, 3.6, 0, 0, 7); c.fill(); }
    },
  };

  BBQ.drawFood = (c, type, d, o) => {
    o = o || {};
    c.save();
    DRAW[type](c, d, o.sauce || 0, o);
    c.restore();
  };
  BBQ.color = { mix, css, tone };
})(typeof window !== 'undefined' ? window : globalThis);
