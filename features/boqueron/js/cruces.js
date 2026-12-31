// Motor de cruces: calzadas, islas, pintura, marcas y empalmes declarados en tramos/cruces/.
import * as THREE from 'three';
import { PISTA as P } from '../datos/pista.js';
import { CRUCES } from '../tramos/cruces/index.js';

const OX = P.centro[0], OY = P.centro[1];
const LARGO = P.x.length * P.paso, A = 4.7;
const mod = (n, m) => ((n % m) + m) % m;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = t => t * t * (3 - 2 * t);
const DEG = Math.PI / 180;

// --- consultas para bordes, pintura y vegetación
export const ABERTURAS = CRUCES.flatMap(c => (c.aberturas || []).map(([a, b, l]) => [a, b, l || 1]));
export const SIN_LINEAS = CRUCES.flatMap(c => c.sinLineas || []);
const enRango = (s, a, b) => b < a ? s >= a || s <= b : s >= a && s <= b;
export const apagadoCruce = s => { const v = mod(s, LARGO); return SIN_LINEAS.some(([a, b]) => enRango(v, a, b)); };
export const abiertoPorCruce = (s, lado) => { const v = mod(s, LARGO); return ABERTURAS.some(([a, b, l]) => l === (lado || 1) && enRango(v, a, b)); };
export const recorteRamal = nombre => { let r = 0; for (const c of CRUCES) r = Math.max(r, c.recortarRamales?.[nombre] || 0); return r; };

const cajas = new WeakMap();
function enPoligono(poli, X, Y) {
  let q = cajas.get(poli); if (!q) { q = [Infinity, -Infinity, Infinity, -Infinity]; for (const [x, y] of poli) { q[0] = Math.min(q[0], x); q[1] = Math.max(q[1], x); q[2] = Math.min(q[2], y); q[3] = Math.max(q[3], y); } cajas.set(poli, q); }
  if (X < q[0] || X > q[1] || Y < q[2] || Y > q[3]) return false;
  let c = false;
  for (let i = 0, j = poli.length - 1; i < poli.length; j = i++) {
    const [xi, yi] = poli[i], [xj, yj] = poli[j];
    if ((yi > Y) !== (yj > Y) && X < (xj - xi) * (Y - yi) / (yj - yi) + xi) c = !c;
  }
  return c;
}
function distPoligono(poli, X, Y) {
  let m = Infinity;
  for (let i = 0, j = poli.length - 1; i < poli.length; j = i++) {
    const ax = poli[j][0], ay = poli[j][1], bx = poli[i][0], by = poli[i][1];
    const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
    const t = l2 ? clamp(((X - ax) * dx + (Y - ay) * dy) / l2, 0, 1) : 0;
    const ex = X - (ax + dx * t), ey = Y - (ay + dy * t), d2 = ex * ex + ey * ey;
    if (d2 < m) m = d2;
  }
  return Math.sqrt(m);
}
const CONTORNOS = CRUCES.filter(c => c.contorno && c.contorno.length >= 3);
/** true si el punto en mundo (x,z) cae dentro del contorno de algún cruce. */
export const dentroContorno = (x, z) => { const X = x + OX, Y = -z + OY; return CONTORNOS.some(c => enPoligono(c.contorno, X, Y)); };
/** true si el punto en mundo (x,z) cae en una isla de pasto. */
export const enIslaPasto = (x, z) => {
  const X = x + OX, Y = -z + OY;
  return CRUCES.some(c => (c.islas || []).some(i => i.tipo === 'pasto' && i.borde?.length >= 3 && enPoligono(i.borde, X, Y)));
};

