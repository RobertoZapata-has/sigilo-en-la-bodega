// Nivel 26: las graderías del Teatro Griego. Cada fila es un escalón; solo te ven los de tu misma fila.
const map = [
  'S-o-o-o-o-o-o',
  '  |       |  ',
  'o-o-o-o-o-o-o',
  '|     |     |',
  'o-o-o-o-o-o-o',
  '    |   |    ',
  'o-o-o-o-o-o-G',
];
const heights = {}; for (let x = 0; x <= 6; x++) { heights[x + ',0'] = 1.35; heights[x + ',1'] = 0.9; heights[x + ',2'] = 0.45; }
module.exports = {
  base: { map, heights },
  pool: [{ t: 'range', range: 4 }, { t: 'patrol', opts: [{ route: [[0, 1], [1, 1], [2, 1], [3, 1], [4, 1], [5, 1], [6, 1]] }, { route: [[1, 2], [2, 2], [3, 2], [4, 2], [5, 2]] }, { route: [[0, 3], [1, 3], [2, 3], [3, 3], [4, 3]] }] }, { t: 'range', range: 3 }, { t: 'sentry' }],
  n: [4, 5], len: [12, 18], iters: 9000, seed: 26,
};
