// Cruce de La Romelia: glorieta, bajada de La Romelia y Avenida Simón Bolívar.
// Ver el formato en ../../README.md. Las piezas se derivan de datos/pista.js
// para que empalmen exactas con el circuito y con los ramales recortados.
import { PISTA as P } from '../../datos/pista.js';

const N = P.x.length, PASO = P.paso, LARGO = N * PASO;
const mod = (n, m) => ((n % m) + m) % m;
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = t => t * t * (3 - 2 * t);
const DEG = Math.PI / 180;

// --- lectores de la pista y ramales
function circ(s) {
  s = mod(s, LARGO);
  const f = s / PASO, i = Math.floor(f) % N, j = (i + 1) % N, t = f - Math.floor(f);
  return [mix(P.x[i], P.x[j], t), mix(P.y[i], P.y[j], t)];
}
const ramal = n => P.ramales.find(r => r.n === n);
const ramArcs = new Map();
function ramArcData(n) {
  if (ramArcs.has(n)) return ramArcs.get(n);
  const r = ramal(n), c = [0];
  for (let i = 1; i < r.x.length; i++) c.push(c[i - 1] + Math.hypot(r.x[i] - r.x[i - 1], r.y[i] - r.y[i - 1]));
  const d = { r, c }; ramArcs.set(n, d); return d;
}
function ramAt(n, s) {
  const { r, c } = ramArcData(n); s = clamp(s, 0, c[c.length - 1]);
  let i = 0; while (i < c.length - 2 && c[i + 1] < s) i++;
  const t = (s - c[i]) / ((c[i + 1] - c[i]) || 1);
  const a = [r.x[i], r.y[i]], b = [r.x[i + 1], r.y[i + 1]];
  return [mix(a[0], b[0], t), mix(a[1], b[1], t), b[0] - a[0], b[1] - a[1]];
}
function ram(n, s) { const q = ramAt(n, s); return [q[0], q[1]]; }
function circNormal(s) {
  const a = circ(s - 1), b = circ(s + 1), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
  return [-dy / l, dx / l];
}
function sd(s, d) { const p = circ(s), n = circNormal(s); return [p[0] + n[0] * d, p[1] + n[1] * d]; }

// --- geometría de polilíneas
function offsetPts(pts, d) {
  const n = pts.length, out = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
    const k = typeof d === 'function' ? d(i, pts[i]) : d;
    out.push([pts[i][0] - dy / l * k, pts[i][1] + dx / l * k]);
  }
  return out;
}
const cum = pts => { const c = [0]; for (let i = 1; i < pts.length; i++) c.push(c[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return c; };
function sliceArc(pts, a, b) {
  const c = cum(pts), total = c[c.length - 1];
  a = clamp(a, 0, total); b = clamp(b, 0, total);
  if (b - a < .02) return [];
  const out = [];
  const at = s => {
    let i = 0; while (i < c.length - 2 && c[i + 1] < s) i++;
    const t = (s - c[i]) / ((c[i + 1] - c[i]) || 1);
    return [mix(pts[i][0], pts[i + 1][0], t), mix(pts[i][1], pts[i + 1][1], t)];
  };
  out.push(at(a));
  for (let i = 0; i < c.length; i++) if (c[i] > a + 1e-6 && c[i] < b - 1e-6) out.push(pts[i]);
  out.push(at(b));
  return out;
}
function catmull(puntos, paso = 2) {
  const n = puntos.length; if (n < 2) return [];
  const G = i => puntos[clamp(i, 0, n - 1)], out = [];
  for (let i = 0; i < n - 1; i++) {
    const p0 = G(i - 1), p1 = G(i), p2 = G(i + 1), p3 = G(i + 2);
    const d0 = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1;
    const d1 = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) || 1;
    const d2 = Math.hypot(p3[0] - p2[0], p3[1] - p2[1]) || 1;
    const k1 = d1 / (d0 + d1), k2 = d1 / (d1 + d2);
    const m1x = (p2[0] - p0[0]) * k1, m1y = (p2[1] - p0[1]) * k1;
    const m2x = (p3[0] - p1[0]) * k2, m2y = (p3[1] - p1[1]) * k2;
    const segLen = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]), m = Math.max(1, Math.ceil(segLen / paso));
    for (let k = 0; k < m + (i === n - 2 ? 1 : 0); k++) {
      const t = k / m, t2 = t * t, t3 = t2 * t;
      const h00 = 2 * t3 - 3 * t2 + 1, h10 = t3 - 2 * t2 + t, h01 = -2 * t3 + 3 * t2, h11 = t3 - t2;
      out.push([
        h00 * p1[0] + h10 * m1x + h01 * p2[0] + h11 * m2x,
        h00 * p1[1] + h10 * m1y + h01 * p2[1] + h11 * m2y
      ]);
    }
  }
  return out;
}
function projectToPath(pts, p) {
  const c = cum(pts); let best = [1e9, 0];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1;
    const t = clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2, 0, 1);
    const q = [a[0] + dx * t, a[1] + dy * t], d = Math.hypot(p[0] - q[0], p[1] - q[1]);
    if (d < best[0]) best = [d, c[i] + Math.hypot(q[0] - a[0], q[1] - a[1])];
  }
  return best[1];
}
function pathAt(pts, s, off) {
  const c = cum(pts), total = c[c.length - 1]; s = clamp(s, 0, total);
  let i = 0; while (i < c.length - 2 && c[i + 1] < s) i++;
  const t = (s - c[i]) / ((c[i + 1] - c[i]) || 1);
  const p = [mix(pts[i][0], pts[i + 1][0], t), mix(pts[i][1], pts[i + 1][1], t)];
  const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 2)];
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
  return [p[0] - dy / l * off, p[1] + dx / l * off];
}

