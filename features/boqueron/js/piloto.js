// Piloto de moto deportiva con traje de cuero de una pieza, modelado con superficies de subdivisión.
// Convención: mira hacia -Z, X+ es su derecha, Y arriba, metros.
import * as THREE from 'three';
import { suaviza, jaulaAnillos } from './suave.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const L_BRAZO = .30, L_ANTE = .28, ALCANCE = (L_BRAZO + L_ANTE) * .985;
const L_MUSLO = .42, L_PIERNA = .42;
const HOMBRO = [.19, .44, 0], CADERA_X = .10, CUELLO = new THREE.Vector3(0, .50, .005);
const _arriba = new THREE.Vector3(0, 1, 0);

const MATE = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, side: THREE.DoubleSide });
const BRILLO = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .22, side: THREE.DoubleSide });
const VISOR = new THREE.MeshStandardMaterial({ color: 0x0c1116, roughness: .08, side: THREE.DoubleSide });
const GRIS = new THREE.MeshStandardMaterial({ color: 0x8f9499, roughness: .5, metalness: .35 });

const aro = (y, rx, rz, cz = 0, cx = 0, giro = 0) => ({ c: [cx, y, cz], rx, ry: rz, giro });
const aroZ = (z, rx, ry, cy = 0, cx = 0) => ({ c: [cx, cy, z], rx, ry });

/** Funde jaulas suavizadas y piezas extra en una malla con color por vértice. */
function fusionar(jaulas, C, material, extras = [], nivel = 2) {
  const P = [], N = [], K = [];
  const suma = (g, c) => {
    const q = g.index ? g.toNonIndexed() : g, p = q.attributes.position.array, n = q.attributes.normal.array;
    for (let i = 0; i < p.length; i++) { P.push(p[i]); N.push(n[i]); }
    for (let i = 0; i < p.length / 3; i++) K.push(c.r, c.g, c.b);
  };
  for (const m of jaulas) { const gs = suaviza(m, nivel, 40); for (const k in gs) suma(gs[k], C[k] || C.traje); }
  for (const [g, c] of extras) suma(g, c.isColor ? c : new THREE.Color(c));
  const b = new THREE.BufferGeometry();
  b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  b.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  b.setAttribute('color', new THREE.Float32BufferAttribute(K, 3));
  const r = new THREE.Mesh(b, material); r.castShadow = r.receiveShadow = true; return r;
}

const _qTramo = new THREE.Quaternion(), _dirTramo = new THREE.Vector3(), _vTramo = new THREE.Vector3();
/** Tubo suave de tres anillos entre dos puntos (dedos y pulgar). */
function tramo(a, b, r0, r1, r2, lados, etiqueta) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  _dirTramo.subVectors(B, A); const L = _dirTramo.length(); _dirTramo.normalize();
  _qTramo.setFromUnitVectors(_arriba, _dirTramo);
  const m = jaulaAnillos([
    { c: [0, 0, 0], rx: r0, ry: r0 * 1.05 },
    { c: [0, L * .55, 0], rx: r1, ry: r1 * 1.05 },
    { c: [0, L, 0], rx: r2, ry: r2 * 1.05 }
  ], lados, 'y', etiqueta);
  for (let i = 0; i < m.v.length; i++) { _vTramo.set(m.v[i][0], m.v[i][1], m.v[i][2]).applyQuaternion(_qTramo).add(A); m.v[i] = [_vTramo.x, _vTramo.y, _vTramo.z]; }
  return m;
}

