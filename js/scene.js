// 畫面：版面計算與繪製
(function (root) {
  const BBQ = root.BBQ, clamp = BBQ.clamp;
  const { mix, css } = BBQ.color;
  const TAU = Math.PI * 2;
  const FONT = 'Huninn, "Microsoft JhengHei", "PingFang TC", sans-serif';
  const FAT = { pork: 1, sausage: 0.8, wing: 1 };     // 會滴油起火的食材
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
      BBQ.photo.load((n) => { if (n === 'smoke') this.tintSmoke(); if (this.sprites) this.sprites.clear(); this.bgKey = this.lid = null; });
      this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    }

    // 煙有白煙和焦煙兩種顏色
    tintSmoke() {
      const im = BBQ.photo.get('smoke');
      const mk = (col) => { const k = document.createElement('canvas'); k.width = im.width; k.height = im.height; const x = k.getContext('2d'); x.drawImage(im, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, k.width, k.height); return k; };
      this.puff = mk('#ece6df'); this.soot = mk('#2f2928');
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
      this.bgKey = null; this.sprites = new Map(); this.lid = null;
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
      const D = Math.round(d * 24) / 24, s = Math.round((o.sauce || 0) * 4) / 4, pd = Math.round((o.porkD || 1) * 8) / 8, side = o.side || 0, u = Math.round((o.under || 0) * 12) / 12;
      c.drawImage(this.sprite(`${type}|${D}|${s}|${side}|${pd}|${u}`, 220, -46, -46, 92, 92, (x) => { x.imageSmoothingQuality = 'high'; BBQ.food(x, type, D, { sauce: s, side, porkD: pd, under: u }); }), -46, -46, 92, 92);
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
      this.drawWood(c, p);
      if (!this.demo) this.drawTray(c, p);
    }

    // 木紋以鏡射相接鋪滿指定範圍
    wood(c, x, y, w, h, k) {
      const im = BBQ.photo.get('wood');
      c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
      c.fillStyle = '#7a5a40'; c.fillRect(x, y, w, h);
      if (im) {
        const z = 620 * k, x0 = x + w / 2 - z / 2;
        for (let i = -Math.ceil(w / z / 2); i <= Math.ceil(w / z / 2); i++) for (let j = 0; j * z < h; j++) {
          c.save(); c.translate(x0 + i * z + z / 2, y + j * z + z / 2); c.scale(i % 2 ? -1 : 1, j % 2 ? -1 : 1); c.drawImage(im, -z / 2 - 0.3, -z / 2 - 0.3, z + 0.6, z + 0.6); c.restore();
        }
      }
      c.restore();
    }

    drawWood(c, p) {
      const { W, H, table: y, grill: G, seats } = this.L;
      this.wood(c, 0, y, W, H - y, 1);
      // 天色變暗，爐火把附近的桌面照亮
      c.save(); c.globalCompositeOperation = 'multiply'; c.fillStyle = css(mix('#f3e9e4', '#8d88a0', p)); c.fillRect(0, y, W, H - y); c.restore();
      const gx = G.x + G.w / 2, gy = G.y + G.h / 2, rr = G.w * 0.95;
      c.save(); c.beginPath(); c.rect(0, y, W, H - y); c.clip(); c.globalCompositeOperation = 'lighter';
      const warm = c.createRadialGradient(gx, gy, G.w * 0.3, gx, gy, rr); warm.addColorStop(0, `rgba(255,150,72,${0.2 + p * 0.16})`); warm.addColorStop(1, 'rgba(255,150,72,0)'); c.fillStyle = warm; c.fillRect(0, y, W, H - y); c.restore();
      const edge = c.createLinearGradient(0, y, 0, y + 20); edge.addColorStop(0, 'rgba(24,14,10,.5)'); edge.addColorStop(1, 'rgba(24,14,10,0)'); c.fillStyle = edge; c.fillRect(0, y, W, 20);
      for (const s of seats) this.dish(c, s.x, y + 18, 34, 0.34);
      // 爐子落在桌上的影子
      c.save(); c.shadowColor = 'rgba(16,8,4,.75)'; c.shadowBlur = 22 * this.dpr * this.L.s; c.shadowOffsetY = 9 * this.dpr * this.L.s; c.fillStyle = '#1a1412'; c.beginPath(); c.roundRect(G.x + 2, G.y + 2, G.w - 4, G.h - 4, 13); c.fill(); c.restore();
    }

    // 白瓷盤；flat 是上下壓扁的比例
    dish(c, x, y, r, flat) {
      const q = this.dpr * this.L.s;
      c.save(); c.translate(x, y); c.scale(1, flat);
      c.save(); c.shadowColor = 'rgba(20,10,6,.6)'; c.shadowBlur = 9 * q; c.shadowOffsetY = 4 * q; c.fillStyle = '#e9e2d6'; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.restore();
      const g = c.createLinearGradient(-r * 0.6, -r, r * 0.6, r); g.addColorStop(0, '#fffdf8'); g.addColorStop(0.55, '#ece5d9'); g.addColorStop(1, '#cfc5b6');
      c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill();
      const w = c.createLinearGradient(-r * 0.5, -r * 0.8, r * 0.5, r * 0.8); w.addColorStop(0, '#cdc3b4'); w.addColorStop(0.35, '#e8e1d5'); w.addColorStop(1, '#faf6ee');
      c.fillStyle = w; c.beginPath(); c.arc(0, 0, r * 0.77, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 0.9; c.beginPath(); c.arc(0, 0, r - 0.8, Math.PI * 0.95, Math.PI * 1.65); c.stroke();
      c.restore();
    }

    // 爐框與烤網不會變，合成一張蓋在炭火上
    makeLid() {
      const { x, y, w, h, fr } = this.L.grill, q = this.dpr * this.L.s, m = 4, k = document.createElement('canvas'), ko = BBQ.photo.get('konro'), gr = BBQ.photo.get('grate');
      k.width = Math.ceil((w + m * 2) * q); k.height = Math.ceil((h + m * 2) * q);
      const c = k.getContext('2d'); c.imageSmoothingQuality = 'high'; c.scale(q, q); c.translate(m, m);
      if (ko) {
        const a = 56, b = 28 * fr / 18, X = [0, a, ko.width - a, ko.width], Y = [0, a, ko.height - a, ko.height], U = [0, b, w - b, w], V = [0, b, h - b, h];
        for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if (i !== 1 || j !== 1) c.drawImage(ko, X[i], Y[j], X[i + 1] - X[i], Y[j + 1] - Y[j], U[i], V[j], U[i + 1] - U[i] + 0.4, V[j + 1] - V[j] + 0.4);
      } else { c.strokeStyle = '#c9b08c'; c.lineWidth = fr; c.beginPath(); c.roundRect(fr / 2, fr / 2, w - fr, h - fr, 10); c.stroke(); }
      if (gr) { const u = (w - fr * 2) / 350, v = (h - fr * 2) / 262; c.drawImage(gr, fr - 3 * u, fr - 3 * v, 356 * u, 268 * v); }
      return { k, x: x - m, y: y - m, w: k.width / q, h: k.height / q };
    }

    drawGrill(c, fire) {
      const { x, y, w, h, fr } = this.L.grill, X = x + fr - 1, Y = y + fr - 1, w2 = w - fr * 2 + 2, h2 = h - fr * 2 + 2, t = this.t, P = BBQ.photo;
      c.fillStyle = '#1b1614'; c.fillRect(X, Y, w2, h2);
      const lay = (n, a) => { const im = P.get(n); if (im && a > 0.01) { c.globalAlpha = Math.min(1, a); c.drawImage(im, X, Y, w2, h2); } };
      const hot = clamp((fire - 0.18) / 0.82, 0, 1), calm = this.calm ? 0 : 1;
      lay('coal-0', 1); lay('coal-1', hot);
      lay('coal-2', hot * (0.5 + 0.5 * Math.sin(t * 0.9) * calm));
      lay('coal-3', clamp((fire - 0.95) / 0.35, 0, 1) * (0.75 + 0.25 * Math.sin(t * 5) * calm));
      c.globalAlpha = 1; c.save(); c.beginPath(); c.rect(X, y - 14, w2, h2 + 14 + fr); c.clip(); c.globalCompositeOperation = 'lighter';
      // 炭火忽明忽暗
      for (let i = 0; i < 3; i++) {
        const gx = X + w2 * (0.5 + 0.33 * Math.sin(t * 0.31 + i * 2.1)), gy = Y + h2 * (0.5 + 0.3 * Math.cos(t * 0.27 + i * 1.7)), r = w2 * 0.3, a = hot * (0.1 + 0.07 * Math.sin(t * (1.9 + i * 0.6) + i) * calm);
        const g = c.createRadialGradient(gx, gy, 4, gx, gy, r); g.addColorStop(0, `rgba(255,120,40,${a})`); g.addColorStop(1, 'rgba(255,120,40,0)'); c.fillStyle = g; c.fillRect(gx - r, gy - r, r * 2, r * 2);
      }
      const over = clamp((fire - 1.02) / 0.25, 0, 1);
      if (over > 0) for (let i = 0; i < 9; i++) this.flame(c, X + w2 * ((i + 0.5) / 9), Y + h2 * (0.42 + 0.55 * ((i * 37 % 10) / 10)), over * (0.75 + 0.3 * Math.sin(t * 6 + i * 2)), i);
      for (const p of this.parts) if (p.type === 'flare' && p.t > 0) this.flame(c, p.x, p.y, Math.sin(p.t / p.life * Math.PI) * p.r, p.seed);
      c.restore();
      if (!this.lid) this.lid = this.makeLid();
      c.drawImage(this.lid.k, this.lid.x, this.lid.y, this.lid.w, this.lid.h);
    }

    // 火苗，(x, y) 是根部
    flame(c, x, y, k, seed) {
      const im = BBQ.photo.get('flame'); if (!im || k <= 0.02) return;
      const i = Math.floor((this.calm ? 0 : this.t * 13) + seed * 3) % 8, h = 58 * k, w = 36 * Math.sqrt(k);
      c.globalAlpha = Math.min(1, k * 1.2); c.drawImage(im, i * 90, 0, 90, 140, x - w / 2, y - h, w, h); c.globalAlpha = 1;
    }

    drawTray(c, p) {
      const { x, y, w, h } = this.L.tray, q = this.dpr * this.L.s;
      c.save(); c.shadowColor = 'rgba(16,8,4,.6)'; c.shadowBlur = 12 * q; c.shadowOffsetY = 5 * q; c.fillStyle = '#4b3324'; c.beginPath(); c.roundRect(x, y, w, h, 14); c.fill(); c.restore();
      c.save(); c.beginPath(); c.roundRect(x, y, w, h, 14); c.clip(); this.wood(c, x, y, w, h, 0.8);
      c.globalCompositeOperation = 'multiply'; c.fillStyle = css(mix('#c79a7c', '#80667a', p)); c.fillRect(x, y, w, h); c.restore();
      c.strokeStyle = 'rgba(30,17,11,.75)'; c.lineWidth = 6; c.beginPath(); c.roundRect(x + 3, y + 3, w - 6, h - 6, 12); c.stroke();
      c.strokeStyle = 'rgba(255,214,170,.28)'; c.lineWidth = 1.2; c.beginPath(); c.roundRect(x + 1, y + 1, w - 2, h - 2, 14); c.stroke();
      for (const d of this.L.plates) this.dish(c, d.x, d.y, d.r, 1);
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
      c.save(); c.beginPath(); c.rect(0, 0, L.W, L.table + 1); c.clip();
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
      if (!o.held) { const w = 45 * k * (1 + jump / 120), h = 31 * k * (1 + jump / 120); c.globalAlpha = 1 - jump / 48; c.drawImage(this.shade(), 2 * k - w, 7 * k - h, w * 2, h * 2); c.globalAlpha = 1; }
      c.translate(0, -jump);
      c.rotate(((it.id * 37) % 13 - 6) / 60);
      c.scale(k, k * Math.max(0.12, Math.abs(turn)));
      this.food(c, it.type, it.d[side], { sauce: it.sauce, side, porkD: it.porkD, under: it.flip > 0 ? 0 : it.d[1 - side] });
      c.restore();
    }
    shade() {
      return this.sprite('shade', 220, -32, -32, 64, 64, (x) => { const g = x.createRadialGradient(0, 0, 3, 0, 0, 32); g.addColorStop(0, 'rgba(10,5,3,.8)'); g.addColorStop(0.55, 'rgba(10,5,3,.5)'); g.addColorStop(1, 'rgba(10,5,3,0)'); x.fillStyle = g; x.fillRect(-32, -32, 64, 64); });
    }

    drawItems(c) {
      const L = this.L, G = this.game, held = [...this.drags.values()];
      for (const h of held) if (h.slot != null && h.kind === 'item') { const s = L.slots[h.slot]; c.fillStyle = 'rgba(255,246,226,.3)'; c.beginPath(); c.roundRect(s.x - L.grill.cw / 2 + 4, s.y - L.grill.rh / 2 + 3, L.grill.cw - 8, L.grill.rh - 6, 16); c.fill(); }
      G.slots.forEach((it, i) => {
        if (!it || G.held.has(it)) return;
        const s = L.slots[i];
        this.drawItem(c, it, s.x, s.y - 4, L.fk);
      });
    }

    // ---- 工具 ----
    drop(c, blur, y) { const q = this.dpr * this.L.s; c.shadowColor = 'rgba(16,8,4,.6)'; c.shadowBlur = blur * q; c.shadowOffsetY = y * q; }
    drawJar(c, x, y, r, active, noBrush) {
      const k = r / 34, lin = (a, b, ...s) => { const g = c.createLinearGradient(a, 0, b, 0); s.forEach(([o, v]) => g.addColorStop(o, v)); return g; };
      c.save(); c.translate(x, y); c.scale(k, k);
      if (active) { const g = c.createRadialGradient(0, 4, 14, 0, 4, 42); g.addColorStop(0, 'rgba(255,226,170,.75)'); g.addColorStop(1, 'rgba(255,226,170,0)'); c.fillStyle = g; c.fillRect(-42, -38, 84, 84); }
      // 陶罐
      c.save(); this.drop(c, 9, 4); c.fillStyle = '#d8cbb6'; c.beginPath(); c.moveTo(-21, -10); c.bezierCurveTo(-27, 4, -25, 22, -16, 27); c.quadraticCurveTo(0, 31, 16, 27); c.bezierCurveTo(25, 22, 27, 4, 21, -10); c.closePath(); c.fill(); c.restore();
      c.fillStyle = lin(-25, 25, [0, '#a99a84'], [0.22, '#f6eedf'], [0.5, '#ded1bc'], [1, '#8d7d69']); c.beginPath(); c.moveTo(-21, -10); c.bezierCurveTo(-27, 4, -25, 22, -16, 27); c.quadraticCurveTo(0, 31, 16, 27); c.bezierCurveTo(25, 22, 27, 4, 21, -10); c.closePath(); c.fill();
      c.fillStyle = '#5a2614'; c.beginPath(); c.moveTo(9, -8); c.quadraticCurveTo(15, -8, 15.5, -4); c.lineTo(15, 9); c.quadraticCurveTo(13, 13, 11, 9); c.lineTo(10, 0); c.closePath(); c.fill();
      c.fillStyle = lin(-22, 22, [0, '#c9bba4'], [0.3, '#fffaf0'], [1, '#a89880']); c.beginPath(); c.ellipse(0, -11, 22, 9, 0, 0, TAU); c.fill();
      const g = c.createLinearGradient(-10, -18, 10, -3); g.addColorStop(0, '#2c0f07'); g.addColorStop(0.6, '#6d2c14'); g.addColorStop(1, '#9a4a24'); c.fillStyle = g; c.beginPath(); c.ellipse(0, -10.5, 18, 6.6, 0, 0, TAU); c.fill();
      c.fillStyle = 'rgba(255,226,190,.55)'; c.beginPath(); c.ellipse(-7, -12.4, 6, 1.3, -0.12, 0, TAU); c.fill();
      if (!noBrush) { c.save(); c.beginPath(); c.rect(-40, -70, 90, 60); c.clip(); c.translate(3, -13); c.rotate(0.45); this.drawBrush(c, 0, 0, 0.8); c.restore(); }
      c.restore();
    }
    drawBrush(c, x, y, k) {
      c.save(); c.translate(x, y); c.scale(k, k);
      const lin = (w, ...s) => { const g = c.createLinearGradient(-w, 0, w, 0); s.forEach((v, i) => g.addColorStop(i / (s.length - 1), v)); return g; };
      c.fillStyle = lin(4, '#8a5a36', '#dcae7c', '#a8743f', '#6f4526'); c.beginPath(); c.roundRect(-4, -52, 8, 38, 4); c.fill();
      c.fillStyle = lin(7.5, '#6d6a68', '#f2efec', '#a5a09c', '#5d5957'); c.fillRect(-7.5, -17, 15, 8); c.fillStyle = 'rgba(30,24,20,.35)'; c.fillRect(-7.5, -14, 15, 0.8); c.fillRect(-7.5, -11.4, 15, 0.8);
      c.fillStyle = lin(9, '#6f3318', '#a65a30', '#5a2411'); c.beginPath(); c.moveTo(-8, -9); c.lineTo(8, -9); c.quadraticCurveTo(10, 5, 5, 11); c.quadraticCurveTo(0, 8, -5, 11); c.quadraticCurveTo(-10, 5, -8, -9); c.fill();
      c.strokeStyle = 'rgba(40,14,6,.5)'; c.lineWidth = 0.7; c.beginPath(); for (let i = -3; i <= 3; i++) { c.moveTo(i * 2.2, -8); c.lineTo(i * 2, 8); } c.stroke();
      c.restore();
    }
    drawFan(c, x, y, r, swing, call) {
      const k = r / 34;
      c.save(); c.translate(x, y + 18 * k); c.rotate(Math.sin(swing * 15) * swing * 0.55 + (call ? Math.sin(this.t * 7) * 0.13 : 0)); c.scale(k, k);
      const h = c.createLinearGradient(-4, 0, 4, 0); h.addColorStop(0, '#8b6237'); h.addColorStop(0.4, '#dcb27a'); h.addColorStop(1, '#7a5229');
      c.save(); this.drop(c, 9, 5); c.fillStyle = h; c.beginPath(); c.roundRect(-3.5, 0, 7, 21, 3.5); c.fill(); c.fillStyle = '#e8d6b4'; c.beginPath(); c.ellipse(0, -20, 27, 24, 0, 0, TAU); c.fill(); c.restore();
      const g = c.createLinearGradient(-20, -40, 20, 2); g.addColorStop(0, '#fbf3e0'); g.addColorStop(0.55, '#ecdcbc'); g.addColorStop(1, '#c9b187'); c.fillStyle = g; c.beginPath(); c.ellipse(0, -20, 27, 24, 0, 0, TAU); c.fill();
      c.save(); c.clip();
      c.fillStyle = 'rgba(196,104,78,.8)'; c.beginPath(); c.arc(0, -22, 9.5, 0, TAU); c.fill();
      // 竹骨
      for (let a = -1.15; a <= 1.16; a += 0.23) { const ex = Math.sin(a) * 40, ey = 3 - Math.cos(a) * 52; c.strokeStyle = 'rgba(120,84,44,.42)'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(0, 3); c.lineTo(ex, ey); c.stroke(); c.strokeStyle = 'rgba(255,252,240,.5)'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(-0.9, 3); c.lineTo(ex - 0.9, ey); c.stroke(); }
      c.restore();
      c.strokeStyle = '#9a713f'; c.lineWidth = 2; c.beginPath(); c.ellipse(0, -20, 27, 24, 0, 0, TAU); c.stroke(); c.strokeStyle = 'rgba(255,236,200,.6)'; c.lineWidth = 0.7; c.beginPath(); c.ellipse(0, -20, 27.4, 24.4, 0, Math.PI * 0.95, Math.PI * 1.7); c.stroke();
      c.fillStyle = h; c.beginPath(); c.roundRect(-3.5, 0, 7, 21, 3.5); c.fill();
      c.restore();
    }
    drawBin(c, x, y, r, open) {
      const k = r / 34 * (open ? 1.12 : 1);
      c.save(); c.translate(x, y); c.scale(k, k);
      const body = () => { c.beginPath(); c.moveTo(-24, -12); c.lineTo(24, -12); c.lineTo(18, 22); c.quadraticCurveTo(0, 29, -18, 22); c.closePath(); };
      c.save(); this.drop(c, 9, 4); c.fillStyle = '#7d8488'; body(); c.fill(); c.restore();
      const g = c.createLinearGradient(-24, 0, 24, 0); for (const [o, v] of [[0, '#5d6468'], [0.14, '#aab2b6'], [0.26, '#f0f3f4'], [0.4, '#a3abaf'], [0.66, '#7c8489'], [0.86, '#b4bbbf'], [1, '#4d5458']]) g.addColorStop(o, v);
      c.fillStyle = g; body(); c.fill();
      for (const [dy, w] of [[4, 21.4], [16, 19.2]]) { c.strokeStyle = 'rgba(40,46,50,.5)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-w, dy); c.quadraticCurveTo(0, dy + 6.5, w, dy); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(-w, dy + 1.3); c.quadraticCurveTo(0, dy + 7.8, w, dy + 1.3); c.stroke(); }
      const d = c.createLinearGradient(0, -20, 0, -4); d.addColorStop(0, '#0f0d0c'); d.addColorStop(1, '#4b4745'); c.fillStyle = d; c.beginPath(); c.ellipse(0, -12, 24, 7.5, 0, 0, TAU); c.fill(); c.strokeStyle = '#cfd5d8'; c.lineWidth = 2; c.stroke();
      c.strokeStyle = '#3f4549'; c.lineWidth = 2.6; c.beginPath(); c.ellipse(0, -11, 24.5, 17, 0, Math.PI * 0.04, Math.PI * 0.96); c.stroke(); c.strokeStyle = '#dfe4e6'; c.lineWidth = 1.2; c.beginPath(); c.ellipse(-0.3, -11.4, 24.5, 17, 0, Math.PI * 0.04, Math.PI * 0.96); c.stroke();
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
        const soot = d > BBQ.BURNT || it.d[1 - it.down] > BBQ.BURNT, k = Math.random;
        if (k() < dt * rate * (soot ? 4 : 0.7 + Math.min(d, 1.4) * 2)) this.emit({ type: soot ? 'soot' : 'puff', x: s.x + (k() - 0.5) * 34, y: s.y - 8, vx: 4 + k() * 6, vy: -28 - k() * 18, r: 10 + k() * 9, life: 2.1, seed: Math.floor(k() * 5), a: k() * 6, w: (k() - 0.5) * 1.1 });
        if (FAT[it.type] && d > 0.4 && k() < dt * rate * G.fire * 0.35 * FAT[it.type]) this.emit({ type: 'flare', x: s.x + (k() - 0.5) * 48, y: s.y + 20 + k() * 8, r: 0.5 + k() * 0.4, life: 0.5, seed: Math.floor(k() * 8) });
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
        if (p.type === 'flare') continue;
        if (p.type === 'puff' || p.type === 'soot') { const im = p.type === 'soot' ? this.soot : this.puff, r = p.r * (1.1 + u * 2.3); if (!im) continue; c.save(); c.globalAlpha = Math.sin(Math.sqrt(u) * Math.PI) * (p.type === 'soot' ? 0.75 : 0.42); c.translate(p.x, p.y); c.rotate((p.a || 0) + (p.w || 0) * p.t); c.drawImage(im, (p.seed || 0) * 128, 0, 128, 128, -r, -r, r * 2, r * 2); c.restore(); }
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
      this.drawGuests(c); this.drawGrill(c, this.shownFire); this.drawBubbles(c);
      this.drawItems(c);
      if (!this.demo) this.drawTools(c);
      this.drawPuffs(c);
      this.drawPops(c);
      this.drawDrags(c);
      if (hint) this.drawHint(c, hint);
    }
  }

  Object.assign(BBQ, { Scene, layout, moonPath, UI_FONT: FONT });
})(typeof window !== 'undefined' ? window : globalThis);
