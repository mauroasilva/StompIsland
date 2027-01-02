// Music, sound effects and the spoken calls. The tune is original and played by the browser, so there are no audio files.
(function () {
  let ac, master, tunes, on = true, timer, beat = 0, next = 0, lively = 0, shift = 0;
  const hz = n => 440 * 2 ** ((n - 69) / 12);
  // Two bars of 6/8 per line, as MIDI notes; 0 is a rest. Each game has its own tune.
  const TUNES = {
    stomp: { top: [74, 0, 77, 76, 0, 74, 69, 0, 74, 77, 0, 81, 79, 0, 76, 72, 0, 76, 77, 76, 74, 72, 0, 69, 70, 0, 74, 77, 0, 74, 72, 0, 76, 79, 0, 76, 77, 0, 74, 76, 0, 73, 74, 0, 0, 74, 0, 0,
      81, 0, 81, 79, 0, 77, 76, 0, 77, 79, 0, 76, 77, 0, 77, 76, 0, 74, 73, 0, 74, 76, 0, 69, 70, 0, 74, 77, 79, 77, 76, 0, 72, 76, 0, 79, 77, 76, 74, 73, 71, 73, 74, 0, 0, 74, 0, 0],
      bass: [38, 38, 36, 41, 34, 36, 33, 38, 41, 36, 38, 33, 34, 36, 33, 38] },
    wall: { top: [79, 0, 79, 83, 0, 79, 76, 0, 79, 84, 0, 0, 81, 0, 78, 74, 0, 78, 79, 0, 83, 86, 0, 0, 83, 0, 79, 76, 0, 79, 81, 0, 84, 81, 0, 76, 78, 0, 81, 86, 84, 81, 79, 0, 0, 79, 0, 0,
      84, 0, 84, 83, 0, 79, 83, 0, 79, 74, 0, 0, 76, 0, 81, 84, 0, 81, 81, 0, 78, 74, 0, 0, 79, 0, 76, 72, 74, 76, 79, 0, 83, 86, 0, 83, 84, 81, 78, 74, 76, 78, 79, 0, 0, 79, 0, 0],
      bass: [43, 36, 38, 43, 40, 33, 38, 31, 36, 43, 33, 38, 36, 43, 38, 31] }
  };
  let { top: TUNE, bass: BASS } = TUNES.stomp;

  function tone(n, t, len, type, vol, to = tunes) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(typeof n === 'number' ? hz(n) : n.from, t);
    if (typeof n !== 'number') o.frequency.exponentialRampToValueAtTime(n.to, t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g).connect(to); o.start(t); o.stop(t + len + 0.02);
  }
  function hiss(t, len, freq, vol, to = master) {
    const b = ac.createBuffer(1, Math.ceil(ac.sampleRate * len), ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.8; g.gain.value = vol; s.connect(f).connect(g).connect(to); s.start(t);
  }
  function play() {
    while (next < ac.currentTime + 0.25) {
      const i = beat % TUNE.length, step = 0.15 - lively * 0.022, n = TUNE[i] && TUNE[i] + shift, bar = BASS[Math.floor(i / 6)] + shift;
      if (n) { tone(n, next, 0.26, 'triangle', 0.16); tone(n + 12, next, 0.1, 'square', 0.018); }
      if (i % 6 === 0) tone(bar, next, 0.34, 'triangle', 0.3); if (i % 6 === 3) { tone(bar + 7, next, 0.2, 'triangle', 0.16); tone(bar + 24, next, 0.12, 'square', 0.03); tone(bar + 31, next, 0.12, 'square', 0.03); }
      if (lively && i % 3 === 0) hiss(next, 0.05, i % 6 ? 5200 : 2400, 0.12, tunes);
      next += step; beat++;
    }
  }
  const now = () => ac.currentTime;
  const FX = {
    tick: () => tone(84, now(), 0.07, 'square', 0.07, master),
    pop: () => tone({ from: 420, to: 900 }, now(), 0.09, 'sine', 0.25, master),
    whoosh: () => { hiss(now(), 0.5, 900, 1.1); tone({ from: 220, to: 700 }, now(), 0.35, 'sine', 0.16, master); },
    splash: () => { hiss(now(), 0.9, 1300, 1.5); hiss(now() + 0.12, 0.7, 500, 1.2); [0, 1, 2, 3].forEach(i => tone({ from: 300 + i * 90, to: 520 + i * 120 }, now() + 0.35 + i * 0.12, 0.1, 'sine', 0.14, master)); },
    coin: () => { tone(88, now(), 0.08, 'square', 0.05, master); tone(93, now() + 0.07, 0.2, 'square', 0.05, master); },
    jump: () => tone({ from: 260, to: 820 }, now(), 0.3, 'triangle', 0.3, master),
    duck: () => tone({ from: 620, to: 190 }, now(), 0.3, 'triangle', 0.3, master),
    side: () => { hiss(now(), 0.28, 1500, 0.5); tone({ from: 380, to: 560 }, now(), 0.2, 'sine', 0.2, master); },
    smash: () => { hiss(now(), 0.5, 420, 1.6); tone({ from: 190, to: 42 }, now(), 0.35, 'sawtooth', 0.28, master); },
    hit: () => { hiss(now(), 0.16, 700, 1); tone({ from: 240, to: 90 }, now(), 0.16, 'square', 0.16, master); },
    bump: () => { tone({ from: 180, to: 330 }, now(), 0.16, 'sine', 0.35, master); tone({ from: 330, to: 130 }, now() + 0.16, 0.3, 'sine', 0.35, master); },
    star: () => [79, 83, 86, 91].forEach((n, i) => tone(n, now() + i * 0.06, 0.22, 'triangle', 0.16, master)),
    call: () => { tone(81, now(), 0.12, 'triangle', 0.22, master); tone(86, now() + 0.1, 0.2, 'triangle', 0.22, master); },
    crack: () => { hiss(now(), 0.1, 2600, 0.8); tone({ from: 900, to: 300 }, now(), 0.08, 'square', 0.08, master); },
    win: () => [74, 74, 74, 78, 81, 78, 81, 86].forEach((n, i) => { tone(n, now() + i * 0.13, 0.3, 'triangle', 0.22, master); tone(n - 12, now() + i * 0.13, 0.3, 'square', 0.04, master); })
  };
  let voice;
  const pick = () => { const v = speechSynthesis.getVoices().filter(q => /^en/i.test(q.lang)); voice = v.find(q => /Samantha|Google UK English Female|Karen|Serena|Libby|Aria/i.test(q.name)) || v.find(q => /GB/.test(q.lang)) || v[0]; };
  window.Sound = {
    tune(name, key = 0) { ({ top: TUNE, bass: BASS } = TUNES[name]); shift = key; beat = 0; }, // key moves the tune up or down, in semitones
    start() { // only from a click
      try { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); tunes = ac.createGain(); tunes.gain.value = 0.42; tunes.connect(master); master.connect(ac.destination); master.gain.value = on ? 0.7 : 0; } ac.resume(); if (!timer) { next = ac.currentTime + 0.1; timer = setInterval(() => { if (ac.state === 'running' && !document.hidden) play(); else next = ac.currentTime + 0.1; }, 60); } } catch {}
    },
    hush: false, // the title screen plays itself without a sound
    fx(name) { if (ac && on && !this.hush) try { FX[name](); } catch {} },
    lively(v) { lively = v; },
    set(v) { on = v; if (master) master.gain.value = v ? 0.7 : 0; if (!v) try { speechSynthesis.cancel(); } catch {} },
    say(text, cut = true) {
      if (!on || this.hush || !('speechSynthesis' in window)) return;
      try { if (!voice) pick(); if (cut) speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); if (voice) u.voice = voice; u.lang = voice?.lang || 'en-GB'; u.pitch = 1.25; u.rate = 1.02; u.onstart = () => { if (tunes) tunes.gain.setTargetAtTime(0.16, ac.currentTime, 0.05); }; u.onend = u.onerror = () => { if (tunes) tunes.gain.setTargetAtTime(0.42, ac.currentTime, 0.2); }; speechSynthesis.speak(u); } catch {}
    }
  };
})();
