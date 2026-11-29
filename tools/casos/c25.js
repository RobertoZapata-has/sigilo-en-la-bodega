// Capítulo 5, nivel 25: los portones del Parque. Enseña que desde otra altura no te ven.
const map = [
  'S-o-o-o-o-o-o',
  '|       |   |',
  'o-o-o-o-o-o-o',
  '|   |   |   |',
  'o-o-b-o-o-o-G',
];
const heights = {}; for (let x = 0; x <= 6; x++) heights[x + ',0'] = 0.5;
module.exports = {
  base: { map, heights },
  pool: [{ t: 'range', range: 3 }, { t: 'patrol', opts: [{ route: [[1, 1], [2, 1], [3, 1], [4, 1], [5, 1]] }, { route: [[3, 2], [4, 2], [5, 2]] }] }, { t: 'sentry' }, { t: 'range', range: 2 }],
  n: [3, 4], len: [9, 14], iters: 9000, seed: 25,
  must: (lv, p) => p.some(k => lv.heights[k]) && p.some(k => !lv.heights[k] && k !== lv.goal),
};
