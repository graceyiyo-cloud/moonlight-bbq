// 畫面：版面計算與繪製
(function (root) {
  const BBQ = root.BBQ, clamp = BBQ.clamp;
  const { mix, css } = BBQ.color;
  const TAU = Math.PI * 2;
  const FONT = 'Huninn, "Microsoft JhengHei", "PingFang TC", sans-serif';
  const lerp = (a, b, t) => a + (b - a) * t;
  const back = (t) => { const s = 1.6; t -= 1; return t * t * ((s + 1) * t + s) + 1; };
  const seeded = (n) => () => { n = (n * 16807) % 2147483647; return n / 2147483647; };

  // ---- 版面 ----
  function layout(vw, vh, inset, foods, cfg, demo) {
    const wide = vw / vh > 1.3;
    const s = wide ? vh / 620 : Math.min(vw / 400, vh / 640);
    const W = vw / s, H = vh / s, cx = W / 2;
    const st = inset.top / s, sb = inset.bottom / s;
    const L = { W, H, s, cx, wide, st };
    const fr = 16;
    let cw, rh, bottom;
    if (wide) { cw = 88; rh = 82; bottom = H - sb - 18; }
    else {
      const cW = Math.min(W, 470);
      cw = Math.min(88, (cW - 42 - fr * 2) / 4);
      rh = clamp((H - st - sb - 500) / 3, 56, 82);
      bottom = H - sb - 8 - 90 - 8 - 66 - 8;
      if (demo) { rh = Math.min(rh, 62); bottom = H - sb - 164 / s; }   // 首頁讓出標題和按鈕的位置
    }
    const gw = cw * 4 + fr * 2, gh = rh * 3 + fr * 2;
    L.grill = { x: cx - gw / 2, y: bottom - gh, w: gw, h: gh, fr, cw, rh };
    L.slots = Array.from({ length: 12 }, (_, i) => ({ x: L.grill.x + fr + cw * (i % 4 + 0.5), y: L.grill.y + fr + rh * (Math.floor(i / 4) + 0.5) }));
    L.fk = Math.min(cw, rh) / 76;
    L.tableH = 42;
    L.table = L.grill.y - 16 - L.tableH;
    L.gk = clamp((L.table - st - 120) / 112, 0.7, 1.15);
    const gap = wide ? 170 : Math.min(150, W / 3);
    L.seats = [-1, 0, 1].map((i) => ({ x: cx + i * gap, y: L.table }));
    L.moon = { x0: wide ? cx - 260 : 92, x1: wide ? cx + 260 : W - 112, y: st + 32, r: wide ? 24 : 20 };

    const n = foods.length;
    if (wide) {
      const room = Math.min(196, (W - gw) / 2 - 24), tw = Math.max(132, room), x = L.grill.x - 20 - tw, y = L.grill.y + 4, h = gh - 8;
      L.tray = { x, y, w: tw, h };
      L.plates = foods.map((type, i) => ({ type, x: x + tw * (0.27 + 0.46 * (i % 2)), y: y + h * ((Math.floor(i / 2) + 0.5) / Math.ceil(n / 2)), r: Math.min(tw * 0.21, h / Math.ceil(n / 2) * 0.42, 40) }));
      const tx = L.grill.x + gw + 20 + tw / 2;
      L.tools = { sauce: { x: tx, y: y + h * 0.17, r: 36 }, fan: { x: tx, y: y + h * 0.5, r: 36 }, bin: { x: tx, y: y + h * 0.83, r: 36 } };
    } else {
      const tw = Math.min(W - 16, 460), x = cx - tw / 2, y = H - sb - 8 - 90;
      L.tray = { x, y, w: tw, h: 90 };
      const step = (tw - 14) / Math.max(n, 4);
      L.plates = foods.map((type, i) => ({ type, x: cx + (i - (n - 1) / 2) * step, y: y + 45, r: Math.min(step * 0.46, 36) }));
      const ty = y - 8 - 33;
      L.tools = { sauce: { x: cx - 122, y: ty, r: 32 }, fan: { x: cx, y: ty, r: 32 }, bin: { x: cx + 122, y: ty, r: 32 } };
    }
    if (!cfg.sauce) L.tools.sauce = null;
    if (!cfg.fire) L.tools.fan = null;
    return L;
  }

  function moonPath(c, r, day) {
    const th = clamp((day - 1) / 14, 0, 1) * Math.PI, rx = r * Math.cos(th);
    c.beginPath(); c.arc(0, 0, r, -Math.PI / 2, Math.PI / 2);
    c.ellipse(0, 0, Math.max(0.01, Math.abs(rx)), r, 0, Math.PI / 2, -Math.PI / 2, rx > 0);
    c.closePath();
  }

  function heart(c, x, y, r) {
    c.beginPath(); c.moveTo(x, y + r * 0.9);
    c.bezierCurveTo(x - r * 1.7, y - r * 0.2, x - r * 0.9, y - r * 1.3, x, y - r * 0.4);
    c.bezierCurveTo(x + r * 0.9, y - r * 1.3, x + r * 1.7, y - r * 0.2, x, y + r * 0.9);
  }

  class Scene {
    constructor(canvas) {
      this.cv = canvas; this.c = canvas.getContext('2d');
      this.bg = document.createElement('canvas');
      this.parts = []; this.pops = []; this.plateFood = [null, null, null];
      this.t = 0; this.drags = new Map(); this.demo = true; this.day = 15;
      this.fanSwing = 0; this.toolPulse = {}; this.shownFire = 1; this.shownP = 0;
      this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
      const mk = (rgbv) => { const k = document.createElement('canvas'); k.width = k.height = 64; const x = k.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, `rgba(${rgbv},.55)`); g.addColorStop(0.6, `rgba(${rgbv},.18)`); g.addColorStop(1, `rgba(${rgbv},0)`); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return k; };
      this.puff = mk('255,252,246'); this.soot = mk('74,64,62');
      const r = seeded(77);
      this.coals = Array.from({ length: 46 }, (_, i) => ({ u: ((i % 9) + 0.5 + (r() - 0.5) * 0.7) / 9, v: (Math.floor(i / 9) + 0.5 + (r() - 0.5) * 0.6) / 5.1, r: 15 + r() * 8, a: r() * 3, p: r() * 9, k: 0.7 + r() * 0.3 }));
      this.coals = this.coals.filter((k) => k.v < 0.98);
    }

    setGame(game, o) {
      this.game = game; this.demo = !!o.demo; this.day = o.day || 15;
      this.parts.length = 0; this.pops.length = 0; this.drags.clear(); this.plateFood = [null, null, null];
      this.shownP = 0; this.resize();
    }

    resize() {
      const vw = innerWidth, vh = innerHeight, dpr = Math.min(devicePixelRatio || 1, 2.5);
      this.dpr = dpr;
      const w = Math.round(vw * dpr), h = Math.round(vh * dpr);
      if (this.cv.width !== w || this.cv.height !== h) { this.cv.width = w; this.cv.height = h; }
      const probe = getComputedStyle(document.getElementById('probe'));
      const inset = { top: parseFloat(probe.paddingTop) || 0, bottom: parseFloat(probe.paddingBottom) || 0 };
      this.L = layout(vw, vh, inset, this.game.cfg.foods, this.game.cfg, this.demo);
      this.bgKey = null; this.sprites = new Map(); this.coalAt = -9;
    }

    // 食物與動物先畫成貼圖重複使用，手機才跑得順
    sprite(key, max, x, y, w, h, draw) {
      const m = this.sprites;
      let k = m.get(key);
      if (k) { m.delete(key); m.set(key, k); return k; }
      const q = this.dpr * this.L.s * 1.15;
      k = document.createElement('canvas'); k.width = Math.ceil(w * q); k.height = Math.ceil(h * q);
      const c = k.getContext('2d'); c.scale(q, q); c.translate(-x, -y); draw(c);
      m.set(key, k);
      if (m.size > max) m.delete(m.keys().next().value);
      return k;
    }
    food(c, type, d, o) {
      const D = Math.round(d * 24) / 24, s = Math.round((o.sauce || 0) * 4) / 4, pd = Math.round((o.porkD || 1) * 8) / 8, side = o.side || 0;
      c.drawImage(this.sprite(`${type}|${D}|${s}|${side}|${pd}`, 220, -46, -46, 92, 92, (x) => BBQ.drawFood(x, type, D, { sauce: s, side, porkD: pd })), -46, -46, 92, 92);
    }
    guest(c, kind, o) {
      if (o.chew > 0) return BBQ.drawGuest(c, kind, o);
      c.drawImage(this.sprite(`${kind}|${o.mood}|${o.blink ? 1 : 0}`, 220, -80, -140, 160, 146, (x) => BBQ.drawGuest(x, kind, o)), -80, -140, 160, 146);
    }

    toLogic(x, y) { return { x: x / this.L.s, y: y / this.L.s }; }

    // ---- 靜態背景（天色每變一點才重畫）----
    drawBg(p) {
      const L = this.L, { W, H } = L, k = this.bg;
      k.width = this.cv.width; k.height = this.cv.height;
      const c = k.getContext('2d'); c.scale(this.dpr * L.s, this.dpr * L.s);
      const hz = L.table + 2, r = seeded(31);
      const sky = c.createLinearGradient(0, 0, 0, hz);
      sky.addColorStop(0, css(mix('#8f9fb8', '#59667f', p))); sky.addColorStop(0.55, css(mix('#c8bcc9', '#7f87a0', p))); sky.addColorStop(1, css(mix('#f1d8c8', '#b6a9b1', p)));
      c.fillStyle = sky; c.fillRect(0, 0, W, hz);
      for (let i = 0; i < 46; i++) { const a = (0.12 + p * 0.65) * (0.3 + r() * 0.7); c.fillStyle = `rgba(255,248,228,${a})`; c.beginPath(); c.arc(r() * W, r() * hz * 0.72, 0.6 + r() * 1, 0, TAU); c.fill(); }
      // 遠山、樹、河面
      const hill = (y, amp, col, sd) => { c.fillStyle = css(col); c.beginPath(); c.moveTo(0, hz); for (let x = 0; x <= W + 20; x += 20) c.lineTo(x, y - Math.sin(x * 0.011 + sd) * amp - Math.sin(x * 0.027 + sd * 2) * amp * 0.35); c.lineTo(W + 20, hz); c.fill(); };
      hill(hz - 52, 17, mix('#aeb4c0', '#6f7a92', p), 1.2);
      hill(hz - 32, 12, mix('#9fae9f', '#68796f', p), 4);
      const tree = (x, y, s, col) => { c.fillStyle = css(col); c.beginPath(); c.arc(x, y - 20 * s, 13 * s, 0, TAU); c.arc(x - 10 * s, y - 11 * s, 10 * s, 0, TAU); c.arc(x + 10 * s, y - 11 * s, 10 * s, 0, TAU); c.fill(); c.fillRect(x - 1.8 * s, y - 8 * s, 3.6 * s, 14 * s); };
      const tc = mix('#8d9f8b', '#5b6c63', p);
      for (let x = -10; x < W + 30; x += 58) tree(x + r() * 34, hz - 14 + r() * 6, 0.8 + r() * 0.75, mix(tc, '#a9b59b', r() * 0.3));
      // 燈串
      const y0 = hz - 96 * L.gk; c.strokeStyle = 'rgba(92,76,68,.55)'; c.lineWidth = 1.3;
      const span = W / Math.max(2, Math.round(W / 210)), sag = 20, ly = (x) => { const u = (x % span) / span; return y0 + 4 * u * (1 - u) * sag; };
      c.beginPath(); for (let x = 0; x <= W; x += 6) x ? c.lineTo(x, ly(x)) : c.moveTo(x, ly(x)); c.stroke();
      for (let x = 17; x < W; x += 34) {
        const y = ly(x) + 6, g = c.createRadialGradient(x, y, 1, x, y, 17); g.addColorStop(0, `rgba(255,226,160,${0.35 + p * 0.4})`); g.addColorStop(1, 'rgba(255,226,160,0)');
        c.fillStyle = g; c.fillRect(x - 17, y - 17, 34, 34); c.fillStyle = '#ffeec6'; c.beginPath(); c.ellipse(x, y, 3.1, 4, 0, 0, TAU); c.fill();
      }
      // 草地
      const lawn = c.createLinearGradient(0, hz, 0, H); lawn.addColorStop(0, css(mix('#a3b28f', '#7b8c78', p * 0.8))); lawn.addColorStop(1, css(mix('#b6c1a1', '#8a9a84', p * 0.8)));
      c.fillStyle = lawn; c.fillRect(0, hz, W, H - hz);
      c.lineCap = 'round';
      for (let i = 0; i < W * H / 3600; i++) {
        const x = r() * W, y = hz + 50 + r() * (H - hz - 50), f = r();
        if (f < 0.13) { c.fillStyle = 'rgba(255,248,236,.75)'; for (let j = 0; j < 4; j++) { c.beginPath(); c.arc(x + Math.cos(j * 1.57) * 2.1, y + Math.sin(j * 1.57) * 2.1, 1.7, 0, TAU); c.fill(); } c.fillStyle = '#e3c07c'; c.beginPath(); c.arc(x, y, 1.3, 0, TAU); c.fill(); }
        else { c.strokeStyle = `rgba(98,118,86,${0.18 + f * 0.2})`; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x - 3, y); c.lineTo(x - 4.5, y - 5); c.moveTo(x, y); c.lineTo(x, y - 7); c.moveTo(x + 3, y); c.lineTo(x + 4.5, y - 5); c.stroke(); }
      }
      this.drawGrillBody(c);
      if (!this.demo) { this.drawTray(c); }
    }

    drawTable(c) {
      const { W, table: y, tableH: h, seats } = this.L;
      c.fillStyle = 'rgba(70,66,52,.2)'; c.fillRect(0, y + h - 4, W, 13);
      const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#d9bf9f'); g.addColorStop(1, '#cbac89');
      c.fillStyle = g; c.fillRect(0, y, W, h - 9);
      c.strokeStyle = 'rgba(150,116,86,.32)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(0, y + 12); c.lineTo(W, y + 12); c.moveTo(0, y + 23); c.lineTo(W, y + 23); c.stroke();
      c.fillStyle = '#b08d6c'; c.fillRect(0, y + h - 9, W, 9);
      c.fillStyle = 'rgba(255,246,230,.5)'; c.fillRect(0, y, W, 1.6);
      for (const s of seats) {
        c.fillStyle = 'rgba(110,80,58,.22)'; c.beginPath(); c.ellipse(s.x, y + 20, 34, 11.5, 0, 0, TAU); c.fill();
        c.fillStyle = '#fbf6ec'; c.beginPath(); c.ellipse(s.x, y + 17, 33, 11, 0, 0, TAU); c.fill();
        c.strokeStyle = '#b9c4b4'; c.lineWidth = 1.6; c.beginPath(); c.ellipse(s.x, y + 17, 27, 8, 0, 0, TAU); c.stroke();
      }
    }

    drawGrillBody(c) {
      const { x, y, w, h, fr } = this.L.grill;
      c.fillStyle = 'rgba(62,64,48,.24)'; c.beginPath(); c.roundRect(x - 2, y + 10, w + 4, h + 6, 30); c.fill();
      // 把手
      c.strokeStyle = '#8f6f58'; c.lineWidth = 9; c.lineCap = 'round';
      for (const s of [-1, 1]) { const hx = s < 0 ? x : x + w; c.beginPath(); c.moveTo(hx, y + h * 0.36); c.quadraticCurveTo(hx + s * 13, y + h * 0.5, hx, y + h * 0.64); c.stroke(); }
      const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#d6a9a2'); g.addColorStop(1, '#bd8a83');
      c.fillStyle = g; c.beginPath(); c.roundRect(x, y, w, h, 26); c.fill();
      c.strokeStyle = 'rgba(255,240,232,.6)'; c.lineWidth = 2; c.beginPath(); c.roundRect(x + 3, y + 3, w - 6, h - 6, 23); c.stroke();
      c.fillStyle = '#4a403c'; c.beginPath(); c.roundRect(x + fr - 5, y + fr - 5, w - fr * 2 + 10, h - fr * 2 + 10, 17); c.fill();
    }

    // 炭火一秒重畫約 10 次就夠，有火苗時加快
    coalLayer(c, fire) {
      const { x, y, w, h } = this.L.grill, q = this.dpr * this.L.s;
      if (!this.coalCv) this.coalCv = document.createElement('canvas');
      const k = this.coalCv;
      if (this.t - this.coalAt > (fire > 1.02 ? 0.045 : 0.1) || this.t < this.coalAt) {
        this.coalAt = this.t;
        const cw = Math.ceil(w * q), ch = Math.ceil(h * q);
        if (k.width !== cw || k.height !== ch) { k.width = cw; k.height = ch; }
        const g = k.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cw, ch); g.setTransform(q, 0, 0, q, -x * q, -y * q);
        this.drawCoals(g, fire);
      }
      c.drawImage(k, x, y, k.width / q, k.height / q);
    }

    drawCoals(c, fire) {
      const { x, y, w, h, fr } = this.L.grill, iw = w - fr * 2, ih = h - fr * 2;
      c.save();
      c.beginPath(); c.roundRect(x + fr - 5, y + fr - 5, iw + 10, ih + 10, 17); c.clip();
      for (const k of this.coals) {
        const px = x + fr + k.u * iw, py = y + fr + k.v * ih;
        const mid = 1 - Math.hypot(k.u - 0.5, (k.v - 0.5) * 0.7) * 1.15;
        const e = clamp((fire - 0.18) * mid * 1.15 * k.k + Math.sin(this.t * 1.7 + k.p) * 0.07, 0, 1);
        c.save(); c.translate(px, py); c.rotate(k.a);
        c.fillStyle = css(mix('#5c504b', '#c9674a', e)); c.beginPath(); c.roundRect(-k.r, -k.r * 0.72, k.r * 2, k.r * 1.44, 7); c.fill();
        c.fillStyle = css(mix('#665954', '#f0a56a', e), 0.9); c.beginPath(); c.roundRect(-k.r * 0.62, -k.r * 0.42, k.r * 1.1, k.r * 0.72, 5); c.fill();
        c.restore();
      }
      c.globalCompositeOperation = 'lighter';
      const g = c.createRadialGradient(x + w / 2, y + h / 2, 10, x + w / 2, y + h / 2, w * 0.56), a = clamp(fire - 0.25, 0, 1) * 0.34 * (1 + Math.sin(this.t * 3.1) * 0.06);
      g.addColorStop(0, `rgba(240,140,80,${a})`); g.addColorStop(1, 'rgba(240,140,80,0)'); c.fillStyle = g; c.fillRect(x, y, w, h);
      // 火太旺會竄出火苗
      const over = clamp((fire - 1.02) / 0.25, 0, 1);
      if (over > 0) for (let i = 0; i < 9; i++) {
        const fx = x + fr + iw * ((i + 0.5) / 9), fy = y + fr + ih * (0.3 + 0.6 * ((i * 37 % 10) / 10)), s = over * (0.7 + 0.4 * Math.sin(this.t * 9 + i * 2));
        c.fillStyle = `rgba(255,176,92,${0.5 * over})`; c.beginPath(); c.moveTo(fx - 9 * s, fy); c.quadraticCurveTo(fx - 8 * s, fy - 15 * s, fx + Math.sin(this.t * 7 + i) * 4, fy - 34 * s); c.quadraticCurveTo(fx + 9 * s, fy - 14 * s, fx + 9 * s, fy); c.quadraticCurveTo(fx, fy + 7 * s, fx - 9 * s, fy); c.fill();
      }
      c.restore();
      // 烤網
      c.lineCap = 'round';
      const rows = Math.round(ih / 13);
      for (const [off, col, lw] of [[1.6, 'rgba(40,32,30,.45)', 3], [0, '#b9b1aa', 2.4], [-0.6, 'rgba(255,255,255,.35)', 0.8]]) {
        c.strokeStyle = col; c.lineWidth = lw; c.beginPath();
        for (let i = 0; i <= rows; i++) { const gy = y + fr + ih * i / rows + off; c.moveTo(x + fr - 3, gy); c.lineTo(x + w - fr + 3, gy); }
        for (const u of [0.25, 0.5, 0.75]) { const gx = x + fr + iw * u + off; c.moveTo(gx, y + fr - 3); c.lineTo(gx, y + h - fr + 3); }
        c.stroke();
      }
    }

    drawTray(c) {
      const { x, y, w, h } = this.L.tray;
      c.fillStyle = 'rgba(62,64,48,.22)'; c.beginPath(); c.roundRect(x, y + 5, w, h, 20); c.fill();
      const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#dcc4a6'); g.addColorStop(1, '#ceb18f');
      c.fillStyle = g; c.beginPath(); c.roundRect(x, y, w, h, 20); c.fill();
      c.save(); c.beginPath(); c.roundRect(x, y, w, h, 20); c.clip();
      c.strokeStyle = 'rgba(150,116,86,.24)'; c.lineWidth = 1.3;
      for (let i = 1; i < h / 15; i++) { c.beginPath(); c.moveTo(x, y + i * 15); c.bezierCurveTo(x + w * 0.3, y + i * 15 - 4, x + w * 0.6, y + i * 15 + 4, x + w, y + i * 15 - 1); c.stroke(); }
      c.restore();
      for (const p of this.L.plates) {
        c.fillStyle = 'rgba(110,80,58,.24)'; c.beginPath(); c.arc(p.x, p.y + 3, p.r, 0, TAU); c.fill();
        c.fillStyle = '#fbf6ec'; c.beginPath(); c.arc(p.x, p.y, p.r, 0, TAU); c.fill();
        c.strokeStyle = '#d9cfbe'; c.lineWidth = 1.5; c.beginPath(); c.arc(p.x, p.y, p.r * 0.8, 0, TAU); c.stroke();
      }
    }

    drawMoon(c, p) {
      const M = this.L.moon, x = lerp(M.x0, M.x1, p), y = M.y - Math.sin(p * Math.PI) * 9 + 5, lit = (this.day - 1) / 14;
      if (!this.demo) { c.strokeStyle = 'rgba(255,248,228,.28)'; c.lineWidth = 1.6; c.setLineDash([1, 7]); c.lineCap = 'round'; c.beginPath(); for (let i = 0; i <= 24; i++) { const u = i / 24, a = lerp(M.x0, M.x1, u), b = M.y - Math.sin(u * Math.PI) * 9 + 5; i ? c.lineTo(a, b) : c.moveTo(a, b); } c.stroke(); c.setLineDash([]); }
      const g = c.createRadialGradient(x, y, M.r * 0.5, x, y, M.r * 3); g.addColorStop(0, `rgba(255,241,200,${0.22 + lit * 0.35})`); g.addColorStop(1, 'rgba(255,241,200,0)');
      c.fillStyle = g; c.fillRect(x - M.r * 3, y - M.r * 3, M.r * 6, M.r * 6);
      c.save(); c.translate(x, y);
      c.fillStyle = 'rgba(84,96,122,.5)'; c.beginPath(); c.arc(0, 0, M.r, 0, TAU); c.fill();
      moonPath(c, M.r, this.day); c.fillStyle = '#fdf0cb'; c.fill(); c.clip();
      c.fillStyle = 'rgba(222,194,142,.4)'; for (const [a, b, r] of [[0.3, -0.3, 0.26], [0.52, 0.2, 0.18], [-0.25, 0.3, 0.3], [-0.4, -0.3, 0.15]]) { c.beginPath(); c.arc(a * M.r, b * M.r, r * M.r, 0, TAU); c.fill(); }
      c.restore();
    }

    // ---- 客人 ----
    guestPose(g) {
      let up = 1, hop = 0, a = 1;
      if (g.state === 'arriving') up = back(clamp(g.t / 0.55, 0, 1));
      if (g.state === 'happy') { hop = this.calm ? 0 : Math.abs(Math.sin(g.t * 7)) * 9 * clamp(1.5 - g.t, 0, 1); up = 1 - clamp((g.t - 1.55) / 0.4, 0, 1); }
      if (g.state === 'sad') up = 1 - clamp((g.t - 1) / 0.5, 0, 1);
      return { up, hop, a };
    }

    drawGuests(c) {
      const L = this.L, G = this.game;
      c.save(); c.beginPath(); c.rect(0, 0, L.W, L.table + 4); c.clip();
      G.seats.forEach((g, i) => {
        if (!g) return;
        const s = L.seats[i], p = this.guestPose(g), left = g.maxPatience === Infinity ? 1 : g.patience / g.maxPatience;
        const mood = g.state === 'happy' ? 'happy' : g.state === 'sad' ? 'sad' : left < 0.3 ? 'worry' : 'idle';
        const breathe = this.calm ? 0 : Math.sin(this.t * 2 + g.id) * 0.8;
        c.save();
        c.translate(s.x + Math.sin(g.shake * 22) * g.shake * 6, s.y + (1 - p.up) * 125 * L.gk - p.hop);
        c.scale(L.gk, L.gk * (1 + breathe * 0.008));
        this.guest(c, g.kind, { mood, chew: g.state === 'sad' ? 0 : g.chew, blink: (this.t + g.id * 1.37) % 3.7 < 0.13 });
        c.restore();
      });
      c.restore();
    }

    drawBubbles(c) {
      const L = this.L, G = this.game;
      G.seats.forEach((g, i) => {
        const pf = this.plateFood[i];
        if (pf && pf.t > 0) {
          c.save(); c.translate(L.seats[i].x, L.table + 13); const k = 0.52 * Math.min(1, pf.t * 3); c.scale(k, k * 0.8);
          this.food(c, pf.item.type, pf.item.d[0], { sauce: pf.item.sauce, porkD: pf.item.porkD }); c.restore();
        }
        if (this.demo || !g || (g.state !== 'waiting' && g.state !== 'arriving')) return;
        const n = g.order.length, iw = L.wide ? 42 : 37, w = n * iw + 14, h = L.wide ? 54 : 50;
        const pop = back(clamp((g.state === 'arriving' ? g.t - 0.3 : 1) / 0.3, 0, 1));
        if (pop <= 0) return;
        const x = clamp(L.seats[i].x, w / 2 + 5, L.W - w / 2 - 5), y = L.table - 104 * L.gk - 8;
        c.save(); c.translate(x, y); c.scale(pop, pop);
        c.fillStyle = 'rgba(74,66,72,.16)'; c.beginPath(); c.roundRect(-w / 2, -h + 3, w, h, 16); c.fill();
        const tail = clamp(L.seats[i].x - x, -w / 2 + 18, w / 2 - 18);
        c.fillStyle = '#fdf8ee'; c.beginPath(); c.roundRect(-w / 2, -h, w, h, 16); c.moveTo(tail - 7, -1); c.quadraticCurveTo(tail, 3, tail, 9); c.quadraticCurveTo(tail + 3, 3, tail + 8, -1); c.fill();
        g.order.forEach((o, j) => {
          const ox = (j - (n - 1) / 2) * iw, oy = -h / 2 - 3, k = (iw - 3) / 78;
          c.save(); c.translate(ox, oy); c.globalAlpha = o.done ? 0.28 : 1; c.scale(k, k);
          this.food(c, o.type, 1, { sauce: o.sauce ? 1 : 0, porkD: 1 }); c.restore();
          if (o.done) { c.strokeStyle = '#7f9a77'; c.lineWidth = 3.4; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(ox - 7, oy); c.lineTo(ox - 2, oy + 6); c.lineTo(ox + 8, oy - 6); c.stroke(); }
          else if (o.sauce) { const dx = ox + 12, dy = oy + 10; c.fillStyle = '#fdf8ee'; c.beginPath(); c.arc(dx, dy, 8, 0, TAU); c.fill(); c.fillStyle = '#8f5237'; c.beginPath(); c.moveTo(dx, dy - 6.5); c.bezierCurveTo(dx + 7, dy + 1, dx + 4.5, dy + 5.5, dx, dy + 5.5); c.bezierCurveTo(dx - 4.5, dy + 5.5, dx - 7, dy + 1, dx, dy - 6.5); c.fill(); }
        });
        if (g.maxPatience !== Infinity) {
          const q = clamp(g.patience / g.maxPatience, 0, 1), bw = w - 26;
          c.lineCap = 'round'; c.lineWidth = 3.4; c.strokeStyle = '#ece2d1'; c.beginPath(); c.moveTo(-bw / 2, -7.5); c.lineTo(bw / 2, -7.5); c.stroke();
          c.strokeStyle = q > 0.55 ? '#9db18f' : q > 0.3 ? '#dfb878' : '#d28e86'; c.beginPath(); c.moveTo(-bw / 2, -7.5); c.lineTo(-bw / 2 + bw * q, -7.5); c.stroke();
        }
        c.restore();
      });
    }

    // ---- 食物 ----
    drawItem(c, it, x, y, k, o) {
      o = o || {};
      const f = it.flip > 0 ? 1 - it.flip : 1;                    // 翻面進度
      const jump = it.flip > 0 ? Math.sin(f * Math.PI) * 26 : it.hop > 0 ? Math.sin(it.hop * Math.PI) * 9 : 0;
      const turn = it.flip > 0 ? Math.cos(f * Math.PI) : 1;       // 前半看到舊面，後半看到新面
      const side = it.flip > 0 && f < 0.5 ? it.down : 1 - it.down;
      c.save(); c.translate(x, y);
      if (!o.held) { c.fillStyle = 'rgba(30,22,20,.28)'; c.beginPath(); c.ellipse(0, 7 * k + 3, 29 * k * (1 - jump / 90), 17 * k * (1 - jump / 90), 0, 0, TAU); c.fill(); }
      c.translate(0, -jump);
      c.rotate(((it.id * 37) % 13 - 6) / 60);
      c.scale(k, k * Math.max(0.12, Math.abs(turn)));
      this.food(c, it.type, it.d[side], { sauce: it.sauce, side, porkD: it.porkD });
      c.restore();
    }

    drawGauge(c, it, x, y) {
      const w = 44, h = 8, m = 1.75, d = it.d[it.down], X = (v) => -w / 2 + w * clamp(v / m, 0, 1);
      c.save(); c.translate(x, y);
      c.fillStyle = 'rgba(58,48,46,.62)'; c.beginPath(); c.roundRect(-w / 2 - 2.5, -h / 2 - 1.5, w + 5, h + 3, 6); c.fill();
      c.fillStyle = 'rgba(255,246,230,.22)'; c.beginPath(); c.roundRect(-w / 2, -h / 2 + 1, w, h - 2, 3); c.fill();
      const good = BBQ.quality(d) === 'good';
      c.fillStyle = good ? '#cfe0b6' : '#9fb58b'; c.beginPath(); c.roundRect(X(BBQ.GOOD[0]), -h / 2, X(BBQ.GOOD[1]) - X(BBQ.GOOD[0]), h, 3); c.fill();
      c.fillStyle = d > BBQ.GOOD[1] ? '#e79a8c' : '#fff6e4'; c.beginPath(); c.arc(X(d), 0, good ? 5 : 4.2, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(58,48,46,.55)'; c.lineWidth = 1.2; c.stroke();
      c.restore();
    }

    drawItems(c) {
      const L = this.L, G = this.game, held = [...this.drags.values()];
      for (const h of held) if (h.slot != null && h.kind === 'item') { const s = L.slots[h.slot]; c.fillStyle = 'rgba(255,246,226,.3)'; c.beginPath(); c.roundRect(s.x - L.grill.cw / 2 + 4, s.y - L.grill.rh / 2 + 3, L.grill.cw - 8, L.grill.rh - 6, 16); c.fill(); }
      G.slots.forEach((it, i) => {
        if (!it || G.held.has(it)) return;
        const s = L.slots[i];
        if (!this.demo && it.flip <= 0 && G.hearts(it) === 3) {
          const g = c.createRadialGradient(s.x, s.y, 8, s.x, s.y, 42 * L.fk), a = 0.55 + Math.sin(this.t * 4 + i) * 0.12;
          g.addColorStop(0, `rgba(255,240,196,${a})`); g.addColorStop(1, 'rgba(255,240,196,0)'); c.fillStyle = g; c.fillRect(s.x - 44, s.y - 44, 88, 88);
        }
        this.drawItem(c, it, s.x, s.y - 4, L.fk);
      });
    }

    drawGauges(c) {
      const L = this.L, G = this.game;
      G.slots.forEach((it, i) => { if (it && !G.held.has(it) && it.type !== 'sandwich' && it.flip < 0.4) this.drawGauge(c, it, L.slots[i].x, L.slots[i].y + L.grill.rh / 2 - 8); });
    }

    // ---- 工具 ----
    drawJar(c, x, y, r, active, noBrush) {
      const k = r / 34;
      c.save(); c.translate(x, y); c.scale(k, k);
      if (active) { c.fillStyle = 'rgba(255,244,214,.55)'; c.beginPath(); c.arc(0, 0, 38, 0, TAU); c.fill(); }
      c.fillStyle = 'rgba(62,64,48,.22)'; c.beginPath(); c.ellipse(0, 26, 25, 7, 0, 0, TAU); c.fill();
      if (!noBrush) { c.save(); c.translate(3, -9); c.rotate(0.45); this.drawBrush(c, 0, 0, 0.8); c.restore(); }
      c.fillStyle = '#f7efe1'; c.beginPath(); c.roundRect(-22, -16, 44, 43, 13); c.fill();
      c.fillStyle = '#8f5237'; c.beginPath(); c.roundRect(-18.5, -7, 37, 30.5, 10); c.fill();
      c.fillStyle = '#a96a49'; c.beginPath(); c.ellipse(0, -6.5, 18.5, 5, 0, 0, TAU); c.fill();
      c.fillStyle = 'rgba(255,255,255,.38)'; c.beginPath(); c.roundRect(-14.5, 1, 5, 16, 3); c.fill();
      c.strokeStyle = '#cdbda6'; c.lineWidth = 2; c.beginPath(); c.roundRect(-22, -16, 44, 43, 13); c.stroke();
      c.restore();
    }
    drawBrush(c, x, y, k) {
      c.save(); c.translate(x, y); c.scale(k, k);
      c.fillStyle = '#c79f77'; c.beginPath(); c.roundRect(-4, -52, 8, 38, 4); c.fill();
      c.fillStyle = '#b9b1aa'; c.fillRect(-7.5, -17, 15, 8);
      c.fillStyle = '#8f5237'; c.beginPath(); c.moveTo(-8, -9); c.lineTo(8, -9); c.quadraticCurveTo(10, 5, 5, 11); c.quadraticCurveTo(0, 8, -5, 11); c.quadraticCurveTo(-10, 5, -8, -9); c.fill();
      c.restore();
    }
    drawFan(c, x, y, r, swing, call) {
      const k = r / 34;
      c.save(); c.translate(x, y + 18 * k); c.rotate(Math.sin(swing * 15) * swing * 0.55 + (call ? Math.sin(this.t * 7) * 0.13 : 0)); c.scale(k, k);
      c.fillStyle = 'rgba(62,64,48,.18)'; c.beginPath(); c.ellipse(2, -17, 27, 25, 0, 0, TAU); c.fill();
      c.fillStyle = '#a98462'; c.beginPath(); c.roundRect(-3.5, 2, 7, 18, 3.5); c.fill();
      c.fillStyle = '#f5e9d2'; c.beginPath(); c.ellipse(0, -20, 27, 24, 0, 0, TAU); c.fill(); c.strokeStyle = '#c3a27d'; c.lineWidth = 2.4; c.stroke();
      c.strokeStyle = 'rgba(195,162,125,.5)'; c.lineWidth = 1.2; c.beginPath(); for (const a of [-0.9, -0.45, 0, 0.45, 0.9]) { c.moveTo(0, 3); c.lineTo(Math.sin(a) * 26, -20 - Math.cos(a) * 22); } c.stroke();
      c.fillStyle = '#e8b9a0'; c.beginPath(); c.arc(0, -21, 9, 0, TAU); c.fill();
      c.restore();
    }
    drawBin(c, x, y, r, open) {
      const k = r / 34 * (open ? 1.12 : 1);
      c.save(); c.translate(x, y); c.scale(k, k);
      c.fillStyle = 'rgba(62,64,48,.22)'; c.beginPath(); c.ellipse(0, 25, 24, 7, 0, 0, TAU); c.fill();
      c.strokeStyle = '#8b959b'; c.lineWidth = 2.6; c.beginPath(); c.arc(0, -12, 23, Math.PI * 1.08, Math.PI * 1.92); c.stroke();
      c.fillStyle = '#a9b4ba'; c.beginPath(); c.moveTo(-24, -12); c.lineTo(24, -12); c.lineTo(18, 22); c.quadraticCurveTo(0, 29, -18, 22); c.closePath(); c.fill();
      c.fillStyle = 'rgba(255,255,255,.28)'; c.beginPath(); c.moveTo(-17, -6); c.lineTo(-10, -6); c.lineTo(-8, 21); c.lineTo(-13, 20); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(110,122,130,.5)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-21, 3); c.quadraticCurveTo(0, 9, 21, 3); c.stroke();
      c.fillStyle = '#57504f'; c.beginPath(); c.ellipse(0, -12, 24, 7.5, 0, 0, TAU); c.fill(); c.strokeStyle = '#c5cdd1'; c.lineWidth = 2.6; c.stroke();
      c.restore();
    }

    drawTools(c) {
      const T = this.L.tools, D = [...this.drags.values()], brushing = D.some((d) => d.kind === 'brush');
      if (T.sauce) this.drawJar(c, T.sauce.x, T.sauce.y, T.sauce.r, this.brushMode, brushing);
      if (T.fan) this.drawFan(c, T.fan.x, T.fan.y, T.fan.r, this.fanSwing, this.game.fire < 0.6);
      this.drawBin(c, T.bin.x, T.bin.y, T.bin.r, D.some((d) => d.over === 'bin'));
      for (const p of this.L.plates) {
        const dim = D.some((d) => d.kind === 'item' && d.tray === p.type);
        c.save(); c.translate(p.x, p.y); const k = p.r / 36 * 0.82; c.scale(k, k); c.globalAlpha = dim ? 0.45 : 1;
        this.food(c, p.type, 0, {}); c.restore();
      }
    }

    drawDrags(c) {
      const L = this.L;
      for (const d of this.drags.values()) {
        if (d.kind === 'item') {
          if (!d.moved) { if (d.item && !d.tray) this.drawItem(c, d.item, L.slots[d.item.slot].x, L.slots[d.item.slot].y - 4, L.fk); continue; }
          c.fillStyle = 'rgba(40,32,28,.2)'; c.beginPath(); c.ellipse(d.x, d.y + 26, 27 * L.fk, 11 * L.fk, 0, 0, TAU); c.fill();
          this.drawItem(c, d.item, d.x, d.y, L.fk * 1.14, { held: true });
        } else if (d.kind === 'brush') { c.save(); c.translate(d.x, d.y); c.rotate(0.5); this.drawBrush(c, 0, -6, 1); c.restore(); }
      }
    }

    // ---- 粒子與浮字 ----
    emit(o) { if (this.parts.length < 170) this.parts.push(Object.assign({ t: 0, life: 1, vx: 0, vy: 0, r: 8 }, o)); }
    pop(text, x, y, col, big) { this.pops.push({ text, x, y, col: col || '#6b5148', t: 0, big }); }
    burst(x, y, n, col) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = 30 + Math.random() * 50; this.emit({ type: 'dot', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, r: 1.6 + Math.random() * 2, life: 0.6, col }); } }
    hearts(x, y, n) { for (let i = 0; i < n; i++) this.emit({ type: 'heart', x: x + (i - (n - 1) / 2) * 20, y, vy: -34, vx: (i - (n - 1) / 2) * 5, r: 7, life: 1.2, t: -i * 0.09 }); }

    step(dt) {
      this.t += dt;
      const G = this.game, L = this.L;
      this.shownFire = lerp(this.shownFire, G.fire, 1 - Math.exp(-dt * 6));
      this.shownP = lerp(this.shownP, G.progress, 1 - Math.exp(-dt * 1.5));
      this.fanSwing = Math.max(0, this.fanSwing - dt * 2.2);
      for (const p of this.plateFood) if (p) p.t -= dt;
      const rate = this.calm ? 0.25 : 1;
      G.slots.forEach((it, i) => {
        if (!it || G.held.has(it)) return;
        const d = it.d[it.down], s = L.slots[i];
        if (Math.random() < dt * rate * (d > 0.35 ? 2.6 : 0.8)) this.emit({ type: d > BBQ.BURNT || it.d[1 - it.down] > BBQ.BURNT ? 'soot' : 'puff', x: s.x + (Math.random() - 0.5) * 34, y: s.y - 10, vx: 5, vy: -30 - Math.random() * 16, r: 9 + Math.random() * 7, life: 1.8 });
        if (Math.random() < dt * rate * G.fire * 0.8) this.emit({ type: 'dot', x: s.x + (Math.random() - 0.5) * 50, y: s.y + 8, vx: (Math.random() - 0.5) * 22, vy: -46, r: 1.4, life: 0.6, col: '#f5b47a' });
      });
      for (const p of this.parts) { p.t += dt; if (p.t > 0) { p.x += p.vx * dt; p.y += p.vy * dt; if (p.type === 'dot') p.vy += 70 * dt; } }
      this.parts = this.parts.filter((p) => p.t < p.life);
      for (const p of this.pops) p.t += dt;
      this.pops = this.pops.filter((p) => p.t < 1.3);
    }

    drawPuffs(c) {
      for (const p of this.parts) {
        if (p.t < 0) continue;
        const u = p.t / p.life;
        if (p.type === 'puff' || p.type === 'soot') { const r = p.r * (1 + u * 1.7); c.globalAlpha = Math.sin(u * Math.PI) * (p.type === 'soot' ? 0.7 : 0.5); c.drawImage(p.type === 'soot' ? this.soot : this.puff, p.x - r, p.y - r, r * 2, r * 2); }
        else if (p.type === 'heart') { c.globalAlpha = Math.min(1, (1 - u) * 2.5); c.fillStyle = '#d98f8a'; heart(c, p.x, p.y, p.r * back(Math.min(1, u * 5))); c.fill(); c.strokeStyle = '#fdf6ea'; c.lineWidth = 1.6; c.stroke(); }
        else { c.globalAlpha = 1 - u; c.fillStyle = p.col; c.beginPath(); c.arc(p.x, p.y, p.r, 0, TAU); c.fill(); }
      }
      c.globalAlpha = 1;
    }

    drawPops(c) {
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
      for (const p of this.pops) {
        const u = p.t / 1.3, k = back(Math.min(1, u * 6));
        c.save(); c.translate(p.x, p.y - u * 20); c.scale(k, k); c.globalAlpha = Math.min(1, (1 - u) * 3.5);
        c.font = `${p.big ? 21 : 17}px ${FONT}`; c.strokeStyle = '#fdf8ee'; c.lineWidth = 6; c.strokeText(p.text, 0, 0); c.fillStyle = p.col; c.fillText(p.text, 0, 0); c.restore();
      }
    }

    // 教學手勢：從 a 滑到 b（沒有 b 就是點一下）
    drawHint(c, h) {
      const u = (this.t % 1.9) / 1.9, a = h.a, b = h.b;
      const e = b ? clamp((u - 0.18) / 0.55, 0, 1) : 0, k = e * e * (3 - 2 * e);
      const x = b ? lerp(a.x, b.x, k) : a.x, y = b ? lerp(a.y, b.y, k) : a.y;
      const press = b ? (u > 0.1 && u < 0.8 ? 1 : 0) : Math.max(0, Math.sin(u * TAU * 1.5));
      c.save(); c.globalAlpha = Math.min(1, u * 9, (1 - u) * 7);
      if (b) { c.strokeStyle = 'rgba(253,248,238,.85)'; c.lineWidth = 3.2; c.setLineDash([1, 9]); c.lineCap = 'round'; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); c.setLineDash([]); }
      c.fillStyle = 'rgba(253,248,238,.5)'; c.beginPath(); c.arc(x, y, 21 - press * 4, 0, TAU); c.fill();
      c.strokeStyle = '#fdf8ee'; c.lineWidth = 3; c.stroke();
      c.restore();
      c.font = `16px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
      const w = c.measureText(h.text).width + 28, lx = clamp(h.at.x, w / 2 + 8, this.L.W - w / 2 - 8), ly = h.at.y;
      c.fillStyle = 'rgba(92,74,66,.92)'; c.beginPath(); c.roundRect(lx - w / 2, ly - 17, w, 34, 17); c.fill();
      c.fillStyle = '#fdf8ee'; c.fillText(h.text, lx, ly + 1);
    }

    draw(hint) {
      const c = this.c, L = this.L, p = this.demo ? 0.45 : this.shownP;
      const key = Math.round(p * 36);
      if (this.bgKey !== key) { this.bgKey = key; this.drawBg(key / 36); }
      c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(this.bg, 0, 0);
      const k = this.dpr * L.s; c.setTransform(k, 0, 0, k, 0, 0);
      this.drawMoon(c, this.demo ? 0.5 : p);
      this.drawGuests(c); this.drawTable(c); this.drawBubbles(c);
      this.coalLayer(c, this.shownFire);
      this.drawItems(c);
      if (!this.demo) this.drawTools(c);
      this.drawPuffs(c);
      if (!this.demo) this.drawGauges(c);
      this.drawPops(c);
      this.drawDrags(c);
      if (hint) this.drawHint(c, hint);
    }
  }

  Object.assign(BBQ, { Scene, layout, moonPath, UI_FONT: FONT });
})(typeof window !== 'undefined' ? window : globalThis);
