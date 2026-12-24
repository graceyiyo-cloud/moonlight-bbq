// 食材、客人與每晚的設定
(function (root) {
  const BBQ = root.BBQ = root.BBQ || {};

  // time：大火下每面烤到剛好所需秒數；sauce：能不能刷醬
  BBQ.FOODS = {
    pork: { name: '五花肉', time: 5.5, sauce: true },
    pepper: { name: '青椒', time: 6, sauce: true },
    sausage: { name: '香腸', time: 7, sauce: true },
    mushroom: { name: '香菇', time: 6.5, sauce: true },
    toast: { name: '吐司', time: 4, sauce: false },
    corn: { name: '玉米', time: 9.5, sauce: true },
    shrimp: { name: '鮮蝦', time: 5.5, sauce: false },
    jiaobai: { name: '筊白筍', time: 8, sauce: true },
    wing: { name: '雞翅', time: 9, sauce: true },
    marsh: { name: '棉花糖', time: 3.2, sauce: false },
    sandwich: { name: '吐司夾肉', combo: ['toast', 'pork'] },
  };

  BBQ.GUESTS = {
    bear: { name: '台灣黑熊', fav: 'corn' },
    leopardcat: { name: '石虎', fav: 'wing' },
    deer: { name: '梅花鹿', fav: 'pepper' },
    otter: { name: '水獺', fav: 'shrimp' },
    macaque: { name: '台灣獼猴', fav: 'jiaobai' },
    magpie: { name: '台灣藍鵲', fav: 'sausage' },
    pangolin: { name: '穿山甲', fav: 'mushroom' },
    rabbit: { name: '玉兔', fav: 'marsh' },
  };

  // kinds 至少三種，三個座位才不會坐到同一種動物
  // 農曆八月初四到十五。guests：客人數；items：每位點幾樣；patience：願意等的秒數；gap：下一位多久後到
  const N = (day, name, foods, guests, items, patience, gap, extra) =>
    Object.assign({ day, name, foods, guests, items, patience, gap }, extra);
  BBQ.NIGHTS = [
    N(4, '初四', ['pork', 'pepper'], 4, [1, 1], 70, 5, { isNew: 'pork', teach: ['place', 'flip', 'serve'], kinds: ['bear', 'deer', 'magpie'] }),
    N(5, '初五', ['pork', 'pepper', 'sausage'], 5, [1, 2], 66, 7, { isNew: 'sausage', kinds: ['bear', 'deer', 'magpie', 'leopardcat'] }),
    N(6, '初六', ['pork', 'pepper', 'sausage'], 6, [1, 2], 64, 7, { sauce: 0.5, isNew: 'sauce', teach: ['sauce'], kinds: ['magpie', 'bear', 'leopardcat'] }),
    N(7, '初七', ['pork', 'pepper', 'sausage', 'mushroom'], 7, [1, 2], 64, 7, { sauce: 0.35, fire: true, isNew: 'fan', teach: ['fan'], kinds: ['pangolin', 'bear', 'leopardcat', 'deer'] }),
    N(8, '初八', ['pork', 'sausage', 'mushroom', 'toast'], 7, [1, 3], 62, 7, { sauce: 0.35, fire: true, isNew: 'toast', kinds: ['pangolin', 'magpie', 'leopardcat', 'deer'] }),
    N(9, '初九', ['pork', 'pepper', 'sausage', 'toast'], 6, [1, 2], 72, 8, { sauce: 0.35, fire: true, sandwich: 0.35, isNew: 'sandwich', teach: ['sandwich'], kinds: ['bear', 'magpie', 'leopardcat', 'macaque'] }),
    N(10, '初十', ['pork', 'sausage', 'mushroom', 'toast', 'corn'], 8, [1, 3], 64, 7, { sauce: 0.35, fire: true, sandwich: 0.2, isNew: 'corn', kinds: ['bear', 'magpie', 'pangolin', 'macaque', 'deer'] }),
    N(11, '十一', ['pork', 'pepper', 'shrimp', 'toast', 'corn'], 8, [2, 3], 64, 6.5, { sauce: 0.35, fire: true, sandwich: 0.2, isNew: 'shrimp', kinds: ['otter', 'bear', 'deer', 'leopardcat'] }),
    N(12, '十二', ['pork', 'sausage', 'mushroom', 'shrimp', 'jiaobai'], 9, [2, 3], 64, 6, { sauce: 0.4, fire: true, isNew: 'jiaobai', kinds: ['macaque', 'otter', 'magpie', 'pangolin', 'bear'] }),
    N(13, '十三', ['pork', 'toast', 'corn', 'shrimp', 'jiaobai', 'wing'], 9, [2, 3], 68, 6.5, { sauce: 0.4, fire: true, sandwich: 0.2, isNew: 'wing', kinds: ['leopardcat', 'otter', 'macaque', 'bear', 'deer'] }),
    N(14, '十四', ['pork', 'sausage', 'toast', 'mushroom', 'wing', 'marsh'], 10, [2, 3], 68, 6, { sauce: 0.4, fire: true, sandwich: 0.2, isNew: 'marsh', kinds: ['leopardcat', 'magpie', 'pangolin', 'macaque', 'otter', 'bear'] }),
    N(15, '十五', ['pork', 'toast', 'corn', 'shrimp', 'wing', 'marsh'], 11, [2, 3], 70, 6, { sauce: 0.4, fire: true, sandwich: 0.25, vip: 'rabbit', kinds: ['bear', 'leopardcat', 'deer', 'otter', 'macaque', 'magpie', 'pangolin'] }),
  ];

  BBQ.STAR = [0.4, 0.65, 0.85];
  BBQ.SAVE_KEY = 'moonlight-bbq.v1';
  if (typeof module !== 'undefined') module.exports = BBQ;
})(typeof window !== 'undefined' ? window : globalThis);
