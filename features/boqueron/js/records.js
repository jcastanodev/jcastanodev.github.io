// Récords de vuelta por (vehículo, inicio) y codificación compacta de la sombra.
// Sin three ni DOM para poder probarlo con node.
import { LARGO } from './vueltas.js';

const VERSION = 'v1';
const PREFIJO = `boqueron-record-${VERSION}:`;
const LEGACY = 'boqueron-circuito-v1';
const MARCA_MIGRACION = 'boqueron-migracion-v1';

function almacen() {
  try { return globalThis.localStorage || null; } catch { return null; }
}
const clave = (veh, tramo) => `${PREFIJO}${encodeURIComponent(veh)}:${encodeURIComponent(tramo)}`;

function pon(alm, k, texto) {
  try { alm.setItem(k, texto); return true; } catch { return false; }
}

function normaliza(o) {
  if (!o || typeof o !== 'object' || !Number.isFinite(o.t) || o.t <= 0) return null;
  return {
    t: Math.round(o.t),
    fecha: typeof o.fecha === 'string' ? o.fecha : null,
    vmax: Number.isFinite(o.vmax) ? o.vmax : 0,
    vmed: Number.isFinite(o.vmed) ? o.vmed : 0,
    golpes: Number.isFinite(o.golpes) ? o.golpes : 0,
    mitad: Number.isFinite(o.mitad) ? o.mitad : 0,
    sombra: typeof o.sombra === 'string' && o.sombra ? o.sombra : null,
    vuelta: Number.isInteger(o.vuelta) && o.vuelta >= 1 ? o.vuelta : null,
  };
}

/** Texto de la vuelta en que se logró el récord; vacío si no se sabe. */
export function textoVuelta(vuelta) {
  if (!Number.isInteger(vuelta) || vuelta < 1) return '';
  return vuelta === 1 ? 'vuelta 1, desde parado' : `vuelta ${vuelta}, lanzada`;
}

/** Migra el tiempo suelto de la versión anterior una sola vez, sin borrar la clave vieja. */
function migra() {
  const alm = almacen();
  if (!alm) return;
  try {
    if (alm.getItem(MARCA_MIGRACION)) return;
    const viejo = alm.getItem(LEGACY);
    if (viejo != null && viejo !== '') {
      const seg = Number(viejo);
      if (Number.isFinite(seg) && seg > 0) {
        const k = clave('xpulse', 'romelia');
        if (alm.getItem(k) == null) {
          const rec = {
            t: Math.round(seg * 1000), fecha: new Date().toISOString(),
            vmax: 0, vmed: 0, golpes: 0, mitad: 0, sombra: null,
          };
          if (!pon(alm, k, JSON.stringify(rec))) return; // sin espacio: se reintentará
          // Sin la marca, borrar el récord migrado lo haría reaparecer: se deshace si no cabe.
          if (!pon(alm, MARCA_MIGRACION, '1')) {
            try { alm.removeItem(k); } catch { /* nada más que hacer */ }
            return;
          }
          return;
        }
      }
    }
    pon(alm, MARCA_MIGRACION, '1');
  } catch { /* almacenamiento bloqueado o dañado */ }
}

/** Mejor vuelta guardada para (veh, tramo), o null. */
export function lee(veh, tramo) {
  migra();
  const alm = almacen();
  if (!alm) return null;
  try {
    const texto = alm.getItem(clave(veh, tramo));
    if (texto == null) return null;
    return normaliza(JSON.parse(texto));
  } catch { return null; }
}

/** Guarda `datos` si mejora el tiempo. Devuelve true si es récord. */
export function guarda(veh, tramo, datos) {
  migra();
  const nuevo = normaliza(datos);
  if (!nuevo) return false;
  nuevo.fecha = typeof datos.fecha === 'string' ? datos.fecha : new Date().toISOString();
  const previo = lee(veh, tramo);
  if (previo && previo.t <= nuevo.t) return false;
  const alm = almacen();
  if (alm) {
    const k = clave(veh, tramo);
    if (!pon(alm, k, JSON.stringify(nuevo)) && nuevo.sombra) {
      // almacenamiento lleno: el tiempo cabe sin la sombra
      nuevo.sombra = null;
      pon(alm, k, JSON.stringify(nuevo));
    }
  }
  return true;
}

/** Todos los récords guardados: [{ veh, tramo, ...datos }]. */
export function todos() {
  migra();
  const alm = almacen(), salida = [];
  if (!alm) return salida;
  try {
    for (let i = 0; i < alm.length; i++) {
      try {
        const k = alm.key(i);
        if (!k || !k.startsWith(PREFIJO)) continue;
        const resto = k.slice(PREFIJO.length), corte = resto.indexOf(':');
        if (corte < 0) continue;
        const veh = decodeURIComponent(resto.slice(0, corte));
        const tramo = decodeURIComponent(resto.slice(corte + 1));
        const texto = alm.getItem(k);
        if (texto == null) continue;
        const rec = normaliza(JSON.parse(texto));
        if (rec) salida.push({ veh, tramo, ...rec });
      } catch { /* una entrada dañada no tapa las demás */ }
    }
  } catch { /* recorrido bloqueado */ }
  return salida.sort((a, b) => (a.veh + '|' + a.tramo).localeCompare(b.veh + '|' + b.tramo));
}

