// A pretend player: turns a skeleton into the landmarks the camera would give.
const P = require('../site/wall/poses.js');
const ASPECT = 4 / 3, SIZE = .55, LOW = .92;
exports.P = P; exports.ASPECT = ASPECT;
exports.landmarks = (joints, { x = 0, y = 0, lift = {} } = {}) => {
  const lm = Array.from({ length: 33 }, () => ({ x: .5, y: .3, z: 0, visibility: .9 }));
  for (const k of P.KEYS) lm[P.MARK[k]] = { x: (.5 * ASPECT - (joints[k].x + x) * SIZE) / ASPECT, y: LOW - (joints[k].y + y + (lift[k] || 0)) * SIZE, z: 0, visibility: .95 };
  return lm;
};
