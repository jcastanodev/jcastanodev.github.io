// Pruebas de la carrera del modo stream (sin dependencias).
import assert from 'node:assert/strict';
import { crearCarrera } from '../js/stream/carrera.js';

const INICIO = 100;
const vel = () => 20;
const curva = () => 0;
const base = (o = {}) => crearCarrera({ limite: 20, largo: 10000, inicio: INICIO, velocidad: vel, curva, ...o });
const ev = (tipo, id, extra = {}) => ({ tipo, id, nombre: id, foto: '', ...extra });

let pasos = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); pasos++; };
const cerca = (a, b, eps = 1e-6, msg = '') => ok(Math.abs(a - b) <= eps, `${msg} (${a} vs ${b})`);
const rango = pista => Math.max(...pista.map(x => x.s)) - Math.min(...pista.map(x => x.s));

// 1. Salida pareja: todos con los mismos puntos, en formación y avanzando juntos.
{
  const c = base({ limite: 5 });
  const ids = ['a', 'b', 'c', 'd', 'e'];
  for (const id of ids) {
    const r = c.evento(ev('entra', id), 0);
    ok(r.corredor && !r.enCola && r.nuevo, `entra ${id}`);
  }
  ok(c.pista.length === 5 && c.cola.length === 0, 'cinco en pista');
  for (let i = 0; i < c.pista.length; i++) {
    const x = c.pista[i];
    ok(x.puntos === 0, 'salida con cero puntos');
    ok(x.puesto === i + 1, 'puesto inicial');
    cerca(x.s, INICIO - 2.6 * i - 12, 1e-9, `formación pareja ${x.id}`);
  }
  let t = 0;
  for (let i = 0; i < 80; i++) { t += 100; c.paso(0.1, t); }
  cerca(rango(c.pista), 2.6 * 4, 0.05, 'formación compacta tras 8 s');
  for (const x of c.pista) {
    cerca(x.v, 20, 0.05, `velocidad de pelotón ${x.id}`);
    ok(x.s > INICIO, 'avanzó');
  }
}

// 2. Más puntos quedan delante tras 30 s simulados.
{
  const c = base({ limite: 6, velocidad: () => 25 });
  for (const id of ['a', 'b', 'c', 'd', 'e', 'f']) c.evento(ev('entra', id), 0);
  c.evento(ev('tap', 'f', { cantidad: 50 }), 0);
  let t = 0;
  for (let i = 0; i < 300; i++) { t += 100; c.paso(0.1, t); }
  ok(c.pista[0].id === 'f' && c.pista[0].puntos === 50, 'f lidera por puntos');
  for (let i = 0; i < c.pista.length; i++) {
    for (let j = i + 1; j < c.pista.length; j++) {
      ok(c.pista[i].s > c.pista[j].s, `${c.pista[i].id} delante de ${c.pista[j].id}`);
    }
  }
}

// 3. Con 40 corredores y un regalo de 10 000 diamantes la distancia total respeta el tope.
{
  const c = base({ limite: 40, velocidad: () => 20 });
  for (let i = 0; i < 40; i++) c.evento(ev('entra', `p${i}`), 0);
  let t = 0;
  for (let i = 0; i < 50; i++) { t += 100; c.paso(0.1, t); }
  const tope = Math.max(70, 2.6 * (40 - 1));
  ok(rango(c.pista) <= tope + 1e-6, 'rango inicial dentro del tope');
  const ultimo = c.pista[c.pista.length - 1].id;
  c.evento(ev('regalo', ultimo, { regalo: 'rosa', diamantes: 10000, cantidad: 1 }), t);
  ok(c.pista[0].id === ultimo && c.pista[0].puntos === 100000, 'regalo da 10 por diamante');
  for (let i = 0; i < 300; i++) { t += 100; c.paso(0.1, t); }
  const d = rango(c.pista);
  ok(d <= tope + 12 + 1e-6, `distancia total ${d} <= ${tope + 12}`);
  const ordenados = [...c.pista].map(x => x.s).sort((a, b) => a - b);
  for (let i = 1; i < ordenados.length; i++) {
    ok(ordenados[i] - ordenados[i - 1] >= 2.6 - 1e-3, 'separación mínima de 2.6');
  }
}