/** Borra el récord de (veh, tramo). Devuelve true si existía. */
export function borra(veh, tramo) {
  migra();
  const alm = almacen();
  if (!alm) return false;
  try {
    const k = clave(veh, tramo), habia = alm.getItem(k) != null;
    alm.removeItem(k);
    // Si venía de la migración, la marca evita que la clave vieja lo vuelva a crear.
    if (habia) pon(alm, MARCA_MIGRACION, '1');
    return habia;
  } catch { return false; }
}

// ---- sombra: muestras [s, d, a, inc, giro, v] cuantizadas y empaquetadas en bits
const CANALES = [
  { min: 0, max: LARGO, paso: 0.1, bits: 17 },   // s relativo a la meta
  { min: -8, max: 8, paso: 0.01, bits: 12 },     // d
  { min: -1, max: 1, paso: 0.001, bits: 11 },    // a (rad)
  { min: -1.5, max: 1.5, paso: 0.001, bits: 12 },// inclinación (rad)
  { min: -1, max: 1, paso: 0.001, bits: 11 },    // giro
  { min: 0, max: 120, paso: 0.01, bits: 14 },    // v (m/s)
];
const BITS_MUESTRA = CANALES.reduce((a, c) => a + c.bits, 0);

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const INV = new Int16Array(128).fill(-1);
for (let i = 0; i < B64.length; i++) INV[B64.charCodeAt(i)] = i;

function aBase64(u8) {
  let s = '';
  for (let i = 0; i < u8.length; i += 3) {
    const a = u8[i], b = i + 1 < u8.length ? u8[i + 1] : 0, c = i + 2 < u8.length ? u8[i + 2] : 0;
    const t = (a << 16) | (b << 8) | c;
    s += B64[(t >> 18) & 63] + B64[(t >> 12) & 63]
      + (i + 1 < u8.length ? B64[(t >> 6) & 63] : '=')
      + (i + 2 < u8.length ? B64[t & 63] : '=');
  }
  return s;
}

function deBase64(texto) {
  if (typeof texto !== 'string' || texto.length % 4 !== 0) return null;
  let pad = 0;
  if (texto.endsWith('==')) pad = 2; else if (texto.endsWith('=')) pad = 1;
  const out = new Uint8Array(texto.length / 4 * 3 - pad);
  let j = 0;
  for (let i = 0; i < texto.length; i += 4) {
    const c0 = texto.charCodeAt(i), c1 = texto.charCodeAt(i + 1);
    const c2 = texto.charCodeAt(i + 2), c3 = texto.charCodeAt(i + 3);
    const v0 = c0 < 128 ? INV[c0] : -1, v1 = c1 < 128 ? INV[c1] : -1;
    const v2 = texto[i + 2] === '=' ? 0 : (c2 < 128 ? INV[c2] : -1);
    const v3 = texto[i + 3] === '=' ? 0 : (c3 < 128 ? INV[c3] : -1);
    if (v0 < 0 || v1 < 0 || v2 < 0 || v3 < 0) return null;
    const t = (v0 << 18) | (v1 << 12) | (v2 << 6) | v3;
    if (j < out.length) out[j++] = (t >> 16) & 255;
    if (j < out.length) out[j++] = (t >> 8) & 255;
    if (j < out.length) out[j++] = t & 255;
  }
  return out;
}

/**
 * Comprime las muestras a base64. Cada muestra es [s, d, a, inc, giro, v];
 * el primer arreglo de 4 bytes guarda cuántas muestras hay.
 */
export function codificaSombra(muestras) {
  const n = muestras ? muestras.length : 0;
  const bytes = [];
  let actual = 0, usados = 0;
  const escribe = (valor, bits) => {
    for (let i = 0; i < bits; i++) {
      actual |= ((valor >>> i) & 1) << usados;
      if (++usados === 8) { bytes.push(actual); actual = 0; usados = 0; }
    }
  };
  for (let k = 0; k < n; k++) {
    const m = muestras[k];
    for (let c = 0; c < CANALES.length; c++) {
      const q = CANALES[c], tope = Math.round((q.max - q.min) / q.paso);
      const v = Math.max(0, Math.min(tope, Math.round((m[c] - q.min) / q.paso)));
      escribe(v, q.bits);
    }
  }
  if (usados) bytes.push(actual);
  const out = new Uint8Array(4 + bytes.length);
  out[0] = n & 255; out[1] = (n >> 8) & 255; out[2] = (n >> 16) & 255; out[3] = (n >>> 24) & 255;
  for (let i = 0; i < bytes.length; i++) out[4 + i] = bytes[i];
  return aBase64(out);
}

/** Deshace `codificaSombra`. Devuelve [] si el texto está dañado. */
export function decodificaSombra(texto) {
  const out = deBase64(texto);
  if (!out || out.length < 4) return [];
  const n = out[0] | (out[1] << 8) | (out[2] << 16) | (out[3] << 24);
  if (n < 0 || n > 200000) return [];
  const datos = out.subarray(4);
  if (Math.floor(datos.length * 8 / BITS_MUESTRA) < n) return [];
  let pos = 0;
  const lee = bits => {
    let r = 0;
    for (let i = 0; i < bits; i++) {
      const byte = datos[(pos >> 3)];
      if (byte === undefined) return 0;
      r |= ((byte >> (pos & 7)) & 1) << i;
      pos++;
    }
    return r;
  };
  const muestras = new Array(n);
  for (let k = 0; k < n; k++) {
    const m = new Array(CANALES.length);
    for (let c = 0; c < CANALES.length; c++) {
      const q = CANALES[c];
      // los bits pueden cruzar bytes: se leen uno a uno en `lee`
      m[c] = q.min + lee(q.bits) * q.paso;
    }
    muestras[k] = m;
  }
  return muestras;
}
