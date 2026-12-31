// Nada con volumen dentro del corredor por donde se maneja: node features/boqueron/pruebas/cruces.mjs
import assert from 'node:assert/strict';
import { PISTA as P } from '../datos/pista.js';
import { CRUCES } from '../tramos/cruces/index.js';
import { SENALES, POSTES, OBJETOS, VALLAS, EDIFICIOS, ARBOLES } from '../tramos/index.js';

const N = P.x.length, LIBRE = 4.6;   // el vehículo llega a 4,3 m del eje
/** Distancia de un punto de mapa al eje del circuito y su s. */
export function eje(X, Y) {
  let m = Infinity, s = 0;
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N, dx = P.x[j] - P.x[i], dy = P.y[j] - P.y[i];
    const t = Math.max(0, Math.min(1, ((X - P.x[i]) * dx + (Y - P.y[i]) * dy) / (dx * dx + dy * dy)));
    const d = Math.hypot(X - P.x[i] - dx * t, Y - P.y[i] - dy * t);
    if (d < m) { m = d; s = (i + t) * P.paso; }
  }
  return { d: m, s };
}
const densa = (p, cerrado) => p.flatMap((a, i) => {
  const b = p[i + 1] || (cerrado ? p[0] : a), n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])));
  return Array.from({ length: n }, (_, k) => [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
});
const malos = []; let n = 0;
const revisa = (nombre, d, s) => { n++; if (d < LIBRE) malos.push(`${nombre}: a ${d.toFixed(2)} m del eje en s ${s.toFixed(0)}`); };
for (const c of CRUCES) {
  for (const [i, b] of (c.bordillos || []).entries()) for (const p of densa(b.puntos)) { const e = eje(...p); revisa(`${c.id} bordillo ${i}`, e.d, e.s); }
  for (const [i, q] of (c.islas || []).entries()) if (q.tipo === 'pasto') for (const p of densa(q.borde, true)) { const e = eje(...p); revisa(`${c.id} isla de pasto ${i}`, e.d, e.s); }
}
for (const [nombre, lista] of Object.entries({ SENALES, POSTES, OBJETOS, VALLAS, EDIFICIOS, ARBOLES })) for (const q of lista)
  if (q.d !== undefined && q.tipo !== 'portico') revisa(`${nombre} ${q.tipo || q.especie || ''}`, q.d, q.s ?? q.desde);
assert.equal(malos.length, 0, `Dentro del corredor:\n${malos.slice(0, 20).join('\n')}\n(${malos.length} en total)`);
console.log(`cruces.mjs: ${n} comprobaciones OK`);
