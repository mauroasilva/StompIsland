// Wiggle Wall: are the three levels as strict, and as kind, as they should be?
const test = require('node:test'), assert = require('node:assert'), { P } = require('./player.js');
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, bell = () => Math.sqrt(-2 * Math.log(rnd())) * Math.cos(6.2832 * rnd());
const off = (p, deg) => { const a = q => q.map(v => v + bell() * deg), l = q => [q[0] + bell() * deg * .4, q[1] + bell() * deg * .4, q[2] ?? 1]; return { ...p, L: a(p.L), R: a(p.R), l: l(p.l), r: l(p.r) }; };
const passes = (level, id, deg, tries = 200) => { const p = P.BY[id], target = P.build(p); let n = 0; for (let i = 0; i < tries; i++) n += P.fit(P.build(off(p, deg)), p, target, level).pass; return n / tries; };
const mean = (level, deg) => { const ids = [...level.first, ...level.poses]; return ids.reduce((s, id) => s + passes(level, id, deg), 0) / ids.length; };

test('a perfect pose always gets through', () => { for (const L of Object.values(P.LEVELS)) for (const id of [...L.first, ...L.poses]) assert.ok(passes(L, id, 0, 1) === 1, id); });
test('standing still never gets through a fresh wall', () => { const still = P.build(P.BY.stand); for (const L of Object.values(P.LEVELS)) for (const id of [...L.first, ...L.poses]) for (const flip of [false, true]) assert.ok(!P.fit(still, P.BY[id], P.build(P.BY[id], P.AVERAGE, flip), L).pass, `${L.name}: ${id}`); });
test('each level forgives more than the one above it', () => {
  const { grown, big, little } = P.LEVELS, at = [grown, big, little].map(L => mean(L, 30));
  assert.ok(at[0] + .1 < at[1] && at[1] < at[2] + .001, at.map(v => v.toFixed(2)).join(' < '));
  assert.ok(mean(grown, 10) > .95, 'a grown-up who is nearly right gets through'); assert.ok(mean(big, 20) > .95, 'so does a five-year-old who is roughly right'); assert.ok(mean(little, 30) > .95, 'and a three-year-old who has the idea');
});
test('a round has the right number of walls and never repeats a pose back to back', () => { for (const L of Object.values(P.LEVELS)) for (let i = 0; i < 50; i++) { const c = P.course(L); assert.equal(c.length, L.walls); c.forEach((w, k) => assert.ok(!k || w.pose.id !== c[k - 1].pose.id)); } });
