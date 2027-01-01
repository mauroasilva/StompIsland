// Scenes, walls and screens. poses.js decides whether a pose fits; this file shows it.
{
Sound.tune('wall'); Tracker.moves.near = 1.5;
const $ = id => document.getElementById(id), W = World, { at, group, model } = W, { build, read, measure, fit, outside, course, clamp, mix, LEVELS, KEYS } = Poses;
const rnd = (a, b) => a + Math.random() * (b - a), one = a => a[Math.floor(Math.random() * a.length)];
const K = 2.75, FLOOR = .16, CELL = .2, WIDE = 48, HIGH = 27, FAR = 48, STOP = -3.6; // K: blocks per nose-to-ankle height

// ---- stage: a pirate pier at sunset, with the walls sliding out of a dinosaur skull
const renderer = new THREE.WebGLRenderer({ canvas: $('world'), antialias: true }); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, 1, .1, 400), DUSK = '#ffbfa6';
scene.background = new THREE.Color(DUSK); scene.fog = new THREE.Fog(DUSK, 44, 120);
const sun = new THREE.DirectionalLight('#ffe9c9', .58); sun.position.set(-8, 15, 11); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 10, bottom: -16, near: 1, far: 50 }); sun.shadow.bias = -.0015; sun.target.position.set(0, 0, -3);
scene.add(new THREE.HemisphereLight('#fff4ee', '#b98aa6', .7), sun, sun.target);
const sea = new THREE.Mesh(new THREE.PlaneGeometry(300, 200, 1, 60), W.bend(new THREE.MeshLambertMaterial({ color: '#1f9fb8' }))); sea.rotation.x = -Math.PI / 2; sea.position.set(0, -1.5, -75); scene.add(sea);
const planks = []; for (let i = 0; i < 78; i++) planks.push([0, -.1, 6 - i * .9, 7, .24, .84, ['#b9794a', '#ad6e42', '#c2834f'][i % 3]]); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) planks.push([s * 3.3, -2, 4 - i * 8, .5, 2, .5, '#7d4b2c']);
const pier = model(planks); pier.castShadow = false; scene.add(pier);
const posts = []; for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { const z = 1 - i * 8; posts.push([s * 5.5, -2, z, .36, 5.2, .36, '#7d4b2c'], [s * 5.5, 3.2, z, .9, .16, .9, '#34164a'], [s * 5.5, 2.4, z, .6, .8, .6, '#ffd766'], [s * 5.5, 2.5, z + .32, .3, .5, .06, '#fff6d0'], [s * 5.5, 2.26, z, .8, .14, .8, '#34164a']); } scene.add(model(posts));
const BONE = '#fff3d6', SH = '#e6cfa4', DK = '#34164a';
const skull = model([[0, 7, 0, 17, 7, 7, BONE], [0, 13.6, -.6, 13, 2, 6, BONE], [-7.1, 0, 0, 2.8, 7.4, 6, BONE], [7.1, 0, 0, 2.8, 7.4, 6, BONE], [0, 0, -1.6, 11.6, 7, .4, DK], [-4.3, 9, 3.3, 3.6, 3.4, .6, DK], [4.3, 9, 3.3, 3.6, 3.4, .6, DK], [-4.3, 10, 3.7, 1.1, 1.2, .2, '#ff8a2b'], [4.3, 10, 3.7, 1.1, 1.2, .2, '#ff8a2b'], [-.9, 8, 3.4, .9, 1.5, .5, DK], [.9, 8, 3.4, .9, 1.5, .5, DK], ...[-5, -3, -1, 1, 3, 5].map((x, i) => [x, 5.6 - (i % 2) * .4, 3.2, 1.3, 1.8, .9, '#fff']), [0, 15.5, -.6, 15, 1, 6.4, '#8e1f3a'], [0, 16.5, -.6, 9, 2.2, 5.6, '#8e1f3a'], [0, 15.6, 2.8, 15.2, .5, .3, W.GOLD], [0, 17, 2.4, 2, 1.1, .3, BONE], [-7.1, 7, 3.3, 2.6, .5, .5, SH], [7.1, 7, 3.3, 2.6, .5, .5, SH]]); skull.position.set(0, -.6, -FAR - 4); skull.castShadow = false; scene.add(skull);
for (const [x, z, k, n] of [[-15, -14, 1, 3], [17, -24, 1.2, 4], [-22, -40, 1.5, 5], [26, -52, 1.6, 5], [14, 0, .8, 2]]) { const isle = model([[0, -1.8, 0, 7 * k, .9, 6 * k, '#f3c98c'], [0, -1, 0, 5 * k, .5, 4 * k, '#f9d9a2']]); isle.position.set(x, 0, z); scene.add(isle); for (let i = 0; i < n; i++) { const g = W.SCENE[0][i < 2 ? i : 2 + i % 5], m = new THREE.Mesh(g, W.solid); m.position.set(x + rnd(-1.8, 1.8) * k, -.6, z + rnd(-1.4, 1.4) * k); m.scale.setScalar(rnd(.7, 1)); m.rotation.y = rnd(0, 6); scene.add(m); } }
const ship = W.ship(); ship.position.set(-27, -2, -58); ship.rotation.y = .9; scene.add(ship); const orb = new THREE.Mesh(new THREE.BoxGeometry(15, 15, 1), new THREE.MeshBasicMaterial({ color: '#ffe9a8', fog: false })); orb.position.set(-34, 17, -150); scene.add(orb);
const clouds = [[-40, 30, -130], [18, 38, -140], [52, 26, -120]].map(p => { const c = at(W.cloud(), ...p); c.castShadow = c.receiveShadow = false; c.material.color.set('#ffe3d6'); scene.add(c); return c; });
const foam = Array.from({ length: 26 }, () => { const m = new THREE.Mesh(new THREE.BoxGeometry(rnd(1.4, 4), .12, .3), W.bend(new THREE.MeshLambertMaterial({ color: '#dff6f5' }))), x = rnd(6, 30) * one([-1, 1]); m.position.set(x, -1.42, rnd(-60, 4)); scene.add(m); return m; });
const parrot = W.parrot(); scene.add(parrot);

