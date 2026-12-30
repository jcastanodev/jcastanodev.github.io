// Pruebas de la contabilidad de vueltas (sin dependencias).
import assert from 'node:assert/strict';
import { crearVueltas, metaDe, avance, LARGO } from '../js/vueltas.js';

const INICIOS = [34, 900, 2560, 3722, 4230, 4960];
let pasos = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); pasos++; };
const cerca = (a, b, eps = 1e-6, msg = '') => ok(Math.abs(a - b) < eps, `${msg} (${a} vs ${b})`);

// 1. Meta de cada inicio: siempre inicio + 12 m (en La Romelia coincide con META = 46).
cerca(metaDe(34), 46, 1e-9, 'meta de La Romelia');
cerca(metaDe(900), 912, 1e-9, 'meta de Subida');
cerca(metaDe(2560), 2572, 1e-9, 'meta de helicoidal');
cerca(metaDe(3722), 3734, 1e-9, 'meta de El Tambo');
cerca(metaDe(4230), 4242, 1e-9, 'meta de Santa Rosa');
cerca(metaDe(4960), 4972, 1e-9, 'meta de Bajada');
cerca(avance(3740, 3734), 6, 1e-9, 'avance desde la meta');
cerca(avance(10, 3734), 10 + LARGO - 3734, 1e-9, 'avance dando la vuelta por el 0');

// 2. Recorrido completo para los 6 inicios, con pasos de 3 m cada 0,1 s (30 m/s).
for (const inicio of INICIOS) {
  const v = crearVueltas(inicio);
  const meta = metaDe(inicio);
  ok(v.meta === meta && !v.valida && v.t === 0, `estado inicial ${inicio}`);
  let s = inicio, cruce = null, vuelta = null;
  while (s < meta + LARGO + 1.5) {
    const sNueva = Math.min(s + 3, meta + LARGO + 1.5);
    const ev = v.paso(sNueva, 0.1);
    if (ev.inicio && cruce === null) cruce = { t: v.t, porPaso: v.reloj };
    if (ev.vuelta && vuelta === null) vuelta = { ...ev.vuelta };
    s = sNueva;
  }
  ok(cruce !== null, `cruce de inicio ${inicio}`);
  ok(vuelta !== null, `vuelta completa ${inicio}`);
  // La meta está a 12 m del inicio: 4 pasos de 3 m, cruce justo al final del 4.º paso.
  cerca(cruce.porPaso, 400, 1e-9, `reloj del cruce inicial ${inicio}`);
  cerca(cruce.t, 0, 1e-9, `sobrante del cruce inicial ${inicio}`);
  // Duración exacta: LARGO / 30 m/s = 234,4 s.
  cerca(vuelta.t, LARGO / 30 * 1000, 1e-6, `duración de vuelta ${inicio}`);
  ok(v.vu === 2, `vu tras cerrar vuelta ${inicio}`);
  // El paso posterior al cierre (1,5 m) completo pasa a la vuelta siguiente.
  cerca(v.t, 100, 1e-6, `sobrante de la vuelta ${inicio}`);
}

// 3. Tiempo interpolado exacto con un cruce dentro del paso y sobrante.
{
  const v = crearVueltas(34), meta = 46;
  let ev = v.paso(40, 0.3); // 20 m/s, aún antes de la meta
  ok(!ev.inicio && !v.valida && v.t === 0, 'no arranca antes de la meta');
  // de 40 a 50 en 0,5 s (20 m/s): cruza la meta en 6/10 del paso
  // reloj previo 300 ms -> cruce en 300 + 0,6*500 = 600 ms; sobrante 200 ms
  ev = v.paso(50, 0.5);
  ok(ev.inicio && v.valida && v.vu === 1, 'arranca al cruzar la meta');
  cerca(v.t, 200, 1e-6, 'sobrante tras el primer cruce');
  // sigue a 20 m/s hasta la meta + LARGO: duración exacta de 351,6 s
  ev = v.paso(meta + LARGO, (meta + LARGO - 50) / 20);
  ok(ev.vuelta !== null, 'cierra vuelta');
  cerca(ev.vuelta.t, LARGO / 20 * 1000, 1e-6, 'vuelta interpolada exacta');
  cerca(v.t, 0, 1e-6, 'sin sobrante al terminar justo en la meta');
}