// --- altura única del cruce: pista exacta sobre la calzada, transición suave fuera
export function crearAlturaCruce({ via, suelo }) {
  const N = P.x.length, PASO = P.paso;
  const cx = new Float64Array(N), cz = new Float64Array(N);
  for (let i = 0; i < N; i++) { cx[i] = P.x[i] - OX; cz[i] = -(P.y[i] - OY); }
  const BS = 16, cubos = new Map();
  for (let i = 0; i < N; i++) { const k = Math.floor(cx[i] / BS) * 100003 + Math.floor(cz[i] / BS); let b = cubos.get(k); if (!b) cubos.set(k, b = []); b.push(i); }
  const circCerca = (x, z) => {
    const bi = Math.floor(x / BS), bj = Math.floor(z / BS);
    let best = -1, bd = 1e30;
    for (let di = -2; di <= 2; di++) for (let dj = -2; dj <= 2; dj++) {
      const arr = cubos.get((bi + di) * 100003 + bj + dj); if (!arr) continue;
      for (const i of arr) { const dx = cx[i] - x, dz = cz[i] - z, d2 = dx * dx + dz * dz; if (d2 < bd) { bd = d2; best = i; } }
    }
    return best < 0 ? null : { i: best, dist2: bd };
  };
  const circDato = (x, z) => {
    const c = circCerca(x, z); if (!c) return null;
    let s = c.i * PASO, v, d = 0;
    for (let k = 0; k < 3; k++) { v = via(s); const dx = x - v.x, dz = z - v.z; d = -dx * Math.sin(v.r) - dz * Math.cos(v.r); s += dx * Math.cos(v.r) - dz * Math.sin(v.r); }
    v = via(s);
    return { y: v.y - d * v.b, v, d, dist: Math.sqrt(c.dist2) };
  };
  const rams = P.ramales.map((q, iR) => {
    const X = q.x.map(v => v - OX), Z = q.y.map(v => -(v - OY)), Y = q.z.map(v => v - P.z0 - .035 - iR * .006);
    let xmin = 1e30, xmax = -1e30, zmin = 1e30, zmax = -1e30;
    for (let i = 0; i < X.length; i++) { xmin = Math.min(xmin, X[i]); xmax = Math.max(xmax, X[i]); zmin = Math.min(zmin, Z[i]); zmax = Math.max(zmax, Z[i]); }
    return { iR, X, Z, Y, xmin, xmax, zmin, zmax };
  });
  const ramalCerca = (x, z) => {
    let best = null;
    for (const r of rams) {
      if (x < r.xmin - 30 || x > r.xmax + 30 || z < r.zmin - 30 || z > r.zmax + 30) continue;
      for (let i = 0; i < r.X.length - 1; i++) {
        const ax = r.X[i], az = r.Z[i], vx = r.X[i + 1] - ax, vz = r.Z[i + 1] - az, l2 = vx * vx + vz * vz;
        const t = l2 ? clamp(((x - ax) * vx + (z - az) * vz) / l2, 0, 1) : 0;
        const ex = x - (ax + vx * t), ez = z - (az + vz * t), d2 = ex * ex + ez * ez;
        if (!best || d2 < best.d2) best = { d2, y: mix(r.Y[i], r.Y[i + 1], t), iR: r.iR };
      }
    }
    return best;
  };
  const altura = function(x, z) { return altura.info(x, z).y; };
  altura.info = function(x, z) {
    const c = circDato(x, z);
    if (c && Math.abs(c.d) <= A) return { y: c.y, d: Math.abs(c.d) };
    let target = suelo(x, z);
    const rm = ramalCerca(x, z);
    if (rm) {
      const dr = Math.sqrt(rm.d2), wR = smooth(clamp(1 - (dr - 12) / 18, 0, 1));
      if (wR > 0) {
        let yR = rm.y;
        if (c) {
          const q = smooth(clamp((c.dist - 5.2) / 12, 0, 1));
          const yC = c.v.y - clamp(c.d, -5.2, 5.2) * c.v.b - .05 - rm.iR * .006;
          yR = mix(yC, rm.y, q);
        }
        target = mix(target, yR + .03, wR);
      }
    }
    if (!c) return { y: target, d: Infinity };
    const t = smooth(clamp((Math.abs(c.d) - A) / 10, 0, 1));
    return { y: mix(c.y, target, t), d: Math.abs(c.d) };
  };
  return altura;
}

/** Ajusta la rejilla TD dentro de cada contorno y en 10 m hacia afuera, antes de armar el terreno; el peso máximo entre contornos es conmutativo. */
export function ajustarTerrenoCruces(TD, T, altura, margen = .21, trans = 10, contornos = CONTORNOS) {
  if (!contornos.length) return;
  const unidades = 20, pesos = new Map();
  for (const c of contornos) {
    const poli = c.contorno;
    let minX = 1e30, maxX = -1e30, minY = 1e30, maxY = -1e30;
    for (const [X, Y] of poli) { minX = Math.min(minX, X); maxX = Math.max(maxX, X); minY = Math.min(minY, Y); maxY = Math.max(maxY, Y); }
    const i0 = Math.max(0, Math.floor((minX - trans - T.x0) / T.paso)), i1 = Math.min(T.nx - 1, Math.ceil((maxX + trans - T.x0) / T.paso));
    const j0 = Math.max(0, Math.floor((minY - trans - T.y0) / T.paso)), j1 = Math.min(T.ny - 1, Math.ceil((maxY + trans - T.y0) / T.paso));
    for (let j = j0; j <= j1; j++) {
      const Y = T.y0 + j * T.paso;
      for (let i = i0; i <= i1; i++) {
        const X = T.x0 + i * T.paso;
        let w = 1;
        if (!enPoligono(poli, X, Y)) { const ds = distPoligono(poli, X, Y); if (ds >= trans) continue; w = smooth(1 - ds / trans); }
        if (w <= 0) continue;
        const k = j * T.nx + i, prev = pesos.get(k);
        if (prev === undefined || w > prev) pesos.set(k, w);
      }
    }
  }
  // Se aplica una sola vez desde el TD original; el peso máximo es conmutativo entre contornos.
  for (const [k, w] of pesos) {
    const i = k % T.nx, j = (k - i) / T.nx;
    const X = T.x0 + i * T.paso, Y = T.y0 + j * T.paso, x = X - OX, z = -(Y - OY);
    const objetivo = (altura(x, z) - margen) * unidades;
    TD[k] = Math.round(mix(TD[k], objetivo, w));
  }
}

