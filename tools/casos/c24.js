const L = require('../../src/logic.js');
const map = [
  '  S-o-b-o o-o-o  ',
  '  |   |   |   |  ',
  'o-o-o-o-o-o-o-o-o',
  '  |   |   |   |  ',
  '  o-b-o-o-o-b-o  ',
  '  |   |   |   |  ',
  '  o-o-o   o-o-G  ',
];
const floats = [{ route: [[1, 1], [2, 1], [3, 1], [4, 1], [5, 1], [6, 1], [7, 1]], start: 6, dir: -1 }];
const fixed = [{ t: 'sentry', at: [0, 1], face: 'E', range: 4 }, { t: 'sentry', at: [8, 1], face: 'W', range: 4 }];
module.exports = {
  base: { map, floats }, fixed, avoid: ['0,1', '8,1'],
  pool: [{ t: 'tower', range: 3 }, { t: 'patrol', opts: [{ route: [[1, 2], [2, 2], [3, 2], [4, 2]], range: 2 }, { route: [[4, 2], [5, 2], [6, 2], [7, 2]], range: 2 }, { route: [[5, 0], [6, 0], [7, 0]] }] }, { t: 'sentry' }, { t: 'range', range: 2 }],
  n: [2, 4], len: [12, 24], iters: 6000, seed: 24,
  must: (lv, p, en) => p.includes('W') && p.some(k => lv.cover.has(k)) && en.some(e => e.tower),
};
