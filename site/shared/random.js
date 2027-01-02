// Random numbers from a seed: the same seed always gives the same run, and a fresh one gives a new run.
(function (root) {
  class Rand {
    constructor(seed = Rand.fresh()) { this.seed = seed >>> 0; this.s = this.seed; }
    next() { let t = this.s = (this.s + 0x6D2B79F5) | 0; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }
    range(a, b) { return a + this.next() * (b - a); }
    int(a, b) { return Math.floor(this.range(a, b + 1)); } // both ends included
    chance(p) { return this.next() < p; }
    pick(list) { return list[Math.floor(this.next() * list.length)]; }
    shuffle(list) { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = this.int(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; }
    weigh(list, weight) { const w = list.map(weight); let x = this.next() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < list.length; i++) if ((x -= w[i]) < 0) return list[i]; return list[list.length - 1]; }
  }
  Rand.fresh = () => Math.floor(Math.random() * 4294967296);
  root.Rand = Rand; if (typeof module !== 'undefined') module.exports = Rand;
})(typeof window !== 'undefined' ? window : globalThis);