// --- geometría auxiliar
const COLOR = (hex, r = 1) => { const c = new THREE.Color(hex); return [c.r * r, c.g * r, c.b * r]; };
const COL = {
  blanca: COLOR(0xe5e2d6), amarilla: COLOR(0xe5ae20), fondo: COLOR(0x987718),
  concreto: COLOR(0xbdb7aa), amarilloConcreto: COLOR(0xd9a829), pasto: COLOR(0x5c6e35)
};
// Alturas relativas a altura(x,z): asfalto de calzada 2.8 cm y relleno 3.2 cm bajo el circuito.
const ASF_CALZADA = -.028, ASF_RELLENO = -.032;
// Pintura: sobre el circuito +1.2..1.6 cm; fuera -1.2..-1.7 cm (1-2 cm sobre el asfalto visible).
const PINT_FONDO = { a: .012, b: -.017 }, PINT_LINEA = { a: .014, b: -.014 }, PINT_MARCA = { a: .016, b: -.012 }, TRANS_PINT = .4;
const limpia = pts => {
  const o = [];
  for (const p of pts) { const q = o[o.length - 1]; if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-5) o.push([p[0], p[1]]); }
  if (o.length > 2 && Math.hypot(o[0][0] - o[o.length - 1][0], o[0][1] - o[o.length - 1][1]) < 1e-5) o.pop();
  return o;
};
const areaFirmada = pts => { let a = 0; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) a += pts[j][0] * pts[i][1] - pts[i][0] * pts[j][1]; return a / 2; };
const triangulos = poli => THREE.ShapeUtils.triangulateShape(poli.map(p => new THREE.Vector2(p[0], p[1])), []);

function normalesMap(pts, cerrado = false) {
  const n = pts.length, seg = [];
  const m = cerrado ? n : n - 1;
  for (let i = 0; i < m; i++) { const a = pts[i], b = pts[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; seg.push([-dy / l, dx / l]); }
  const out = [];
  for (let i = 0; i < n; i++) {
    let a, b;
    if (cerrado) { a = seg[(i - 1 + n) % n]; b = seg[i]; }
    else if (i === 0) { a = b = seg[0]; }
    else if (i === n - 1) { a = b = seg[seg.length - 1]; }
    else { a = seg[i - 1]; b = seg[i]; }
    let nx = a[0] + b[0], ny = a[1] + b[1]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
    const k = Math.min(2.5, 1 / Math.max(.35, nx * a[0] + ny * a[1]));
    out.push([nx, ny, k]);
  }
  return out;
}
function muestreaLinea(pts, paso = 2, cerrado = false) {
  const src = limpia(pts); if (src.length < 2) return [];
  const out = []; let s = 0;
  const n = src.length, m = cerrado ? n : n - 1;
  for (let i = 0; i < m; i++) {
    const a = src[i], b = src[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.ceil(l / paso));
    for (let j = 0; j < k; j++) {
      const t = j / k, X = mix(a[0], b[0], t), Y = mix(a[1], b[1], t);
      if (out.length) { const q = out[out.length - 1]; s += Math.hypot(X - q.X, Y - q.Y); }
      out.push({ X, Y, s });
    }
  }
  if (!cerrado) { const b = src[n - 1], q = out[out.length - 1]; s += Math.hypot(b[0] - q.X, b[1] - q.Y); out.push({ X: b[0], Y: b[1], s }); }
  return out;
}
function catmull(puntos, ancho, paso = 2) {
  const n = puntos.length; if (n < 2) return [];
  const G = i => puntos[clamp(i, 0, n - 1)], W = i => Array.isArray(ancho) ? ancho[clamp(i, 0, n - 1)] : ancho;
  const out = []; let s = 0, prev = null;
  for (let i = 0; i < n - 1; i++) {
    const p0 = G(i - 1), p1 = G(i), p2 = G(i + 1), p3 = G(i + 2);
    const segLen = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]), m = Math.max(1, Math.ceil(segLen / paso));
    for (let k = 0; k < m + (i === n - 2 ? 1 : 0); k++) {
      const t = k / m, t2 = t * t, t3 = t2 * t;
      const X = .5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
      const Y = .5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
      if (prev) s += Math.hypot(X - prev[0], Y - prev[1]);
      out.push({ X, Y, s, w: mix(W(i), W(i + 1), t) });
      prev = [X, Y];
    }
  }
  return out;
}
function normalesMuestras(m) {
  const n = m.length, out = [];
  for (let i = 0; i < n; i++) {
    const a = m[Math.max(0, i - 1)], b = m[Math.min(n - 1, i + 1)], dx = b.X - a.X, dy = b.Y - a.Y, l = Math.hypot(dx, dy) || 1;
    out.push([-dy / l, dx / l]);
  }
  return out;
}

