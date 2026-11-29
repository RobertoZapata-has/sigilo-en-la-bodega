const L = require('../../src/logic.js');
const map = [
  'S-o-b-o-o-o-o',
  '|   |   |   |',
  'o-o-o-o-b-o-o',
  '|   |   |   |',
  'o-b-o-o-o-b-G',
];
module.exports = {
  base: { map },
  pool: [{ t: 'patrol', opts: [{ route: [[0, 1], [1, 1], [2, 1], [3, 1]] }, { route: [[3, 0], [4, 0], [5, 0], [6, 0]] }, { route: [[2, 2], [3, 2], [4, 2]] }, { route: [[5, 1], [6, 1]] }] }, { t: 'range', range: 2 }, { t: 'sentry' }, { t: 'range', range: 3 }],
  n: [3, 4], len: [10, 16], iters: 12000, seed: 19,
  must: (lv, p, en) => p.filter(k => lv.cover.has(k)).length >= 2,
};
