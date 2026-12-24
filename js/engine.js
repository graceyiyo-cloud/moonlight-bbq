// 遊戲規則：不碰畫面，只管火候、翻面、點餐與計分
(function (root) {
  const BBQ = root.BBQ;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const COLS = 4, ROWS = 3;

  // 熟度：1 是剛好。GOOD 區間內分數最高，EDGE 之外不能吃
  const RAW = 0.6, GOOD = [0.85, 1.22], BURNT = 1.58;
  const quality = (d) => d < RAW ? 'raw' : d > BURNT ? 'burnt' : d >= GOOD[0] && d <= GOOD[1] ? 'good' : 'ok';
  const slotHeat = (i) => {
    const c = i % COLS, r = Math.floor(i / COLS);
    return 1.1 - (c === 0 || c === COLS - 1 ? 0.24 : 0) - (r === 1 ? 0 : 0.08);
  };

  let uid = 1;

  class Game {
    constructor(cfg, rng) {
      this.cfg = cfg;
      this.rng = rng || Math.random;
      this.slots = Array(COLS * ROWS).fill(null);
      this.held = new Set();
      this.seats = [null, null, null];
      this.fire = 1;
      this.time = 0;
      this.score = 0;
      this.combo = 0;
      this.bestCombo = 0;
      this.perfect = 0;
      this.happy = 0;
      this.lost = 0;
      this.trashed = 0;
      this.served = {};
      this.resolved = 0;
      this.arrived = 0;
      this.wait = 0.6;
      this.over = false;
      this.events = [];
      this.lastKind = null;
      this.queue = cfg.mode === 'night' ? this.plan() : null;
      this.max = this.queue ? this.queue.reduce((s, g) => s + g.order.length * 3, 0) : 0;
    }

    emit(type, data) { this.events.push(Object.assign({ type }, data)); }
    pick(a) { return a[Math.floor(this.rng() * a.length)]; }

    // ---- 客人 ----
    orderItem(type) {
      const F = BBQ.FOODS;
      const saucy = type === 'sandwich' || F[type].sauce;
      return { type, sauce: !!(saucy && this.cfg.sauce && this.rng() < this.cfg.sauce), done: false, q: 0 };
    }

    makeGuest(kind, i) {
      const c = this.cfg;
      const ramp = c.mode === 'night' ? 1 : clamp(0.5 + i / 12, 0, 1);
      const [lo, hi] = c.items;
      const n = clamp(lo + Math.floor(this.rng() * (hi - lo + 1) * ramp), lo, hi);
      const order = [];
      for (let k = 0; k < n; k++) {
        let t = this.pick(c.foods);
        const fav = BBQ.GUESTS[kind].fav;
        if (c.foods.includes(fav) && this.rng() < 0.3) t = fav;
        if (c.sandwich && this.rng() < c.sandwich && !order.some((o) => o.type === 'sandwich')) t = 'sandwich';
        order.push(this.orderItem(t));
      }
      const extra = (n - 1) * 9 + order.filter((o) => o.type === 'sandwich').length * 8;
      const p = c.patience === Infinity ? Infinity : c.patience + extra;
      return { id: uid++, kind, order, patience: p, maxPatience: p, state: 'arriving', t: 0, chew: 0, shake: 0 };
    }

    nextKind() {
      const seated = this.seats.filter(Boolean).map((g) => g.kind);
      const pool = this.cfg.kinds.filter((k) => !seated.includes(k) && k !== this.lastKind);
      const k = this.pick(pool.length ? pool : this.cfg.kinds);
      this.lastKind = k;
      return k;
    }

    plan() {
      const c = this.cfg, q = [];
      // 連續三位不重複；前一位坐太久而撞到同種時，入座前再換（見 spawn）
      for (let i = 0; i < c.guests; i++) {
        const recent = q.slice(-2).map((g) => g.kind);
        const pool = c.kinds.filter((k) => !recent.includes(k));
        let kind = this.pick(pool.length ? pool : c.kinds.filter((k) => k !== recent[recent.length - 1]));
        if (c.vip && i === c.guests - 1) kind = c.vip;
        q.push(this.makeGuest(kind, i));
      }
      // 當晚的新食材一定在前兩位客人出現
      if (c.isNew && BBQ.FOODS[c.isNew]) {
        q[0].order[0] = this.orderItem(c.isNew);
      } else if (c.isNew === 'sauce') {
        q[0].order = [{ type: 'pork', sauce: true, done: false, q: 0 }];
      }
      if (c.isNew === 'pork') q.forEach((g, i) => { g.order[0].type = i % 2 ? 'pepper' : 'pork'; });
      if (c.vip) {
        const v = q[q.length - 1];
        v.order = [this.orderItem('marsh'), this.orderItem('sandwich'), this.orderItem('corn')];
      }
      return q;
    }

    spawn() {
      const free = this.seats.map((s, i) => s ? -1 : i).filter((i) => i >= 0);
      if (!free.length) return;
      let g;
      if (this.queue) {
        if (this.arrived >= this.queue.length) return;
        g = this.queue[this.arrived];
        const seated = this.seats.filter(Boolean).map((x) => x.kind);
        if (seated.includes(g.kind)) g.kind = this.pick(this.cfg.kinds.filter((k) => !seated.includes(k)));
      } else {
        g = this.makeGuest(this.nextKind(), this.arrived);
        if (this.cfg.mode === 'endless') {
          const k = Math.max(0.55, 1 - this.arrived * 0.014);
          g.patience *= k; g.maxPatience *= k;
        }
      }
      // 第一位坐中間，之後補空位
      const seat = this.arrived === 0 ? 1 : this.pick(free);
      this.seats[free.includes(seat) ? seat : free[0]] = g;
      this.arrived++;
      this.emit('arrive', { guest: g });
    }

    // 0～1，月亮走到哪裡
    get progress() {
      if (!this.queue) return (this.time % 240) / 240;
      let p = this.resolved;
      for (const g of this.seats) if (g && (g.state === 'waiting' || g.state === 'arriving')) p += 0.7 * g.order.filter((o) => o.done).length / g.order.length;
      return clamp(p / this.queue.length, 0, 1);
    }

    get stars() {
      const r = this.max ? this.score / this.max : 0;
      return BBQ.STAR.filter((s) => r >= s).length;
    }

    // ---- 烤網 ----
    make(type) { return { id: uid++, type, d: [0, 0], down: 0, sauce: 0, slot: -1, flip: 0, hop: 0, age: 0 }; }

    freeSlot() {
      const order = [5, 6, 1, 2, 9, 10, 4, 7, 0, 3, 8, 11];
      return order.find((i) => !this.slots[i]);
    }

    place(type, slot) {
      if (slot == null) slot = this.freeSlot();
      if (slot == null || slot < 0 || this.slots[slot]) return null;
      const it = this.make(type);
      it.slot = slot; it.hop = 1;
      this.slots[slot] = it;
      this.emit('place', { item: it });
      return it;
    }

    lift(it) { this.held.add(it); }

    // 放回烤網；格子有東西就交換，吐司碰到肉就夾起來
    drop(it, slot) {
      this.held.delete(it);
      const from = it.slot;
      if (slot == null || slot === from) { this.emit('drop', { item: it }); return; }
      const other = this.slots[slot];
      if (other && this.canMerge(it, other)) return this.merge(it, other);
      this.slots[from] = other || null;
      if (other) other.slot = from;
      this.slots[slot] = it;
      it.slot = slot;
      this.emit('drop', { item: it });
    }

    remove(it) {
      this.held.delete(it);
      if (this.slots[it.slot] === it) this.slots[it.slot] = null;
    }

    canMerge(a, b) {
      if (!this.cfg.sandwich) return false;
      if ([a.type, b.type].sort().join() !== 'pork,toast') return false;
      return this.hearts(a) > 0 && this.hearts(b) > 0;
    }

    merge(a, b) {
      const toast = a.type === 'toast' ? a : b, pork = a.type === 'pork' ? a : b;
      const it = this.make('sandwich');
      it.q = Math.max(1, Math.round((this.hearts(toast) + this.hearts(pork)) / 2));
      it.d = [toast.d[0], toast.d[1]];
      it.porkD = (pork.d[0] + pork.d[1]) / 2;
      it.sauce = pork.sauce;
      it.slot = b.slot;
      it.hop = 1;
      this.slots[a.slot] = null;
      this.held.delete(a);
      this.slots[b.slot] = it;
      this.emit('merge', { item: it });
      return it;
    }

    flip(it) {
      if (it.flip > 0) return false;
      if (it.type === 'sandwich') { it.hop = 1; return false; }
      it.flip = 1;
      it.down = 1 - it.down;
      this.emit('flip', { item: it });
      return true;
    }

    brush(it, amount) {
      const F = BBQ.FOODS[it.type];
      if (it.type !== 'sandwich' && !F.sauce) return false;
      const was = it.sauce;
      it.sauce = clamp(it.sauce + amount, 0, 1);
      if (was < 0.5 && it.sauce >= 0.5) this.emit('sauced', { item: it });
      return was < 1;
    }

    fan() {
      if (!this.cfg.fire) return;
      this.fire = clamp(this.fire + 0.11, 0, 1.3);
      this.emit('fan');
    }

    trash(it) { this.remove(it); this.trashed++; this.emit('trash', { item: it }); }

    verdict(it) {
      if (it.type === 'sandwich') return 'good';
      const q = it.d.map(quality);
      return q.includes('burnt') ? 'burnt' : q.includes('raw') ? 'raw' : 'good';
    }

    // 0 不能吃、1 還可以、2 好吃、3 剛剛好
    hearts(it) {
      if (it.type === 'sandwich') return it.q;
      if (this.verdict(it) !== 'good') return 0;
      return 1 + it.d.filter((d) => quality(d) === 'good').length;
    }

    serve(it, seat) {
      const g = this.seats[seat];
      if (!g || (g.state !== 'waiting' && g.state !== 'arriving')) return 'none';
      const wants = g.order.filter((o) => !o.done && o.type === it.type);
      const no = (why) => { g.shake = 1; this.emit('refuse', { guest: g, seat, why, item: it }); return why; };
      if (!wants.length) return no('wrong');
      const v = this.verdict(it);
      if (v !== 'good') return no(v);
      const sauced = it.sauce >= 0.5;
      const o = wants.find((w) => w.sauce === sauced) || wants[0];
      if (o.sauce && !sauced) return no('sauce');
      let h = this.hearts(it);
      if (!o.sauce && sauced) h = Math.max(1, h - 1);
      o.done = true;
      o.q = h;
      g.chew = 1.6;
      let bonus = 0;
      if (h === 3) {
        this.combo++; this.perfect++;
        this.bestCombo = Math.max(this.bestCombo, this.combo);
        if (this.combo >= 3) bonus = 1;
      } else this.combo = 0;
      this.score += h + bonus;
      if (g.patience !== Infinity) g.patience = Math.min(g.maxPatience, g.patience + 9);
      this.remove(it);
      this.emit('serve', { guest: g, seat, hearts: h, bonus, combo: this.combo, item: it });
      if (g.order.every((x) => x.done)) {
        g.state = 'happy'; g.t = 0;
        this.happy++;
        this.served[g.kind] = (this.served[g.kind] || 0) + 1;
        this.emit('full', { guest: g, seat });
      }
      return 'served';
    }

    // ---- 時間 ----
    update(dt) {
      if (this.over) return;
      const c = this.cfg;
      this.time += dt;
      if (c.fire) this.fire = Math.max(0.3, this.fire - dt * (0.011 + Math.max(0, this.fire - 1) * 0.05));

      for (const it of this.slots) {
        if (!it) continue;
        it.age += dt;
        it.flip = Math.max(0, it.flip - dt / 0.38);
        it.hop = Math.max(0, it.hop - dt / 0.3);
        if (this.held.has(it) || it.flip > 0.15 || it.type === 'sandwich') continue;
        const d = it.d[it.down];
        let r = slotHeat(it.slot) * this.fire / BBQ.FOODS[it.type].time;
        if (d > GOOD[0]) r *= 0.5;            // 熟了以後慢一點，留時間反應
        if (it.sauce > 0.5) r *= 1.12;        // 醬裡有糖，比較快焦
        if (c.mode === 'slow') r *= d > GOOD[0] ? 0.5 : 0.85;
        const was = quality(d);
        it.d[it.down] = Math.min(2, d + r * dt);
        const now = quality(it.d[it.down]);
        if (now !== was) this.emit('cook', { item: it, state: now });
      }

      const calm = c.teach && c.teach.includes('serve') && !Object.keys(this.served).length;
      this.seats.forEach((g, i) => {
        if (!g) return;
        g.t += dt;
        g.chew = Math.max(0, g.chew - dt);
        g.shake = Math.max(0, g.shake - dt / 0.5);
        if (g.state === 'arriving' && g.t > 0.6) { g.state = 'waiting'; g.t = 0; }
        if (g.state === 'waiting' && !calm) {
          g.patience -= dt;
          if (g.patience <= 0) {
            g.state = 'sad'; g.t = 0;
            this.lost++; this.combo = 0;
            this.emit('leave', { guest: g, seat: i });
          }
        }
        if ((g.state === 'happy' && g.t > 2) || (g.state === 'sad' && g.t > 1.6)) {
          this.seats[i] = null;
          this.resolved++;
          this.wait = Math.min(this.wait, 1.6);
        }
      });

      this.wait -= dt;
      const busy = this.seats.filter(Boolean).length;
      if (this.wait <= 0 && busy < 3) {
        this.spawn();
        const speed = c.mode === 'endless' ? Math.max(0.5, 1 - this.arrived * 0.02) : 1;
        this.wait = (calm ? 9 : c.gap) * speed;
      }

      if (this.queue && this.resolved >= this.queue.length) this.finish();
      if (c.mode === 'endless' && this.lost >= 3 && !this.seats.some((g) => g && g.state === 'sad')) this.finish();
    }

    finish() { if (!this.over) { this.over = true; this.emit('over'); } }
  }

  // 自動烤肉：首頁的示範畫面用，也拿來測難度
  // skill：反應間隔（秒），越小越熟練
  class Bot {
    constructor(game, skill) { this.g = game; this.gap = skill; this.t = 0; }
    update(dt) {
      this.t -= dt;
      if (this.t > 0) return null;
      const act = this.step();
      this.t = act ? this.gap * (0.7 + this.g.rng() * 0.6) : 0.1;
      return act;
    }
    // 等到兩面都剛好再起鍋，快過頭了就先救起來
    ready(i) { const h = this.g.hearts(i); return h === 3 || (h > 0 && i.d[i.down] > 1.1); }
    step() {
      const g = this.g, items = g.slots.filter(Boolean);
      if (g.cfg.fire && g.fire < 0.78) { g.fan(); return 'fan'; }
      const bad = items.find((i) => g.verdict(i) === 'burnt');
      if (bad) { g.trash(bad); return 'trash'; }
      const need = [];
      g.seats.forEach((s, seat) => {
        if (s && (s.state === 'waiting' || s.state === 'arriving')) s.order.forEach((o) => { if (!o.done) need.push({ o, seat, p: s.patience }); });
      });
      need.sort((a, b) => a.p - b.p);
      for (const n of need) {
        const it = items.find((i) => i.type === n.o.type && this.ready(i) && (!n.o.sauce || i.sauce >= 0.5));
        if (it) { g.serve(it, n.seat); return 'serve'; }
      }
      const wantSand = need.some((n) => n.o.type === 'sandwich');
      if (wantSand) {
        const a = items.find((i) => i.type === 'pork' && this.ready(i)), b = items.find((i) => i.type === 'toast' && this.ready(i));
        if (a && b) { g.lift(a); g.drop(a, b.slot); return 'merge'; }
      }
      const flip = items.find((i) => i.flip <= 0 && i.type !== 'sandwich' && i.d[i.down] >= 0.92 && i.d[1 - i.down] < 0.85);
      if (flip) { g.flip(flip); return 'flip'; }
      for (const n of need.filter((x) => x.o.sauce)) {
        const type = n.o.type === 'sandwich' ? 'pork' : n.o.type;
        const have = items.filter((i) => i.type === type || i.type === n.o.type);
        const it = have.find((i) => i.sauce < 0.5);
        if (it && !have.some((i) => i.sauce >= 0.5)) { g.brush(it, 1); return 'sauce'; }
      }
      const stock = {};
      items.forEach((i) => { stock[i.type] = (stock[i.type] || 0) + 1; });
      for (const n of need) {
        const parts = n.o.type === 'sandwich' && !stock.sandwich ? ['pork', 'toast'] : [n.o.type];
        for (const p of parts) {
          if (stock[p]) { stock[p]--; continue; }
          if (p !== 'sandwich' && g.place(p)) return 'place';
        }
      }
      return null;
    }
  }

  Object.assign(BBQ, { Game, Bot, COLS, ROWS, RAW, GOOD, BURNT, quality, slotHeat, clamp });
})(typeof window !== 'undefined' ? window : globalThis);
