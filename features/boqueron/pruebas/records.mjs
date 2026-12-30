// Pruebas de records.js con localStorage simulado (sin dependencias).
import assert from 'node:assert/strict';
import * as records from '../js/records.js';
import { LARGO } from '../js/vueltas.js';

let pasos = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); pasos++; };

class AlmacenFalso {
  constructor(max = Infinity) { this.m = new Map(); this.max = max; }
  get length() { return this.m.size; }
  key(i) { return [...this.m.keys()][i] ?? null; }
  getItem(k) { return this.m.has(k) ? this.m.get(k) : null; }
  setItem(k, v) {
    v = String(v);
    let total = v.length + k.length;
    for (const [kk, vv] of this.m) if (kk !== k) total += vv.length + kk.length;
    if (total > this.max) { const e = new Error('QuotaExceededError'); e.name = 'QuotaExceededError'; throw e; }
    this.m.set(k, v);
  }
  removeItem(k) { this.m.delete(k); }
  clear() { this.m.clear(); }
}
class AlmacenBloqueado {
  get length() { throw new Error('bloqueado'); }
  key() { throw new Error('bloqueado'); }
  getItem() { throw new Error('bloqueado'); }
  setItem() { throw new Error('bloqueado'); }
  removeItem() { throw new Error('bloqueado'); }
}
class AlmacenSinBorrado extends AlmacenFalso {
  removeItem() { throw new Error('no se puede borrar'); }
}
const usa = a => { globalThis.localStorage = a; return a; };
const CLAVE_LEGACY = 'boqueron-circuito-v1';

// 1. Vacío y lectura/escritura básica.
{
  usa(new AlmacenFalso());
  ok(records.lee('xpulse', 'romelia') === null, 'vacío es null');
  ok(records.todos().length === 0, 'todos vacío');
  const r1 = { t: 272180, fecha: '2026-12-30T10:00:00.000Z', vmax: 38, vmed: 25.8, golpes: 2, mitad: 134000, sombra: null };
  ok(records.guarda('xpulse', 'romelia', r1) === true, 'primer récord');
  const lee = records.lee('xpulse', 'romelia');
  ok(lee && lee.t === 272180 && lee.fecha === r1.fecha && lee.vmax === 38 && lee.vmed === 25.8, 'lee campos');
  ok(lee.vuelta === null, 'sin vuelta guardada es null');
  ok(lee.golpes === 2 && lee.mitad === 134000 && lee.sombra === null, 'lee resto');
  // peor o igual no es récord
  ok(records.guarda('xpulse', 'romelia', { ...r1, t: 272181 }) === false, 'peor no guarda');
  ok(records.lee('xpulse', 'romelia').t === 272180, 'conserva mejor');
  ok(records.guarda('xpulse', 'romelia', { ...r1, t: 272180 }) === false, 'empate no guarda');
  // mejor sí
  ok(records.guarda('xpulse', 'romelia', { ...r1, t: 250000 }) === true, 'mejor guarda');
  ok(records.lee('xpulse', 'romelia').t === 250000, 'actualiza mejor');
  // combinaciones independientes
  ok(records.lee('e36', 'romelia') === null && records.lee('xpulse', 'tambo') === null, 'claves por combinación');
  ok(records.guarda('xpulse', 'tambo', { ...r1, t: 300000 }) === true, 'otra combinación');
  ok(records.todos().length === 2, 'todos lista las dos');
  ok(records.todos().every(x => x.veh && x.tramo && x.t > 0), 'todos con veh y tramo');
  // borrar
  records.guarda('e36', 'subida', { ...r1, t: 210000, vuelta: 2 });
  ok(records.borra('xpulse', 'romelia') === true, 'borra existente');
  ok(records.lee('xpulse', 'romelia') === null, 'borrado');
  ok(records.borra('xpulse', 'romelia') === false, 'borrar de nuevo');
  ok(records.lee('xpulse', 'tambo').t === 300000, 'borrar no toca otras');
  ok(records.lee('e36', 'subida').t === 210000, 'borrar no toca las demás combinaciones');
  ok(records.todos().length === 2 && !records.todos().some(x => x.veh === 'xpulse' && x.tramo === 'romelia'), 'todos ya no lista la borrada');
}

