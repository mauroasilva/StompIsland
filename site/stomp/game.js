// Rules, scenes and screens. The run only ever goes forwards: a missed move costs nothing but a funny wobble.
{
Sound.tune('stomp');
const $ = id => document.getElementById(id), W = World, { at, group, model } = W;
const rnd = (a, b) => a + Math.random() * (b - a), one = a => a[Math.floor(Math.random() * a.length)], clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;

// ---- the two ways to play. Distances are in blocks; 'warn' is how many seconds ahead a move is called.
const PLAYERS = {
  big: { kind: 'chomp', name: 'Chomp', ease: 1.05, warn: 2.6, patient: false, ...Course.RULES.big }, // how many obstacles, how far apart and how fast: RULES in course.js
  little: { kind: 'pip', name: 'Pip', ease: 1.3, warn: 3.4, patient: true, ...Course.RULES.little }
};
const CALL = {
  run: ['Run!', '#18b39b', 'Run, run, run!'], jump: ['Jump!', '#ff9f43', 'Jump!'], duck: ['Duck!', '#5ec8f2', 'Duck down!'], left: ['This way!', '#ffc531', 'This way! To the left!'], right: ['This way!', '#ffc531', 'This way! To the right!'],
  punch: ['Punch!', '#ff7d73', 'Punch it!'], kick: ['Kick!', '#6fa8ff', 'Kick it!'], smash: ['Smash!', '#ff7d73', 'Smash it!'], chest: ['Open it!', '#ffc531', 'Treasure! Smash it open!'], still: ['Freeze!', '#fff3d6', 'Stand still, like a statue!'], back: ['Step back!', '#fff3d6', 'Take a big step back!'], mat: ['Stand on the mat!', '#fff3d6', 'Come and stand on the mat!'], hand: ['', '', '']
};
const PRAISE = ['Yo ho ho!', 'Brilliant!', 'Super stomp!', 'Well done, pirate!', 'Nice one!', 'You did it!'];

// ---- pictures of each move, for children who cannot read yet
function pic(name) {
  const P = {
    run: ['M50 36L48 58', 'M50 40L34 50L24 40M50 40L64 50L76 42', 'M48 58L66 66L58 84M48 58L36 72L18 72', 52, 24], jump: ['M50 32L50 54', 'M50 36L32 20M50 36L68 20', 'M50 54L36 62L42 78M50 54L64 62L58 78', 50, 19, 'M30 93H70'],
    duck: ['M46 58L42 76', 'M46 62L30 60L34 48M46 62L60 62L58 48', 'M42 76L60 74L58 91M42 76L26 78L34 91', 46, 46, 'M14 24H86'], left: ['M56 36L60 58', 'M56 41L38 38M56 41L72 34', 'M60 58L44 68L34 84M60 58L70 72L72 88', 54, 23, 'M30 52H8M17 42L7 52L17 62'],
    punch: ['M42 36L40 60', 'M42 41L72 38M42 41L28 50L36 58', 'M40 60L54 72L54 90M40 60L28 74L22 90', 42, 22, 'M84 24L80 32M93 38H84M84 52L80 45'], kick: ['M40 34L38 56', 'M40 39L56 46M40 39L24 48', 'M38 56L74 50M38 56L34 74L36 92', 42, 20, 'M86 36L82 43M95 50H86M86 64L82 57'],
    still: ['M50 34L50 60', 'M50 38L34 54L34 66M50 38L66 54L66 66', 'M50 60L42 76L42 92M50 60L58 76L58 92', 50, 20], hand: ['M50 38L50 62', 'M50 42L66 30L66 10M50 42L36 54L34 66', 'M50 62L42 78L42 93M50 62L58 78L58 93', 48, 24, 'M78 8L84 4M80 18H88'],
    back: ['M50 34L52 58', 'M50 38L36 52M50 38L66 50', 'M52 58L40 74L38 90M52 58L68 70L74 86', 50, 20, 'M18 30V62M9 52L18 64L27 52']
  };
  P.right = P.left; P.smash = P.chest = P.punch; P.mat = P.still;
  const [body, arms, legs, hx, hy, extra] = P[name], flip = name === 'right' ? ' transform="translate(100 0) scale(-1 1)"' : '';
  const mat = name === 'mat' ? '<ellipse cx="50" cy="93" rx="38" ry="6" fill="#ffc531" stroke="#2a1740" stroke-width="3"/>' : '';
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><g${flip} fill="none" stroke="#2a1740" stroke-linecap="round" stroke-linejoin="round">${mat}${extra ? `<path d="${extra}" stroke="#fff" stroke-width="12"/><path d="${extra}" stroke="#f0433a" stroke-width="6"/>` : ''}<path d="${legs}" stroke-width="10"/><path d="${arms}" stroke-width="8.5"/><path d="${body}" stroke-width="15"/><circle cx="${hx}" cy="${hy}" r="10.5" fill="#ffd9b0" stroke-width="4"/><path d="M${hx - 11} ${hy - 3}a11 11 0 0 1 22 0z" fill="#f0433a" stroke-width="3"/></g></svg>`;
}

// ---- stage
const renderer = new THREE.WebGLRenderer({ canvas: $('world'), antialias: true });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(56, 1, .1, 400);
scene.fog = new THREE.Fog('#8fdcf2', 34, 92); scene.background = new THREE.Color('#8fdcf2');
const sky = new THREE.HemisphereLight('#ffffff', '#cdb08a', .68), sun = new THREE.DirectionalLight('#fff4dc', .5);
sun.position.set(-9, 17, 9); sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536); Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 14, bottom: -26, near: 1, far: 60 }); sun.shadow.bias = -.0012; scene.add(sky, sun, sun.target); sun.target.position.set(0, 0, -6);
const SKY = [0, 1, 2].map(() => new THREE.Color()), SEA = [0, 1, 2].map(() => new THREE.Color()); // filled in for each run by scenery()
const sea = new THREE.Mesh(new THREE.PlaneGeometry(160, 260, 1, 60), W.bend(new THREE.MeshLambertMaterial())); sea.rotation.x = -Math.PI / 2; sea.position.set(-85, -.42, -70); sea.receiveShadow = true; scene.add(sea);
const plain = o => { o.traverse(q => { q.castShadow = q.receiveShadow = false; }); return o; }, views = Places.VIEWS.map(() => null), friends = Places.FRIENDS.map(() => null), air = W.weather(22, 18, 56, 8); scene.add(air); let friend = null, course = null, land = [], avoid = [];
const clouds = [[-30, 26, -95], [6, 32, -110], [38, 27, -92], [-8, 22, -120]].map(p => { const c = at(W.cloud(), ...p); c.castShadow = c.receiveShadow = false; scene.add(c); return c; });
const dinos = { big: W.dino('chomp'), little: W.dino('pip') }; scene.add(dinos.big.all, dinos.little.all); dinos.little.all.scale.setScalar(.86);
const parrot = W.parrot(); scene.add(parrot);

let dist = 0, total = 400, zone = 0;
const zoneAt = s => clamp(Math.floor(s / total * 3), 0, 2);
const slabs = Array.from({ length: 30 }, (_, i) => { const m = new THREE.Mesh(Places.place('beach').slabs[i % 2], W.solid); m.receiveShadow = true; m.userData = { i }; scene.add(m); return m; });
const props = Array.from({ length: 64 }, () => { const m = new THREE.Mesh(Places.place('beach').props[0], W.solid); m.castShadow = true; scene.add(m); return m; });
const foam = Array.from({ length: 26 }, () => { const m = new THREE.Mesh(new THREE.BoxGeometry(1, .14, .3), W.bend(new THREE.MeshLambertMaterial({ color: '#fff', transparent: true, opacity: .75 }))); scene.add(m); return m; });
function plant(m, s) {
  const P = land[zoneAt(s)], set = P.props, thick = P.thick, left = Math.random() < (thick ? .34 : .16);
  let g = one(set); if (g === set[P.rare] && Math.random() < .8) g = one(set); m.geometry = left && P.low ? set[one(P.low)] : g; // landmarks are rare
  const k = left ? rnd(.6, .85) : rnd(.8, 1.2); m.scale.setScalar(k); m.rotation.y = rnd(0, 6.28);
  m.position.x = left ? (thick ? rnd(-10, -8) : rnd(-7, -6)) : (thick ? 7.6 : 6.2) + Math.random() ** 1.4 * 16; m.position.y = m.position.x > 15.5 ? 1.2 : 0; m.userData.s = s;
}
function scenery() { // the colours, the big thing on the horizon and the friend out at sea, for the run that is planned
  land = course.places.map(Places.place); land.forEach((p, i) => { SKY[i].set(p.sky[Math.floor(course.sky * 97 + i) % p.sky.length]); SEA[i].set(p.sea[Math.floor(course.sky * 31 + i) % p.sea.length]); });
  const swap = (list, make, k, put) => { const i = Math.floor(k * list.length); list[i] ||= put(plain(make[i]())); list.forEach((o, j) => o && (o.visible = j === i)); return list[i]; };
  swap(views, Places.VIEWS, course.view, o => { at(o, 26, -14, -118); scene.add(o); return o; }); friend = swap(friends, Places.FRIENDS, course.friend, o => { at(o, -21, -.9, -40); o.rotation.y = .7; scene.add(o); return o; });
}
function lay() { // set the whole island out afresh
  slabs.forEach((m, i) => { m.userData.s = (i - 3) * 4; m.geometry = land[zoneAt(m.userData.s)].slabs[i % 2]; });
  props.forEach((m, i) => plant(m, -8 + i / props.length * 112)); foam.forEach((m, i) => { m.userData.s = -6 + i / foam.length * 104; m.position.x = rnd(-34, -8.4); m.scale.x = rnd(1.4, 4); });
}

// ---- coins and flying blocks
const coins = Array.from({ length: 48 }, () => { const m = new THREE.Mesh(W.coin, W.solid); m.castShadow = true; m.visible = false; scene.add(m); return m; });
const BITS = 220, bits = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), W.bend(new THREE.MeshLambertMaterial()), BITS), bit = Array.from({ length: BITS }, () => ({ life: 0 })), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E3 = new THREE.Euler(), V3 = new THREE.Vector3(), S3 = new THREE.Vector3(), COL = new THREE.Color();
bits.frustumCulled = false; bits.castShadow = true; scene.add(bits); let bitAt = 0;
for (let i = 0; i < BITS; i++) { bits.setMatrixAt(i, M4.makeScale(0, 0, 0)); bits.setColorAt(i, COL.set('#fff')); }
function burst(x, y, z, n, colours, size = .4, power = 8) {
  for (let i = 0; i < n; i++) { const j = bitAt = (bitAt + 1) % BITS, b = bit[j]; Object.assign(b, { life: rnd(.9, 1.7), x: x + rnd(-2, 2) * size * 2, y: y + rnd(0, 1.6), z, vx: rnd(-1, 1) * power, vy: rnd(.5, 1.3) * power, vz: rnd(-1.5, .3) * power, r: rnd(0, 6), w: rnd(-9, 9), s: size * rnd(.5, 1.2) }); bits.setColorAt(j, COL.set(one(colours))); }
  bits.instanceColor.needsUpdate = true;
}

// ---- state
let who = 'big', mode = 'title', cameraOn = false, keysOn = false, P = PLAYERS.big, D = dinos.big, obs = [], v = 0, stars = 0, gold = 0, misses = 0, rush = null, leap = null, lane = 0, hold = null, slow = 0, runAsk = 0, autoRun = false, waited = 0, blocked = '', blockedAt = 0, stateT = 0, prize = null, eggMesh = null, critter = null, cracks = 0, menuOpen = false, seenHand = false, nagAt = 0, clock = 0;
const moves = Tracker.moves; let found = Tracker.keep('found') || {}, db = null, last = {};

function cue(name, soft) {
  const key = name || ''; if ($('cue').dataset.k === key) return; $('cue').dataset.k = key; $('cue').hidden = !name; if (!name) return;
  const [word, colour] = CALL[name]; $('cue').style.setProperty('--c', colour); $('cue').innerHTML = pic(name) + `<b class="big">${word}</b>`; $('cue').className = soft ? 'soft' : ''; $('cue').style.animation = 'none'; void $('cue').offsetWidth; $('cue').style.animation = '';
}
const tell = (name, cut) => Sound.say(CALL[name][2], cut);

function plan(seed) { // lay out obstacles and coins for one run. The same seed gives the same run again; without one it is a new run, in places the last one did not visit.
  obs.forEach(o => { scene.remove(o.mesh); o.mesh.traverse(q => q.geometry?.dispose()); }); obs = []; coins.forEach(c => { c.visible = false; c.userData.s = -99; c.userData.q = []; });
  if (seed === undefined) avoid = Tracker.keep('places') || []; course = Course.course(who, new Rand(seed), avoid); total = course.total; if (mode !== 'title') Tracker.keep('places', course.places); scenery();
  const add = (type, s, mesh, more) => { scene.add(mesh); obs.push({ type, s, mesh, state: 'ahead', hits: 1, pend: 0, shake: 0, wait: true, t: 0, ...more }); };
  course.items.forEach((q, i) => add(q.type, q.s, Places.OB[Course.kindOf(q.type)][q.look](q.type), { look: q.look, hits: q.hits, wait: P.patient || i < 2 }));
  add('chest', total, W.OB.chest(...Places.CHESTS[Math.floor(course.chest * Places.CHESTS.length)]), { hits: 3 });
  course.coins.forEach((c, i) => coins[i % coins.length].userData.q.push(c)); coins.forEach(m => { if (m.userData.q.length) { m.visible = true; next(m); } });
}
function reset(w, seed) {
  who = w; P = PLAYERS[w]; D = dinos[w]; dist = 0; v = 0; stars = gold = misses = 0; rush = leap = hold = null; lane = 0; slow = 0; runAsk = 0; waited = 0; blocked = ''; prize = null; cracks = 0; stateT = 0;
  [eggMesh, critter].forEach(m => m && scene.remove(m)); eggMesh = critter = null; plan(seed); lay(); last = {};
  for (const k in dinos) { const d = dinos[k]; d.all.visible = k === w; d.all.position.set(0, 0, 0); d.all.rotation.set(0, 0, 0); d.hop = d.duck = d.lean = d.cheer = d.dizzy = 0; }
  $('meBody').setAttribute('fill', w === 'big' ? '#18b39b' : '#b25be0'); moves.ease = P.ease; Sound.lively(0);
}

function go(w, seed) { // a new run: with the camera it waits for a still pose, without it starts at once
  mode = 'wait'; reset(w, seed); Sound.tune('stomp', course.key); sign(); ['title', 'end', 'stop', 'album'].forEach(i => { $(i).hidden = true; }); $('hud').hidden = false; menuOpen = false; cue(null);
  $('eye').hidden = !cameraOn; $('keysHelp').hidden = !keysOn; $('keysHelp').textContent = matchMedia('(pointer:coarse)').matches ? 'Swipe up to jump, down to duck, sideways to dodge. Tap to punch.' : 'Arrow keys jump, duck and dodge. P punches, K kicks.';
  if (cameraOn) { moves.restart(); mode = 'wait'; nagAt = clock + 1; } else { mode = 'run'; autoRun = true; Sound.say(`Welcome to ${course.name}! Run!`); Sound.lively(1); }
}
function sign() { const e = $('isle'); e.textContent = course.name; e.className = keysOn ? 'big high' : 'big'; e.hidden = false; // the key hints need the bottom of the screen
  e.style.animation = 'none'; void e.offsetWidth; e.style.animation = ''; }

// ---- a move arrives, from the camera or from a key
const fits = (o, n) => o.type === n || (o.type === 'chest' && (n === 'punch' || n === 'kick' || (P.patient && n === 'jump'))) || (P.patient && (o.type === 'punch' || o.type === 'kick') && (n === 'punch' || n === 'kick')) || ((o.type === 'punch' || o.type === 'kick') && o.t > 5 && (n === 'punch' || n === 'kick'));
function onMove(n) {
  if (mode === 'hatch') { crack(); return; }
  if (mode !== 'run' || blocked || menuOpen || slow > 0) return;
  const o = obs.find(q => q.state !== 'done'), d = o ? o.s - dist : 99, hit = o && o.state === 'cue' && fits(o, n);
  if (n === 'punch') { D.hitArm = 1; D.side = Math.random() < .5 ? 0 : 1; } if (n === 'kick') { D.hitLeg = 1; D.side = Math.random() < .5 ? 0 : 1; }
  if (hit && ['punch', 'kick', 'chest'].includes(o.type)) { o.pend++; if (n === 'jump') D.hitArm = 1; return; }
  if (n === 'jump' && !leap) { const T = hit ? clamp(.8 + (d - 4) * .03, .8, 1.4) : .7; leap = { t: 0, T, h: hit ? 2.7 + (T - .8) * 1.4 : 1.7 }; Sound.fx('jump'); if (hit) rush = { v: d / (T * .5), until: () => dist >= o.s }; }
  if (n === 'duck') { Sound.fx('duck'); hold = { duck: true, until: hit ? () => dist > o.s + 1.8 : null, t: .5 }; if (hit) rush = { v: clamp(d / .6, P.base, 30), until: () => dist > o.s + 1.2 }; }
  if (n === 'left' || n === 'right') { Sound.fx('side'); if (hit) { hold = { x: n === 'left' ? -2.5 : 2.5, until: () => dist > o.s + 2 }; rush = { v: clamp(d / .9, P.base, 26), until: () => dist > o.s + 1 }; } else if (keysOn) hold = { x: n === 'left' ? -2.4 : 2.4, t: 1 }; }
  if (hit) { o.state = 'clear'; cheer(o); }
}
function cheer(o) { stars++; misses = 0; cue(null); Sound.fx('star'); burst(D.all.position.x, 2, -1, 12, ['#ffc531', '#fff', '#ffe48a'], .22, 5); if (o.type !== 'chest' && Math.random() < .6) Sound.say(one(PRAISE), false); }
function strike(o) {
  o.hits--; o.shake = .4; const z = -(o.s - dist);
  if (o.hits > 0) { Sound.fx('hit'); burst(0, 1.2, z + 1, 10, Places.BITS[o.look] || ['#ffc531', '#cc5a3a'], .28, 5); return; }
  Sound.fx('smash');
  if (o.type === 'chest') { o.state = 'clear'; cheer(o); treasure(o); return; }
  burst(0, .6, z, 60, Places.BITS[o.look], .55, 11); o.mesh.visible = false; o.state = 'clear'; cheer(o);
}
function bump(o) { // missed it: a wobble, a laugh, and on we go
  o.state = 'bumped'; misses++; slow = 1; v = 0; rush = null; D.dizzy = 1; cue(null); Sound.fx('bump'); Sound.say(one(['Oopsy! Keep going!', 'Boing! On we go!', 'Whoops! Nearly!']), true); burst(D.all.position.x, 1.8, -1, 14, ['#ffc531', '#fff'], .2, 4); o.fly = { vy: 9, vz: -10, w: rnd(-4, 4) };
}

function treasure(o) { mode = 'treasure'; stateT = 0; prize = o; cue(null); Sound.fx('win'); Sound.say('You found the treasure!', true); }
function hatch() {
  mode = 'hatch'; stateT = 0; cracks = 0; const all = W.critters.map((_, i) => i), fresh = all.filter(i => !found[W.critters[i].name]); prize = W.critters[one(fresh.length ? fresh : all)];
  eggMesh = at(W.egg(one(['#5ec8f2', '#ff9f43', '#b25be0', '#ff7d9c', '#77cf57'])), 2.1, 0, 1.1); eggMesh.scale.setScalar(1.5); scene.add(eggMesh); cue('jump'); Sound.say('An egg! Jump to crack it!', false);
}
function crack() {
  if (!eggMesh || stateT < .8 || clock - (crack.at || 0) < .45) return; crack.at = clock; cracks++; Sound.fx('crack'); eggMesh.userData.wob = 1; burst(2.1, 1, 1.6, 8, ['#fff3d6', '#fff'], .18, 4);
  if (cracks < 3) return;
  burst(2.1, .8, 1.4, 40, ['#fff3d6', '#fff', '#5ec8f2', '#ffc531'], .3, 8); scene.remove(eggMesh); eggMesh = null; cue(null);
  critter = at(prize.make(), 2.1, 0, 1.1); scene.add(critter); mode = 'meet'; stateT = 0; Sound.fx('win'); Sound.say(`Hooray! You found ${prize.name}!`, true);
  found = { ...found, [prize.name]: (found[prize.name] || 0) + 1 }; Tracker.keep('found', found); save();
}
function finish() {
  mode = 'end'; stateT = 0; const other = who === 'big' ? 'little' : 'big', n = PLAYERS[other].name; $('end').hidden = false; $('hud').hidden = true; moves.handAt = 0;
  $('endTitle').textContent = `You found ${prize.name}!`; $('endText').textContent = `${stars} stars and ${gold} coins on ${course.name}.` + (cameraOn ? ` ${n}'s turn next. Hold one hand up high to start.` : '');
  $('endPic').innerHTML = cameraOn ? pic('hand') : ''; $('next').textContent = `${n}'s turn`; $('next').onclick = () => go(other); $('same').textContent = `${P.name} again`; $('same').onclick = () => go(who);
  if (cameraOn) Sound.say(`${n}, your turn! Put your hand up high!`, false);
}

// ---- collection, saved with the page so it is there on the next visit
async function save() { try { if (db) await db.doc('album/critters').set({ found }); } catch (e) { console.warn(e); } }
(async () => {
  try {
    db = await window.claude?.use?.('db') || null; if (!db) return;
    const s = await db.doc('album/critters').get(); if (s.metadata?.fromCache && !s.exists) return;
    const old = s.exists ? s.data().found || {} : {}, both = { ...old }; for (const k in found) both[k] = Math.max(both[k] || 0, found[k]);
    const more = JSON.stringify(both) !== JSON.stringify(old); found = both; Tracker.keep('found', found); if (more) save();
  } catch (e) { console.warn(e); }
})();
const portrait = {};
function snap(name, make) {
  if (portrait[name]) return portrait[name];
  const r = snap.r ||= new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }), s = new THREE.Scene(), c = new THREE.PerspectiveCamera(32, 1, .1, 50), l = new THREE.DirectionalLight('#fff', .7); r.setSize(260, 260); l.position.set(-3, 5, 6);
  const m = make(); m.rotation.y = -.45; s.add(new THREE.HemisphereLight('#fff', '#d8b98a', .8), l, m); c.position.set(0, 1.5, 4.1); c.lookAt(0, .75, 0); r.render(s, c); return portrait[name] = r.domElement.toDataURL();
}
function book() {
  $('grid').innerHTML = W.critters.map((c, i) => `<figure class="${found[c.name] ? '' : 'no'}"><img src="${snap(c.name, c.make)}" alt="${found[c.name] ? c.name : 'Not found yet'}"><figcaption>${found[c.name] ? c.name : '?'}</figcaption></figure>`).join(''); $('album').hidden = false; $('shut').focus();
}