// 4. Cola por puntos y luego por reacción más reciente.
{
  const c = base({ limite: 2 });
  c.evento(ev('tap', 'a', { cantidad: 50 }), 0);
  c.evento(ev('tap', 'b', { cantidad: 50 }), 0);
  let r = c.evento(ev('entra', 'c'), 0);
  ok(r.enCola && r.corredor === null && r.nuevo, 'c espera');
  r = c.evento(ev('tap', 'd', { cantidad: 3 }), 0);
  ok(r.enCola && r.corredor === null, 'd espera con puntos');
  r = c.evento(ev('comentario', 'e'), 0);
  ok(r.enCola && r.corredor === null, 'e espera con un punto');
  ok(c.cola.map(x => x.id).join(',') === 'd,e,c', 'cola ordenada por puntos');
  for (const x of c.cola) {
    ok(Object.keys(x).sort().join(',') === 'foto,id,nombre,puntos', 'forma de la cola');
  }
  ok(c.cola[0].puntos === 3 && c.cola[1].puntos === 1 && c.cola[2].puntos === 0, 'puntos en cola');
  c.evento(ev('comentario', 'c'), 1000);
  ok(c.cola.map(x => x.id).join(',') === 'd,c,e', 'empate: primero quien reaccionó de último');
  c.evento(ev('regalo', 'e', { regalo: 'x', diamantes: 2, cantidad: 1 }), 0);
  ok(c.cola.map(x => x.id).join(',') === 'e,d,c', 'regalo mueve la cola');
}

// 5. Regreso con historial: recupera puntos, vehículo y color; exporta como mucho 500.
{
  const c1 = base({ azar: () => 0.25 });
  const r1 = c1.evento(ev('entra', 'ana'), 0);
  ok(r1.nuevo && r1.corredor, 'primera aparición');
  c1.evento(ev('tap', 'ana', { cantidad: 4 }), 0);
  c1.evento(ev('comentario', 'ana'), 0);
  c1.evento(ev('regalo', 'ana', { regalo: 'x', diamantes: 3, cantidad: 1 }), 0);
  const veh = r1.corredor.vehiculo, color = r1.corredor.color;
  ok(['kitsune', 'kaze', 'e36', 'xpulse'].includes(veh), 'vehículo válido');
  ok(Number.isInteger(color) && color >= 0 && color <= 0xffffff, 'color válido');
  ok(r1.corredor.puntos === 35, 'puntos 4 + 1 + 30');
  const exp = JSON.parse(JSON.stringify(c1.exporta()));
  ok(exp && typeof exp === 'object', 'exporta serializable');
  const c2 = base({ historial: exp, azar: () => 0.99 });
  const r2 = c2.evento(ev('entra', 'ana'), 0);
  ok(!r2.nuevo && r2.corredor && !r2.enCola, 'vuelve desde el historial');
  ok(r2.corredor.puntos === 35, 'conserva puntos');
  ok(r2.corredor.vehiculo === veh && r2.corredor.color === color, 'conserva vehículo y color');
  const r3 = c2.evento(ev('entra', 'nuevo'), 0);
  ok(r3.nuevo && r3.corredor.puntos === 0, 'desconocido entra nuevo');

  const c3 = base({ limite: 100 });
  for (let i = 0; i < 510; i++) c3.evento(ev('tap', `u${i}`, { cantidad: i + 1 }), 0);
  const h = c3.exporta();
  ok(h.personas.length === 500, 'historial limitado a 500 personas');
  const ids = new Set(h.personas.map(x => x.id));
  ok(!ids.has('u0') && !ids.has('u9') && ids.has('u10') && ids.has('u509'), 'se guardan las de más puntos');
}

// 6. Rotación por puntos y por inactividad.
{
  const c = base({ limite: 2 });
  c.evento(ev('entra', 'a'), 0);
  c.evento(ev('entra', 'b'), 0);
  ok(c.evento(ev('entra', 'c'), 0).enCola, 'entrar no le quita el puesto a nadie');
  const r = c.evento(ev('comentario', 'c'), 100);
  ok(r.corredor && !r.enCola, 'al reaccionar y superar al último entra de inmediato');
  ok(c.pista.some(x => x.id === 'c' && x.puntos === 1), 'c ocupa lugar por puntos');
  ok(!c.pista.some(x => x.id === 'b') && c.cola.some(x => x.id === 'b' && x.puntos === 0), 'b cede su lugar');
  ok(c.pista.length === 2, 'cupo respetado');
}
{
  const c = base({ limite: 2 });
  c.evento(ev('entra', 'a'), 0);
  c.evento(ev('entra', 'b'), 0);
  let t = 10000;
  c.paso(10, t);
  c.evento(ev('entra', 'c'), t);
  ok(c.cola.length === 1 && c.pista.some(x => x.id === 'b'), 'c espera');
  t = 170000;
  c.paso(16, t);
  c.evento(ev('comentario', 'a'), t);
  t = 190000;
  c.paso(20, t);
  ok(c.pista.some(x => x.id === 'a' && x.puntos === 1), 'a sigue y conserva puntos');
  ok(c.pista.some(x => x.id === 'c'), 'c entra por inactividad de b');
  ok(!c.pista.some(x => x.id === 'b') && c.cola.some(x => x.id === 'b'), 'b cede por inactividad');
  ok(c.pista.length === 2, 'cupo tras inactividad');
}

