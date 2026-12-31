// Cruce de Enlace (El Mirador de Pedro — La Ventana). Ver el formato en ../../README.md
import { PISTA as P } from '../../datos/pista.js';

const N = P.x.length, PASO = P.paso, mod = (n, m) => ((n % m) + m) % m;

// Eje del circuito y del ramal De Santa Rosa, en coordenadas de mapa [X, Y].
function via(s) {
  const f = s / PASO, e = Math.floor(f), t = f - e, i = mod(e, N), j = (i + 1) % N;
  const x = P.x[i] + (P.x[j] - P.x[i]) * t, y = P.y[i] + (P.y[j] - P.y[i]) * t;
  const a = mod(e - 2, N), b = mod(e + 3, N);
  const dx = P.x[b] - P.x[a], dy = P.y[b] - P.y[a], l = Math.hypot(dx, dy) || 1;
  return { x, y, tx: dx / l, ty: dy / l };
}
// d positivo = izquierda del sentido de la marcha (como en el juego).
const off = (s, d) => { const v = via(s); return [v.x - v.ty * d, v.y + v.tx * d]; };
const sample = (s0, s1, d, step = 2) => {
  const n = Math.max(1, Math.ceil(Math.abs(s1 - s0) / step)), out = [];
  for (let i = 0; i <= n; i++) out.push(off(s0 + (s1 - s0) * i / n, d));
  return out;
};

// Ajuste local de las medidas de la foto al eje del circuito en la curva de la bocacalle.
function proyeccion(X, Y) {
  let best = { err: 1e9, s: 4295, d: 0 };
  for (let s = 4250; s <= 4345; s += 0.5) {
    const v = via(s), dx = X - v.x, dy = Y - v.y;
    const s2 = s + dx * v.tx + dy * v.ty;
    const w = via(s2), ex = X - w.x, ey = Y - w.y;
    const err = Math.abs(ex * w.tx + ey * w.ty);
    if (err < best.err) best = { err, s: s2, d: ex * (-w.ty) + ey * w.tx };
  }
  return best;
}
const correccion = s => {
  if (s <= 4275 || s >= 4318) return 0;
  const t = (s - 4275) / (4318 - 4275);
  return 4.0 * Math.sin(Math.PI * t) ** 2;
};
function warp(p) {
  const q = proyeccion(p[0], p[1]), d = q.d - correccion(q.s), v = via(q.s);
  return [v.x - v.ty * d, v.y + v.tx * d];
}
const warpPts = pts => pts.map(warp);

const RAM = P.ramales.find(q => q.n === 'De Santa Rosa');
function ramalAt(dist) {
  let acc = 0;
  for (let i = 1; i < RAM.x.length; i++) {
    const dx = RAM.x[i] - RAM.x[i - 1], dy = RAM.y[i] - RAM.y[i - 1], d = Math.hypot(dx, dy);
    if (acc + d >= dist) {
      const t = (dist - acc) / d;
      return { x: RAM.x[i - 1] + dx * t, y: RAM.y[i - 1] + dy * t, tx: dx / d, ty: dy / d };
    }
    acc += d;
  }
  const i = RAM.x.length - 1, dx = RAM.x[i] - RAM.x[i - 1], dy = RAM.y[i] - RAM.y[i - 1], l = Math.hypot(dx, dy);
  return { x: RAM.x[i], y: RAM.y[i], tx: dx / l, ty: dy / l };
}
const CORTE_RAMAL = 100;
const ramalLado = (d, dist = CORTE_RAMAL) => {
  const v = ramalAt(dist);
  return [v.x - v.ty * d, v.y + v.tx * d];
};

