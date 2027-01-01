// The poses, the holes they make, and how well a player fits one. No drawing and no camera code in here.
// Lengths are shares of the player's own nose-to-ankle height. The middle of the hips is x = 0 and the floor is y = 0.
// L is the left side of the screen, which is also the player's own left, as in a mirror.
(function (root) {
  const RAD = Math.PI / 180, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k;
  const AVERAGE = { shoulders: .13, hips: .065, trunk: .337, upper: .19, fore: .165, thigh: .27, shin: .27, neck: .12 };
  const KEYS = ['nose', 'sL', 'sR', 'eL', 'eR', 'wL', 'wR', 'hL', 'hR', 'kL', 'kR', 'aL', 'aR'], MARK = { nose: 0, sL: 11, sR: 12, eL: 13, eR: 14, wL: 15, wR: 16, hL: 23, hR: 24, kL: 25, kR: 26, aL: 27, aR: 28 };

  // Arms are [upper, lower] and legs are [thigh, shin, how long the thigh looks]. Angles are in degrees from straight down,
  // swinging outwards: 90 is straight out to the side, 180 is straight up, and a minus points inwards.
  const pose = (id, word, say, L, R, l = [4, 4], r = [4, 4], more = {}) => ({ id, word, say, L, R, l, r, lean: 0, ...more });
  const POSES = [
    pose('stand', '', '', [7, 5], [7, 5]),
    pose('star', 'Starfish!', 'Starfish! Arms and legs out wide!', [122, 122], [122, 122], [22, 22], [22, 22]),
    pose('plane', 'Aeroplane!', 'Aeroplane! Arms out to the sides!', [90, 90], [90, 90]),
    pose('tall', 'Reach up!', 'Reach up high! Touch the sky!', [170, 172], [170, 172]),
    pose('hello', 'Wave!', 'Wave hello! One arm up high!', [168, 172], [9, 7]),
    pose('head', 'Hands on head!', 'Hands on your head!', [118, -124], [118, -124]),
    pose('egg', 'Tiny egg!', 'Crouch down, small like an egg!', [20, -120], [20, -120], [20, -6, .3], [20, -6, .3], { arms: false }),
    pose('strong', 'Strong pirate!', 'Strong pirate! Show your muscles!', [90, 178], [90, 178]),
    pose('robot', 'Robot!', 'Robot! One arm up, one arm down!', [90, 178], [90, 2]),
    pose('sign', 'Signpost!', 'Signpost! One arm up, one arm out!', [172, 174], [90, 90]),
    pose('disco', 'Disco!', 'Disco! Point up high and down low!', [135, 135], [45, 45], [14, 14], [14, 14]),
    pose('crab', 'Crab!', 'Crab! Knees out, claws up!', [90, 178], [90, 178], [64, -8], [64, -8]),
    pose('flamingo', 'Flamingo!', 'Flamingo! Stand on one leg!', [95, 95], [95, 95], [46, -52], [1, 1]),
    pose('banana', 'Banana!', 'Banana! Reach up and bend over!', [203, 207], [153, 149], [3, 3], [6, 6], { lean: 20 }),
    pose('teapot', 'Teapot!', 'Teapot! One hand on your hip, and pour!', [50, -52], [98, 152]),
    pose('archer', 'Archer!', 'Archer! Pull back the bow!', [90, 90], [98, -92], [14, 14], [14, 14]),
    pose('surfer', 'Surfer!', 'Surfer! Bend one knee and ride the wave!', [90, 90], [90, 90], [56, 0], [40, 40]),
    pose('kick', 'Karate!', 'Karate kick! One leg out to the side!', [58, 62], [120, 122], [60, 60], [-3, -3], { lean: 12 }),
    pose('tree', 'Tree!', 'Tree! One foot up, hands together above your head!', [160, 196], [160, 196], [52, -62], [1, 1])
  ];
  const BY = Object.fromEntries(POSES.map(p => [p.id, p]));

  // Who is playing decides the poses, the pace, and how close is close enough.
  //  reach: how far a hand or foot may be from its place for full marks; twice that scores nothing. pass: how much of the
  //  pose has to be right. must: the least that any one raised hand or foot can score, so a forgotten leg does not slip by.
  //  soft makes that easier for hands than for feet. strict also checks the hands and feet that the pose leaves alone.
  //  neat: how exact a match earns two and three stars. ease: how much easier it gets as the hole grows.
  //  gap: how much wider than the body the hole is cut. wait: how long a wall stands still for, while its hole slowly grows.
  const LEVELS = {
    grown: { kind: 'rumble', name: 'Captain Rumble', walls: 10, reach: .095, pass: .78, must: .4, strict: true, gap: .045, rest: .35, time: [8.5, 4.8], ease: 0, neat: [.74, .86], wait: 0, hold: 0, sidestep: .24, mirror: false, crouch: .72,
      first: ['plane', 'robot'], poses: ['star', 'sign', 'disco', 'crab', 'flamingo', 'banana', 'teapot', 'archer', 'surfer', 'kick', 'tree'] },
    big: { kind: 'chomp', name: 'Chomp', walls: 8, reach: .125, pass: .62, must: .5, soft: .25, gap: .1, rest: .12, time: [11, 8.5], ease: .12, neat: [.66, .82], wait: 6, hold: .55, sidestep: 0, mirror: true, crouch: .55,
      first: ['star', 'strong'], poses: ['plane', 'robot', 'sign', 'disco', 'crab', 'flamingo', 'banana', 'teapot', 'egg', 'head', 'tall'] },
    little: { kind: 'pip', name: 'Pip', walls: 6, reach: .2, pass: .52, must: .05, gap: .16, rest: 0, time: [10, 10], ease: .4, neat: [0, .8], wait: 8, hold: .35, sidestep: 0, mirror: true, crouch: .38, kind_: true,
      first: ['star', 'egg'], poses: ['plane', 'tall', 'hello', 'head', 'strong'] }
  };

  // Put a pose on a body of these proportions.
  function build(p, b = AVERAGE, flip = false, shift = 0) {
    if (flip) p = { ...p, L: p.R, R: p.L, l: p.r, r: p.l, lean: -p.lean };
    const go = (from, side, deg, len) => ({ x: from.x + side * Math.sin(deg * RAD) * len, y: from.y - Math.cos(deg * RAD) * len });
    const tall = q => Math.cos(q[0] * RAD) * b.thigh * (q[2] ?? 1) + Math.cos(q[1] * RAD) * b.shin, hip = Math.max(tall(p.l), tall(p.r)), a = p.lean * RAD, j = {};
    for (const [S, s, arm, leg] of [['L', -1, p.L, p.l], ['R', 1, p.R, p.r]]) {
      j['h' + S] = { x: s * b.hips, y: hip }; j['k' + S] = go(j['h' + S], s, leg[0], b.thigh * (leg[2] ?? 1)); j['a' + S] = go(j['k' + S], s, leg[1], b.shin);
      j['s' + S] = { x: Math.sin(a) * b.trunk + s * Math.cos(a) * b.shoulders, y: hip + Math.cos(a) * b.trunk - s * Math.sin(a) * b.shoulders };
      j['e' + S] = go(j['s' + S], s, arm[0], b.upper); j['w' + S] = go(j['e' + S], s, arm[1], b.fore);
    }
    j.nose = { x: Math.sin(a) * (b.trunk + b.neck), y: hip + Math.cos(a) * (b.trunk + b.neck) };
    for (const k of KEYS) j[k].x += shift; return j;
  }

  // Camera landmarks to the same kind of skeleton. ref is where the player stands: { x, low, h } in the picture.
  function read(lm, aspect, ref) {
    const j = {}; for (const k of KEYS) { const q = lm[MARK[k]]; j[k] = { x: -(q.x * aspect - ref.x) / ref.h, y: (ref.low - q.y) / ref.h, v: q.visibility ?? 1 }; } return j;
  }
  // The player's own proportions, from a second of standing still. Half measured and half average, as arms and hips are noisy.
  function measure(list) {
    const len = (j, a, b) => Math.hypot(j[a].x - j[b].x, j[a].y - j[b].y), mid = f => { const v = list.map(f).sort((a, b) => a - b); return v[v.length >> 1]; }, pair = (a, b) => mid(j => (len(j, a + 'L', b + 'L') + len(j, a + 'R', b + 'R')) / 2);
    const m = { shoulders: mid(j => len(j, 'sL', 'sR') / 2), hips: mid(j => len(j, 'hL', 'hR') / 2), trunk: mid(j => (j.sL.y + j.sR.y - j.hL.y - j.hR.y) / 2), upper: pair('s', 'e'), fore: pair('e', 'w'), thigh: pair('h', 'k'), shin: pair('k', 'a'), neck: mid(j => j.nose.y - (j.sL.y + j.sR.y) / 2) }, b = {};
    for (const k in AVERAGE) b[k] = clamp(mix(AVERAGE[k], m[k], .5), AVERAGE[k] * .75, AVERAGE[k] * 1.3); return b;
  }

  const WEIGHT = { wL: 1, wR: 1, eL: .5, eR: .5, aL: .8, aR: .8, kL: .45, kR: .45, nose: .8 };
  // score is 0 to 1, neat is how exact the match is (for the stars), and ok says which joints are in place. Only what the pose asks for counts fully; the rest of the body counts as much as
  // the level's 'rest', so nobody scores for just standing there. slack (0 to 1) is how far the hole has grown while waiting.
  function fit(me, p, target, level, b = AVERAGE, shift = 0, slack = 0) {
    const reach = level.reach * (1 + slack * level.ease * 1.5), still = build(BY.stand, b, false, shift); let sum = 0, all = 0, least = 1, fine = 0; const ok = {};
    const drop = still.nose.y - target.nose.y, crouched = drop > .07;
    for (const k in WEIGHT) {
      if (p.arms === false && (k[0] === 'w' || k[0] === 'e')) { ok[k] = true; continue; }
      const moved = Math.hypot(target[k].x - still[k].x, target[k].y - still[k].y), asked = k === 'nose' ? Math.abs(target[k].x - still[k].x) > .06 : moved > .1;
      // in a crouch the whole top half sinks, and how far is scored below, so judge the arms from the shoulders
      const dy = crouched && /^[we]/.test(k) ? (me['s' + k[1]].y - target['s' + k[1]].y) : crouched && k === 'nose' ? me.nose.y - target.nose.y : 0;
      const far = Math.hypot(me[k].x - target[k].x, me[k].y - dy - target[k].y), s = clamp(2 - far / reach, 0, 1), w = WEIGHT[k] * (asked ? 1 : level.rest) * (me[k].v < .25 ? .4 : 1);
      ok[k] = far < reach * 1.45; sum += s * w; all += w; fine += w * clamp(1 - far / reach / 2, 0, 1); if ((asked || level.strict) && /^[wa]/.test(k) && me[k].v >= .25) least = Math.min(least, s + (k[0] === 'w' ? level.soft || 0 : 0));
    }
    if (crouched) { const s = clamp(((still.nose.y - me.nose.y) / drop) / level.crouch, 0, 1), w = p.arms === false ? 3 : 1.4; sum += s * s * w; all += w; fine += s * s * w; ok.low = s > .8; }
    const score = all ? sum / all : 0, need = level.pass * (1 - slack * level.ease); return { score, neat: all ? fine / all : 0, ok, need, pass: score >= need && least >= level.must * (1 - slack * .6) };
  }

  // The shape of the hole: how far a point is outside the body in this pose (minus is inside).
  const PARTS = [['sL', 'eL', .062], ['eL', 'wL', .066], ['sR', 'eR', .062], ['eR', 'wR', .066], ['hL', 'kL', .078], ['kL', 'aL', .07], ['hR', 'kR', .078], ['kR', 'aR', .07], ['sL', 'sR', .07], ['hL', 'hR', .09]];
  function outside(j) {
    const c = (a, b) => ({ x: (j[a].x + j[b].x) / 2, y: (j[a].y + j[b].y) / 2 }), chest = c('sL', 'sR'), seat = c('hL', 'hR'), up = { x: j.nose.x - chest.x, y: j.nose.y - chest.y }, n = Math.hypot(up.x, up.y) || 1, ux = up.x / n, uy = up.y / n, crown = { x: j.nose.x + ux * .16, y: j.nose.y + uy * .16 };
    const segs = [...PARTS.map(([a, b, r]) => [j[a], j[b], r]), [chest, seat, .15], [j.nose, crown, .17], [{ x: crown.x - uy * .15, y: crown.y + ux * .15 }, { x: crown.x + uy * .15, y: crown.y - ux * .15 }, .1]]; // the last one is for the hat
    return (x, y) => { let best = 9; for (const [a, b, r] of segs) { const dx = b.x - a.x, dy = b.y - a.y, k = clamp(((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1), d = Math.hypot(x - a.x - dx * k, y - a.y - dy * k) - r; if (d < best) best = d; } return best; };
  }
  const course = (level, rnd = Math.random) => { const bag = []; while (bag.length < level.walls) { const mixd = level.poses.slice().sort(() => rnd() - .5); bag.push(...mixd.filter(id => id !== bag[bag.length - 1])); } const list = [...level.first, ...bag.filter(id => !level.first.includes(id))].slice(0, level.walls);
    return list.map((id, i) => ({ pose: BY[id], flip: rnd() < .5, shift: level.sidestep && i > 1 ? [-1, 0, 1][Math.floor(rnd() * 3)] * level.sidestep : 0 })); };

  root.Poses = { POSES, BY, LEVELS, KEYS, MARK, AVERAGE, build, read, measure, fit, outside, course, clamp, mix };
  if (typeof module !== 'undefined') module.exports = root.Poses;
})(typeof window !== 'undefined' ? window : globalThis);
