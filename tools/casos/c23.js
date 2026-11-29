const L = require('../../src/logic.js');
const map = [
  '  S-o-o   o-o-o  ',
  '  |   |   |   |  ',
  'o-o-o-o-o-o-o-o-o',
  '  |   |   |   |  ',
  'o-o-o-o-o-o-o-o-o',
  '  |   |   |   |  ',
  '  o-o-b o-b-o-G  ',
];
const floats = [
  { route: [[1, 1], [2, 1], [3, 1], [4, 1], [5, 1], [6, 1], [7, 1]], start: 0 },
  { route: [[1, 2], [2, 2], [3, 2], [4, 2], [5, 2], [6, 2], [7, 2]], start: 4, dir: -1 },
];
const fixed = [{ t: 'sentry', at: [0, 1], face: 'E', range: 4 }, { t: 'sentry', at: [8, 1], face: 'W', range: 4 }, { t: 'sentry', at: [0, 2], face: 'E', range: 4 }, { t: 'sentry', at: [8, 2], face: 'W', range: 4 }];
module.exports = {
  base: { map, floats }, fixed, avoid: ['0,1', '8,1', '0,2', '8,2'],
  pool: [{ t: 'sentry' }, { t: 'range', range: 2 }, { t: 'patrol', opts: [{ route: [[4, 3], [5, 3], [6, 3]] }, { route: [[1, 3], [2, 3]] }, { route: [[5, 0], [6, 0], [7, 0]] }] }, { t: 'tower', range: 2 }],
  n: [1, 3], len: [9, 20], iters: 8000, seed: 23,
  must: (lv, p, en) => {
    // tiene que pasar de un carro al otro
    let s = lv.s0, jump = false;
    for (const a of p) { const was = L.onFloat(lv, s); const r = L.step(lv, s, a); if (was && a !== 'W' && L.onFloat(lv, r.s) && s.p.split(',')[1] !== r.s.p.split(',')[1]) jump = true; s = r.s; }
    return jump;
  },
};
