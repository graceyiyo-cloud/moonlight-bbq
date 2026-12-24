// 聲音全部即時合成，不需音檔
(function (root) {
  const BBQ = root.BBQ;
  let ac, master, sfx, music, sizzleGain, noise, nextNote = 0, step = 0, on = { sfx: true, music: true };

  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    master = ac.createGain(); master.gain.value = 0.9; master.connect(ac.destination);
    sfx = ac.createGain(); sfx.gain.value = on.sfx ? 1 : 0; sfx.connect(master);
    music = ac.createGain(); music.gain.value = on.music ? 1 : 0; music.connect(master);
    const n = ac.sampleRate * 2, buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    noise = buf;
    // 滋滋聲：高頻底噪＋隨機爆裂
    const sb = ac.createBuffer(1, n, ac.sampleRate), s = sb.getChannelData(0);
    let e = 0;
    for (let i = 0; i < n; i++) { if (Math.random() < 0.0011) e = 0.5 + Math.random() * 0.5; e *= 0.9965; s[i] = (Math.random() * 2 - 1) * (0.16 + e * 0.75); }
    const src = ac.createBufferSource(); src.buffer = sb; src.loop = true;
    const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 5200; f.Q.value = 0.55;
    sizzleGain = ac.createGain(); sizzleGain.gain.value = 0;
    src.connect(f).connect(sizzleGain).connect(sfx); src.start();
    nextNote = ac.currentTime + 0.4;
  }

  function tone(freq, t, len, vol, type, out) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(out || sfx); o.start(t); o.stop(t + len + 0.05);
  }
  function hiss(t, len, vol, f0, f1, type, q) {
    const s = ac.createBufferSource(); s.buffer = noise;
    const f = ac.createBiquadFilter(), g = ac.createGain(); f.type = type || 'bandpass'; f.Q.value = q || 0.8;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + len);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + len * 0.18); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    s.connect(f).connect(g).connect(sfx); s.start(t, Math.random()); s.stop(t + len + 0.05);
  }

  const FX = {
    place: (t) => { hiss(t, 0.75, 0.3, 6500, 3800); tone(150, t, 0.09, 0.14); },
    flip: (t) => { hiss(t + 0.24, 0.5, 0.26, 6000, 4200); tone(300, t, 0.1, 0.05, 'triangle'); tone(170, t + 0.25, 0.08, 0.13); },
    drop: (t) => { hiss(t, 0.3, 0.14, 5500, 4200); tone(160, t, 0.07, 0.09); },
    brush: (t) => hiss(t, 0.16, 0.12, 1600, 2600),
    sauced: (t) => { hiss(t, 0.5, 0.2, 4500, 5800); tone(520, t, 0.16, 0.05); },
    fan: (t) => hiss(t, 0.3, 0.34, 380, 900, 'lowpass'),
    arrive: (t) => { tone(523, t, 0.16, 0.07); tone(659, t + 0.09, 0.2, 0.07); },
    good: (t) => { tone(659, t, 0.25, 0.1); tone(784, t + 0.08, 0.3, 0.1); },
    perfect: (t, n) => { const k = Math.pow(2, Math.min(n || 0, 7) * 2 / 12); [523, 659, 784, 1047].forEach((f, i) => tone(f * k, t + i * 0.065, 0.42, 0.09)); },
    full: (t) => [784, 988, 1175].forEach((f, i) => tone(f, t + 0.25 + i * 0.09, 0.45, 0.06, 'triangle')),
    refuse: (t) => { tone(262, t, 0.14, 0.12, 'triangle'); tone(220, t + 0.13, 0.2, 0.12, 'triangle'); },
    leave: (t) => { tone(392, t, 0.22, 0.09, 'triangle'); tone(330, t + 0.17, 0.22, 0.09, 'triangle'); tone(262, t + 0.34, 0.35, 0.09, 'triangle'); },
    trash: (t) => { tone(210, t, 0.12, 0.14, 'triangle'); hiss(t, 0.18, 0.13, 900, 500); },
    merge: (t) => { tone(440, t, 0.14, 0.09); tone(660, t + 0.07, 0.22, 0.09); },
    burnt: (t) => hiss(t, 0.9, 0.17, 3000, 1500),
    star: (t, n) => { const f = [659, 784, 1047][n || 0]; tone(f, t, 0.7, 0.13); tone(f * 2, t, 0.5, 0.045); },
    tap: (t) => tone(620, t, 0.07, 0.05),
  };

  // 輕輕的木琴五聲音階，四小節一個循環
  const CH = [[0, 4, 7, 9], [-3, 0, 4, 7], [-7, -3, 0, 5], [-5, 2, 4, 7]];
  function schedule() {
    while (nextNote < ac.currentTime + 0.35) {
      const beat = step % 8, ch = CH[Math.floor(step / 8) % 4], n = (x) => 392 * Math.pow(2, x / 12);
      if (beat === 0) tone(n(ch[0] - 12), nextNote, 1.9, 0.04, 'sine', music);
      if (beat === 4) tone(n(ch[2] - 12), nextNote, 1.4, 0.026, 'sine', music);
      if ([0, 3, 5].includes(beat) ? Math.random() < 0.8 : Math.random() < 0.2) {
        const f = n(ch[Math.floor(Math.random() * 4)] + (Math.random() < 0.3 ? 12 : 0));
        tone(f, nextNote, 1.1, 0.032, 'sine', music); tone(f * 4, nextNote, 0.12, 0.006, 'sine', music);
      }
      nextNote += 0.36; step++;
    }
  }

  BBQ.audio = {
    init,
    play(name, n) { if (ac && on.sfx && ac.state === 'running') FX[name](ac.currentTime, n); },
    // 每個畫面更新一次：滋滋聲大小跟著烤網上的東西走
    frame(cooking, playing) {
      if (!ac || ac.state !== 'running') return;
      sizzleGain.gain.setTargetAtTime(playing ? Math.min(0.2, cooking * 0.036) : 0, ac.currentTime, 0.15);
      if (nextNote < ac.currentTime) nextNote = ac.currentTime + 0.05;
      if (on.music) schedule();
    },
    set(s) {
      on = { sfx: s.sfx, music: s.music };
      if (ac) { sfx.gain.setTargetAtTime(on.sfx ? 1 : 0, ac.currentTime, 0.03); music.gain.setTargetAtTime(on.music ? 1 : 0, ac.currentTime, 0.1); }
    },
    sleep(v) { if (ac) v ? ac.suspend() : ac.resume(); },
  };
})(window);
