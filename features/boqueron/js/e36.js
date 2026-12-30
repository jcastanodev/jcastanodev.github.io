// BMW E36 coupé blanco: modelo y animación según el contrato de vehículo jugable.
// Mira hacia -Z, X+ es la derecha del conductor, Y arriba, origen a ras de piso.
import * as THREE from 'three';
import { fundir } from './vehiculos.js';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const suave = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const num = (v, d = 0) => (Number.isFinite(v) ? v : d);
const paso = (a, b, x) => Math.sin(Math.PI * clamp((x - a) / (b - a), 0, 1));

const ARRIBA = new THREE.Vector3(0, 1, 0);
const M = (color, roughness = .6, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
// Paleta de colores: en los grupos fundidos cada material solo aporta su color.
const C = {
  blanco: M(0xf2f2ee, .3), negro: M(0x151617, .78), goma: M(0x0e0e0f, .92), gris: M(0x3a3d41, .7),
  interior: M(0x24262a, .88), techo: M(0x8b8e91, .9), asiento: M(0x4b5057, .8), asientoOsc: M(0x2e3136, .8),
  asientoClaro: M(0x7b8087, .75), tapiceria: M(0x1e2023, .95), piel: M(0xc18a66, .72), chaqueta: M(0x2c3949, .82),
  casco: M(0xf0efe9, .28), visor: M(0x0b1015, .12), cromo: M(0xd2d5d7, .25, .9), plata: M(0xbbbfc2, .32, .7),
  disco: M(0x878c90, .45, .65), pinza: M(0xb3261e, .45, .2), luzBlanca: M(0xe9eded, .22),
  luzAmbar: M(0xe38b1c, .3), luzRoja: M(0xb31610, .3), luzRojaOsc: M(0x760d0b, .35), luzReversa: M(0xdedfd8, .35),
  placa: M(0xf0c21a, .55), espejo: M(0x1a2026, .06, .7), vidrio: M(0x24313b, .06, .2), vidrioFaro: M(0xdde7ea, .05, .1),
  volante: M(0x222427, .58), volanteCentro: M(0x35383c, .5), gauge: M(0x1c1f23, .45), escapeDentro: M(0x0b0b0c, .9)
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
function barra(g, a, b, ancho, fondo, mat) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), l = d.length();
  const m = new THREE.Mesh(new THREE.BoxGeometry(ancho, l, fondo), mat);
  m.position.copy(A).add(B).multiplyScalar(.5);
  m.quaternion.setFromUnitVectors(ARRIBA, d.normalize());
  m.castShadow = true;
  g.add(m);
  return m;
}
function tubo(g, a, b, r, mat, seg = 8) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), l = d.length();
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, Math.max(.01, l), 4, seg), mat);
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
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 3 });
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
const Z_F = -2.195, Z_R = 2.195, Z_EJE_D = -1.395, Z_EJE_T = 1.305;
const VIA_X = .705, R_RUEDA = .315, R_PASO = .375, Y_PISO = .165;
const ANCHO_MAX = .821;

