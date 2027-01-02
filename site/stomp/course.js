// Plans a run of Stomp Island from a seed: which places it crosses, which obstacles stand where, and where the coins lie.
// Nothing here draws anything, so the tests can plan thousands of runs and check that every one can be played.
(function (root) {
  const PLACES = ['beach', 'jungle', 'volcano', 'snow', 'candy', 'desert', 'autumn', 'glow', 'reef', 'meadow'], ANY = '*';
  // Every obstacle, by the move that beats it, with the places it belongs to. The models are in places.js.
  const LOOKS = {
    jump: { log: 'beach jungle autumn meadow glow', serpent: 'beach reef glow', hurdle: ANY, fence: 'meadow autumn snow desert', lava: 'volcano', puddle: 'jungle glow autumn meadow', candybar: 'candy', snowbank: 'snow', cacti: 'desert', croc: 'jungle reef', pineapples: 'beach desert candy' },
    duck: { ptero: 'beach jungle volcano desert', bunting: ANY, bees: 'meadow autumn candy', cloud: 'snow volcano desert reef', octopus: 'reef beach', bananas: 'jungle beach', bats: 'glow volcano autumn', icicles: 'snow', sweets: 'candy' },
    side: { rocks: ANY, crab: 'beach reef desert', cannon: 'beach volcano', cactus: 'desert', snowmen: 'snow', pumpkins: 'autumn meadow', mushrooms: 'glow jungle autumn', cakes: 'candy', turtle: 'reef meadow beach jungle' },
    punch: { crates: ANY, ice: 'snow reef', presents: 'snow candy', sandcastle: 'beach desert', cheese: 'meadow candy', hay: 'meadow autumn', jelly: 'candy reef glow', stones: 'volcano jungle glow desert' },
    kick: { barrels: ANY, beachballs: 'beach reef candy', gourds: 'autumn meadow', snowballs: 'snow', coconuts: 'beach jungle', boulders: 'volcano desert', puffballs: 'glow jungle', gumballs: 'candy', melons: 'meadow beach' }
  };
  // Distances are in blocks: base is the running speed in blocks a second, and gap the seconds between obstacles, at the start and at the end of a run.
  const RULES = {
    big: { base: 8, moves: ['jump', 'duck', 'punch', 'kick', 'left', 'right'], easy: ['jump', 'duck', 'punch'], count: [13, 16], gap: [5.1, 4.1], combos: 2, tough: .45, lanes: 2.2 },
    little: { base: 6.2, moves: ['jump', 'duck', 'punch', 'kick'], easy: ['jump', 'punch'], count: [8, 10], gap: [5.9, 5.3], combos: 0, tough: 0, lanes: .9 }
  };
  const QUICK = ['jump', 'duck', 'left', 'right'], COMBO = 3.2; // moves that can follow each other fast, and how fast
  const FIRST = ['Wobbly', 'Giggly', 'Sneezy', 'Bouncy', 'Soggy', 'Sleepy', 'Jolly', 'Ticklish', 'Rumbly', 'Squeaky', 'Wiggly', 'Snoring', 'Secret', 'Stompy', 'Dizzy', 'Sticky', 'Whistling', 'Hiccup'], SECOND = ['Pineapple', 'Banana', 'Biscuit', 'Pickle', 'Coconut', 'Noodle', 'Turnip', 'Parrot', 'Dinosaur', 'Waffle', 'Sock', 'Potato', 'Pudding', 'Bubble', 'Pancake', 'Carrot', 'Teapot', 'Custard'];

  const fits = (type, look, place) => { const where = LOOKS[type][look]; return where === ANY || where.split(' ').includes(place); };
  const kindOf = type => type === 'left' || type === 'right' ? 'side' : type;

  // The coins on a free stretch: n coins from s, as [s, x, y].
  const TRAILS = {
    line: (r, w) => { const x = r.pick([-w, 0, 0, w]); return () => [x, .5]; }, zigzag: (r, w) => { const k = r.pick([-1, 1]); return i => [k * (Math.floor(i / 2) % 2 ? w : -w), .5]; }, snake: (r, w) => { const a = r.range(0, 6); return i => [Math.sin(i * .8 + a) * w, .5]; },
    hop: () => (i, n) => [0, .5 + Math.sin(i / (n - 1) * Math.PI) * 2.4], drift: (r, w) => { const k = r.pick([-1, 1]); return (i, n) => [k * (i / (n - 1) * 2 - 1) * w, .5]; }, pairs: (r, w) => i => [i % 2 ? w * .6 : -w * .6, .5]
  };

  function course(who, r, avoid = []) {
    const P = RULES[who], left = PLACES.filter(p => !avoid.includes(p)), places = r.shuffle(left.length > 2 ? left : PLACES).slice(0, 3), n = r.int(...P.count);
    // The moves: all of them once, starting with an easy one, then a mix that never asks for the same one twice running.
    const start = r.pick(P.easy), types = [start, ...r.shuffle(P.moves.filter(m => m !== start))], used = m => types.filter(t => t === m).length;
    while (types.length < n) types.push(r.weigh(P.moves.filter(m => m !== types[types.length - 1]), m => 1 / used(m) ** 2));
    // Where they stand: the gaps shrink as the run goes on, with the odd long stretch full of coins and, late on, two moves close together.
    const long = new Set(r.shuffle([...Array(n - 3).keys()].map(i => i + 2)).slice(0, who === 'big' ? 2 : 1)), near = new Set();
    for (let i = Math.ceil(n * .55); i < n && near.size < P.combos; i++) if (QUICK.includes(types[i]) && QUICK.includes(types[i - 1]) && !near.has(i - 1) && !long.has(i) && r.chance(.6)) near.add(i);
    let s = P.base * 6.5; const items = [], coins = [];
    types.forEach((type, i) => {
      if (i) { const k = i / (n - 1), secs = near.has(i) ? COMBO : P.gap[0] + (P.gap[1] - P.gap[0]) * k + r.range(-.25, .25) + (long.has(i) ? 1.4 : 0); s += secs * P.base; }
      items.push({ type, s, combo: near.has(i), hits: (type === 'punch' || type === 'kick') && i > 5 && r.chance(P.tough) ? 2 : 1 });
    });
    const total = s + P.base * P.gap[1] + 4, zone = at => Math.min(2, Math.floor(at / total * 3)), seen = {};
    for (const q of items) { const kind = kindOf(q.type), place = places[zone(q.s)]; q.look = r.weigh(Object.keys(LOOKS[kind]).filter(l => fits(kind, l, place)), l => (LOOKS[kind][l] === ANY ? 1 : 3) / (1 + 5 * (seen[l] || 0))); seen[q.look] = (seen[q.look] || 0) + 1; }
    // The coins: a trail on each free stretch, and some at the obstacle itself to show the way over, under or around it.
    items.forEach((q, i) => {
      const from = i ? items[i - 1].s + 5 : P.base * 1.5, room = q.s - P.base * 2.2 - from, many = Math.min(long.has(i) ? 16 : r.int(5, 8), Math.floor(room / 1.35) + 1);
      if (many >= 4) { const f = TRAILS[r.pick(Object.keys(TRAILS))](r, P.lanes); for (let k = 0; k < many; k++) coins.push([from + k * 1.35, ...f(k, many)]); }
      if (q.type === 'jump') for (let k = 0; k < 5; k++) coins.push([q.s - 2.4 + k * 1.2, 0, 2.6 + Math.sin(k / 4 * Math.PI) * 1.2]);
      if (q.type === 'left' || q.type === 'right') for (let k = 0; k < 3; k++) coins.push([q.s - 1.3 + k * 1.3, q.type === 'left' ? -2.4 : 2.4, .5]);
      if (q.type === 'duck' && r.chance(.6)) for (let k = 0; k < 3; k++) coins.push([q.s - 1.3 + k * 1.3, 0, .4]);
    });
    coins.sort((a, b) => a[0] - b[0]);
    return { seed: r.seed, who, name: `${r.pick(FIRST)} ${r.pick(SECOND)} Island`, places, items, coins, total, sky: r.next(), view: r.next(), friend: r.next(), chest: r.next(), key: r.int(-3, 4) };
  }
  root.Course = { PLACES, LOOKS, RULES, COMBO, course, fits, kindOf }; if (typeof module !== 'undefined') module.exports = root.Course;
})(typeof window !== 'undefined' ? window : globalThis);
