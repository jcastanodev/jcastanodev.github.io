// BMW E36 coupé blanco: modelo y animación según el contrato de vehículo jugable.
// Mira hacia -Z, X+ es la derecha del conductor, Y arriba, origen a ras de piso.
import * as THREE from 'three';
import { fundir } from './vehiculos.js';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const suave = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const num = (v, d = 0) => (Number.isFinite(v) ? v : d);
const paso = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

const ARRIBA = new THREE.Vector3(0, 1, 0), EJE_Z = new THREE.Vector3(0, 0, 1);
const M = (color, roughness = .6, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
// Paleta de colores: en los grupos fundidos cada material solo aporta su color.
const C = {
  blanco: M(0xf2f2ee, .3), negro: M(0x151617, .78), goma: M(0x0e0e0f, .92), gris: M(0x3a3d41, .7),
  interior: M(0x24262a, .88), techo: M(0x8d8f8c, .9), pilar: M(0x34373b, .9), asiento: M(0x40454b, .8),
  asientoOsc: M(0x24272b, .8), asientoClaro: M(0x666c73, .78), tapiceria: M(0x1b1d20, .95),
  piel: M(0xc59a78, .72), manga: M(0x3a4046, .86), guante: M(0x17191b, .82), casco: M(0xf0efe9, .28),
  visor: M(0x0b1015, .12), cromo: M(0xd2d5d7, .25, .9), plata: M(0xbec2c5, .32, .7),
  disco: M(0x9aa0a4, .42, .65), pinza: M(0xb3261e, .45, .2), luzBlanca: M(0xeef2f2, .22),
  luzAmbar: M(0xe08a1a, .3), luzRoja: M(0xb5180f, .3), luzReversa: M(0xe6e7e0, .35),
  placa: M(0xf0c21a, .55), espejo: M(0x1a2026, .06, .7), vidrio: M(0x1a2226, .08, .1), vidrioFaro: M(0xdfe9ec, .05, .1),
  volante: M(0x222427, .58), volanteCentro: M(0x35383c, .5), gauge: M(0x1c1f23, .45), aguja: M(0xd9541e, .4),
  pantalla: M(0x5d8a63, .4), escapeDentro: M(0x0b0b0c, .9), estuche: M(0x1a1c1f, .7)
};

// ---------- utilidades de construcción (solo se usan al crear el modelo)
function poner(grupo, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.scale.set(sx, sy, sz);
  m.castShadow = true;
  grupo.add(m);
  return m;
}
const caja = (g, w, h, d, mat, x, y, z, rx = 0, ry = 0, rz = 0) => poner(g, new THREE.BoxGeometry(w, h, d), mat, x, y, z, rx, ry, rz);
const cil = (g, r, l, mat, x, y, z, rx = 0, ry = 0, rz = 0, seg = 14, r2 = r, abierto = false) =>
  poner(g, new THREE.CylinderGeometry(r2, r, l, seg, 1, abierto), mat, x, y, z, rx, ry, rz);
const esfera = (g, r, mat, x, y, z, sx = 1, sy = 1, sz = 1, ws = 14, hs = 10) =>
  poner(g, new THREE.SphereGeometry(r, ws, hs), mat, x, y, z, 0, 0, 0, sx, sy, sz);
const aro = (g, r, tubo, mat, x, y, z, rx = 0, ry = 0, rz = 0, seg = 18, tubSeg = 8) =>
  poner(g, new THREE.TorusGeometry(r, tubo, tubSeg, seg), mat, x, y, z, rx, ry, rz);
function barra(g, a, b, ancho, fondo, mat) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), l = d.length();
  const m = new THREE.Mesh(new THREE.BoxGeometry(ancho, Math.max(.001, l), fondo), mat);
  m.position.copy(A).add(B).multiplyScalar(.5);
  m.quaternion.setFromUnitVectors(ARRIBA, d.normalize());
  m.castShadow = true;
  g.add(m);
  return m;
}
/** Malla de una cuadrícula de puntos [x,y,z]: filas por un eje y columnas por el otro. */
function superficie(filas) {
  const pos = [], idx = [], nc = filas[0].length;
  for (const fila of filas) for (const p of fila) pos.push(p[0], p[1], p[2]);
  for (let i = 0; i < filas.length - 1; i++) for (let j = 0; j < nc - 1; j++) {
    const a = i * nc + j, b = a + 1, c = a + nc, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
/** Invierte las caras de una geometría si su normal media no apunta hacia (dx,dy,dz). */
function orientar(geo, dx, dy, dz) {
  geo.computeVertexNormals();
  const n = geo.attributes.normal;
  let sx = 0, sy = 0, sz = 0;
  for (let i = 0; i < n.count; i++) { sx += n.getX(i); sy += n.getY(i); sz += n.getZ(i); }
  if (sx * dx + sy * dy + sz * dz >= 0) return geo;
  if (geo.index) {
    const a = geo.index.array;
    for (let i = 0; i < a.length; i += 3) { const t = a[i]; a[i] = a[i + 2]; a[i + 2] = t; }
    geo.index.needsUpdate = true;
  } else {
    for (const k of ['position', 'normal', 'uv']) {
      const at = geo.attributes[k];
      if (!at) continue;
      const s = at.itemSize, arr = at.array;
      for (let i = 0; i < at.count; i += 3) for (let j = 0; j < s; j++) {
        const t = arr[(i + 1) * s + j]; arr[(i + 1) * s + j] = arr[(i + 2) * s + j]; arr[(i + 2) * s + j] = t;
      }
      at.needsUpdate = true;
    }
  }
  geo.computeVertexNormals();
  return geo;
}
/** Como fundir(), pero con material propio (cromo, vidrio, llantas) y color por vértice. */
function fusionar(grupo, material) {
  const P = [], N = [], K = [], v = new THREE.Vector3(), n = new THREE.Vector3(), nm = new THREE.Matrix3();
  grupo.updateMatrixWorld(true);
  grupo.traverse(m => {
    if (!m.isMesh) return;
    const q = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry, a = q.attributes, c = m.material.color;
    nm.getNormalMatrix(m.matrixWorld);
    for (let i = 0; i < a.position.count; i++) {
      v.fromBufferAttribute(a.position, i).applyMatrix4(m.matrixWorld); P.push(v.x, v.y, v.z);
      n.fromBufferAttribute(a.normal, i).applyMatrix3(nm).normalize(); N.push(n.x, n.y, n.z);
      K.push(c.r, c.g, c.b);
    }
  });
  const b = new THREE.BufferGeometry();
  b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  b.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  if (material.vertexColors) b.setAttribute('color', new THREE.Float32BufferAttribute(K, 3));
  const r = new THREE.Mesh(b, material);
  r.castShadow = !material.transparent;
  r.receiveShadow = !material.transparent;
  return r;
}
function rectRedondeado(w, h, r, depth) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 4 });
  g.translate(0, 0, -depth / 2);
  return g;
}
/** Interpolación suave (Catmull-Rom) sobre claves [z, valor] ordenadas. */
function curva(z, k) {
  const n = k.length;
  if (z <= k[0][0]) return k[0][1];
  if (z >= k[n - 1][0]) return k[n - 1][1];
  let i = 0;
  while (i < n - 2 && z > k[i + 1][0]) i++;
  const p0 = k[Math.max(0, i - 1)], p1 = k[i], p2 = k[i + 1], p3 = k[Math.min(n - 1, i + 2)];
  const t = (z - p1[0]) / (p2[0] - p1[0]), t2 = t * t, t3 = t2 * t;
  return .5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
    (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
}

// ---------- medidas principales (metros)
const Z_F = -2.16, Z_R = 2.16;                 // planos de la carrocería; los parachoques llegan a ±2.215
const Z_EJE_D = -1.395, Z_EJE_T = 1.305, VIA_X = .705;
const R_RUEDA = .315, R_PASO = .365, Y_PISO = .145;

// Ancho de carrocería (semicuerpo) y altura del borde superior del flanco (capó, cintura, baúl).
// El capó cae poco hacia adelante (~9 cm) y la cintura sube apenas hacia atrás.
const K_ANCHO = [
  [-2.16, .752], [-2.10, .776], [-2.00, .794], [-1.85, .808], [-1.60, .818], [-1.395, .822], [-1.00, .824],
  [0, .824], [1.00, .824], [1.305, .824], [1.60, .818], [1.85, .808], [2.00, .794], [2.10, .776], [2.16, .752]
];
const K_ALTO = [
  [-2.16, .790], [-2.05, .797], [-1.85, .806], [-1.60, .819], [-1.30, .839], [-1.00, .858], [-.82, .871],
  [-.45, .881], [0, .889], [.50, .897], [1.00, .905], [1.40, .911], [1.80, .917], [2.05, .919], [2.16, .914]
];
const anchoCuerpo = z => curva(z, K_ANCHO);
const altoBorde = z => curva(z, K_ALTO);
// 1 dentro de la cabina abierta (sin cubierta superior), 0 en capó y baúl
const cabina = z => paso(-.905, -.805, z) * (1 - paso(1.495, 1.59, z));
function altoPaso(z) {
  let y = Y_PISO;
  for (const zA of [Z_EJE_D, Z_EJE_T]) {
    const dz = z - zA;
    if (Math.abs(dz) < R_PASO) y = Math.max(y, R_RUEDA + Math.sqrt(R_PASO * R_PASO - dz * dz));
  }
  return y;
}
// Media sección transversal (15 puntos del centro inferior al centro superior).
// Pliegue de hombro en el índice 8 (altura de las manijas); en cabina el techo se abre
// y el contorno baja por el interior de las puertas hasta el piso.
function seccionMedia(z) {
  const w = anchoCuerpo(z), yh = altoBorde(z), ya = altoPaso(z), c = cabina(z);
  const yc = yh - .068, yb = Y_PISO, xt = w - .055, cor = .024 * (1 - .35 * c);
  return [
    [0, yb], [.46, yb], [.62, yb], [.62, ya], [w - .048, ya],
    [w - .016, ya + .012],
    [w - .004, lerp(ya, yc, .45)],
    [w - .006, yc - .022],
    [w + .001, yc],
    [w - .012, yc + .022],
    [w - .032, yh - .012],
    [xt, yh],
    [lerp(xt * .50, w - .090, c), lerp(yh + cor * .80, yh - .006, c)],
    [lerp(xt * .24, w - .130, c), lerp(yh + cor * .96, yb + .04, c)],
    [0, lerp(yh + cor, yb, c)]
  ];
}
function contorno(z) {
  const r = seccionMedia(z), loop = [r[0]];
  for (let k = 1; k < r.length; k++) loop.push(r[k]);
  for (let k = r.length - 2; k >= 1; k--) loop.push([-r[k][0], r[k][1]]);
  return loop;
}
/** X de la superficie lateral del cuerpo a la altura y (solo costado, entre pasarruedas y hombro). */
function xEnCostado(z, y) {
  const p = seccionMedia(z);
  for (let i = 5; i < 11; i++) {
    const [x0, y0] = p[i], [x1, y1] = p[i + 1];
    if ((y - y0) * (y - y1) <= 0 && Math.abs(y1 - y0) > 1e-6) return lerp(x0, x1, (y - y0) / (y1 - y0));
  }
  return p[11][0];
}
/** Y de la superficie superior (capó o baúl) a la x dada. */
function yTapa(x, z) {
  const p = seccionMedia(z), ax = Math.abs(x);
  for (let i = 11; i < 14; i++) {
    const [x0, y0] = p[i], [x1, y1] = p[i + 1];
    if ((ax - x0) * (ax - x1) <= 0 && Math.abs(x1 - x0) > 1e-6) return lerp(y0, y1, (ax - x0) / (x1 - x0));
  }
  return p[14][1];
}
function estaciones() {
  const zs = [Z_F, Z_R];
  for (let z = Z_F; z <= Z_R + 1e-9; z += .07) zs.push(z);
  for (let i = 0; i <= 6; i++) zs.push(lerp(-.905, -.805, i / 6), lerp(1.495, 1.59, i / 6));
  for (const zA of [Z_EJE_D, Z_EJE_T]) {
    zs.push(zA - R_PASO - .0015, zA + R_PASO + .0015, zA - R_PASO + .0004, zA + R_PASO - .0004);
    for (let i = 0; i <= 16; i++) {
      const th = Math.PI * i / 16;
      zs.push(zA + (R_PASO - .0005) * Math.cos(th));
    }
  }
  zs.sort((a, b) => a - b);
  const zl = [];
  for (const z of zs) {
    const zc = clamp(z, Z_F, Z_R);
    if (!zl.length || zc - zl[zl.length - 1] > .0003) zl.push(zc);
  }
  // cortes en los bordes de los pasarruedas: ahí la sección salta y las normales no deben mezclarse
  const cortes = [];
  const cerca = zc => {
    let k = 0;
    for (let i = 1; i < zl.length; i++) if (Math.abs(zl[i] - zc) < Math.abs(zl[k] - zc)) k = i;
    return k;
  };
  for (const zA of [Z_EJE_D, Z_EJE_T]) for (const zc of [zA - R_PASO - .0015, zA - R_PASO + .0004,
    zA + R_PASO - .0004, zA + R_PASO + .0015]) cortes.push(cerca(zc));
  return { zl, cortes: [...new Set(cortes)].filter(i => i > 0 && i < zl.length - 1).sort((a, b) => a - b) };
}
function crearCarroceria() {
  const { zl, cortes } = estaciones(), P = [], I = [], NP = 28;
  const tramos = [];
  let ini = 0;
  for (const c of cortes) { tramos.push([ini, c]); ini = c; }
  tramos.push([ini, zl.length - 1]);
  for (const [a, b] of tramos) {
    const base = P.length / 3;
    for (let i = a; i <= b; i++) for (const p of contorno(zl[i])) P.push(p[0], p[1], zl[i]);
    for (let i = 0; i < b - a; i++) for (let j = 0; j < NP; j++) {
      const p0 = base + i * NP + j, p1 = base + i * NP + (j + 1) % NP, q0 = p0 + NP, q1 = p1 + NP;
      I.push(p0, p1, q0, p1, q1, q0);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
}

// ---------- invernadero: techo abombado, parabrisas ~30°, luneta más tendida, pilares y vidrios
const Z_PAR_F = -.805, Z_PAR_T = -.095, Z_LUN_T = .845, Z_LUN_B = 1.58;
const anchoTecho = z => .565 - .022 * Math.pow((z - .375) / .47, 2);
const bordeTecho = z => 1.300 + .014 * Math.sin(Math.PI * clamp((z + .095) / .94, 0, 1));
const coronaTecho = z => .030 + .016 * Math.sin(Math.PI * clamp((z + .095) / .94, 0, 1));
const yTecho = (x, z) => bordeTecho(z) + coronaTecho(z) * (1 - Math.pow(x / anchoTecho(z), 2));
const yBaseLado = z => altoBorde(z) + .008;
const xBaseLado = z => anchoCuerpo(z) - .070;
/** Borde superior de la pared lateral del invernadero: pilar A, riel de techo y pilar C. */
function lineaTope(z) {
  if (z <= Z_PAR_T) {
    const t = clamp((z + .685) / (.685 + Z_PAR_T), 0, 1);
    return [lerp(yBaseLado(-.685), 1.286, t), lerp(xBaseLado(-.685), .537, t)];
  }
  if (z <= Z_LUN_T) return [bordeTecho(z) - .014, anchoTecho(z) - .006];
  const t = clamp((z - Z_LUN_T) / (Z_LUN_B - Z_LUN_T), 0, 1);
  return [lerp(1.286, yBaseLado(Z_LUN_B), t), lerp(.537, anchoCuerpo(Z_LUN_B) - .060, t)];
}
function xLado(z, y) {
  const yb = yBaseLado(z), xb = xBaseLado(z), [yt, xt] = lineaTope(z);
  return lerp(xb, xt, clamp((y - yb) / Math.max(.02, yt - yb), 0, 1));
}
const yTopeLado = z => lineaTope(z)[0];
function puntoParabrisas(u, v, extra = 0) {
  const u2 = u * u, yb = altoBorde(Z_PAR_F) + .006 + .014 * (1 - u2), yt = bordeTecho(Z_PAR_T) + coronaTecho(Z_PAR_T) * (1 - u2);
  const x = u * lerp(xBaseLado(Z_PAR_F) - .004, anchoTecho(Z_PAR_T) - .008, v);
  const z = lerp(Z_PAR_F, Z_PAR_T, v) - .030 * Math.sin(Math.PI * v) * (1 - u2);
  const y = lerp(yb, yt, v) + .010 * Math.sin(Math.PI * v) * (1 - u2) + extra;
  return [x, y, z];
}
function geoParabrisas(escala = 1, inset = 0) {
  const filas = [], nu = 10, nv = 5;
  for (let iv = 0; iv <= nv; iv++) {
    const v = iv / nv, fila = [];
    for (let iu = 0; iu <= nu; iu++) {
      const p = puntoParabrisas(-1 + 2 * iu / nu, v);
      fila.push([p[0] * escala, p[1] - inset * .6, p[2] + inset]);
    }
    filas.push(fila);
  }
  return superficie(filas);
}
function geoLuneta(escala = 1, inset = 0) {
  const filas = [], nu = 10, nv = 5;
  for (let iv = 0; iv <= nv; iv++) {
    const v = iv / nv, fila = [];
    for (let iu = 0; iu <= nu; iu++) {
      const u = -1 + 2 * iu / nu, u2 = u * u;
      const yt = bordeTecho(Z_LUN_T) + coronaTecho(Z_LUN_T) * (1 - u2);
      const yb = altoBorde(Z_LUN_B) + .010 + .008 * (1 - u2);
      const x = u * escala * lerp(anchoTecho(Z_LUN_T) - .006, anchoCuerpo(Z_LUN_B) - .062, v);
      const z = lerp(Z_LUN_T, Z_LUN_B, v) + .025 * Math.sin(Math.PI * v) * (1 - u2) - inset;
      const y = lerp(yt, yb, v) + .008 * Math.sin(Math.PI * v) * (1 - u2) - inset * .6;
      fila.push([x, y, z]);
    }
    filas.push(fila);
  }
  return superficie(filas);
}
function geoPanelLateral(pts) {
  const sh = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
  return new THREE.ShapeGeometry(sh, 4);
}
function mallaLateral(grupo, geo, signo, extraX, mat) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const z = p.getX(i), y = p.getY(i);
    p.setXYZ(i, signo * (xLado(z, y) + extraX), y, z);
  }
  geo.computeVertexNormals();
  return poner(grupo, geo, mat);
}
const ventanaDelantera = [[-.66, yBaseLado(-.66)], [-.10, yTopeLado(-.10)], [.335, yTopeLado(.335)], [.365, yBaseLado(.365)]];
const ventanaTrasera = [[.392, yBaseLado(.392)], [.362, yTopeLado(.362)], [.795, yTopeLado(.795)], [1.00, 1.155],
  [1.16, .998], [1.075, yBaseLado(1.075)]];
const pilarC = [[.79, yTopeLado(.79) + .004], [.845, yTopeLado(.845) + .004], [1.00, yTopeLado(1.0) + .004],
  [1.20, yTopeLado(1.20) + .004], [1.40, yTopeLado(1.40) + .004], [1.58, yBaseLado(1.58) + .004],
  [1.075, yBaseLado(1.075)], [1.16, .996], [1.00, 1.153], [.795, yTopeLado(.795) + .002]];

// ---------- parachoques: barrido de un perfil por una planta con esquinas curvas
/** filas = recorrido en planta [x,z]; columnas = perfil [salida, y]. Con cerrar, une los extremos al cuerpo. */
function barrido(grupo, mat, ruta, perfil, cerrar = false) {
  const filas = [], n = ruta.length, normales = [];
  for (let i = 0; i < n; i++) {
    const a = ruta[Math.max(0, i - 1)], b = ruta[Math.min(n - 1, i + 1)];
    let tx = b[0] - a[0], tz = b[1] - a[1];
    const l = Math.hypot(tx, tz) || 1;
    tx /= l; tz /= l;
    normales.push([tz, -tx]);     // normal exterior para rutas recorridas en sentido horario visto desde arriba
  }
  if (cerrar) filas.push(perfil.map(([, y]) => [ruta[0][0], y, ruta[0][1]]));
  for (let i = 0; i < n; i++) {
    const [nx, nz] = normales[i], x = ruta[i][0], z = ruta[i][1];
    filas.push(perfil.map(([out, y]) => [x + nx * out, y, z + nz * out]));
  }
  if (cerrar) filas.push(perfil.map(([, y]) => [ruta[n - 1][0], y, ruta[n - 1][1]]));
  return poner(grupo, superficie(filas), mat);
}
const simetrica = der => [...der.slice(1).reverse().map(([x, z]) => [-x, z]), ...der];
// Planta del parachoques delantero (de izquierda a derecha) y trasero (de derecha a izquierda).
// El perfil suma hasta 5,5 cm hacia afuera; la ruta queda algo por dentro del ancho del flanco.
const RUTA_F = simetrica([[0, -2.160], [.22, -2.159], [.46, -2.153], [.615, -2.138], [.695, -2.115],
  [.735, -2.080], [.752, -2.040], [.764, -1.995], [.770, -1.950], [.772, -1.900], [.772, -1.840], [.770, -1.780]]);
const RUTA_T = simetrica([[0, 2.160], [.22, 2.159], [.46, 2.153], [.615, 2.138], [.695, 2.115],
  [.735, 2.080], [.752, 2.040], [.768, 1.995], [.773, 1.950], [.774, 1.900], [.773, 1.840], [.770, 1.770],
  [.766, 1.700]]).reverse();
// Perfiles del parachoques: sobresale 5,5 cm, banda negra embutida a la altura de la moldura lateral y labio inferior.
const PERFIL_BUMPER = {
  alto: [[-.045, .558], [.012, .571], [.042, .564], [.055, .536], [.055, .512]],
  banda: [[.046, .509], [.038, .488], [.038, .465], [.046, .443]],
  medio: [[.055, .440], [.058, .398], [.057, .342], [.050, .292]],
  labio: [[.046, .290], [.042, .245], [.030, .195], [.008, .162], [-.060, .150]]
};
const RUTA_GIRO_D = [[.745, -2.160], [.770, -2.148], [.782, -2.112], [.784, -2.060]];
const COLA_D = [[.285, 2.160], [.60, 2.160], [.70, 2.162], [.762, 2.148], [.790, 2.108], [.800, 2.060]];

// ---------- carrocería y detalles exteriores
function construirExterior(g) {
  const blanco = new THREE.Group(), negro = new THREE.Group(), cromo = new THREE.Group();
  const luces = new THREE.Group(), vidrio = new THREE.Group(), vidrioInt = new THREE.Group();
  const vidrioFaros = new THREE.Group();

  // carrocería principal (abierta en cabina) y tapas de los extremos
  poner(blanco, crearCarroceria(), C.blanco);
  for (const z of [Z_F, Z_R]) {
    const sh = new THREE.Shape(contorno(z).map(p => new THREE.Vector2(p[0], p[1])));
    poner(blanco, new THREE.ShapeGeometry(sh), C.blanco, 0, 0, z);
  }
  // techo: superficie abombada en ambos sentidos (punto más alto 1,36 m en el centro)
  {
    const filas = [], nv = 12, nu = 12;
    for (let iv = 0; iv <= nv; iv++) {
      const z = lerp(Z_PAR_T, Z_LUN_T, iv / nv), w = anchoTecho(z), fila = [];
      for (let iu = 0; iu <= nu; iu++) { const u = -1 + 2 * iu / nu; fila.push([u * w, yTecho(u * w, z), z]); }
      filas.push(fila);
    }
    poner(blanco, superficie(filas), C.blanco);
  }
  // parabrisas y luneta exteriores (vidrio ahumado, cara exterior)
  poner(vidrio, orientar(geoParabrisas(), 0, .35, -.9), C.vidrio);
  poner(vidrio, orientar(geoLuneta(), 0, .9, .45), C.vidrio);
  // capa interior casi transparente del parabrisas y la luneta para la vista desde la cabina
  poner(vidrioInt, geoParabrisas(.965, .007), C.vidrio);
  poner(vidrioInt, geoLuneta(.96, .007), C.vidrio);
  // ventanas laterales (vidrio ahumado) y pilar C ancho con quiebre Hofmeister
  for (const s of [-1, 1]) {
    const vd = mallaLateral(vidrio, geoPanelLateral(ventanaDelantera), s, .003, C.vidrio);
    orientar(vd.geometry, s, 0, 0);
    const vt = mallaLateral(vidrio, geoPanelLateral(ventanaTrasera), s, .003, C.vidrio);
    orientar(vt.geometry, s, 0, 0);
    mallaLateral(blanco, geoPanelLateral(pilarC), s, .006, C.blanco);
  }
  // pilares A blancos, rieles de techo y molduras negras del invernadero
  for (const s of [-1, 1]) {
    barra(blanco, [s * .752, yBaseLado(-.80) + .012, -.80], [s * .547, 1.294, -.094], .060, .056, C.blanco);
    const zsT = [Z_PAR_T, .14, .375, .61, Z_LUN_T];
    for (let i = 0; i < zsT.length - 1; i++) {
      const a = zsT[i], b = zsT[i + 1];
      barra(blanco, [s * (anchoTecho(a) + .004), bordeTecho(a) + .006, a],
        [s * (anchoTecho(b) + .004), bordeTecho(b) + .006, b], .048, .044, C.blanco);
    }
    // sello superior del vidrio (bajo el riel de techo)
    for (let i = 0; i < zsT.length - 1; i++) {
      const a = zsT[i] + .006, b = zsT[i + 1] - .006;
      barra(negro, [s * (xLado(a, yTopeLado(a)) + .004), yTopeLado(a) - .005, a],
        [s * (xLado(b, yTopeLado(b)) + .004), yTopeLado(b) - .005, b], .028, .022, C.negro);
    }
    // sello del pilar A
    barra(negro, [s * (xLado(-.655, yBaseLado(-.655) + .006) + .004), yBaseLado(-.655) + .006, -.655],
      [s * (xLado(-.108, yTopeLado(-.108) - .006) + .004), yTopeLado(-.108) - .006, -.108], .024, .020, C.negro);
    // divisor entre ventana delantera y cuarto trasero
    barra(negro, [s * (xLado(.365, yBaseLado(.365) + .004) + .004), yBaseLado(.365) + .004, .365],
      [s * (xLado(.353, yTopeLado(.353) - .004) + .004), yTopeLado(.353) - .004, .353], .030, .026, C.negro);
    // marco trasero del cuarto (dibuja el quiebre Hofmeister)
    const qb = [[.793, yTopeLado(.793) - .004], [1.00, 1.153], [1.162, .997], [1.075, yBaseLado(1.075) + .004]];
    for (let i = 0; i < qb.length - 1; i++) {
      const a = qb[i], b = qb[i + 1];
      barra(negro, [s * (xLado(a[0], a[1]) + .004), a[1], a[0]], [s * (xLado(b[0], b[1]) + .004), b[1], b[0]],
        .024, .022, C.negro);
    }
    // sello inferior del vidrio y cinturón cromado fino
    const zsB = [-.675, -.3, .05, .37, .72, 1.02, 1.10];
    for (let i = 0; i < zsB.length - 1; i++) {
      const a = zsB[i], b = zsB[i + 1];
      barra(negro, [s * (xLado(a, yBaseLado(a) + .003) + .004), yBaseLado(a) + .003, a],
        [s * (xLado(b, yBaseLado(b) + .003) + .004), yBaseLado(b) + .003, b], .030, .024, C.negro);
      barra(cromo, [s * (xLado(a, yBaseLado(a) + .020) + .005), yBaseLado(a) + .020, a],
        [s * (xLado(b, yBaseLado(b) + .020) + .005), yBaseLado(b) + .020, b], .010, .012, C.cromo);
    }
  }
  // espejos exteriores: carcasa del color de la carrocería (extremo exterior en x = ±0,855)
  for (const s of [-1, 1]) {
    poner(blanco, rectRedondeado(.155, .088, .036, .100), C.blanco, s * .805, .938, -.585, 0, Math.PI / 2, 0);
    caja(negro, .095, .062, .006, C.espejo, s * .805, .940, -.506);
    caja(negro, .050, .022, .010, C.negro, s * .805, .900, -.508);
    caja(blanco, .075, .032, .060, C.blanco, s * .782, .900, -.572);
  }
  // pasos de ruedas: forro negro y labio del guardabarros ceñido a la rueda (hueco ~5 cm)
  for (const zA of [Z_EJE_D, Z_EJE_T]) for (const s of [-1, 1]) {
    poner(negro, new THREE.CylinderGeometry(.352, .352, .28, 18, 1, true, 0, Math.PI), C.negro,
      s * .700, R_RUEDA, zA, 0, 0, Math.PI / 2);
    const filas = [];
    for (let i = 0; i <= 20; i++) {
      const a = Math.PI * i / 20, rr = R_PASO - .004;
      const y = R_RUEDA + rr * Math.sin(a), z = zA + rr * Math.cos(a), w = anchoCuerpo(z);
      filas.push([[s * (w - .030), y, z], [s * (w - .008), y + .004, z], [s * (w + .004), y + .002, z]]);
    }
    poner(blanco, superficie(filas), C.blanco);
  }

  // parachoques delantero y trasero: volumen redondeado que sobresale del cuerpo
  for (const ruta of [RUTA_F, RUTA_T]) {
    barrido(blanco, C.blanco, ruta, PERFIL_BUMPER.alto, true);
    barrido(negro, C.negro, ruta, PERFIL_BUMPER.banda, true);
    barrido(blanco, C.blanco, ruta, PERFIL_BUMPER.medio, true);
    barrido(blanco, C.blanco, ruta, PERFIL_BUMPER.labio, true);
  }
  // parachoques delantero: toma de aire inferior y antinieblas
  poner(negro, rectRedondeado(.72, .086, .022, .018), C.negro, 0, .205, -2.196);
  for (const y of [.186, .205, .224]) caja(negro, .66, .006, .006, C.gris, 0, y, -2.208);
  for (const s of [-1, 1]) {
    aro(cromo, .041, .007, C.cromo, s * .565, .212, -2.196, 0, 0, 0, 18, 6);
    cil(luces, .036, .010, C.luzBlanca, s * .565, .212, -2.198, Math.PI / 2, 0, 0, 16);
    // rejilla pequeña de freno junto al antiniebla
    caja(negro, .075, .030, .010, C.negro, s * .455, .200, -2.199, 0, s * .10, 0);
  }
  // parachoques trasero: salida de escape doble a la izquierda
  for (const x of [-.37, -.295]) {
    cil(cromo, .029, .13, C.cromo, x, .198, 2.152, Math.PI / 2, 0, 0, 16, .032, true);
    cil(negro, .025, .004, C.escapeDentro, x, .198, 2.215, Math.PI / 2, 0, 0, 12);
  }

  // ---------- frente: faros rectangulares con dos proyectores redondos, ámbar envolvente y riñones
  for (const s of [-1, 1]) {
    const hx = s * .472, hy = .701;
    poner(negro, rectRedondeado(.535, .142, .022, .020), C.negro, hx, hy, -2.166);
    poner(negro, rectRedondeado(.505, .116, .016, .010), C.escapeDentro, hx, hy, -2.176);
    for (const dx of [-.128, .128]) {
      const px = hx + dx;
      aro(cromo, .050, .008, C.cromo, px, hy, -2.183, 0, 0, 0, 20, 6);
      cil(luces, .040, .008, C.luzBlanca, px, hy, -2.182, Math.PI / 2, 0, 0, 18);
      // lente abombada del proyector, sin pupila oscura
      esfera(luces, .020, C.luzBlanca, px, hy, -2.184, 1, 1, .30, 12, 6);
    }
    // vidrio oscuro y casi transparente del faro (material propio para que se lea el bloque negro)
    poner(vidrioFaros, rectRedondeado(.512, .124, .020, .007), C.vidrioFaro, hx, hy, -2.188);
    // direccional ámbar que envuelve la esquina
    const rutaGiro = s > 0 ? RUTA_GIRO_D : RUTA_GIRO_D.map(([x, z]) => [-x, z]).reverse();
    barrido(luces, C.luzAmbar, rutaGiro, [[.004, .632], [.010, .705], [.010, .770], [.004, .776]]);
  }
  // parrilla doble de riñones: 17 x 11 cm cada una, marco cromado y barras negras
  for (const s of [-1, 1]) {
    const kx = s * .098, ky = .708;
    poner(cromo, rectRedondeado(.170, .112, .020, .018), C.cromo, kx, ky, -2.166);
    poner(negro, rectRedondeado(.150, .092, .014, .020), C.escapeDentro, kx, ky, -2.172);
    for (let i = -2; i <= 2; i++) caja(negro, .009, .092, .010, C.negro, kx + i * .025, ky, -2.178);
  }

  // ---------- cola: farolas limpias que envuelven la esquina, placa en el baúl y tercera luz
  for (const s of [-1, 1]) {
    const ruta = s > 0 ? [...COLA_D].reverse() : COLA_D.map(([x, z]) => [-x, z]);
    barrido(luces, C.luzRoja, ruta, [[.006, .676], [.014, .735], [.008, .801]]);
    barrido(luces, C.luzAmbar, ruta, [[.008, .799], [.014, .836], [.006, .845]]);
    // reversa blanca dentro del rojo, sobre la cara trasera
    caja(luces, .110, .060, .006, C.luzReversa, s * .385, .728, 2.180);
  }
  caja(negro, .40, .145, .010, C.negro, 0, .752, 2.163);
  caja(luces, .34, .108, .008, C.placa, 0, .752, 2.169);
  caja(negro, .46, .020, .016, C.negro, 0, .842, 2.160);
  // tercera luz de freno sobre la luneta, inclinada como el vidrio
  {
    caja(negro, .58, .036, .022, C.negro, 0, 1.258, 1.035, .48);
  }

  // ---------- molduras laterales: pliegue, faldón, manijas, uniones de puertas
  for (const s of [-1, 1]) {
    // moldura negra de puerta a la altura de la banda de los parachoques (4,6 cm de alto)
    const zm = [-.99, -.50, 0, .50, .94], yM = .476;
    for (let i = 0; i < zm.length - 1; i++) {
      const a = zm[i], b = zm[i + 1];
      barra(negro, [s * (xEnCostado(a, yM) + .004), yM, a], [s * (xEnCostado(b, yM) + .004), yM, b], .012, .046, C.negro);
    }
    // manijas de puerta a la altura del pliegue de hombro
    caja(negro, .016, .030, .145, C.negro, s * (xEnCostado(.38, altoBorde(.38) - .066) + .006), altoBorde(.38) - .066, .38);
    caja(negro, .010, .014, .11, C.gris, s * (xEnCostado(.38, altoBorde(.38) - .066) + .014), altoBorde(.38) - .066, .38);
    // uniones de puertas y portón
    for (const z of [-.60, .80]) {
      const zs = [yBaseLado(z), .72, .50, .28];
      for (let i = 0; i < zs.length - 1; i++) {
        const z0 = z + (i === 0 ? .02 : 0) + (1 - i / 3) * (z > 0 ? -.015 : .012);
        const z1 = z + (1 - (i + 1) / 3) * (z > 0 ? -.015 : .012);
        barra(negro, [s * (xEnCostado(z0, zs[i]) + .002), zs[i], z0], [s * (xEnCostado(z1, zs[i + 1]) + .002), zs[i + 1], z1],
          .008, .007, C.negro);
      }
    }
    // uniones del capó (siguen la superficie) y del baúl
    const capH = [[-.84, -.66], [-1.30, -.65], [-1.75, -.64], [-2.095, -.63]];
    for (let i = 0; i < capH.length - 1; i++) {
      const [z0, x0] = capH[i], [z1, x1] = capH[i + 1];
      barra(negro, [s * x0, yTapa(x0, z0) + .002, z0], [s * x1, yTapa(x1, z1) + .002, z1], .006, .004, C.negro);
    }
    const colaH = [[1.605, .665], [1.86, .660], [2.075, .640], [2.125, .595]];
    for (let i = 0; i < colaH.length - 1; i++) {
      const [z0, x0] = colaH[i], [z1, x1] = colaH[i + 1];
      barra(negro, [s * x0, yTapa(x0, z0) + .002, z0], [s * x1, yTapa(x1, z1) + .002, z1], .006, .004, C.negro);
    }
  }
  // línea delantera del capó y línea trasera del baúl + labio marcado
  for (let i = 0; i < 10; i++) {
    const xa = lerp(-.63, .63, i / 10), xb = lerp(-.63, .63, (i + 1) / 10);
    barra(negro, [xa, yTapa(xa, -2.098) + .002, -2.098], [xb, yTapa(xb, -2.098) + .002, -2.098], .006, .004, C.negro);
    barra(negro, [xa, yTapa(xa, -0.828) + .002, -.828], [xb, yTapa(xb, -0.828) + .002, -.828], .006, .004, C.negro);
    barra(negro, [xa, yTapa(xa, 1.598) + .002, 1.598], [xb, yTapa(xb, 1.598) + .002, 1.598], .006, .004, C.negro);
    barra(negro, [xa, yTapa(xa, 2.085) + .002, 2.085], [xb, yTapa(xb, 2.085) + .002, 2.085], .006, .004, C.negro);
    // borde del baúl: labio bajo y continuo, apoyado en la tapa
    const xl = lerp(-.60, .60, i / 10), xr = lerp(-.60, .60, (i + 1) / 10);
    barra(blanco, [xl, yTapa(xl, 2.12) + .004, 2.12], [xr, yTapa(xr, 2.12) + .004, 2.12], .010, .026, C.blanco);
  }
  // rejilla del cowl y plumillas
  caja(negro, 1.46, .020, .07, C.negro, 0, altoBorde(-.80) + .010, -.785);
  barra(negro, puntoParabrisas(-.60, .06, .014), puntoParabrisas(-.06, .17, .014), .012, .008, C.negro);
  barra(negro, puntoParabrisas(-.02, .06, .014), puntoParabrisas(.58, .17, .014), .012, .008, C.negro);

  // fundido por materiales: un dibujo por grupo estático
  const mBlanco = fundir(blanco, .30); mBlanco.name = 'carroceria'; g.add(mBlanco);
  const mNegro = fundir(negro, .76); mNegro.name = 'plasticos'; g.add(mNegro);
  const matCromo = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .22, metalness: .9, side: THREE.DoubleSide });
  const mCromo = fusionar(cromo, matCromo); mCromo.name = 'cromados'; g.add(mCromo);
  const mLuces = fundir(luces, .26); mLuces.name = 'luces'; g.add(mLuces);
  const matVidrio = new THREE.MeshStandardMaterial({
    vertexColors: true, transparent: true, opacity: .55, roughness: .07, metalness: .1,
    side: THREE.FrontSide, depthWrite: false
  });
  const mVidrio = fusionar(vidrio, matVidrio); mVidrio.name = 'vidrios'; mVidrio.renderOrder = 3; g.add(mVidrio);
  const matVidrioInt = new THREE.MeshStandardMaterial({
    color: 0x1a2226, transparent: true, opacity: .05, roughness: .05, metalness: 0,
    side: THREE.DoubleSide, depthWrite: false
  });
  const mVidrioInt = fusionar(vidrioInt, matVidrioInt); mVidrioInt.name = 'vidrioCabina'; mVidrioInt.renderOrder = 2;
  g.add(mVidrioInt);
  // vidrio de los faros: casi transparente para dejar ver el bloque negro y los proyectores
  const matVidrioFaros = new THREE.MeshStandardMaterial({
    vertexColors: true, transparent: true, opacity: .22, roughness: .04, metalness: .15,
    side: THREE.FrontSide, depthWrite: false
  });
  const mVidrioFaros = fusionar(vidrioFaros, matVidrioFaros); mVidrioFaros.name = 'vidriosFaros';
  mVidrioFaros.renderOrder = 3; g.add(mVidrioFaros);
  // sin recepción de sombra propia: el cuerpo es de doble cara y el mapa de sombras deja ruido en las superficies blancas
  for (const m of [mBlanco, mNegro, mCromo, mLuces]) m.receiveShadow = false;
}

