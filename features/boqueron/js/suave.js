// Superficies de subdivisión (Catmull-Clark): una jaula de pocos puntos sale como carrocería lisa de alta densidad.
// La jaula se arma por secciones transversales y cada cara lleva una etiqueta (pintura, vidrio, negro...).
import * as THREE from 'three';

const clave = (a, b) => a < b ? a + '_' + b : b + '_' + a;

/** Subdivide una vez. m = { v: [[x,y,z]], c: [[a,b,c,d]], t: [etiqueta], f: Map('a_b' -> filo) }. Un filo de 2 aguanta dos niveles vivo. */
function subdivide(m) {
  const V = m.v, nv = V.length, v = [], c = [], t = [], f = new Map();
  const centros = m.c.map(q => { const p = [0, 0, 0]; for (const i of q) for (let k = 0; k < 3; k++) p[k] += V[i][k] / q.length; return p; });
  const aristas = new Map(), porV = Array.from({ length: nv }, () => ({ c: [], a: [] }));
  m.c.forEach((q, i) => q.forEach((a, j) => {
    const b = q[(j + 1) % q.length], k = clave(a, b); let e = aristas.get(k);
    if (!e) { e = { a, b, c: [], k }; aristas.set(k, e); porV[a].a.push(e); porV[b].a.push(e); }
    e.c.push(i); porV[a].c.push(i);
  }));
  const filo = e => e.c.length < 2 ? 9 : m.f.get(e.k) || 0;
  for (let i = 0; i < nv; i++) {
    const p = V[i], o = porV[i], n = o.c.length, vivos = o.a.filter(e => filo(e) > 0);
    if (!n) { v.push(p.slice()); continue; }
    const r = [0, 0, 0];
    if (vivos.length > 2) r.splice(0, 3, ...p);
    else if (vivos.length === 2) { const [x, y] = vivos.map(e => V[e.a === i ? e.b : e.a]), w = Math.min(1, (filo(vivos[0]) + filo(vivos[1])) / 2); for (let k = 0; k < 3; k++) r[k] = (x[k] + y[k] + 6 * p[k]) / 8; if (w < 1) { const s = lisa(i); for (let k = 0; k < 3; k++) r[k] = r[k] * w + s[k] * (1 - w); } }
    else r.splice(0, 3, ...lisa(i));
    v.push(r);
  }
  function lisa(i) { const p = V[i], o = porV[i], n = o.c.length, r = [0, 0, 0]; for (let k = 0; k < 3; k++) { let F = 0, R = 0; for (const q of o.c) F += centros[q][k] / n; for (const e of o.a) R += (V[e.a][k] + V[e.b][k]) / 2 / o.a.length; r[k] = (F + 2 * R + (n - 3) * p[k]) / n; } return r; }
  const base = v.length; for (const p of centros) v.push(p);
  for (const e of aristas.values()) {
    const s = filo(e), a = V[e.a], b = V[e.b], p = [0, 0, 0], w = Math.min(1, s);
    for (let k = 0; k < 3; k++) { const med = (a[k] + b[k]) / 2; p[k] = e.c.length < 2 ? med : med * w + (1 - w) * (a[k] + b[k] + centros[e.c[0]][k] + centros[e.c[1]][k]) / 4; }
    e.i = v.length; v.push(p); if (s > 1 && e.c.length > 1) { f.set(clave(e.a, e.i), s - 1); f.set(clave(e.b, e.i), s - 1); }
  }
  m.c.forEach((q, i) => q.forEach((a, j) => { c.push([a, aristas.get(clave(a, q[(j + 1) % q.length])).i, base + i, aristas.get(clave(q[(j + q.length - 1) % q.length], a)).i]); t.push(m.t[i]); }));
  return { v, c, t, f };
}

/**
 * Subdivide y devuelve { etiqueta: BufferGeometry } sin índices, con normales suaves salvo donde el ángulo pasa de `angulo` grados.
 * Las normales se calculan con toda la malla, así pintura y vidrio se unen sin costura.
 */
