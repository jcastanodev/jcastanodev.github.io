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
// Carril del PARE: línea derecha que sigue el circuito.
const innerWhite = cr([...sample(4262, 4290, -3.75, 7), off(4300, -3.6), off(4308, -3.2), off(4315, -2.7)]);

// Doble amarilla de la vía de dos sentidos, de s 4262 a 4286.
const yellowL = sample(4262, 4286, .12, 3);
const yellowR = sample(4262, 4286, -.12, 3);

// Línea exterior del carril que sale: termina en esquina viva en [9079.6, 8388].
const outerWhite = cr([off(4262, 3.75), off(4268, 3.8), [9108.5, 8353.3], [9099, 8356], [9091.8, 8360.3],
  [9087, 8365.5], [9082.6, 8372.7], [9080.4, 8378.4], [9079.6, 8384], [9079.6, 8388]]);

// Línea sur de la principal al oeste, aparte: nace en la misma esquina viva.
const sWest = [[9079.6, 8388], ...sample(4330, 4385, 3.75, 3)];

// Borde norte de la principal: continuo al oeste, discontinuo corto frente a La Ventana, continuo al este.
const nWest = sample(4385, 4340, -3.75, 3);
const nDisc = cr([off(4340, -3.75), [9084.6, 8397.3]], 1.0);
const nEast = cr([[9084.6, 8397.3], [9091.8, 8394.9], [9099, 8393.5], [9111.4, 8392.8],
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

// --- Islas
// Media luna amarilla entre los dos carriles.
const isla1Borde = [off(4286, 0), off(4292, .2), off(4300, .4), off(4308, .6), off(4316, .6),
  off(4317, 1.2), off(4316, 1.9), off(4308, 3.4), off(4300, 2.8), off(4292, 1)];
// Triángulo blanco a la derecha del carril del PARE.
const isla2Borde = [[9091.4, 8383.9], [9093.3, 8383.9], off(4314, -4.6), off(4308, -4.6), off(4300, -4.6),
  off(4292, -4.5), off(4292, -3.85), off(4300, -3.75), off(4308, -3.35), off(4315, -2.85)];

// Línea de pare y marcas
const stopLine = [[9091.2, 8383.8], [9087.7, 8383.5]];
const pareEn = off(4312.5, -1.1);

// Explanada pavimentada de El Mirador de Pedro
const explanada = [off(4358, 4.6), [9054.5, 8396], [9057.5, 8388.5], [9074.5, 8388.5], [9074.5, 8368.5],
  [9081.5, 8372.5], [9080.4, 8378.4], [9079.6, 8384], [9079.6, 8388], off(4334, 3.8), off(4346, 3.8)];

// --- Geometría de asfalto
// Borde norte del asfalto: 0.95 m fuera de la línea en el circuito, 0.65 m en el resto.
const nAsf = unir(
  desplaza(nWest, (i, n) => .95 - .30 * i / (n - 1)),
  desplaza(nDisc, .65),
  desplaza(nEast, .65)
);
const sAsf = desplaza(sEast, -.65);

// Polígono principal de asfalto: principal (este), bocacalle, carril que sale y borde oeste.
const asfDer = [...sample(4262, 4315, -4.7, 2), [9094.4, 8384.3]];
const asfIzq = desplaza(outerWhite, .4);
const polyRoad = unir(
  nAsf,
  [ramalLado(-4.4, CORTE_RAMAL)],
  [...sAsf].reverse(),
  [...asfDer].reverse(),
  asfIzq,
  sample(4330, 4385, 4.7, 3)
);

// Sardinel: solo el borde izquierdo del asfalto desde s 4268 hasta [9080.4, 8378.4].
const masCerca = (pts, q) => pts.reduce((best, p, i) => (
  Math.hypot(p[0] - q[0], p[1] - q[1]) < Math.hypot(pts[best][0] - q[0], pts[best][1] - q[1]) ? i : best
), 0);
// El borde nace del circuito en s 4268, pero hasta s ~4273 queda dentro de la calzada (d < 4.6).
const outerCurb = asfIzq.slice(masCerca(outerWhite, off(4268, 3.8)) + 5, masCerca(outerWhite, [9080.4, 8378.4]) + 1);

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
      borde: isla1Borde, suave: true,
      tipo: 'achurado', color: 'amarilla', fondo: true, angulo: 45, paso: 2.2, franja: .6
    },
    {
      borde: isla2Borde,
      tipo: 'achurado', color: 'blanca', fondo: false, angulo: 135, paso: 2.2, franja: .6
    }
  ],
  lineas: [
    { ...linear, puntos: outerWhite },
    { ...linear, puntos: sWest },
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
    { en: pareEn, rumbo: 330, tipo: 'texto', texto: 'PARE', largo: 4.8, ancho: 1.35 },
    { en: [9090.6, 8387.8], rumbo: 281, tipo: 'cedaPaso', largo: 4, ancho: 1.8 }
  ],
  bordillos: [
    { puntos: outerCurb, tipo: 'bordillo' }
  ],
  aberturas: [[4312, 4370, -1], [4262, 4358, 1]],
  sinLineas: [[4262, 4385]],
  recortarRamales: { 'De Santa Rosa': CORTE_RAMAL }
};
