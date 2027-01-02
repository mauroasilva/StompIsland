// Everything you can see: a small kit that builds block models, then the dinosaurs, obstacles, critters and scenery.
// A block is [x, y, z, width, height, depth, colour]. x and z are its centre, y is its bottom edge.
(function () {
  const bend = m => { m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n mvPosition.y -= mvPosition.z * mvPosition.z * 0.0022; gl_Position = projectionMatrix * mvPosition;'); }; return m; };
  const solid = bend(new THREE.MeshLambertMaterial({ vertexColors: true }));
  const far = new THREE.MeshLambertMaterial({ vertexColors: true, fog: false });
  const unit = new THREE.BoxGeometry(1, 1, 1).toNonIndexed(), UP = unit.attributes.position.array, UN = unit.attributes.normal.array;
  const C = new THREE.Color();

  function geometry(blocks) {
    const n = UP.length, p = new Float32Array(n * blocks.length), q = new Float32Array(n * blocks.length), c = new Float32Array(n * blocks.length);
    blocks.forEach((b, i) => {
      const [x, y, z, w, h, d, col] = b; C.set(col);
      const k = 1 + (((i * 37) % 7) - 3) * 0.012; // tiny shade changes keep big shapes lively
      for (let j = 0; j < n; j += 3) {
        const o = i * n + j;
        p[o] = UP[j] * w + x; p[o + 1] = (UP[j + 1] + 0.5) * h + y; p[o + 2] = UP[j + 2] * d + z;
        q[o] = UN[j]; q[o + 1] = UN[j + 1]; q[o + 2] = UN[j + 2];
        c[o] = C.r * k; c[o + 1] = C.g * k; c[o + 2] = C.b * k;
      }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(q, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    return g;
  }
  const model = (blocks, mat = solid) => { const m = new THREE.Mesh(geometry(blocks), mat); m.castShadow = m.receiveShadow = true; return m; };
  const group = (...kids) => { const g = new THREE.Group(); kids.forEach(k => g.add(k)); return g; };
  const at = (o, x, y, z) => { o.position.set(x, y, z); return o; };
  const ring = (n, r, f) => Array.from({ length: n }, (_, i) => f(Math.cos(i / n * 6.283) * r, Math.sin(i / n * 6.283) * r, i));

  const INK = '#2a1740', GOLD = '#ffc531', RED = '#f0433a', CREAM = '#fff3d6';

  // ---- the two pirates. They face away from the camera (towards -z) while running.
  function dino(kind) {
    const rex = kind !== 'pip', cap = kind === 'rumble', [A, B, L, S] = { chomp: ['#18b39b', '#0f8f80', '#ffe9a8', '#ff8a2b'], pip: ['#b25be0', '#8f3fc2', '#ffd6ea', '#ff6fae'], rumble: ['#ef7a3a', '#c95a28', '#ffe6bd', '#3f6fd1'] }[kind], HAT = cap ? '#8e1f3a' : INK;
    const body = model([[0, 0, 0, 1, 1, 1.05, A], [0, .08, -.5, .74, .78, .12, L], [0, .98, -.05, .84, .14, .84, RED], [.3, .72, .5, .2, .34, .08, RED],
      [0, .98, .5, .2, .24, .2, S], [0, .6, .56, .2, .26, .2, S], [0, .2, .56, .2, .26, .2, S]]);
    const eye = s => [[s * .58, .42, -.28, .1, .34, .3, '#fff'], [s * .62, .46, -.34, .08, .22, .16, INK], [s * .645, .58, -.36, .05, .08, .07, '#fff']];
    const headBlocks = rex
      ? [[0, .12, -.1, 1.14, .74, 1.02, A], [0, .1, -.76, .9, .38, .42, A], [.34, .5, -.63, .26, .26, .08, '#fff'], [.32, .52, -.68, .13, .19, .05, INK], [.35, .62, -.71, .05, .06, .03, '#fff'], [-.34, .46, -.64, .32, .3, .1, INK], [0, -.02, -.52, .86, .18, .84, L], [.24, .46, -.96, .12, .08, .06, B], [-.24, .46, -.96, .12, .08, .06, B],
        ...[-.3, -.1, .1, .3].map(x => [x, .08, -.95, .1, .1, .06, '#fff']), ...eye(1), [-.6, .36, -.3, .1, .4, .4, INK], [0, .74, -.1, 1.2, .08, 1.08, INK],
        [0, .84, -.05, 1.66, .26, .62, HAT], [0, 1.1, -.05, 1.14, .24, .54, HAT], [0, 1.34, -.05, .6, .16, .46, HAT], ...(cap ? [[0, -.3, -.8, .84, .34, .36, CREAM], [0, -.46, -.8, .5, .2, .3, CREAM], [.56, 1.06, .1, .14, .62, .3, '#fff'], [.66, 1.56, .14, .14, .26, .26, '#fff']] : []), [0, .84, -.38, 1.68, .08, .06, GOLD], [0, .84, .28, 1.68, .08, .06, GOLD],
        ...[-1, 1].flatMap(f => [[0, .98, f > 0 ? .29 : -.37, .24, .2, .06, CREAM], ...[-.17, 0, .17].map(x => [x, 1.2, f > 0 ? .25 : -.35, .1, .12, .06, CREAM])])]
      : [[0, .1, -.12, 1.1, .74, .98, A], [0, .06, -.74, .62, .44, .4, L], [0, .28, -.98, .5, .2, .14, '#ffb02e'], ...eye(1), ...eye(-1), ...[-.32, .32].flatMap(x => [[x, .52, -.63, .25, .27, .08, '#fff'], [x * .94, .54, -.68, .13, .2, .05, INK], [x * .94 + .03, .65, -.71, .05, .06, .03, '#fff']]),
        [0, .3, .42, 1.7, 1.02, .2, S], [0, 1.28, .42, 1.1, .2, .2, S], [0, .46, .54, 1.3, .7, .1, L], ...[-.72, -.36, 0, .36, .72].map(x => [x, x ? 1.3 : 1.46, .42, .2, .22, .22, CREAM]),
        [.34, .84, -.34, .18, .5, .18, CREAM], [-.34, .84, -.34, .18, .5, .18, CREAM], [.34, 1.3, -.36, .12, .18, .12, '#fff'], [-.34, 1.3, -.36, .12, .18, .12, '#fff'], [0, .48, -.9, .16, .28, .16, CREAM],
        [0, .8, -.08, 1.16, .14, .9, RED], [-.5, .86, .1, .18, .14, .3, RED]];
    const head = at(group(model(headBlocks)), 0, 1.1, -.12);
    const leg = s => at(group(model([[0, -.5, 0, .38, .5, .46, B], [0, -.62, -.1, .44, .16, .64, A], ...[-.13, 0, .13].map(x => [x, -.62, -.44, .09, .1, .08, CREAM])])), s * .32, .62, 0);
    const arm = s => at(group(model([[0, -.34, 0, .22, .36, .24, B], [0, -.58, -.04, .36, .3, .36, GOLD], [0, -.32, -.04, .3, .07, .3, CREAM]])), s * .6, .86, -.12);
    const tail3 = at(group(model([[0, -.1, .2, .26, .24, .44, A], [0, .1, .2, .1, .16, .2, S]])), 0, .04, .5), tail2 = at(group(model([[0, -.16, .25, .44, .4, .54, A], [0, .22, .25, .14, .2, .24, S]]), tail3), 0, .04, .5);
    const tail = at(group(model([[0, -.24, .22, .66, .58, .56, A], [0, .32, .22, .16, .22, .26, S]]), tail2), 0, .42, .46);
    const legs = [leg(-1), leg(1)], arms = [arm(-1), arm(1)], top = at(group(body, head, tail, ...arms), 0, .58, 0), all = group(top, ...legs);
    const d = { all, top, head, tail, tail2, tail3, legs, arms, step: 0, duck: 0, hop: 0, colours: [A, B, L, S], lean: 0, hitArm: 0, hitLeg: 0, side: 0, dizzy: 0, cheer: 0 };
    d.pose = (dt, t, speed) => {
      d.step += dt * Math.min(15, 3 + speed * 1.15) * (speed > .2 ? 1 : 0); const go = Math.min(1, speed / 3), s = Math.sin(d.step), air = d.hop > .05;
      legs.forEach((l, i) => { l.rotation.x = air ? (i ? .7 : -.5) : (i ? s : -s) * .95 * go; l.position.y = .62 - d.duck * .2; });
      if (d.hitLeg > 0) legs[d.side].rotation.x = Math.sin(Math.min(1, d.hitLeg * 3) * 1.57) * 1.6;
      arms.forEach((a, i) => { a.rotation.x = (i ? -s : s) * .9 * go + .5 + d.cheer * 2.3; a.rotation.z = (i ? 1 : -1) * (.15 + d.cheer * .35 + (air ? .9 : 0)); });
      if (d.hitArm > 0) { arms[d.side].rotation.x = 1.75; arms[d.side].rotation.z = 0; arms[d.side].position.z = -.12 - Math.sin(Math.min(1, d.hitArm * 3) * 1.57) * .55; } else arms.forEach(a => { a.position.z = -.12; });
      top.position.y = .58 + Math.abs(s) * .1 * go + Math.sin(t * 2.4) * .02 - d.duck * .36; top.rotation.x = -.1 * go - d.duck * .5; top.scale.y = 1 - d.duck * .28;
      head.rotation.x = d.duck * .35 + Math.sin(d.step * 2) * .04 * go; head.rotation.z = Math.sin(t * 1.3) * .03 + d.dizzy * Math.sin(t * 14) * .25;
      tail.rotation.y = Math.sin(t * 3 + d.step) * .2; tail2.rotation.y = Math.sin(t * 3 + d.step - .6) * .25; tail3.rotation.y = Math.sin(t * 3 + d.step - 1.2) * .3; tail.rotation.x = d.duck * .4 - .12;
      all.rotation.z = d.lean; all.position.y = d.hop;
      for (const k of ['hitArm', 'hitLeg', 'dizzy']) d[k] = Math.max(0, d[k] - dt * (k === 'dizzy' ? 1 : 2.6));
    };
    return d;
  }

  // ---- obstacles
  const crate = (x, y, z, s = 1.15) => [[x, y, z, s, s, s, '#c98643'], ...[0, s - .16].map(k => [x, y + k, z, s + .06, .16, s + .06, '#a5652c']), [x - s / 2 + .07, y, z, .16, s, s + .06, '#a5652c'], [x + s / 2 - .07, y, z, .16, s, s + .06, '#a5652c']];
  const crab = (x, y, z) => [[x, y + .1, z, .6, .32, .42, RED], [x - .44, y + .3, z + .1, .24, .24, .22, '#ff6b5e'], [x + .44, y + .3, z + .1, .24, .24, .22, '#ff6b5e'], [x - .14, y + .42, z + .1, .12, .22, .12, '#fff'], [x + .14, y + .42, z + .1, .12, .22, .12, '#fff'], [x - .14, y + .5, z + .17, .07, .09, .03, INK], [x + .14, y + .5, z + .17, .07, .09, .03, INK]];
  const fist = (z, y = 1.3) => [[0, y - .62, z, 1.5, 1.5, .1, CREAM], [0, y - .5, z + .05, 1.26, 1.26, .08, RED], [0, y - .22, z + .1, .62, .44, .08, CREAM], ...[-.24, -.08, .08, .24].map(x => [x, y + .22, z + .1, .13, .2, .08, CREAM]), [-.38, y - .1, z + .1, .14, .26, .08, CREAM]];
  const foot = (z, y = 1.3) => [[0, y - .62, z, 1.5, 1.5, .1, CREAM], [0, y - .5, z + .05, 1.26, 1.26, .08, '#2f7fe0'], [.04, y - .36, z + .1, .34, .34, .08, CREAM], [0, y - .06, z + .1, .46, .26, .08, CREAM], ...[-.24, -.08, .08, .24].map((x, i) => [x, y + .26 - i * .02, z + .1, .12, .14, .08, CREAM])];
  const barrel = (x, y, z, k = 1) => [[x, y, z, 1.1 * k, 1.5 * k, 1.1 * k, '#b56a34'], [x, y + .2 * k, z, 1.24 * k, 1.1 * k, 1.24 * k, '#c67a3e'], ...[.16, 1.16].map(h => [x, y + h * k, z, 1.3 * k, .14 * k, 1.3 * k, '#6b7285'])];
  const OB = {
    chest: (a = '#9c3b28', b = '#b5482f', c = '#cc5a3a') => { const lid = at(group(model([[0, 0, .8, 2.9, .5, 1.8, b], [0, .5, .8, 2.5, .35, 1.4, c], ...[-1.1, 1.1].map(x => [x, .02, .8, .26, .9, 1.9, GOLD]), [0, -.1, 1.72, .5, .5, .12, GOLD]])), 0, 1.35, -.8);
      const g = group(model([[0, 0, 0, 2.9, 1.3, 1.8, a], [0, 1.1, 0, 2.6, .3, 1.5, GOLD], ...[-1.1, 1.1].map(x => [x, 0, 0, .26, 1.34, 1.9, GOLD]), [0, .5, .92, .5, .5, .1, GOLD], [0, .6, .98, .16, .24, .06, INK]]), lid); g.scale.setScalar(1.25); g.userData.lid = lid; return g; }
  };

  // ---- critters that hatch from the eggs. All invented for this game.
  const face = (y, z, gap = .2, s = .14) => [[-gap, y, z, s, s * 1.3, .05, INK], [gap, y, z, s, s * 1.3, .05, INK], [-gap + .03, y + s * .7, z + .02, s * .4, s * .4, .04, '#fff'], [gap + .03, y + s * .7, z + .02, s * .4, s * .4, .04, '#fff']];
  const CR = [
    ['Crabbit', [[0, .2, 0, 1, .6, .7, '#ff6b5e'], [-.25, .8, 0, .18, .7, .16, '#ff8d82'], [.25, .8, 0, .18, .7, .16, '#ff8d82'], [-.25, .9, .07, .09, .5, .05, '#ffd0cb'], [.25, .9, .07, .09, .5, .05, '#ffd0cb'], [-.72, .5, .2, .34, .34, .3, RED], [.72, .5, .2, .34, .34, .3, RED], ...[-.4, -.15, .15, .4].map(x => [x, 0, 0, .12, .2, .4, RED]), ...face(.46, .36)]],
    ['Coconutter', [[0, .1, 0, .9, .85, .8, '#8a5630'], [0, .2, .36, .6, .5, .12, '#f5deb5'], [-.34, .9, 0, .2, .24, .16, '#8a5630'], [.34, .9, 0, .2, .24, .16, '#8a5630'], [0, .3, -.55, .3, 1, .3, '#4fae45'], [0, 1.2, -.45, .5, .2, .5, '#77cf57'], [0, .28, .44, .16, .14, .08, '#fff'], ...face(.5, .43)]],
    ['Wafflewing', [[0, .3, 0, .9, .8, .5, '#eeb04f'], ...[-.28, 0, .28].map(x => [x, .3, .24, .06, .8, .06, '#c9822d']), ...[.5, .8].map(y => [0, y, .24, .9, .06, .06, '#c9822d']), [-.8, .5, 0, .7, .5, .1, '#fff3d6'], [.8, .5, 0, .7, .5, .1, '#fff3d6'], [0, 1.1, 0, .34, .14, .34, '#ffe066'], ...face(.62, .3)]],
    ['Puddlepup', [[0, .22, 0, .9, .7, .8, '#4aa8f0'], [0, .28, .42, .44, .3, .16, '#d8f0ff'], [0, .46, .52, .16, .12, .06, INK], [-.52, .34, .1, .18, .56, .34, '#2f7fe0'], [.52, .34, .1, .18, .56, .34, '#2f7fe0'], [0, .92, 0, .3, .26, .3, '#8fd0ff'], [0, 1.16, 0, .14, .16, .14, '#8fd0ff'], [-.25, 0, .15, .22, .24, .3, '#2f7fe0'], [.25, 0, .15, .22, .24, .3, '#2f7fe0'], ...face(.62, .42)]],
    ['Lanternip', [[0, .1, 0, .9, .45, .8, '#fff3d6'], [0, .5, 0, .8, .45, .7, '#b25be0'], [0, .95, 0, .12, .5, .12, '#4fae45'], [0, 1.4, .12, .4, .4, .4, GOLD], [0, 1.46, .34, .2, .26, .04, '#fff'], [-.3, .95, 0, .4, .1, .2, '#77cf57'], [.3, .95, 0, .4, .1, .2, '#77cf57'], ...face(.4, .41)]],
    ['Treasurtle', [[0, .2, -.1, 1.2, .5, 1, '#b5482f'], [0, .7, -.1, 1, .25, .8, '#cc5a3a'], [-.4, .2, -.1, .14, .76, 1.04, GOLD], [.4, .2, -.1, .14, .76, 1.04, GOLD], [0, .24, .62, .56, .5, .44, '#57b947'], ...[-.5, .5].flatMap(x => [[x, 0, .25, .28, .24, .3, '#3f9a3a'], [x, 0, -.45, .28, .24, .3, '#3f9a3a']]), ...face(.46, .86, .15, .11)]],
    ['Bananabat', [[0, .2, 0, .6, 1, .5, '#ffdf3d'], [0, 1.2, 0, .3, .2, .26, '#8a5630'], [-.7, .5, 0, .8, .5, .08, '#e8b81f'], [.7, .5, 0, .8, .5, .08, '#e8b81f'], [-1, .3, 0, .2, .3, .08, '#e8b81f'], [1, .3, 0, .2, .3, .08, '#e8b81f'], [0, .46, .26, .26, .06, .04, INK], [-.08, .36, .26, .06, .1, .04, '#fff'], [.08, .36, .26, .06, .1, .04, '#fff'], ...face(.7, .26, .15, .12)]],
    ['Mossnail', [[0, 0, .1, .6, .26, 1.5, '#f7c97f'], [0, .24, -.25, .5, .9, .9, '#8a5630'], [0, .4, -.25, .56, .58, .58, '#c98643'], [0, 1.1, -.25, .54, .16, .8, '#57b947'], [0, 1.24, -.25, .3, .12, .4, '#77cf57'], [0, .2, .74, .5, .44, .34, '#f7c97f'], [-.16, .62, .74, .08, .34, .08, '#f7c97f'], [.16, .62, .74, .08, .34, .08, '#f7c97f'], ...face(.94, .76, .16, .13)]],
    ['Volcub', [[0, .15, 0, .95, .7, .8, '#5b4a6b'], [0, .85, -.1, .6, .3, .5, '#46395a'], [0, 1.1, -.1, .36, .16, .32, '#ff7a1f'], [.16, .8, .1, .1, .4, .08, '#ffb02e'], [-.4, .8, .2, .22, .22, .16, '#5b4a6b'], [.4, .8, .2, .22, .22, .16, '#5b4a6b'], [0, .24, .42, .46, .3, .12, '#c9b6dc'], [0, .4, .5, .14, .1, .06, INK], ...face(.58, .42)]],
    ['Barnaclam', [[0, .1, 0, 1.3, .3, .9, '#8fb7d8'], [0, .7, -.14, 1.3, .3, .8, '#a9cfe8'], [0, .36, -.1, 1, .36, .6, '#ffb3c8'], [0, .4, .24, .3, .3, .3, '#fff'], ...[-.4, 0, .4].map(x => [x, .96, -.14, .22, .16, .6, '#8fb7d8']), ...face(.76, .28, .34, .15)]],
    ['Foxfern', [[0, .2, 0, .7, .55, .9, '#4fae45'], [0, .5, .5, .8, .6, .5, '#57b947'], [0, .5, .8, .34, .24, .22, CREAM], [0, .66, .92, .12, .1, .06, INK], [-.28, 1.06, .46, .22, .34, .14, '#3f9a3a'], [.28, 1.06, .46, .22, .34, .14, '#3f9a3a'], [0, .5, -.6, .2, .7, .2, '#77cf57'], ...[.5, .75, 1].map(y => [0, y, -.62, .8 - y * .4, .1, .16, '#a8e06a']), ...[-.22, .22].flatMap(x => [[x, 0, .3, .18, .24, .18, '#3f9a3a'], [x, 0, -.3, .18, .24, .18, '#3f9a3a']]), ...face(.8, .76)]],
    ['Parrotops', [[0, .25, 0, .7, .75, .6, '#2f7fe0'], [0, .6, -.28, 1.1, .8, .12, GOLD], [0, .7, -.2, .84, .6, .08, RED], [0, .5, .36, .24, .2, .28, GOLD], [-.2, 1, .1, .12, .34, .12, CREAM], [.2, 1, .1, .12, .34, .12, CREAM], [-.46, .36, 0, .14, .5, .4, '#57b947'], [.46, .36, 0, .14, .5, .4, '#57b947'], [-.16, 0, .05, .14, .26, .2, GOLD], [.16, 0, .05, .14, .26, .2, GOLD], ...face(.72, .31, .19)]]
  ];
  const egg = c => model([[0, 0, 0, .8, .2, .8, c], [0, .2, 0, 1.05, .6, 1.05, c], [0, .8, 0, .85, .25, .85, c], [0, 1.05, 0, .5, .16, .5, c], [.3, .5, .5, .22, .22, .08, CREAM], [-.25, .3, .51, .2, .2, .06, CREAM], [-.1, .84, .41, .2, .16, .06, CREAM], [.51, .4, 0, .08, .24, .24, CREAM]]);

  // ---- scenery
  const palm = h => [...Array.from({ length: h }, (_, i) => [Math.sin(i * .5) * .22, i * .62, 0, .5 - i * .03, .64, .5 - i * .03, i % 2 ? '#a8703d' : '#b87d47']), ...ring(6, 1.15, (x, z) => [x + Math.sin((h - 1) * .5) * .22, h * .62 - .04, z, Math.abs(x) + .55, .2, Math.abs(z) + .55, '#43a848']), ...ring(6, 2, (x, z) => [x, h * .62 - .36, z, .7, .2, .7, '#5cc353']), [.2, h * .62 - .36, .3, .34, .34, .34, '#7a4a26'], [-.2, h * .62 - .36, -.2, .34, .34, .34, '#7a4a26']];
  const tree = (h, a, b) => [[0, 0, 0, .9, h, .9, '#7a4a2b'], [.5, 0, .2, .5, .5, .6, '#7a4a2b'], [0, h - .2, 0, 3.4, 1.1, 3.2, a], [.3, h + .9, -.2, 2.5, 1, 2.4, b], [-.2, h + 1.9, 0, 1.4, .7, 1.4, a], [-1.5, h - .8, .7, 1, .8, 1, b]];
  const fern = c => [[0, 0, 0, .3, .5, .3, '#2f8f3f'], ...ring(5, .6, (x, z) => [x, .36, z, .5, .16, .5, c]), ...ring(5, 1, (x, z) => [x, .2, z, .36, .14, .36, c])];
  const shroom = c => [[0, 0, 0, .5, 1, .5, CREAM], [0, .9, 0, 1.6, .5, 1.6, c], [0, 1.4, 0, 1, .3, 1, c], [.5, 1.36, .4, .3, .08, .3, CREAM], [-.5, 1.36, -.1, .34, .08, .34, CREAM], [0, 1.1, .8, .34, .24, .06, CREAM]];
  const rock = (c, s = 1) => [[0, 0, 0, 1.8 * s, .9 * s, 1.5 * s, c], [.3 * s, .9 * s, -.1, 1 * s, .5 * s, .9 * s, c], [-.9 * s, 0, .5 * s, .8 * s, .5 * s, .7 * s, c]];
  const flag = [[0, 0, 0, .2, 4, .2, '#8a5630'], [.95, 2.7, 0, 1.7, 1.15, .1, INK], [.95, 3, .07, .36, .3, .04, CREAM], ...[-.26, 0, .26].map(x => [.95 + x, 3.36, .07, .16, .2, .04, CREAM]), [0, 4, 0, .34, .2, .34, GOLD]];
  const spike = s => [[0, 0, 0, 1.6 * s, 1.6 * s, 1.5 * s, '#4a3b57'], [.1, 1.6 * s, 0, 1.1 * s, 1.4 * s, 1 * s, '#58476a'], [0, 3 * s, 0, .6 * s, 1.1 * s, .6 * s, '#665379'], [.5 * s, .3, .76 * s, .16, 1.1, .05, '#ff8a2b']];
  const bones = [[0, 0, 0, .3, .24, 3, CREAM], ...[-1, -.4, .2, .8].flatMap(z => [[-.5, .1, z, .2, 1, .2, CREAM], [.5, .1, z, .2, 1, .2, CREAM], [-.3, 1, z, .5, .18, .2, CREAM], [.3, 1, z, .5, .18, .2, CREAM]]), [0, 0, 2, .9, .8, .9, CREAM], [-.25, .36, 2.46, .2, .24, .05, INK], [.25, .36, 2.46, .2, .24, .05, INK]];
  const SCENE = [
    [palm(6), palm(8), palm(7), rock('#c9b79a'), flag, [...crate(0, 0, 0), ...crate(.9, 0, .9, .8), ...barrel(-1.2, 0, .2, .8)], fern('#6fca5a')]
  ].map(z => z.map(geometry));
  const slab = (sand, edge, grass, bit) => geometry([[0, -.5, 0, 8, .5, 4.04, sand], [-5.6, -.62, 0, 3.4, .5, 4.04, edge], [10, -.35, 0, 12, .5, 4.04, grass], [24, -.1, 0, 17, 1.4, 4.04, grass], [-2.4, 0, .8, .5, .05, .5, edge], [1.9, 0, -1, .7, .05, .4, edge], [3.3, 0, 1.2, .4, .06, .5, bit], [-3.5, 0, -.6, .5, .08, .4, bit]]);
  const ship = () => model([[0, .4, 0, 2.6, 1.3, 8, '#8a4f2c'], [0, 0, 0, 1.8, .6, 7, '#6f3d22'], [0, 1.7, 3.2, 2.7, 1.2, 2, '#a5612f'], [0, 1.7, -3.4, 2, .6, 1.6, '#a5612f'], [0, 1.66, 0, 2.8, .2, 8.1, GOLD], [0, 1.7, .6, .3, 7, .3, '#6f3d22'], [0, 1.7, -2.2, .26, 5.4, .26, '#6f3d22'], [0, 3.6, .5, 4.6, 3.4, .16, CREAM], [0, 4.6, .6, 1, .8, .08, RED], ...[-.6, 0, .6].map(x => [x, 5.6, .6, .36, .5, .08, RED]), [0, 3.3, -2.3, 3.4, 2.6, .16, CREAM], [.7, 8.1, .6, 1.3, .8, .08, INK], [0, 1.2, -4.9, .3, .3, 2.2, '#6f3d22']]);
  const volcano = () => model([[0, 0, 0, 30, 5, 26, '#6a5a86'], [0, 5, 0, 23, 5, 20, '#74639a'], [0, 10, 0, 16, 5, 14, '#7f6da8'], [0, 15, 0, 10, 4, 9, '#8b79b5'], [0, 18.6, 0, 7, .8, 6, '#ff7a1f'], [2, 12, 7.2, 1.6, 7, .6, '#ff8a2b'], [-3, 8, 8.2, 1.4, 6, 4.2, '#ff8a2b'], [-7, 5, 6, 9, 3, 10, '#4fa865'], [9, 0, 8, 12, 4, 10, '#57b56c']], far);
  const cloud = () => model([[0, 0, 0, 7, 1.5, 3, '#fff'], [1, 1.2, 0, 4, 1.4, 2.4, '#fff'], [-2.4, .7, .3, 2.6, 1.2, 2.4, '#fff']], new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }));
  const coin = geometry([[0, 0, 0, .5, .8, .16, GOLD], [0, .12, 0, .8, .56, .16, GOLD], [0, .22, 0, .3, .36, .22, '#ffe48a']]);
  const parrot = () => { const w = s => at(group(model([[s * .3, -.05, 0, .6, .1, .5, '#2f7fe0'], [s * .6, -.05, .1, .3, .08, .36, GOLD]])), s * .2, .3, 0), W = [w(-1), w(1)], g = group(model([[0, 0, 0, .44, .6, .5, RED], [0, .5, -.06, .46, .42, .44, RED], [0, .58, -.34, .18, .2, .2, GOLD], [0, -.1, .5, .24, .12, .7, '#2f7fe0'], [-.24, .66, -.14, .05, .14, .14, '#fff'], [.24, .66, -.14, .05, .14, .14, '#fff'], [0, .9, -.04, .5, .1, .5, INK], [0, 1, -.04, .3, .14, .3, INK]]), ...W); g.userData.tick = t => { W[0].rotation.z = Math.sin(t * 16) * .7; W[1].rotation.z = -Math.sin(t * 16) * .7; }; return g; };

  // Weather: specks that fall, rise or hang still around the player. set() picks the kind, tick() moves them.
  const FALL = { stars: ['#fff6d0', 0, .14], petals: ['#ff9fd0', 1.1, .2], snow: ['#ffffff', 1.6, .2], leaves: ['#e0792f', 1.3, .24], embers: ['#ffb02e', -1.5, .16], bubbles: ['#e6fbff', -1.1, .2], sand: ['#fff0c0', .5, .12], sprinkles: ['#fffaf0', 1, .17] };
  function weather(wide = 34, high = 26, deep = 63, near = 3) {
    const N = 220, a = new Float32Array(N * 3), rnd = (p, q) => p + Math.random() * (q - p); for (let i = 0; i < N; i++) a.set([rnd(-wide, wide), rnd(0, high), rnd(near - deep, near)], i * 3);
    const m = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(a, 3)), new THREE.PointsMaterial({ size: .2, fog: false })); m.frustumCulled = false; let speed = 0;
    m.set = kind => { const f = FALL[kind]; m.visible = !!f; m.kind = kind; if (f) { m.material.color.set(f[0]); speed = f[1]; m.material.size = f[2]; } };
    m.tick = (dt, t, passing = 0) => { if (!m.visible || !(speed || passing)) return; for (let i = 0; i < N * 3; i += 3) { a[i] += Math.sin(t + i) * dt * .5; a[i + 1] -= dt * speed * (1 + i % 5 * .12); a[i + 2] += passing * dt; if (a[i + 1] < -1) a[i + 1] = high; if (a[i + 1] > high) a[i + 1] = -1; if (a[i + 2] > near) a[i + 2] -= deep; } m.geometry.attributes.position.needsUpdate = true; };
    return m;
  }

  window.World = { solid, bend, model, geometry, group, at, dino, OB, egg, SCENE, ship, volcano, cloud, coin, parrot, weather, FALL, kit: { ring, crate, crab, fist, foot, barrel, palm, tree, fern, shroom, rock, flag, spike, bones, slab, far }, critters: CR.map(([name, blocks]) => ({ name, make: () => model(blocks) })), INK, GOLD, RED, CREAM };
})();
