const L = require('../../src/logic.js');
const map = [
  'S-o-o-o-o-o-o',
  '|   |   |   |',
  'o-b-o-o-o-b-o',
  '|   |   |   |',
  'o-o-o-b-o-o-o',
  '  |   |   |  ',
  'o-o-o-o-o-o-G',
];
module.exports = {
  base: { map },
  pool: [{ t: 'tower', range: 3 }, { t: 'tower', range: 3 }, { t: 'sentry' }, { t: 'patrol', opts: [{ route: [[1, 3], [2, 3], [3, 3], [4, 3]] }, { route: [[2, 0], [3, 0], [4, 0], [5, 0]] }] }],
  n: [2, 4], len: [11, 18], iters: 10000, seed: 20,
  must: (lv, p, en) => en.filter(e => e.tower).length >= 2 && p.some(k => lv.cover.has(k)),
};