export function suaviza(m, niveles = 2, angulo = 38) {
  m = { v: m.v, c: m.c, t: m.t, f: m.f || new Map() };
  for (let i = 0; i < niveles; i++) m = subdivide(m);
  const nc = m.c.map(q => { const [a, b, c, d = c] = q.map(i => m.v[i]), x = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], y = [d[0] - b[0], d[1] - b[1], d[2] - b[2]]; if (q.length < 4) { for (let k = 0; k < 3; k++) { x[k] = b[k] - a[k]; y[k] = c[k] - a[k]; } } return [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]; });
  const un = nc.map(n => { const l = Math.hypot(...n) || 1; return n.map(k => k / l); }), porV = m.v.map(() => []), lim = Math.cos(angulo * Math.PI / 180), sal = {};
  m.c.forEach((q, i) => { for (const a of q) porV[a].push(i); });
  m.c.forEach((q, i) => {
    if (m.t[i] === null) return; const s = sal[m.t[i]] ??= { p: [], n: [] }, N = q.map(a => { const r = [0, 0, 0]; for (const j of porV[a]) if (un[i][0] * un[j][0] + un[i][1] * un[j][1] + un[i][2] * un[j][2] > lim) for (let k = 0; k < 3; k++) r[k] += nc[j][k]; const l = Math.hypot(...r) || 1; return r.map(k => k / l); });
    for (const k of q.length > 3 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2]) { s.p.push(...m.v[q[k]]); s.n.push(...N[k]); }
  });
  const o = {}; for (const k in sal) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(sal[k].p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(sal[k].n, 3)); o[k] = g; }
  return o;
}

/**
 * Sonda rápida contra geometrías sin índices: lanza rayos paralelos a un eje. toca(eje, desde, u, v): eje 0|1|2, desde +1 o -1 (de qué lado viene),
 * u y v son las otras dos coordenadas en orden x, y, z. Devuelve { p, n } (Vector3) del primer punto que toca, o null.
 */
export function crearSondaDe(geos, C = .06) {
  const T = [], malla = [new Map(), new Map(), new Map()]; for (const g of geos) { const p = g.attributes.position.array; for (let i = 0; i < p.length; i += 9) T.push(p.subarray(i, i + 9)); }
  T.forEach((t, i) => { for (let e = 0; e < 3; e++) { const a = e === 0 ? 1 : 0, b = e === 2 ? 1 : 2, mi = k => Math.floor(Math.min(t[k], t[k + 3], t[k + 6]) / C), ma = k => Math.floor(Math.max(t[k], t[k + 3], t[k + 6]) / C); for (let x = mi(a); x <= ma(a); x++) for (let y = mi(b); y <= ma(b); y++) { const k = x * 4099 + y; let l = malla[e].get(k); if (!l) malla[e].set(k, l = []); l.push(i); } } });
  return function toca(e, desde, u, v) {
    const a = e === 0 ? 1 : 0, b = e === 2 ? 1 : 2; let m = null, best = -Infinity; for (const i of malla[e].get(Math.floor(u / C) * 4099 + Math.floor(v / C)) || []) {
      const t = T[i], x0 = t[a], y0 = t[b], x1 = t[a + 3] - x0, y1 = t[b + 3] - y0, x2 = t[a + 6] - x0, y2 = t[b + 6] - y0, D = x1 * y2 - x2 * y1; if (Math.abs(D) < 1e-12) continue;
      const w1 = ((u - x0) * y2 - x2 * (v - y0)) / D, w2 = (x1 * (v - y0) - (u - x0) * y1) / D; if (w1 < -1e-6 || w2 < -1e-6 || w1 + w2 > 1 + 1e-6) continue;
      const q = t[e] + w1 * (t[e + 3] - t[e]) + w2 * (t[e + 6] - t[e]); if (q * desde > best) { best = q * desde; m = [i, q]; }
    }
    if (!m) return null; const p = new THREE.Vector3(), t = T[m[0]]; p.setComponent(e, m[1]); p.setComponent(a, u); p.setComponent(b, v);
    const n = new THREE.Vector3(t[3] - t[0], t[4] - t[1], t[5] - t[2]).cross(new THREE.Vector3(t[6] - t[0], t[7] - t[1], t[8] - t[2])).normalize(); if (n.getComponent(e) * desde < 0) n.negate(); return { p, n };
  };
}

