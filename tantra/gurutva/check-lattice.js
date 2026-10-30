// the lattice with no planetary masses: exact reversibility, and each orbit against the text's own Kepler motion
const J = require('../../gurutva/purnanka-gurutva-jala.js');
const w = (x) => ((x + 540) % 360 + 360) % 360 - 180;
const S = J.system({}), s0 = S.state();
for (let i = 0; i < 6000; i++) S.step(); for (let i = 0; i < 6000; i++) S.back();
const s1 = S.state(), same = s0.x.every((v, j) => v === s1.x[j]) && s0.d.every((v, j) => v === s1.d[j]);
console.log('6000 ghaṭīs forward and back: every integer returns —', same);
const t0 = Date.now(), YEARS = 30, el = S.elements, worst = {};
for (let day = 1; day <= YEARS * 365; day++) {
  for (let i = 0; i < 60; i++) S.step();
  const p = S.places(), t = S.days();
  for (const k of J.BODIES.slice(1)) { const q = J.keplerPos(el.bodies[k], S.GM, t), lk = Math.atan2(q[1], q[0]) * 180 / Math.PI; worst[k] = Math.max(worst[k] || 0, Math.abs(w(p[k].lon - lk)) * 3600); }
}
const sec = (Date.now() - t0) / 1000;
console.log(`${YEARS} years (${YEARS * 365 * 60} steps) in ${sec.toFixed(1)} s`);
console.log('lattice orbit − the text\'s Kepler motion, max over 30 years (″):', Object.entries(worst).map(([k, v]) => `${k} ${v.toFixed(3)}`).join(', '));
console.log('GM☉ (AU³/day², a⊕ = 1):', S.GM, ' radii a:', Object.entries(el.bodies).map(([k, b]) => `${k} ${b.a.toFixed(6)}`).join(', '));