// 2. JSON dañado y datos incompletos.
{
  const a = usa(new AlmacenFalso());
  a.setItem('boqueron-record-v1:xpulse:romelia', '{roto');
  ok(records.lee('xpulse', 'romelia') === null, 'JSON dañado = null');
  records.guarda('xpulse', 'tambo', { t: 100000 });
  a.setItem('boqueron-record-v1:e36:romelia', '{"t":"x"}');
  ok(records.lee('e36', 'romelia') === null, 't inválido = null');
  const todos = records.todos();
  ok(todos.length === 1 && todos[0].tramo === 'tambo', 'todos salta dañados');
  // sobrescribir un dañado sí funciona
  ok(records.guarda('xpulse', 'romelia', { t: 111000 }) === true, 'guarda sobre dañado');
  ok(records.lee('xpulse', 'romelia').t === 111000, 'nuevo valor');
  // guarda inválido
  ok(records.guarda('xpulse', 'romelia', {}) === false && records.guarda('xpulse', 'romelia', { t: 0 }) === false, 'datos inválidos');
}

// 3. Almacenamiento bloqueado: no rompe y guarda devuelve true si mejora.
{
  usa(new AlmacenBloqueado());
  ok(records.lee('xpulse', 'romelia') === null, 'bloqueado lee null');
  ok(records.guarda('xpulse', 'romelia', { t: 123000 }) === true, 'bloqueado es récord');
  ok(records.borra('xpulse', 'romelia') === false, 'bloqueado borra false');
  ok(Array.isArray(records.todos()) && records.todos().length === 0, 'bloqueado todos []');
  // Lectura bien pero borrado prohibido: false y el récord sigue intacto.
  const sinBorrar = usa(new AlmacenSinBorrado());
  ok(records.guarda('xpulse', 'subida', { t: 150000, vuelta: 2 }) === true, 'guarda antes de fallar');
  ok(records.borra('xpulse', 'subida') === false, 'falla de borrado devuelve false');
  ok(sinBorrar.getItem('boqueron-record-v1:xpulse:subida') != null, 'la clave sigue ahí');
  ok(records.lee('xpulse', 'subida').t === 150000, 'el récord sigue legible');
  // getter localStorage que lanza
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new Error('SecurityError'); } });
  ok(records.lee('xpulse', 'romelia') === null, 'getter lanza lee null');
  ok(records.guarda('xpulse', 'romelia', { t: 100000 }) === true, 'getter lanza guarda true');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, writable: true, value: new AlmacenFalso() });
}

// 4. Almacenamiento lleno: guarda sin sombra si con sombra no cabe.
{
  const r = { t: 260000, vmax: 38, vmed: 26, golpes: 0, mitad: 130000, sombra: 'x'.repeat(6000) };
  const a = usa(new AlmacenFalso(2500));
  ok(records.guarda('xpulse', 'romelia', r) === true, 'récord con llenado');
  const lee = records.lee('xpulse', 'romelia');
  ok(lee && lee.t === 260000 && lee.sombra === null, 'guardado sin sombra');
  ok(a.getItem('boqueron-record-v1:xpulse:romelia').length < 2500, 'cabe sin sombra');
  // si ni sin sombra cabe, no lanza y sigue siendo récord
  const b = usa(new AlmacenFalso(50));
  ok(records.guarda('e36', 'romelia', { t: 200000, sombra: 'y'.repeat(500) }) === true, 'récord aunque no quepa');
  ok(records.lee('e36', 'romelia') === null, 'nada guardado');
  ok(![...b.m.keys()].some(k => k.startsWith('boqueron-record-')), 'sin restos de récord');
}

