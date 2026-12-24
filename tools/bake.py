# 重新產生 img/ 的寫實貼圖：py tools/bake.py [名稱…]（需要 pip 的 playwright；不給名稱就全部重做）
# 材質寫在 tools/shaders.js，貼圖排列方式要和 js/photo.js 一致
import base64, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
LEVELS = [0, .25, .5, .7, .85, 1, 1.15, 1.3, 1.5, 1.8]   # 朝上那面的熟度
EDGES = [.6, .95, 1.3, 1.8]                               # 從邊緣看到的底面熟度
FOODS = ['pork', 'pepper', 'sausage', 'mushroom', 'toast', 'corn', 'shrimp', 'jiaobai', 'wing', 'marsh', 'sandwich']
TWO = ['pepper', 'mushroom']                              # 兩面長得不一樣的

FOOD = """([type, levels, edges, two, N]) => {
  const k = document.createElement('canvas'), sides = two ? 2 : 1; k.width = N * 5; k.height = N * 3 * sides;
  const c = k.getContext('2d');
  for (let s = 0; s < sides; s++) {
    const list = [...levels.map((d) => ({ d, e: type === 'sandwich' ? 1 : d })), ...edges.map((d) => ({ d, e: d, edge: 1 })), { d: .9, edge: 2 }];
    list.forEach((o, i) => c.drawImage(BBQ.real.food(type, N, { ...o, side: s }), (i % 5) * N, (Math.floor(i / 5) + s * 3) * N));
  }
  return k.toDataURL('image/webp', .86);
}"""
ONE = "([name, w, h, view, u, q, ss]) => BBQ.real.bake(name, w, h, view, { u }, ss).toDataURL('image/webp', q)"
STRIP = """([name, w, h, view, us, q]) => { const k = document.createElement('canvas'); k.width = w * us.length; k.height = h; const c = k.getContext('2d'); us.forEach((u, i) => c.drawImage(BBQ.real.bake(name, w, h, view, { u: [u, 0, 0, 0] }, 2), i * w, 0)); return k.toDataURL('image/webp', q); }"""
W, H = 350, 262
SCENES = {
    'coal-0': (ONE, ['coal', 760, 569, [0, 0, W, H], [W, H, 3.3, .12], .8, 2]),
    'coal-1': (ONE, ['coal', 760, 569, [0, 0, W, H], [W, H, 3.3, 1], .8, 2]),
    'coal-2': (ONE, ['coal', 760, 569, [0, 0, W, H], [W, H, 4.6, 1], .8, 2]),
    'coal-3': (ONE, ['coal', 760, 569, [0, 0, W, H], [W, H, 3.9, 1.3], .8, 2]),
    'grate': (ONE, ['grate', 1050, 786, [-3, -3, W + 6, H + 6], [W, H, 20, .7], .85, 2]),
    'konro': (ONE, ['konro', 772, 596, [0, 0, 386, 298], [386, 298, 18, .8], .86, 2]),
    'wood': (ONE, ['wood', 1100, 1100, [0, 0, 620, 620], [620, 620, 0, 0], .8, 2]),
    'smoke': (STRIP, ['smoke', 128, 128, [-1, -1, 2, 2], [.3, 2, 3.7, 5.4, 7.1], .8]),
    'flame': (STRIP, ['flame', 90, 140, [-1, -1, 2, 2], [i * .23 for i in range(8)], .85]),
}

with sync_playwright() as p:
    b = p.chromium.launch(args=['--enable-gpu', '--use-angle=gl', '--ignore-gpu-blocklist'])
    pg = b.new_page()
    pg.on('console', lambda m: print(m.text[:600]))
    pg.set_content('<body></body>')
    for f in ['js/data.js', 'js/engine.js', 'tools/shaders.js']:
        pg.add_script_tag(path=str(ROOT / f))
    (ROOT / 'img').mkdir(exist_ok=True)
    want, total = sys.argv[1:], 0
    for name in FOODS + list(SCENES):
        if want and name not in want:
            continue
        fn, arg = (FOOD, [name, LEVELS, EDGES, name in TWO, 208]) if name in FOODS else SCENES[name]
        raw = base64.b64decode(pg.evaluate(fn, arg).split(',')[1])
        (ROOT / 'img' / f'{name}.webp').write_bytes(raw)
        total += len(raw)
        print(f'{name} {len(raw) // 1024} KB', flush=True)
    print('total', total // 1024, 'KB')
    b.close()