// --- arterias empalmadas con los ramales (se recortan 48 m)
const cW = [];
for (let s = 6850; s <= 6916; s += 8) cW.push(circ(s));
for (let s = 24; s <= 48; s += 8) cW.push(ram('A Dosquebradas', s));
const W = catmull(cW, 2);
const cS = [];
for (let s = 48; s >= 8; s -= 8) cS.push(ram('De Dosquebradas', s));
for (let s = 8; s <= 100; s += 8) cS.push(circ(s));
const S = catmull(cS, 2);

const rg = ramal('Glorieta');
const RG = rg.x.map((x, i) => [x, rg.y[i]]);
const ext0 = [RG[0][0] - (RG[1][0] - RG[0][0]) * 3, RG[0][1] - (RG[1][1] - RG[0][1]) * 3];
const ext1 = [RG.at(-1)[0] + (RG.at(-1)[0] - RG.at(-2)[0]) * 3, RG.at(-1)[1] + (RG.at(-1)[1] - RG.at(-2)[1]) * 3];
const R = catmull([ext0, ...RG, ext1], 2);

// --- islas y polígonos derivados
// Isla A: franja achurada del suroeste entre el carril de la glorieta y la grama.
const A_inner = [[7400.9, 8431.8], [7402.3, 8428.1], [7406, 8419.4], [7410.9, 8411.6], [7419.2, 8403.8], pathAt(S, projectToPath(S, [7427.8, 8398]), 3.9)];
const A_outer = [[7422.5, 8398], sd(7001.9, -4.55), sd(6994.6, -4.55), [7406, 8412], [7401.5, 8420.2], [7398.6, 8426.4]];
const islaA = [...A_inner, ...A_outer];

// Isla C: franja achurada larga al borde este de la bajada.
const C_out = [[6856, 3.95], [6860, 4.15], [6871, 4.93], [6884, 5.43], [6896, 6.08], [6904, 6.88], [6909, 7.95]].map(([s, d]) => sd(s, d));
const C_in = [[6910.5, 4.92], [6904, 4.15], [6895, 3.95], [6885, 3.9], [6872, 3.9], [6863, 3.92], [6856, 3.95]].map(([s, d]) => sd(s, d));
const islaC = [...C_out, ...C_in];

