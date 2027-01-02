// The poses, the holes they make, and how well a player fits one. No drawing and no camera code in here.
// Lengths are shares of the player's own nose-to-ankle height. The middle of the hips is x = 0 and the floor is y = 0.
// L is the left side of the screen, which is also the player's own left, as in a mirror.
(function (root) {
  const RAD = Math.PI / 180, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k;
  const AVERAGE = { shoulders: .13, hips: .065, trunk: .337, upper: .19, fore: .165, thigh: .27, shin: .27, neck: .12 };
  const KEYS = ['nose', 'sL', 'sR', 'eL', 'eR', 'wL', 'wR', 'hL', 'hR', 'kL', 'kR', 'aL', 'aR'], MARK = { nose: 0, sL: 11, sR: 12, eL: 13, eR: 14, wL: 15, wR: 16, hL: 23, hR: 24, kL: 25, kR: 26, aL: 27, aR: 28 };

  // A pose is an arm shape and a leg shape put together, so a few dozen shapes make hundreds of poses.
  // Arms are [upper, lower] and legs are [thigh, shin, how long the thigh looks]. Angles are in degrees from straight down,
  // swinging outwards: 90 is straight out to the side, 180 is straight up, and a minus points inwards.
  // who: g is for grown-ups, b for around five and l for around three. hard runs from 0 to about 0.6.
  const UP = [170, 172], OUT = [90, 90], HIGH = [126, 126], LOW = [48, 48], MUSCLE = [90, 178], HANG = [90, 2], HEAD = [118, -124], HIP = [50, -52], REST = [8, 6];
  const ARMS = [
    ['tower', UP, UP, 'Tower', 'Both arms up high', 'gbl', .05], ['plane', OUT, OUT, 'Aeroplane', 'Arms straight out', 'gbl', .05], ['star', HIGH, HIGH, 'Star', 'Arms up and out', 'gbl', .05],
    ['strong', MUSCLE, MUSCLE, 'Pirate', 'Show your muscles', 'gbl', .1], ['crown', HEAD, HEAD, 'King', 'Hands on your head', 'gbl', .12], ['wave', UP, REST, 'Sailor', 'Wave one arm up high', 'gbl', .1],
    ['diver', [163, 196], [163, 196], 'Diver', 'Hands together above your head', 'gb', .22], ['penguin', LOW, LOW, 'Penguin', 'Arms low and out', 'gb', .2], ['cactus', [34, 166], [34, 166], 'Cactus', 'Elbows in, hands up', 'gb', .25],
    ['scarecrow', HANG, HANG, 'Scarecrow', 'Elbows out, hands hanging down', 'gb', .28], ['robot', MUSCLE, HANG, 'Robot', 'One hand up, one hand down', 'gb', .28], ['sign', UP, OUT, 'Signpost', 'One arm up, one arm out', 'gb', .22],
    ['disco', HIGH, LOW, 'Dancer', 'Point up high and down low', 'gb', .3], ['police', OUT, MUSCLE, 'Traffic Officer', 'One arm out, one hand up', 'gb', .3], ['cheer', UP, MUSCLE, 'Cheerleader', 'One arm up, one big muscle', 'gb', .32],
    ['monkey', HEAD, LOW, 'Monkey', 'One hand on your head, one arm low', 'gb', .34], ['swimmer', UP, LOW, 'Swimmer', 'One arm up, one arm low', 'gb', .26], ['genie', HEAD, OUT, 'Genie', 'One hand on your head, one arm out', 'gb', .34],
    ['teapot', HIP, [98, 152], 'Teapot', 'One hand on your hip, and pour', 'gb', .38], ['archer', OUT, [98, -92], 'Archer', 'Pull back the bow', 'gb', .42], ['bird', HIGH, OUT, 'Parrot', 'One wing up, one wing out', 'g', .36],
    ['waiter', [72, 164], HIP, 'Waiter', 'Carry a tray, hand on your hip', 'g', .44], ['captain', HIP, HIP, 'Captain', 'Hands on your hips', 'g', .36], ['lamp', HEAD, MUSCLE, 'Lamp', 'One hand on your head, one muscle', 'g', .42],
    ['clock', UP, HANG, 'Clock', 'One arm up, one hand hanging', 'g', .42], ['hug', [20, -120], [20, -120], 'Egg', 'Small like an egg', 'gbl', .05]
  ].map(([id, L, R, noun, say, who, hard]) => ({ id, L, R, noun, say, who, hard }));
  const LEGS = [
    ['', [4, 4], [4, 4], '', '', 'gbl', 0], ['wide', [20, 20], [20, 20], 'Wide', 'feet wide apart', 'gbl', .08], ['tiny', [20, -6, .3], [20, -6, .3], 'Tiny', 'crouch down small', 'gbl', .14],
    ['dancing', [44, -14], [3, 3], 'Dancing', 'lift one knee', 'gb', .28], ['wobbly', [46, -52], [1, 1], 'Wobbly', 'stand on one leg', 'gb', .32], ['crabby', [62, -8], [62, -8], 'Crabby', 'bend your knees out', 'gb', .3],
    ['leaning', [3, 3], [6, 6], 'Leaning', 'lean to the side', 'gb', .34, 16], ['giant', [31, 31], [31, 31], 'Giant', 'feet very wide apart', 'g', .28], ['surfing', [56, 0], [40, 40], 'Surfing', 'bend one knee', 'g', .46],
    ['kicking', [58, 58], [-3, -3], 'Kicking', 'one leg out to the side', 'g', .56, 10]
  ].map(([id, l, r, adj, say, who, hard, lean = 0]) => ({ id, l, r, adj, say, who, hard, lean }));
  // Some pairs are old friends with a name of their own.
  const KNOWN = { 'star+wide': 'Starfish', 'strong+crabby': 'Crab', 'plane+wobbly': 'Flamingo', 'diver+wobbly': 'Tree', 'tower+leaning': 'Banana', 'diver+leaning': 'Bendy Tree', 'plane+surfing': 'Surfer', 'hug+tiny': 'Tiny Egg', 'crown+tiny': 'Mushroom', 'disco+kicking': 'Karate', 'tower+tiny': 'Frog', 'star+crabby': 'Spider', 'penguin+': 'Penguin', 'tower+wide': 'Rocket', 'star+tiny': 'Flower', 'plane+crabby': 'Sumo', 'scarecrow+wobbly': 'Puppet' };
  const pose = (arm, leg) => { const name = (KNOWN[arm.id + '+' + leg.id] || `${leg.adj} ${arm.noun}`.trim()) + '!'; return { id: `${arm.id}+${leg.id}`, arm: arm.id, leg: leg.id, word: name, say: `${name} ${arm.say}${leg.say ? ', and ' + leg.say : ''}!`, L: arm.L, R: arm.R, l: leg.l, r: leg.r, lean: leg.lean, hard: arm.hard + leg.hard, arms: arm.id === 'hug' ? false : undefined, even: '' + arm.L === '' + arm.R && '' + leg.l === '' + leg.r && !leg.lean }; };
  const STAND = { id: 'stand', word: '', say: '', L: [7, 5], R: [7, 5], l: [4, 4], r: [4, 4], lean: 0 };

  // Who is playing decides the poses, the pace, and how close is close enough.
  //  reach: how far a hand or foot may be from its place for full marks; twice that scores nothing. pass: how much of the
  //  pose has to be right. must: the least that any one raised hand or foot can score, so a forgotten leg does not slip by.
  //  peak: how hard the last walls get. soft makes the limit easier for hands than for feet. strict also checks the hands and feet that the pose leaves alone.
  //  neat: how exact a match earns two and three stars. ease: how much easier it gets as the hole grows.
  //  gap: how much wider than the body the hole is cut. wait: how long a wall stands still for, while its hole slowly grows.
  const LEVELS = {
    grown: { who: 'g', kind: 'rumble', name: 'Captain Rumble', walls: 10, reach: .095, pass: .78, must: .4, strict: true, gap: .045, rest: .35, time: [8.5, 4.8], ease: 0, neat: [.74, .86], wait: 0, hold: 0, sidestep: .24, mirror: false, crouch: .72, peak: 1 },
    big: { who: 'b', kind: 'chomp', name: 'Chomp', walls: 8, reach: .125, pass: .62, must: .5, soft: .25, gap: .1, rest: .12, time: [11, 8.5], ease: .12, neat: [.66, .82], wait: 6, hold: .55, sidestep: 0, mirror: true, crouch: .55, peak: .6 },
    little: { who: 'l', kind: 'pip', name: 'Pip', walls: 6, reach: .2, pass: .52, must: .05, gap: .16, rest: 0, time: [10, 10], ease: .4, neat: [0, .8], wait: 8, hold: .35, sidestep: 0, mirror: true, crouch: .38, kind_: true, peak: .26 }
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
    const reach = level.reach * (1 + slack * level.ease * 1.5), still = build(STAND, b, false, shift); let sum = 0, all = 0, least = 1, fine = 0; const ok = {};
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
  // Every pose a level can ask for. A pose that standing still would pass is left out, even once its hole has grown.
  const every = level => level.all ||= ARMS.flatMap(arm => LEGS.filter(leg => arm.who.includes(level.who) && leg.who.includes(level.who) && (arm.id === 'hug') <= (leg.id === 'tiny')).map(leg => pose(arm, leg))).filter(p => {
    const still = build(STAND); return [false, true].every(flip => [0, level.kind_ ? 0 : 1].every(slack => !fit(still, p, build(p, AVERAGE, flip), level, AVERAGE, 0, slack).pass));
  });
  // One round: easy poses first, harder ones later, no arms twice, and nothing from the last few rounds if it can be helped.
  function course(level, r, recent = []) {
    const list = []; let left = every(level);
    for (let i = 0; i < level.walls; i++) {
      const aim = .05 + (level.peak - .05) * (i / (level.walls - 1)) ** 1.1, before = list[i - 1];
      const weight = p => Math.exp(-(((p.hard - aim) / .13) ** 2)) * (recent.includes(p.id) ? .04 : 1) * (before && before.pose.leg === p.leg ? .25 : 1) * (before && before.pose.arm === p.arm ? 0 : list.some(q => q.pose.arm === p.arm) ? .12 : 1) + 1e-9;
      const p = r.weigh(left, weight); left = left.filter(q => q !== p);
      list.push({ pose: p, flip: !p.even && r.chance(.5), shift: level.sidestep && i > 1 ? r.pick([-1, 0, 1]) * level.sidestep : 0 });
    }
    return list;
  }

  root.Poses = { ARMS, LEGS, STAND, LEVELS, pose, every, KEYS, MARK, AVERAGE, build, read, measure, fit, outside, course, clamp, mix };
  if (typeof module !== 'undefined') module.exports = root.Poses;
})(typeof window !== 'undefined' ? window : globalThis);