function cr(pts, step = 1.2) {
  if (pts.length < 2) return pts.slice();
  const out = [], g = i => pts[Math.max(0, Math.min(pts.length - 1, i))];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = g(i - 1), p1 = g(i), p2 = g(i + 1), p3 = g(i + 2);
    const m = Math.max(1, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
    for (let k = 0; k < m; k++) {
      const t = k / m, t2 = t * t, t3 = t2 * t;
      const X = .5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
      const Y = .5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
      out.push([X, Y]);
    }
  }
  out.push(pts[pts.length - 1].slice());
  return out;
}
// Desplaza una polilínea hacia su izquierda (o derecha si el valor es negativo).
function desplaza(pts, offFn) {
  const out = [], n = pts.length;
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
    const nx = -dy / l, ny = dx / l;
    const o = typeof offFn === 'function' ? offFn(i, n) : offFn;
    out.push([pts[i][0] + nx * o, pts[i][1] + ny * o]);
  }
  return out;
}
const unir = (...partes) => {
  const out = [];
  for (const q of partes) for (const p of q) {
    const v = Array.isArray(p) ? p : [p.x, p.y];
    const r = out[out.length - 1];
    if (!r || Math.hypot(v[0] - r[0], v[1] - r[1]) > 1e-4) out.push([v[0], v[1]]);
  }
  return out;
};

// --- Líneas maestras
// Borde exterior izquierdo/sur: entra por la secundaria, rodea la bocacalle y sigue por la principal al oeste.
const outMeas = [[9120, 8352.1], [9108.5, 8353.3], [9099, 8356], [9091.8, 8360.3], [9087, 8365.5], [9083.2, 8372.7], [9081.8, 8378.4], [9081.8, 8384.6], [9082.5, 8389.8], [9072.7, 8393], [9065.5, 8396.4], [9058.3, 8400.4]];
const outerWhite = cr([
  ...sample(4210, 4274, 3.75, 8),
  ...outMeas.slice(1),
  ...sample(4358, 4385, 3.75, 9)
], 1.2);

// Borde interior derecho del carril que llega (PARE).
const innerMeas = warpPts([[9120, 8358.8], [9108.5, 8360.7], [9100.9, 8363.1], [9095.6, 8368.4], [9093.6, 8373.9], [9092.3, 8377.5], [9090.4, 8383.7]]);
const innerWhite = cr([...sample(4210, 4264, -3.75, 9), ...innerMeas], 1.2);

// Doble amarilla de la vía de dos sentidos, termina en la punta de la isla 1.
const yellowMeas = warpPts([[9120, 8355.5], [9108.5, 8357.9], [9101.8, 8359.3], [9095.6, 8362.2], [9091.8, 8365.5]]);
const yellowC = cr([...sample(4210, 4258, 0, 9), ...yellowMeas], 1.2);
const yellowL = desplaza(yellowC, 0.12), yellowR = desplaza(yellowC, -0.12);

// Borde norte de la principal: continuo al oeste, discontinuo corto frente a La Ventana, continuo al este.
const nwDisc = [[9066.5, 8403.8], [9075.1, 8399.7], [9084.6, 8396.6]];
const nWest = cr([...[4385, 4378, 4370, 4362, 4356].map(s => off(s, -3.75)), nwDisc[0]], 1.2);
const nDisc = cr(nwDisc, 1.0);
const nEast = cr([[9084.6, 8396.6], [9091.8, 8394.9], [9099, 8393.5], [9111.4, 8392.8],
  [9128, 8393.1], [9146, 8393.85], [9165, 8394.25], [9178, 8394.45], ramalLado(3.75)], 1.0);

// Borde sur continuo al este del cruce, empalma con el borde de la autopista.
const sEast = cr([[9094.4, 8384.3], [9105.7, 8384.4], [9120, 8384.6], [9135, 8385.4],
  ramalLado(-3.75, 60), ramalLado(-3.75, 75), ramalLado(-3.75, 90), ramalLado(-3.75)], 1.0);

// Línea central discontinua de la principal, desde el circuito al oeste hasta el corte del ramal.
const cMain = cr([
  ...[4385, 4378, 4370, 4362, 4355].map(s => off(s, 0)),
  [9064.8, 8400.4], [9076, 8395.9], [9088.5, 8392.3], [9100.4, 8390.1], [9120, 8389.4],
  [9136, 8389.75], [9148, 8390.1], ...[70, 80, 90, CORTE_RAMAL].map(d => { const q = ramalAt(d); return [q.x, q.y]; })
], 1.0);