// ---------- torso, cadera y extremidades ----------
function construirTorso(C, nivel = 2) {
  const perfil = [
    [0.000, .150, .100, .004], [0.055, .145, .097, .003], [0.112, .149, .100, .003],
    [0.175, .164, .111, .004], [0.242, .182, .123, .005], [0.305, .198, .131, .008],
    [0.368, .208, .133, .013], [0.425, .203, .124, .020], [0.480, .152, .098, .022]
  ];
  const et = (i, j) => {
    if ((i === 6 || i === 7) && (j === 0 || j === 4 || j === 5 || j === 8)) return 'detalle'; // hombros
    if ((j === 0 || j === 4) && i >= 1 && i <= 5) return 'detalle';                                 // costados
    if (j === 2 && i >= 1 && i <= 5) return 'claro';                                                // franja del pecho
    return 'traje';
  };
  const t = jaulaAnillos(perfil.map(([y, rx, rz, cz]) => aro(y, rx, rz, cz)), 10, 'y', et);
  for (const v of t.v) { // joroba aerodinámica en la espalda alta
    const k = clamp((v[1] - .18) / .26, 0, 1), a = clamp((v[2] - .02) / .11, 0, 1);
    v[2] += .052 * k * k * a; v[1] += .008 * k * a;
  }
  const cuello = jaulaAnillos([aro(.470, .088, .086, .010), aro(.515, .084, .081, .008), aro(.558, .074, .072, .004)], 10, 'y', (i) => i === 1 ? 'detalle' : 'traje');
  const sup = (y, q, f = .968) => {
    let k = 0; while (k < perfil.length - 2 && y > perfil[k + 1][0]) k++;
    const [y0, rx0, rz0, cz0] = perfil[k], [y1, rx1, rz1, cz1] = perfil[k + 1], s = clamp((y - y0) / (y1 - y0), 0, 1);
    const rx = rx0 + (rx1 - rx0) * s, rz = rz0 + (rz1 - rz0) * s, cz = cz0 + (cz1 - cz0) * s;
    let x = Math.cos(q) * rx * f, z = cz - Math.sin(q) * rz * f, yy = y;
    const a = clamp((z - .02) / .11, 0, 1), tt = clamp((y - .18) / .26, 0, 1);
    z += .052 * tt * tt * a; yy += .008 * tt * a;
    return new THREE.Vector3(x, yy, z);
  };
  const extras = [], curva = (ys, q) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ys.map(y => sup(y, q))), nivel > 1 ? 9 : 5, .002, nivel > 1 ? 4 : 3, false);
  for (const s of [-1, 1]) extras.push([curva([.365, .405, .442, .474], s > 0 ? 0 : Math.PI), C.costura]); // costuras de hombro
  extras.push([curva([.06, .16, .27, .37, .46], -Math.PI / 2), C.costura]);                               // espalda central
  for (const s of [-1, 1]) extras.push([curva([.10, .20, .30, .40, .455], -Math.PI / 2 + s * .52), C.costura]);
  return fusionar([t, cuello], C, MATE, extras, nivel);
}

function construirCadera(C, nivel = 2) {
  const m = jaulaAnillos([aro(-.105, .118, .096, .004), aro(-.060, .148, .110, .004), aro(-.005, .160, .113, .004), aro(.045, .155, .107, .004), aro(.085, .142, .098, .004)], 10, 'y',
    (i, j) => ((j === 0 || j === 4) && i >= 1 && i <= 3) ? 'detalle' : 'traje');
  return fusionar([m], C, MATE, [], nivel);
}

function construirMuslo(C, der, nivel = 2) {
  const an = [[-.020, .080, .088, 0], [.035, .088, .096, 0], [.110, .083, .091, -.002], [.185, .074, .081, -.003], [.265, .064, .070, 0], [.340, .055, .059, 0], [.405, .053, .057, 0], [.438, .045, .048, 0]];
  const jl = der ? 0 : 5;
  const m = jaulaAnillos(an.map(([y, rx, rz, cz]) => aro(y, rx, rz, cz)), 10, 'y', (i, j) => (j === jl && i >= 1 && i <= 5) ? 'detalle' : 'traje');
  return fusionar([m], C, MATE, [], nivel);
}

function construirPierna(C, der, nivel = 2) {
  const an = [[-.030, .058, .060, .002], [.000, .050, .052, 0], [.022, .061, .063, 0], [.046, .051, .053, 0], [.068, .058, .060, 0], [.135, .060, .068, .006], [.200, .062, .070, .008], [.275, .050, .055, .003], [.350, .042, .043, 0], [.438, .042, .043, 0]];
  const jl = der ? 0 : 5;
  const m = jaulaAnillos(an.map(([y, rx, rz, cz]) => aro(y, rx, rz, cz)), 10, 'y', (i, j) => (j === jl && i >= 5 && i <= 7) ? 'detalle' : 'traje');
  const rod = jaulaAnillos([aro(-.022, .034, .020, -.056), aro(.010, .048, .024, -.064), aro(.042, .046, .022, -.059), aro(.066, .030, .016, -.052)], 8, 'y', () => 'detalle');
  return { mate: fusionar([m], C, MATE, [], nivel), brillo: fusionar([rod], C, BRILLO, [], nivel) };
}