// 7. Bajar el límite de 20 a 5 aplica de inmediato y conserva puntos.
{
  const c = base({ limite: 20 });
  for (let i = 0; i < 20; i++) c.evento(ev('tap', `r${i}`, { cantidad: i + 1 }), 0);
  ok(c.pista.length === 20, 'pista llena');
  c.ponLimite(5, 1000);
  ok(c.pista.length === 5, 'pista con cinco');
  ok(c.pista.map(x => x.id).join(',') === 'r19,r18,r17,r16,r15', 'quedan los de más puntos');
  ok(c.cola.length === 15, 'los demás pasan a la cola');
  const puntos = new Map([...c.pista, ...c.cola].map(x => [x.id, x.puntos]));
  ok(puntos.size === 20, 'nadie se pierde');
  for (let i = 0; i < 20; i++) ok(puntos.get(`r${i}`) === i + 1, `conserva puntos r${i}`);
  c.ponLimite(8, 2000);
  ok(c.pista.length === 8 && c.cola.length === 12, 'subir el límite llena la pista');
  ok(new Set(c.pista.map(x => x.id)).size === 8, 'sin repetidos');
}

// 8. Historial dañado se ignora.
{
  const malos = [
    '{roto', 42, true, { personas: 'no' }, { personas: [{ id: 'a', puntos: 'mucho' }, null, 7] },
    { personas: [{ puntos: 5 }] }, '[]',
  ];
  for (const malo of malos) {
    let c;
    assert.doesNotThrow(() => { c = base({ historial: malo }); }, 'no lanza con historial dañado');
    const r = c.evento(ev('entra', 'a'), 0);
    ok(r.nuevo && r.corredor && r.corredor.puntos === 0, 'arranca sin historial dañado');
  }
  const parcial = { personas: [{ id: 'ok', nombre: 'Ok', foto: '', puntos: 12, vehiculo: 'e36', color: 0x123456 }, { id: 'mal', puntos: -3 }] };
  const c = base({ historial: parcial });
  const r = c.evento(ev('entra', 'ok'), 0);
  ok(!r.nuevo && r.corredor.puntos === 12 && r.corredor.vehiculo === 'e36' && r.corredor.color === 0x123456, 'entrada válida del historial');
  ok(c.evento(ev('entra', 'mal'), 0).nuevo, 'entrada inválida ignorada');
}

// 9. Sin traslape sostenido durante adelantamientos.
{
  const c = base({ limite: 12, velocidad: () => 22, curva: () => 0.004 });
  for (let i = 0; i < 12; i++) c.evento(ev('entra', `c${i}`), 0);
  c.evento(ev('regalo', 'c11', { regalo: 'x', diamantes: 50, cantidad: 1 }), 0);
  c.evento(ev('tap', 'c3', { cantidad: 40 }), 0);
  let t = 0;
  let rachas = new Map();
  let maxRacha = 0;
  for (let paso = 0; paso < 3600; paso++) {
    t += 1000 / 60;
    if (paso === 600) c.evento(ev('tap', 'c0', { cantidad: 80 }), t);
    if (paso === 1200) c.evento(ev('regalo', 'c7', { regalo: 'x', diamantes: 30, cantidad: 1 }), t);
    c.paso(1 / 60, t);
    const nuevas = new Map();
    for (let i = 0; i < c.pista.length; i++) {
      for (let j = i + 1; j < c.pista.length; j++) {
        const a = c.pista[i], b = c.pista[j];
        if (Math.abs(a.s - b.s) < 4.2 && Math.abs(a.d - b.d) < 1.6) {
          const k = a.id < b.id ? `${a.id}|${b.id}` : `${b.id}|${a.id}`;
          const r = (rachas.get(k) || 0) + 1 / 60;
          nuevas.set(k, r);
          if (r > maxRacha) maxRacha = r;
        }
      }
    }
    rachas = nuevas;
  }
  ok(maxRacha <= 2 + 1e-9, `traslape sostenido máximo ${maxRacha} s`);
}

// 10. 100 corredores durante 60 s simulados sin NaN.
{
  const c = base({
    limite: 100,
    velocidad: s => 20 + 5 * Math.sin(s / 100),
    curva: s => 0.01 * Math.sin(s / 50),
  });
  for (let i = 0; i < 100; i++) {
    c.evento(ev(i % 3 === 0 ? 'comentario' : 'entra', `p${i}`, { nombre: `nombre ${i}` }), 0);
  }
  let t = 0;
  for (let i = 0; i < 600; i++) {
    t += 100;
    if (i % 60 === 0) c.evento(ev('tap', `p${i % 100}`, { cantidad: 5 }), t);
    if (i % 97 === 0) c.evento(ev('regalo', `p${(i * 7) % 100}`, { regalo: 'x', diamantes: 20, cantidad: 1 }), t);
    c.paso(0.1, t);
  }
  ok(c.pista.length === 100, 'siguen los 100');
  const campos = ['puntos', 'puesto', 's', 'd', 'a', 'v', 'inc', 'giro', 'turbo'];
  for (const x of c.pista) {
    for (const campo of campos) ok(Number.isFinite(x[campo]), `${campo} finito en ${x.id}`);
    ok(x.v >= 0, 'nunca retrocede');
    ok(x.turbo >= 0 && x.turbo <= 1, 'turbo entre 0 y 1');
    ok(Math.abs(x.d) <= 2.7 + 1e-9, 'dentro de los carriles');
    ok(x.puesto >= 1 && x.puesto <= 100, 'puesto válido');
  }
  for (const x of c.cola) ok(Number.isFinite(x.puntos), 'puntos de cola finitos');
}