// ---------- interior y conductor
const PERFIL_TABLERO = [[-.805, .878], [-.73, .893], [-.62, .915], [-.52, .925], [-.455, .924], [-.43, .913],
  [-.425, .884], [-.445, .838], [-.49, .80], [-.56, .775], [-.66, .76]];
const PERFIL_VISERA = [[-.61, .918], [-.54, .953], [-.475, .992], [-.415, 1.014], [-.385, 1.012], [-.378, .992]];
function barridoPerfil(perfil, x0, x1, nx, fY, fZ) {
  return perfil.map(([z, y]) => {
    const fila = [];
    for (let i = 0; i <= nx; i++) {
      const x = lerp(x0, x1, i / nx);
      fila.push([x, y + (fY ? fY(x) : 0), z + (fZ ? fZ(x) : 0)]);
    }
    return fila;
  });
}
const curvaTablero = x => -.012 * Math.pow(x / .735, 2);
const curvaCuadro = x => -.030 * Math.pow((x + .36) / .22, 2);
const zCuadro = x => -.428 + .030 * Math.pow((x + .36) / .2, 2);

function construirInterior(g, piloto) {
  const inte = new THREE.Group();
  // piso, túnel y consola central
  caja(inte, 1.46, .03, 2.34, C.tapiceria, 0, .176, .37);
  caja(inte, 1.42, .76, .03, C.interior, 0, .55, -.782);         // mampara cortafuegos
  caja(inte, 1.40, .62, .03, C.interior, 0, .52, 1.50);          // panel trasero
  caja(inte, .22, .20, 1.46, C.interior, 0, .29, .22);
  caja(inte, .20, .07, .86, C.asientoOsc, 0, .415, .07);
  caja(inte, .19, .055, .32, C.asiento, 0, .565, .40);
  // salpicadero: perfil barrido a lo ancho con caída suave hacia los extremos
  poner(inte, superficie(barridoPerfil(PERFIL_TABLERO, -.735, .735, 10, curvaTablero)), C.interior);
  // guantera y embellecedor
  caja(inte, .42, .10, .022, C.asientoOsc, .42, .838, -.446);
  caja(inte, .40, .014, .018, C.asiento, .42, .888, -.448);
  // visera del cuadro de instrumentos y respaldo curvo
  poner(inte, superficie(barridoPerfil(PERFIL_VISERA, -.585, -.135, 10, curvaCuadro)), C.interior);
  {
    const filas = [];
    for (const y of [.884, .925, .960, .992, 1.012]) {
      const fila = [];
      for (let i = 0; i <= 8; i++) { const x = lerp(-.545, -.175, i / 8); fila.push([x, y, zCuadro(x) - .004]); }
      filas.push(fila);
    }
    poner(inte, superficie(filas), C.gauge);
  }
  // cuadro BMW: dos relojes grandes con aro plateado, marcas blancas y agujas naranjas
  for (const [gx, aguja, tope] of [[-.44, -1.15, 1.9], [-.28, .75, 1.9]]) {
    const gy = .953, gz = zCuadro(gx);
    cil(inte, .044, .006, C.gauge, gx, gy, gz + .002, Math.PI / 2, 0, 0, 22);
    aro(inte, .045, .0045, C.plata, gx, gy, gz + .006, 0, 0, 0, 24, 6);
    for (let k = 0; k < 9; k++) {
      const a = -1.9 + k * tope * .24;
      caja(inte, .0035, .011, .002, C.luzBlanca, gx + Math.sin(a) * .034, gy + Math.cos(a) * .034, gz + .007,
        0, 0, -a);
    }
    caja(inte, .004, .035, .003, C.aguja, gx + Math.sin(aguja) * .011, gy + Math.cos(aguja) * .011, gz + .010, 0, 0, -aguja);
    cil(inte, .007, .004, C.negro, gx, gy, gz + .010, Math.PI / 2, 0, 0, 10);
  }
  // consola central girada hacia el conductor
  const cs = new THREE.Group();
  cs.position.set(.085, .728, -.452); cs.rotation.set(.10, -.17, 0); inte.add(cs);
  caja(cs, .27, .40, .040, C.interior, 0, 0, 0);
  caja(cs, .25, .050, .012, C.negro, 0, .148, .026);
  for (const x of [-.075, -.025, .025, .075]) caja(cs, .034, .008, .010, C.gris, x, .148, .036);
  caja(cs, .20, .050, .012, C.asientoOsc, 0, .088, .028);
  caja(cs, .11, .028, .004, C.pantalla, 0, .090, .036);
  for (let i = 0; i < 4; i++) caja(cs, .018, .022, .008, C.asientoOsc, -.078 + i * .052, .036, .032);
  caja(cs, .22, .072, .014, C.asientoOsc, 0, -.045, .028);
  for (const x of [-.072, -.024, .024, .072]) cil(cs, .015, .014, C.gris, x, -.045, .040, Math.PI / 2, 0, 0, 12);
  caja(cs, .24, .022, .020, C.gris, 0, -.186, .026);
  caja(cs, .036, .026, .010, C.pinza, 0, .190, .032);
  // columna y palancas de la dirección
  tuboRecto(inte, [-.36, .902, -.52], [-.36, .885, -.36], .036, C.negro);
  caja(inte, .17, .022, .028, C.negro, -.36, .898, -.38);
  // túnel: palanca de cambios, freno de mano, botonera
  tuboRecto(inte, [0, .51, -.10], [0, .625, -.155], .013, C.negro);
  esfera(inte, .030, C.asientoOsc, 0, .642, -.16, 1, .9, 1, 12, 8);
  esfera(inte, .017, C.plata, 0, .664, -.164, 1, .45, 1, 8, 6);
  caja(inte, .10, .03, .16, C.asientoOsc, 0, .445, -.10);
  tuboRecto(inte, [.072, .50, .08], [.072, .575, .27], .013, C.negro);
  esfera(inte, .018, C.asientoOsc, .072, .582, .275, 1, 1, 1.2, 8, 6);
  // puertas: tarjeta interior, remate superior que tapa el borde blanco, apoyabrazos y altavoz
  for (const s of [-1, 1]) {
    const zs = [-.76, -.45, 0, .45, .9, 1.10], zq = [1.10, 1.28, 1.46];
    const tarjeta = (lista, y0, y1) => {
      const filas = [];
      for (const z of lista) {
        const x = s * (anchoCuerpo(z) - .148), yh = altoBorde(z), fila = [];
        for (const t of [0, .3, .6, .85, 1]) fila.push([x, lerp(y0 ?? .225, (y1 ?? (yh - .010)), t), z]);
        filas.push(fila);
      }
      return superficie(filas);
    };
    poner(inte, tarjeta(zs), C.interior);
    poner(inte, tarjeta(zq), C.interior);
    const filasT = [];
    for (const z of zs) {
      const w = anchoCuerpo(z), yh = altoBorde(z);
      filasT.push([[s * (w - .152), yh + .004, z], [s * (w - .090), yh + .006, z], [s * (w - .034), yh + .002, z]]);
    }
    poner(inte, superficie(filasT), C.interior);
    // apoyabrazos, tirador y altavoz
    caja(inte, .062, .055, .56, C.asientoOsc, s * (anchoCuerpo(.15) - .116), .612, .12);
    caja(inte, .066, .028, .18, C.asiento, s * (anchoCuerpo(-.02) - .114), .648, -.02);
    caja(inte, .030, .022, .15, C.plata, s * (anchoCuerpo(-.22) - .130), .742, -.24);
    cil(inte, .062, .012, C.asientoOsc, s * (anchoCuerpo(-.46) - .152), .345, -.46, 0, 0, Math.PI / 2, 16);
    cil(inte, .022, .014, C.gris, s * (anchoCuerpo(-.46) - .154), .345, -.46, 0, 0, Math.PI / 2, 12);
    caja(inte, .012, .022, .05, C.asientoOsc, s * (anchoCuerpo(.30) - .112), .650, .32);
  }
  // asientos delanteros deportivos
  for (const x of [-.36, .36]) {
    const zs = .20;
    caja(inte, .46, .10, .50, C.asiento, x, .475, zs);
    for (const dx of [-1, 1]) caja(inte, .075, .075, .48, C.asientoOsc, x + dx * .195, .555, zs);
    caja(inte, .29, .024, .40, C.asientoClaro, x, .532, zs);
    caja(inte, .42, .52, .10, C.asiento, x, .785, zs + .295, .16);
    for (const dx of [-1, 1]) caja(inte, .075, .50, .135, C.asientoOsc, x + dx * .195, .785, zs + .295, .16);
    caja(inte, .26, .38, .018, C.asientoClaro, x, .81, zs + .248, .16);
    caja(inte, .25, .17, .14, C.asientoOsc, x, 1.065, zs + .275, .12);
  }
  // banqueta trasera, bandeja y cinturones
  caja(inte, 1.22, .10, .44, C.asiento, 0, .48, 1.02);
  caja(inte, .98, .02, .34, C.asientoClaro, 0, .532, 1.02);
  caja(inte, 1.22, .40, .10, C.asiento, 0, .735, 1.24, .22);
  caja(inte, .24, .10, .05, C.interior, 0, .61, 1.225, .22);
  caja(inte, 1.30, .03, .24, C.interior, 0, .905, 1.44);
  for (const x of [-.42, .42]) caja(inte, .04, .014, .18, C.negro, x, .922, 1.42);
  // techo interior gris claro y pilares grises: material propio sin sombreado para que no se vean verde oliva
  const alto = new THREE.Group();
  {
    const filas = [], nv = 10, nu = 12;
    for (let iv = 0; iv <= nv; iv++) {
      const z = lerp(Z_PAR_T - .004, Z_LUN_T + .002, iv / nv), zc = clamp(z, Z_PAR_T, Z_LUN_T);
      const w = anchoTecho(zc) * .995, fila = [];
      for (let iu = 0; iu <= nu; iu++) { const u = -1 + 2 * iu / nu; fila.push([u * w, yTecho(u * w, zc) - .025, z]); }
      filas.push(fila);
    }
    poner(alto, superficie(filas), C.techo);
    // cabecera delantera gris clara (continúa el techo) y trasera gris oscura
    for (const [za, zb, mat] of [[Z_PAR_T - .014, -.035, C.techo], [Z_LUN_T - .015, Z_LUN_T + .002, C.pilar]]) {
      const filasC = [];
      for (let iv = 0; iv <= 3; iv++) {
        const z = lerp(za, zb, iv / 3), zc = clamp(z, Z_PAR_T, Z_LUN_T), w = anchoTecho(zc) * .995, fila = [];
        for (let iu = 0; iu <= nu; iu++) { const u = -1 + 2 * iu / nu; fila.push([u * w, yTecho(u * w, zc) - .027, z]); }
        filasC.push(fila);
      }
      poner(alto, superficie(filasC), mat);
    }
  }
  // pilares A y C interiores y rieles del techo, gris oscuro
  for (const s of [-1, 1]) {
    barra(alto, [s * .744, .871, -.795], [s * .539, 1.288, -.090], .064, .064, C.pilar);
    mallaLateral(alto, geoPanelLateral(pilarC), s, -.045, C.pilar);
    const zsT = [Z_PAR_T, .14, .375, .61, Z_LUN_T];
    for (let i = 0; i < zsT.length - 1; i++) {
      const a = zsT[i], b = zsT[i + 1];
      barra(alto, [s * (anchoTecho(a) - .014), bordeTecho(a) - .014, a],
        [s * (anchoTecho(b) - .014), bordeTecho(b) - .014, b], .034, .034, C.pilar);
    }
    // parasol plegado gris claro
    caja(alto, .28, .016, .11, C.techo, s * .26, 1.286, .025, -.06 * s, 0, 0);
  }
  // retrovisor interior, luz de cortesía
  tuboRecto(inte, [0, 1.302, -.075], [0, 1.272, -.058], .010, C.negro);
  caja(inte, .17, .042, .022, C.negro, 0, 1.258, -.055);
  caja(inte, .155, .032, .004, C.espejo, 0, 1.258, -.043);
  caja(alto, .08, .016, .06, C.techo, 0, 1.318, .30);
  const mInte = fundir(inte, .80); mInte.name = 'interior'; mInte.receiveShadow = false; g.add(mInte);
  // el techo y los pilares se pintan planos para que conserven su gris dentro de la sombra de la cabina
  const matAlto = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const mAlto = fusionar(alto, matAlto); mAlto.name = 'techoYPilares';
  mAlto.receiveShadow = false; mAlto.castShadow = false; g.add(mAlto);

  // conductor: casco, cabeza y torso (se oculta en la cámara de casco)
  const pc = new THREE.Group();
  tuboRecto(pc, [-.36, .58, .28], [-.36, .90, .22], .150, C.manga);
  tuboRecto(pc, [-.535, .925, .18], [-.185, .925, .18], .068, C.manga);
  esfera(pc, .145, C.manga, -.36, .68, .26, 1.1, 1, 0.9, 12, 8);
  cil(pc, .050, .09, C.piel, -.36, 1.00, .15, 0, 0, 0, 12);
  const cab = new THREE.Group();
  cab.position.set(-.36, 1.075, .14);
  poner(cab, new THREE.SphereGeometry(.132, 20, 14), C.casco, 0, 0, 0, 0, 0, 0, 1, 1.04, 1.08);
  const geoVisor = new THREE.SphereGeometry(.135, 16, 10, Math.PI * 1.15, Math.PI * .7, Math.PI * .34, Math.PI * .28);
  poner(cab, geoVisor, C.visor, 0, .005, -.005, 0, 0, 0, 1, 1.04, 1.08);
  caja(cab, .055, .018, .25, C.luzRoja, 0, .136, .01);
  caja(cab, .26, .018, .05, M(0x1d4d8f, .5), 0, -.005, 0);
  pc.add(cab);
  const mPiloto = fundir(pc, .66); mPiloto.name = 'conductor'; mPiloto.receiveShadow = false; piloto.add(mPiloto);
}
/** Segmento cilíndrico con extremos redondeados (para columnas, palancas y tubos). */
function tuboRecto(g, a, b, r, mat, seg = 10) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), l = d.length();
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, Math.max(.01, l), 4, seg), mat);
  m.position.copy(A).add(B).multiplyScalar(.5);
  m.quaternion.setFromUnitVectors(ARRIBA, d.normalize());
  m.castShadow = true;
  g.add(m);
  return m;
}