/**
 * Jaula por secciones. secciones: [{ z, p: [[x, y], ...] }] de adelante (z menor) hacia atrás, todas con el mismo número de puntos.
 * p recorre la mitad derecha (x >= 0) desde el centro de abajo hasta el centro de arriba; un tercer valor corre ese punto en z.
 * etiqueta(i, j): etiqueta de la cara entre las secciones i, i+1 y los puntos j, j+1; null deja un hueco.
 * filos: [[tipo, k, filo, desde, hasta]]: tipo 'largo' = línea del punto k a lo largo; 'aro' = la sección k. desde/hasta limitan el otro índice.
 * tapas: 'pintura' cierra adelante y atrás con esa etiqueta (o { delante, atras }, cada una etiqueta o función del punto j).
 */
export function jaula(secciones, { etiqueta = () => 'pintura', filos = [], tapas = null } = {}) {
  const n = secciones[0].p.length, v = [], c = [], t = [], f = new Map(), id = [];
  for (const s of secciones) {
    const d = [], z = []; s.p.forEach(([x, y, dz = 0], j) => { d[j] = v.length; v.push([x, y, s.z + dz]); if (x < 1e-6) z[j] = d[j]; else { z[j] = v.length; v.push([-x, y, s.z + dz]); } }); id.push([d, z]);
  }
  for (let i = 0; i < secciones.length - 1; i++) for (let j = 0; j < n - 1; j++) {
    const e = etiqueta(i, j); if (e === undefined) continue;
    const [d0, z0] = id[i], [d1, z1] = id[i + 1];
    c.push([d0[j], d0[j + 1], d1[j + 1], d1[j]]); t.push(e); c.push([z0[j], z1[j], z1[j + 1], z0[j + 1]]); t.push(e);
  }
  if (tapas) for (const [i, e] of [[0, tapas.delante ?? tapas], [secciones.length - 1, tapas.atras ?? tapas]]) {
    const [d, z] = id[i]; for (let j = 0; j < n - 1; j++) { const q = [d[j], z[j], z[j + 1], d[j + 1]].filter((a, k, l) => l.indexOf(a) === k); if (q.length < 3) continue; c.push(i ? q.reverse() : q); t.push(typeof e === 'function' ? e(j) : typeof e === 'string' ? e : 'pintura'); }
  }
  for (const [tipo, k, s, a = 0, b = 1e9] of filos) {
    if (tipo === 'largo') for (let i = Math.max(0, a); i < Math.min(secciones.length - 1, b); i++) for (const l of [0, 1]) f.set(clave(id[i][l][k], id[i + 1][l][k]), s);
    else for (let j = Math.max(0, a); j < Math.min(n - 1, b); j++) for (const l of [0, 1]) f.set(clave(id[k][l][j], id[k][l][j + 1]), s);
  }
  return { v, c, t, f };
}

/** Jaula de un tubo o cápsula por anillos: anillos [{ c:[x,y,z], rx, ry, giro }] sobre el eje dado ('x'|'y'|'z'), con `lados` puntos. Sirve para músculos, cascos y tanques. */
export function jaulaAnillos(anillos, lados = 8, eje = 'y', etiqueta = () => 'pintura') {
  const v = [], c = [], t = [];
  for (const a of anillos) for (let i = 0; i < lados; i++) { const q = i / lados * Math.PI * 2 + (a.giro || 0), u = Math.cos(q) * a.rx, w = Math.sin(q) * (a.ry ?? a.rx), [x, y, z] = a.c; v.push(eje === 'y' ? [x + u, y, z - w] : eje === 'z' ? [x + u, y + w, z] : [x, y + u, z + w]); }
  for (let i = 0; i < anillos.length - 1; i++) for (let j = 0; j < lados; j++) { const k = (j + 1) % lados; c.push([i * lados + j, i * lados + k, (i + 1) * lados + k, (i + 1) * lados + j]); t.push(etiqueta(i, j)); }
  const tapa = (i, r) => { const q = Array.from({ length: lados }, (_, j) => i * lados + j); c.push(r ? q.reverse() : q); t.push(etiqueta(i, 0)); };
  tapa(0, true); tapa(anillos.length - 1, false); return { v, c, t, f: new Map() };
}
