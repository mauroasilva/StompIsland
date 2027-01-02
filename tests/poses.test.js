// Wiggle Wall: are the three levels as strict, and as kind, as they should be? And is every round playable, and different?
const test = require('node:test'), assert = require('node:assert'), { P } = require('./player.js'), Rand = require('../site/shared/random.js'), Skins = require('../site/wall/skins.js');
const r = new Rand(11), bell = () => Math.sqrt(-2 * Math.log(r.next() + 1e-9)) * Math.cos(6.2832 * r.next()), LEVELS = Object.values(P.LEVELS);
const off = (p, deg) => { const a = q => q.map(v => v + bell() * deg), l = q => [q[0] + bell() * deg * .4, q[1] + bell() * deg * .4, q[2] ?? 1]; return { ...p, L: a(p.L), R: a(p.R), l: l(p.l), r: l(p.r) }; };
const passes = (level, p, deg, tries) => { const target = P.build(p); let n = 0; for (let i = 0; i < tries; i++) n += P.fit(P.build(off(p, deg)), p, target, level).pass; return n / tries; };
const mean = (level, deg) => { const all = P.every(level); return all.reduce((s, p) => s + passes(level, p, deg, Math.ceil(2400 / all.length)), 0) / all.length; };

test('a perfect pose always gets through, either way round', () => { for (const L of LEVELS) for (const p of P.every(L)) for (const flip of [false, true]) { const t = P.build(p, P.AVERAGE, flip); assert.ok(P.fit(t, p, t, L).pass, `${L.name}: ${p.word}`); } });
test('standing still never gets through a fresh wall', () => { const still = P.build(P.STAND); for (const L of LEVELS) for (const p of P.every(L)) for (const flip of [false, true]) assert.ok(!P.fit(still, p, P.build(p, P.AVERAGE, flip), L).pass, `${L.name}: ${p.word}`); });
test('each level forgives more than the one above it', () => {
  const { grown, big, little } = P.LEVELS, at = [grown, big, little].map(L => mean(L, 30));
  assert.ok(at[0] + .1 < at[1] && at[1] < at[2] + .01, at.map(v => v.toFixed(2)).join(' < '));
  assert.ok(mean(grown, 10) > .95, 'a grown-up who is nearly right gets through'); assert.ok(mean(big, 20) > .95, 'so does a five-year-old who is roughly right'); assert.ok(mean(little, 30) > .95, 'and a three-year-old who has the idea');
});
test('the younger the player, the easier the poses', () => { const top = LEVELS.map(L => Math.max(...P.every(L).map(p => p.hard))); assert.ok(top[0] >= top[1] && top[1] > top[2], top.join(', ')); });
test('every pose has its own name', () => { for (const L of LEVELS) { const names = P.every(L).map(p => p.word); assert.equal(new Set(names).size, names.length); } });
test('a round has the right number of walls, never repeats a pose, and starts easier than it ends', () => {
  for (const L of LEVELS) { let first = 0, last = 0; for (let i = 0; i < 300; i++) { const c = P.course(L, new Rand(i)), ids = c.map(w => w.pose.id); assert.equal(c.length, L.walls); assert.equal(new Set(ids).size, ids.length, ids.join(' ')); first += c[0].pose.hard; last += c[c.length - 1].pose.hard; } assert.ok(first < last, L.name); }
});
test('the same seed gives the same round, and a new seed a new one', () => {
  for (const L of LEVELS) { const ids = s => P.course(L, new Rand(s)).map(w => w.pose.id).join(' '); assert.equal(ids(5), ids(5)); assert.ok(new Set(Array.from({ length: 300 }, (_, i) => ids(i))).size > 295); }
});
test('poses from the last round rarely come straight back', () => { for (const L of LEVELS) { let again = 0; for (let i = 0; i < 300; i++) { const seen = P.course(L, new Rand(i)).map(w => w.pose.id); again += P.course(L, new Rand(i + 999), seen).filter(w => seen.includes(w.pose.id)).length; } assert.ok(again / 300 / L.walls < .06, `${L.name}: ${again} in 300 rounds`); } });
test('every wall design fills the wall with real colours, and changes from one time to the next', () => {
  assert.ok(Skins.names.length >= 50);
  for (const n of Skins.names) { const walls = Array.from({ length: 12 }, (_, s) => Skins.paint(n, new Rand(s))); for (const w of walls) { assert.equal(w.colours.length, Skins.WIDE * Skins.HIGH); for (const c of [...w.colours, w.rim]) assert.match(c, /^#[0-9a-f]{6}$/i, n); } assert.ok(new Set(walls.map(w => w.colours.join())).size > 1, `${n} always looks the same`); }
});
