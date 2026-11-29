// Nivel 29: el rehén. Hay que soltarlo antes de salir.
const map = [
  'S-o-o-o-o-o-o',
  '|   |   |   |',
  'o-o-b-o-o-o-o',
  '|   |   |   |',
  'o-o-o-o-o-b-o',
  '|   |   |   |',
  'G-o-o-o-o-o-o',
];
const heights = {}; for (let x = 0; x <= 6; x++) heights[x + ',0'] = 0.45;
module.exports = {
  base: { map, heights, hostage: [6, 3] },
  pool: [{ t: 'range', range: 3 }, { t: 'patrol', opts: [{ route: [[2, 3], [3, 3], [4, 3], [5, 3]] }, { route: [[4, 1], [4, 2], [4, 3]] }, { range: 2, route: [[1, 1], [2, 1], [3, 1], [4, 1], [5, 1]] }] }, { t: 'turn' }, { t: 'sentry' }],
  n: [4, 5], len: [14, 22], iters: 9000, seed: 29,
};
