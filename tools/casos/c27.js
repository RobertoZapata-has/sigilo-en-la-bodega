// Nivel 27: el tablero de luces. La palanca apaga los reflectores conectados.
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
  base: { map, switch: [0, 3] },
  pool: [{ t: 'tower', range: 3, power: true }, { t: 'tower', range: 3, power: true }, { t: 'sentry' }, { t: 'patrol', opts: [{ route: [[2, 2], [3, 2], [4, 2], [5, 2]] }, { route: [[3, 0], [3, 1], [3, 2], [3, 3]] }] }],
  n: [3, 4], len: [11, 18], iters: 9000, seed: 27,
  must: (lv, p) => p.includes('0,3'),
};