// 11. Turbo: sube al interactuar y baja a 0 en 3 s; la velocidad relativa respeta 8/14.
{
  const c = base({ limite: 1, velocidad: () => 10 });
  c.evento(ev('entra', 'a'), 0);
  ok(c.pista[0].turbo === 0, 'turbo inicial 0');
  c.evento(ev('comentario', 'a'), 0);
  ok(c.pista[0].turbo === 1, 'comentar sube turbo a 1');
  c.paso(0.1, 100);
  ok(c.pista[0].turbo > 0 && c.pista[0].turbo < 1, 'turbo baja con el tiempo');
  ok(c.pista[0].v >= 0 && c.pista[0].v <= 10 + 14 + 1e-9, 'tope relativo con turbo');
  c.paso(2.9, 3000);
  cerca(c.pista[0].turbo, 0, 1e-9, 'turbo llega a 0 en 3 s');
  c.evento(ev('tap', 'a', { cantidad: 1 }), 3000);
  ok(c.pista[0].turbo === 1, 'tap sube turbo');
  c.paso(3, 6000);
  ok(c.pista[0].turbo === 0, 'turbo vuelve a 0');
  ok(c.pista[0].v <= 10 + 8 + 1e-6, 'tope relativo sin turbo');
}

// 12. Nueva carrera: puntos a 0, todos parejos y conserva a los presentes.
{
  const c = base({ limite: 4 });
  for (const id of ['a', 'b', 'c']) c.evento(ev('comentario', id), 0);
  c.evento(ev('regalo', 'a', { regalo: 'x', diamantes: 5, cantidad: 1 }), 0);
  let t = 0;
  for (let i = 0; i < 30; i++) { t += 100; c.paso(0.1, t); }
  c.nuevaCarrera();
  ok(c.pista.length === 3 && c.cola.length === 0, 'conserva a los presentes');
  for (let i = 0; i < c.pista.length; i++) {
    const x = c.pista[i];
    ok(x.puntos === 0, 'puntos a cero');
    ok(x.v === 0 && x.turbo === 0 && x.a === 0, 'estado reiniciado');
    cerca(x.s, INICIO - 2.6 * i, 1e-9, 'formación nueva');
  }
}

// 13. 'a' es ángulo respecto a la vía: sale del movimiento lateral real, suavizado y acotado.
{
  const c = base({ limite: 6, velocidad: () => 18, curva: () => 0 });
  for (let i = 0; i < 6; i++) c.evento(ev('entra', `a${i}`), 0);
  let t = 0;
  for (let i = 0; i < 90; i++) { t += 1000 / 60; c.paso(1 / 60, t); }
  c.evento(ev('tap', 'a5', { cantidad: 200 }), t);
  let movioLateral = false, choqueAngulo = false;
  const contra = new Map();
  const prev = new Map();
  for (let i = 0; i < 240; i++) {
    t += 1000 / 60; c.paso(1 / 60, t);
    for (const x of c.pista) {
      ok(Math.abs(x.a) <= 0.35 + 1e-9, `ángulo acotado ${x.a}`);
      const q = prev.get(x.id);
      if (q) {
        const dd = x.d - q.d;
        if (Math.abs(dd) > 0.03) {
          movioLateral = true;
          // El ángulo acompaña la dirección del desplazamiento lateral.
          const contrario = Math.abs(x.a) > 0.03 && Math.sign(x.a) !== Math.sign(dd);
          contra.set(x.id, contrario ? (contra.get(x.id) || 0) + 1 : 0);
          if (contra.get(x.id) > 15) choqueAngulo = true; // 0,25 s: el giro es suave
        }
      }
      prev.set(x.id, { d: x.d });
    }
  }
  ok(movioLateral, 'hubo cambio de carril');
  ok(!choqueAngulo, 'el ángulo tiene el signo del movimiento lateral');
}