// ---- what the camera sees
function hear() {
  if (last.r !== moves.count) { last = { r: moves.count, c: { ...moves.count } }; return; }
  for (const n of ['jump', 'duck', 'left', 'right', 'punch', 'kick']) { if (moves.count[n] > last.c[n]) onMove(n); last.c[n] = moves.count[n]; }
}
Tracker.onFrame = t => {
  if (!cameraOn) return; hear();
  if (mode === 'wait' && moves.phase === 'go' && !moves.hint) { mode = 'run'; cue(null); tip(''); runAsk = -1; Sound.fx('call'); sign(); Sound.say(`Welcome to ${course.name}! Run!`); Sound.lively(1); cue('run'); setTimeout(() => { if ($('cue').dataset.k === 'run') cue(null); }, 1800); }
  if (mode === 'end' && stateT > 1.5 && moves.handAt && t - moves.handAt > 900) go(who === 'big' ? 'little' : 'big');
};
function watch() { // stop the game when the player is too close, off the mat or out of view
  if (!cameraOn || mode === 'title' || mode === 'end' || mode === 'meet') { blocked = ''; return; }
  if (mode === 'wait') {
    const k = !Tracker.ready || moves.phase === 'go' ? null : moves.phase === 'hold' ? 'still' : ({ feet: 'back', head: 'back', far: 'mat', body: 'mat', hand: 'still', none: 'mat' })[moves.hint] || 'mat';
    if (Tracker.broken) return ask('The tracker could not start on this device', '');
    if (!Tracker.ready) return ask('Waking up the dinosaurs…', ''); hush(); cue(k); tip(moves.tilt === 'up' ? 'Tilt the camera up, to leave room above the head.' : moves.tilt === 'down' ? 'Tilt the camera down, to show the feet.' : ''); if (k && clock > nagAt) { tell(k); nagAt = clock + 6; } return;
  }
  const bad = moves.phase === 'close' ? 'back' : moves.phase === 'off' || moves.phase === 'look' ? 'mat' : '';
  if (bad && bad === blocked) { if (clock > nagAt) { tell(bad); nagAt = clock + 5; } }
  else if (bad) { if (!blockedAt) blockedAt = clock; if (clock - blockedAt > .5) { blocked = bad; ask(bad === 'back' ? 'Too close! Step back' : 'Back to the mat!', bad); nagAt = clock; } }
  else { blockedAt = 0; if (blocked) { blocked = ''; hush(); } }
}
function tip(s) { if ($('tip').textContent !== s) { $('tip').textContent = s; $('tip').hidden = !s; } }
function ask(text, p) { if (menuOpen) return; if ($('stopText').textContent !== text) { $('stopText').textContent = text; $('stopPic').innerHTML = p ? pic(p) : ''; } $('stopRow').hidden = true; $('stop').hidden = false; }
function hush() { if (!menuOpen) { $('stop').hidden = true; $('stopText').textContent = ''; } }
function menu(open) { menuOpen = open; if (open) { $('stopText').textContent = 'Paused'; $('stopPic').innerHTML = ''; $('stopRow').hidden = false; $('cams').hidden = !(cameraOn && Tracker.many); $('stop').hidden = false; $('go').focus(); } else { $('stop').hidden = true; $('stopText').textContent = ''; } }