// Isla B: nariz achurada del sureste, sobre el borde exterior del anillo.
const sBtip = projectToPath(S, circ(15));
const Btip = pathAt(S, sBtip, 3.75);
const islaB = [Btip, [7473.5, 8405], [7481.8, 8411.2], [7488.4, 8417.8], [7484.7, 8410.3], [7480.1, 8405.4], [7477.7, 8399.6]];
const expandir = (poly, k = 1.08) => {
  const cx = poly.reduce((a, p) => a + p[0], 0) / poly.length, cy = poly.reduce((a, p) => a + p[1], 0) / poly.length;
  return poly.map(p => [cx + (p[0] - cx) * k, cy + (p[1] - cy) * k]);
};

// Centro de la glorieta: interior de los bordes interiores del arco del circuito y del anillo.
const cDense = [], cDs = [];
for (let s = 6915; s <= 7045; s += 2) { cDense.push(circ(s)); cDs.push(s); }
const cIn = offsetPts(cDense, 5.0), rIn = offsetPts(R, 4.9);
function nearPair(A, a0, a1, B, b0, b1) {
  let best = [1e9];
  for (let i = a0; i < a1; i++) for (let j = b0; j < b1; j++) {
    const d = Math.hypot(A[i][0] - B[j][0], A[i][1] - B[j][1]);
    if (d < best[0]) best = [d, i, j];
  }
  return best;
}
const jNW = nearPair(cIn, 0, Math.min(25, cIn.length), rIn, Math.max(0, rIn.length - 25), rIn.length);
const jSE = nearPair(cIn, Math.max(0, cIn.length - 30), cIn.length, rIn, 0, Math.min(30, rIn.length));
const centro = [];
for (let i = jNW[1]; i <= jSE[1]; i++) centro.push(cIn[i]);
for (let j = jSE[2]; j <= jNW[2]; j++) centro.push(rIn[j]);

// Triángulo de grama del suroeste: entre las dos principales y el arco.
const WL = offsetPts(W, 4.4), WR = offsetPts(W, -4.4);
const SL = offsetPts(S, 4.4), SR = offsetPts(S, -4.4);
const cO = [];
for (let s = 6960; s <= 7025; s += 2) cO.push(sd(s, -4.7));
function segInt(p, q, a, b) {
  const rx = q[0] - p[0], ry = q[1] - p[1], sx = b[0] - a[0], sy = b[1] - a[1], den = rx * sy - ry * sx;
  if (Math.abs(den) < 1e-12) return null;
  const t = ((a[0] - p[0]) * sy - (a[1] - p[1]) * sx) / den, u = ((a[0] - p[0]) * ry - (a[1] - p[1]) * rx) / den;
  if (t < 0 || t > 1 || u < 0 || u > 1) return null;
  return [p[0] + rx * t, p[1] + ry * t, t, u];
}
// Pn: cruce del borde izquierdo de la arteria oeste con el borde exterior de A
let iW_Pn = Math.floor(WL.length * .7), Pn = WL[iW_Pn];
{
  let best = 1e9;
  for (let i = Math.floor(WL.length * .55); i < WL.length - 1; i++) for (let j = 0; j < A_outer.length - 1; j++) {
    const h = segInt(WL[i], WL[i + 1], A_outer[j], A_outer[j + 1]);
    if (!h) continue;
    if (h[2] < best) { best = h[2]; iW_Pn = i; Pn = [h[0], h[1]]; }
  }
}
// Pe: cruce del borde exterior del arco con el borde norte de la avenida
let iC_Pe = 25, iS_Pe = 10, Pe;
{
  let best = 1e9;
  for (let i = 0; i < cO.length - 1; i++) for (let j = 0; j < SL.length - 1; j++) {
    const h = segInt(cO[i], cO[i + 1], SL[j], SL[j + 1]);
    if (!h) continue;
    if (h[2] < best) { best = h[2]; iC_Pe = i; iS_Pe = j; Pe = [h[0], h[1]]; }
  }
  if (!Pe) Pe = cO[iC_Pe];
}
const triangulo = [Pn];
for (const p of [...A_outer].reverse()) if (Math.hypot(p[0] - Pn[0], p[1] - Pn[1]) > .5) triangulo.push(p);
for (let i = 23; i <= iC_Pe; i++) { const p = cO[i], q = triangulo[triangulo.length - 1]; if (Math.hypot(p[0] - q[0], p[1] - q[1]) > .5) triangulo.push(p); }
if (Math.hypot(Pe[0] - triangulo.at(-1)[0], Pe[1] - triangulo.at(-1)[1]) > .3) triangulo.push(Pe);
for (let j = iS_Pe; j >= 0; j -= 2) { const p = SL[j], q = triangulo[triangulo.length - 1]; if (Math.hypot(p[0] - q[0], p[1] - q[1]) > .5) triangulo.push(p); }
if (Math.hypot(SL[0][0] - triangulo.at(-1)[0], SL[0][1] - triangulo.at(-1)[1]) > .3) triangulo.push(SL[0]);
for (let k = WL.length - 1; k >= iW_Pn; k -= 2) { const p = WL[k], q = triangulo[triangulo.length - 1]; if (Math.hypot(p[0] - q[0], p[1] - q[1]) > .5) triangulo.push(p); }