// 14. Sin teletransporte: |Δd| <= 5.5 m/s y |Δv| <= 14 m/s² en cada paso.
{
  const c = base({ limite: 8, velocidad: s => 16 + 4 * Math.sin(s / 40), curva: s => 0.02 * Math.sin(s / 30) });
  for (let i = 0; i < 8; i++) c.evento(ev('entra', `v${i}`), 0);
  let t = 0;
  for (let i = 0; i < 60; i++) { t += 1000 / 60; c.paso(1 / 60, t); }
  c.evento(ev('regalo', 'v7', { regalo: 'x', diamantes: 200, cantidad: 1 }), t);
  c.evento(ev('tap', 'v1', { cantidad: 80 }), t);
  const prev = new Map();
  let maxLat = 0, maxAcc = 0;
  for (let i = 0; i < 600; i++) {
    t += 1000 / 60; c.paso(1 / 60, t);
    for (const x of c.pista) {
      const q = prev.get(x.id);
      if (q) {
        const lat = Math.abs(x.d - q.d) * 60;
        const acc = Math.abs(x.v - q.v) * 60;
        maxLat = Math.max(maxLat, lat);
        maxAcc = Math.max(maxAcc, acc);
        ok(lat <= 5.5 * 1.01 + 1e-6, `velocidad lateral ${lat}`);
        ok(acc <= 14 * 1.01 + 1e-6, `aceleración ${acc}`);
      }
      prev.set(x.id, { d: x.d, v: x.v });
    }
  }
  ok(maxLat <= 5.6, `latMax ${maxLat}`);
  ok(maxAcc <= 14.1, `accMax ${maxAcc}`);
}

// 15. Escenario de estrés con azar con semilla.
{
  const sembrado = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
  const R = sembrado(42);
  const casos = [
    [10, 20, 0.5, 1.2],
    [30, 30, 3, 1.2],
    [60, 60, 10, 1.5],
    [100, 100, 30, 2.2],
    [120, 40, 10, 1.5],
  ];
  for (const [N, lim, rate, topeOv] of casos) {
    const c = base({
      limite: lim, largo: 7032,
      velocidad: s => 16 + 5 * Math.sin(s / 90),
      curva: s => 0.02 * Math.sin(s / 60),
      azar: R,
    });
    let t = 0;
    for (let i = 0; i < N; i++) c.evento(ev('entra', `u${i}`, { nombre: `U${i}` }), t);
    const prev = new Map(), ov = new Map();
    let prevV = new Map();
    let maxOv = 0, maxLat = 0, maxAng = 0, maxAcc = 0, exceso = 0, desorden = 0, nMed = 0;
    for (let k = 0; k < 60 * 120; k++) {
      t += 1000 / 60;
      if (R() < rate / 60) {
        const i = Math.floor(R() * N), r = R();
        c.evento(r < 0.4
          ? { tipo: 'comentario', id: `u${i}`, nombre: `U${i}`, foto: '', texto: 'a' }
          : r < 0.95
            ? { tipo: 'tap', id: `u${i}`, nombre: `U${i}`, foto: '', cantidad: 1 + (R() * 15 | 0) }
            : { tipo: 'regalo', id: `u${i}`, nombre: `U${i}`, foto: '', regalo: 'x', diamantes: 1 + (R() * 50 | 0), cantidad: 1 }, t);
      }
      c.paso(1 / 60, t);
      const p = c.pista;
      for (const id of prev.keys()) if (!p.some(x => x.id === id)) prev.delete(id); // el que sale sigue moviéndose fuera de la lista
      const actV = new Map();
      for (const x of p) {
        ok(Number.isFinite(x.s) && Number.isFinite(x.d) && Number.isFinite(x.v) && Number.isFinite(x.a), 'valores finitos');
        const q = prev.get(x.id);
        if (q) maxLat = Math.max(maxLat, Math.abs(x.d - q.d) * 60);
        prev.set(x.id, { s: x.s, d: x.d });
        const qv = prevV.get(x.id);
        if (qv) maxAcc = Math.max(maxAcc, Math.abs(x.v - qv.v) * 60);
        actV.set(x.id, { v: x.v });
        maxAng = Math.max(maxAng, Math.abs(x.a));
      }
      prevV = actV;
      if (k > 1200) {
        const ss = p.map(x => x.s);
        const span = Math.max(...ss) - Math.min(...ss);
        const tope = Math.max(70, 2.6 * (p.length - 1));
        exceso = Math.max(exceso, span - tope);
        desorden += p.filter((x, i) => i && x.s > p[i - 1].s + 3).length / p.length;
        nMed++;
      }
      for (let i = 0; i < p.length; i++) {
        for (let j = i + 1; j < p.length; j++) {
          const key = p[i].id < p[j].id ? p[i].id + p[j].id : p[j].id + p[i].id;
          if (Math.abs(p[i].s - p[j].s) < 4.2 && Math.abs(p[i].d - p[j].d) < 1.6) {
            const o = (ov.get(key) || 0) + 1 / 60;
            ov.set(key, o);
            if (o > maxOv) maxOv = o;
          } else ov.delete(key);
        }
      }
    }
    const pistaMax = Math.min(N, lim);
    ok(maxOv <= topeOv + 1e-9, `N=${N} traslape ${maxOv.toFixed(2)} <= ${topeOv}`);
    ok(maxLat <= 5.6, `N=${N} latMax ${maxLat.toFixed(2)} <= 5.6`);
    ok(maxAcc <= 14 + 1e-6, `N=${N} accMax ${maxAcc.toFixed(2)} <= 14`);
    ok(maxAng <= 0.35 + 1e-9, `N=${N} angMax ${maxAng.toFixed(3)} <= 0.35`);
    ok(exceso <= (N > lim ? 60 : 20), `N=${N} span excede tope en ${exceso.toFixed(2)}`);
    const topeDesorden = pistaMax <= 60 ? 0.2 : 0.3;
    ok(desorden / nMed <= topeDesorden, `N=${N} desorden ${(desorden / nMed).toFixed(3)} <= ${topeDesorden}`);
  }
}