function crearLote(mat, color = true, orden = 0) { return { mat, pos: [], uv: [], col: color ? [] : null, orden }; }
function pushTri(lote, a, b, c, ua, ub, uc, color) {
  lote.pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  lote.uv.push(ua[0], ua[1], ub[0], ub[1], uc[0], uc[1]);
  if (lote.col) {
    if (Array.isArray(color?.[0])) for (const v of color) lote.col.push(v[0], v[1], v[2]);
    else for (let i = 0; i < 3; i++) { const v = color || COL.blanca; lote.col.push(v[0], v[1], v[2]); }
  }
}

function crearDibujante(altura, colorTerreno) {
  const infoPunto = (x, z) => altura.info ? altura.info(x, z) : { y: altura(x, z), d: Infinity };
  const offPintura = (d, off) => {
    if (!off || typeof off !== 'object') return off;
    if (d <= A) return off.a;
    return mix(off.a, off.b, smooth(clamp((d - A) / TRANS_PINT, 0, 1)));
  };
  const punto = (X, Y, yOff, u, v) => {
    const x = X - OX, z = -(Y - OY), inf = infoPunto(x, z);
    const y = inf.y + offPintura(inf.d, yOff);
    return [[x, y, z], [u ?? x, v ?? z]];
  };
  const triConUV = (lote, P1, P2, P3, yOff, uv1, uv2, uv3, color) => {
    const a = (P2[0] - P1[0]) * (P3[1] - P1[1]) - (P2[1] - P1[1]) * (P3[0] - P1[0]);
    if (Math.abs(a) < 1e-7) return;
    if (a < 0) { [P2, P3] = [P3, P2]; [uv2, uv3] = [uv3, uv2]; }
    const [wa, ua] = punto(P1[0], P1[1], yOff, uv1[0], uv1[1]), [wb, ub] = punto(P2[0], P2[1], yOff, uv2[0], uv2[1]), [wc, uc] = punto(P3[0], P3[1], yOff, uv3[0], uv3[1]);
    pushTri(lote, wa, wb, wc, ua, ub, uc, color);
  };
  const triMap = (lote, P1, P2, P3, yOff, color, maxEdge = 0, prof = 0) => {
    const a = Math.abs((P2[0] - P1[0]) * (P3[1] - P1[1]) - (P2[1] - P1[1]) * (P3[0] - P1[0]));
    if (a < 1e-7) return;
    if (maxEdge && prof < 6) {
      const l1 = Math.hypot(P1[0] - P2[0], P1[1] - P2[1]), l2 = Math.hypot(P2[0] - P3[0], P2[1] - P3[1]), l3 = Math.hypot(P3[0] - P1[0], P3[1] - P1[1]);
      if (Math.max(l1, l2, l3) > maxEdge) {
        const M12 = [(P1[0] + P2[0]) / 2, (P1[1] + P2[1]) / 2], M23 = [(P2[0] + P3[0]) / 2, (P2[1] + P3[1]) / 2], M31 = [(P3[0] + P1[0]) / 2, (P3[1] + P1[1]) / 2];
        triMap(lote, P1, M12, M31, yOff, color, maxEdge, prof + 1); triMap(lote, M12, P2, M23, yOff, color, maxEdge, prof + 1);
        triMap(lote, M31, M23, P3, yOff, color, maxEdge, prof + 1); triMap(lote, M12, M23, M31, yOff, color, maxEdge, prof + 1); return;
      }
    }
    if (a < 0) [P2, P3] = [P3, P2];
    const [wa, ua] = punto(P1[0], P1[1], yOff), [wb, ub] = punto(P2[0], P2[1], yOff), [wc, uc] = punto(P3[0], P3[1], yOff);
    pushTri(lote, wa, wb, wc, ua, ub, uc, color);
  };
  const poligono = (lote, poly, yOff, color, maxEdge = 2) => {
    const pts = limpia(poly); if (pts.length < 3) return;
    const idx = triangulos(pts);
    for (const [a, b, c] of idx) triMap(lote, pts[a], pts[b], pts[c], yOff, color, maxEdge);
  };
  const cTmp = new THREE.Color();
  const triPasto = (lote, P1, P2, P3, yOff, maxEdge = 0, prof = 0) => {
    const s = (P2[0] - P1[0]) * (P3[1] - P1[1]) - (P2[1] - P1[1]) * (P3[0] - P1[0]);
    if (Math.abs(s) < 1e-7) return;
    if (maxEdge && prof < 6) {
      const l1 = Math.hypot(P1[0] - P2[0], P1[1] - P2[1]), l2 = Math.hypot(P2[0] - P3[0], P2[1] - P3[1]), l3 = Math.hypot(P3[0] - P1[0], P3[1] - P1[1]);
      if (Math.max(l1, l2, l3) > maxEdge) {
        const M12 = [(P1[0] + P2[0]) / 2, (P1[1] + P2[1]) / 2], M23 = [(P2[0] + P3[0]) / 2, (P2[1] + P3[1]) / 2], M31 = [(P3[0] + P1[0]) / 2, (P3[1] + P1[1]) / 2];
        triPasto(lote, P1, M12, M31, yOff, maxEdge, prof + 1); triPasto(lote, M12, P2, M23, yOff, maxEdge, prof + 1);
        triPasto(lote, M31, M23, P3, yOff, maxEdge, prof + 1); triPasto(lote, M12, M23, M31, yOff, maxEdge, prof + 1); return;
      }
    }
    if (s < 0) [P2, P3] = [P3, P2];
    const vs = [P1, P2, P3].map(P => {
      const [w] = punto(P[0], P[1], yOff);
      colorTerreno(w[0], w[1], w[2], .2, cTmp);
      return { w, uv: [w[0] / 9, w[2] / 9], c: [cTmp.r, cTmp.g, cTmp.b] };
    });
    pushTri(lote, vs[0].w, vs[1].w, vs[2].w, vs[0].uv, vs[1].uv, vs[2].uv, vs.map(v => v.c));
  };
  const poligonoPasto = (lote, poly, yOff, maxEdge = 2) => {
    const pts = limpia(poly); if (pts.length < 3) return;
    const idx = triangulos(pts);
    for (const [a, b, c] of idx) triPasto(lote, pts[a], pts[b], pts[c], yOff, maxEdge);
  };
  const tira = (lote, pts, ancho, yOff, color, { cerrado = false, maxEdge = 0 } = {}) => {
    const ps = limpia(pts); if (ps.length < 2) return;
    const ns = normalesMap(ps, cerrado), m = ps.length, h = ancho / 2, n = cerrado ? m : m - 1;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % m, a = ns[i], b = ns[j];
      const ai = [ps[i][0] + a[0] * h * a[2], ps[i][1] + a[1] * h * a[2]], bi = [ps[i][0] - a[0] * h * a[2], ps[i][1] - a[1] * h * a[2]];
      const aj = [ps[j][0] + b[0] * h * b[2], ps[j][1] + b[1] * h * b[2]], bj = [ps[j][0] - b[0] * h * b[2], ps[j][1] - b[1] * h * b[2]];
      triMap(lote, ai, aj, bj, yOff, color, maxEdge); triMap(lote, ai, bj, bi, yOff, color, maxEdge);
    }
  };
  const tiraDesp = (lote, ps, o0, o1, yOff, color, { cerrado = false } = {}) => {
    const ns = normalesMap(ps, cerrado), m = ps.length, n = cerrado ? m : m - 1;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % m, a = ns[i], b = ns[j];
      const o0i = Array.isArray(o0) ? o0[i] : o0, o1i = Array.isArray(o1) ? o1[i] : o1;
      const o0j = Array.isArray(o0) ? o0[j] : o0, o1j = Array.isArray(o1) ? o1[j] : o1;
      const p0i = [ps[i][0] + a[0] * o0i * a[2], ps[i][1] + a[1] * o0i * a[2]], p1i = [ps[i][0] + a[0] * o1i * a[2], ps[i][1] + a[1] * o1i * a[2]];
      const p0j = [ps[j][0] + b[0] * o0j * b[2], ps[j][1] + b[1] * o0j * b[2]], p1j = [ps[j][0] + b[0] * o1j * b[2], ps[j][1] + b[1] * o1j * b[2]];
      triMap(lote, p0i, p0j, p1j, yOff, color); triMap(lote, p0i, p1j, p1i, yOff, color);
    }
  };
  const cara3D = (lote, a, b, c, d, color) => {
    const uv = [[0, 0], [0, 0], [0, 0], [0, 0]];
    pushTri(lote, a, b, c, uv[0], uv[1], uv[2], color); pushTri(lote, a, c, d, uv[0], uv[2], uv[3], color);
  };
  return { punto, triMap, triConUV, poligono, poligonoPasto, tira, tiraDesp, cara3D };
}

