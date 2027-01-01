// Turns body landmarks into game moves. No page code in here, so the game can reuse it.
// Nearly everything is read from where the joints are in the picture, as shares of the player's height. That suits a
// camera at about chest height. The limits come from two recordings: an adult on a laptop and a child on a phone.
// Left and right are always the player's own left and right.
(function (root) {
  const NOSE = 0, SH = [11, 12], EL = [13, 14], WR = [15, 16], HIP = [23, 24], KN = [25, 26], AN = [27, 28];
  const NAMES = ['run', 'jump', 'duck', 'left', 'right', 'punch', 'kick'];
  const len = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  const median = a => a.slice().sort((p, q) => p - q)[a.length >> 1];
  // Smooths a value over about ms milliseconds, whatever the frame rate.
  const ease = (was, now, dt, ms) => was == null ? now : was + (now - was) * (1 - Math.exp(-dt / ms));
  const span = a => Math.max(...a) - Math.min(...a);

  const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z }), size = a => Math.hypot(a.x, a.y, a.z);
  // How far a limb points along the player's own 'down' direction, and how far out from it, as shares of its length.
  const limb = (from, joint, to, down) => {
    const L = len(from, joint) + len(joint, to) || 1, v = sub(to, from), along = v.x * down.x + v.y * down.y + v.z * down.z;
    return { along: along / L, out: Math.sqrt(Math.max(0, size(v) ** 2 - along ** 2)) / L, reach: size(v) / L };
  };

  class Moves {
    constructor() { this.ease = 1; this.near = 1.25; this.wide = 0.9; this.hands = true; this.restart(); }

    // Forget the player and count from zero. The next still pose becomes the new starting pose.
    restart() {
      this.base = null; this.still = []; this.past = []; this.slow = []; this.jumpAt = -1e9; this.duckFrom = -1e9; this.legs = []; this.energy = 0; this.turns = 0; this.side = 0; this.busyAt = -1e9; this.punchAt = this.kickAt = -1e9; this.sideFrom = 0; this.settle = 0; this.tryAt = 0; this.tilt = ''; this.now = {}; this.downAt = 0;
      this.on = {}; this.count = {}; NAMES.forEach(n => { this.on[n] = false; this.count[n] = 0; });
      this.phase = 'look'; this.hint = 'none'; this.cadence = 0; this.room = true;
      this.arm = [{}, {}]; this.leg = [{}, {}]; this.jumpEnd = -1e9; this.duckAt = 0; this.handAt = 0;
      this.closeAt = 0; this.seenAt = -1e9; this.last = 0; this.flash = { punch: 0, kick: 0 };
    }

    hit(name) { this.count[name]++; }
    set(name, v) { if (v && !this.on[name]) this.hit(name); this.on[name] = v; }
    quiet() { NAMES.forEach(n => { this.on[n] = false; }); this.legs = []; this.cadence = 0; }

    measure(lm, aspect) {
      const p = i => ({ x: lm[i].x * aspect, y: lm[i].y, v: lm[i].visibility == null ? 1 : lm[i].visibility });
      const sh = mid(p(11), p(12)), hip = mid(p(23), p(24)), k = KN.map(p), a = AN.map(p), nose = p(NOSE);
      return { nose, sh, hip, k, a, s: SH.map(p), el: EL.map(p), wr: WR.map(p), low: Math.max(a[0].y, a[1].y),
        torso: Math.hypot(sh.x - hip.x, sh.y - hip.y), x: (sh.x + hip.x) / 2,
        lift: (k[1].y - k[0].y) * 0.25 + (a[1].y - a[0].y) * 0.75 };
    }

    // What is missing from the picture, or '' when the whole body is in it.
    missing(m) {
      if (m.nose.y < -0.04) return 'head';
      if (m.a.some(q => q.y > 0.99 || q.v < 0.4)) return 'feet';
      if (m.nose.v < 0.4 || m.k.some(q => q.v < 0.4)) return 'body';
      return '';
    }

    // lm: 33 image landmarks, world: 33 world landmarks, aspect: width / height, t: milliseconds.
    update(lm, world, aspect, t) {
      const dt = Math.min(200, t - this.last || 33); this.last = t;
      if (!lm) {
        if (t - this.seenAt > 500) { this.phase = 'look'; this.hint = 'none'; this.still = []; this.quiet(); }
        return this;
      }
      // After a gap the first positions are unreliable, so let them settle before judging anything.
      if (this.base && t - this.seenAt > 150 && this.seenAt > 0) { this.settle = t + 200; this.past = []; this.slow = []; this.legs = []; this.arm = [{}, {}]; this.leg = [{}, {}]; }
      this.seenAt = t;
      const m = this.measure(lm, aspect), gone = this.missing(m);

      // A hand held high for a second starts over, so nobody has to touch the phone.
      const tall = this.base ? this.base.h : m.low - m.nose.y;
      const up = m.wr.some(w => w.v > 0.5 && w.y < m.nose.y - 0.15 * tall);
      if (!up) this.handAt = 0; else if (!this.handAt) this.handAt = t;
      if (this.hands && this.base && this.handAt && t - this.handAt > 1000) this.restart(), this.seenAt = this.last = t;

      if (!this.base) return this.calibrate(m, gone, up, t, world);
      this.hint = '';
      this.detect(m, world, t, dt);
      return this;
    }

    calibrate(m, gone, up, t, world) {
      if (gone || up || m.low - m.nose.y < 0.2) {
        this.phase = 'look'; this.hint = gone || (up ? 'hand' : 'far'); this.still = []; this.tryAt = 0; return this;
      }
      this.phase = 'hold'; this.hint = '';
      if (world) m.down = [0, 1].map(i => sub(world[AN[i]], world[HIP[i]]));
      this.still.push({ t, m });
      while (t - this.still[0].t > 1600) this.still.shift();
      // Small children never stand quite still, so after three seconds ask for less and less.
      if (!this.tryAt) this.tryAt = t;
      const slack = (this.ease > 1 ? 1.5 : 1) * Math.min(4, 1 + Math.max(0, t - this.tryAt - 3000) / 2500);
      // Tells the page when the camera should be tilted, as a child's head is easily cut off.
      this.tilt = m.nose.y < 0.12 && m.low < 0.68 ? 'up' : m.low > 0.94 && m.nose.y > 0.3 ? 'down' : '';
      const s = this.still, h = m.low - m.nose.y, all = f => s.map(q => f(q.m));
      if (span(all(q => q.hip.y)) > 0.08 * h * slack || span(all(q => q.x)) > 0.12 * h * slack || span(all(q => q.lift)) > 0.1 * h * slack) this.still = [{ t, m }];
      else if (t - s[0].t > 1400) {
        const b = { nose: median(all(q => q.nose.y)), sh: median(all(q => q.sh.y)), hip: median(all(q => q.hip.y)),
          low: median(all(q => q.low)), x: median(all(q => q.x)), torso: median(all(q => q.torso)), lift: median(all(q => q.lift)) };
        b.h = b.low - b.nose; b.trunk = b.torso; b.home = b.x;
        b.down = [0, 1].map(i => {
          const v = { x: 0, y: 1e-6, z: 0 }; s.forEach(q => { const d = q.m.down && q.m.down[i]; if (d) { v.x += d.x; v.y += d.y; v.z += d.z; } });
          const n = size(v); return { x: v.x / n, y: v.y / n, z: v.z / n };
        });
        this.base = b; this.room = b.nose - 0.3 * b.h > 0; this.phase = 'go'; this.still = [];
      }
      return this;
    }

    detect(m, world, t, dt) {
      const b = this.base, h = b.h, e = this.ease, on = this.on;
      const rise = (b.hip - m.hip.y) / h, air = (b.low - m.low) / h;
      const nose = (m.nose.y - b.nose) / h, sh = (m.sh.y - b.sh) / h, dx = (m.x - b.x) / h;

      // Too near the TV, or off the mat: stop counting until they are back.
      const near = m.torso / b.torso;
      if (near < (this.phase === 'close' ? this.near * 0.92 : this.near)) this.closeAt = 0; else if (!this.closeAt) this.closeAt = t;
      const was = this.phase;
      this.phase = this.closeAt && t - this.closeAt > 250 ? 'close' : Math.abs(m.x - b.home) / h > this.wide ? 'off' : 'go';
      if (this.phase !== 'go') { this.quiet(); this.past = []; return; }
      if (was !== 'go') { this.arm = [{}, {}]; this.leg = [{}, {}]; }

      this.rebase(m, t);
      if (t < this.settle) return;
      // The last 1.2 seconds of raw heights. Moves are judged against these, not against the starting pose, so they still
      // work when a child has wandered, stooped or turned.
      const past = this.past; past.push({ t, hip: m.hip.y, sh: m.sh.y, a: [m.a[0].y, m.a[1].y] }); while (t - past[0].t > 1200) past.shift();
      const up = (f, ms, now) => (Math.max(...past.filter(q => t - q.t <= ms).map(f)) - now) / h;
      const hips = up(q => q.hip, 320, m.hip.y), chest = up(q => q.sh, 320, m.sh.y), feet = [0, 1].map(i => up(q => q.a[i], 250, m.a[i].y));
      const sink = (m.hip.y - Math.min(...past.filter(q => t - q.t <= 300).map(q => q.hip))) / h;

      // Jump: hips, shoulders and both feet all go up together within a third of a second. Small children barely clear the
      // floor, so the feet need to rise only a little, but by about the same amount. Running lifts one foot at a time.
      if (on.jump) { if (t - this.jumpAt > 320 && (hips < 0.02 || t - this.jumpAt > 700)) { on.jump = false; this.jumpEnd = t; } }
      else if (hips > 0.055 / e && chest > 0.04 / e && Math.min(...feet) > 0.02 / e && Math.min(...feet) > 0.5 * Math.max(...feet)
        && (median(past.map(q => q.hip)) - m.hip.y) / h > 0.045 / e && rise > 0.035 / e && t - this.jumpAt > 550) { this.set('jump', true); this.jumpAt = t; }

      // Current readings, in hundredths of the player's height or limb length. Only used for tuning.
      this.now = { jump: rise * 100, feet: Math.min(...feet) * 100, hips: hips * 100, duck: nose * 100, left: dx * 100, right: -dx * 100 };

      // Duck: head and shoulders go down while the feet stay put.
      if (on.duck) { if (nose < 0.09) on.duck = false; }
      else if (nose > 0.17 / e && sh > 0.1 / e && rise < 0.04 && !on.jump && t - this.jumpEnd > 200) {
        if (!this.duckAt) this.duckAt = t; else if (t - this.duckAt > 130) { this.set('duck', true); this.duckFrom = t; }
      } else this.duckAt = 0;

      // Swerve: the body moves sideways from where it has lately been. People wander, so the middle follows them slowly. The image is not mirrored, so the player's left is +x.
      this.set('left', dx > (on.left ? 0.08 : 0.15 / e)); this.set('right', -dx > (on.right ? 0.08 : 0.15 / e));
      if (Math.abs(dx) > 0.07) this.sideAt = t;
      // A sidestep must not move the middle, or coming back would look like a step the other way. Staying there does.
      const aside = on.left || on.right;
      if (!aside) this.sideFrom = t;
      if (!aside || t - this.sideFrom > 2500) b.x += (m.x - b.x) * (1 - Math.exp(-dt / (aside ? 1200 : 3000)));

      // Run: the legs keep moving against each other. How much they move in the last 0.9 seconds tells running from everything
      // else, even for small children, whose quick little steps never make a clean up and down. Measured from a child's and
      // an adult's recording: running scores 0.12 and up; standing, jumping, ducking and punching stay under 0.10.
      const legs = this.legs, d = (m.lift - b.lift) / h;
      if (!legs.length || t - legs[legs.length - 1].t > 38) {
        legs.push({ t, d }); while (t - legs[0].t > 900) legs.shift();
        const middle = median(legs.map(q => q.d)); let moved = 0, turns = 0, side = 0;
        legs.forEach((q, i) => { if (i) moved += Math.abs(q.d - legs[i - 1].d); const s = q.d - middle > 0.008 ? 1 : q.d - middle < -0.008 ? -1 : 0; if (s && s !== side) { if (side) turns++; side = s; } });
        this.energy = moved / 0.9; this.turns = turns;
        if (on.run && side && side !== this.side) this.count.run++; this.side = side;
        if (this.energy > 0.095) this.busyAt = t;
        if (!on.run) on.run = this.energy > 0.135 / Math.sqrt(e) && turns >= 2 && !on.duck;
        else if (t - this.busyAt > 250) on.run = false;
        this.cadence = on.run ? Math.round(turns / 0.9 * 60) : 0;
      }

      const busy = on.jump || (on.duck && t - this.duckFrom < 500); // some children box from a crouch, so only a fresh duck blocks these
      this.punches(m, t, e, h, busy || sink > 0.07); this.kicks(m, t, e, h, busy);
      on.punch = t < this.flash.punch; on.kick = t < this.flash.kick;

      // Follow slow drift on the mat, but only while nothing else is going on.
      if (!on.jump && !on.duck && Math.abs(nose) < 0.07 && Math.abs(air) < 0.035) {
        const k = dt / 4000;
        b.nose += (m.nose.y - b.nose) * k; b.sh += (m.sh.y - b.sh) * k; b.hip += (m.hip.y - b.hip) * k; b.low += (m.low - b.low) * k;
      }
    }

    // Punch: the elbow shoots up to shoulder height with the fist level with it. At rest, in a guard or on the run, the
    // elbow hangs well below the shoulder. Ducking lifts the elbows too, but then the hips drop.
    punches(m, t, e, h, busy) {
      let most = 0;
      for (const i of [0, 1]) {
        const a = this.arm[i], drop = (m.el[i].y - m.s[i].y) / h, fist = (m.wr[i].y - m.s[i].y) / h;
        a.past = (a.past || []).filter(q => t - q.t < 600); a.past.push({ t, drop });
        const hung = Math.max(...a.past.map(q => q.drop));
        most = Math.max(most, hung - drop);
        if (drop > 0.13) a.ready = true;
        if (a.ready && drop < 0.1 * Math.sqrt(e) && hung - drop > 0.07 / e && fist < 0.07 && fist > -0.35 && !busy && !(t - this.punchAt < 400)) {
          this.punchAt = t; a.ready = false; this.flash.punch = t + 300; this.hit('punch');
        }
      }
      this.now.punch = most * 100;
    }

    // Kick: one foot comes up high and quickly while the other stays down. The shin then points at the camera, so it looks
    // short. Running steps lift the foot too, so while the legs are busy it has to be higher, with a shorter shin.
    kicks(m, t, e, h, busy) {
      const top = (i, ms) => Math.max(...this.past.filter(q => t - q.t <= ms).map(q => q.a[i])), lift = [0, 1].map(i => (top(i, 450) - m.a[i].y) / h);
      const going = this.on.run || this.turns > 1;
      for (const i of [0, 1]) {
        const shin = Math.hypot(m.a[i].x - m.k[i].x, m.a[i].y - m.k[i].y) / h;
        if (lift[i] > (going ? 0.24 : 0.2) / Math.sqrt(e) && lift[i] - shin > (going ? 0.07 : -0.01) && lift[1 - i] < 0.1 && !busy && t - this.kickAt > 600) {
          this.kickAt = t; this.flash.kick = t + 300; this.hit('kick');
        }
      }
      this.now.kick = Math.max(...lift) * 100;
    }

    // If the feet settle at a new height, the player has moved nearer or further back, so move the starting pose with them.
    rebase(m, t) {
      const s = this.slow, b = this.base;
      s.push({ t, m }); while (t - s[0].t > 700) s.shift();
      if (t - s[0].t < 550) return;
      const all = f => s.map(q => f(q.m)), low = median(all(q => q.low)), h = b.h;
      if (Math.abs(low - b.low) < 0.03 * h || span(all(q => q.low)) > 0.045 * h) return;
      const hip = median(all(q => q.hip.y)), trunk = median(all(q => q.torso)), by = low - b.low;
      // Further away, legs and trunk shrink together. In a crouch only the legs do.
      const legs = (low - hip) / (b.low - b.hip) / (trunk / b.trunk);
      if (legs > 0.85 && legs < 1.15) { b.hip = hip; b.sh = median(all(q => q.sh.y)); b.nose = median(all(q => q.nose.y)); b.h = low - b.nose; b.trunk = trunk; this.on.duck = false; }
      else { b.hip += by; b.sh += by; b.nose += by; }
      b.low = low; this.slow = []; this.on.jump = false; this.settle = t + 100;
    }
  }
  Moves.NAMES = NAMES;
  root.Moves = Moves;
  if (typeof module !== 'undefined') module.exports = Moves;
})(typeof window !== 'undefined' ? window : globalThis);