// ---- one tick of the run
function tick(dt) {
  const o = obs.find(q => q.state !== 'done'), d = o ? o.s - dist : 99, cam_ = cameraOn, running = autoRun && keysOn ? true : moves.on.run, smash = o && ['punch', 'kick', 'chest'].includes(o.type);
  let want = running ? P.base * (keysOn ? 1 : .82 + .42 * clamp((moves.cadence - 90) / 130, 0, 1)) : 0;
  if (o && o.state === 'ahead' && d < P.warn * P.base) { o.state = 'cue'; o.t = 0; const k = P.patient && (o.type === 'punch' || o.type === 'kick') ? 'smash' : o.type; cue(k); Sound.fx('call'); tell(k); }
  if (o && o.state === 'cue') {
    o.t += dt; want = Math.max(want, P.base * .7); const stand = smash ? 2.9 : 3.4, pause = smash || o.wait || misses >= 2;
    if (pause) want = Math.min(want, Math.max(0, (d - stand) * 2.6));
    if (o.pend > 0) { if (d < stand + .5) { o.pend--; strike(o); } else rush = { v: clamp((d - stand) * 7, P.base, 55), until: () => o.s - dist < stand + .3 }; }
    if (pause && d < stand + .6) { waited += dt; if (waited > 3.6) { waited = 0; o.nag = (o.nag || 0) + 1; const k = $('cue').dataset.k; if (k) { tell(k); $('cue').dataset.k = ''; cue(k); } } if (o.nag > 1 && !o.help) help(o); } else waited = 0;
    if (!pause && !smash && d < .9) bump(o);
  }
  if (o && (o.state === 'clear' || o.state === 'bumped') && (o.state === 'bumped' || o.type === 'punch' || o.type === 'kick' || dist > o.s + 1.5)) { if (o.type !== 'chest') { o.state = 'done'; o.gone = true; } }
  if (!running && !(o && o.state !== 'ahead')) { runAsk += dt; if (runAsk > 2.2) { runAsk = -3; cue('run'); tell('run'); } } else if (running) { runAsk = 0; if ($('cue').dataset.k === 'run' && !(o && o.state === 'cue')) setTimeout(() => $('cue').dataset.k === 'run' && cue(null), 500); }
  slow = Math.max(0, slow - dt); if (slow > 0) want = 0;
  v += (want - v) * Math.min(1, dt * (want > v ? 3.2 : 4.5)); let sp = v;
  if (rush) { if (rush.until()) { rush = null; v = Math.max(v, P.base * .8); } else sp = Math.max(v, rush.v); }
  dist += sp * dt;
  // where the dinosaur stands across the path: it copies the player, except while passing a side obstacle
  let x = keysOn ? 0 : clamp(-(moves.now.left || 0) / 100 / .32 * 2.3, -2.4, 2.4); if (Math.abs(x) < .35) x = 0; if (o && o.state === 'cue' && !(o.type === 'left' || o.type === 'right')) x *= .4;
  let duck = cam_ && moves.on.duck; if (hold) { if (hold.x !== undefined) x = hold.x; if (hold.duck) duck = true; if (hold.until ? hold.until() : (hold.t -= dt) < 0) hold = null; }
  const px = D.all.position.x; D.all.position.x = lerp(px, x, Math.min(1, dt * 7)); D.lean = clamp((px - D.all.position.x) / dt * .035, -.3, .3); D.duck = lerp(D.duck, duck ? 1 : 0, Math.min(1, dt * 14));
  if (leap) { leap.t += dt; const k = leap.t / leap.T; D.hop = k >= 1 ? 0 : Math.sin(k * Math.PI) * leap.h; if (k >= 1) { leap = null; burst(D.all.position.x, 0, 0, 6, ['#fbe3ab', '#fff'], .2, 3); } }
  for (const m of coins) if (m.visible && Math.abs(m.userData.s - dist) < .9 && Math.abs(m.position.x - D.all.position.x) < 1.7 && Math.abs(m.userData.y - D.hop - .8) < 1.9) { gold++; Sound.fx('coin'); burst(m.position.x, m.userData.y, 0, 3, ['#ffc531', '#ffe48a'], .14, 3); next(m); } else if (m.visible && m.userData.s < dist - 5) next(m);
  $('me').style.left = 5 + clamp(dist / total, 0, 1) * 90 + '%'; if ($('stars').textContent !== '' + stars) $('stars').textContent = stars; if ($('coins').textContent !== '' + gold) $('coins').textContent = gold;
  return sp;
}
const next = m => { const q = m.userData.q.shift(); if (!q) { m.visible = false; return; } m.userData.s = q[0]; m.position.x = q[1]; m.userData.y = q[2]; };
function help(o) { // the parrot lends a wing, so nobody gets stuck
  o.help = true; Sound.say('Parrot helps!', true); parrot.userData.help = 1.6; const t = o.type;
  setTimeout(() => { if (mode !== 'run' || o.state !== 'cue') return; const d = o.s - dist;
    if (['punch', 'kick', 'chest'].includes(t)) { o.pend += o.hits; return; } o.state = 'clear'; cue(null); misses = 0;
    if (t === 'jump') { leap = { t: 0, T: 1.1, h: 3 }; rush = { v: d / .55, until: () => dist >= o.s }; } else { hold = t === 'duck' ? { duck: true, until: () => dist > o.s + 1.8 } : { x: t === 'left' ? -2.5 : 2.5, until: () => dist > o.s + 2 }; rush = { v: P.base, until: () => dist > o.s + 1 }; } }, 900);
}

