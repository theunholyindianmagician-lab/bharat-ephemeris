'use strict';
// jacobi.js — the seed in Jacobi coordinates: each orbit from the bīja is placed about the barycentre of everything inside it
// (Sun first, then outward), on a Kepler orbit under the inner masses plus its own. A heliocentric seed instead gives an outer
// orbit the inner planets' pull on the Sun as a spurious velocity (Guru's ~7 m/s on Śani, enough to move Śani's rate by 4e-3).
// bodies: [{ key, pos, vel }] relative positions/velocities already on their Jacobi Kepler orbits, in order from the Sun outward;
// gm: their GMs (Sun first). Returns barycentric positions and velocities.
function fromJacobi(gmSun, items) {
  // items: [{ gm, rel: { pos, vel } }] in order outward; rel is relative to the barycentre of the Sun and all earlier items
  let M = gmSun, cp = [0, 0, 0], cv = [0, 0, 0];                // barycentre of the inner set, in the Sun-centred frame
  const P = [[0, 0, 0]], V = [[0, 0, 0]];
  for (const it of items) {
    const p = it.rel.pos.map((x, c) => x + cp[c]), v = it.rel.vel.map((x, c) => x + cv[c]);
    P.push(p); V.push(v);
    cp = cp.map((x, c) => (M * x + it.gm * p[c]) / (M + it.gm)); cv = cv.map((x, c) => (M * x + it.gm * v[c]) / (M + it.gm)); M += it.gm;
  }
  // to the barycentre of all
  return { P: P.map((p) => p.map((x, c) => x - cp[c])), V: V.map((v) => v.map((x, c) => x - cv[c])), Mtotal: M };
}
module.exports = { fromJacobi };