// 4. Mitad de vuelta desde la meta elegida (cualquier inicio).
for (const inicio of [34, 900, 2560, 3722, 4230, 4960]) {
  const v = crearVueltas(inicio), meta = metaDe(inicio);
  let s = inicio, msMitad = null, relojCruce = null;
  for (let i = 0; i < 5000 && msMitad === null; i++) {
    s += 4; // 4 m cada 0,1 s = 40 m/s
    const ev = v.paso(s, 0.1);
    if (ev.inicio) relojCruce = v.reloj;
    if (ev.mitad !== null) msMitad = ev.mitad;
  }
  ok(msMitad !== null, `hay parcial de mitad ${inicio}`);
  cerca(msMitad, (LARGO / 2) / 40 * 1000, 1e-6, `mitad exacta ${inicio}`);
  cerca(v.parcial, msMitad, 1e-9, 'parcial guardado');
  ok(meta === metaDe(inicio) && relojCruce !== null, 'cruce previo');
}

// 5. Choque que empuja hacia atrás sobre la meta: ni doble inicio ni vuelta regalada.
{
  const v = crearVueltas(34), meta = 46;
  let ev = v.paso(50, 0.5);
  ok(ev.inicio && v.vu === 1, 'primer cruce');
  const t0 = v.t;
  v.paso(150, 5); // avanza 100 m
  ev = v.paso(30, 0.1); // choque lo devuelve antes de la meta
  ok(!ev.inicio && !ev.vuelta && v.vu === 1 && v.valida, 'atrás no cuenta');
  ok(v.t > t0, 'el reloj sigue');
  ev = v.paso(60, 1); // vuelve a cruzar hacia adelante
  ok(!ev.inicio && !ev.vuelta && v.vu === 1, 're-cruzar no cuenta doble');
  ev = v.paso(meta + LARGO + 5, 100); // completa la vuelta
  ok(ev.vuelta !== null && v.vu === 2, 'cierra una sola vuelta');
  const tVu = ev.vuelta.t;
  ev = v.paso(meta + LARGO - 30, 0.1); // empujón atrás sobre la meta de cierre
  ok(!ev.vuelta && v.vu === 2, 'atrás tras cerrar no resta');
  ev = v.paso(meta + LARGO + 10, 1); // re-cruza hacia adelante
  ok(!ev.vuelta && v.vu === 2, 're-cruzar no regala vuelta');
  ok(v.t > 0, 'nueva vuelta sigue corriendo');
  ev = v.paso(meta + 2 * LARGO + 5, 1000); // otra vuelta completa
  ok(ev.vuelta !== null && v.vu === 3, 'segunda vuelta real');
  ok(ev.vuelta.t > tVu - 1e-6, 'tiempo razonable');
}

// 6. Choque hacia atrás antes de cruzar la meta no arranca el reloj.
{
  const v = crearVueltas(34);
  let ev = v.paso(20, 0.1);
  ok(!ev.inicio && !v.valida && v.t === 0, 'atrás antes de meta');
  ev = v.paso(50, 0.5);
  ok(ev.inicio && v.valida, 'arranca al cruzar');
}

// 7. Un empujón atrás que cruza la mitad no vuelve a dar parcial.
{
  const w = crearVueltas(34), meta = metaDe(34);
  w.paso(meta + 10, 10); // cruza meta
  let ev = w.paso(meta + 3516 + 10, 100); // pasa la mitad
  ok(ev.mitad !== null, 'primera mitad');
  const primera = w.parcial;
  ev = w.paso(meta + 3516 - 20, 1); // atrás de la mitad
  ok(ev.mitad === null, 'atrás no da parcial');
  ev = w.paso(meta + 3516 + 30, 1); // re-cruza la mitad
  ok(ev.mitad === null && w.parcial === primera, 'no repite parcial');
}

console.log(`vueltas.mjs: ${pasos} comprobaciones OK`);