function construirBota(C, der, nivel = 2) {
  const cana = jaulaAnillos([aro(-.030, .046, .049, 0), aro(.020, .048, .051, .002), aro(.075, .050, .054, .002), aro(.130, .052, .056, .002)], 8, 'y', (i) => i === 2 ? 'detalle' : 'traje');
  const empeine = jaulaAnillos([
    aroZ(-.190, .022, .017, -.044), aroZ(-.165, .040, .026, -.044), aroZ(-.115, .049, .032, -.045),
    aroZ(-.050, .050, .042, -.039), aroZ(.020, .046, .047, -.036), aroZ(.082, .030, .036, -.044)
  ], 8, 'z', (i) => i <= 1 ? 'detalle' : 'traje');
  const suela = jaulaAnillos([aroZ(-.190, .026, .010, -.083), aroZ(-.160, .044, .012, -.085), aroZ(-.060, .049, .013, -.086), aroZ(.030, .045, .013, -.086), aroZ(.086, .030, .011, -.084)], 8, 'z', () => 'negro');
  const talon = jaulaAnillos([aroZ(.058, .040, .040, -.036), aroZ(.086, .036, .034, -.038), aroZ(.100, .022, .022, -.046)], 6, 'z', () => 'traje');
  const correa = jaulaAnillos([aro(.058, .053, .057, .002), aro(.082, .053, .057, .002)], 8, 'y', () => 'detalle');
  const puntera = jaulaAnillos([aroZ(-.194, .018, .014, -.043), aroZ(-.176, .042, .028, -.044), aroZ(-.148, .051, .035, -.045)], 8, 'z', () => 'detalle');
  const xs = der ? [[.050, .023, .016], [.060, .026, .018], [.066, .020, .014]] : [[-.066, .020, .014], [-.060, .026, .018], [-.050, .023, .016]];
  const hebilla = jaulaAnillos(xs.map(([x, ry, rz]) => ({ c: [x, .070, .002], rx: ry, ry: rz })), 6, 'x', () => 'claro');
  return { mate: fusionar([cana, empeine, suela, talon, correa], C, MATE, [], nivel), brillo: fusionar([puntera, hebilla], C, BRILLO, [], nivel) };
}

function construirBrazoSup(C, nivel = 2) {
  const an = [[-.010, .062, .064, 0], [.030, .073, .077, 0], [.075, .070, .074, 0], [.120, .067, .071, -.004], [.175, .066, .070, -.006], [.225, .058, .061, -.004], [.265, .051, .054, 0], [.305, .052, .055, 0]];
  const m = jaulaAnillos(an.map(([y, rx, rz, cz]) => aro(y, rx, rz, cz)), 8, 'y', (i) => i === 0 ? 'detalle' : 'traje');
  return fusionar([m], C, MATE, [], nivel);
}

function construirBrazoInf(C, nivel = 2) {
  const an = [[-.030, .048, .050, 0], [.000, .059, .061, 0], [.022, .051, .053, 0], [.046, .057, .059, 0], [.068, .050, .052, 0], [.110, .054, .058, 0], [.165, .050, .054, 0], [.215, .041, .044, 0], [.258, .036, .038, 0], [.285, .038, .040, 0]];
  const m = jaulaAnillos(an.map(([y, rx, rz, cz]) => aro(y, rx, rz, cz)), 8, 'y', (i) => i === 8 ? 'detalle' : 'traje');
  const codo = jaulaAnillos([aro(-.034, .030, .018, .038), aro(-.008, .043, .023, .042), aro(.024, .040, .020, .038), aro(.050, .026, .014, .031)], 6, 'y', () => 'detalle');
  return { mate: fusionar([m], C, MATE, [], nivel), brillo: fusionar([codo], C, BRILLO, [], nivel) };
}