// --- rellenos de asfalto
// Hombro de la isla C, del lado este de la bajada.
const hombroC = [
  [6854, 4.05], [6860, 4.65], [6871, 5.45], [6884, 5.95], [6896, 6.6],
  [6904, 7.4], [6909, 8.4], [6911, 6.5],
  [6911, 3.2], [6904, 3.2], [6896, 3.2], [6884, 3.2], [6871, 3.2], [6862, 3.2], [6855, 3.2]
].map(([s, d]) => sd(s, d));
const rellenoB = expandir(islaB, 1.12);

// Nariz: línea gruesa discontinua desde la punta de C hasta la nariz de la isla central,
// trazada 0.55 m por fuera del sardinel para que quede sobre el asfalto.
const narizPts = [sd(6909, 8.1)];
for (const p of centro.slice(-16)) {
  const dx = p[0] - 7443.5, dy = p[1] - 8442.4, l = Math.hypot(dx, dy) || 1;
  narizPts.push([p[0] + dx / l * .55, p[1] + dy / l * .55]);
}
const nariz = catmull(narizPts, 2);

// --- líneas de pintura
const LINEAS = [];
const pushCont = (pts, ancho = .15, color = 'blanca') => {
  if (pts.length >= 2) LINEAS.push({ puntos: pts.map(p => [+p[0].toFixed(3), +p[1].toFixed(3)]), color, tipo: 'continua', ancho });
};
const pushDash = (pts, { trazo = 3.5, vacio = 7.5, ancho = .15, color = 'blanca', phase = 0 } = {}) => {
  const c = cum(pts), total = c[c.length - 1];
  for (let s = phase; s < total - .03; s += trazo + vacio) {
    const e = Math.min(total, s + trazo); if (e - s < .05) continue;
    const q = sliceArc(pts, s, e); if (q.length >= 2) pushCont(q, ancho, color);
  }
};
const gapEndPhase = (total, trazo, vacio) => mod(total - (trazo + vacio * .5), trazo + vacio);
const sliceIdx = (pts, i0, i1) => pts.slice(Math.max(0, i0), Math.min(pts.length, i1 + 1));
const nearestIdx = (pts, p) => { let b = [1e9, 0]; for (let i = 0; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - p[0], pts[i][1] - p[1]); if (d < b[0]) b = [d, i]; } return b[1]; };

// Arteria oeste (bajada -> A Dosquebradas)
const WLi = offsetPts(W, 3.75), WRi = offsetPts(W, -3.75);
const iWSplit = nearestIdx(W, circ(6938));
pushCont(WLi.slice(0, iWSplit + 1), .15);
pushCont(WRi, .15);
pushDash(WLi.slice(iWSplit), { trazo: 2.4, vacio: 2.0, ancho: .18 });
{
  const c = cum(W);
  pushDash(W, { trazo: 3.5, vacio: 7.5, ancho: .15, phase: gapEndPhase(c[c.length - 1], 3.5, 7.5) });
}