// ---- the player's dinosaur: a puppet whose limbs follow the joints
function puppet(kind) {
  const d = W.dino(kind), [A, B, L, S] = d.colours, mat = () => W.bend(new THREE.MeshLambertMaterial({ vertexColors: true })), inner = group(), all = group(inner), M = { body: mat(), aL: mat(), aR: mat(), lL: mat(), lR: mat() };
  const limb = (w, c, m) => model([[0, -1, 0, w, 1, w, c]], m), part = {};
  for (const s of ['L', 'R']) { const a = M['a' + s], l = M['l' + s];
    Object.assign(part, { ['u' + s]: limb(.34, A, a), ['f' + s]: limb(.3, B, a), ['g' + s]: model([[0, -.24, 0, .46, .48, .46, W.GOLD], [0, .2, 0, .4, .1, .4, W.CREAM]], a), ['t' + s]: limb(.46, A, l), ['c' + s]: limb(.4, B, l), ['b' + s]: model([[0, -.16, -.1, .5, .32, .74, A], ...[-.15, 0, .15].map(x => [x, -.16, -.5, .1, .14, .1, W.CREAM])], l) }); }
  part.trunk = model([[0, 0, 0, 1, 1, .66, A], [0, .04, -.34, .72, .84, .06, L], [0, .9, 0, .9, .12, .7, W.RED], [0, .66, .36, .18, .18, .14, S], [0, .34, .36, .18, .18, .14, S]], M.body); part.seat = model([[0, -.24, 0, .78, .46, .68, A]], M.body);
  const head = d.head, tail = d.tail; head.scale.setScalar(.72); tail.scale.setScalar(.72); head.traverse(o => { if (o.isMesh) o.material = M.body; }); Object.values(part).forEach(q => inner.add(q)); inner.add(head, tail); head.position.z = 0;
  const put = (m, a, b) => { const dx = (b.x - a.x) * K, dy = (b.y - a.y) * K; m.position.set(a.x * K, FLOOR + a.y * K, m.position.z); m.rotation.z = Math.atan2(dx, -dy); m.scale.y = Math.max(.05, Math.hypot(dx, dy)); return m.rotation.z; };
  const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }), GREEN = new THREE.Color('#1fae5e'), OFF = new THREE.Color('#000');
  return { all, inner, show(j, ok, asked, t, dt) {
    for (const s of ['L', 'R']) { put(part['u' + s], j['s' + s], j['e' + s]); const r = put(part['f' + s], j['e' + s], j['w' + s]), g = part['g' + s]; g.position.set(j['w' + s].x * K, FLOOR + j['w' + s].y * K, 0); g.rotation.z = r; put(part['t' + s], j['h' + s], j['k' + s]); put(part['c' + s], j['k' + s], j['a' + s]); part['b' + s].position.set(j['a' + s].x * K, Math.max(.14, FLOOR + j['a' + s].y * K - .02), 0); }
    const chest = mid(j.sL, j.sR), seat = mid(j.hL, j.hR), dx = (chest.x - seat.x) * K, dy = (chest.y - seat.y) * K, turn = -Math.atan2(dx, dy); part.trunk.position.set(seat.x * K, FLOOR + seat.y * K, 0); part.trunk.rotation.z = turn; part.trunk.scale.set(Math.max(.7, Math.hypot(j.sL.x - j.sR.x, j.sL.y - j.sR.y) * K * 1.18), Math.hypot(dx, dy) * 1.06, 1); part.seat.position.set(seat.x * K, FLOOR + seat.y * K, 0);
    const up = Math.atan2(j.nose.x - chest.x, Math.max(.02, j.nose.y - chest.y)), tilt = -clamp(up, -.6, .6) * .7 + turn * .3; head.position.set(j.nose.x * K - Math.sin(-tilt) * .25, FLOOR + j.nose.y * K - .3, -.05); head.rotation.z = tilt; tail.position.set(seat.x * K, FLOOR + seat.y * K - .1, .3); tail.rotation.y = Math.sin(t * 3.4) * .35;
    for (const [m, a, b] of [[M.aL, 'eL', 'wL'], [M.aR, 'eR', 'wR'], [M.lL, 'kL', 'aL'], [M.lR, 'kR', 'aR']]) { const good = ok && asked && (asked[a] || asked[b]) && ok[a] && ok[b]; m.emissive.lerp(good ? GREEN : OFF, Math.min(1, dt * 12)); }
  } };
}
const puppets = { rumble: puppet('rumble'), chomp: puppet('chomp'), pip: puppet('pip') }; for (const k in puppets) scene.add(puppets[k].all);
// a pale copy of the pose to aim for, standing just behind the player
const ghost = (() => { const m = W.bend(new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .42 })), g = group(), bar = w => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, 1, .1).translate(0, -.5, 0), m); g.add(q); return q; }, S = [['sL', 'eL', .5], ['eL', 'wL', .54], ['sR', 'eR', .5], ['eR', 'wR', .54], ['hL', 'kL', .6], ['kL', 'aL', .56], ['hR', 'kR', .6], ['kR', 'aR', .56]].map(s => [...s, bar(s[2])]), trunk = bar(1.12), head = new THREE.Mesh(new THREE.BoxGeometry(1, 1, .1), m); g.add(head); g.position.z = -1; scene.add(g);
  const put = (q, a, b, more) => { const dx = (b.x - a.x) * K, dy = (b.y - a.y) * K, n = Math.hypot(dx, dy) || .01; q.position.set(a.x * K - dx / n * more, FLOOR + a.y * K - dy / n * more, 0); q.rotation.z = Math.atan2(dx, -dy); q.scale.y = n + more * 2; };
  return { g, m, show(j) { S.forEach(([a, b, , q]) => put(q, j[a], j[b], .14)); put(trunk, { x: (j.sL.x + j.sR.x) / 2, y: (j.sL.y + j.sR.y) / 2 }, { x: (j.hL.x + j.hR.x) / 2, y: (j.hL.y + j.hR.y) / 2 }, .2); head.position.set(j.nose.x * K, FLOOR + j.nose.y * K + .12, 0); } }; })();