function construirMano(C, izq, nivel = 2) {
  const s = izq ? 1 : -1; // el pulgar va del lado interno de cada mano
  const palma = jaulaAnillos([aro(-.045, .033, .029, .014), aro(-.018, .041, .034, .016), aro(.008, .047, .030, .016), aro(.030, .044, .023, .018)], 8, 'y', () => 'traje');
  const dedos = [];
  for (const x of [-.031, -.0105, .0105, .031]) { // cuatro dedos cerrados sobre el puño, dos segmentos cada uno
    const K = [x, .016, .023], M = [x, .023, -.018], T = [x, -.015, -.024];
    dedos.push(tramo(K, M, .0092, .0102, .0098, 6, () => 'traje'));
    dedos.push(tramo(M, T, .0096, .0094, .0078, 6, () => 'traje'));
  }
  const pulgar = [
    tramo([s * .026, -.026, .010], [s * .036, -.004, -.010], .0105, .0112, .0100, 6, () => 'traje'),
    tramo([s * .036, -.004, -.010], [s * .032, .018, -.022], .0098, .0094, .0080, 6, () => 'traje')
  ];
  const nudillos = jaulaAnillos([aro(-.006, .034, .009, .041), aro(.018, .042, .013, .044), aro(.038, .030, .009, .038)], 6, 'y', () => 'detalle');
  return { mate: fusionar([palma, ...dedos, ...pulgar], C, MATE, [], nivel), brillo: fusionar([nudillos], C, BRILLO, [], nivel) };
}

const PERFIL_CASCO = [
  [.000, .066, .074, .012], [.028, .090, .106, -.004], [.072, .110, .138, -.012],
  [.122, .121, .151, -.005], [.170, .126, .155, .001], [.220, .123, .151, .006],
  [.265, .109, .134, .010], [.296, .082, .104, .012], [.318, .040, .052, .012]
];

function construirCasco(C, nivel = 2) {
  const casco = jaulaAnillos(PERFIL_CASCO.map(([y, rx, rz, cz]) => aro(y, rx, rz, cz)), 12, 'y', () => 'casco');
  // mentonera marcada: más ancha que alta, se funde con los laterales del casco
  const menton = jaulaAnillos([aro(.030, .088, .050, -.070), aro(.064, .101, .059, -.090), aro(.098, .103, .059, -.093), aro(.128, .094, .050, -.086)], 8, 'y', () => 'casco');
  // alerón bajo integrado en la nuca, con los bordes hundidos en el casco
  const aleron = jaulaAnillos([
    { c: [0, .258, .075], rx: .060, ry: .016 }, { c: [0, .250, .108], rx: .074, ry: .014 },
    { c: [0, .240, .138], rx: .070, ry: .012 }, { c: [0, .230, .162], rx: .052, ry: .009 }, { c: [0, .220, .178], rx: .026, ry: .006 }
  ], 6, 'z', () => 'casco');
  const tomas = [];
  for (const s of [-1, 1]) tomas.push(jaulaAnillos([aro(.122, .006, .016, -.040, s * .116), aro(.136, .008, .022, -.042, s * .122), aro(.150, .005, .014, -.040, s * .117)], 6, 'y', () => 'negro')); // tomas laterales
  tomas.push(jaulaAnillos([aro(.062, .028, .006, -.140), aro(.074, .034, .008, -.144), aro(.086, .024, .005, -.144)], 6, 'y', () => 'negro')); // rejilla de la mentonera
  // se proyectan sobre la superficie suavizada real para que no floten ni se hundan
  const malla = new THREE.Mesh(suaviza(casco, nivel, 40).casco, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); malla.updateMatrixWorld(true);
  const franjas = construirFranjas(malla, nivel > 1 ? 20 : 12);
  return fusionar([casco, menton, aleron, ...tomas], C, BRILLO, [[franjas, C.detalle]], nivel);
}