// Arteria sur (De Dosquebradas -> avenida al este)
const SLi = offsetPts(S, 3.75), SRi = offsetPts(S, -3.75);
const iSPj = nearestIdx(SLi, [7443.1, 8401.3]);
const iBtip = nearestIdx(SLi, Btip);
pushCont(SLi.slice(0, iSPj + 1), .15);
pushCont(SRi, .15);
pushDash(SLi.slice(iSPj, iBtip + 1), { trazo: 1.7, vacio: 1.3, ancho: .22 });
pushCont(SLi.slice(iBtip), .15);
{
  const c = cum(S);
  pushDash(S, { trazo: 3.5, vacio: 7.5, ancho: .15, phase: gapEndPhase(c[c.length - 1], 3.5, 7.5) });
}
// Anillo noreste (calzada) a lo largo del ramal Glorieta
const RGcum = cum(RG);
const rOff = d => offsetPts(RG, d);
const ringSlice = (pts, a, b) => {
  const co = cum(pts);
  const mapS = s => {
    s = clamp(s, 0, RGcum[RGcum.length - 1]);
    let i = 0; while (i < RGcum.length - 2 && RGcum[i + 1] < s) i++;
    const t = (s - RGcum[i]) / ((RGcum[i + 1] - RGcum[i]) || 1);
    return mix(co[i], co[i + 1], t);
  };
  return sliceArc(pts, mapS(a), mapS(b));
};
const ringLineas = (d, a, b, opts) => {
  const q = ringSlice(rOff(d), a, b);
  if (opts?.dash) pushDash(q, opts.dash); else pushCont(q, opts?.ancho ?? .15);
};
const sRingA = 10, sRingB = 190;
// borde exterior (derecho) del anillo: se interrumpe donde está la isla B
const bArcs = islaB.map(p => projectToPath(RG, p));
const sB0 = Math.min(...bArcs) - 1.2, sB1 = Math.max(...bArcs) + 1.2;
ringLineas(-3.75, sRingA, sB0, { ancho: .15 });
ringLineas(-3.75, sB1, projectToPath(RG, [7418.8, 8488]), { ancho: .15 });
{
  const c = RGcum, pts = RG;
  const total = sRingB - sRingA;
  const seg = sliceArc(pts, sRingA, projectToPath(RG, [7419, 8483]));
  pushDash(seg, { trazo: 3.5, vacio: 7.5, ancho: .15, phase: 4 });
}
// Nariz blanca discontinua gruesa
pushDash(nariz, { trazo: 2.6, vacio: 1.6, ancho: .38, phase: 0 });

// Dientes blancos en el borde este de la vía a Dosquebradas
for (const ref of [[7395.3, 8421.9], [7389.5, 8408.7]]) {
  const s = projectToPath(W, ref);
  const a = s - .9, b = s + .9;
  pushCont(sliceArc(WLi, a, b), .38);
}

// --- marcas
const MARCA = [];
const proj = (pts, p, off) => { const s = projectToPath(pts, p); return pathAt(pts, s, off); };
const AV = { L: 3.4, W: 1.4 };
const TX = { PARE: { largo: 3.4, ancho: 2.9 }, '30': { largo: 3.0, ancho: 2.5 } };
const texto = (en, rumbo, txt) => MARCA.push({ en: [+en[0].toFixed(2), +en[1].toFixed(2)], rumbo, tipo: 'texto', texto: txt, ...(TX[txt] || {}) });
const flecha = (en, rumbo, tipo = 'flecha') => MARCA.push({ en: [+en[0].toFixed(2), +en[1].toFixed(2)], rumbo, tipo, largo: AV.L, ancho: AV.W });

// textos
texto(sd(6964.5, 2.85), 175, 'PARE');
texto(sd(7007.5, 1.7), 125, '30');
{
  const p3 = pathAt(S, projectToPath(S, [7444.9, 8398]) - 4, 1.9), p4 = pathAt(S, projectToPath(S, [7442.2, 8392.2]) - 4, -1.9);
  texto(p3, 85, '30');
  texto(p4, 85, 'PARE');
}
// flechas de la bajada
flecha(sd(6864, 2.05), 215); flecha(sd(6864, -2.05), 215);
flecha(sd(6921, 2.05), 205); flecha(sd(6921, -2.05), 205);
// flechas del carril de la glorieta
flecha(sd(6970, 2.85), 165); flecha(sd(6985, 2.85), 140);
// flechas de la avenida
{
  flecha(proj(S, [7451.3, 8397.6], 2.0), 80);
  flecha(proj(S, [7450.9, 8393.2], -2.2), 85);
}
// flechas del anillo (norte)
{
  const sTop = 141;
  flecha(pathAt(RG, sTop, 1.9), 265);
  flecha(pathAt(RG, sTop, -1.9), 265);
}