function intervalos(ranges, trazo, vacio) {
  const out = [];
  for (const [a, b] of ranges) {
    if (trazo <= 0) { out.push([a, b]); continue; }
    const per = trazo + vacio;
    for (let s = Math.floor(a / per) * per; s < b; s += per) { const p = Math.max(a, s), q = Math.min(b, s + trazo); if (q - p > .01) out.push([p, q]); }
  }
  return out.sort((a, b) => a[0] - b[0]);
}
function tramoLinea(pts, a, b) {
  const out = [];
  if (a <= pts[0].s) out.push([pts[0].X, pts[0].Y]);
  for (let i = 0; i < pts.length - 1; i++) {
    const p = pts[i], q = pts[i + 1];
    if (q.s < a || p.s > b) continue;
    if (p.s < a && q.s > a) { const t = (a - p.s) / (q.s - p.s); out.push([mix(p.X, q.X, t), mix(p.Y, q.Y, t)]); }
    if (p.s >= a && p.s <= b) out.push([p.X, p.Y]);
    if (p.s < b && q.s > b) { const t = (b - p.s) / (q.s - p.s); out.push([mix(p.X, q.X, t), mix(p.Y, q.Y, t)]); }
  }
  const ult = pts[pts.length - 1];
  if (b >= ult.s) {
    const q = out[out.length - 1];
    if (!q || Math.hypot(ult.X - q[0], ult.Y - q[1]) > 1e-9) out.push([ult.X, ult.Y]);
  }
  return out;
}