/** Dos franjas continuas de la frente a la nuca, pegadas al casco. */
function construirFranjas(malla, N = 20) {
  const r = new THREE.Raycaster(), o = new THREE.Vector3(), d = new THREE.Vector3(), cy = .17, cz = .01, L = 1.5;
  const t0 = .35, t1 = Math.PI + .42, pos = [], idx = [];
  for (const s of [-1, 1]) {
    const base = pos.length / 3;
    for (let k = 0; k <= N; k++) {
      const th = t0 + (t1 - t0) * k / N, sy = Math.sin(th), dz = -Math.cos(th);
      for (let c = 0; c < 3; c++) {
        const x = s * (.016 + c * .006);
        r.set(o.set(x, cy + sy * L, cz + dz * L), d.set(0, -sy, -dz));
        const h = r.intersectObject(malla, false)[0];
        if (h) { const n = h.face.normal.clone(); if (n.dot(d) > 0) n.negate(); const p = h.point.clone().addScaledVector(n, .0026); pos.push(p.x, p.y, p.z); }
        else pos.push(x, cy + sy * .14, cz + dz * .14);
      }
    }
    for (let k = 0; k < N; k++) for (let c = 0; c < 2; c++) {
      const a = base + k * 3 + c, b = a + 1, e = a + 3, f = e + 1;
      idx.push(a, e, b, b, e, f);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx); g.computeVertexNormals(); return g;
}

function construirVisor() {
  const perfil = PERFIL_CASCO, rad = y => {
    let k = 0; while (k < perfil.length - 2 && y > perfil[k + 1][0]) k++;
    const a = perfil[k], b = perfil[k + 1], s = clamp((y - a[0]) / (b[0] - a[0]), 0, 1);
    return [a[1] + (b[1] - a[1]) * s, a[2] + (b[2] - a[2]) * s, a[3] + (b[3] - a[3]) * s];
  };
  const nlon = 20, nlat = 6, pos = [], idx = [];
  for (let j = 0; j <= nlat; j++) for (let i = 0; i <= nlon; i++) {
    const u = (i / nlon) * 2 - 1, lon = u * 1.32;
    const yt = .212 - .038 * u * u, yb = .118 + .032 * u * u, y = yb + (yt - yb) * (j / nlat);
    const [rx, rz, cz] = rad(y), f = 1.018;
    pos.push(Math.sin(lon) * rx * f, y, cz - Math.cos(lon) * rz * f);
  }
  for (let j = 0; j < nlat; j++) for (let i = 0; i < nlon; i++) {
    const a = j * (nlon + 1) + i, b = a + 1, c = a + nlon + 1, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx); g.computeVertexNormals(); return g;
}

// ---------- cinemática inversa de dos huesos (adaptada de moto.js) ----------
const _ikDir = new THREE.Vector3(), _ikP = new THREE.Vector3(), _ikF = new THREE.Vector3();
const _ikX = new THREE.Vector3(), _ikY = new THREE.Vector3(), _ikZ = new THREE.Vector3();
const _ikM = new THREE.Matrix4();

function orientar(q, dir, frente) {
  _ikY.copy(dir); if (_ikY.lengthSq() < 1e-10) return; _ikY.normalize();
  _ikZ.copy(frente).addScaledVector(_ikY, -frente.dot(_ikY));
  if (_ikZ.lengthSq() < 1e-8) _ikZ.set(0, 0, -1).addScaledVector(_ikY, _ikY.z);
  if (_ikZ.lengthSq() < 1e-8) _ikZ.set(1, 0, 0);
  _ikZ.normalize().negate();
  _ikX.crossVectors(_ikY, _ikZ).normalize(); _ikZ.crossVectors(_ikX, _ikY);
  _ikM.makeBasis(_ikX, _ikY, _ikZ); q.setFromRotationMatrix(_ikM);
}

function resolver(a, t, l1, l2, polo, qA, qB, frente) {
  _ikDir.subVectors(t, a); const d0 = _ikDir.length();
  if (d0 < 1e-6) _ikDir.set(0, 0, -1); else _ikDir.multiplyScalar(1 / d0);
  const d = Math.min(Math.max(d0, 1e-5), l1 + l2 - 1e-4);
  const c1 = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1), s1 = Math.sqrt(Math.max(0, 1 - c1 * c1));
  _ikP.copy(polo).addScaledVector(_ikDir, -polo.dot(_ikDir));
  if (_ikP.lengthSq() < 1e-8) _ikP.set(0, -1, 0).addScaledVector(_ikDir, _ikDir.y);
  _ikP.normalize();
  _ikF.copy(a).addScaledVector(_ikDir, l1 * c1).addScaledVector(_ikP, l1 * s1);
  orientar(qA, _ikY.subVectors(_ikF, a), frente);
  orientar(qB, _ikZ.subVectors(t, _ikF), frente);
  return _ikF;
}