// --- bordillos
const BORDILLOS = [];
const bordo = (pts, tipo = 'bordillo') => { if (pts.length >= 2) BORDILLOS.push({ puntos: pts.map(p => [+p[0].toFixed(3), +p[1].toFixed(3)]), tipo }); };
// Borde exterior oeste de la arteria oeste (sardinel que repone el del circuito/ramal)
{
  const c = cum(W), total = c[c.length - 1];
  const off = i => mix(-4.75, -4.45, smooth(clamp((c[i] - (total - 62)) / 20, 0, 1)));
  const pts = offsetPts(W, off);
  const libre = p => {
    let m = 1e9;
    for (let s = 6840; s <= 7050; s += 1) { const q = circ(s); m = Math.min(m, Math.hypot(p[0] - q[0], p[1] - q[1])); }
    return m >= 4.65;
  };
  let tramo = [];
  for (const p of pts) {
    if (libre(p)) tramo.push(p);
    else { if (tramo.length >= 2) bordo(tramo); tramo = []; }
  }
  if (tramo.length >= 2) bordo(tramo);
}
// Borde exterior del hombro de C, hasta donde encuentra la calzada del anillo
{
  const base = [[6854, 4.65], [6860, 4.65], [6871, 5.45], [6884, 5.95], [6896, 6.6], [6904, 7.4], [6909, 8.4]].map(([s, d]) => sd(s, d));
  const ro = offsetPts(RG, -4.4);
  let cut = base.length - 1, cp = null;
  outer: for (let i = 0; i < base.length - 1; i++) for (let j = 0; j < ro.length - 1; j++) {
    const h = segInt(base[i], base[i + 1], ro[j], ro[j + 1]);
    if (h) { cut = i; cp = [h[0], h[1]]; break outer; }
  }
  const out = base.slice(0, cut + 1);
  if (cp) out.push(cp);
  bordo(out);
}
// Borde exterior del anillo, de la isla B al empalme del noroeste
{
  const pts = offsetPts(RG, -4.45);
  bordo(ringSlice(pts, sB1, projectToPath(RG, [7418.8, 8488])));
}

// --- letrero DOSQUEBRADAS: letras bajas de concreto sobre la grama (bordillos)
{
  // trazos mínimos de letras en una caja de 1.0 x 2.0 (x hacia la derecha, y arriba)
  const L = {
    D: [[[0, 0], [0, 2], [.55, 2], [.85, 1.7], [.85, .3], [.55, 0], [0, 0]]],
    O: [[[.2, 0], [0, .25], [0, 1.75], [.2, 2], [.65, 2], [.85, 1.75], [.85, .25], [.65, 0], [.2, 0]]],
    S: [[[.85, 1.8], [.65, 2], [.2, 2], [0, 1.8], [0, 1.2], [.2, 1], [.65, 1], [.85, .8], [.85, .2], [.65, 0], [.2, 0], [0, .2]]],
    Q: [[[.2, 0], [0, .25], [0, 1.75], [.2, 2], [.65, 2], [.85, 1.75], [.85, .25], [.65, 0], [.2, 0]], [[.5, .35], [.9, -.1]]],
    U: [[[0, 2], [0, .25], [.2, 0], [.65, 0], [.85, .25], [.85, 2]]],
    E: [[[.85, 2], [0, 2], [0, 0], [.85, 0]], [[0, 1], [.65, 1]]],
    B: [[[0, 0], [0, 2], [.6, 2], [.85, 1.8], [.85, 1.25], [.65, 1.05], [0, 1.05]], [[.65, 1.05], [.85, .85], [.85, .25], [.6, 0], [0, 0]]],
    R: [[[0, 0], [0, 2], [.65, 2], [.85, 1.8], [.85, 1.25], [.65, 1.05], [0, 1.05]], [[.4, 1.05], [.85, 0]]],
    A: [[[0, 0], [.42, 2], [.85, 0]], [[.15, .7], [.7, .7]]]
  };
  const p0 = [7427.0, 8466.0], p1 = [7437.7, 8465.4];
  const dir = [p1[0] - p0[0], p1[1] - p0[1]], dl = Math.hypot(dir[0], dir[1]); const ux = [dir[0] / dl, dir[1] / dl], uy = [-ux[1], ux[0]];
  const text = 'DOSQUEBRADAS';
  const H = 1.55, pitch = 0.86, Wd = 0.62;
  const total = (text.length - 1) * pitch * (dl / 10.2);
  for (let li = 0; li < text.length; li++) {
    const ch = text[li], strokes = L[ch]; if (!strokes) continue;
    const ox = li * pitch * (dl / 10.2), sx = Wd / .85, sy = H / 2;
    for (const st of strokes) {
      const pts = st.map(([x, y]) => {
        const a = ox + x * sx, b = y * sy;
        return [p0[0] + ux[0] * a + uy[0] * b, p0[1] + ux[1] * a + uy[1] * b];
      });
      bordo(pts);
      // segundo trazo paralelo para dar grosor (~0.35 m)
      bordo(pts.map(p => [p[0] + uy[0] * .16, p[1] + uy[1] * .16]));
    }
  }
}

