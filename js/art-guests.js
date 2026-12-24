// 客人插畫：以桌緣中央為 (0,0)，往上畫，身高約 100
(function (root) {
  const BBQ = root.BBQ;
  const { mix, css } = BBQ.color;
  const INK = '#4c3b36';
  const ell = (c, x, y, rx, ry, r, f) => { c.beginPath(); c.ellipse(x, y, rx, ry, r || 0, 0, Math.PI * 2); if (f) { c.fillStyle = f; c.fill(); } };
  const both = (fn) => { fn(-1); fn(1); };

  function body(c, col, w) {
    w = w || 1;
    c.beginPath(); c.moveTo(-37 * w, 4); c.bezierCurveTo(-39 * w, -20, -29 * w, -38, 0, -38); c.bezierCurveTo(29 * w, -38, 39 * w, -20, 37 * w, 4); c.closePath();
    c.fillStyle = col; c.fill();
  }
  function scarf(c, col, y) {
    y = y || -31;
    c.strokeStyle = col; c.lineWidth = 8.5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-21, y); c.quadraticCurveTo(0, y + 10, 21, y); c.stroke();
    c.beginPath(); c.moveTo(12, y + 5); c.lineTo(16, y + 17); c.lineWidth = 8; c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(11, y + 14); c.lineTo(20, y + 12); c.stroke();
  }
  function paws(c, col, chew) {
    const lift = chew > 0 ? 3 + Math.sin(chew * 18) * 2 : 0;
    both((s) => {
      ell(c, s * 19, -3 - lift, 8.5, 7, 0, col);
      c.strokeStyle = 'rgba(60,44,38,.35)'; c.lineWidth = 1.3; c.lineCap = 'round';
      c.beginPath(); c.moveTo(s * 19 - 2.5, -1 - lift); c.lineTo(s * 19 - 2.5, 2 - lift); c.moveTo(s * 19 + 2.5, -1 - lift); c.lineTo(s * 19 + 2.5, 2 - lift); c.stroke();
    });
  }

  function eyes(c, m, o) {
    o = o || {};
    const x = o.x || 13, y = o.y || -61, r = o.r || 3.5, col = o.col || INK;
    c.lineCap = 'round'; c.strokeStyle = col; c.lineWidth = 2.5;
    if (m.mood === 'happy' || m.chew > 0) {
      both((s) => { c.beginPath(); c.arc(s * x, y + 1.5, 4.4, Math.PI * 1.12, Math.PI * 1.88); c.stroke(); });
    } else if (m.blink) {
      both((s) => { c.beginPath(); c.moveTo(s * x - 4, y); c.quadraticCurveTo(s * x, y + 2, s * x + 4, y); c.stroke(); });
    } else {
      both((s) => { ell(c, s * x, y, r, r * 1.12, 0, col); ell(c, s * x - 1.1, y - 1.4, 1.3, 1.3, 0, 'rgba(255,255,255,.95)'); });
      if (m.mood === 'worry' || m.mood === 'sad') {
        c.lineWidth = 2; both((s) => { c.beginPath(); c.moveTo(s * (x - 4.5), y - 10); c.lineTo(s * (x + 4), y - 7); c.stroke(); });
      }
      if (m.mood === 'sad') { ell(c, x + 3, y + 8, 2, 2.9, 0, '#b9d0da'); }
    }
  }
  function mouth(c, m, o) {
    o = o || {};
    const y = o.y || -46, col = o.col || INK;
    c.strokeStyle = col; c.lineWidth = 2; c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath();
    if (m.chew > 0) { const k = Math.sin(m.chew * 16) * 1.4; c.moveTo(-4, y + 1 + k); c.quadraticCurveTo(0, y + 3 - k, 4, y + 1 + k); c.stroke(); }
    else if (m.mood === 'happy') { c.moveTo(-6, y - 1); c.quadraticCurveTo(0, y + 0.5, 6, y - 1); c.quadraticCurveTo(5, y + 8, 0, y + 8); c.quadraticCurveTo(-5, y + 8, -6, y - 1); c.closePath(); c.fillStyle = '#b5675c'; c.fill(); c.stroke(); }
    else if (m.mood === 'sad') { c.moveTo(-5, y + 4); c.quadraticCurveTo(0, y - 1.5, 5, y + 4); c.stroke(); }
    else if (m.mood === 'worry') { c.moveTo(-5, y + 1.5); c.quadraticCurveTo(-2.5, y - 1, 0, y + 1.5); c.quadraticCurveTo(2.5, y + 4, 5, y + 1.5); c.stroke(); }
    else { c.moveTo(-5.5, y); c.quadraticCurveTo(-3, y + 3.6, 0, y); c.quadraticCurveTo(3, y + 3.6, 5.5, y); c.stroke(); }
  }
  function cheeks(c, m, o) {
    o = o || {};
    const p = m.chew > 0 ? 1.25 : 1;
    both((s) => ell(c, s * (o.x || 22), o.y || -51, 6 * p, 3.9 * p, 0, o.col || 'rgba(222,140,128,.42)'));
  }

  const KIND = {
    bear(c, m) {
      const f = '#625852';
      body(c, f);
      c.strokeStyle = '#f3e8d6'; c.lineWidth = 7; c.lineCap = 'round'; c.lineJoin = 'round';
      c.beginPath(); c.moveTo(-15, -25); c.quadraticCurveTo(-8, -13, 0, -11); c.quadraticCurveTo(8, -13, 15, -25); c.stroke();
      both((s) => { ell(c, s * 25, -83, 10.5, 10.5, 0, f); ell(c, s * 25, -82, 5.5, 5.5, 0, '#93827a'); });
      ell(c, 0, -60, 34, 29, 0, f);
      ell(c, 0, -48, 15, 11.5, 0, '#d8c4ad');
      ell(c, 0, -53.5, 5, 3.6, 0, INK);
      eyes(c, m, { col: '#2f2623', y: -63 });
      if (!(m.mood === 'happy' || m.chew > 0)) both((s) => { c.strokeStyle = 'rgba(243,232,214,.28)'; c.lineWidth = 1.2; c.beginPath(); c.arc(s * 13, -63, 5, 0, 7); c.stroke(); });
      else both((s) => { c.strokeStyle = '#f3e8d6'; c.lineWidth = 2.4; c.beginPath(); c.arc(s * 13, -61.5, 4.4, Math.PI * 1.12, Math.PI * 1.88); c.stroke(); });
      mouth(c, m, { y: -46.5 }); cheeks(c, m, { x: 23, col: 'rgba(222,140,128,.5)' });
      paws(c, '#554b46', m.chew);
    },
    leopardcat(c, m) {
      const f = '#cdb08c', dk = '#8a6a50';
      body(c, f);
      c.fillStyle = dk; for (const [x, y, r] of [[-24, -16, 0.5], [-15, -8, 0.2], [24, -16, -0.5], [15, -8, -0.2], [-27, -5, 0.3], [27, -5, -0.3]]) { c.beginPath(); c.ellipse(x, y, 4, 2.6, r, 0, 7); c.fill(); }
      ell(c, 0, -8, 11, 16, 0, '#f6ead8');
      both((s) => {
        c.fillStyle = f; c.beginPath(); c.moveTo(s * 11, -84); c.quadraticCurveTo(s * 20, -103, s * 26, -101); c.quadraticCurveTo(s * 33, -92, s * 32, -70); c.closePath(); c.fill();
        c.fillStyle = '#e3b7a6'; c.beginPath(); c.moveTo(s * 18, -86); c.quadraticCurveTo(s * 23, -96, s * 26, -95); c.quadraticCurveTo(s * 29, -88, s * 28, -78); c.closePath(); c.fill();
      });
      ell(c, 0, -59, 34, 28, 0, f);
      c.lineCap = 'round';
      both((s) => {
        c.strokeStyle = dk; c.lineWidth = 3.6; c.beginPath(); c.moveTo(s * 3.6, -72); c.lineTo(s * 4.6, -84); c.stroke();
        c.beginPath(); c.moveTo(s * 14.5, -73); c.lineTo(s * 17.5, -80); c.stroke();
        c.strokeStyle = '#fbf3e6'; c.lineWidth = 4.2; c.beginPath(); c.moveTo(s * 7.4, -62); c.quadraticCurveTo(s * 8.4, -73, s * 11, -82); c.stroke();
        c.strokeStyle = dk; c.lineWidth = 2.6; c.beginPath(); c.moveTo(s * 25, -56); c.lineTo(s * 32, -59); c.moveTo(s * 25, -49); c.lineTo(s * 31, -48); c.stroke();
      });
      ell(c, -6, -47, 8.5, 7, 0, '#fbf3e6'); ell(c, 6, -47, 8.5, 7, 0, '#fbf3e6');
      c.fillStyle = '#c98d80'; c.beginPath(); c.moveTo(-4, -53.5); c.quadraticCurveTo(0, -55, 4, -53.5); c.quadraticCurveTo(2, -49, 0, -49); c.quadraticCurveTo(-2, -49, -4, -53.5); c.fill();
      eyes(c, m, { x: 14.5 }); mouth(c, m, { y: -47 }); cheeks(c, m, { x: 23 });
      scarf(c, '#9fb0a0'); paws(c, '#dcc3a2', m.chew);
    },
    deer(c, m) {
      const f = '#cf9f79';
      c.strokeStyle = '#a98667'; c.lineWidth = 4.6; c.lineCap = 'round'; c.lineJoin = 'round';
      both((s) => { c.beginPath(); c.moveTo(s * 10, -82); c.quadraticCurveTo(s * 14, -95, s * 22, -104); c.moveTo(s * 13.5, -93); c.lineTo(s * 9, -103); c.stroke(); });
      body(c, f);
      c.fillStyle = '#fbf1e1'; for (const [x, y] of [[-26, -18], [-18, -25], [-30, -6], [26, -18], [18, -25], [30, -6], [-20, -11], [20, -11]]) { c.beginPath(); c.arc(x, y, 2.5, 0, 7); c.fill(); }
      ell(c, 0, -10, 11, 17, 0, '#f8ead6');
      both((s) => { ell(c, s * 34, -74, 14, 7.5, s * -0.42, f); ell(c, s * 34, -74, 9, 4, s * -0.42, '#efcdb8'); });
      ell(c, 0, -60, 30, 28, 0, f);
      c.fillStyle = '#fbf1e1'; for (const [x, y] of [[0, -81], [-8, -78], [8, -78]]) { c.beginPath(); c.arc(x, y, 2.3, 0, 7); c.fill(); }
      ell(c, 0, -46, 14.5, 11, 0, '#f8ead6'); ell(c, 0, -51.5, 5, 3.5, 0, '#6b4e44');
      eyes(c, m, { x: 14, y: -62, r: 3.8 }); mouth(c, m, { y: -45 }); cheeks(c, m, { x: 21.5, y: -52 });
      scarf(c, '#d3a7a3'); paws(c, '#a9805f', m.chew);
    },
    otter(c, m) {
      const f = '#a1836b';
      body(c, f); ell(c, 0, -10, 18, 20, 0, '#eadbc6');
      both((s) => { ell(c, s * 30, -75, 6.5, 6.5, 0, f); ell(c, s * 30, -75, 3.4, 3.4, 0, '#7f6552'); });
      ell(c, 0, -60, 36, 27, 0, f);
      c.save(); ell(c, 0, -60, 36, 27); c.clip(); c.beginPath(); c.ellipse(-11, -42, 20, 16, 0, 0, 7); c.ellipse(11, -42, 20, 16, 0, 0, 7); c.fillStyle = '#eadbc6'; c.fill(); c.restore();
      ell(c, 0, -55.5, 7, 4.8, 0, '#4f3d36'); ell(c, -2, -57, 2, 1.2, 0, 'rgba(255,255,255,.45)');
      c.strokeStyle = 'rgba(90,70,60,.55)'; c.lineWidth = 1.3; c.lineCap = 'round';
      both((s) => { c.beginPath(); c.moveTo(s * 17, -49); c.lineTo(s * 32, -51); c.moveTo(s * 17, -45.5); c.lineTo(s * 31, -43); c.stroke(); });
      eyes(c, m, { x: 16, y: -65 }); mouth(c, m, { y: -47 }); cheeks(c, m, { x: 25, y: -55 });
      scarf(c, '#a9bccb'); paws(c, '#8d705a', m.chew);
    },
    macaque(c, m) {
      const f = '#b0a08f', skin = '#ebc8b5';
      body(c, f); ell(c, 0, -8, 15, 18, 0, '#d8cbb9');
      both((s) => { ell(c, s * 34, -59, 8.5, 9.5, 0, f); ell(c, s * 34.5, -59, 5, 6, 0, skin); });
      ell(c, 0, -61, 33, 29, 0, f);
      c.fillStyle = f; c.beginPath(); c.moveTo(-9, -87); c.quadraticCurveTo(-6, -98, 1, -96); c.quadraticCurveTo(-1, -92, 3, -92); c.quadraticCurveTo(9, -95, 10, -86); c.closePath(); c.fill();
      c.beginPath(); c.ellipse(-11, -63, 14, 13, 0, 0, 7); c.ellipse(11, -63, 14, 13, 0, 0, 7); c.fillStyle = skin; c.fill(); ell(c, 0, -49, 18.5, 13.5, 0, skin);
      c.fillStyle = '#9b7464'; both((s) => ell(c, s * 2.3, -54, 1.3, 1.7, 0, '#9b7464'));
      eyes(c, m, { x: 11.5, y: -63 }); mouth(c, m, { y: -47 }); cheeks(c, m, { x: 19, y: -54, col: 'rgba(214,112,100,.42)' });
      scarf(c, '#d8b98a'); paws(c, '#c9a792', m.chew);
    },
    magpie(c, m) {
      const f = '#8ba7c2', h = '#4e5160';
      body(c, f); ell(c, 0, -6, 17, 20, 0, '#dfe5e8');
      both((s) => { c.fillStyle = '#7592ae'; c.beginPath(); c.moveTo(s * 30, -28); c.quadraticCurveTo(s * 46, -14, s * 36, 4); c.lineTo(s * 24, 4); c.quadraticCurveTo(s * 22, -14, s * 30, -28); c.fill(); });
      ell(c, 0, -59, 31, 29, 0, h);
      ell(c, 0, -85, 9, 5, 0, '#e6e8ea');
      both((s) => ell(c, s * 14, -62, 7, 7.4, 0, '#f0dda6'));
      eyes(c, m, { x: 14, y: -62, r: 3.7, col: '#2f2a2e' });
      const open = m.mood === 'happy' && !(m.chew > 0) ? 4 : m.chew > 0 ? 1.5 + Math.sin(m.chew * 16) * 1.5 : 0;
      c.fillStyle = '#c2705f'; c.beginPath(); c.moveTo(-7, -51); c.quadraticCurveTo(0, -46 + open, 7, -51); c.quadraticCurveTo(2, -38 + open, 0, -38 + open); c.quadraticCurveTo(-2, -38 + open, -7, -51); c.fill();
      c.fillStyle = '#d98674'; c.beginPath(); c.moveTo(-9, -52); c.quadraticCurveTo(0, -61, 9, -52); c.quadraticCurveTo(3, -42, 0, -41); c.quadraticCurveTo(-3, -42, -9, -52); c.fill();
      cheeks(c, m, { x: 22, y: -51 });
      both((s) => ell(c, s * 21, -1, 9, 6, s * 0.3, '#7592ae'));
    },
    pangolin(c, m) {
      const f = '#b69c7c', lt = '#ecdcc3', ln = '#8f775c';
      const scales = (rows) => { for (const [y, xs, r] of rows) for (const x of xs) { c.beginPath(); c.arc(x, y, r, 0.1, Math.PI - 0.1); c.closePath(); c.fillStyle = css(mix(f, '#cdb491', ((x * 7 + y * 3) % 5 + 5) % 5 / 5)); c.fill(); c.strokeStyle = ln; c.lineWidth = 1.4; c.stroke(); } };
      body(c, f);
      c.save(); body(c, f); c.clip();
      scales([[-30, [-24, -12, 12, 24], 8], [-21, [-31, -18, 18, 31], 8], [-12, [-25, 25, -36, 36], 8], [-3, [-31, -19, 19, 31], 8]]);
      c.restore();
      ell(c, 0, -7, 13, 18, 0, lt);
      both((s) => ell(c, s * 30, -66, 5, 7, s * 0.3, lt));
      ell(c, 0, -60, 31, 28, 0, lt);
      c.save(); ell(c, 0, -60, 31, 28); c.clip();
      c.beginPath(); c.moveTo(-40, -66); c.quadraticCurveTo(-14, -78, 0, -70); c.quadraticCurveTo(14, -78, 40, -66); c.lineTo(40, -100); c.lineTo(-40, -100); c.closePath(); c.fillStyle = f; c.fill();
      scales([[-88, [-9, 9], 9], [-81, [-19, 0, 19], 9], [-74, [-28, -10, 10, 28], 8]]);
      c.restore();
      ell(c, 0, -47, 10, 9.5, 0, '#e2cdb0'); ell(c, 0, -50, 4.6, 3.3, 0, '#7a5d50');
      eyes(c, m, { x: 14, y: -59 }); mouth(c, m, { y: -43.5 }); cheeks(c, m, { x: 21, y: -50 });
      paws(c, '#d8c3a4', m.chew);
    },
    rabbit(c, m) {
      const f = '#fbf6ee', sh = '#e9dfd3';
      const g = c.createRadialGradient(0, -58, 20, 0, -58, 62); g.addColorStop(0, 'rgba(255,240,196,.75)'); g.addColorStop(1, 'rgba(255,240,196,0)');
      if (!m.plain) { c.fillStyle = g; c.fillRect(-64, -122, 128, 128); }
      body(c, f);
      const ear = (s, r, bend) => {
        c.save(); c.translate(s * 13, -80); c.rotate(r);
        ell(c, 0, -17, 8.5, 22, 0, f); c.strokeStyle = sh; c.lineWidth = 1.5; c.stroke(); ell(c, 0, -16, 4.4, 15, 0, '#efc6bf');
        c.restore();
        if (bend) { c.save(); c.translate(s * 25, -113); c.rotate(1.9); ell(c, 0, -5, 8, 12, 0, f); c.strokeStyle = sh; c.lineWidth = 1.5; c.stroke(); c.restore(); }
      };
      ear(-1, -0.16); ear(1, 0.3, false);
      ell(c, 0, -59, 32, 28, 0, f);
      c.fillStyle = '#d9a5a0'; c.beginPath(); c.moveTo(-3.6, -53.5); c.quadraticCurveTo(0, -55.5, 3.6, -53.5); c.quadraticCurveTo(1.5, -50, 0, -50); c.quadraticCurveTo(-1.5, -50, -3.6, -53.5); c.fill();
      eyes(c, m, { x: 14, y: -61, r: 3.8, col: '#8a4f4c' }); mouth(c, m, { y: -48.5 }); cheeks(c, m, { x: 22.5, y: -51, col: 'rgba(233,150,142,.5)' });
      // 桂花
      for (const [x, y, k] of [[-22, -80, 1], [-14, -85, 0.8], [-28, -72, 0.75]]) { c.fillStyle = '#e9bd62'; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; ell(c, x + Math.cos(a) * 3.2 * k, y + Math.sin(a) * 3.2 * k, 2.9 * k, 2.9 * k, 0, '#eac06c'); } ell(c, x, y, 1.5 * k, 1.5 * k, 0, '#c98f3c'); }
      c.strokeStyle = '#d9b26a'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(-20, -31); c.quadraticCurveTo(0, -21, 20, -31); c.stroke();
      paws(c, '#f1e8dc', m.chew);
    },
  };

  // o: { mood:'idle|happy|worry|sad', chew, blink, plain:不畫光暈 }
  BBQ.drawGuest = (c, kind, o) => {
    c.save();
    c.beginPath(); c.rect(-80, -140, 160, 144); c.clip();
    KIND[kind](c, o || {});
    c.restore();
  };
})(typeof window !== 'undefined' ? window : globalThis);