// --- Geometría de asfalto
// Borde norte del asfalto: 0.95 m fuera de la línea en el circuito, 0.65 m en el resto.
const nAsf = unir(
  desplaza(nWest, (i, n) => .95 - .30 * i / (n - 1)),
  desplaza(nDisc, .65),
  desplaza(nEast, .65)
);
const sAsf = desplaza(sEast, -.65);
const innerAsf = desplaza(innerWhite, -.40);

// Borde exterior del asfalto: sale del borde del circuito, rodea la bocacalle y vuelve al circuito.
const outCr = cr([off(4274, 3.75), ...outMeas.slice(1)], 1.2);
const outAsf = outCr.map((p, i, a) => {
  const q = a[Math.min(a.length - 1, i + 1)], r = a[Math.max(0, i - 1)];
  const dx = q[0] - r[0], dy = q[1] - r[1], l = Math.hypot(dx, dy) || 1;
  const f = i / (a.length - 1);
  let o;
  if (f < .10) o = .95 + (.38 - .95) * (f / .10);
  else if (f < .68) o = .38;
  else if (f < .82) o = .38 + (.95 - .38) * ((f - .68) / .14);
  else o = .95;
  return [p[0] - dy / l * o, p[1] + dx / l * o];
});
const outerAsf = unir(outAsf, sample(4358, 4385, 4.7, 7));
const outerCurb = unir(sample(4250, 4274, 4.7, 4), outAsf.slice(0, Math.max(2, outAsf.findIndex(p => p[0] < 9073) + 1)));

// Línea de pare y marcas
const stopLine = warpPts([[9086.5, 8383.7], [9090.4, 8384.1]]);
const isla1Borde = warpPts([[9086.8, 8382.3], [9087.7, 8378.4], [9088.5, 8375.1], [9089.7, 8372], [9090.8, 8368.1], [9091.8, 8365.5], [9088.9, 8368.9], [9087, 8372.2], [9085.8, 8376], [9085.8, 8379.9]]);
const isla2Borde = warpPts([[9090.4, 8383.7], [9094.4, 8383.7], [9093.7, 8379.9], [9093.6, 8373.9], [9092.3, 8377.5]]);
const pareEn = warp([9088.9, 8380.8]);

// --- Isla de pasto que cubre el sobrante del circuito al este del carril del PARE
const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
const idxC = innerAsf.reduce((best, p, i) => dist(p, isla2Borde[3]) < dist(innerAsf[best], isla2Borde[3]) ? i : best, 0);
const proyS = p => {
  let best = { err: 1e9, s: 4290 };
  for (let s = 4210; s <= 4340; s += 0.5) {
    const v = via(s), dx = p[0] - v.x, dy = p[1] - v.y, s2 = s + dx * v.tx + dy * v.ty;
    const w = via(s2), ex = p[0] - w.x, ey = p[1] - w.y, err = Math.abs(ex * w.tx + ey * w.ty);
    if (err < best.err) best = { err, s: s2 };
  }
  return best.s;
};
const idxSE = innerAsf.reduce((best, p, i) => Math.abs(proyS(p) - 4290) < Math.abs(proyS(innerAsf[best]) - 4290) ? i : best, 0);
const idxRoad = innerAsf.reduce((best, p, i) => dist(p, [9119.5, 8358.6]) < dist(innerAsf[best], [9119.5, 8358.6]) ? i : best, 0);
const eastEdge = sample(4315, 4290, -4.7, 1.5); // de norte a sur
const pastoBorde = unir(innerAsf.slice(idxSE, idxC + 1), [isla2Borde[3], isla2Borde[2], isla2Borde[1]], eastEdge);

// Explanada pavimentada de El Mirador de Pedro
const explanada = [[9054, 8400.9], [9055.9, 8395.7], [9058.3, 8388.5], [9075.1, 8385.6], [9076.5, 8375.1], [9082.2, 8375.6], [9081.8, 8384.6], [9082.5, 8389.8], [9072.7, 8393], [9058.3, 8400.4]];
// Polígono principal de asfalto: principal (este), bocacalle, ramal que sale y borde oeste.
const polyRoad = unir(
  nAsf,
  [ramalLado(-4.4, CORTE_RAMAL)],
  [...sAsf].reverse(),
  [isla2Borde[1], isla2Borde[2], isla2Borde[3]],
  innerAsf.slice(idxRoad, idxC + 1).reverse(),
  outerAsf
);