// 16. Costo: 100 corredores y 3000 personas en cola, menos de 0.4 ms por paso.
{
  const c = base({ limite: 100, velocidad: () => 18, curva: () => 0 });
  for (let i = 0; i < 100; i++) c.evento(ev('entra', `p${i}`), 0);
  for (let i = 0; i < 3000; i++) c.evento(ev('entra', `q${i}`), 3000 + i);
  ok(c.cola.length <= 2000, 'la cola no pasa de 2000');
  let t = 60000;
  for (let i = 0; i < 30; i++) { t += 1000 / 60; c.paso(1 / 60, t); }
  const n = 300;
  const t0 = performance.now();
  for (let i = 0; i < n; i++) { t += 1000 / 60; c.paso(1 / 60, t); }
  const ms = (performance.now() - t0) / n;
  ok(ms < 0.4, `costo ${ms.toFixed(3)} ms/paso < 0.4`);
}

// 17. Memoria: máximo 2000 personas; olvida primero a quien no está en pista, con menos puntos y más inactivo.
{
  const c = base({ limite: 1 });
  c.evento(ev('tap', 'pista', { cantidad: 5000 }), 0);
  c.evento(ev('tap', 'rico', { cantidad: 1000 }), 1000);
  c.evento(ev('entra', 'pobre'), 2000);
  for (let i = 0; i < 1997; i++) c.evento(ev('tap', `f${i}`, { cantidad: 50 }), 3000 + i);
  ok(c.cola.length <= 2000, 'cola acotada a 2000');
  c.evento(ev('entra', 'nuevo'), 5000);
  const r = c.evento(ev('entra', 'pobre'), 6000);
  ok(r.nuevo && r.enCola, 'olvidó primero a la de menos puntos');
  const rp = c.evento(ev('entra', 'pista'), 7000);
  ok(!rp.nuevo && rp.corredor && rp.corredor.id === 'pista', 'no olvida a quien está en pista');
  const rr = c.evento(ev('entra', 'rico'), 8000);
  ok(!rr.nuevo && c.cola.some(x => x.id === 'rico' && x.puntos === 1000), 'conserva a la de más puntos');
}

// 18. Colores vivos al azar: tono variable, saturación y luz fijas.
{
  const colores = new Set();
  for (let i = 0; i < 24; i++) {
    const c = base({ limite: 24, azar: () => (i * 0.137 + 0.011) % 1 });
    const r = c.evento(ev('entra', 'x'), 0);
    const color = r.corredor.color;
    ok(Number.isInteger(color) && color >= 0 && color <= 0xffffff, 'color entero');
    const rr = (color >> 16) & 255, gg = (color >> 8) & 255, bb = color & 255;
    const max = Math.max(rr, gg, bb), min = Math.min(rr, gg, bb);
    ok(max >= 150 && max - min >= 100, `color vivo #${color.toString(16)}`);
    colores.add(color);
  }
  ok(colores.size > 12, 'tonos variados');
}

// 19. El azar reparte entre los cuatro vehículos y el historial acepta los cuatro.
{
  const sembrado = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
  const c = base({ limite: 200, azar: sembrado(7) });
  for (let i = 0; i < 200; i++) c.evento(ev('entra', `v${i}`), 0);
  const gente = c.exporta().personas;
  ok(gente.length === 200, '200 personas registradas');
  const vistos = new Set(gente.map(x => x.vehiculo));
  for (const v of ['kitsune', 'kaze', 'e36', 'xpulse']) ok(vistos.has(v), `con 200 personas sale ${v}`);
  ok(gente.every(x => ['kitsune', 'kaze', 'e36', 'xpulse'].includes(x.vehiculo)), 'solo vehículos del garaje');

  const tipos = ['kitsune', 'kaze', 'e36', 'xpulse', 'desconocido'];
  const historial = { personas: tipos.map((vehiculo, i) => ({ id: `h${i}`, nombre: `H${i}`, foto: '', puntos: 5, vehiculo, color: 0x336699 })) };
  const ch = base({ historial, azar: () => 0 });
  for (let i = 0; i < tipos.length; i++) {
    const r = ch.evento(ev('entra', `h${i}`), 0);
    const esperado = tipos[i] === 'desconocido' ? 'kitsune' : tipos[i];
    ok(r.corredor.vehiculo === esperado && r.corredor.color === 0x336699, `historial ${tipos[i]} -> ${esperado}`);
  }
}