// --- contorno: polígono cóncavo que abraza calzadas, islas y el triángulo de grama,
// dejando fuera el potrero del noreste para conservar su vegetación.
const contorno = [
  [7543.5, 8356], [7540.5, 8357], [7519, 8371.5], [7505.5, 8378], [7491, 8382.5], [7468.5, 8386],
  [7447.5, 8387.5], [7422, 8380], [7404.5, 8371.5], [7401, 8371.5], [7398, 8373], [7395.5, 8376],
  [7395, 8379.5], [7387.5, 8374.5], [7385, 8374.5], [7383, 8376], [7382.5, 8393], [7379.5, 8394],
  [7376.5, 8397], [7375.5, 8402.5], [7384, 8423], [7391, 8458.5], [7397, 8470.5], [7397, 8472.5],
  [7408.5, 8499.5], [7418, 8517.5], [7426, 8528.5], [7435.5, 8538], [7447, 8546], [7454.5, 8546],
  [7458.5, 8541.5], [7458.5, 8535.5], [7456, 8532], [7450.5, 8529], [7443, 8522.5], [7431.5, 8505],
  [7427, 8495], [7437, 8497], [7448.5, 8497], [7458.5, 8495], [7473.5, 8488], [7486.5, 8476.5],
  [7490.5, 8471], [7496.5, 8457], [7498, 8449.5], [7498, 8436], [7492, 8416], [7487.5, 8407.5],
  [7483.5, 8403.5], [7482.5, 8400.5], [7496, 8398.5], [7513, 8393], [7531.5, 8383.5], [7549.5, 8371.5],
  [7552.5, 8367.5], [7552.5, 8362], [7549, 8357.5]
];

export default {
  id: 'romelia',
  contorno,
  calzadas: [
    { puntos: cW, ancho: 8.8, izq: 'nada', der: 'nada', centro: 'nada' },
    { puntos: cS, ancho: 8.8, izq: 'nada', der: 'nada', centro: 'nada' },
    { puntos: [ext0, ...RG, ext1], ancho: 8.8, izq: 'nada', der: 'nada', centro: 'nada' }
  ],
  asfalto: [hombroC, rellenoB],
  islas: [
    { borde: islaA, tipo: 'achurado', color: 'blanca', fondo: false, angulo: 38, paso: 1.9, franja: .65 },
    { borde: islaB, tipo: 'achurado', color: 'blanca', fondo: false, angulo: 130, paso: 1.9, franja: .65 },
    { borde: islaC, tipo: 'achurado', color: 'blanca', fondo: false, angulo: 35, paso: 1.9, franja: .65 },
    { borde: centro, tipo: 'pasto' }
  ],
  lineas: LINEAS,
  marcas: MARCA,
  bordillos: BORDILLOS,
  aberturas: [[6850, 7032, 1], [6850, 7032, -1]],
  sinLineas: [[6850, 100]],
  recortarRamales: { 'Glorieta': 999, 'A Dosquebradas': 48, 'De Dosquebradas': 48 }
};
