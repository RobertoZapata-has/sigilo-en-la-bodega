const L = require('../../src/logic.js');
const map = [
  '  S-o-o-o o-o-o  ',
  '  |   |   |   |  ',
  'o-o-o-o-o-o-o-o-o',
  '  |   |   |   |  ',
  '  o-o-b o-o-b-G  ',
];
const floats = [{ route: [[1, 1], [2, 1], [3, 1], [4, 1], [5, 1], [6, 1], [7, 1]], start: 0 }];
const fixed = [{ t: 'sentry', at: [0, 1], face: 'E', range: 4 }, { t: 'sentry', at: [8, 1], face: 'W', range: 4 }];
module.exports = {
  base: { map, floats }, fixed, avoid: ['0,1', '8,1'],
  pool: [{ t: 'sentry' }, { t: 'range', range: 2 }, { t: 'patrol', opts: [{ route: [[4, 2], [5, 2], [6, 2]] }, { route: [[1, 2], [2, 2]] }, { route: [[5, 0], [6, 0], [7, 0]] }, { route: [[2, 0], [3, 0], [4, 0]] }] }],
  n: [1, 3], len: [7, 18], iters: 12000, seed: 21,
  must: (lv, p, en) => {
    let s = lv.s0, rides = 0;
    for (const a of p) { const r = L.step(lv, s, a); rides += r.ev.filter(e => e.k === 'float' && e.carried).length; s = r.s; }
    return rides >= 3 && p.includes('W');
  },
};