// Sacar a mano, volver dentro del plazo y olvidar después.
{
  const MIN = 60000, c = base({ limite: 2, retencion: 10 * MIN });
  let r = c.evento(ev('entra', 'a'), 0);
  ok(r.corredor && r.llega === 'nuevo', 'con puestos libres, entrar al live mete a la pista sin interactuar');
  r = c.evento(ev('tap', 'a', { cantidad: 40 }), 0);
  ok(r.puntos === 40 && r.llega === '', 'el evento dice cuántos puntos ganó');
  c.evento(ev('entra', 'b'), 0);
  ok(c.evento(ev('entra', 'z'), 0).enCola, 'llena, va a la cola');
  ok(c.sacar('a', 1000) && !c.sacar('a', 1000) && !c.sacar('nadie', 1000), 'sacar una sola vez');
  ok(!c.pista.some(x => x.id === 'a') && c.pista.some(x => x.id === 'z') && !c.cola.length, 'el puesto lo toma quien esperaba');
  c.sacar('b', 2000);
  r = c.evento(ev('entra', 'a'), 9 * MIN);
  ok(r.llega === 'vuelve' && r.corredor.puntos === 40, 'vuelve a tiempo con sus puntos');
  c.sacar('a', 9 * MIN); ok(c.devolver('a', 9 * MIN) && c.pista.some(x => x.id === 'a'), 'devolver deshace');
  c.sacar('a', 9 * MIN); c.paso(0.1, 20 * MIN);
  ok(!c.gente().some(x => x.id === 'a' || x.id === 'b'), 'vencido el plazo se borran');
  ok(c.pista.some(x => x.id === 'z'), 'quien sigue en pista no se borra solo');
  r = c.evento(ev('entra', 'a'), 20 * MIN);
  ok(r.llega === 'nuevo' && r.corredor.puntos === 0, 'después del plazo empieza de cero');
}

// Reto al último: puntos primero y, si empatan, la reacción más reciente.
{
  const c = base({ limite: 2 });
  c.evento(ev('tap', 'a', { cantidad: 9 }), 0); c.evento(ev('tap', 'b', { cantidad: 5 }), 0);
  ok(c.evento(ev('tap', 'c', { cantidad: 4 }), 1000).enCola, 'con menos puntos espera');
  ok(c.evento(ev('comentario', 'c'), 2000).enCola, 'empatado con alguien activo espera');
  ok(c.evento(ev('tap', 'd', { cantidad: 5 }), 30000).corredor, 'empatado con alguien quieto entra');
  ok(c.pista.map(x => x.id).sort().join() === 'a,d' && c.cola.length === 2, 'solo sale el último');
}

// Quien sale se orilla, frena y se queda atrás; si vuelve a tiempo, sigue desde donde iba.
{
  const c = base({ limite: 6 }); let t = 0;
  const anda = (ms, ve) => { for (const f = t + ms; t < f;) { t += 50; c.paso(0.05, t); ve?.(); } };
  for (const id of ['a', 'b', 'c', 'd', 'e', 'f']) c.evento(ev('entra', id), 0);
  anda(8000);
  const x = c.pista.find(q => q.id === 'b'); let s = x.s, d = x.d, v = x.v;
  c.sacar('b', t);
  ok(c.saliendo[0] === x && !c.pista.includes(x), 'deja el puesto pero se sigue viendo');
  anda(4000, () => {
    if (!c.saliendo.includes(x)) return;
    ok(x.s >= s && x.s - s < 1.3 && Math.abs(x.d - d) < 0.2 && x.v <= v + 1e-9, 'sin saltos'); s = x.s; d = x.d; v = x.v;
    for (const q of c.pista) ok(Math.abs(q.s - x.s) > 3 || Math.abs(q.d - x.d) > 1.2 || !x.frena, `${q.id} pasa sin atravesarlo`);
  });
  ok(x.v < 6 && x.frena && Math.min(...c.pista.map(q => q.s)) > x.s, 'frenó y quedó de último');
  const antes = x.s; c.evento(ev('entra', 'b'), t);
  ok(!c.saliendo.length && c.pista.find(q => q.id === 'b').s === antes, 'vuelve desde donde iba');
  anda(20000); c.sacar('b', t); anda(20000); ok(!c.saliendo.length, 'desaparece cuando ya quedó lejos');
}

// Ajuste a los espectadores.
{
  const c = base({ limite: 10, retencion: 600000 }), vivos = () => c.pista.map(x => x.id).sort().join();
  let t = 0; const anda = ms => { for (const f = t + ms; t < f;) { t += 100; c.paso(0.1, t); } };
  c.evento(ev('tap', 'otro', { cantidad: 80 }), t); c.ponEspectadores(1, t);
  anda(60000);
  ok(vivos() === 'otro', 'siempre queda uno');
  c.evento(ev('comentario', 'yo'), t);
  ok(vivos() === 'otro,yo', 'al comentar entro');
  anda(3000);
  ok(vivos() === 'yo', 'hay un espectador y soy yo: sale el otro aunque tenga más puntos');
  c.ponEspectadores(2, t);
  const r = c.evento(ev('entra', 'otro'), t);
  ok(r.llega === 'vuelve' && r.corredor.puntos === 80, 'vuelve con sus puntos');
  anda(30000); ok(vivos() === 'otro,yo', 'si caben, nadie sale');
  c.evento(ev('entra', 'nueva'), t); anda(5000);
  ok(vivos() === 'nueva,otro,yo', 'recién entró y el número viene atrasado: no sale nadie');
  c.ponEspectadores(3, t); anda(30000); ok(vivos() === 'nueva,otro,yo', 'el número ya la cuenta');
  c.ponEspectadores(1, t); anda(200);
  ok(c.pista.length === 2, 'salen de uno en uno'); anda(3000); ok(vivos() === 'nueva', 'queda la señal más reciente');
  c.ponAjuste(false); c.evento(ev('comentario', 'yo'), t); anda(60000); ok(c.pista.length === 2, 'apagado no saca a nadie');
}