export function crearPiloto({ traje = 0x15181c, detalle = 0xff4a1c, claro = 0xf1efe8, casco = 0xf1efe8, ligera = false } = {}) {
  const C = { traje: new THREE.Color(traje), detalle: new THREE.Color(detalle), claro: new THREE.Color(claro), casco: new THREE.Color(casco), negro: new THREE.Color(0x07080a), costura: new THREE.Color(0x2d3035) };
  const nivel = ligera ? 1 : 2, cuerpo = new THREE.Group(), brazos = new THREE.Group();

  const torsoG = new THREE.Group(); torsoG.rotation.order = 'YXZ'; torsoG.add(construirTorso(C, nivel)); cuerpo.add(torsoG);
  const cabezaG = new THREE.Group(); cabezaG.rotation.order = 'YXZ';
  const visor = new THREE.Mesh(construirVisor(), VISOR); visor.castShadow = visor.receiveShadow = true;
  cabezaG.add(construirCasco(C, nivel), visor); cuerpo.add(cabezaG);
  const caderaG = new THREE.Group(); caderaG.rotation.order = 'YXZ'; caderaG.add(construirCadera(C, nivel)); cuerpo.add(caderaG);

  const piernas = [], brazosH = [];
  for (let i = 0; i < 2; i++) {
    const der = i === 1;
    const muslo = new THREE.Group(); muslo.add(construirMuslo(C, der, nivel)); cuerpo.add(muslo);
    const p = construirPierna(C, der, nivel), pierna = new THREE.Group(); pierna.add(p.mate, p.brillo); cuerpo.add(pierna);
    const b = construirBota(C, der, nivel), pie = new THREE.Group(); pie.rotation.order = 'YXZ'; pie.add(b.mate, b.brillo); cuerpo.add(pie);
    piernas.push({ muslo, pierna, pie });

    const sup = new THREE.Group(); sup.add(construirBrazoSup(C, nivel)); brazos.add(sup);
    const f = construirBrazoInf(C, nivel), inf = new THREE.Group(); inf.add(f.mate, f.brillo); brazos.add(inf);
    const m = construirMano(C, i === 0, nivel), mano = new THREE.Group(); mano.add(m.mate, m.brillo); brazos.add(mano);
    brazosH.push({ sup, inf, mano });
  }

  // vectores y cuaterniones reutilizados por pose()
  const qCadera = new THREE.Quaternion(), qTorso = new THREE.Quaternion(), qCabeza = new THREE.Quaternion(), eTmp = new THREE.Euler(0, 0, 0, 'YXZ');
  const hombroLoc = [new THREE.Vector3(-HOMBRO[0], HOMBRO[1], HOMBRO[2]), new THREE.Vector3(HOMBRO[0], HOMBRO[1], HOMBRO[2])];
  const hombroRot = [new THREE.Vector3(), new THREE.Vector3()], hombro = [new THREE.Vector3(), new THREE.Vector3()];
  const caderaLoc = [new THREE.Vector3(-CADERA_X, -.02, 0), new THREE.Vector3(CADERA_X, -.02, 0)], caderaPos = [new THREE.Vector3(), new THREE.Vector3()];
  const poloBrazo = [new THREE.Vector3(-.85, -1, .5), new THREE.Vector3(.85, -1, .5)];
  const poloPierna = new THREE.Vector3(), frente = new THREE.Vector3(0, 0, -1);
  const codo = new THREE.Vector3(), rodilla = new THREE.Vector3(), vTmp = new THREE.Vector3();

  function pose(p) {
    caderaG.position.copy(p.cadera); qCadera.setFromEuler(p.rotCadera); caderaG.quaternion.copy(qCadera);

    torsoG.position.copy(p.cadera);
    eTmp.set(p.torso.x, p.torso.y, p.torso.z, 'YXZ'); qTorso.setFromEuler(eTmp); torsoG.quaternion.copy(qTorso);

    // si la mano no alcanza, el torso se acerca al objetivo (como moto.js)
    for (let it = 0; it < 14; it++) {
      let listo = true;
      for (let i = 0; i < 2; i++) {
        hombroRot[i].copy(hombroLoc[i]).applyQuaternion(qTorso);
        hombro[i].copy(torsoG.position).add(hombroRot[i]);
        vTmp.subVectors(p.manos[i], hombro[i]); const d = vTmp.length();
        if (d > ALCANCE) { torsoG.position.addScaledVector(vTmp, (d - ALCANCE) / d * .7); listo = false; }
      }
      if (listo) break;
    }
    for (let i = 0; i < 2; i++) {
      hombroRot[i].copy(hombroLoc[i]).applyQuaternion(qTorso);
      hombro[i].copy(torsoG.position).add(hombroRot[i]);
      const b = brazosH[i];
      codo.copy(resolver(hombro[i], p.manos[i], L_BRAZO, L_ANTE, poloBrazo[i], b.sup.quaternion, b.inf.quaternion, frente));
      b.sup.position.copy(hombro[i]); b.inf.position.copy(codo);
      b.mano.position.copy(p.manos[i]); b.mano.quaternion.copy(p.qMano);
    }

    eTmp.set(p.cabeza.x, p.cabeza.y, p.cabeza.z, 'YXZ'); qCabeza.setFromEuler(eTmp);
    cabezaG.position.copy(torsoG.position).add(vTmp.copy(CUELLO).applyQuaternion(qTorso));
    cabezaG.quaternion.copy(qTorso).multiply(qCabeza);

    for (let i = 0; i < 2; i++) {
      caderaPos[i].copy(caderaLoc[i]).applyQuaternion(qCadera).add(p.cadera);
      const s = i === 0 ? -1 : 1, pgn = piernas[i], ab = clamp(p.abre ? p.abre[i] : 0, 0, 1);
      poloPierna.set(s * (.20 + .85 * ab), .28, -1);
      rodilla.copy(resolver(caderaPos[i], p.pies[i], L_MUSLO, L_PIERNA, poloPierna, pgn.muslo.quaternion, pgn.pierna.quaternion, frente));
      pgn.muslo.position.copy(caderaPos[i]); pgn.pierna.position.copy(rodilla);
      pgn.pie.position.copy(p.pies[i]); pgn.pie.rotation.set(0, -s * .16, 0);
    }
  }

  return { cuerpo, brazos, pose };
}