// ---- walls made of little blocks
const SKINS = [
  (i, j) => { const row = Math.floor(j / 3), off = row % 2 ? 4 : 0; return j % 3 === 2 || (i + off) % 8 === 7 ? '#ffd9c2' : ['#ef5a4c', '#e34c42', '#f56a58'][(row * 5 + Math.floor((i + off) / 8) * 3) % 3]; }, // bricks
  (i, j) => { for (const [x, y, r] of [[6, 20, 3.2], [15, 7, 2.4], [25, 21, 2.6], [35, 9, 3.4], [42, 20, 2.5], [4, 6, 2], [44, 4, 1.8], [16, 23, 1.6]]) if (Math.hypot(i - x, j - y) < r) return '#e0a11f'; return (i + j) % 5 ? '#ffd23f' : '#ffdb5c'; }, // cheese
  (i, j) => { const e = Math.min(i, WIDE - 1 - i, HIGH - 1 - j, j); return e < 2 ? ((i + j) % 4 < 2 ? '#1f8f4d' : '#2fae5f') : e < 3 ? '#e9ffd8' : (i * 7 + j * 11) % 29 === 0 ? '#34164a' : '#ff5f7a'; }, // watermelon
  (i, j) => (i % 6 === 5 || j % 5 === 4) ? '#5f3320' : (i % 6 === 0 || j % 5 === 3) ? '#9a5a38' : '#7e452a', // chocolate
  (i, j) => Math.floor((i + j) / 4) % 2 ? '#ff6f91' : '#fff3f0', // candy stripes
  (i, j) => (i * 13 + j * 7) % 17 === 0 ? '#fff' : (Math.floor(i / 5) + Math.floor(j / 4)) % 2 ? '#8fdcf5' : '#a9e8fb', // ice
  (i, j) => Math.hypot((i % 12) - 5.5, (j % 9) - 4) < 2.6 ? ['#ffc531', '#2cc4ab', '#ff6f91', '#8a63d6'][(Math.floor(i / 12) + Math.floor(j / 9) * 3) % 4] : '#fff3d6' // spots
];
const cube = new THREE.BoxGeometry(CELL, CELL, .7), blockMat = W.bend(new THREE.MeshLambertMaterial()), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E3 = new THREE.Euler(), V = new THREE.Vector3(), SC = new THREE.Vector3(), COL = new THREE.Color();
const mesh = new THREE.InstancedMesh(cube, blockMat, WIDE * HIGH); mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true; mesh.visible = false; scene.add(mesh);
const cells = Array.from({ length: WIDE * HIGH }, (_, n) => { const i = n % WIDE, j = Math.floor(n / WIDE); return { n, i, j, x: (i - WIDE / 2 + .5) * CELL, y: .14 + (j + .5) * CELL }; });
function carve(w) { // cut the hole for the wall's pose; called again if the pose is mirrored
  const d = outside(w.target); for (const c of cells) { c.d = d(c.x / K, (c.y - FLOOR) / K); c.state = c.d < w.gap ? 2 : 0; const rim = c.d - w.gap; COL.set(c.state === 0 && rim < .075 ? '#ffffff' : w.skin(c.i, c.j)); mesh.setColorAt(c.n, COL); const s = c.state ? 0 : 1; mesh.setMatrixAt(c.n, M4.makeScale(s, s, s).setPosition(c.x, c.y, 0)); } mesh.instanceColor.needsUpdate = mesh.instanceMatrix.needsUpdate = true; mesh.visible = true;
}
function loosen(w) { let n = 0; for (const c of cells) if (c.state === 0 && c.d < w.gap) { c.state = 1; Object.assign(c, { life: 1.1, px: c.x, py: c.y, pz: 0, vx: rnd(-1, 1), vy: rnd(0, 3), vz: rnd(1, 4), r: 0, w: rnd(-7, 7) }); n++; } if (n) Sound.fx('pop'); }
function shatter(power, cx, cy) { for (const c of cells) if (c.state === 0) { const dx = c.x - cx, dy = c.y - cy, n = Math.hypot(dx, dy) || 1; c.state = 1; Object.assign(c, { life: rnd(.9, 1.5), px: c.x, py: c.y, pz: 0, vx: dx / n * power * rnd(.5, 1.2), vy: dy / n * power * rnd(.4, 1) + rnd(2, 6), vz: rnd(-3, 5), r: rnd(0, 6), w: rnd(-9, 9) }); } }
function fly(dt) { let any = false; for (const c of cells) { if (c.state !== 1) continue; any = true; c.life -= dt; c.vy -= 20 * dt; c.px += c.vx * dt; c.py += c.vy * dt; c.pz += c.vz * dt; if (c.py < .1 && Math.abs(c.px) < 3.5 && c.vy < 0) { c.py = .1; c.vy *= -.4; } const s = c.life > 0 ? Math.min(1, c.life * 3) : 0; if (c.life <= 0) c.state = 2; mesh.setMatrixAt(c.n, M4.compose(V.set(c.px, c.py, c.pz), Q.setFromEuler(E3.set(c.r += c.w * dt, c.r, 0)), SC.set(s, s, s))); } if (any) mesh.instanceMatrix.needsUpdate = true; }