// --- Línea central discontinua: fase continua con el circuito en s = 4385.
function puntoEn(pts, q) {
  let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (acc + d >= q - 1e-6) { const t = Math.max(0, Math.min(1, (q - acc) / d)); return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t]; }
    acc += d;
  }
  return pts[pts.length - 1];
}
function recortaTramos(pts, from, to) {
  const out = [puntoEn(pts, from)];
  let s = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (s > from && s < to) out.push(pts[i]);
  }
  out.push(puntoEn(pts, to));
  return out.filter((p, i) => i === 0 || Math.hypot(p[0] - out[i - 1][0], p[1] - out[i - 1][1]) > 0.05);
}
const largoPoli = pts => pts.reduce((a, p, i) => i ? a + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0, 0);
const dashes = [];
{
  const L = largoPoli(cMain);
  for (let k = 0; ; k++) {
    const a = 3.5 + 11 * k, b = Math.min(L, 7.0 + 11 * k);
    if (a >= L - .5) break;
    if (b - a > .4) dashes.push(recortaTramos(cMain, a, b));
  }
}

const linear = { color: 'blanca', tipo: 'continua', ancho: .15 };

export default {
  id: 'enlace',
  contorno: [
    [9205, 8399.5], [9180, 8398.5], [9150, 8398], [9120, 8398], [9100, 8399.5], [9090, 8404.5],
    [9085, 8407], [9074, 8407], [9068, 8410], [9060, 8415], [9050, 8420], [9038, 8425],
    [9024, 8428], [9016, 8422], [9016, 8412], [9036, 8405], [9048, 8398], [9049, 8388],
    [9050, 8378], [9050, 8368], [9058, 8362], [9072, 8362], [9083.7, 8363.2], [9089.3, 8357.2],
    [9097.5, 8352.3], [9107.8, 8349.4], [9119.6, 8348.1], [9121.7, 8363.2], [9118.2, 8364.1],
    [9114.9, 8365.1], [9111.8, 8366.4], [9109, 8367.9], [9106.4, 8369.7], [9104.1, 8371.9],
    [9102, 8374.4], [9100, 8377.3], [9098, 8380.6], [9095.9, 8384.1], [9102, 8381.3],
    [9120, 8381.6], [9150, 8383.5], [9180, 8384], [9205, 8384.5]
  ],
  calzadas: [],
  asfalto: [polyRoad, explanada],
  islas: [
    {
      borde: isla1Borde,
      tipo: 'achurado', color: 'amarilla', fondo: true, angulo: 45, paso: 2.2, franja: .6
    },
    {
      borde: isla2Borde,
      tipo: 'achurado', color: 'blanca', fondo: false, angulo: 45, paso: .78, franja: .65
    },
    { borde: pastoBorde, tipo: 'pasto' }
  ],
  lineas: [
    { ...linear, puntos: outerWhite },
    { ...linear, puntos: innerWhite },
    { color: 'amarilla', tipo: 'continua', ancho: .12, puntos: yellowL },
    { color: 'amarilla', tipo: 'continua', ancho: .12, puntos: yellowR },
    { ...linear, puntos: nWest },
    { ...linear, puntos: nDisc, tipo: 'discontinua', trazo: 1.6, vacio: 1.4 },
    { ...linear, puntos: nEast },
    { ...linear, puntos: sEast },
    { color: 'blanca', tipo: 'continua', ancho: .5, puntos: stopLine },
    ...dashes.map(puntos => ({ ...linear, puntos }))
  ],
  marcas: [
    { en: pareEn, rumbo: 350, tipo: 'texto', texto: 'PARE', largo: 4.8, ancho: 1.35 },
    { en: [9090.6, 8387.8], rumbo: 281, tipo: 'cedaPaso', largo: 4, ancho: 1.8 }
  ],
  bordillos: [
    { puntos: outerCurb, tipo: 'bordillo' }
  ],
  aberturas: [[4290, 4370, -1], [4250, 4337, 1]],
  sinLineas: [[4210, 4385]],
  recortarRamales: { 'De Santa Rosa': CORTE_RAMAL }
};