// ---- draw everything, every frame
const look = new THREE.Vector3(0, 1.6, -7), eyeAt = new THREE.Vector3(0, 4.6, 8.6), wantEye = new THREE.Vector3(), wantLook = new THREE.Vector3();
let grade = 0, slowFrames = 0, allFrames = 0; // on a phone that is also doing the tracking, draw less when it struggles
function ease_(ms) { if (mode !== 'run' || document.hidden) return; allFrames++; if (ms > 30) slowFrames++; if (allFrames < 90) return; if (slowFrames > 45 && grade < 3) { grade++; if (grade === 2) { renderer.shadowMap.enabled = false; sun.castShadow = false; } size(); } allFrames = slowFrames = 0; }
function size() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, [1.5, 1, .8, .6][grade])); renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < h ? 74 : 56; camera.updateProjectionMatrix(); }
addEventListener('resize', size); size();
let before = performance.now();
function frame(nowMs) {
  requestAnimationFrame(frame); ease_(nowMs - before); const dt = Math.min(.1, (nowMs - before) / 1000 || .016); before = nowMs; const t = clock += dt; stateT += dt; watch();
  const frozen = blocked || menuOpen || !$('album').hidden; let sp = 0;
  if (mode === 'run' && !frozen) sp = tick(dt);
  if (mode === 'treasure' && !frozen) { const z = -(prize.s - dist); prize.mesh.userData.lid.rotation.x = lerp(prize.mesh.userData.lid.rotation.x, -1.9, dt * 5); D.cheer = Math.min(1, D.cheer + dt * 3); D.hop = Math.abs(Math.sin(stateT * 6)) * .7; if (stateT < 2.4 && Math.random() < dt * 26) { burst(rnd(-1, 1), 1.6, z, 3, ['#ffc531', '#ffe48a', '#f0a019', '#5ec8f2', '#f0433a'], .3, 8); gold++; $('coins').textContent = gold; } if (stateT > 3.4) hatch(); }
  if (mode === 'hatch' && !frozen) { D.hop = 0; if (stateT > 5 + cracks * 2.2) crack(); }
  if (mode === 'meet' || mode === 'end') { D.hop = Math.max(0, Math.sin(stateT * 7)) * .5; if (critter) { const k = Math.min(1, stateT * 2.4); critter.scale.setScalar(1.55 * (1 + Math.sin(Math.min(1, k) * 3.14) * .35) * k); critter.position.y = Math.abs(Math.sin(stateT * 4)) * .45; critter.rotation.y = Math.sin(stateT * 1.6) * .5; } if (mode === 'meet' && stateT > 3.6) finish(); }
  if (eggMesh) { eggMesh.userData.wob = Math.max(0, (eggMesh.userData.wob || 0) - dt * 2); eggMesh.rotation.z = Math.sin(t * 24) * .22 * eggMesh.userData.wob + Math.sin(t * 3) * .05; }

  // the island slides past
  for (const m of slabs) { while (m.userData.s < dist - 14) { m.userData.s += slabs.length * 4; m.geometry = land[zoneAt(m.userData.s)].slabs[m.userData.i % 2]; } m.position.z = -(m.userData.s - dist); }
  for (const m of props) { if (m.userData.s < dist - 11) plant(m, m.userData.s + 112); m.position.z = -(m.userData.s - dist); }
  for (const m of foam) { if (m.userData.s < dist - 8) m.userData.s += 104; m.position.z = -(m.userData.s - dist); m.position.y = -.36 + Math.sin(t * 1.7 + m.userData.s) * .07; }
  for (const m of coins) if (m.visible) { m.position.z = -(m.userData.s - dist); m.position.y = m.userData.y + Math.sin(t * 3 + m.userData.s) * .08; m.rotation.y = t * 3 + m.userData.s * .3; }
  for (const o of obs) {
    if (o.fly) { o.fly.vy -= 24 * dt; o.mesh.position.y += o.fly.vy * dt; o.up = (o.up || 0) + o.fly.vz * dt; o.mesh.rotation.x += o.fly.w * dt; if (o.mesh.position.y < -12) o.mesh.visible = false; }
    o.mesh.position.z = -(o.s - dist) + (o.up || 0); if (o.shake > 0) { o.shake -= dt; o.mesh.position.x = Math.sin(t * 60) * .12 * o.shake * 2; } else if (!o.fly) o.mesh.position.x = 0;
    const d = o.s - dist; if (!o.fly && o.hits > 0 || o.type === 'chest') o.mesh.visible = d < 96 && d > -10; if (o.mesh.visible) o.mesh.userData.tick?.(t);
    if (o.state === 'cue' && !o.shake) o.mesh.scale.setScalar((o.type === 'chest' ? 1.25 : 1) * (1 + Math.max(0, Math.sin(t * 7)) * .035));
  }
  bit.forEach((b, i) => { if (b.life <= 0) return; b.life -= dt; b.vy -= 22 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt + sp * dt; if (b.y < .1) { b.y = .1; b.vy *= -.42; b.vx *= .7; b.vz *= .7; } const s = b.life > 0 ? b.s * Math.min(1, b.life * 3) : 0; bits.setMatrixAt(i, M4.compose(V3.set(b.x, b.y, b.z), Q.setFromEuler(E3.set(b.r += b.w * dt, b.r, 0)), S3.set(s, s, s))); }); bits.instanceMatrix.needsUpdate = true;
  const p = mode === 'title' ? 0 : clamp(dist / total, 0, 1) * 3, a = clamp(Math.floor(p), 0, 2), b = Math.min(2, a + 1), k = clamp((p - a - .7) / .3, 0, 1);
  scene.background.copy(SKY[a]).lerp(SKY[b], k); scene.fog.color.copy(scene.background); sea.material.color.copy(SEA[a]).lerp(SEA[b], k); document.body.style.background = '#' + scene.background.getHexString();
  { const kind = land[clamp(Math.floor(p + .15), 0, 2)].air; if (kind !== air.kind) air.set(kind); air.tick(dt, t, sp); const sails = friend === friends[0] || friend === friends[1] || friend === friends[3]; friend.position.y = -.95 + (sails ? Math.sin(t * .9) * .2 : 0); friend.rotation.z = sails ? Math.sin(t * .8) * .03 : 0; friend.position.z = -40 + Math.min(30, p * 22); friend.visible = p < 1.4; }
  clouds.forEach((c, i) => { c.position.x += dt * (.4 + i * .12); if (c.position.x > 70) c.position.x = -70; });

  // dinosaurs and the camera man
  const wide = innerWidth > innerHeight, front = ['hatch', 'meet', 'end'].includes(mode);
  if (mode === 'title') {
    const A = dinos.big, B = dinos.little; A.all.visible = B.all.visible = true; A.all.position.x = wide ? 2.3 : -1.1; A.all.position.z = -.4; B.all.position.x = wide ? 4.6 : 1.3; B.all.position.z = .9; A.all.rotation.y = Math.PI + .5; B.all.rotation.y = Math.PI + .25; A.cheer = B.cheer = Math.max(0, Math.sin(t * 1.4)) * .9; A.hop = Math.max(0, Math.sin(t * 2.8)) * .3; B.hop = Math.max(0, Math.sin(t * 2.8 + 1.6)) * .34;
    wantEye.set(wide ? .2 : 0, 2.5, wide ? 8.6 : 10.5); wantLook.set(wide ? .5 : 0, wide ? 2 : -3.4, -4);
  } else if (front) { D.all.rotation.y = lerp(D.all.rotation.y, Math.PI + .25, Math.min(1, dt * 5)); D.all.position.x = lerp(D.all.position.x, -1.3, Math.min(1, dt * 4)); D.all.position.z = 1; D.cheer = mode === 'hatch' ? .3 : 1; wantEye.set(.4, 2.6, wide ? 8.8 : 11); wantLook.set(.4, mode === 'end' ? .5 : 1.3, 0); }
  else { wantEye.set(D.all.position.x * .35, wide ? 6.7 : 8, (wide ? 8.7 : 11) + Math.min(2.2, sp * .05)); wantLook.set(D.all.position.x * .5, .7 + D.hop * .15, -8); }
  for (const q in dinos) if (dinos[q].all.visible) dinos[q].pose(dt, t + (q === 'big' ? 0 : 2), dinos[q] === D && mode !== 'title' ? sp : 0);
  const ph = parrot.userData.help = Math.max(0, (parrot.userData.help || 0) - dt); parrot.userData.tick(t); parrot.position.lerp(V3.set(D.all.position.x + (mode === 'title' ? (wide ? -2.2 : .2) : ph ? 0 : 2.9), (ph ? 3.6 : 2.5) + D.hop + Math.sin(t * 3) * .2, (mode === 'title' ? -.4 : .3)), Math.min(1, dt * 4)); parrot.rotation.y = mode === 'title' || front ? Math.PI : 0;
  const ease = Math.min(1, dt * (mode === 'title' ? 30 : 3.4)); eyeAt.lerp(wantEye, ease); look.lerp(wantLook, ease); camera.position.copy(eyeAt); camera.lookAt(look); renderer.render(scene, camera);
}