function dibujarCruce(cr, G, ctx) {
  const { altura, materialMarca, color: colorTerreno } = ctx;
  const dib = crearDibujante(altura, colorTerreno);
  const lCalzada = crearLote(ctx.matAsfCalzada, false), lRelleno = crearLote(ctx.matAsfRelleno, false);
  const lFondo = crearLote(ctx.matFondo, true, 1), lPint = crearLote(ctx.matPint, true, 2), lSol = crearLote(ctx.matSol);
  const lPasto = crearLote(ctx.matT);
  const lMarcas = new Map();
  const lotes = [lCalzada, lRelleno, lFondo, lPint, lSol, lPasto];
  const densaPoligono = (pts, paso = 2) => {
    const out = []; const n = pts.length;
    for (let i = 0; i < n; i++) {
      const a = pts[i], b = pts[(i + 1) % n], k = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / paso));
      for (let j = 0; j < k; j++) out.push([mix(a[0], b[0], j / k), mix(a[1], b[1], j / k)]);
    }
    return out;
  };

  // calzadas: cintas suavizadas con Catmull-Rom y bordes pintados
  (cr.calzadas || []).forEach(cal => {
    const ms = catmull(cal.puntos, cal.ancho ?? 9.4, 2); if (ms.length < 2) return;
    const ns = normalesMuestras(ms), total = ms[ms.length - 1].s;
    const maxW = Math.max(...ms.map(m => m.w)), cols = Math.max(1, Math.ceil(maxW / 2));
    const fila = ms.map((m, i) => {
      const [nx, ny] = ns[i], pts = [];
      for (let c = 0; c <= cols; c++) { const t = c / cols * 2 - 1, off = t * m.w / 2; pts.push([m.X + nx * off, m.Y + ny * off]); }
      return pts;
    });
    for (let i = 0; i < ms.length - 1; i++) for (let c = 0; c < cols; c++) {
      const a = fila[i][c], b = fila[i][c + 1], d = fila[i + 1][c], e = fila[i + 1][c + 1];
      const u = (f, r) => [1 - f / cols, ms[r].s / 12];
      dib.triConUV(lCalzada, a, d, e, ASF_CALZADA, u(c, i), u(c, i + 1), u(c + 1, i + 1));
      dib.triConUV(lCalzada, a, e, b, ASF_CALZADA, u(c, i), u(c + 1, i + 1), u(c + 1, i));
    }
    const rangos = Array.isArray(cal.lineas) ? cal.lineas.map(([a, b]) => [clamp(a, 0, total), clamp(b, 0, total)]).filter(q => q[1] - q[0] > .01) : [[0, total]];
    if (!rangos.length) return;
    const pintaLinea = (offFn, estilo, color, ancho, trazo = 3.5, vacio = 7.5) => {
      if (estilo === 'nada') return;
      const pts = ms.map((m, i) => { const off = offFn(m), [nx, ny] = ns[i]; return { X: m.X + nx * off, Y: m.Y + ny * off, s: m.s }; });
      const ints = estilo === 'discontinua' ? intervalos(rangos, trazo, vacio) : rangos;
      for (const [a, b] of ints) { const tp = tramoLinea(pts, a, b); if (tp.length >= 2) dib.tira(lPint, tp, ancho, PINT_LINEA, color); }
    };
    const col = c => c === 'amarilla' ? COL.amarilla : COL.blanca;
    const bordeOff = (sgn, m) => sgn * Math.min(3.75, m.w / 2 - .35);
    if (cal.izq && cal.izq !== 'nada') pintaLinea(m => bordeOff(1, m), cal.izq, col(cal.izq), .15);
    if (cal.der && cal.der !== 'nada') pintaLinea(m => bordeOff(-1, m), cal.der, col(cal.der), .15);
    if (cal.centro === 'discontinua') pintaLinea(() => 0, 'discontinua', COL.blanca, .15);
    else if (cal.centro === 'blanca' || cal.centro === 'amarilla') pintaLinea(() => 0, 'continua', col(cal.centro), .15);
    else if (cal.centro === 'dobleAmarilla') { pintaLinea(() => .12, 'continua', COL.amarilla, .12); pintaLinea(() => -.12, 'continua', COL.amarilla, .12); }
  });

  // asfalto de relleno
  for (const poly of cr.asfalto || []) dib.poligono(lRelleno, poly, ASF_RELLENO, null, 2);

  // líneas sueltas
  for (const l of cr.lineas || []) {
    const ms = l.suave ? catmull(l.puntos, 0, 1) : muestreaLinea(l.puntos, 2); if (ms.length < 2) continue;
    const color = l.color === 'amarilla' ? COL.amarilla : COL.blanca, total = ms[ms.length - 1].s;
    const ints = l.tipo === 'discontinua' ? intervalos([[0, total]], l.trazo ?? 1, l.vacio ?? 1) : [[0, total]];
    for (const [a, b] of ints) { const tp = tramoLinea(ms, a, b); if (tp.length >= 2) dib.tira(lPint, tp, l.ancho ?? .15, PINT_LINEA, color); }
  }

  // islas
  for (const isla of cr.islas || []) {
    const base = limpia(isla.borde || []); if (base.length < 3) continue;
    const pts = isla.suave ? limpia(catmull([...base, base[0]], 0, 1).map(m => [m.X, m.Y])) : base;
    if (pts.length < 3) continue;
    const area = areaFirmada(pts), signo = area >= 0 ? 1 : -1;
    const densa = densaPoligono(pts, 2);
    if (isla.tipo === 'pasto') {
      dib.poligonoPasto(lPasto, pts, .118, 2);
      dib.tiraDesp(lSol, densa, 0, signo * .15, .16, COL.concreto, { cerrado: true });
      for (let i = 0; i < densa.length; i++) {
        const j = (i + 1) % densa.length;
        const a = dib.punto(densa[i][0], densa[i][1], .16)[0], b = dib.punto(densa[j][0], densa[j][1], .16)[0];
        const c = dib.punto(densa[j][0], densa[j][1], -.035)[0], d = dib.punto(densa[i][0], densa[i][1], -.035)[0];
        dib.cara3D(lSol, a, b, c, d, COL.concreto);
      }
    } else {
      const color = isla.color === 'blanca' ? COL.blanca : COL.amarilla, franja = isla.franja ?? .6, paso = isla.paso ?? 2.2, ang = (isla.angulo ?? 45) * DEG;
      const nx = -Math.sin(ang), ny = Math.cos(ang);
      if (isla.fondo) dib.poligono(lFondo, pts, PINT_FONDO, COL.fondo, 2);
      const tris = triangulos(pts);
      let cmin = 1e30, cmax = -1e30; for (const p of pts) { const c = p[0] * nx + p[1] * ny; cmin = Math.min(cmin, c); cmax = Math.max(cmax, c); }
      const k0 = Math.floor((cmin - paso) / paso), k1 = Math.ceil((cmax + paso) / paso);
      for (let k = k0; k <= k1; k++) {
        const lo = k * paso - franja / 2, hi = k * paso + franja / 2;
        for (const [ia, ib, ic] of tris) {
          let poly = [[pts[ia][0], pts[ia][1]], [pts[ib][0], pts[ib][1]], [pts[ic][0], pts[ic][1]]];
          poly = recortaCorte(poly, nx, ny, hi, 1); poly = recortaCorte(poly, nx, ny, lo, -1);
          if (poly.length < 3) continue;
          for (let i = 1; i < poly.length - 1; i++) dib.triMap(lPint, poly[0], poly[i], poly[i + 1], PINT_LINEA, color, 2);
        }
      }
      // contorno de 15 cm por dentro
      dib.tiraDesp(lPint, densa, 0, signo * .15, PINT_LINEA, color, { cerrado: true });
    }
  }

  // bordillos sueltos
  for (const b of cr.bordillos || []) {
    const ms = muestreaLinea(b.puntos, 2); if (ms.length < 2) continue;
    const pts = ms.map(m => [m.X, m.Y]), ns = normalesMap(pts), color = b.tipo === 'bordilloAmarillo' ? COL.amarilloConcreto : COL.concreto;
    const w = .2, top = .17;
    dib.tiraDesp(lSol, pts, w / 2, -w / 2, top, color);
    for (let i = 0; i < pts.length - 1; i++) for (const lado of [1, -1]) {
      const a = [pts[i][0] + ns[i][0] * lado * w / 2 * ns[i][2], pts[i][1] + ns[i][1] * lado * w / 2 * ns[i][2]];
      const b = [pts[i + 1][0] + ns[i + 1][0] * lado * w / 2 * ns[i + 1][2], pts[i + 1][1] + ns[i + 1][1] * lado * w / 2 * ns[i + 1][2]];
      const ta = dib.punto(a[0], a[1], top)[0], tb = dib.punto(b[0], b[1], top)[0];
      const ba = dib.punto(a[0], a[1], -.035)[0], bb = dib.punto(b[0], b[1], -.035)[0];
      dib.cara3D(lSol, ta, tb, bb, ba, color);
    }
  }

  // marcas de piso (reutilizan materialMarca de detalles.js)
  for (const mk of cr.marcas || []) {
    if (!materialMarca) continue;
    const mat = materialMarca(mk.tipo, mk.texto || '', mk.color || '');
    let bu = lMarcas.get(mat); if (!bu) { bu = crearLote(mat, false, 3); lMarcas.set(mat, bu); lotes.push(bu); }
    const r = (mk.rumbo ?? 0) * DEG, dirx = Math.sin(r), diry = Math.cos(r), lx = -Math.cos(r), ly = Math.sin(r);
    const L = mk.largo ?? (mk.tipo === 'texto' ? 4.8 : 4.5), W = mk.ancho ?? (mk.tipo === 'texto' ? 1.35 : 1.6);
    const nt = Math.max(1, Math.ceil(L / 2)), nu = Math.max(1, Math.ceil(W / 2));
    const V = [];
    for (let i = 0; i <= nt; i++) { const t = i / nt, along = -L / 2 + t * L, row = [];
      for (let j = 0; j <= nu; j++) { const u = j / nu, lat = W / 2 - u * W;
        const X = mk.en[0] + dirx * along + lx * lat, Y = mk.en[1] + diry * along + ly * lat;
        const [p] = dib.punto(X, Y, PINT_MARCA, u, t); row.push({ p, uv: [u, t], map: [X, Y] });
      } V.push(row);
    }
    for (let i = 0; i < nt; i++) for (let j = 0; j < nu; j++) {
      const a = V[i][j], b = V[i][j + 1], c = V[i + 1][j + 1], d = V[i + 1][j];
      const s1 = (b.map[0] - a.map[0]) * (c.map[1] - a.map[1]) - (b.map[1] - a.map[1]) * (c.map[0] - a.map[0]);
      if (s1 > 0) { pushTri(bu, a.p, b.p, c.p, a.uv, b.uv, c.uv); pushTri(bu, a.p, c.p, d.p, a.uv, c.uv, d.uv); }
      else { pushTri(bu, a.p, c.p, b.p, a.uv, c.uv, b.uv); pushTri(bu, a.p, d.p, c.p, a.uv, d.uv, c.uv); }
    }
  }

  for (const lote of lotes) {
    if (!lote.pos.length) continue;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(lote.pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(lote.uv, 2));
    if (lote.col) g.setAttribute('color', new THREE.Float32BufferAttribute(lote.col, 3));
    g.computeVertexNormals(); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, lote.mat); m.receiveShadow = true; m.renderOrder = lote.orden; G.add(m);
  }
}