// ---------- ruedas (16-17"): neumático perfilado, llanta con radios anchos y disco de freno grande
function crearRueda(lado) {
  const s = lado, g = new THREE.Group();
  const perfil = [
    [.218, -.092], [.262, -.100], [.295, -.098], [.309, -.086], [.315, -.062], [.315, -.03], [.312, 0],
    [.315, .03], [.315, .062], [.309, .086], [.295, .098], [.262, .100], [.218, .092]
  ].map(p => new THREE.Vector2(p[0], p[1]));
  const geoT = new THREE.LatheGeometry(perfil, 30);
  geoT.rotateZ(Math.PI / 2);
  poner(g, geoT, C.goma);
  // llanta, labio y garganta
  const geoAro = new THREE.CylinderGeometry(.207, .207, .155, 24, 1, true);
  geoAro.rotateZ(Math.PI / 2);
  poner(g, geoAro, C.plata);
  aro(g, .204, .011, C.plata, s * .094, 0, 0, 0, Math.PI / 2, 0, 28, 8);
  // cinco radios anchos
  for (let i = 0; i < 5; i++) {
    const a = i * TAU / 5 + .31, rc = .124;
    poner(g, new THREE.BoxGeometry(.034, .168, .060), C.plata, s * .086, Math.cos(a) * rc, Math.sin(a) * rc, a);
  }
  // buje, tapa y birlos
  const geoHub = new THREE.CylinderGeometry(.062, .062, .050, 18);
  geoHub.rotateZ(Math.PI / 2);
  poner(g, geoHub, C.plata, s * .080, 0, 0);
  const geoCap = new THREE.CylinderGeometry(.030, .030, .014, 14);
  geoCap.rotateZ(Math.PI / 2);
  poner(g, geoCap, C.negro, s * .106, 0, 0);
  for (let i = 0; i < 5; i++) {
    const a = i * TAU / 5 + .94;
    cil(g, .007, .010, C.negro, s * .105, Math.cos(a) * .044, Math.sin(a) * .044, 0, 0, Math.PI / 2, 8);
  }
  // disco de freno grande y pinza roja
  const geoDisco = new THREE.CylinderGeometry(.168, .168, .018, 26);
  geoDisco.rotateZ(Math.PI / 2);
  poner(g, geoDisco, C.disco, s * .040, 0, 0);
  poner(g, new THREE.BoxGeometry(.052, .080, .062), C.pinza, s * .046, Math.cos(2.25) * .122, Math.sin(2.25) * .122, 2.25);
  const malla = fusionar(g, new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: .5, metalness: .14, side: THREE.DoubleSide
  }));
  malla.receiveShadow = false;
  return malla;
}

