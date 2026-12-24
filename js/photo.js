// 寫實貼圖：載入 img/，依熟度疊出食材。圖還沒載入（或載不到）時用 art-food.js 的插畫頂著
(function (root) {
  const BBQ = root.BBQ;
  // 排列方式和 tools/bake.py 一致：每格 208px，一列 5 格；朝上面 10 階、底面邊緣 4 階、醬汁 1 格
  const N = 208, LEVELS = [0, 0.25, 0.5, 0.7, 0.85, 1, 1.15, 1.3, 1.5, 1.8], EDGES = [0.6, 0.95, 1.3, 1.8], SAUCE = 14;
  const TWO = ['pepper', 'mushroom'];
  const FOODS = [...Object.keys(BBQ.FOODS).filter((k) => k !== 'sandwich'), 'sandwich'];
  const SCENE = ['coal-0', 'coal-1', 'coal-2', 'coal-3', 'grate', 'konro', 'wood', 'smoke', 'flame'];
  const SIZE = { sausage: 1.02, jiaobai: 1.12, marsh: 1.08, shrimp: 1.14, wing: 1.14, corn: 1.18 };   // 畫出來的大小，沒列的用 1.18
  const imgs = {};

  function load(done) {
    for (const n of [...SCENE, ...FOODS]) {
      const im = new Image(), src = `img/${n}.webp`;
      let tries = 0;
      im.onload = () => { imgs[n] = im; done(n); };
      im.onerror = () => { if (++tries < 5) setTimeout(() => { im.src = `${src}?r=${tries}`; }, 700 * tries); };   // 網路不穩時再試
      im.src = src;
    }
  }

  // 落在哪兩階之間、偏後一階多少
  function between(list, d) {
    let i = 0; while (i < list.length - 2 && d > list[i + 1]) i++;
    return [i, Math.max(0, Math.min(1, (d - list[i]) / (list[i + 1] - list[i])))];
  }

  // 以 (0,0) 為中心畫食材。under＝朝下那面的熟度，只會從邊緣透出一點
  function food(c, type, d, o) {
    o = o || {};
    const im = imgs[type], side = o.side || 0;
    if (!im) return BBQ.drawFood(c, type, d, { sauce: o.sauce, side, porkD: o.porkD || 1 });
    const two = TWO.includes(type), row = two && side ? 3 : 0, base = c.globalAlpha, z = SIZE[type] || 1.18;
    const cell = (i, a) => { if (a <= 0.01) return; c.globalAlpha = base * a; c.drawImage(im, (i % 5) * N, (Math.floor(i / 5) + row) * N, N, N, -46, -46, 92, 92); };
    c.save();
    c.scale(side && !two ? -z : z, z);
    const [i, f] = between(LEVELS, d); cell(i, 1); cell(i + 1, f);
    if (type !== 'sandwich' && o.under > 0.3) { const [j, g] = between(EDGES, o.under), a = Math.min(1, (o.under - 0.3) / 0.3); cell(10 + j, a); cell(11 + j, a * g); }
    if (o.sauce && type !== 'sandwich') cell(SAUCE, o.sauce);
    c.restore();
  }

  BBQ.photo = { load, get: (n) => imgs[n], names: [...SCENE, ...FOODS] };
  BBQ.food = food;
})(window);
