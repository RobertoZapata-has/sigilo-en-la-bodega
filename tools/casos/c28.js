// Nivel 28: detrás del escenario. Candilejas (faros) enchufadas al tablero, cajones de utilería y la palanca.
const map = [
  'S-o-o-o-o-o-o',
  '|   |   |   |',
  'o-o-o-o-o-o-o',
  '|   |   |   |',
  'o-o-o-o-o-o-o',
  '|   |   |   |',
  'o-o-o-o-o-o-G',
];
module.exports = {
  base: { map, switch: [6, 0], crates: [[2, 1], [4, 2]], lights: [{ from: [0, 2], dir: 'E', len: 7, power: true }] },
  pool: [{ t: 'tower', range: 3, power: true }, { t: 'sentry' }, { t: 'patrol', opts: [{ route: [[1, 3], [2, 3], [3, 3], [4, 3], [5, 3]] }, { route: [[0, 1], [1, 1]] }] }, { t: 'range', range: 2 }],
  n: [3, 4], len: [12, 20], iters: 9000, seed: 28,
  must: (lv, p) => p.includes('6,0'),
};
