// Nivel 30: el Zorro Funes. Soltar al rehén, agarrar al Zorro por la espalda y llegar a la camioneta.
const map = [
  'S-o-o-o-o-o-o',
  '  |       |  ',
  'o-o-o-o-o-o-o',
  '|   |   |   |',
  'o-o-o   o-o-o',
  '|   |   |   |',
  'o-o-o-o-o-o-G',
];
const heights = {}; for (let x = 0; x <= 6; x++) { heights[x + ',0'] = 0.9; heights[x + ',1'] = 0.45; }
const ring = { route: [[2, 1], [3, 1], [4, 1], [4, 2], [4, 3], [3, 3], [2, 3], [2, 2]], loop: true };
module.exports = {
  base: { map, heights, hostage: [3, 0], switch: [0, 3] },
  fixed: [],
  pool: [{ t: 'zorro', opts: [Object.assign({ range: 2 }, ring)] }, { t: 'tower', range: 3, power: true }, { t: 'range', range: 3 }, { t: 'sentry' }],
  n: [3, 4], len: [16, 26], iters: 9000, seed: 30,
  must: (lv, p) => p.includes('3,0'),
};
