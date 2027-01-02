// Stomp Island: does the tracker tell the moves apart? Uses made-up skeletons, not recordings of anyone.
const test = require('node:test'), assert = require('node:assert'), { P, ASPECT, landmarks } = require('./player.js'), Moves = require('../site/shared/moves.js');
const stand = P.build(P.STAND), bump = (t, from, len) => t < from || t > from + len ? 0 : Math.sin(Math.PI * (t - from) / len);
function play(seconds, at, ease = 1.05) {
  const m = new Moves(); m.hands = false; m.ease = ease; let now = 1000; const step = f => { const lm = landmarks(...f); m.update(lm, lm, ASPECT, now); now += 33; };
  for (let i = 0; i < 90; i++) step([stand]); assert.equal(m.phase, 'go', 'standing still should start the game');
  let ran = 0, n = 0; for (let t = 0; t < seconds; t += .033) { step(at(t)); n++; if (m.on.run) ran++; } return { ...m.count, ran: ran / n };
}
const running = (t, size) => { const s = Math.sin(t * 2 * Math.PI * 1.7), L = Math.max(0, s) * size, R = Math.max(0, -s) * size; return { aL: L, kL: L * .6, aR: R, kR: R * .6 }; };

test('standing still does nothing', () => { const c = play(5, () => [stand]); for (const k of Moves.NAMES) assert.equal(c[k], 0, k); });
test('big and small steps both count as running', () => { for (const size of [.2, .09]) assert.ok(play(6, t => [stand, { lift: running(t, size) }]).ran > .8, `steps of ${size}`); });
test('swaying does not hide a run', () => assert.ok(play(6, t => [stand, { lift: running(t, .12), x: .1 * Math.sin(t * 3) }]).ran > .8));
test('running is not jumping', () => assert.equal(play(6, t => [stand, { lift: running(t, .2) }]).jump, 0));
test('five jumps are five jumps', () => assert.equal(play(10, t => [stand, { y: .12 * bump(t % 2, .6, .45) }]).jump, 5));
test('ducking down counts once', () => { const low = P.build(P.every(P.LEVELS.big).find(p => p.l[2] < .8 && p.r[2] < .8) || P.STAND), mix = k => Object.fromEntries(P.KEYS.map(q => [q, { x: P.mix(stand[q].x, low[q].x, k), y: P.mix(stand[q].y, low[q].y, k) }])); const c = play(4, t => [mix(Math.min(1, 1.6 * bump(t, .8, 1.6)))]); assert.equal(c.duck, 1); });
test("a step to the player's own left is left", () => { const c = play(3, t => [stand, { x: -.35 * Math.min(1, 1.6 * bump(t, .6, 1.2)) }]); assert.equal(c.left, 1); assert.equal(c.right, 0); });