function barraGris(g, a, b, r = .012) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = new THREE.Vector3().subVectors(B, A);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 8), GRIS);
  m.position.copy(A).add(B).multiplyScalar(.5); m.quaternion.setFromUnitVectors(_arriba, d.normalize());
  m.castShadow = m.receiveShadow = true; g.add(m); return m;
}

/** Pose de muestra para el visor de modelos: moto deportiva, inclinada y casi recta. */
export function verPiloto(caso = 0) {
  const piloto = crearPiloto(), raiz = new THREE.Group();
  const p = {
    cadera: new THREE.Vector3(0, .90, .28),
    rotCadera: new THREE.Euler(-.55, 0, 0, 'YXZ'),
    torso: new THREE.Euler(-.85, 0, 0, 'YXZ'),
    cabeza: new THREE.Euler(.62, 0, 0, 'YXZ'),
    manos: [new THREE.Vector3(-.29, .88, -.34), new THREE.Vector3(.29, .88, -.34)],
    qMano: new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0, 'YXZ')),
    pies: [new THREE.Vector3(-.17, .40, .42), new THREE.Vector3(.17, .40, .42)],
    abre: [0, 0]
  };
  if (caso === 1) { // curva a la izquierda: cadera desplazada, torso inclinado y rodilla afuera
    p.cadera.set(-.10, .88, .28);
    p.rotCadera.set(-.50, 0, .10, 'YXZ');
    p.torso.set(-.85, 0, .30, 'YXZ');
    p.abre = [1, 0];
  } else if (caso === 2) { // sentado casi recto
    p.rotCadera.set(-.22, 0, 0, 'YXZ');
    p.torso.set(-.35, 0, 0, 'YXZ');
    p.manos[0].set(-.36, 1.12, -.33); p.manos[1].set(.36, 1.12, -.33);
    p.pies[0].set(-.20, .42, .10); p.pies[1].set(.20, .42, .10);
  }
  piloto.pose(p);
  raiz.add(piloto.cuerpo, piloto.brazos);
  // tres barras finas grises de referencia: manillar y dos estribos
  const [mL, mR] = p.manos;
  barraGris(raiz, [mL.x - .045, mL.y, mL.z], [mR.x + .045, mR.y, mR.z], .012);
  for (let i = 0; i < 2; i++) {
    const f = p.pies[i], s = i === 0 ? -1 : 1, y = f.y - .111, z = f.z - .03;
    barraGris(raiz, [f.x - s * .035, y, z], [f.x + s * .095, y, z], .012);
  }
  return { raiz, piloto: { visible: true } };
}