// ---------- guante negro cerrado sobre el aro (eje X radial, Y tangente, Z hacia el conductor)
function crearGuante(nombre) {
  const t = new THREE.Group();
  esfera(t, .034, C.guante, .012, 0, .012, 1.0, 1.22, 1.02, 12, 8);      // dorso de la mano
  esfera(t, .030, C.guante, .002, 0, .018, 1.0, 1.05, 1.0, 10, 7);       // palma cerrada sobre el aro
  for (let i = 0; i < 4; i++) {
    const y = -.029 + i * .0195;
    poner(t, new THREE.CapsuleGeometry(.0100, .026, 3, 7), C.guante, -.015, y, .022, Math.PI / 2, 0, 0);
  }
  poner(t, new THREE.CapsuleGeometry(.0105, .020, 3, 7), C.guante, .006, -.040, .028, Math.PI / 2, 0, -.4);
  const m = fusionar(t, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .84 }));
  m.name = nombre; m.receiveShadow = false;
  return m;
}

// ---------- construcción del vehículo
export function crearE36() {
  const raiz = new THREE.Group(), g = new THREE.Group(), piloto = new THREE.Group();
  raiz.name = 'e36'; g.name = 'carroceriaG'; piloto.name = 'piloto';
  raiz.add(g); g.add(piloto);

  construirExterior(g);
  construirInterior(g, piloto);

  // freno: tercera luz de freno sobre la luneta, con material propio que cambia juego.js
  const matFreno = new THREE.MeshBasicMaterial({ color: 0x8e120e });
  const freno = new THREE.Mesh(new THREE.BoxGeometry(.56, .032, .022), matFreno);
  freno.name = 'freno';
  freno.position.set(0, 1.276, 1.012);
  freno.rotation.x = .48;
  g.add(freno);

  // ruedas: van colgadas de raíz para no inclinarse con la carrocería
  const ruedaDI = crearRueda(-1), ruedaDD = crearRueda(1), ruedaTI = crearRueda(-1), ruedaTD = crearRueda(1);
  ruedaDI.name = 'ruedaDelanteraIzq'; ruedaDD.name = 'ruedaDelanteraDer';
  ruedaTI.name = 'ruedaTraseraIzq'; ruedaTD.name = 'ruedaTraseraDer';
  const pivoteDI = new THREE.Group(), pivoteDD = new THREE.Group();
  pivoteDI.name = 'pivoteDelanteroIzq'; pivoteDD.name = 'pivoteDelanteroDer';
  pivoteDI.position.set(-VIA_X, R_RUEDA, Z_EJE_D); pivoteDD.position.set(VIA_X, R_RUEDA, Z_EJE_D);
  pivoteDI.add(ruedaDI); pivoteDD.add(ruedaDD);
  ruedaTI.position.set(-VIA_X, R_RUEDA, Z_EJE_T); ruedaTD.position.set(VIA_X, R_RUEDA, Z_EJE_T);
  raiz.add(pivoteDI, pivoteDD, ruedaTI, ruedaTD);

  // volante de tres radios completo, con la inclinación de la columna
  const VOL_C = new THREE.Vector3(-.36, .885, -.33);
  const ANG_COL = 25 * Math.PI / 180;
  const EJE_X = new THREE.Vector3(1, 0, 0);
  const EJE_Y = new THREE.Vector3(0, Math.cos(ANG_COL), -Math.sin(ANG_COL));
  const EJE_Zv = new THREE.Vector3(0, Math.sin(ANG_COL), Math.cos(ANG_COL));
  const RADIO_VOL = .185;
  const volanteG = new THREE.Group();
  volanteG.position.copy(VOL_C);
  volanteG.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(EJE_X, EJE_Y, EJE_Zv));
  const volConst = new THREE.Group();
  aro(volConst, RADIO_VOL, .019, C.volante, 0, 0, 0, 0, 0, 0, 32, 12);
  for (const a of [Math.PI, 0, -Math.PI / 2]) {
    caja(volConst, .155, .036, .024, C.volante, Math.cos(a) * .100, Math.sin(a) * .100, -.006, 0, 0, a);
    // refuerzo que une cada radio con el aro
    caja(volConst, .024, .052, .026, C.volante, Math.cos(a) * .168, Math.sin(a) * .168, -.004, 0, 0, a);
  }
  const geoHubV = new THREE.CylinderGeometry(.062, .056, .052, 18);
  geoHubV.rotateX(Math.PI / 2);
  poner(volConst, geoHubV, C.volanteCentro, 0, 0, -.004);
  caja(volConst, .058, .020, .008, C.gris, 0, 0, .025);
  const volanteMalla = fusionar(volConst, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .56, metalness: .08 }));
  volanteMalla.name = 'volante';
  volanteMalla.receiveShadow = false;
  volanteG.add(volanteMalla);
  g.add(volanteG);

  // brazos con cinemática inversa de dos huesos: manga gris, antebrazo de piel y guante negro sobre el aro
  const HOMBRO_I = new THREE.Vector3(-.545, .95, .16), HOMBRO_D = new THREE.Vector3(-.175, .95, .16);
  const L1 = .33, L2 = .36, R_BRAZO = .046;
  const matPiel = new THREE.MeshStandardMaterial({ color: 0xc59a78, roughness: .72 });
  const matManga = new THREE.MeshStandardMaterial({ color: 0x3a4046, roughness: .86 });
  // antebrazo de piel (~8 cm de diámetro en el codo) que afina hacia la muñeca
  const perfilAnte = [
    [.038, -.160], [.040, -.148], [.041, -.09], [.040, -.02], [.037, .045],
    [.033, .10], [.028, .135], [.025, .155], [.025, .160]
  ].map(p => new THREE.Vector2(p[0], p[1]));
  const geoAnte = new THREE.LatheGeometry(perfilAnte, 14);
  const brazoISup = new THREE.Mesh(new THREE.CapsuleGeometry(R_BRAZO, .29, 4, 12), matManga);
  const brazoDSup = brazoISup.clone();
  const brazoIAnt = new THREE.Mesh(geoAnte, matPiel), brazoDAnt = new THREE.Mesh(geoAnte, matPiel);
  brazoISup.name = 'brazoIzqSuperior'; brazoDSup.name = 'brazoDerSuperior';
  brazoIAnt.name = 'brazoIzqAntebrazo'; brazoDAnt.name = 'brazoDerAntebrazo';
  const manoIzq = crearGuante('manoIzq'), manoDer = crearGuante('manoDer');
  for (const m of [brazoISup, brazoDSup, brazoIAnt, brazoDAnt]) { m.castShadow = true; g.add(m); }
  g.add(manoIzq, manoDer);

  // estado interno de la animación (sin reservar memoria por cuadro)
  const ANG_BASE_I = 150 * Math.PI / 180, ANG_BASE_D = 30 * Math.PI / 180;
  const vTemp = new THREE.Vector3(), vTemp2 = new THREE.Vector3(), vTemp3 = new THREE.Vector3();
  const pManoI = new THREE.Vector3(), pManoD = new THREE.Vector3(), pCodoI = new THREE.Vector3(), pCodoD = new THREE.Vector3();
  const pFin = new THREE.Vector3(), pIni = new THREE.Vector3();
  const qVol = volanteG.quaternion.clone(), qMano = new THREE.Quaternion();
  let vPrevia = null, acelFiltrada = 0, direccion = 0, volanteAng = 0, giroRueda = 0, balanceo = 0, cabeceo = 0;

  function puntoAro(ang, destino) {
    const c = Math.cos(ang) * RADIO_VOL, s = Math.sin(ang) * RADIO_VOL;
    destino.set(VOL_C.x + c * EJE_X.x + s * EJE_Y.x, VOL_C.y + c * EJE_X.y + s * EJE_Y.y, VOL_C.z + c * EJE_X.z + s * EJE_Y.z);
    return destino;
  }
  function ubicarBrazo(malla, A, B, extra, largoNominal) {
    vTemp.subVectors(B, A);
    const d = vTemp.length();
    malla.position.copy(A).add(B).multiplyScalar(.5);
    malla.quaternion.setFromUnitVectors(ARRIBA, vTemp.normalize());
    malla.scale.set(1, (d + extra) / largoNominal, 1);
  }
  function resolverCodo(S, H, lado, destino) {
    vTemp.subVectors(H, S);
    let d = vTemp.length();
    if (d < 1e-5) { destino.copy(S); return; }
    vTemp.multiplyScalar(1 / d);
    const dc = clamp(d, Math.abs(L1 - L2) + .01, L1 + L2 - .002);
    const a = (L1 * L1 - L2 * L2 + dc * dc) / (2 * dc);
    const h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
    vTemp2.set(lado * .90, -1.0, .12);
    vTemp3.copy(vTemp2).addScaledVector(vTemp, -vTemp2.dot(vTemp));
    if (vTemp3.lengthSq() < 1e-8) {
      vTemp3.set(lado, -.4, .1);
      vTemp3.addScaledVector(vTemp, -vTemp3.dot(vTemp));
    }
    vTemp3.normalize();
    destino.copy(S).addScaledVector(vTemp, a).addScaledVector(vTemp3, h);
  }
  function actualizarBrazo(hombro, mano, lado, codo, mSup, mAnt) {
    resolverCodo(hombro, mano, lado, codo);
    // manga gris del hombro hasta un tercio del antebrazo, visible desde la cámara de casco
    pFin.lerpVectors(codo, mano, .48);
    ubicarBrazo(mSup, hombro, pFin, .10, .382);
    // antebrazo de piel desde dentro de la manga hasta la muñeca (el guante la tapa)
    pIni.lerpVectors(codo, mano, .42);
    ubicarBrazo(mAnt, pIni, mano, .012, .320);
  }

  function anima(est, dt) {
    const e = est || {};
    dt = Number.isFinite(dt) ? clamp(dt, 0, .05) : 0;
    const v = num(e.v), inc = num(e.inc), giroEnt = clamp(num(e.giro), -1, 1), angCarro = clamp(num(e.a), -1, 1);
    const gas = !!e.gas, frenoPedal = !!e.freno;

    // aceleración filtrada para el cabeceo: acelera sentándose atrás, frena cabeceando adelante
    if (vPrevia === null) vPrevia = v;
    const dv = dt > 1e-5 ? (v - vPrevia) / dt : 0;
    vPrevia = v;
    acelFiltrada = suave(acelFiltrada, clamp(dv, -15, 12), 14, dt);
    let objCabeceo = clamp(acelFiltrada * .0022, -.028, .022);
    if (gas) objCabeceo += .004;
    if (frenoPedal) objCabeceo -= .009;
    objCabeceo = clamp(objCabeceo, -.032, .026);
    cabeceo = suave(cabeceo, objCabeceo, 5, dt);

    // balanceo hacia afuera: inc positiva (izquierda) ladea a la derecha (rotación Z negativa)
    const objBalanceo = -clamp(inc * .085, -.0611, .0611);
    balanceo = suave(balanceo, objBalanceo, 5.5, dt);
    g.rotation.set(cabeceo, 0, balanceo);

    // dirección: giro del jugador, ayuda leve con inc si no hay giro y contravolante si desliza
    const vel = Math.abs(v), tope = .489 * (.30 + .70 / (1 + .08 * vel));
    const pesoInc = 1 - Math.min(1, Math.abs(giroEnt) / .30);
    const porGiro = giroEnt * tope;
    const porInc = clamp(inc * .30, -.17, .17) * pesoInc;
    const porDesliz = -angCarro * .20 * (1 - Math.min(1, Math.abs(giroEnt)));
    const objDireccion = clamp(porGiro + porInc + porDesliz, -.489, .489);
    direccion = suave(direccion, objDireccion, 7, dt);
    pivoteDI.rotation.y = direccion;
    pivoteDD.rotation.y = direccion;

    // volante proporcional a la dirección, con tope de 200 grados
    volanteAng = clamp(direccion * (3.49066 / .48869), -3.49066, 3.49066);
    volanteMalla.rotation.z = volanteAng;

    // las cuatro ruedas ruedan con el radio real
    giroRueda += v / R_RUEDA * dt;
    ruedaDI.rotation.x = ruedaTI.rotation.x = ruedaTD.rotation.x = ruedaDD.rotation.x = -giroRueda;

    // manos: acompañan al aro unos 43°; después se quedan deslizando sobre él
    const arrastre = clamp(volanteAng, -.75, .75);
    const angI = ANG_BASE_I + arrastre, angD = ANG_BASE_D + arrastre;
    puntoAro(angI, pManoI);
    puntoAro(angD, pManoD);
    manoIzq.position.copy(pManoI);
    manoDer.position.copy(pManoD);
    manoIzq.quaternion.copy(qVol).multiply(qMano.setFromAxisAngle(EJE_Z, angI));
    manoDer.quaternion.copy(qVol).multiply(qMano.setFromAxisAngle(EJE_Z, angD));
    actualizarBrazo(HOMBRO_I, pManoI, -1, pCodoI, brazoISup, brazoIAnt);
    actualizarBrazo(HOMBRO_D, pManoD, 1, pCodoD, brazoDSup, brazoDAnt);
  }

  // estado inicial: brazos y manos ya colocados sobre el aro
  anima({ v: 0, inc: 0, giro: 0, a: 0, gas: false, freno: false }, 0);

  return {
    id: 'e36', nombre: 'BMW E36',
    raiz, g, piloto,
    freno,
    faro: [0, .64, -2.1],
    medio: { ancho: .86, largo: 2.2 },
    fis: { acel: 7.6, vmax: 52, freno: 10.5, agarre: 10.4, giro: 4.2 },
    camara: { atras: 7.2, alto: 2.5, ojo: [-.36, 1.16, .12], ladeo: .1 },
    anima,
    // referencias adicionales para pruebas y depuración
    ruedas: { delanteraIzq: ruedaDI, delanteraDer: ruedaDD, traseraIzq: ruedaTI, traseraDer: ruedaTD },
    pivotes: { delanteroIzq: pivoteDI, delanteroDer: pivoteDD },
    volante: volanteMalla, volanteGrupo: volanteG, radioVolante: RADIO_VOL,
    manos: { izq: manoIzq, der: manoDer },
    brazos: { izqSup: brazoISup, derSup: brazoDSup, izqAnt: brazoIAnt, derAnt: brazoDAnt }
  };
}
