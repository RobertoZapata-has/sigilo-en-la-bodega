const L = require('../../src/logic.js');
const map = [
  'S-o-o-o-o-o-o',
  '|   |   |   |',
  'o-o-o-o-o-b-o',
  '|   |   |   |',
  'o-o-o   o-o-o',
  '|   |   |   |',
  'o-b-o-o-o-o-o',
  '|   |   |   |',
  'o-o-o-o-o-o-G',
];
const loop = { route: [[2, 1], [3, 1], [4, 1], [4, 2], [4, 3], [3, 3], [2, 3], [2, 2]], loop: true };
module.exports = {
  base: { map },
  pool: [{ t: 'patrol', opts: [Object.assign({ range: 2 }, loop), loop] }, { t: 'tower', range: 3 }, { t: 'range', range: 3 }, { t: 'sentry' }],
  n: [3, 4], len: [12, 20], iters: 8000, seed: 22,
  must: (lv, p, en) => p.some(k => lv.cover.has(k)),
};