// Perfil lateral del cuerpo inferior: ancho a media altura y altura del hombro.
const K_ANCHO = [
  [-2.195, .745], [-2.10, .782], [-1.95, .802], [-1.70, .816], [-1.395, .820], [-1.05, .816],
  [-.70, .819], [-.20, .820], [.40, .819], [.90, .821], [1.305, .820], [1.65, .812],
  [1.90, .795], [2.08, .772], [2.195, .745]
];
const K_HOMBRO = [
  [-2.195, .690], [-2.10, .728], [-1.90, .777], [-1.60, .818], [-1.30, .850], [-1.00, .875],
  [-.80, .890], [-.60, .899], [0, .904], [.70, .912], [1.30, .922], [1.55, .925],
  [1.80, .921], [2.00, .910], [2.12, .895], [2.195, .858]
];
const anchoCuerpo = z => Math.min(ANCHO_MAX, curva(z, K_ANCHO));
const altoHombro = z => curva(z, K_HOMBRO);
const cabina = z => paso(-.95, -.76, z) * (1 - paso(1.36, 1.50, z));
function altoPaso(z) {
  let y = Y_PISO;
  for (const zA of [Z_EJE_D, Z_EJE_T]) {
    const dz = z - zA;
    if (Math.abs(dz) < R_PASO) y = Math.max(y, R_RUEDA + Math.sqrt(R_PASO * R_PASO - dz * dz));
  }
  return y;
}
// Sección transversal completa (20 puntos, de centro inferior a centro del piso de cabina y de vuelta).
// El punto 1-2 forma el hueco de la rueda, y 3a/3b y 5a/5b duplicados hacen las aristas del hombro.
function seccion(z) {
  const w = anchoCuerpo(z), yh = altoHombro(z), ya = altoPaso(z), c = cabina(z);
  const yMid = ya + .55 * (yh - ya);
  const x6 = lerp(.42, .700, c), y6 = yh + .014;
  const x7 = lerp(0, .676, c), y7 = lerp(yh + .026, .335, c);
  const y8 = y7;
  return [
    [0, Y_PISO], [.575, Y_PISO], [.575, ya], [w, ya], [w, ya + .008], [w, yMid],
    [w * .965, yh - .012], [w * .93, yh + .006], [x6, y6], [x7, y7], [0, y8],
    [-x7, y7], [-x6, y6], [-w * .93, yh + .006], [-w * .965, yh - .012], [-w, yMid],
    [-w, ya + .008], [-w, ya], [-.575, ya], [-.575, Y_PISO]
  ];
}
function crearCarroceria() {
  const zs = [Z_F, Z_R];
  for (let z = Z_F; z <= Z_R + 1e-9; z += .085) zs.push(z);
  for (let i = 0; i <= 7; i++) zs.push(lerp(-.97, -.75, i / 7), lerp(1.35, 1.52, i / 7));
  for (const zA of [Z_EJE_D, Z_EJE_T]) {
    zs.push(zA - R_PASO - .0013, zA + R_PASO + .0013, zA - R_PASO + .0004, zA + R_PASO - .0004);
    for (let i = 0; i <= 16; i++) {
      const th = -Math.PI / 2 + Math.PI * i / 16;
      zs.push(zA + (R_PASO - .0006) * Math.cos(th));
    }
  }
  zs.sort((a, b) => a - b);
  const zl = [];
  for (const z of zs) {
    const zc = clamp(z, Z_F, Z_R);
    if (!zl.length || zc - zl[zl.length - 1] > .0003) zl.push(zc);
  }
  const P = [], I = [], NP = 20;
  zl.forEach(z => { for (const p of seccion(z)) P.push(p[0], p[1], z); });
  for (let i = 0; i < zl.length - 1; i++) for (let j = 0; j < NP; j++) {
    const a = i * NP + j, b = i * NP + (j + 1) % NP, c = a + NP, d = b + NP;
    I.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
}

// ---------- invernadero: techo, parabrisas, luneta, ventanas laterales y pilares
const K_XBASE = [[-.75, .746], [-.30, .752], [.20, .752], [.70, .748], [1.0, .744], [1.30, .729], [1.56, .700]];
const xBaseLado = z => curva(z, K_XBASE);
const yBaseLado = z => altoHombro(z) + .012;
function techoFila(z) {
  const v = clamp((z + .115) / .97, 0, 1), s = Math.sin(Math.PI * v);
  return { w: .552 + .022 * s, centro: 1.345 + .015 * s, borde: 1.31 + .015 * s };
}
function lineaTopeLado(z) {
  if (z <= -.07) {
    const t = clamp((z + .748) / .678, 0, 1);
    return [lerp(yBaseLado(-.748) + .004, 1.30, t), lerp(.746, .553, t)];
  }
  if (z <= .81) {
    const f = techoFila(z);
    return [f.borde, f.w];
  }
  const t = clamp((z - .81) / .74, 0, 1);
  return [lerp(1.30, .938, t), lerp(.554, .698, t)];
}
function xLado(z, y) {
  const yb = yBaseLado(z), xb = xBaseLado(z), [yt, xt] = lineaTopeLado(z);
  return lerp(xb, xt, clamp((y - yb) / Math.max(.02, yt - yb), 0, 1));
}
const yBordeVentana = z => yBaseLado(z) + .006;
const yTopeVentana = z => lineaTopeLado(z)[0] - .012;
function geoParabrisas() {
  const filas = [], nu = 10, nv = 4;
  for (let iv = 0; iv <= nv; iv++) {
    const v = iv / nv, fila = [];
    for (let iu = 0; iu <= nu; iu++) {
      const u = -1 + 2 * iu / nu, u2 = u * u;
      const yb = yBaseLado(-.748) + .014 + .016 * (1 - u2), yt = 1.302 + .032 * (1 - u2);
      const x = u * lerp(.744, .552, v), z = lerp(-.748, -.064, v) - .016 * Math.sin(Math.PI * v) * (1 - u2);
      const y = lerp(yb, yt, v) + .010 * Math.sin(Math.PI * v) * (1 - u2);
      fila.push([x, y, z]);
    }
    filas.push(fila);
  }
  return superficie(filas);
}
function puntoParabrisas(u, v, extra = 0) {
  const u2 = u * u, yb = yBaseLado(-.748) + .014 + .016 * (1 - u2), yt = 1.302 + .032 * (1 - u2);
  const x = u * lerp(.744, .552, v), z = lerp(-.748, -.064, v) - .016 * Math.sin(Math.PI * v) * (1 - u2);
  const y = lerp(yb, yt, v) + .010 * Math.sin(Math.PI * v) * (1 - u2) + extra;
  return [x, y, z];
}
function geoLuneta() {
  const filas = [], nu = 10, nv = 5;
  for (let iv = 0; iv <= nv; iv++) {
    const v = iv / nv, fila = [];
    for (let iu = 0; iu <= nu; iu++) {
      const u = -1 + 2 * iu / nu, u2 = u * u;
      const yt = 1.300 + .030 * (1 - u2), yb = altoHombro(1.55) + .013 + .013 * (1 - u2);
      const x = u * lerp(.553, .696, v), z = lerp(.80, 1.55, v) + .020 * Math.sin(Math.PI * v) * (1 - u2);
      const y = lerp(yt, yb, v) + .010 * Math.sin(Math.PI * v) * (1 - u2);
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
  const m = poner(grupo, geo, mat);
  return m;
}
const ventanaFrente = [[-.692, yBordeVentana(-.692)], [-.085, yTopeVentana(-.085)], [.335, yTopeVentana(.335)], [.368, yBordeVentana(.368)]];
const kinkY = yBordeVentana(1.12);
const ventanaAtras = [[.395, yBordeVentana(.395)], [.362, yTopeVentana(.362)], [.785, yTopeVentana(.785)], [1.00, 1.142],
  [1.20, .990], [1.12, kinkY]];
const pilarC = [[.778, 1.289], [.84, 1.286], [1.552, altoHombro(1.552) + .013], [1.12, kinkY + .002],
  [1.20, .988], [1.00, 1.138]];

// ---------- carrocería y detalles exteriores
function construirExterior(g) {
  const blanco = new THREE.Group(), negro = new THREE.Group(), cromo = new THREE.Group();
  const luces = new THREE.Group(), vidrio = new THREE.Group();

  // carrocería principal y tapas de los extremos
  poner(blanco, crearCarroceria(), C.blanco);
  for (const z of [Z_F, Z_R]) {
    const pts = [];
    for (const p of seccion(z)) {
      const q = pts[pts.length - 1];
      if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-4) pts.push(p);
    }
    const sh = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
    poner(blanco, new THREE.ShapeGeometry(sh), C.blanco, 0, 0, z);
  }
  // techo: superficie abombada de un lado al otro y en el sentido de la marcha
  {
    const filas = [], nv = 10, nu = 10;
    for (let iv = 0; iv <= nv; iv++) {
      const z = lerp(-.115, .855, iv / nv), f = techoFila(z), fila = [];
      for (let iu = 0; iu <= nu; iu++) {
        const u = -1 + 2 * iu / nu;
        fila.push([u * f.w, f.centro - .035 * u * u, z]);
      }
      filas.push(fila);
    }
    poner(blanco, superficie(filas), C.blanco);
  }
  // parabrisas y luneta
  poner(vidrio, geoParabrisas(), C.vidrio);
  poner(vidrio, geoLuneta(), C.vidrio);
  // ventanas laterales y pilares C
  for (const s of [-1, 1]) {
    mallaLateral(vidrio, geoPanelLateral(ventanaFrente), s, .004, C.vidrio);
    mallaLateral(vidrio, geoPanelLateral(ventanaAtras), s, .004, C.vidrio);
    mallaLateral(blanco, geoPanelLateral(pilarC), s, .007, C.blanco);
  }
  // pilares A, rieles de techo y marcos de la luneta
  for (const s of [-1, 1]) {
    barra(blanco, [s * .748, yBaseLado(-.748) + .006, -.748], [s * .558, 1.268, -.098], .058, .052, C.blanco);
    const zsT = [-.08, .20, .48, .855];
    for (let i = 0; i < zsT.length - 1; i++) {
      const a = zsT[i], b = zsT[i + 1], fa = techoFila(a), fb = techoFila(b);
      barra(blanco, [s * (fa.w + .004), fa.borde - .004, a], [s * (fb.w + .004), fb.borde - .004, b], .05, .05, C.blanco);
    }
    const zsC = [.82, 1.03, 1.28, 1.552];
    for (let i = 0; i < zsC.length - 1; i++) {
      const a = zsC[i], b = zsC[i + 1], [ya, xa] = lineaTopeLado(a), [yb, xb] = lineaTopeLado(b);
      barra(blanco, [s * xa, ya, a], [s * xb, yb, b], .052, .048, C.blanco);
    }
    // divisor negro entre ventana delantera y cuarto trasero (coupe sin pilar B grueso)
    const xa = xLado(.362, yBordeVentana(.362)) + .006, xb = xLado(.368, yTopeVentana(.368)) + .006;
    barra(negro, [s * xa, yBordeVentana(.365), .365], [s * xb, yTopeVentana(.365), .365], .035, .032, C.negro);
    // molduras negras del borde inferior y superior de las ventanas
    const zsB = [-.70, -.2, .35, .85, 1.12, 1.50];
    for (let i = 0; i < zsB.length - 1; i++) {
      const a = zsB[i], b = zsB[i + 1];
      barra(negro, [s * (xLado(a, yBordeVentana(a)) + .004), yBordeVentana(a), a],
        [s * (xLado(b, yBordeVentana(b)) + .004), yBordeVentana(b), b], .026, .028, C.negro);
    }
    // cinturón cromado fino sobre el borde de la ventana
    for (let i = 0; i < zsB.length - 1; i++) {
      const a = zsB[i], b = zsB[i + 1];
      if (i > 3) break;
      barra(cromo, [s * (xLado(a, yBordeVentana(a)) + .005), yBordeVentana(a) + .018, a],
        [s * (xLado(b, yBordeVentana(b)) + .005), yBordeVentana(b) + .018, b], .014, .012, C.cromo);
    }
  }
  // espejos exteriores (el ancho total 1.71 lo marcan las carcasas)
  for (const s of [-1, 1]) {
    esfera(blanco, .05, C.blanco, s * .8275, .955, -.535, .55, .8, 1.2, 14, 10);
    caja(blanco, .036, .028, .07, C.blanco, s * .800, .925, -.535);
    caja(negro, .044, .060, .006, C.espejo, s * .8275, .957, -.472);
    caja(negro, .05, .02, .012, C.negro, s * .8275, .935, -.48);
  }
  // pasos de rueda: forros negros semiredondos dentro de cada hueco
  for (const zA of [Z_EJE_D, Z_EJE_T]) for (const s of [-1, 1]) {
    const geo = new THREE.CylinderGeometry(.362, .362, .25, 18, 1, true, 0, Math.PI);
    poner(negro, geo, C.negro, s * .697, R_RUEDA, zA, 0, 0, Math.PI / 2);
    // labio del paso de rueda, ligeramente salido para marcar el arco
    const filas = [];
    for (let i = 0; i <= 18; i++) {
      const a = Math.PI * i / 18, y = R_RUEDA + R_PASO * Math.sin(a), dz = R_PASO * Math.cos(a);
      const z = zA + dz, x = s * (anchoCuerpo(z) + .004);
      filas.push([[x, y, z], [x, y + .012, z]]);
    }
    const g2 = new THREE.BufferGeometry();
    const p = [];
    for (const f of filas) p.push(...f[0], ...f[1]);
    const idx = [];
    for (let i = 0; i < 18; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    g2.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g2.setIndex(idx); g2.computeVertexNormals();
    poner(negro, g2, C.negro);
  }

  // parachoques: bandas que envuelven trompa y cola, siempre por delante del plano del cuerpo (|z| = 2.195)
  const banda = (grupo, mat, sig, xs, y0, y1, magBase, sweep, bulge, cols) => {
    const filas = [];
    for (let i = 0; i <= 18; i++) {
      const x = lerp(xs[0], xs[1], i / 18), xn = x / .752, fila = [];
      for (let j = 0; j < cols; j++) {
        const t = cols === 1 ? 0 : j / (cols - 1), forma = cols >= 3 ? Math.sin(Math.PI * t) : 1;
        fila.push([x, lerp(y0, y1, t), sig * (magBase - sweep * xn * xn + bulge * forma)]);
      }
      filas.push(fila);
    }
    poner(grupo, superficie(filas), mat);
  };
  // delantero y trasero: la parte más salida queda en |z| = 2.215
  banda(blanco, C.blanco, -1, [-.752, .752], .425, .575, 2.211, .0075, .004, 3);
  banda(blanco, C.blanco, -1, [-.752, .752], .258, .382, 2.205, .0075, 0, 2);
  banda(negro, C.negro, -1, [-.752, .752], .384, .426, 2.2135, .0075, .0015, 2);
  banda(negro, C.negro, -1, [-.752, .752], .165, .258, 2.212, .0075, 0, 2);
  banda(negro, C.negro, -1, [-.40, .40], .292, .362, 2.211, .0075, 0, 2);
  banda(blanco, C.blanco, 1, [-.752, .752], .430, .585, 2.211, .0075, .004, 3);
  banda(blanco, C.blanco, 1, [-.752, .752], .262, .392, 2.205, .0075, 0, 2);
  banda(negro, C.negro, 1, [-.752, .752], .394, .436, 2.2135, .0075, .0015, 2);
  banda(negro, C.negro, 1, [-.752, .752], .170, .262, 2.212, .0075, 0, 2);
  // listón gris dentro de la toma de aire delantera
  caja(negro, .78, .008, .004, C.gris, 0, .327, -2.213);

  // molduras laterales, faldones, uniones de puertas, manijas
  for (const s of [-1, 1]) {
    caja(negro, .014, .045, 1.86, C.negro, s * .823, .50, -.04);
    caja(negro, .014, .04, 1.84, C.negro, s * .817, .180, -.04);
    caja(negro, .012, .60, .012, C.negro, s * .8195, .55, -.585);
    caja(negro, .012, .60, .012, C.negro, s * .8195, .55, .685);
    caja(negro, .024, .032, .14, C.negro, s * .824, .792, .41);
    caja(negro, .020, .014, .11, C.negro, s * .832, .792, .41);
  }
  // uniones del capó y de la tapa del baúl (siguen la superficie superior)
  const altoTapa = (x, z) => {
    const yh = altoHombro(z), ax = Math.abs(x);
    if (ax <= .42) return yh + .026 - .012 * (ax / .42) * (ax / .42);
    return lerp(yh + .014, yh + .006, clamp((ax - .42) / .335, 0, 1));
  };
  for (const s of [-1, 1]) {
    for (const [z0, z1] of [[-2.02, -1.62], [-1.62, -1.21], [-1.21, -.80]]) {
      const x = s * .665;
      barra(negro, [x, altoTapa(x, z0) + .003, z0], [x, altoTapa(x, z1) + .003, z1], .008, .009, C.negro);
    }
    for (const [z0, z1] of [[1.61, 1.77], [1.77, 1.93], [1.93, 2.07]]) {
      const x = s * .66;
      barra(negro, [x, altoTapa(x, z0) + .003, z0], [x, altoTapa(x, z1) + .003, z1], .008, .009, C.negro);
    }
    for (let i = 0; i < 4; i++) {
      const xa = lerp(-.66, .66, i / 4), xb = lerp(-.66, .66, (i + 1) / 4), z = 1.585;
      barra(negro, [xa, altoTapa(xa, z) + .003, z], [xb, altoTapa(xb, z) + .003, z], .009, .008, C.negro);
    }
  }

  // frente: faros dobles rectangulares, direccionales ámbar y parrilla doble
  for (const s of [-1, 1]) {
    caja(negro, .52, .138, .026, C.negro, s * .475, .638, -2.190);
    caja(negro, .016, .112, .008, C.negro, s * .446, .638, -2.205);
    caja(luces, .19, .092, .006, C.luzBlanca, s * .333, .638, -2.205);
    caja(luces, .225, .092, .006, C.luzBlanca, s * .587, .638, -2.205);
    caja(luces, .16, .026, .002, C.gris, s * .333, .638, -2.209);
    caja(luces, .19, .026, .002, C.gris, s * .587, .638, -2.209);
    poner(vidrio, new THREE.BoxGeometry(.50, .128, .004), C.vidrioFaro, s * .472, .638, -2.213);
    // direccional delantera: una pieza doblada que envuelve la esquina junto al faro
    caja(luces, .05, .105, .10, C.luzAmbar, s * .737, .635, -2.159, 0, -s * .55, 0);
  }
  for (const s of [-1, 1]) {
    poner(cromo, rectRedondeado(.158, .152, .04, .016), C.cromo, s * .087, .645, -2.203);
    poner(negro, rectRedondeado(.128, .122, .03, .012), C.negro, s * .087, .645, -2.207);
    for (let i = -1; i <= 1; i++) {
      caja(cromo, .008, .108, .005, C.cromo, s * .087 + i * .032, .645, -2.2115);
    }
  }

  // cola: farolas en L, placa amarilla, escape doble
  for (const s of [-1, 1]) {
    caja(luces, .36, .155, .012, C.luzRoja, s * .53, .716, 2.206);
    caja(luces, .115, .12, .012, C.luzRoja, s * .652, .646, 2.206);
    caja(luces, .115, .05, .005, C.luzAmbar, s * .635, .758, 2.2125);
    caja(luces, .10, .048, .005, C.luzReversa, s * .41, .662, 2.2125);
    caja(luces, .014, .13, .16, C.luzRoja, s * .756, .716, 2.10, 0, -s * .30, 0);
    caja(luces, .014, .07, .07, C.luzAmbar, s * .759, .758, 2.10, 0, -s * .30, 0);
    // esquina que une la farola trasera con su parte lateral
    caja(luces, .016, .155, .13, C.luzRoja, s * .731, .716, 2.152, 0, -s * .464, 0);
    caja(luces, .018, .05, .085, C.luzAmbar, s * .737, .759, 2.172, 0, -s * .464, 0);
  }
  caja(negro, .40, .155, .01, C.negro, 0, .642, 2.207);
  caja(luces, .36, .13, .012, C.placa, 0, .64, 2.209);
  for (const x of [-.385, -.305]) {
    cil(cromo, .032, .11, C.cromo, x, .207, 2.16, Math.PI / 2, 0, 0, 14, .035, true);
    cil(negro, .025, .004, C.escapeDentro, x, .207, 2.213, Math.PI / 2, 0, 0, 12);
  }
  // plumillas sobre el parabrisas
  barra(negro, puntoParabrisas(-.62, .05, .014), puntoParabrisas(-.06, .16, .014), .018, .012, C.negro);
  barra(negro, puntoParabrisas(-.02, .05, .014), puntoParabrisas(.60, .17, .014), .018, .012, C.negro);
  caja(negro, 1.42, .025, .05, C.negro, 0, .910, -.704);

  // fundido por materiales: un dibujo por grupo estático
  const mBlanco = fundir(blanco, .30); mBlanco.name = 'carroceria'; g.add(mBlanco);
  const mNegro = fundir(negro, .76); mNegro.name = 'plasticos'; g.add(mNegro);
  const matCromo = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .24, metalness: .88, side: THREE.DoubleSide });
  const mCromo = fusionar(cromo, matCromo); mCromo.name = 'cromados'; g.add(mCromo);
  const mLuces = fundir(luces, .28); mLuces.name = 'luces'; g.add(mLuces);
  const matVidrio = new THREE.MeshStandardMaterial({
    vertexColors: true, transparent: true, opacity: .28, roughness: .06, metalness: .08,
    side: THREE.DoubleSide, depthWrite: false
  });
  const mVidrio = fusionar(vidrio, matVidrio); mVidrio.name = 'vidrios'; mVidrio.renderOrder = 2; g.add(mVidrio);
  // sin recepción de sombra propia: el cuerpo es de doble cara y el mapa de sombras deja ruido en las superficies blancas
  for (const m of [mBlanco, mNegro, mCromo, mLuces, mVidrio]) m.receiveShadow = false;
}

// ---------- interior y conductor
function construirInterior(g, piloto) {
  const inte = new THREE.Group();
  caja(inte, 1.32, .02, 2.2, C.tapiceria, 0, .344, .38);
  for (const s of [-1, 1]) {
    caja(inte, .03, .56, 1.40, C.interior, s * .667, .62, .09);
    caja(inte, .06, .075, .66, C.asientoOsc, s * .642, .735, .28);
    caja(inte, .022, .34, .42, C.asientoClaro, s * .648, .60, .28);
  }
  // tablero, capilla de instrumentos y consola
  caja(inte, 1.42, .09, .30, C.interior, 0, .935, -.585);
  caja(inte, 1.38, .036, .24, C.gris, 0, .974, -.645);
  caja(inte, 1.30, .012, .012, C.asientoClaro, 0, .93, -.432);
  caja(inte, .34, .20, .10, C.interior, 0, .835, -.455);
  caja(inte, .50, .10, .19, C.interior, -.36, .985, -.49);
  caja(inte, .42, .012, .10, C.gris, -.36, 1.02, -.52);
  [-.425, -.30].forEach((x, i) => {
    cil(inte, .045, .008, C.gauge, x, .948, -.389, Math.PI / 2, 0, 0, 20);
    poner(inte, new THREE.TorusGeometry(.046, .004, 6, 22), C.plata, x, .948, -.384);
    caja(inte, .0035, .034, .002, C.luzBlanca, x + .012, .958, -.383, 0, 0, -.5 + i * .8);
    cil(inte, .007, .004, C.negro, x, .948, -.382, Math.PI / 2, 0, 0, 10);
  });
  // tapizado interior de los pilares A para que no se vea la chapa blanca desde la cabina
  for (const s of [-1, 1]) {
    barra(inte, [s * .706, yBaseLado(-.748) + .012, -.736], [s * .505, 1.278, -.083], .056, .05, C.techo);
  }
  caja(inte, .25, .09, .045, C.negro, 0, .905, -.485);
  for (const x of [-.06, 0, .06]) cil(inte, .017, .025, C.gris, x, .825, -.44, Math.PI / 2, 0, 0, 12);
  tubo(inte, [-.36, .795, -.53], [-.36, .885, -.345], .036, C.negro, 10);
  tubo(inte, [-.36, .855, -.42], [-.455, .89, -.40], .011, C.negro, 6);
  tubo(inte, [-.36, .855, -.42], [-.265, .89, -.40], .011, C.negro, 6);
  // túnel central, palanca y freno de mano
  caja(inte, .22, .24, .80, C.interior, 0, .59, -.05);
  caja(inte, .21, .06, .36, C.asientoOsc, 0, .735, .22);
  tubo(inte, [0, .70, -.18], [0, .815, -.205], .012, C.negro, 8);
  esfera(inte, .029, C.asientoOsc, 0, .83, -.207, 1, 1, 1, 10, 8);
  esfera(inte, .018, C.cromo, 0, .851, -.21, 1, .5, 1, 8, 6);
  tubo(inte, [.075, .70, .16], [.075, .78, .30], .013, C.negro, 8);
  // guantera y salpicadero
  caja(inte, .42, .12, .025, C.interior, .40, .895, -.438);
  // asientos delanteros (el respaldo queda pegado a la espalda del conductor)
  for (const x of [-.36, .36]) {
    const zs = .135;
    caja(inte, .44, .10, .50, C.asiento, x, .505, zs);
    for (const dx of [-1, 1]) caja(inte, .075, .07, .48, C.asientoOsc, x + dx * .185, .575, zs);
    caja(inte, .28, .022, .40, C.asientoClaro, x, .561, zs);
    caja(inte, .40, .50, .10, C.asiento, x, .82, zs + .30, .16);
    for (const dx of [-1, 1]) caja(inte, .075, .48, .13, C.asientoOsc, x + dx * .185, .82, zs + .30, .16);
    caja(inte, .25, .36, .016, C.asientoClaro, x, .845, zs + .255, .16);
    caja(inte, .24, .17, .15, C.asientoOsc, x, 1.105, zs + .27, .12);
  }
  // banqueta trasera y bandeja
  caja(inte, 1.20, .10, .44, C.asiento, 0, .505, 1.01);
  caja(inte, .95, .02, .34, C.asientoClaro, 0, .558, 1.01);
  caja(inte, 1.20, .40, .10, C.asiento, 0, .77, 1.22, .22);
  caja(inte, .22, .10, .05, C.interior, 0, .64, 1.215, .22);
  caja(inte, 1.28, .03, .26, C.interior, 0, .905, 1.40);
  // espejo interior y techo interior
  tubo(inte, [0, 1.315, -.058], [0, 1.292, -.074], .010, C.negro, 6);
  caja(inte, .18, .044, .022, C.negro, 0, 1.282, -.085);
  caja(inte, .162, .034, .004, C.espejo, 0, 1.282, -.072);
  {
    const filas = [], nv = 8, nu = 10;
    for (let iv = 0; iv <= nv; iv++) {
      const z = lerp(-.115, .855, iv / nv), f = techoFila(z), fila = [];
      for (let iu = 0; iu <= nu; iu++) {
        const u = (-1 + 2 * iu / nu) * 1.03;
        fila.push([u * f.w, f.centro - .035 * Math.min(u * u, 1.06) - .028, z]);
      }
      filas.push(fila);
    }
    poner(inte, superficie(filas), C.techo);
    barra(inte, [-.56, 1.288, -.08], [.56, 1.288, -.08], .055, .05, C.techo);
  }
  const mInte = fundir(inte, .84); mInte.name = 'interior'; mInte.receiveShadow = false; g.add(mInte);

  // conductor: casco, cabeza y torso (se oculta en la cámara de casco)
  const pc = new THREE.Group();
  // torso con chaqueta y hombros
  tubo(pc, [-.36, .60, .27], [-.36, .92, .21], .155, C.chaqueta, 12);
  tubo(pc, [-.545, .925, .17], [-.175, .925, .17], .078, C.chaqueta, 10);
  esfera(pc, .15, C.chaqueta, -.36, .66, .25, 1.1, 1, .9);
  cil(pc, .052, .09, C.piel, -.36, 1.005, .145, 0, 0, 0, 12);
  // cabeza con casco blanco y visor oscuro, más una franja deportiva
  const cab = new THREE.Group();
  cab.position.set(-.36, 1.08, .13);
  poner(cab, new THREE.SphereGeometry(.135, 20, 14), C.casco, 0, 0, 0, 0, 0, 0, 1, 1.04, 1.08);
  const geoVisor = new THREE.SphereGeometry(.138, 16, 10, Math.PI * 1.15, Math.PI * .7, Math.PI * .34, Math.PI * .28);
  poner(cab, geoVisor, C.visor, 0, .005, -.005, 0, 0, 0, 1, 1.04, 1.08);
  caja(cab, .055, .018, .25, C.luzRoja, 0, .138, .01);
  caja(cab, .26, .018, .05, M(0x1d4d8f, .5), 0, -.005, .0);
  pc.add(cab);
  const mPiloto = fundir(pc, .62); mPiloto.name = 'conductor'; mPiloto.receiveShadow = false; piloto.add(mPiloto);
}

// ---------- ruedas
function crearRueda(lado) {
  const s = lado, g = new THREE.Group();
  // neumático con perfil redondeado, barrido alrededor del eje X
  const perfil = [
    [.206, -.088], [.272, -.101], [.302, -.098], [.314, -.084], [.315, -.06], [.315, -.03], [.311, 0],
    [.315, .03], [.315, .06], [.314, .084], [.302, .098], [.272, .101], [.206, .088]
  ].map(p => new THREE.Vector2(p[0], p[1]));
  const geoT = new THREE.LatheGeometry(perfil, 32);
  geoT.rotateZ(Math.PI / 2);
  poner(g, geoT, C.goma);
  // aro y garganta
  const geoAro = new THREE.CylinderGeometry(.201, .201, .155, 24, 1, true);
  geoAro.rotateZ(Math.PI / 2);
  poner(g, geoAro, C.plata);
  poner(g, new THREE.TorusGeometry(.192, .013, 6, 24), C.plata, s * .089, 0, 0, 0, Math.PI / 2, 0);
  // cinco radios
  for (let i = 0; i < 5; i++) {
    const a = i * TAU / 5 + .31, rc = .12;
    caja(g, .03, .155, .05, C.plata, s * .082, Math.cos(a) * rc, Math.sin(a) * rc, a);
  }
  // buje, tapa y birlo central
  const geoHub = new THREE.CylinderGeometry(.055, .055, .042, 18);
  geoHub.rotateZ(Math.PI / 2);
  poner(g, geoHub, C.plata, s * .073, 0, 0);
  const geoCap = new THREE.CylinderGeometry(.026, .026, .014, 14);
  geoCap.rotateZ(Math.PI / 2);
  poner(g, geoCap, C.negro, s * .097, 0, 0);
  // disco de freno y pinza roja
  const geoDisco = new THREE.CylinderGeometry(.148, .148, .016, 24);
  geoDisco.rotateZ(Math.PI / 2);
  poner(g, geoDisco, C.disco, s * .04, 0, 0);
  caja(g, .05, .075, .055, C.pinza, s * .045, Math.cos(2.25) * .11, Math.sin(2.25) * .11, 2.25);
  const malla = fusionar(g, new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: .52, metalness: .12, side: THREE.DoubleSide
  }));
  malla.receiveShadow = false;
  return malla;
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
  freno.position.set(0, 1.045, 1.36);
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

  // volante: aro, radios y buje en un solo dibujo, dentro de un grupo con la inclinación de la columna
  const VOL_C = new THREE.Vector3(-.36, .885, -.33);
  const ANG_COL = 25 * Math.PI / 180;
  const EJE_X = new THREE.Vector3(1, 0, 0);
  const EJE_Y = new THREE.Vector3(0, Math.cos(ANG_COL), -Math.sin(ANG_COL));
  const EJE_Z = new THREE.Vector3(0, Math.sin(ANG_COL), Math.cos(ANG_COL));
  const RADIO_VOL = .185;
  const volanteG = new THREE.Group();
  volanteG.position.copy(VOL_C);
  volanteG.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(EJE_X, EJE_Y, EJE_Z));
  const volConst = new THREE.Group();
  poner(volConst, new THREE.TorusGeometry(RADIO_VOL, .019, 10, 28), C.volante);
  for (const a of [Math.PI, 0, -Math.PI / 2]) {
    caja(volConst, .15, .034, .022, C.volante, Math.cos(a) * .105, Math.sin(a) * .105, -.008, 0, 0, a);
  }
  const geoHubV = new THREE.CylinderGeometry(.062, .058, .05, 16);
  geoHubV.rotateX(Math.PI / 2);
  poner(volConst, geoHubV, C.volanteCentro, 0, 0, -.006);
  caja(volConst, .055, .018, .008, C.gris, 0, 0, .022);
  const volanteMalla = fusionar(volConst, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .56, metalness: .08 }));
  volanteMalla.name = 'volante';
  volanteMalla.receiveShadow = false;
  volanteG.add(volanteMalla);
  g.add(volanteG);

  // brazos con cinemática inversa de dos huesos y manos sobre el aro
  const HOMBRO_I = new THREE.Vector3(-.545, .95, .16), HOMBRO_D = new THREE.Vector3(-.175, .95, .16);
  const L1 = .33, L2 = .36, R_ANTEBRAZO = .042, R_BRAZO = .052;
  const matPiel = new THREE.MeshStandardMaterial({ color: 0xc18a66, roughness: .72 });
  const matChaqueta = new THREE.MeshStandardMaterial({ color: 0x2c3949, roughness: .82 });
  const mallaSup = r => new THREE.CapsuleGeometry(r, .30, 4, 10);
  const brazoISup = new THREE.Mesh(mallaSup(R_BRAZO), matChaqueta), brazoDSup = new THREE.Mesh(mallaSup(R_BRAZO), matChaqueta);
  const brazoIAnt = new THREE.Mesh(new THREE.CapsuleGeometry(R_ANTEBRAZO, .32, 4, 10), matPiel);
  const brazoDAnt = brazoIAnt.clone();
  brazoISup.name = 'brazoIzqSuperior'; brazoDSup.name = 'brazoDerSuperior';
  brazoIAnt.name = 'brazoIzqAntebrazo'; brazoDAnt.name = 'brazoDerAntebrazo';
  const manoIzq = esfera(g, .046, matPiel, 0, 0, 0, .95, .86, 1.08, 12, 9), manoDer = esfera(g, .046, matPiel, 0, 0, 0, .95, .86, 1.08, 12, 9);
  manoIzq.name = 'manoIzq'; manoDer.name = 'manoDer';
  for (const m of [brazoISup, brazoDSup, brazoIAnt, brazoDAnt]) { m.castShadow = true; g.add(m); }

  // estado interno de la animación (sin reservar memoria por cuadro)
  const ANG_BASE_I = 150 * Math.PI / 180, ANG_BASE_D = 30 * Math.PI / 180;
  const vTemp = new THREE.Vector3(), vTemp2 = new THREE.Vector3(), vTemp3 = new THREE.Vector3();
  const pManoI = new THREE.Vector3(), pManoD = new THREE.Vector3(), pCodoI = new THREE.Vector3(), pCodoD = new THREE.Vector3();
  let vPrevia = null, acelFiltrada = 0, direccion = 0, volanteAng = 0, giroRueda = 0, balanceo = 0, cabeceo = 0;

  function puntoAro(ang, destino) {
    const c = Math.cos(ang) * RADIO_VOL, s = Math.sin(ang) * RADIO_VOL;
    destino.set(VOL_C.x + c * EJE_X.x + s * EJE_Y.x, VOL_C.y + c * EJE_X.y + s * EJE_Y.y, VOL_C.z + c * EJE_X.z + s * EJE_Y.z);
    return destino;
  }
  function ubicarBrazo(malla, A, B, radio, largoNominal) {
    vTemp.subVectors(B, A);
    const d = vTemp.length();
    malla.position.copy(A).add(B).multiplyScalar(.5);
    malla.quaternion.setFromUnitVectors(ARRIBA, vTemp.normalize());
    malla.scale.set(1, (d + 2 * radio) / (largoNominal + 2 * radio), 1);
  }
  function resolverCodo(S, H, lado, destino) {
    vTemp.subVectors(H, S);
    let d = vTemp.length();
    if (d < 1e-5) { destino.copy(S); return; }
    vTemp.multiplyScalar(1 / d);
    const dc = clamp(d, Math.abs(L1 - L2) + .01, L1 + L2 - .002);
    const a = (L1 * L1 - L2 * L2 + dc * dc) / (2 * dc);
    const h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
    vTemp2.set(lado * .55, -.8, .22);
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
    ubicarBrazo(mSup, hombro, codo, R_BRAZO, .30);
    ubicarBrazo(mAnt, codo, mano, R_ANTEBRAZO, .32);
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

    // manos: acompañan al aro hasta 90° de volante; después se quedan en el sitio deslizando sobre él
    const arrastre = clamp(volanteAng, -Math.PI / 2, Math.PI / 2);
    puntoAro(ANG_BASE_I + arrastre, pManoI);
    puntoAro(ANG_BASE_D + arrastre, pManoD);
    manoIzq.position.copy(pManoI);
    manoDer.position.copy(pManoD);
    manoIzq.quaternion.copy(volanteG.quaternion);
    manoDer.quaternion.copy(volanteG.quaternion);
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