// 5. Migración de boqueron-circuito-v1 una sola vez, sin borrar la clave vieja.
{
  const a = usa(new AlmacenFalso());
  a.setItem(CLAVE_LEGACY, '272.18');
  const lee = records.lee('xpulse', 'romelia');
  ok(lee && lee.t === 272180 && lee.sombra === null, 'migra segundos a ms');
  ok(lee.vuelta === null, 'migrado sin vuelta');
  ok(a.getItem(CLAVE_LEGACY) === '272.18', 'no borra la clave vieja');
  ok(records.lee('e36', 'romelia') === null, 'solo migra a xpulse/romelia');
  // si se borra el récord migrado, no vuelve a migrar (fue una sola vez)
  ok(records.borra('xpulse', 'romelia') === true, 'borra migrado');
  ok(records.lee('xpulse', 'romelia') === null, 'no remigra');
  ok(a.getItem('boqueron-migracion-v1') === '1', 'marca de migración puesta');
  ok(a.getItem(CLAVE_LEGACY) === '272.18', 'legacy intacta');
  ok(records.todos().length === 0, 'todos vacío tras borrar migrado');
  // aunque se recorra otra vez el almacén, no hay rastro del récord migrado
  for (let i = 0; i < 3; i++) records.lee('xpulse', 'romelia');
  ok(a.getItem('boqueron-record-v1:xpulse:romelia') === null, 'sigue sin existir tras leer');
  // la migración no deja el récord creado si no cabe la marca (si no, reaparecería al borrarlo)
  const justo = new AlmacenFalso(140); // el récord (133) cabe, la marca (22 más) no
  usa(justo);
  justo.setItem(CLAVE_LEGACY, '272.18');
  ok(records.lee('xpulse', 'romelia') === null, 'sin espacio para la marca no migra');
  ok(justo.getItem('boqueron-record-v1:xpulse:romelia') === null, 'no queda récord a medias');
  ok(justo.getItem(CLAVE_LEGACY) === '272.18', 'legacy sigue intacta tras intento fallido');
  // JSON dañado en legacy no rompe ni migra
  const b = usa(new AlmacenFalso());
  b.setItem(CLAVE_LEGACY, 'no-es-numero');
  ok(records.lee('xpulse', 'romelia') === null, 'legacy dañada');
  // no pisa un récord existente mejor
  const c = usa(new AlmacenFalso());
  c.setItem(CLAVE_LEGACY, '500');
  records.guarda('xpulse', 'romelia', { t: 100000 });
  ok(records.lee('xpulse', 'romelia').t === 100000, 'migración no pisa mejor');
}

// 6. Sombra: ida y vuelta con error < 0,1 m y tamaño < 60 KB por 6 minutos.
{
  const n = 6 * 60 * 10; // 3600 muestras = 6 minutos a 10 Hz
  const muestras = [];
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1);
    muestras.push([
      Math.min(7032, u * 7032),
      4.1 * Math.sin(i * 0.07) - 0.5,
      Math.max(-0.7, Math.min(0.7, 0.5 * Math.sin(i * 0.013))),
      Math.max(-1.2, Math.min(1.2, 0.9 * Math.sin(i * 0.031))),
      Math.max(-1, Math.min(1, Math.cos(i * 0.05))),
      Math.max(0, 35 * (0.5 + 0.5 * Math.sin(i * 0.02))),
    ]);
  }
  const texto = records.codificaSombra(muestras);
  ok(typeof texto === 'string' && texto.length > 100, 'codifica texto');
  ok(texto.length < 60000, `tamaño ${texto.length} < 60000`);
  const vuelta = records.decodificaSombra(texto);
  ok(vuelta.length === n, 'mismo número de muestras');
  let maxS = 0, maxD = 0, maxPos = 0, maxOtra = 0;
  for (let i = 0; i < n; i++) {
    const a = muestras[i], b = vuelta[i];
    const ds = Math.abs(a[0] - b[0]), dd = Math.abs(a[1] - b[1]);
    maxS = Math.max(maxS, ds); maxD = Math.max(maxD, dd);
    maxPos = Math.max(maxPos, Math.hypot(ds, dd));
    for (let c = 2; c < 6; c++) maxOtra = Math.max(maxOtra, Math.abs(a[c] - b[c]));
  }
  ok(maxPos < 0.1, `error de posición ${maxPos} < 0,1 m`);
  ok(maxS < 0.1 && maxD < 0.1, 'error por canal < 0,1 m');
  ok(maxOtra < 0.01, `error otras magnitudes ${maxOtra}`);
  // una sola muestra y valores fuera de rango (se saturan sin romper)
  const una = records.codificaSombra([[99999, -999, 9, -9, 9, 999]]);
  const duna = records.decodificaSombra(una);
  ok(duna.length === 1 && Math.abs(duna[0][0] - Math.round(LARGO * 10) / 10) < 1e-9 && duna[0][1] === -8 && duna[0][5] === 120, 'saturación');
  ok(records.decodificaSombra('').length === 0, 'vacío');
  ok(records.decodificaSombra('@@@').length === 0, 'base64 dañado');
  ok(records.decodificaSombra(records.codificaSombra([])).length === 0, 'cero muestras');
  // guardar y leer la sombra a través de records
  usa(new AlmacenFalso());
  ok(records.guarda('xpulse', 'romelia', { t: 360000, sombra: texto }) === true, 'guarda con sombra');
  ok(records.lee('xpulse', 'romelia').sombra === texto, 'sombra íntegra en storage');
}

