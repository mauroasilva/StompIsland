// Stomp Island: thousands of planned runs. Can every one be played, and are they all different?
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const C = require('../site/stomp/course.js'), Rand = require('../site/shared/random.js'), SITE = path.join(__dirname, '..', 'site');
const runs = (who, n, f) => { for (let s = 0; s < n; s++) f(C.course(who, new Rand(s)), s); };
const gaps = (c, base) => c.items.slice(1).map((q, i) => (q.s - c.items[i].s) / base);

for (const who of ['big', 'little']) {
  const P = C.RULES[who];
  test(`${who}: every run has all the moves, a fair length and three places`, () => runs(who, 2000, (c, s) => {
    assert.ok(c.items.length >= P.count[0] && c.items.length <= P.count[1], `seed ${s}`); assert.equal(new Set(c.places).size, 3);
    for (const m of P.moves) assert.ok(c.items.some(q => q.type === m), `seed ${s} never asks for ${m}`); assert.ok(c.items.every(q => P.moves.includes(q.type)));
    assert.ok(P.easy.includes(c.items[0].type), 'starts with an easy move'); const secs = c.total / P.base; assert.ok(secs > 40 && secs < 95, `seed ${s} lasts ${secs} s`);
  }));
  test(`${who}: never the same move twice running, and always time to react`, () => runs(who, 2000, (c, s) => gaps(c, P.base).forEach((g, i) => {
    const q = c.items[i + 1]; assert.notEqual(q.type, c.items[i].type, `seed ${s}`); assert.ok(g >= (q.combo ? C.COMBO : P.gap[1] - .26) - 1e-6, `seed ${s}: ${g.toFixed(2)} s`); if (q.combo) assert.ok(who === 'big' && i > 4 && ![q.type, c.items[i].type].some(t => t === 'punch' || t === 'kick'), `seed ${s}`);
  })));
  test(`${who}: obstacles suit the place they stand in, and coins lie on the path`, () => runs(who, 500, c => {
    for (const q of c.items) assert.ok(C.fits(C.kindOf(q.type), q.look, c.places[Math.floor(q.s / c.total * 3)]), `${q.look} in ${c.places}`);
    c.coins.forEach(([s, x, y], i) => { assert.ok(s > 0 && s < c.total && Math.abs(x) < 3 && y > 0 && y < 4); assert.ok(!i || s >= c.coins[i - 1][0]); }); assert.ok(c.coins.length > 30);
  }));
  test(`${who}: the same seed gives the same run, and a new seed a new one`, () => {
    const text = s => JSON.stringify(C.course(who, new Rand(s))); assert.equal(text(7), text(7));
    const moves = new Set(), looks = new Set(); runs(who, 400, c => { moves.add(c.items.map(q => q.type).join()); looks.add(c.places + c.items.map(q => q.look).join()); }); assert.ok(moves.size > 340, `${moves.size} orders of moves`); assert.equal(looks.size, 400);
  });
}
test('a new run avoids the places of the last one', () => { for (let s = 0; s < 300; s++) { const last = C.course('big', new Rand(s)).places; assert.ok(C.course('big', new Rand(s + 999), last).places.every(p => !last.includes(p))); } });
test('every place has at least two obstacles for each move', () => { for (const p of C.PLACES) for (const k in C.LOOKS) assert.ok(Object.keys(C.LOOKS[k]).filter(l => C.fits(k, l, p)).length > 1, `${k} in ${p}`); });
test('every planned obstacle and place has a model, and it leaves room for the move', () => {
  const THREE = require('../site/shared/three.min.js'), box = { THREE, console, Math }; box.window = box; vm.createContext(box);
  for (const f of ['shared/world.js', 'stomp/places.js']) vm.runInContext(fs.readFileSync(path.join(SITE, f), 'utf8'), box);
  const { OB, PLACES, BITS, place, VIEWS, FRIENDS, CHESTS } = box.Places;
  assert.deepEqual(Object.keys(PLACES).sort(), [...C.PLACES].sort()); for (const p of C.PLACES) { const q = place(p); assert.ok(q.props.length > 4 && q.slabs.length === 2); for (const i of q.low || []) assert.ok(q.props[i], p); }
  for (const k in C.LOOKS) {
    assert.deepEqual(Object.keys(OB[k]).sort(), Object.keys(C.LOOKS[k]).sort(), k);
    for (const look in C.LOOKS[k]) for (const way of k === 'side' ? ['left', 'right'] : [k]) {
      const m = OB[k][look](way), size = new THREE.Box3(), parts = []; for (let t = 0; t < 6; t += .25) { m.userData.tick?.(t); m.updateMatrixWorld(true); size.union(new THREE.Box3().setFromObject(m)); m.traverse(o => { if (o.isMesh) parts.push(new THREE.Box3().setFromObject(o)); }); }
      if (k === 'jump') assert.ok(size.max.y < 2.1, `${look} is ${size.max.y.toFixed(1)} tall`);
      if (k === 'punch' || k === 'kick') { assert.ok(BITS[look], look); assert.ok(size.max.x - size.min.x > 5, `${look} leaves a way round`); }
      if (k === 'side') { const pos = []; m.children[0].geometry.attributes.position.array.forEach((v, i) => i % 3 || pos.push(v)); const k2 = way === 'left' ? 1 : -1; assert.ok(Math.min(...pos.map(x => x * k2)) > -1, `${look} blocks the way out`); }
    }
  }
  for (const f of [...VIEWS, ...FRIENDS]) assert.ok(f()); for (const c of CHESTS) assert.ok(box.World.OB.chest(...c));
});