// ---- buttons and keys
function loud() { const on = Tracker.keep('sound') ?? true; Sound.set(on); $('sound').textContent = $('sound2').textContent = on ? 'Sound on' : 'Sound off'; }
loud(); $('sound').onclick = $('sound2').onclick = () => { Sound.start(); Tracker.keep('sound', !(Tracker.keep('sound') ?? true)); loud(); };
async function withCamera(w) {
  Sound.start(); $('note').className = ''; $('note').textContent = 'Starting the camera…';
  try { if (!Tracker.on) await Tracker.open(); cameraOn = true; keysOn = autoRun = false; go(w); }
  catch (e) { $('note').className = 'bad'; $('note').textContent = e.name === 'NotAllowedError' ? 'The camera is blocked. Allow it for this page in the browser settings, then press the button again.' : e.name === 'NotFoundError' ? 'No camera was found. You can still try the game without one.' : 'The camera did not start. Close any other app that is using it, then try again.'; }
}
function home() { Tracker.close(); cameraOn = keysOn = autoRun = false; mode = 'title'; reset(who); mode = 'title'; menu(false); blocked = ''; Sound.lively(0); cue(null); ['hud', 'end', 'stop', 'album'].forEach(i => { $(i).hidden = true; }); $('title').hidden = false; $('note').className = ''; $('note').textContent = 'Put the camera at chest height next to the TV. The player stands about 2 m back, in view from head to feet. The video stays on this device.'; }
$('big').onclick = () => withCamera('big'); $('little').onclick = () => withCamera('little'); $('keys').onclick = () => { Sound.start(); keysOn = true; cameraOn = false; go('big'); };
$('book').onclick = book; $('shut').onclick = () => { $('album').hidden = true; }; $('home').onclick = $('home2').onclick = home; $('menu').onclick = () => menu(true); $('go').onclick = () => menu(false); $('redo').onclick = () => go(who, course.seed); $('cams').onclick = async () => { await Tracker.next(); go(who, course.seed); };
$('full').onclick = async () => { try { if (document.fullscreenElement) await document.exitFullscreen(); else await document.documentElement.requestFullscreen(); } catch {} };
const KEY = { ArrowUp: 'jump', ArrowDown: 'duck', ArrowLeft: 'left', ArrowRight: 'right', p: 'punch', P: 'punch', k: 'kick', K: 'kick' };
addEventListener('keydown', e => { if (e.key === 'Escape') { if (!$('album').hidden) $('album').hidden = true; else if (mode !== 'title' && mode !== 'end') menu(!menuOpen); return; } if (keysOn && KEY[e.key] && !e.repeat) { e.preventDefault(); onMove(KEY[e.key]); } });
let touch = null; $('world').addEventListener('pointerdown', e => { touch = [e.clientX, e.clientY]; });
addEventListener('pointerup', e => { if (!touch || !keysOn) { touch = null; return; } const dx = e.clientX - touch[0], dy = e.clientY - touch[1]; touch = null; if (Math.hypot(dx, dy) < 24) { const o = obs.find(q => q.state !== 'done'); onMove(o?.type === 'kick' ? 'kick' : 'punch'); } else onMove(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'jump' : 'duck'); });
document.addEventListener('visibilitychange', () => { before = performance.now(); if (document.hidden && mode === 'run' && !menuOpen) menu(true); });
window.Game = { onMove, get state() { return { mode, who, seed: course.seed, name: course.name, places: course.places, dist, total, v, stars, gold, misses, blocked, cue: $('cue').dataset.k || '', ob: obs.find(q => q.state !== 'done') }; }, go, get obs() { return obs; } };
reset('big'); mode = 'title'; requestAnimationFrame(frame);
}