// ---- sparkles and splashes
const BITS = 160, bits = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), W.bend(new THREE.MeshLambertMaterial()), BITS), bit = Array.from({ length: BITS }, () => ({ life: 0 })); bits.frustumCulled = false; scene.add(bits); let bitAt = 0;
for (let i = 0; i < BITS; i++) { bits.setMatrixAt(i, M4.makeScale(0, 0, 0)); bits.setColorAt(i, COL.set('#fff')); }
function burst(x, y, z, n, colours, size, power) { for (let i = 0; i < n; i++) { const j = bitAt = (bitAt + 1) % BITS; Object.assign(bit[j], { life: rnd(.7, 1.4), x: x + rnd(-.6, .6), y, z: z + rnd(-.5, .5), vx: rnd(-1, 1) * power, vy: rnd(.6, 1.4) * power, vz: rnd(-.6, .6) * power, r: 0, w: rnd(-8, 8), s: size * rnd(.5, 1.2) }); bits.setColorAt(j, COL.set(one(colours))); } bits.instanceColor.needsUpdate = true; }

// ---- pictures of a pose, for the card and for children who cannot read
function picture(j) {
  const X = v => (50 + v * 62).toFixed(1), Y = v => (91 - v * 66).toFixed(1), L = (...k) => 'M' + k.map(q => X(j[q].x) + ' ' + Y(j[q].y)).join('L'), chest = { x: (j.sL.x + j.sR.x) / 2, y: (j.sL.y + j.sR.y) / 2 }, seat = { x: (j.hL.x + j.hR.x) / 2, y: (j.hL.y + j.hR.y) / 2 }, n = j.nose, a = Math.atan2(n.x - chest.x, n.y - chest.y) * 57.3;
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><g fill="none" stroke="#34164a" stroke-linecap="round" stroke-linejoin="round"><path d="M8 97H92" stroke="#d9b978" stroke-width="5"/><path d="${L('hL', 'kL', 'aL')}${L('hR', 'kR', 'aR')}" stroke-width="8.5"/><path d="${L('sL', 'eL', 'wL')}${L('sR', 'eR', 'wR')}" stroke-width="7.5"/><path d="M${X(chest.x)} ${Y(chest.y - .03)}L${X(seat.x)} ${Y(seat.y)}" stroke-width="17"/><g transform="translate(${X(n.x)} ${Y(n.y)}) rotate(${a.toFixed(0)})"><circle r="8.5" fill="#ffd9b0" stroke-width="3.5"/><path d="M-9 -2a9 9 0 0 1 18 0z" fill="#ef4056" stroke-width="3"/></g></g></svg>`;
}

// ---- state
let mode = 'title', level = LEVELS.big, who = 'big', bones = Poses.AVERAGE, list = [], index = 0, wall = null, results = [], photos = [], ref = null, fixedH = 0, buffer = [], raw = null, me = build(Poses.BY.stand), clock = 0, stateT = 0, fall = null, cameraOn = false, robot = false, menuOpen = false, blocked = '', blockedAt = 0, nagAt = 0, wantPhoto = null, played = [], lastSkin = -1, celebrate = 0;
const moves = Tracker.moves; let best = Tracker.keep('best') || {}, db = null;
const PRAISE = ['You got through!', 'Brilliant!', 'What a wiggle!', 'Perfect!', 'Yo ho ho!', 'Super shape!'];

function shout(s) { const e = $('shout'); if (e.textContent === s) return; e.textContent = s; e.classList.remove('in'); void e.offsetWidth; if (s) e.classList.add('in'); }
function dots() { $('dots').innerHTML = list.map((_, i) => `<i class="${i < results.length ? 's' + results[i].stars : i === index ? 'now' : ''}"></i>`).join(''); }
const KIND = () => puppets[level.kind];

function start(w, auto) {
  who = w; level = LEVELS[w]; robot = !!auto; list = course(level); index = 0; results = []; photos = []; wall = null; fall = null; buffer = []; raw = null; ref = null; mesh.visible = false; celebrate = 0; menuOpen = false; blocked = ''; blockedAt = 0;
  for (const k in puppets) { puppets[k].all.visible = k === level.kind; puppets[k].all.position.set(0, 0, 0); puppets[k].inner.rotation.set(0, 0, 0); puppets[k].all.rotation.set(0, 0, 0); }
  ['title', 'end', 'stop'].forEach(i => { $(i).hidden = true; }); $('hud').hidden = false; $('eye').hidden = !cameraOn; $('card').hidden = true; tip(''); shout(''); dots(); bones = Poses.AVERAGE;
  if (!robot && !played.includes(w)) played.push(w);
  if (cameraOn) { moves.ease = w === 'grown' ? 1 : w === 'big' ? 1.1 : 1.3; moves.restart(); mode = 'wait'; nagAt = clock + 1; } else { mode = 'play'; next(); }
}
function next() {
  if (index >= list.length) { if (mode !== 'title') return finish(); list = course(level); index = 0; results = []; }
  shout(''); const item = list[index], k = list.length > 1 ? index / (list.length - 1) : 0; let s = Math.floor(Math.random() * SKINS.length); if (s === lastSkin) s = (s + 1) % SKINS.length; lastSkin = s;
  wall = { item, flip: item.flip, shift: item.shift, t: 0, T: mix(level.time[0], level.time[1], k), z: -FAR, phase: 'come', gap: level.gap, slack: 0, held: 0, top: 0, recent: [], waited: 0, mirrored: 0, skin: SKINS[s], beep: 4 };
  aim(); mesh.position.z = -FAR; mesh.scale.setScalar(1); $('word').textContent = item.pose.word; $('card').hidden = false; $('card').style.animation = 'none'; void $('card').offsetWidth; $('card').style.animation = ''; $('bar').lastChild.style.left = level.pass * 100 + '%';
  Sound.say((item.shift ? (item.shift < 0 ? 'Step left. ' : 'Step right. ') : '') + item.pose.say); dots();
}
function aim() { const w = wall; w.target = build(w.item.pose, bones, w.flip, w.shift); w.other = level.mirror ? build(w.item.pose, bones, !w.flip, w.shift) : null; const still = build(Poses.BY.stand, bones); w.asked = Object.fromEntries(KEYS.map(k => [k, Math.hypot(w.target[k].x - still[k].x - w.shift, w.target[k].y - still[k].y) > .1])); carve(w); ghost.show(w.target); $('pic').innerHTML = picture(build(w.item.pose, bones, w.flip)); }

// ---- one tick of a wall
function tick(dt) {
  if (fall) { tumble(dt); if (!fall) { index++; next(); } return; }
  const w = wall; if (!w) return; w.t += dt;
  const f = fit(me, w.item.pose, w.target, level, bones, w.shift, w.slack);
  if (w.other && (w.phase === 'come' || w.phase === 'wait')) { const o = fit(me, w.item.pose, w.other, level, bones, w.shift, w.slack); w.mirrored = o.score > f.score + .12 && o.score > .4 ? w.mirrored + dt : 0; if (w.mirrored > .3) { w.flip = !w.flip; w.mirrored = 0; aim(); Sound.fx('pop'); return; } } // either way round is fine for children
  w.fit = f; if (w.phase === 'come' || w.phase === 'wait') { $('bar').firstChild.style.width = Math.min(100, f.score * 100) + '%'; $('bar').lastChild.style.left = f.need * 100 + '%'; $('bar').className = f.pass ? 'ok' : ''; }
  if (w.phase === 'come') {
    const end = level.wait ? STOP : 0; w.z = -FAR + (end + FAR) * Math.min(1, w.t / w.T); const left = w.T - w.t;
    if (!level.wait) { if (left < w.beep - 1 && left > 0) { w.beep--; Sound.fx('tick'); if (w.beep <= 3) shout('' + w.beep); } w.recent.push({ t: w.t, s: f.pass ? f.neat : 0 }); while (w.t - w.recent[0].t > .4) w.recent.shift(); if (w.z > -.35) { shout(''); const s = Math.max(...w.recent.map(q => q.s)); w.top = s; return judge(s > 0); } }
    else if (w.t >= w.T) { w.phase = 'wait'; if (!f.pass) Sound.say(w.item.pose.say); }
  } else if (w.phase === 'wait') {
    w.waited += dt; w.z = STOP + Math.sin(clock * 5) * .06; const s = clamp(w.waited / level.wait, 0, 1); if (s - w.slack > .09) { w.slack = s; w.gap = level.gap + s * .11; loosen(w); }
    if (w.waited > level.wait) { if (level.kind_) { parrot.userData.help = 2; Sound.say('Parrot helps!'); w.helped = true; w.phase = 'zoom'; } else { w.phase = 'zoom'; w.miss = true; } }
  } else if (w.phase === 'zoom') { w.z = Math.min(0, w.z + dt * (w.miss ? 9 : Math.max(16, -w.z * 3.2))); if (w.z > -.35) return judge(!w.miss); }
  else if (w.phase === 'through') { w.after += dt; w.z += dt * 2; if (w.after > 1.5) { index++; next(); } }
  if (level.hold && (w.phase === 'come' || w.phase === 'wait')) { // children: hold it for a moment and the wall whooshes past
    if (f.pass && w.t > 1.3) { w.held += dt; w.top = Math.max(w.top, f.neat); if (w.held > level.hold) { w.phase = 'zoom'; Sound.fx('whoosh'); shout('Freeze!'); } } else w.held = Math.max(0, w.held - dt * 1.5);
  }
  mesh.position.z = w.z;
}
function judge(ok) {
  const w = wall, s = w.top; shout('');
  if (ok) {
    const stars = w.helped ? 1 : 1 + (s > level.neat[0]) + (s > level.neat[1]); results.push({ stars, id: w.item.pose.id }); w.phase = 'through'; w.after = 0; wantPhoto = w.item.pose.word; celebrate = 1.2; Sound.fx('star'); if (level.kind_ || Math.random() < .7) Sound.say(one(PRAISE)); shout('★'.repeat(stars));
    shatterSoon = .12;
  } else {
    results.push({ stars: 0, id: w.item.pose.id }); w.phase = 'bonk'; Sound.fx('smash'); shatter(7, me.nose.x * K, 2); fall = { t: 0, side: one([-1, 1]), wet: false }; shout('Splash!'); setTimeout(() => shout(''), 1500); Sound.say(one(['Whoops! In you go!', 'Splash! Good try!', 'Boing! Into the sea!']));
  }
  $('card').hidden = true; dots();
}
let shatterSoon = 0;
function tumble(dt) { // over the side, into the sea, and back with the parrot
  const f = fall, p = KIND(), t = f.t += dt, x = f.side * Math.min(5.9, t * 7.4);
  if (t < 1.15) { p.all.position.set(x, 3.2 * t * 2.2 - 8.4 * t * t * 1.1, t * .8); p.inner.rotation.z = -f.side * t * 5; if (p.all.position.y < -2.6 && !f.wet) { f.wet = true; f.t = 1.15; Sound.fx('splash'); burst(x, -1, .8, 46, ['#dff6f5', '#8fdcf5', '#1f9fb8', '#fff'], .34, 7); p.all.visible = false; } }
  else if (t < 2) { f.wet = f.wet || (Sound.fx('splash'), burst(x, -1, .8, 46, ['#dff6f5', '#8fdcf5', '#1f9fb8', '#fff'], .34, 7), true); p.all.visible = false; }
  else if (t < 3) { p.all.visible = true; const k = t - 2; p.all.position.set(0, 5.5 * (1 - k) ** 1.6, 0); p.inner.rotation.z = Math.sin(k * 9) * .12 * (1 - k); parrot.userData.carry = .3; }
  else { p.all.position.set(0, 0, 0); p.inner.rotation.z = 0; fall = null; }
}

function finish() {
  const through = results.filter(r => r.stars).length, stars = results.reduce((a, r) => a + r.stars, 0), record = !robot && stars > (best[who] || 0); wall = null; mesh.visible = false; if (!robot) { if (record) { best = { ...best, [who]: stars }; Tracker.keep('best', best); save(); } }
  mode = 'end'; stateT = 0; $('hud').hidden = true; $('end').hidden = false; moves.handAt = 0; Sound.fx('win');
  $('endTitle').textContent = `${level.name} got through ${through} of ${results.length} walls!`; $('strip').innerHTML = photos.map(p => `<figure><img src="${p.src}" alt=""><figcaption>${p.word.replace('!', '')}</figcaption></figure>`).join('');
  const order = ['big', 'little', 'grown'], turn = played.length > 1 ? played[(played.indexOf(who) + 1) % played.length] : who; $('end').dataset.next = turn;
  $('endText').textContent = `${stars} stars${robot ? '' : record ? ', a new best!' : `. Best so far: ${best[who]}.`}` + (cameraOn ? ` Hold one hand up high for ${LEVELS[turn].name}.` : '');
  $('who').innerHTML = order.map(k => `<button class="${LEVELS[k].kind}${k === turn && !robot ? ' next' : ''}" id="again-${k}">Play as ${LEVELS[k].name}</button>`).join(''); order.forEach(k => { $('again-' + k).onclick = () => cameraOn ? start(k) : withCamera(k); });
  Sound.say(`Hooray! ${through} walls!` + (cameraOn ? ` ${LEVELS[turn].name}, put one hand up high to play!` : ''));
}
async function save() { try { if (db) await db.doc('best/stars').set({ best }); } catch (e) { console.warn(e); } }
(async () => { try { db = await window.claude?.use?.('db') || null; if (!db) return; const s = await db.doc('best/stars').get(); if (s.metadata?.fromCache && !s.exists) return; const old = s.exists ? s.data().best || {} : {}, both = { ...old }; for (const k in best) both[k] = Math.max(both[k] || 0, best[k]); const more = JSON.stringify(both) !== JSON.stringify(old); best = both; Tracker.keep('best', best); if (more) save(); } catch (e) { console.warn(e); } })();

// ---- what the camera sees
Tracker.onFrame = t => {
  if (!cameraOn) return; const lm = Tracker.body, A = Tracker.aspect;
  if (mode === 'wait') {
    if (lm) { buffer.push({ t, lm: lm.map(q => ({ x: q.x, y: q.y, visibility: q.visibility })) }); while (t - buffer[0].t > 1300) buffer.shift(); }
    if (moves.phase === 'go' && moves.base && !moves.hint) {
      const b = moves.base; fixedH = b.h; ref = { x: b.x, low: b.low, h: b.h }; const home = { ...ref, x: b.x }; bones = measure(buffer.map(q => read(q.lm, A, home))); mode = 'ready'; stateT = 0; shout('Ready?'); Sound.fx('win'); Sound.say('Ready? Here comes the wall!'); tip(b.nose - .52 * b.h < 0 ? 'Tilt the camera up a little. Raised arms need room.' : '');
    }
  }
  if (lm && ref && moves.base) { // follow the floor and the distance, but never let a crouch change the player's size
    ref.low = moves.base.low; if (Math.abs(moves.base.h / fixedH - 1) < .14) ref.h += (moves.base.h - ref.h) * .05; const hip = (lm[23].x + lm[24].x) / 2 * A;
    ref.x = level.sidestep ? moves.base.home : hip; raw = read(lm, A, ref);
  }
  if (mode === 'end' && stateT > 2 && moves.handAt && t - moves.handAt > 900) start($('end').dataset.next);
};
const CALL = { still: ['stand', 'Stand still', 'Stand still, like a statue!'], back: ['stand', 'Step back!', 'Take a big step back!'], mat: ['stand', 'Stand on the mat', 'Come and stand on the mat!'] };
function watch() { // pause when the player is too close, off the mat or out of view
  if (!cameraOn || mode === 'title' || mode === 'end') { blocked = ''; return; }
  if (mode === 'wait') {
    if (Tracker.broken) return ask('The tracker could not start on this device'); if (!Tracker.ready) return ask('Waking up the dinosaurs…');
    const k = moves.phase === 'hold' ? 'still' : ({ feet: 'back', head: 'back', hand: 'still' })[moves.hint] || 'mat'; hush(); shout(CALL[k][1]); tip(moves.tilt === 'up' ? 'Tilt the camera up, to leave room for raised arms.' : moves.tilt === 'down' ? 'Tilt the camera down, to show the feet.' : ''); if (clock > nagAt) { Sound.say(CALL[k][2]); nagAt = clock + 6; } return;
  }
  const bad = moves.phase === 'close' ? 'back' : moves.phase === 'off' || moves.phase === 'look' ? 'mat' : '';
  if (bad && bad === blocked) { if (clock > nagAt) { Sound.say(CALL[bad][2]); nagAt = clock + 5; } }
  else if (bad) { if (!blockedAt) blockedAt = clock; if (clock - blockedAt > .7) { blocked = bad; ask(CALL[bad][1], true); nagAt = clock; } } else { blockedAt = 0; if (blocked) { blocked = ''; hush(); } }
}
function tip(s) { if ($('tip').textContent !== s) { $('tip').textContent = s; $('tip').hidden = !s; } }
function ask(text, p) { if (menuOpen) return; if ($('stopText').textContent !== text) { $('stopText').textContent = text; $('stopPic').innerHTML = p ? picture(build(Poses.BY.stand)) : ''; } $('stopRow').hidden = true; $('stop').hidden = false; }
function hush() { if (!menuOpen) { $('stop').hidden = true; $('stopText').textContent = ''; } }
function menu(open) { menuOpen = open; if (open) { $('stopText').textContent = 'Paused'; $('stopPic').innerHTML = ''; $('stopRow').hidden = false; $('cams').hidden = !(cameraOn && Tracker.many); $('stop').hidden = false; $('go').focus(); } else { $('stop').hidden = true; $('stopText').textContent = ''; } }

// ---- a pretend player, for the title screen and for watching a round
let plan = { late: 1.6, off: 0, lazy: false, seen: null };
function pretend(t) {
  const still = build(Poses.BY.stand, bones); if (!wall || fall) return still; if (plan.seen !== wall) plan = { seen: wall, late: rnd(1.3, 2.4), off: rnd(0, 6), lazy: index % 4 === 3 && level === LEVELS.big };
  const k = clamp((wall.t - plan.late) / .7, 0, 1), e = k * k * (3 - 2 * k), goal = plan.lazy ? build(Poses.BY.stand, bones) : wall.target, out = {}; for (const q of KEYS) out[q] = { x: mix(still[q].x, goal[q].x, wall.phase === 'through' && wall.after > .5 ? 0 : e) + Math.sin(t * 2.1 + plan.off + q.length) * .006, y: mix(still[q].y, goal[q].y, wall.phase === 'through' && wall.after > .5 ? 0 : e) + Math.sin(t * 2.7 + plan.off) * .004, v: 1 }; return out;
}

// ---- draw everything, every frame
const eyeAt = new THREE.Vector3(0, 3.3, 9), lookAt = new THREE.Vector3(0, 1.9, 0), wantEye = new THREE.Vector3(), wantLook = new THREE.Vector3(), shot = document.createElement('canvas'); shot.width = shot.height = 260;
let grade = 0, slow = 0, count = 0; // draw less when a phone that is also tracking struggles
function pace(ms) { if (!['play', 'ready'].includes(mode) || document.hidden) return; count++; if (ms > 30) slow++; if (count < 90) return; if (slow > 45 && grade < 3) { grade++; if (grade === 2) { renderer.shadowMap.enabled = false; sun.castShadow = false; } size(); } count = slow = 0; }
function size() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, [1.5, 1, .8, .6][grade])); renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < h ? 68 : 50; camera.updateProjectionMatrix(); }
addEventListener('resize', size); size(); let before = performance.now();
function frame(now) {
  requestAnimationFrame(frame); pace(now - before); const dt = Math.min(.1, (now - before) / 1000 || .016); before = now; const t = clock += dt; stateT += dt; watch();
  const frozen = blocked || menuOpen, wide = innerWidth > innerHeight, auto = robot || mode === 'title';
  const aimAt = auto ? pretend(t) : raw; if (aimAt) for (const k of KEYS) { const q = Math.min(1, dt * 20); me[k].x = mix(me[k].x, aimAt[k].x, q); me[k].y = mix(me[k].y, aimAt[k].y, q); me[k].v = aimAt[k].v; }
  if (mode === 'ready' && stateT > 1.9 && !frozen) { mode = 'play'; shout(''); next(); }
  if ((mode === 'play' || mode === 'title') && !frozen) { tick(dt); if (shatterSoon > 0) { shatterSoon -= dt; if (shatterSoon <= 0) { shatter(13, 0, 2); burst(0, 1, 0, 40, ['#ffc531', '#fff', '#2cc4ab', '#ff6f91'], .2, 7); } } }
  if (!frozen) fly(dt); celebrate = Math.max(0, celebrate - dt);
  const p = KIND(), showing = wall && ['come', 'wait', 'zoom'].includes(wall.phase) && !fall; ghost.g.visible = !!showing; if (showing) { const near = clamp((wall.z + 14) / 12, 0, 1); ghost.m.opacity = (.34 + Math.sin(t * 4) * .07) * (1 - near * .55); ghost.m.color.set(wall.fit && wall.fit.pass ? '#7dffb0' : '#ffffff'); }
  if (!fall) { p.all.position.y = celebrate > 0 && mode !== 'end' ? Math.abs(Math.sin(celebrate * 8)) * .35 : mode === 'end' ? Math.abs(Math.sin(t * 5)) * .4 : 0; }
  p.show(me, wall && wall.fit && showing ? wall.fit.ok : null, wall && wall.asked, t, dt);
  bit.forEach((b, i) => { if (b.life <= 0) return; b.life -= dt; b.vy -= 18 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; const s = b.life > 0 ? b.s * Math.min(1, b.life * 3) : 0; bits.setMatrixAt(i, M4.compose(V.set(b.x, b.y, b.z), Q.setFromEuler(E3.set(b.r += b.w * dt, b.r, 0)), SC.set(s, s, s))); }); bits.instanceMatrix.needsUpdate = true;
  foam.forEach((m, i) => { m.position.y = -1.42 + Math.sin(t * 1.5 + i) * .07; m.position.x += Math.sin(t * .4 + i) * dt * .15; }); ship.position.y = -2 + Math.sin(t * .8) * .2; ship.rotation.z = Math.sin(t * .7) * .03; clouds.forEach((c, i) => { c.position.x += dt * (.3 + i * .1); if (c.position.x > 90) c.position.x = -90; });
  const ph = parrot.userData.help = Math.max(0, (parrot.userData.help || 0) - dt), pc = parrot.userData.carry = Math.max(0, (parrot.userData.carry || 0) - dt), q = p.all.position; parrot.userData.tick(t); parrot.position.lerp(V.set(pc ? q.x : ph ? 1 : 3.5, pc ? q.y + 3.9 : 3.1 + Math.sin(t * 3) * .2, ph ? -1.5 : pc ? 0 : -.6), Math.min(1, dt * (pc ? 14 : 4)));
  if (mode === 'title') { wantEye.set(wide ? -3.4 : 0, 3.7, wide ? 10 : 15); wantLook.set(wide ? -3.9 : 0, wide ? .75 : -3.4, -3); }
  else if (mode === 'end') { p.all.rotation.y = mix(p.all.rotation.y, Math.PI, Math.min(1, dt * 4)); wantEye.set(0, 3, 9.5); wantLook.set(0, .9, 0); }
  else { wantEye.set(0, wide ? 3.9 : 4.6, wide ? 8.6 : 11.5); wantLook.set(0, wide ? 1.95 : 1.5, -2.5); }
  const ease = Math.min(1, dt * 3.5); eyeAt.lerp(wantEye, ease); lookAt.lerp(wantLook, ease); camera.position.copy(eyeAt); camera.lookAt(lookAt); renderer.render(scene, camera);
  if (wantPhoto) { const c = renderer.domElement, s = Math.min(c.width, c.height) * .82; shot.getContext('2d').drawImage(c, (c.width - s) / 2, (c.height - s) * .56, s, s, 0, 0, 260, 260); if (mode === 'play') photos.push({ src: shot.toDataURL('image/jpeg', .82), word: wantPhoto }); wantPhoto = null; }
}

// ---- buttons
const HELP = 'Put the camera at chest height next to the TV. Stand about 2 m back, in view from head to feet, with room above for raised arms. The video stays on this device.', INSIDE = /claude/i.test(location.hostname) || !!window.claude;
function loud() { const on = Tracker.keep('sound') ?? true; Sound.set(on); $('sound').textContent = $('sound2').textContent = on ? 'Sound on' : 'Sound off'; }
loud(); $('sound').onclick = $('sound2').onclick = () => { Sound.start(); Tracker.keep('sound', !(Tracker.keep('sound') ?? true)); loud(); };
async function withCamera(w) {
  Sound.hush = false; Sound.start(); Sound.lively(1); $('note').className = ''; $('note').textContent = 'Starting the camera…';
  try { if (!Tracker.on) await Tracker.open(); cameraOn = true; start(w); }
  catch (e) { if (mode !== 'title') home(); $('note').className = 'bad'; $('note').textContent = e.name === 'NotAllowedError' ? 'The camera is blocked. If you have just allowed it, press the button again.' + (INSIDE ? ' It cannot work inside the Claude app, so open this page in Chrome.' : ' Otherwise allow it for this page in the browser settings.') : e.name === 'NotFoundError' ? 'No camera was found. You can still watch a round.' : 'The camera did not start. Close any other app that is using it, then try again.'; }
}
function home() { Sound.hush = true; Tracker.close(); cameraOn = false; start('big', true); mode = 'title'; Sound.lively(0); list = course(LEVELS.big); ['hud', 'end', 'stop'].forEach(i => { $(i).hidden = true; }); $('title').hidden = false; $('note').className = ''; $('note').textContent = HELP; next(); }
for (const k of ['grown', 'big', 'little']) $(k).onclick = () => withCamera(k);
$('demo').onclick = () => { Sound.hush = false; Sound.start(); Sound.lively(1); start(one(['big', 'grown', 'little']), true); }; $('menu').onclick = () => menu(true); $('go').onclick = () => menu(false); $('redo').onclick = () => start(who, robot); $('home').onclick = $('home2').onclick = home; $('cams').onclick = async () => { await Tracker.next(); start(who); };
$('full').onclick = async () => { try { if (document.fullscreenElement) await document.exitFullscreen(); else await document.documentElement.requestFullscreen(); } catch {} };
addEventListener('keydown', e => { if (e.key === 'Escape' && mode !== 'title' && mode !== 'end') menu(!menuOpen); });
document.addEventListener('visibilitychange', () => { before = performance.now(); if (document.hidden && mode === 'play' && !menuOpen) menu(true); });
window.Game = { start, get state() { return { mode, who, index, n: list.length, phase: fall ? 'fall' : wall && wall.phase, pose: wall && wall.item.pose.id, flip: wall && wall.flip, shift: wall && wall.shift, z: wall && wall.z, score: wall && wall.fit && wall.fit.score, pass: wall && wall.fit && wall.fit.pass, results, blocked, bones, photos: photos.length, grade }; } };
home(); requestAnimationFrame(frame);
}