// 7. Número de vuelta del récord: ida y vuelta, récord viejo y valores inválidos.
{
  const a = usa(new AlmacenFalso());
  ok(records.guarda('xpulse', 'subida', { t: 333350, vuelta: 3 }) === true, 'guarda vuelta');
  const rec = records.lee('xpulse', 'subida');
  ok(rec && rec.vuelta === 3 && rec.t === 333350, 'lee vuelta entera');
  ok(JSON.parse(a.getItem('boqueron-record-v1:xpulse:subida')).vuelta === 3, 'persiste vuelta en JSON');
  ok(records.todos().find(x => x.veh === 'xpulse' && x.tramo === 'subida').vuelta === 3, 'todos trae vuelta');
  ok(records.guarda('xpulse', 'subida', { t: 320000, vuelta: 1 }) === true, 'guarda vuelta 1');
  ok(records.lee('xpulse', 'subida').vuelta === 1, 'ida y vuelta vuelta 1');

  // Récord viejo sin el campo: se lee y no se inventa número.
  a.setItem('boqueron-record-v1:e36:romelia', JSON.stringify({ t: 280000, fecha: '2026-12-30T10:00:00.000Z', vmax: 38 }));
  const viejo = records.lee('e36', 'romelia');
  ok(viejo && viejo.t === 280000 && viejo.vuelta === null, 'récord viejo sin vuelta = null');
  ok(a.getItem('boqueron-record-v1:e36:romelia') === JSON.stringify({ t: 280000, fecha: '2026-12-30T10:00:00.000Z', vmax: 38 }), 'no toca el JSON viejo');

  // Valores inválidos se guardan como null, sin rechazar el récord.
  for (const [i, v] of [0, -1, 'x', 2.5].entries()) {
    const tramo = 'invalido' + i;
    ok(records.guarda('xpulse', tramo, { t: 200000, vuelta: v }) === true, `guarda con vuelta inválida ${v}`);
    ok(records.lee('xpulse', tramo).vuelta === null, `vuelta inválida ${v} = null`);
  }

  // Texto único de la vuelta.
  ok(records.textoVuelta(1) === 'vuelta 1, desde parado', 'texto vuelta 1');
  ok(records.textoVuelta(2) === 'vuelta 2, lanzada', 'texto vuelta 2');
  ok(records.textoVuelta(3) === 'vuelta 3, lanzada', 'texto vuelta 3');
  for (const v of [null, undefined, 0, -1, 'x', 2.5]) {
    ok(records.textoVuelta(v) === '', `texto vacío para ${v}`);
  }
}

console.log(`records.mjs: ${pasos} comprobaciones OK`);