// Volver al live después de quedar como fuera.
for (const [nombre, vuelve] of [
  ['entrando', c => t => c.evento(ev('entra', 'yo'), t)],
  ['comentando', c => t => c.evento(ev('comentario', 'yo'), t)],
  ['sin que TikTok lo anuncie', () => () => {}],
]) for (const limite of [10, 1]) {
  const c = base({ limite, retencion: 600000 }), vivos = () => c.pista.map(x => x.id).join();
  let t = 0; const anda = ms => { for (const f = t + ms; t < f;) { t += 100; c.paso(0.1, t); } };
  c.ponEspectadores(2, t);
  c.evento(ev('tap', 'yo', { cantidad: 3 }), t); anda(20000);
  c.evento(ev('tap', 'otro', { cantidad: 9 }), t); anda(20000);
  c.ponEspectadores(1, t); anda(5000); c.ponEspectadores(0, t); anda(20000);
  ok(vivos() === 'otro', 'quedó el equivocado');
  vuelve(c)(t); c.ponEspectadores(1, t); anda(15000);
  ok(vivos() === 'yo' && c.pista[0].puntos >= 3, `vuelvo ${nombre} (límite ${limite})`);
}
{
  const c = base({ retencion: 600000 }); let t = 0; const anda = ms => { for (const f = t + ms; t < f;) { t += 100; c.paso(0.1, t); } };
  c.ponEspectadores(50, 0); c.evento(ev('entra', 'a'), 0); c.evento(ev('entra', 'b'), 0);
  c.evento(ev('sale', 'a'), 100);
  ok(c.pista.map(x => x.id).join() === 'b' && c.gente().find(x => x.id === 'a').lugar === 'fuera', 'TikTok avisó que salió');
  anda(1000); c.ponEspectadores(60, t); anda(10000);
  ok(c.pista.length === 1, 'con muchos callados, que suba el número no devuelve a nadie');
}

// Recargar la página: con un espectador vuelve quien dio señales de último, no quien estaba en pista.
{
  const c = base({ retencion: 600000 }); c.evento(ev('entra', 'santi'), 0); c.evento(ev('comentario', 'juan'), 5000);
  c.sacar('juan', 6000); c.paso(0.1, 60000);
  const personas = JSON.parse(JSON.stringify(c.exporta(1e12))).personas;
  for (const viejo of [false, true]) { // un historial de la versión anterior no dice quién dio señales
    const n = base({ retencion: 600000, historial: { personas: viejo ? personas.map(({ senal, ...x }) => x) : personas }, fecha: 1e12 + 1000, ahora: 100 });
    n.ponEspectadores(1, 200); let t = 200; for (; t < 8000; t += 100) n.paso(0.1, t);
    ok(n.pista.map(x => x.id + x.puntos).join() === (viejo ? '' : 'juan1'), 'vuelve juan con su punto');
    if (!viejo) { n.evento(ev('entra', 'santi'), t); for (const f = t + 25000; t < f; t += 100) n.paso(0.1, t); ok(n.pista.length === 1, 'sigue habiendo uno'); }
  }
}

// El plazo sigue corriendo al recargar la página.
{
  const MIN = 60000, c = base({ retencion: 10 * MIN });
  c.evento(ev('tap', 'a', { cantidad: 7 }), 0); c.evento(ev('tap', 'b', { cantidad: 9 }), 0); c.sacar('b', 0);
  c.paso(0.1, 6 * MIN);
  const historial = JSON.parse(JSON.stringify(c.exporta(1e12)));
  const otra = minutos => base({ retencion: 10 * MIN, historial, fecha: 1e12 + minutos * MIN, ahora: 500 });
  ok(otra(3).evento(ev('entra', 'b'), 600).corredor.puntos === 9, 'b vuelve a los 9 min');
  ok(otra(5).evento(ev('entra', 'b'), 600).corredor.puntos === 0, 'b venció a los 11 min');
  ok(otra(5).evento(ev('entra', 'a'), 600).corredor.puntos === 7, 'a estaba en pista al guardar');
}

console.log(`carrera.mjs: ${pasos} comprobaciones OK`);