function recortaCorte(poly, nx, ny, c, signo) {
  const out = [], n = poly.length;
  for (let i = 0; i < n; i++) {
    const a = poly[i], b = poly[(i + 1) % n], da = (a[0] * nx + a[1] * ny - c) * signo, db = (b[0] * nx + b[1] * ny - c) * signo;
    const ina = da <= 1e-9, inb = db <= 1e-9;
    if (ina) out.push(a);
    if (ina !== inb) { const t = da / (da - db); out.push([mix(a[0], b[0], t), mix(a[1], b[1], t)]); }
  }
  return out;
}

export function crearCruces(G, { altura, std, lienzo, tAsf, materialMarca, matT, color }) {
  if (!CRUCES.length) return;
  const texCal = tAsf.clone(); texCal.repeat.set(1, 1); texCal.needsUpdate = true;
  const matAsfCalzada = std(0xffffff, { map: texCal, roughness: .93 });
  // Mismo tono y grano del circuito, sin huellas longitudinales ni parches repetidos.
  let semilla = 0x1a5f3c21;
  const rnd = () => { semilla = semilla + 0x6D2B79F5 | 0; let t = Math.imul(semilla ^ semilla >>> 15, 1 | semilla); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const texRelleno = lienzo(512, 512, (g, w, h) => {
    g.fillStyle = 'rgb(103,104,103)'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 24000; i++) { const q = (rnd() - .5) * .12; g.fillStyle = q > 0 ? `rgba(255,255,255,${q})` : `rgba(0,0,0,${-q})`; g.fillRect(rnd() * w, rnd() * h, .35 + rnd() * .8, .35 + rnd() * .8); }
  });
  texRelleno.repeat.set(1 / 9.4, 1 / 12);
  const matAsfRelleno = std(0xffffff, { map: texRelleno, roughness: .93 });
  const matPint = std(0xffffff, { vertexColors: true, roughness: .86, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  const matFondo = matPint.clone();
  matFondo.depthWrite = false; matFondo.polygonOffset = true; matFondo.polygonOffsetFactor = -1; matFondo.polygonOffsetUnits = -1;
  const matSol = std(0xffffff, { vertexColors: true, roughness: .94 });
  const ctx = { altura, tAsf, materialMarca, matAsfCalzada, matAsfRelleno, matPint, matFondo, matSol, matT, color };
  for (const cr of CRUCES) dibujarCruce(cr, G, ctx);
}
