// 操作、介面與流程
(function () {
  const BBQ = window.BBQ, $ = (id) => document.getElementById(id);
  const A = BBQ.audio, clamp = BBQ.clamp;

  // Lucide 圖示
  const IC = {
    pause: '<rect x="14" y="3" width="5" height="18" rx="1"/><rect x="5" y="3" width="5" height="18" rx="1"/>',
    heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
    settings: '<path d="M14 17H5"/><path d="M19 7h-9"/><circle cx="17" cy="17" r="3"/><circle cx="7" cy="7" r="3"/>',
    book: '<path d="M12 7v14"/><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/>',
    back: '<path d="m15 18-6-6 6-6"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    star: '<path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z"/>',
    sound: '<path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z"/><path d="M16 9a5 5 0 0 1 0 6"/><path d="M19.364 18.364a9 9 0 0 0 0-12.728"/>',
    music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
    buzz: '<path d="m2 8 2 2-2 2 2 2-2 2"/><path d="m22 8-2 2 2 2-2 2 2 2"/><rect width="8" height="14" x="8" y="5" rx="1"/>',
  };
  const icon = (n, cls) => `<svg class="i ${cls || ''}" viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;

  // ---- 存檔 ----
  const blank = () => ({ stars: {}, guests: {}, best: 0, taught: {}, set: { sfx: true, music: true, buzz: true } });
  let save = blank();
  try {
    const s = JSON.parse(localStorage.getItem(BBQ.SAVE_KEY));
    if (s && typeof s === 'object') { const b = blank(); for (const k in b) save[k] = typeof b[k] === 'object' ? Object.assign(b[k], s[k]) : s[k] || b[k]; }
  } catch (e) { /* 沒有存檔就從頭開始 */ }
  const store = () => { try { localStorage.setItem(BBQ.SAVE_KEY, JSON.stringify(save)); } catch (e) { /* 無痕模式存不了，照玩 */ } };
  A.set(save.set);
  const buzz = (p) => { if (save.set.buzz && navigator.vibrate) try { navigator.vibrate(p); } catch (e) { /* 不支援 */ } };

  const NIGHT = (d) => BBQ.NIGHTS.find((n) => n.day === d);
  const unlocked = (d) => d === BBQ.NIGHTS[0].day || (save.stars[d - 1] || 0) >= 1;

  // ---- 場次 ----
  const scene = new BBQ.Scene($('stage'));
  let game, bot = null, live = null, view = null, last = 0, wantBrush = false;
  const ALL = Object.keys(BBQ.GUESTS);
  const known = () => ALL.filter((k) => k !== 'rabbit' || save.guests.rabbit);   // 十五那晚見過玉兔，之後才會常來

  function config(mode, day) {
    if (mode === 'night') return Object.assign({ mode }, NIGHT(day));
    const pool = ['sausage', 'mushroom', 'corn', 'shrimp', 'jiaobai', 'wing', 'marsh', 'pepper'].sort(() => Math.random() - 0.5).slice(0, 4);
    const base = { foods: ['pork', 'toast', ...pool], items: [1, 3], sauce: 0.35, sandwich: 0.15, kinds: known() };
    return Object.assign(base, mode === 'slow' ? { mode, patience: Infinity, gap: 6, fire: false } : { mode, patience: 64, gap: 7, fire: true });
  }

  function demo() {
    live = null;
    game = new BBQ.Game({ mode: 'slow', foods: ['pork', 'corn', 'sausage', 'pepper', 'mushroom', 'wing', 'shrimp'], items: [2, 3], patience: Infinity, gap: 3, sauce: 0.3, kinds: known() });
    bot = new BBQ.Bot(game, 1.1);
    for (let t = 0; t < 13; t += 0.05) { game.update(0.05); bot.update(0.05); }
    game.events.length = 0;
    scene.setGame(game, { demo: true, day: 15 });
    sizes();
  }

  function begin(mode, day) {
    bot = null; wantBrush = false; scene.brushMode = false;
    game = new BBQ.Game(config(mode, day));
    game.wait = 1.5;
    live = { mode, day, game };
    scene.setGame(game, { demo: false, day: mode === 'night' ? day : 15 });
    sizes(); hud();
    const n = mode === 'night' ? NIGHT(day) : null;
    banner(n ? n.name : mode === 'slow' ? '慢慢烤' : '烤通宵', n && !save.stars[day] ? n.isNew : null);
  }

  function sizes() {
    document.documentElement.style.setProperty('--s', scene.L.s);
    document.body.classList.toggle('wide', scene.L.wide);
  }

  // ---- 流程與返回鍵 ----
  // 歷史順序：home → nights → pause → play。暫停墊在遊戲下面，所以按返回一定先暫停，再按一次才離開
  const hash = (s) => s.v === 'home' ? '#/' : s.v === 'play' || s.v === 'pause' || s.v === 'result' ? `#/play/${s.mode === 'night' ? s.day : s.mode}` : `#/${s.v}`;
  const push = (s) => { history.pushState(s, '', hash(s)); show(s); };
  const swap = (s) => { history.replaceState(s, '', hash(s)); show(s); };
  const goBack = () => history.back();

  function play(mode, day, how) {
    const s = { v: 'play', mode, day };
    begin(mode, day);
    if (how === 'swap') swap(s);
    else { if (how !== 'over-pause') history.pushState({ v: 'pause', mode, day }, '', hash(s)); push(s); }
  }

  function show(s) {
    view = s.v;
    const inGame = ['play', 'pause', 'result'].includes(view);
    if (!inGame && (live || !game)) demo();
    if (inGame && !live) return swap({ v: 'home' });
    $('hud').hidden = !(view === 'play' || view === 'pause');
    $('home').hidden = !['home', 'settings', 'guests'].includes(view);
    $('nights').hidden = view !== 'nights';
    if (view !== 'play') { dropAll(); $('banner').hidden = true; }
    if (view === 'nights') moons();
    const sheets = { pause: pauseSheet, result: resultSheet, settings: settingsSheet, guests: guestSheet };
    const open = !!sheets[view];
    $('veil').hidden = !open;
    if (open) { sheets[view](); $('sheet').focus({ preventScroll: true }); $('veil').scrollTop = 0; }
    A.frame(0, false);
  }

  addEventListener('popstate', (e) => {
    const s = e.state && e.state.v ? e.state : { v: 'home' };
    if (s.v === 'pause' && (!live || live.game.over)) return history.back();
    if (s.v === 'play' && (!live || live.game.over)) return swap({ v: 'nights' });
    if (s.v === 'result' && !(live && live.game.over)) return swap({ v: 'nights' });
    show(s);
  });

  function boot() {
    const st = history.state, h = location.hash.replace(/^#\/?/, '');
    demo();
    if (st && st.v) return ['play', 'pause', 'result'].includes(st.v) ? swap({ v: st.mode === 'night' ? 'nights' : 'home' }) : show(st);
    swap({ v: 'home' });
    if (h === 'nights' || /^play\/\d+$/.test(h)) push({ v: 'nights' });
    else if (h === 'guests' || h === 'settings') push({ v: h });
  }

  // ---- 介面 ----
  const moonSvg = (day, dim) => {
    const r = 26, rx = r * Math.cos(clamp((day - 1) / 14, 0, 1) * Math.PI);
    return `<svg viewBox="-31 -31 62 62" aria-hidden="true"><defs><radialGradient id="h${day}"><stop offset=".45" stop-color="#fdeec2" stop-opacity=".55"/><stop offset="1" stop-color="#fdeec2" stop-opacity="0"/></radialGradient></defs><circle class="halo" r="48" fill="url(#h${day})"/><circle r="${r}" fill="#46516a" fill-opacity=".62"/><path d="M0 ${-r}A${r} ${r} 0 0 1 0 ${r}A${Math.abs(rx).toFixed(2)} ${r} 0 0 ${rx > 0 ? 0 : 1} 0 ${-r}" fill="${dim ? '#c9c6cf' : '#fdf0cb'}"/></svg>`;
  };

  function moons() {
    const next = BBQ.NIGHTS.filter((n) => unlocked(n.day)).pop().day;
    $('moons').innerHTML = BBQ.NIGHTS.map((n) => {
      const open = unlocked(n.day), st = save.stars[n.day] || 0;
      return `<button class="moon${n.day === next ? ' now' : ''}" data-day="${n.day}" ${open ? '' : 'disabled'} aria-label="${n.name}，${open ? `${st} 顆星` : '還沒開放'}">${moonSvg(n.day, !open)}<b>${n.name}</b><span class="st">${open ? [1, 2, 3].map((k) => icon('star', k <= st ? 'on' : '')).join('') : ''}</span></button>`;
    }).join('');
  }

  function hud() {
    $('score').innerHTML = `${icon('heart')}<span>${game.score}</span>`;
    const m = $('miss'); m.hidden = game.cfg.mode !== 'endless';
    if (!m.hidden) { const left = Math.max(0, 3 - game.lost); m.innerHTML = [0, 1, 2].map((i) => `<i class="${i < left ? '' : 'off'}"></i>`).join(''); m.setAttribute('aria-label', `還能錯過 ${left} 位客人`); }
  }

  const NEW_NAME = { sauce: '烤肉醬', fan: '扇子' };
  function banner(title, what) {
    const b = $('banner');
    b.innerHTML = `<b>${title}</b>${what ? `<canvas width="230" height="200"></canvas><span>${NEW_NAME[what] || BBQ.FOODS[what].name}</span>` : ''}`;
    if (what) {
      const c = b.querySelector('canvas').getContext('2d'); c.translate(115, 104); c.scale(2.5, 2.5);
      if (what === 'sauce') scene.drawJar(c, 0, 4, 34); else if (what === 'fan') scene.drawFan(c, 0, 4, 34, 0); else BBQ.food(c, what, 1, { porkD: 1 });
    }
    b.hidden = false; b.style.animation = 'none'; void b.offsetWidth; b.style.animation = '';
  }
  $('banner').addEventListener('animationend', () => { $('banner').hidden = true; });

  const sheet = (html, label, big) => { const s = $('sheet'); s.innerHTML = html; s.setAttribute('aria-label', label); s.classList.toggle('big', !!big); };
  const toggles = () => [['sfx', 'sound', '音效'], ['music', 'music', '音樂'], ...(navigator.vibrate ? [['buzz', 'buzz', '震動']] : [])]
    .map(([k, i, n]) => `<button class="sw" role="switch" data-set="${k}" aria-checked="${save.set[k]}">${icon(i)}<span>${n}</span><i></i></button>`).join('');

  function pauseSheet() {
    sheet(`<h2>休息一下</h2><div class="col"><button class="btn main" data-do="resume">繼續烤</button><button class="btn" data-do="again">重新開始</button><button class="btn" data-do="leave">收攤</button></div><div style="margin-top:12px">${toggles()}</div>`, '暫停');
  }

  function resultSheet() {
    const g = live.game, m = live.mode, r = live.result;
    const tally = `<div class="tally"><div><strong>${g.score}</strong>愛心</div><div><strong>${g.perfect}</strong>剛剛好</div><div><strong>${g.happy}${g.queue ? '/' + g.queue.length : ''}</strong>客人</div></div>`;
    if (m === 'night') {
      const n = NIGHT(live.day), more = live.day < 15 && unlocked(live.day + 1);
      sheet(`<div class="result-moon">${moonSvg(live.day)}</div><h2>${live.day === 15 && r.stars ? '月圓了' : n.name}</h2><div class="stars" role="img" aria-label="${r.stars} 顆星">${[1, 2, 3].map((k) => `<svg viewBox="0 0 24 24" class="${k <= r.stars ? 'on' : ''}" style="animation-delay:${k * 0.24}s">${IC.star}</svg>`).join('')}</div>${tally}
        <div class="col">${more ? '<button class="btn main" data-do="next">下一晚</button><button class="btn" data-do="again">再烤一次</button>' : '<button class="btn main" data-do="again">再烤一次</button>'}<button class="btn" data-do="home">回到月曆</button></div>`, '今晚結果');
    } else {
      sheet(`<h2>天亮了</h2><div style="height:16px"></div>${tally}<p class="best">${r.record ? '新紀錄' : `最佳 ${save.best} 顆愛心`}</p><div class="col"><button class="btn main" data-do="again">再烤一次</button><button class="btn" data-do="home">收攤</button></div>`, '通宵結果');
    }
  }

  function settingsSheet() {
    sheet(`<div class="head"><h2>設定</h2><button class="ic" data-do="close" aria-label="關閉">${icon('x')}</button></div><div style="margin-top:8px">${toggles()}</div><div class="col" style="margin-top:6px"><button class="quiet" data-do="wipe">清除遊戲紀錄</button></div>`, '設定');
  }

  function guestSheet() {
    sheet(`<div class="head"><h2>來客簿</h2><button class="ic" data-do="close" aria-label="關閉">${icon('x')}</button></div><div class="book">${ALL.map((k) => {
      const n = save.guests[k] || 0;
      return `<div class="who"><canvas width="240" height="220" style="width:120px;height:110px" data-kind="${k}"></canvas><div>${n ? BBQ.GUESTS[k].name : '？'}</div><div class="n">${n ? `${icon('heart')}${n}<canvas width="68" height="60" style="width:34px;height:30px;margin:0 0 0 6px" data-fav="${BBQ.GUESTS[k].fav}" role="img" aria-label="最愛${BBQ.FOODS[BBQ.GUESTS[k].fav].name}"></canvas>` : ''}</div></div>`;
    }).join('')}</div>`, '來客簿', true);
    $('sheet').querySelectorAll('canvas[data-kind]').forEach((cv) => {
      const c = cv.getContext('2d'), k = cv.dataset.kind;
      c.save(); c.translate(120, 216); c.scale(1.62, 1.62); BBQ.drawGuest(c, k, { mood: save.guests[k] ? 'happy' : 'idle', plain: true }); c.restore();
      if (!save.guests[k]) { c.globalCompositeOperation = 'source-in'; c.fillStyle = '#d5c6b1'; c.fillRect(0, 0, 240, 220); }
    });
    $('sheet').querySelectorAll('canvas[data-fav]').forEach((cv) => { const c = cv.getContext('2d'); c.translate(34, 30); c.scale(0.78, 0.78); BBQ.food(c, cv.dataset.fav, 1, {}); });
  }

  const DO = {
    resume: () => push({ v: 'play', mode: live.mode, day: live.day }),
    again: () => play(live.mode, live.day, view === 'result' ? 'swap' : 'over-pause'),
    next: () => play('night', live.day + 1, 'swap'),
    leave: goBack,
    home: () => history.go(-2),
    close: goBack,
    wipe: (b) => {
      if (!b.classList.contains('sure')) { b.classList.add('sure'); b.textContent = '星星和來客都會清掉，再按一次確定'; return; }
      const set = save.set; save = blank(); save.set = set; store(); b.classList.remove('sure'); b.textContent = '已清除'; b.disabled = true;
    },
  };
  $('sheet').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    A.init(); A.play('tap');
    if (b.dataset.set) { const k = b.dataset.set; save.set[k] = !save.set[k]; b.setAttribute('aria-checked', save.set[k]); store(); A.set(save.set); if (k === 'buzz') buzz(30); }
    else if (DO[b.dataset.do]) DO[b.dataset.do](b);
  });
  $('veil').addEventListener('click', (e) => { if (e.target === $('veil') && ['settings', 'guests'].includes(view)) goBack(); });

  $('pause').innerHTML = icon('pause'); $('guests').innerHTML = icon('book'); $('settings').innerHTML = icon('settings'); $('nights-back').innerHTML = icon('back');
  const tap = (id, fn) => $(id).addEventListener('click', () => { A.init(); A.play('tap'); fn(); });
  tap('pause', goBack);
  tap('start', () => push({ v: 'nights' }));
  tap('slow', () => play('slow'));
  tap('endless', () => play('endless'));
  tap('guests', () => push({ v: 'guests' }));
  tap('settings', () => push({ v: 'settings' }));
  tap('nights-back', goBack);
  $('moons').addEventListener('click', (e) => { const b = e.target.closest('.moon'); if (b && !b.disabled) { A.init(); A.play('tap'); play('night', +b.dataset.day); } });

  // ---- 手勢 ----
  const cv = $('stage');
  const near = (p, o, pad) => o && Math.hypot(p.x - o.x, p.y - o.y) < o.r + (pad || 0);
  function slotAt(x, y) {
    const G = scene.L.grill;
    if (x < G.x - 12 || x > G.x + G.w + 12 || y < G.y - 6 || y > G.y + G.h + 14) return null;
    return clamp(Math.floor((x - G.x - G.fr) / G.cw), 0, 3) + 4 * clamp(Math.floor((y - G.y - G.fr) / G.rh), 0, 2);
  }
  function seatAt(x, y) {
    if (y > scene.L.grill.y - 4) return null;
    let best = null, d = 82;
    scene.L.seats.forEach((s, i) => { const k = Math.abs(s.x - x); if (game.seats[i] && k < d) { d = k; best = i; } });
    return best;
  }
  function aim(d) {
    d.slot = null; d.over = null; d.seat = null;
    if (d.kind !== 'item' || !d.moved) return;
    if (near(d, scene.L.tools.bin, 14) || near({ x: d.x, y: d.fy }, scene.L.tools.bin, 6)) d.over = 'bin';
    else if ((d.seat = seatAt(d.x, d.y)) == null) d.slot = slotAt(d.x, d.y);
  }

  cv.addEventListener('pointerdown', (e) => {
    A.init();
    if (view !== 'play' || game.over || e.button > 0) return;
    e.preventDefault();
    const p = scene.toLogic(e.clientX, e.clientY), T = scene.L.tools, touch = e.pointerType !== 'mouse';
    const start = (d) => { scene.drags.set(e.pointerId, Object.assign({ x: p.x, y: p.y, fy: p.y, sx: p.x, sy: p.y, moved: false, lift: touch ? 30 : 0 }, d)); try { cv.setPointerCapture(e.pointerId); } catch (x) { /* 合成事件沒有指標可抓 */ } };
    if (near(p, T.fan, 9)) return game.fan();
    if (near(p, T.sauce, 9)) return start({ kind: 'brush', lift: 0 });
    const plate = scene.L.plates.find((q) => near(p, q, 5));
    if (plate) return start({ kind: 'item', item: game.make(plate.type), tray: plate.type });
    const i = slotAt(p.x, p.y), it = i != null && game.slots[i];
    if (it && !game.held.has(it) && ![...scene.drags.values()].some((d) => d.item === it)) {
      if (scene.brushMode) { if (game.brush(it, 1)) A.play('brush'); scene.brushMode = false; return; }
      start({ kind: 'item', item: it });
    } else if (scene.brushMode) scene.brushMode = false;
  });

  cv.addEventListener('pointermove', (e) => {
    const d = scene.drags.get(e.pointerId); if (!d) return;
    const p = scene.toLogic(e.clientX, e.clientY);
    if (!d.moved && Math.hypot(p.x - d.sx, p.y - d.sy) > 7) { d.moved = true; if (d.kind === 'item' && !d.tray) game.lift(d.item); }
    const dist = Math.hypot(p.x - d.x, p.y - d.lift - d.y);
    d.x = p.x; d.y = p.y - d.lift; d.fy = p.y;
    if (d.kind === 'brush') {
      const i = slotAt(p.x, p.y), it = i != null && game.slots[i];
      if (it && dist < 200 && game.brush(it, dist / 55)) { const now = performance.now(); if (now - (d.snd || 0) > 130) { d.snd = now; A.play('brush'); } }
    } else aim(d);
  });

  function release(e, cancel) {
    const d = scene.drags.get(e.pointerId); if (!d) return;
    scene.drags.delete(e.pointerId);
    if (d.kind === 'brush') { if (!d.moved && !cancel) scene.brushMode = !scene.brushMode; return; }
    const it = d.item;
    if (cancel) { if (d.moved && !d.tray) game.drop(it); return; }
    if (!d.moved) {
      if (!d.tray) game.flip(it);
      else if (!game.place(d.tray)) full();
      return;
    }
    if (d.tray) {
      if (d.slot != null) { const s = game.slots[d.slot] ? game.freeSlot() : d.slot; if (s == null || !game.place(d.tray, s)) full(); }
      else if (d.seat != null) refuse(d.seat, 'raw');
      return;
    }
    if (d.over === 'bin') return game.trash(it);
    if (d.seat != null && game.serve(it, d.seat) === 'served') return;
    game.drop(it, d.slot);
  }
  cv.addEventListener('pointerup', (e) => release(e));
  cv.addEventListener('pointercancel', (e) => release(e, true));
  cv.addEventListener('contextmenu', (e) => e.preventDefault());
  function dropAll() { for (const d of scene.drags.values()) if (d.kind === 'item' && d.moved && !d.tray) game.drop(d.item); scene.drags.clear(); }
  const full = () => { const G = scene.L.grill; scene.pop('烤網滿了', scene.L.cx, G.y + G.h / 2); A.play('refuse'); };

  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && view !== 'home') { e.preventDefault(); return goBack(); }
    if (view !== 'play' || e.repeat) return;
    const n = +e.key;
    if (n >= 1 && n <= game.cfg.foods.length) game.place(game.cfg.foods[n - 1]) || full();
    if (e.key === 'f' || e.key === 'F') game.fan();
  });

  // ---- 規則發生的事 → 畫面、聲音、震動 ----
  const WHY = { raw: '還沒熟', burnt: '焦掉了', wrong: '不是這個', sauce: '要刷醬' };
  const headY = () => scene.L.table - 52 * scene.L.gk, chestY = () => scene.L.table - 12;
  function refuse(seat, why) { scene.pop(WHY[why], scene.L.seats[seat].x, chestY(), '#a8534b'); A.play('refuse'); buzz([18, 40, 18]); }

  const ON = {
    place(e) { const s = scene.L.slots[e.item.slot]; A.play('place'); buzz(8); for (let i = 0; i < 4; i++) scene.emit({ type: 'puff', x: s.x + (i - 1.5) * 12, y: s.y, vx: (i - 1.5) * 9, vy: -34, r: 12, life: 1 }); did('place'); },
    drop() { A.play('drop'); },
    flip() { A.play('flip'); buzz(10); did('flip'); },
    sauced() { A.play('sauced'); did('sauce'); },
    fan() { A.play('fan'); buzz(6); scene.fanSwing = 1; const G = scene.L.grill; for (let i = 0; i < 8; i++) scene.emit({ type: 'dot', x: G.x + 30 + Math.random() * (G.w - 60), y: G.y + G.h * (0.4 + Math.random() * 0.5), vx: (Math.random() - 0.5) * 40, vy: -70, r: 1.7, life: 0.8, col: '#ffc183' }); did('fan'); },
    arrive() { A.play('arrive'); },
    serve(e) {
      const x = scene.L.seats[e.seat].x, y = headY();
      scene.plateFood[e.seat] = { item: e.item, t: 1.6 };
      scene.pop(e.combo >= 3 ? `連續 ${e.combo} 次剛剛好` : ['', '還可以', '好吃', '剛剛好'][e.hearts], x, chestY(), e.hearts === 3 ? '#a8706a' : '#6b5148', e.hearts === 3);
      scene.hearts(x, y - 34, e.hearts + e.bonus);
      A.play(e.hearts === 3 ? 'perfect' : 'good', e.combo); buzz(e.hearts === 3 ? [12, 30, 22] : 14); hud(); did('serve');
    },
    refuse(e) { refuse(e.seat, e.why); if (e.why === 'burnt') burnt = e.item; },
    full(e) { A.play('full'); save.guests[e.guest.kind] = (save.guests[e.guest.kind] || 0) + 1; store(); },
    leave() { A.play('leave'); hud(); },
    merge(e) { A.play('merge'); buzz(14); const s = scene.L.slots[e.item.slot]; scene.burst(s.x, s.y, 10, '#fbe6bb'); did('sandwich'); },
    trash() { A.play('trash'); const b = scene.L.tools.bin; scene.burst(b.x, b.y - 14, 8, '#6d6461'); did('trash'); },
    over() { finish(); },
  };

  function finish() {
    const r = { stars: game.stars };
    if (live.mode === 'night') { if (r.stars > (save.stars[live.day] || 0)) save.stars[live.day] = r.stars; }
    else { r.record = game.score > save.best; if (r.record) save.best = game.score; }
    live.result = r; store();
    const g = game;
    setTimeout(() => {
      if (!live || live.game !== g || view !== 'play') return;
      swap({ v: 'result', mode: live.mode, day: live.day });
      for (let i = 0; i < r.stars; i++) setTimeout(() => A.play('star', i), 240 * (i + 1));
    }, 700);
  }

  // ---- 第一次玩的手勢提示：只教動作，不指出什麼時候烤好 ----
  let burnt = null;                                           // 端了焦掉的才教丟掉
  const NEED = { place: 2, flip: 2, serve: 2, sauce: 1, fan: 2, sandwich: 1, trash: 1 };
  const learnt = (k) => (save.taught[k] || 0) >= NEED[k];
  function did(k) { if (!learnt(k)) { save.taught[k] = (save.taught[k] || 0) + 1; store(); } }

  function hint() {
    if (view !== 'play' || !live || scene.drags.size || game.over) return null;
    const L = scene.L, items = game.slots.filter(Boolean), S = (it) => L.slots[it.slot];
    const want = [];
    game.seats.forEach((g, seat) => { if (g && g.state === 'waiting') g.order.forEach((o) => { if (!o.done) want.push({ o, seat }); }); });
    const mid = { x: L.cx, y: L.grill.y + 2 }, low = { x: L.cx, y: L.grill.y + L.grill.h + 2 };
    const both = (i) => i.d[0] > 0 && i.d[1] > 0;             // 翻過面了
    if (!learnt('trash') && items.includes(burnt)) return { a: S(burnt), b: L.tools.bin, text: '焦掉的丟進桶子', at: mid };
    if (!learnt('flip')) { const it = items.find((i) => i.flip <= 0 && !both(i)); if (it) return { a: S(it), text: '烤上色，點一下翻面', at: { x: S(it).x, y: S(it).y - 52 } }; }
    if (!learnt('serve')) for (const w of want) { const it = items.find((i) => i.type === w.o.type && both(i) && (!w.o.sauce || i.sauce >= 0.5)); if (it) return { a: S(it), b: { x: L.seats[w.seat].x, y: L.table - 34 }, text: '兩面都上色，端給客人', at: low }; }
    if (!learnt('place') && want.length && !items.length) { const p = L.plates.find((q) => q.type === want[0].o.type); if (p) return { a: p, b: L.slots[5], text: '拖到烤網上', at: mid }; }
    if (!learnt('sauce') && L.tools.sauce) { const w = want.find((x) => x.o.sauce), it = w && items.find((i) => i.type === w.o.type && i.sauce < 0.5); if (it) return { a: L.tools.sauce, b: { x: S(it).x + 14, y: S(it).y }, text: '沾醬刷一刷', at: mid }; }
    if (!learnt('fan') && L.tools.fan && game.fire < 0.72) return { a: L.tools.fan, text: '火小了，搧一搧', at: { x: L.tools.fan.x, y: L.tools.fan.y - 56 } };
    if (!learnt('sandwich') && want.some((w) => w.o.type === 'sandwich')) { const a = items.find((i) => i.type === 'pork' && both(i)), b = items.find((i) => i.type === 'toast' && both(i)); if (a && b) return { a: S(a), b: S(b), text: '烤好的肉疊到吐司上', at: mid }; }
    return null;
  }

  // ---- 主迴圈 ----
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
    if (view === 'nights') return A.frame(0, false);          // 月曆蓋住整個畫面，不用畫
    const run = bot || view === 'play';
    if (run) {
      game.update(dt);
      if (bot) bot.update(dt);
      for (const e of game.events.splice(0)) {
        if (!bot) { if (ON[e.type]) ON[e.type](e); }
        else if (e.type === 'serve') { scene.plateFood[e.seat] = { item: e.item, t: 1.6 }; scene.hearts(scene.L.seats[e.seat].x, headY() - 34, e.hearts); }
      }
      scene.step(dt);
    }
    scene.draw(hint());
    A.frame(game.slots.reduce((n, i) => n + (i && !game.held.has(i) ? 0.6 + Math.min(1, i.d[i.down]) * 0.6 : 0), 0), view === 'play');
  }

  let rt;
  addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { scene.resize(); sizes(); }, 60); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && view === 'play' && !game.over) goBack(); A.sleep(document.hidden); });

  if (document.fonts && document.fonts.load) document.fonts.load('17px Huninn', '剛好吃還可以沒熟焦掉了不是這個要刷醬烤網滿連續次拖到上點一下翻面端給客人的丟進桶子沾火小搧把肉疊吐司兩面都烤上色，0123456789').catch(() => {});
  BBQ.app = { get game() { return game; }, get view() { return view; }, get save() { return save; }, scene, hint };
  boot();
  requestAnimationFrame(frame);

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
