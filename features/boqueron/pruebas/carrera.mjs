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
  ok(d <= tope + 1e-6, `distancia total ${d} <= ${tope}`);
  for (let i = 1; i < c.pista.length; i++) {
    ok(c.pista[i - 1].s - c.pista[i].s >= 2.6 - 1e-6, 'separación mínima de 2.6');
  }
}

// 4. Cola por puntos y luego por orden de llegada.
{
  const c = base({ limite: 2 });
  c.evento(ev('entra', 'a'), 0);
  c.evento(ev('entra', 'b'), 0);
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
  c.evento(ev('comentario', 'c'), 0);
  ok(c.cola.map(x => x.id).join(',') === 'd,c,e', 'empate conserva orden de llegada');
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
  ok(veh === 'xpulse' || veh === 'e36', 'vehículo válido');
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
  let r = c.evento(ev('comentario', 'c'), 0);
  ok(r.enCola && c.cola.length === 1, 'c en cola');
  let t = 10000;
  c.paso(10, t);
  ok(c.cola.length === 1 && !c.pista.some(x => x.id === 'c'), 'no sale nadie antes de 20 s');
  t = 21000;
  c.paso(11, t);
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
  for (let paso = 0; paso < 600; paso++) {
    t += 100;
    if (paso === 100) c.evento(ev('tap', 'c0', { cantidad: 80 }), t);
    if (paso === 200) c.evento(ev('regalo', 'c7', { regalo: 'x', diamantes: 30, cantidad: 1 }), t);
    c.paso(0.1, t);
    const nuevas = new Map();
    for (let i = 0; i < c.pista.length; i++) {
      for (let j = i + 1; j < c.pista.length; j++) {
        const a = c.pista[i], b = c.pista[j];
        if (Math.abs(a.s - b.s) < 4.2 && Math.abs(a.d - b.d) < 1.6) {
          const k = a.id < b.id ? `${a.id}|${b.id}` : `${b.id}|${a.id}`;
          const r = (rachas.get(k) || 0) + 0.1;
          nuevas.set(k, r);
          if (r > maxRacha) maxRacha = r;
        }
      }
    }
    rachas = nuevas;
  }
  ok(maxRacha <= 0.5 + 1e-9, `traslape sostenido máximo ${maxRacha} s`);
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

console.log(`carrera.mjs: ${pasos} comprobaciones OK`);
