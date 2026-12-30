// Hero XPulse 200 verde mate con conductor articulado por cinemática inversa.
// Convención: mira hacia -Z, X+ es la derecha del conductor, Y arriba, origen a ras de piso.
import * as THREE from 'three';
import { kit, mat, fundir } from './piezas.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const sua = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const suave = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// Medidas principales (m). Rueda delantera de 21", trasera de 18", entre ejes 1,41 m.
const R_DEL = .365, R_TRA = .335, Z_DEL = -.70, Z_TRA = .71;
const PIVOTE = new THREE.Vector3(0, 1.0065, -.373);           // pipa de dirección
const LANZ = 27 * Math.PI / 180;                               // lanzamiento de la horquilla
const EJE_DIR = new THREE.Vector3(0, Math.cos(LANZ), Math.sin(LANZ));
const GRIP = { x: .365, y: 1.12, z: -.33 };                    // puños en el manillar
const FARO = [0, .925, -.632];
const OJO = [0, 1.59, .06];                                   // ojos dentro del casco, en reposo

// Conductor: medidas de huesos y articulaciones (m).
const HIPS = new THREE.Vector3(0, .93, .27);
const HOMBRO = [.195, .445, 0];                                // en el torso, desde la cadera
const L_BRAZO1 = .31, L_BRAZO2 = .29;
const ALCANCE = (L_BRAZO1 + L_BRAZO2) * .985;
const L_MUSLO = .40, L_PIERNA = .40;
const TOBILLO = { x: .20, y: .42, z: .10 };                    // tobillo sobre el estribo
const ESTRIBO_Y = .34;
const CADERA_X = .105, CADERA_Y = -.02;

// Paleta de la moto y del piloto.
const C = {
  verde: mat(0x5c6848, { roughness: .85 }), negro: mat(0x17191b, { roughness: .7 }),
  goma: mat(0x0e0f10, { roughness: .95 }), motor: mat(0x2b2e31, { roughness: .65 }),
  metal: mat(0x8d9295, { roughness: .4, metalness: .6 }), acero: mat(0x5d6266, { roughness: .45, metalness: .55 }),
  aluminio: mat(0xa9aeb0, { roughness: .35, metalness: .65 }), plata: mat(0xbfc4c6, { roughness: .3, metalness: .7 }),
  asiento: mat(0x141517, { roughness: .9 }), ambar: mat(0xd9861c, { roughness: .45 }),
  placa: mat(0xe7c326, { roughness: .5 }), dorado: mat(0x9a7a34, { roughness: .45, metalness: .5 }),
  // piloto: casco hueso con franjas, chaqueta gris, pantalón azulado, botas marrones y guantes negros
  casco: mat(0xe8e2d3, { roughness: .42 }), verdeFranja: mat(0x3d6b45, { roughness: .45 }),
  visera: mat(0x0a0e12, { roughness: .1, metalness: .4 }), reflejo: mat(0x8fb4c7, { roughness: .12, metalness: .3 }),
  chaqueta: mat(0x5b6168, { roughness: .8 }), pantalon: mat(0x3a4656, { roughness: .88 }),
  bota: mat(0x3a2417, { roughness: .72 }), suela: mat(0x1a1310, { roughness: .9 }),
  guante: mat(0x141517, { roughness: .78 }), dorso: mat(0x73797d, { roughness: .65 }),
  proteccion: mat(0x15171a, { roughness: .55 }), mochila: mat(0xd8902a, { roughness: .68 }),
  mochilaOscura: mat(0xb8741d, { roughness: .72 }), correa: mat(0x1e2124, { roughness: .8 }),
  cuello: mat(0x15171a, { roughness: .85 }), pantalla: mat(0x1c2226, { roughness: .12, metalness: .2, transparent: true, opacity: .55 })
};

function barra(k, a, b, r, m, seg = 8) { // cilindro entre dos puntos
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = new THREE.Vector3().subVectors(B, A);
  const q = k.pon(new THREE.CylinderGeometry(r, r, d.length(), seg), m, (A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2);
  q.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return q;
}

const _arriba = new THREE.Vector3(0, 1, 0);
function entre(k, geo, m, a, b) { // coloca una geometría (eje +Y) entre dos puntos
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = new THREE.Vector3().subVectors(B, A);
  const q = k.pon(geo, m, (A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2);
  q.quaternion.setFromUnitVectors(_arriba, d.normalize()); return q;
}

// Extruye un perfil lateral (z, y) a lo ancho de X, centrado, con bisel.
function extruirZY(puntos, ancho, bisel = .012, seg = 2) {
  const s = new THREE.Shape();
  puntos.forEach(([z, y], i) => i ? s.lineTo(-z, y) : s.moveTo(-z, y));
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: ancho, bevelEnabled: bisel > 0, bevelSize: bisel,
    bevelThickness: bisel, bevelSegments: seg, steps: 1, curveSegments: 4 });
  g.translate(0, 0, -ancho / 2); g.rotateY(Math.PI / 2);
  return g;
}

// Extruye un contorno (x, y) hacia ±Z con bisel.
function extruirXY(puntos, prof, bisel = .01, seg = 2) {
  const s = new THREE.Shape();
  puntos.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y));
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: prof, bevelEnabled: bisel > 0, bevelSize: bisel,
    bevelThickness: bisel, bevelSegments: seg, steps: 1, curveSegments: 4 });
  g.translate(0, 0, -prof / 2);
  return g;
}

// Contorno de rectángulo redondeado para extruir.
function formaRedonda(w, h, r, n = 3) {
  const pts = [], x = w / 2, y = h / 2;
  const esquinas = [[x - r, y - r, 0], [-x + r, y - r, 1], [-x + r, -y + r, 2], [x - r, -y + r, 3]];
  for (const [cx, cy, q] of esquinas) for (let i = 0; i <= n; i++) {
    const a = (q + i / n) * Math.PI / 2;
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return pts;
}

// Estrecha o ensancha en X según z (tanque, pico, sillín...).
function estrecharX(geo, fn) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * fn(p.getZ(i)));
  p.needsUpdate = true; geo.computeVertexNormals(); return geo;
}

// Volumen por secciones elípticas apiladas en Y; permite arcos parciales (espalda).
function loftY(secciones, lados = 16, a0 = 0, a1 = Math.PI * 2, tapas = true) {
  const completa = Math.abs(a1 - a0 - Math.PI * 2) < 1e-6, n = lados + 1, pos = [], idx = [];
  for (const q of secciones) for (let i = 0; i <= lados; i++) {
    const a = a0 + (a1 - a0) * i / lados, c = Math.cos(a), s = Math.sin(a);
    pos.push((q.x || 0) + c * q.rx, q.y, (q.z || 0) + s * q.rz);
  }
  for (let j = 0; j < secciones.length - 1; j++) for (let i = 0; i < lados; i++) {
    const a = j * n + i, b = a + 1, c = a + n, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  if (tapas && completa) {
    const q0 = secciones[0], q1 = secciones[secciones.length - 1];
    const i0 = pos.length / 3; pos.push(q0.x || 0, q0.y, q0.z || 0);
    const i1 = pos.length / 3; pos.push(q1.x || 0, q1.y, q1.z || 0);
    const base = (secciones.length - 1) * n;
    for (let i = 0; i < lados; i++) { idx.push(i0, i, i + 1); idx.push(i1, base + i + 1, base + i); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx); g.computeVertexNormals(); return g;
}

// Malla curva sobre un elipsoide (franjas y visera del casco).
function parche(k, m, cx, cy, cz, rx, ry, rz, ua, ub, ta, tb, f = 1.01, nu = 4, nt = 12, forma = null, desfase = 0) {
  const n = nu + 1, pos = [], idx = [];
  for (let j = 0; j <= nt; j++) {
    const q = j / nt, t = ta + (tb - ta) * q, e = forma ? forma(q) : 1, d = desfase * q;
    const u0 = ua * e + d, u1 = ub * e + d;
    for (let i = 0; i <= nu; i++) {
      const u = u0 + (u1 - u0) * i / nu, w = Math.sqrt(Math.max(0, 1 - u * u));
      pos.push(cx + u * rx * f, cy + w * ry * f * Math.cos(t), cz + w * rz * f * Math.sin(t));
    }
  }
  for (let j = 0; j < nt; j++) for (let i = 0; i < nu; i++) {
    const a = j * n + i, b = (j + 1) * n + i, c = a + 1, d = b + 1;
    idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx); g.computeVertexNormals();
  return k.pon(g, m, 0, 0, 0);
}

function mallaDe(construir, rugoso) {
  const t = new THREE.Group(); construir(kit(t)); return fundir(t, rugoso);
}
function hueso(rugoso, construir) {
  const g = new THREE.Group(); g.add(mallaDe(construir, rugoso)); return g;
}

const _ikDir = new THREE.Vector3(), _ikP = new THREE.Vector3(), _ikF = new THREE.Vector3();
const _ikX = new THREE.Vector3(), _ikY = new THREE.Vector3(), _ikZ = new THREE.Vector3();
const _ikM = new THREE.Matrix4();
const _rel = new THREE.Vector3(), _off = new THREE.Vector3();

/** Orienta un hueso modelado sobre +Y (frente -Z) según su dirección y un vector "adelante". */
function orientar(q, dir, frente) {
  _ikY.copy(dir); if (_ikY.lengthSq() < 1e-10) return; _ikY.normalize();
  _ikZ.copy(frente).addScaledVector(_ikY, -frente.dot(_ikY));
  if (_ikZ.lengthSq() < 1e-8) _ikZ.set(0, 0, -1).addScaledVector(_ikY, _ikY.z);
  if (_ikZ.lengthSq() < 1e-8) _ikZ.set(1, 0, 0);
  _ikZ.normalize().negate();
  _ikX.crossVectors(_ikY, _ikZ).normalize(); _ikZ.crossVectors(_ikX, _ikY);
  _ikM.makeBasis(_ikX, _ikY, _ikZ); q.setFromRotationMatrix(_ikM);
}

/** Cinemática inversa de dos huesos: devuelve el codo/rodilla y orienta ambos huesos. */
function resolver(a, t, l1, l2, polo, qA, qB, frente) {
  _ikDir.subVectors(t, a); const d0 = _ikDir.length();
  if (d0 < 1e-6) _ikDir.set(0, 0, -1); else _ikDir.multiplyScalar(1 / d0);
  const d = Math.min(Math.max(d0, 1e-5), l1 + l2 - 1e-4);
  const c1 = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1), s1 = Math.sqrt(Math.max(0, 1 - c1 * c1));
  _ikP.copy(polo).addScaledVector(_ikDir, -polo.dot(_ikDir));
  if (_ikP.lengthSq() < 1e-8) _ikP.set(0, -1, 0).addScaledVector(_ikDir, _ikDir.y);
  _ikP.normalize();
  _ikF.copy(a).addScaledVector(_ikDir, l1 * c1).addScaledVector(_ikP, l1 * s1); // codo o rodilla
  orientar(qA, _ikY.subVectors(_ikF, a), frente);
  orientar(qB, _ikZ.subVectors(t, _ikF), frente);
  return _ikF;
}

export function crearMoto() {
  const raiz = new THREE.Group(), g = new THREE.Group();
  raiz.add(g);
  const ruedas = [];

  // ---------- ruedas (tacos, radios, llanta, disco y pinza) ----------
  function rueda({ r, ancho, radioLlanta, discX, discR, tacos, pinon }) {
    return mallaDe(k => {
      k.pon(new THREE.TorusGeometry(r - .052, .052, 10, 32), C.goma, 0, 0, 0, 0, Math.PI / 2, 0);
      k.pon(new THREE.TorusGeometry(radioLlanta, .016, 6, 28), C.aluminio, 0, 0, 0, 0, Math.PI / 2, 0);
      k.cil(.043, ancho * .78, C.metal, 0, 0, 0, 0, 0, Math.PI / 2);
      for (let i = 0; i < 16; i++) { // 32 radios cruzados
        const a = i / 16 * Math.PI * 2, s = i % 2 ? 1 : -1;
        const hx = s * .028, hx2 = -s * .014, c = Math.cos(a), sn = Math.sin(a);
        barra(k, [hx, c * .04, sn * .04], [hx2, c * (radioLlanta - .004), sn * (radioLlanta - .004)], .0027, C.plata, 4);
      }
      for (let i = 0; i < tacos; i++) { // tacos del neumático alternados
        const a = i / tacos * Math.PI * 2 + (i % 2 ? .06 : 0), x = i % 2 ? ancho * .21 : -ancho * .21;
        k.caja(ancho * .30, .05, .042, C.goma, x, Math.cos(a) * (r - .012), Math.sin(a) * (r - .012), a, 0, 0);
      }
      k.cil(discR, .006, C.plata, discX, 0, 0, 0, 0, Math.PI / 2);
      k.cil(discR * .55, .008, C.acero, discX, 0, 0, 0, 0, Math.PI / 2);
      if (pinon) k.cil(.085, .014, C.acero, -.075, 0, 0, 0, 0, Math.PI / 2);
    }, .7);
  }

  // ---------- chasis, motor, tanque, asientos, escape y parrilla ----------
  const chasis = mallaDe(k => {
    // motor monocilíndrico con aletas y cubrecárter
    k.caja(.34, .24, .34, C.motor, 0, .46, .02);
    k.cil(.095, .04, C.acero, -.175, .44, .05, 0, 0, Math.PI / 2);
    k.cil(.085, .04, C.metal, .175, .47, .04, 0, 0, Math.PI / 2);
    k.cil(.10, .22, C.motor, 0, .635, -.04);
    for (let i = 0; i < 7; i++) k.cil(.142, .012, C.acero, 0, .555 + i * .025, -.04);
    k.caja(.20, .06, .21, C.metal, 0, .765, -.04);
    k.caja(.28, .025, .40, C.aluminio, 0, .305, -.03);
    k.caja(.26, .10, .025, C.aluminio, 0, .345, -.235, .25, 0, 0);
    for (const s of [-1, 1]) { // tapas redondas del motor
      const x = s * .176;
      k.pon(new THREE.CylinderGeometry(.092, .092, .018, 20), C.motor, x, .44, .06, 0, 0, Math.PI / 2);
      k.pon(new THREE.CylinderGeometry(.062, .062, .022, 18), C.acero, x + s * .004, .44, .06, 0, 0, Math.PI / 2);
      k.pon(new THREE.CylinderGeometry(.022, .022, .024, 12), C.aluminio, x + s * .008, .44, .06, 0, 0, Math.PI / 2);
    }
    // pipa de dirección y chasis visible entre el tanque y la farola
    entre(k, new THREE.CylinderGeometry(.05, .054, .17, 16), C.negro, [0, .935, -.409], [0, 1.078, -.337]);
    entre(k, new THREE.CylinderGeometry(.058, .058, .022, 16), C.acero, [0, .928, -.413], [0, .948, -.402]);
    k.tubo([0, .97, -.39], [0, .80, -.12], .03, C.negro);
    k.tubo([0, .94, -.41], [0, .40, -.22], .028, C.negro);
    k.tubo([0, .40, -.22], [0, .36, .14], .026, C.negro);
    k.tubo([0, .80, -.05], [0, .78, .52], .026, C.negro);
    k.tubo([0, .78, .52], [0, .86, .92], .022, C.negro);
    for (const s of [-1, 1]) {
      barra(k, [s * .04, .995, -.385], [s * .11, .905, -.15], .021, C.negro, 8); // viga al tanque
      k.pon(extruirZY([[-.385, .975], [-.30, .965], [-.17, .90], [-.20, .845], [-.335, .88]], .022, .005, 1),
        C.acero, s * .065, 0, 0); // cartela del chasis
      k.tubo([s * .12, .80, -.10], [s * .14, .46, .16], .022, C.negro); // cuna
      k.caja(.11, .022, .055, C.negro, s * .185, .33, .10); // estribo
      k.caja(.03, .10, .05, C.acero, s * .13, .36, .10);
    }
    // tanque con forma: perfil lateral extruido y biselado, ancho en las rodillas y estrecho al sillín
    const tanque = extruirZY([
      [-.30, .80], [-.33, .86], [-.29, .94], [-.20, .982], [-.06, .992], [.06, .982],
      [.16, .94], [.19, .89], [.17, .835], [.08, .80], [-.08, .785]
    ], .25, .022, 3);
    estrecharX(tanque, z => .78 + .22 * suave(-.33, -.12, z) - .30 * suave(-.10, .19, z));
    k.pon(tanque, C.verde, 0, 0, 0);
    k.cil(.036, .022, C.metal, 0, .995, -.10);
    k.cil(.044, .008, C.negro, 0, 1.004, -.10);
    for (const s of [-1, 1]) {
      // carenado lateral anguloso: del tanque a la horquilla y bajada junto al motor
      const carenado = extruirZY([
        [-.20, .935], [-.34, .915], [-.47, .875], [-.49, .83], [-.40, .755],
        [-.25, .67], [-.10, .63], [-.04, .69], [-.07, .79], [-.13, .87]
      ], .034, .009, 2);
      k.pon(carenado, C.verde, s * .158, 0, 0, 0, s * -.10, s * -.04);
      const rejilla = extruirZY([
        [-.20, .878], [-.30, .86], [-.38, .838], [-.39, .82], [-.33, .79],
        [-.24, .745], [-.18, .755], [-.18, .82]
      ], .01, .003, 1);
      k.pon(rejilla, C.negro, s * .181, 0, 0, 0, s * -.10, s * -.04);
      k.cil(.012, .012, C.metal, s * .186, .855, -.24, 0, 0, Math.PI / 2);
      // tapas laterales trianguladas bajo el sillín
      const panel = extruirZY([
        [.05, .80], [.36, .792], [.43, .77], [.32, .675], [.12, .63], [.05, .705]
      ], .026, .008, 2);
      k.pon(panel, C.verde, s * .152, 0, 0, 0, s * .03, 0);
      const tri = extruirZY([[.11, .775], [.31, .77], [.24, .695]], .008, .003, 1);
      k.pon(tri, C.negro, s * .169, 0, 0, 0, s * .03, 0);
    }
    // sillín continuo en dos niveles, pegado al tanque
    const sillin = extruirZY([
      [.135, .855], [.26, .852], [.44, .848], [.53, .848], [.60, .872], [.70, .888],
      [.82, .878], [.86, .848], [.85, .828], [.70, .812], [.56, .798], [.40, .778],
      [.22, .775], [.135, .815]
    ], .25, .02, 2);
    estrecharX(sillin, z => .94 + .06 * suave(.15, .55, z) - .20 * suave(.62, .86, z));
    k.pon(sillin, C.asiento, 0, 0, 0);
    // cola y guardabarros trasero corto sobre la rueda
    const cola = extruirZY([
      [.80, .855], [.90, .850], [.99, .818], [1.015, .778], [.97, .745], [.87, .72], [.80, .735]
    ], .18, .014, 2);
    estrecharX(cola, z => 1 - .18 * suave(.82, 1.02, z));
    k.pon(cola, C.verde, 0, 0, 0);
    {
      const zc = .71, yc = .335, rOut = .435, rIn = .410, pts = [];
      for (let i = 0; i <= 8; i++) { const a = (124 - i * 9) * Math.PI / 180; pts.push([zc + Math.cos(a) * rOut, yc + Math.sin(a) * rOut]); }
      for (let i = 8; i >= 0; i--) { const a = (124 - i * 9) * Math.PI / 180; pts.push([zc + Math.cos(a) * rIn, yc + Math.sin(a) * rIn]); }
      k.pon(extruirZY(pts, .155, .006, 1), C.negro, 0, 0, 0);
    }
    for (const s of [-1, 1]) k.caja(.055, .032, .035, C.ambar, s * .105, .79, .985);
    // parrilla trasera fina, separada del sillín
    for (const s of [-1, 1]) {
      barra(k, [s * .075, .898, .875], [s * .075, .905, 1.035], .009, C.negro, 6);
      barra(k, [s * .07, .80, .93], [s * .075, .90, 1.015], .008, C.negro, 6);
    }
    for (const z of [.878, .93, .982, 1.035]) barra(k, [-.078, .904, z], [.078, .904, z], .008, C.negro, 6);
    // escape de 9 cm: colector curvo, protector calado y boca oscura
    const esc = [[.075, .30, -.16], [.095, .29, .02], [.145, .34, .17], [.20, .45, .27], [.238, .59, .37]];
    for (let i = 0; i < esc.length - 1; i++) {
      barra(k, esc[i], esc[i + 1], .0185, C.acero, 10);
      if (i) k.pon(new THREE.SphereGeometry(.021, 10, 8), C.acero, ...esc[i]);
    }
    const mA = new THREE.Vector3(.243, .62, .45), mB = new THREE.Vector3(.278, .805, .915);
    const dirM = new THREE.Vector3().subVectors(mB, mA), lenM = dirM.length(); dirM.normalize();
    entre(k, new THREE.CylinderGeometry(.044, .046, lenM, 18, 1), C.acero, mA.toArray(), mB.toArray());
    const sm = mA.clone().addScaledVector(dirM, lenM * .58);
    for (let i = 0; i < 4; i++) { // tiras del protector, con huecos que dejan ver la pipa
      const tira = k.pon(new THREE.CylinderGeometry(.052, .052, .27, 3, 1, true, i * 1.57 + .25, .55),
        C.aluminio, sm.x, sm.y, sm.z);
      tira.quaternion.setFromUnitVectors(_arriba, dirM);
    }
    entre(k, new THREE.CylinderGeometry(.051, .051, .024, 18), C.metal,
      [mB.x - dirM.x * .018, mB.y - dirM.y * .018, mB.z - dirM.z * .018], mB.toArray());
    entre(k, new THREE.CylinderGeometry(.039, .039, .02, 16), C.negro,
      [mB.x + dirM.x * .004, mB.y + dirM.y * .004, mB.z + dirM.z * .004],
      [mB.x + dirM.x * .024, mB.y + dirM.y * .024, mB.z + dirM.z * .024]);
    // basculante, amortiguador, cadena y pinzas traseras
    for (const s of [-1, 1]) barra(k, [s * .105, .47, .20], [s * .105, .335, .70], .026, C.motor, 8);
    k.cil(.04, .27, C.acero, 0, .47, .20, 0, 0, Math.PI / 2);
    barra(k, [0, .46, .43], [0, .76, .27], .026, C.metal, 8);
    for (let i = 0; i < 5; i++) {
      const t = .12 + i * .15, y = .46 + (.76 - .46) * t, z = .43 + (.27 - .43) * t;
      barra(k, [0, y - .009, z - .005], [0, y + .009, z + .005], .048, C.plata, 10);
    }
    k.caja(.012, .012, .56, C.acero, -.105, .452, .435, .117, 0, 0); // cadena superior
    k.caja(.012, .012, .56, C.acero, -.105, .323, .435, .258, 0, 0); // cadena inferior
    k.caja(.04, .09, .06, C.dorado, .07, .45, .64, 0, 0, 0); // pinza trasera
    k.caja(.09, .03, .30, C.negro, -.125, .56, .62, .16, 0, 0); // protector de cadena
    // placa amarilla (sin texto) y soporte
    k.caja(.17, .11, .012, C.placa, 0, .645, 1.005, -.15, 0, 0);
    k.caja(.19, .015, .03, C.negro, 0, .71, 1.0, -.15, 0, 0);
    k.caja(.03, .12, .014, C.negro, 0, .695, 1.003, -.15, 0, 0);
  }, .62);
  g.add(chasis);

  const freno = new THREE.Mesh(new THREE.BoxGeometry(.15, .05, .035), new THREE.MeshBasicMaterial({ color: 0xa3160c }));
  freno.position.set(0, .778, 1.022); freno.rotation.x = -.2; freno.castShadow = true; g.add(freno);

  const ruedaTras = new THREE.Group(); ruedaTras.position.set(0, R_TRA, Z_TRA);
  ruedaTras.add(rueda({ r: R_TRA, ancho: .11, radioLlanta: .235, discX: .06, discR: .11, tacos: 28, pinon: true }));
  g.add(ruedaTras); ruedas.push(ruedaTras);

  // ---------- dirección: pivote en la pipa, eje inclinado 27° ----------
  const direccion = new THREE.Group(); direccion.position.copy(PIVOTE); g.add(direccion);
  const cont = new THREE.Group(); cont.position.copy(PIVOTE).negate(); direccion.add(cont); // piezas en coordenadas de la moto

  const ruedaDel = new THREE.Group(); ruedaDel.position.set(0, R_DEL, Z_DEL);
  ruedaDel.add(rueda({ r: R_DEL, ancho: .08, radioLlanta: .273, discX: .062, discR: .132, tacos: 30 }));
  cont.add(ruedaDel); ruedas.unshift(ruedaDel);

  const est = new THREE.Group(), ke = kit(est); // horquilla, guardabarros, faro, manillar, espejos...
  for (const s of [-1, 1]) {
    const x = s * .085;
    barra(ke, [x, .955, -.400], [x, .72, -.52], .021, C.metal, 12); // barra superior cromada
    barra(ke, [x, .72, -.52], [x, .365, -.70], .030, C.negro, 12); // botella inferior
    for (let i = 0; i < 6; i++) { // fuelles negros de la horquilla
      const t = i * .028, y = .70 + EJE_DIR.y * t, z = -.532 + EJE_DIR.z * t, r = i % 2 ? .040 : .036;
      barra(ke, [x, y, z], [x, y + EJE_DIR.y * .022, z + EJE_DIR.z * .022], r, C.goma, 10);
    }
    barra(ke, [x, .665, -.548], [s * .05, .835, -.585], .009, C.negro, 8); // soporte del guardabarros
    ke.tubo([s * .20, 1.13, -.33], [s * .36, 1.27, -.35], .008, C.negro); // tallo del espejo
    ke.caja(.11, .07, .025, C.negro, s * .385, 1.29, -.36, 0, s * -.18, 0);
    ke.caja(.085, .05, .006, C.metal, s * .385, 1.29, -.344, 0, s * -.18, 0);
    ke.tubo([s * .14, .935, -.55], [s * .21, .93, -.56], .007, C.negro); // direccional delantera
    ke.caja(.055, .035, .04, C.ambar, s * .225, .93, -.56);
  }
  ke.caja(.22, .045, .10, C.negro, 0, .985, -.386); // triple clamp superior
  ke.caja(.20, .04, .09, C.negro, 0, .80, -.485);   // triple clamp inferior
  // guardabarros delantero: pico alto, alargado y afilado, a 12-15 cm del neumático
  const picoF = extruirZY([
    [-.50, .842], [-.58, .844], [-.64, .832], [-.70, .892], [-.80, .906], [-.94, .884],
    [-1.05, .848], [-1.105, .814], [-1.10, .792], [-1.04, .826], [-.93, .856], [-.79, .876],
    [-.70, .868], [-.64, .808], [-.58, .820], [-.50, .818]
  ], .165, .012, 2);
  estrecharX(picoF, z => 1 - .48 * suave(.60, 1.10, -z));
  ke.pon(picoF, C.verde, 0, 0, 0);
  // guardabarros corto detrás de la rueda delantera
  {
    const zc = -.70, yc = .365, rOut = .412, rIn = .390, pts = [];
    for (let i = 0; i <= 6; i++) { const a = (10 + i * 8) * Math.PI / 180; pts.push([zc + Math.cos(a) * rOut, yc + Math.sin(a) * rOut]); }
    for (let i = 6; i >= 0; i--) { const a = (10 + i * 8) * Math.PI / 180; pts.push([zc + Math.cos(a) * rIn, yc + Math.sin(a) * rIn]); }
    ke.pon(extruirZY(pts, .125, .005, 1), C.negro, 0, 0, 0);
  }
  // carenado que une el tanque con la farola
  const carenadoF = extruirZY([
    [-.335, .875], [-.335, .985], [-.385, 1.03], [-.47, 1.052], [-.55, 1.01],
    [-.575, .93], [-.545, .86], [-.45, .83], [-.38, .842]
  ], .19, .015, 2);
  estrecharX(carenadoF, z => 1 - .16 * suave(.35, .58, -z));
  ke.pon(carenadoF, C.verde, 0, 0, 0);
  for (const s of [-1, 1]) { // rejillas laterales del carenado
    ke.caja(.012, .028, .105, C.negro, s * .102, .94, -.46, -.05, s * .10, 0);
    ke.caja(.010, .022, .085, C.negro, s * .099, .885, -.46, .12, s * .10, 0);
  }
  // farola LED redonda con marco (32 segmentos)
  ke.pon(new THREE.CylinderGeometry(.105, .098, .115, 32), C.negro, 0, .925, -.575, Math.PI / 2, 0, 0);
  ke.pon(new THREE.TorusGeometry(.092, .013, 12, 32), C.aluminio, 0, .925, -.636);
  ke.pon(new THREE.TorusGeometry(.071, .007, 8, 32), C.negro, 0, .925, -.642);
  // manillar, puños, palancas, guardamanos y espejos
  ke.tubo([0, .985, -.385], [0, 1.115, -.345], .024, C.negro);
  ke.tubo([-.41, 1.12, -.33], [.41, 1.12, -.33], .012, C.negro);
  for (const s of [-1, 1]) {
    barra(ke, [s * .31, 1.12, -.33], [s * .41, 1.12, -.33], .019, C.goma, 12); // puño
    barra(ke, [s * .22, 1.105, -.365], [s * .395, 1.105, -.355], .007, C.aluminio, 8); // palanca
    const guarda = extruirXY(formaRedonda(.10, .11, .028), .022, .006, 1);
    ke.pon(guarda, C.negro, s * .365, 1.135, -.385, -.25, 0, 0); // guardamanos
    ke.caja(.022, .09, .09, C.negro, s * .425, 1.13, -.36);
    ke.caja(.03, .07, .10, C.verde, s * .365, 1.14, -.36, -.25, 0, 0);
  }
  // pinza delantera y bisel del tablero
  ke.caja(.045, .10, .06, C.dorado, .072, .44, -.652, .3, 0, 0);
  ke.caja(.17, .10, .05, C.negro, 0, 1.075, -.455, -.55, 0, 0);
  cont.add(fundir(est, .58));

  const lenteFaro = new THREE.Mesh(new THREE.CircleGeometry(.082, 32), new THREE.MeshBasicMaterial({ color: 0xfff1cf }));
  // los hijos de cont usan coordenadas de la moto: cont está desplazado -PIVOTE y direccion +PIVOTE
  lenteFaro.position.set(0, .925, -.634); lenteFaro.rotation.y = Math.PI; cont.add(lenteFaro);
  const formaPanta = new THREE.Shape();
  formaPanta.moveTo(-.13, 0); formaPanta.lineTo(.13, 0); formaPanta.lineTo(.10, .12);
  formaPanta.lineTo(-.10, .12); formaPanta.closePath();
  const gPanta = new THREE.ExtrudeGeometry(formaPanta, { depth: .01, bevelEnabled: false });
  gPanta.translate(0, 0, -.005);
  const parabrisas = new THREE.Mesh(gPanta, C.pantalla);
  parabrisas.position.set(0, 1.02, -.555); parabrisas.rotation.x = .45; cont.add(parabrisas);
  const tab = new THREE.Mesh(new THREE.BoxGeometry(.13, .075, .008), new THREE.MeshBasicMaterial({ color: 0x0d262e }));
  tab.position.set(0, 1.0896, -.4311); tab.rotation.x = -.55; cont.add(tab); // pantalla del tablero, visible en casco
  const brillo = new THREE.Mesh(new THREE.BoxGeometry(.075, .012, .003), new THREE.MeshBasicMaterial({ color: 0x7fdfff }));
  brillo.position.set(0, .008, .006); tab.add(brillo);

  const puñoI = new THREE.Object3D(), puñoD = new THREE.Object3D();
  puñoI.position.set(-GRIP.x, GRIP.y, GRIP.z); puñoD.position.set(GRIP.x, GRIP.y, GRIP.z);
  cont.add(puñoI, puñoD);

  // ---------- conductor: torso, cabeza, cadera y brazos/piernas con IK ----------
  const piloto = new THREE.Group(), brazos = new THREE.Group(); g.add(piloto, brazos);

  const torso = new THREE.Group(); torso.rotation.order = 'YXZ'; piloto.add(torso);
  torso.add(mallaDe(k => {
    // chaqueta con forma: hombros más anchos que la cintura y espalda ligeramente curva
    k.pon(loftY([
      { y: .02, rx: .145, rz: .105, z: 0 },
      { y: .10, rx: .148, rz: .108, z: .004 },
      { y: .20, rx: .162, rz: .112, z: .012 },
      { y: .30, rx: .185, rz: .118, z: .016 },
      { y: .38, rx: .205, rz: .118, z: .008 },
      { y: .44, rx: .195, rz: .106, z: 0 },
      { y: .475, rx: .155, rz: .088, z: 0 }
    ], 18), C.chaqueta, 0, 0, 0);
    // franjas ámbar en la espalda
    for (const [y, rx, rz, z] of [[.165, .155, .109, .008], [.255, .176, .114, .014]]) {
      k.pon(loftY([
        { y: y - .017, rx: rx + .003, rz: rz + .003, z },
        { y: y + .017, rx: rx + .003, rz: rz + .003, z }
      ], 16, Math.PI * .03, Math.PI * .97, false), C.ambar, 0, 0, 0);
    }
    for (const s of [-1, 1]) { // hombros negros
      const h = k.pon(new THREE.SphereGeometry(.082, 16, 12), C.proteccion, s * .192, .438, 0);
      h.scale.set(1.02, .86, 1.06);
    }
    k.pon(extruirXY(formaRedonda(.19, .21, .035), .028, .006, 2), C.proteccion, 0, .30, -.115, .05, 0, 0); // peto
    k.caja(.012, .24, .008, C.negro, 0, .25, -.133, .05, 0, 0); // cremallera
    k.pon(loftY([
      { y: .062, rx: .151, rz: .112, z: .003 },
      { y: .102, rx: .153, rz: .114, z: .004 }
    ], 18), C.negro, 0, 0, 0); // cinturón
    // mochila ámbar con volumen redondeado, bolsillo, tapa y correas
    k.pon(extruirZY([
      [.09, .10], [.18, .065], [.26, .115], [.285, .24], [.275, .38], [.215, .445],
      [.125, .455], [.075, .40], [.07, .27], [.075, .16]
    ], .23, .03, 3), C.mochila, 0, 0, 0);
    k.pon(extruirXY(formaRedonda(.17, .115, .03), .05, .012, 2), C.mochilaOscura, 0, .19, .30);
    k.caja(.11, .008, .006, C.negro, 0, .228, .337, 0, 0, 0);
    k.pon(extruirZY([
      [.08, .40], [.125, .462], [.22, .46], [.285, .395], [.28, .35],
      [.21, .412], [.13, .418], [.085, .355]
    ], .27, .018, 2), C.mochilaOscura, 0, 0, 0);
    for (const s of [-1, 1]) { // correas sobre los hombros
      barra(k, [s * .105, .405, .115], [s * .135, .478, 0], .019, C.correa, 8);
      barra(k, [s * .135, .478, 0], [s * .142, .37, -.108], .019, C.correa, 8);
      k.caja(.034, .026, .012, C.metal, s * .141, .33, -.117, .05, 0, 0);
    }
  }, .8));

  const cabeza = new THREE.Group(); cabeza.rotation.order = 'YXZ'; cabeza.position.set(0, .465, -.01); torso.add(cabeza);
  const CR = [.130, .142, .152]; // semiejes del casco ovalado
  cabeza.add(mallaDe(k => {
    k.cil(.052, .10, C.cuello, 0, 0, 0); // cuello
    const casco = k.pon(new THREE.SphereGeometry(1, 32, 20), C.casco, 0, .175, 0);
    casco.scale.set(CR[0], CR[1], CR[2]);
    const menton = k.pon(new THREE.SphereGeometry(1, 24, 14), C.casco, 0, .085, -.062);
    menton.scale.set(.112, .076, .108); // mentonera integrada y redondeada
    // franjas del casco: negra central, verdes a los lados y filetes negros
    parche(k, C.negro, 0, .175, 0, ...CR, -.17, .17, -.60, 1.55, 1.006, 3, 14);
    for (const s of [-1, 1]) {
      parche(k, C.verdeFranja, 0, .175, 0, ...CR, s * .21, s * .40, -.60, 1.55, 1.006, 2, 14);
      parche(k, C.negro, 0, .175, 0, ...CR, s * .45, s * .51, -.60, 1.55, 1.006, 1, 14);
    }
    // pico integrado, delgado y afilado hacia adelante
    const pico = extruirZY([
      [-.04, .300], [-.10, .312], [-.18, .306], [-.25, .282], [-.292, .262],
      [-.286, .252], [-.24, .266], [-.17, .282], [-.10, .287], [-.04, .277]
    ], .22, .005, 2);
    estrecharX(pico, z => 1 - .55 * suave(.06, .29, -z));
    k.pon(pico, C.casco, 0, 0, 0);
    k.caja(.085, .016, .012, C.negro, 0, .092, -.168, .14, 0, 0); // rejilla de la mentonera
    for (const s of [-1, 1]) k.cil(.012, .012, C.acero, s * .128, .18, -.012, 0, 0, Math.PI / 2); // bisagras
    k.caja(.07, .016, .07, C.negro, 0, .303, .055, .28, 0, 0); // ventilación trasera
  }, .5));
  const visor = mallaDe(k => {
    const forma = q => Math.max(.06, Math.pow(Math.max(0, 1 - Math.pow(Math.abs(q * 2 - 1), 4)), 1 / 4));
    parche(k, C.visera, 0, .175, 0, ...CR, -.72, .72, -1.88, -.86, 1.014, 8, 12, forma);
    parche(k, C.reflejo, 0, .175, 0, ...CR, -.58, -.34, -1.28, -1.04, 1.022, 2, 4, null, .18); // reflejo oblicuo
    parche(k, C.reflejo, 0, .175, 0, ...CR, -.66, -.58, -1.50, -1.34, 1.022, 1, 3, null, .16);
  }, .12);
  cabeza.add(visor);

  const cadera = new THREE.Group(); piloto.add(cadera);
  cadera.add(mallaDe(k => {
    k.pon(new THREE.SphereGeometry(.16, 16, 10), C.pantalon, 0, 0, 0).scale.set(1.0, .55, .82);
    k.pon(loftY([
      { y: .035, rx: .152, rz: .108 },
      { y: .075, rx: .154, rz: .11 }
    ], 16), C.negro, 0, 0, 0);
  }, .85));

  // huesos: cada grupo se coloca en la articulación proximal y se orienta con IK
  function crearBrazo() {
    const sup = hueso(.76, k => {
      // hombro y codo negros, manga gris con franja ámbar
      k.pon(new THREE.SphereGeometry(.074, 16, 12), C.proteccion, 0, .012, 0).scale.set(1.02, .92, 1.04);
      const h = L_BRAZO1 - .03;
      k.pon(new THREE.CylinderGeometry(.053, .061, h, 16, 1), C.chaqueta, 0, .015 + h / 2, 0);
      k.pon(new THREE.CylinderGeometry(.0625, .0635, .032, 16, 1), C.ambar, 0, .195, 0);
      k.pon(new THREE.SphereGeometry(.060, 16, 10), C.proteccion, 0, L_BRAZO1 - .012, 0).scale.set(1, .88, 1);
    });
    const inf = hueso(.76, k => {
      // antebrazo completo: codo negro, manga con franja y puño del guante
      k.pon(new THREE.SphereGeometry(.058, 16, 10), C.proteccion, 0, 0, 0);
      const h = L_BRAZO2 - .07;
      k.pon(new THREE.CylinderGeometry(.044, .052, h, 16, 1), C.chaqueta, 0, .02 + h / 2, 0);
      k.pon(new THREE.CylinderGeometry(.0535, .0545, .03, 16, 1), C.ambar, 0, .085, 0);
      k.pon(new THREE.SphereGeometry(.052, 14, 8), C.proteccion, 0, .012, -.014).scale.set(.92, 1.12, 1);
      k.pon(new THREE.CylinderGeometry(.044, .048, .07, 16, 1), C.guante, 0, L_BRAZO2 - .04, 0); // puño
    });
    const mano = hueso(.72, k => { // guante con dedos cerrados y dorso gris
      k.pon(new THREE.SphereGeometry(.046, 16, 10), C.guante, 0, .020, .006).scale.set(.85, .85, 1.15);
      k.caja(.068, .048, .082, C.guante, 0, .032, .012, .15, 0, 0);
      for (let i = 0; i < 4; i++) {
        const x = -.024 + i * .016;
        k.caja(.014, .046, .022, C.guante, x, .022, -.032, -.35, 0, 0);
        k.caja(.014, .02, .042, C.guante, x, -.012, -.028, .55, 0, 0);
      }
      k.caja(.022, .05, .024, C.guante, .04, .026, .005, .2, 0, -.4);
      k.caja(.06, .014, .044, C.dorso, 0, .057, .020, .15, 0, 0);
    });
    return { sup, inf, mano };
  }
  function crearPierna() {
    const muslo = hueso(.86, k => {
      k.pon(new THREE.CylinderGeometry(.072, .085, L_MUSLO - .02, 16, 1), C.pantalon, 0, L_MUSLO / 2 - .005, 0);
      k.pon(new THREE.SphereGeometry(.086, 14, 10), C.pantalon, 0, .02, 0).scale.set(1, .8, 1);
    });
    const pierna = hueso(.86, k => {
      const h = L_PIERNA - .03;
      k.pon(new THREE.CylinderGeometry(.056, .066, h, 16, 1), C.pantalon, 0, h / 2 + .01, 0);
      k.pon(new THREE.SphereGeometry(.064, 14, 10), C.proteccion, 0, .03, -.024).scale.set(1.05, 1.15, .85); // rodillera
      k.caja(.105, .11, .035, C.proteccion, 0, .065, -.062, .12, 0, 0);
      k.pon(new THREE.CylinderGeometry(.052, .06, .06, 14, 1), C.proteccion, 0, .095, -.012);
    });
    const pie = hueso(.72, k => { // bota marrón oscuro sobre el estribo
      k.caja(.095, .062, .25, C.bota, 0, -.045, -.05);
      k.caja(.10, .022, .268, C.suela, 0, -.088, -.05);
      k.cil(.062, .16, C.bota, 0, 0, .02);
      k.pon(new THREE.SphereGeometry(.064, 14, 10), C.bota, 0, -.01, .02).scale.set(.95, 1, 1.05);
      k.caja(.10, .075, .13, C.bota, 0, -.028, -.13);
      k.caja(.03, .03, .08, C.correa, 0, .05, -.01, -.3, 0, 0);
    });
    return { muslo, pierna, pie };
  }
  const brazoI = crearBrazo(), brazoD = crearBrazo(), piernaI = crearPierna(), piernaD = crearPierna();
  brazos.add(brazoI.sup, brazoI.inf, brazoI.mano, brazoD.sup, brazoD.inf, brazoD.mano);
  piloto.add(piernaI.muslo, piernaI.pierna, piernaD.muslo, piernaD.pierna, piernaI.pie, piernaD.pie);

  // puntos de prueba: puños en la dirección, manos en los huesos, estribos en la moto y planta de la bota
  const estriboI = new THREE.Object3D(), estriboD = new THREE.Object3D();
  estriboI.position.set(-TOBILLO.x, ESTRIBO_Y, TOBILLO.z); estriboD.position.set(TOBILLO.x, ESTRIBO_Y, TOBILLO.z); g.add(estriboI, estriboD);
  const piePI = new THREE.Object3D(), piePD = new THREE.Object3D();
  piePI.position.set(0, -.08, 0); piePD.position.set(0, -.08, 0); piernaI.pie.add(piePI); piernaD.pie.add(piePD);

  // ---------- estado de animación y cinemática ----------
  let listo = false, incPrev = 0, incVel = 0, angBajo = 0, pulso = 0, sost = 0, comp = 0, cabeceo = 0, agachado = 0, frenada = 0;
  const qDir = new THREE.Quaternion();
  const hombroRot = [new THREE.Vector3(), new THREE.Vector3()];
  const hombroLoc = new THREE.Vector3(-HOMBRO[0], HOMBRO[1], HOMBRO[2]), hombroLocD = new THREE.Vector3(HOMBRO[0], HOMBRO[1], HOMBRO[2]);
  const objetivo = [new THREE.Vector3(), new THREE.Vector3()];
  const hombro = [new THREE.Vector3(), new THREE.Vector3()];
  const caderaLocal = [new THREE.Vector3(-CADERA_X, CADERA_Y, 0), new THREE.Vector3(CADERA_X, CADERA_Y, 0)];
  const caderaPos = [new THREE.Vector3(), new THREE.Vector3()];
  const tobillo = [new THREE.Vector3(-TOBILLO.x, TOBILLO.y, TOBILLO.z), new THREE.Vector3(TOBILLO.x, TOBILLO.y, TOBILLO.z)];
  const poloBrazo = [new THREE.Vector3(-.85, -1, .5), new THREE.Vector3(.85, -1, .5)];
  const poloPierna = [new THREE.Vector3(-.22, .3, -1), new THREE.Vector3(.22, .3, -1)];
  const frente = new THREE.Vector3(0, 0, -1);
  const ejes = [[brazoI, -1], [brazoD, 1]], piernas = [[piernaI, -1], [piernaD, 1]];
  const _codo = new THREE.Vector3(), _rodilla = new THREE.Vector3(), _v = new THREE.Vector3();

  /** Punto del espacio de g que sigue a la dirección (giro y compresión de horquilla). */
  function puntoDir(out, x, y, z) {
    _rel.set(x - PIVOTE.x, y - PIVOTE.y, z - PIVOTE.z).applyQuaternion(qDir);
    out.set(PIVOTE.x + _rel.x + _off.x, PIVOTE.y + _rel.y + _off.y, PIVOTE.z + _rel.z + _off.z);
    return out;
  }

  function anima(est, dt) {
    const d = clamp(+dt || 0, 1e-4, .05);
    const vv = Number.isFinite(est.v) ? Math.max(0, est.v) : 0;
    const inc = Number.isFinite(est.inc) ? clamp(est.inc, -1.2, 1.2) : 0;
    const giro = Number.isFinite(est.giro) ? clamp(est.giro, -1, 1) : 0;
    const gas = !!est.gas, freno = !!est.freno;
    if (!listo) { incPrev = inc; listo = true; }

    // --- dirección: a baja velocidad hacia la curva; a alta, contramanillar ---
    const tasa = clamp((inc - incPrev) / d, -6, 6); incPrev = inc;
    incVel = sua(incVel, tasa, 12, d);                          // velocidad de cambio de inclinación
    const baja = 1 - suave(5.56, 9.72, vv);                     // 20 a 35 km/h
    angBajo = sua(angBajo, giro * .436, 9, d);                  // hasta 25°
    const pulsoObj = -clamp(incVel / .7, -1, 1) * (.5 + .5 * Math.abs(giro)) * .105; // 3 a 6° al iniciar
    pulso = sua(pulso, pulsoObj, 15, d);
    const sostObj = -clamp(inc / .25, -1, 1) * (.017 + .018 * clamp(Math.abs(inc) / .7, 0, 1)); // 1 a 2°
    sost = sua(sost, sostObj, 8, d);
    const alto = clamp(pulso + sost, -.104, .104);              // el contramanillar total no pasa de 6°
    const ang = clamp(angBajo * baja + alto * (1 - baja), -.46, .46);
    qDir.setFromAxisAngle(EJE_DIR, ang);

    // --- cabeceo, compresión de horquilla y balanceo ---
    agachado = sua(agachado, clamp(vv / 34, 0, 1), 2.5, d);
    frenada = sua(frenada, freno ? 1 : 0, 7, d);
    cabeceo = sua(cabeceo, clamp(vv / 6, 0, 1) * (freno ? -.03 : gas ? .011 : 0), 8, d);
    comp = sua(comp, freno ? .02 : gas ? -.006 : 0, 9, d);
    g.rotation.set(cabeceo, 0, inc);
    direccion.quaternion.copy(qDir);
    _off.set(0, -EJE_DIR.y * comp * .45, -EJE_DIR.z * comp * .45);
    direccion.position.copy(PIVOTE).add(_off);

    // --- ruedas ---
    ruedaDel.rotation.x -= vv * d / R_DEL;
    ruedaTras.rotation.x -= vv * d / R_TRA;

    // --- cadera y torso: se cuelgan al interior, se agachan con la velocidad ---
    const xCadera = -clamp(.045 * inc, -.055, .055), rollT = .20 * inc, yawT = .10 * Math.sin(inc);
    const pitchT = .27 + .22 * agachado - .10 * frenada * (.35 + .65 * agachado);
    cadera.position.set(xCadera, HIPS.y, HIPS.z);
    cadera.rotation.set(0, yawT * .3, .45 * inc);
    torso.position.set(xCadera, HIPS.y + .015, HIPS.z);
    torso.rotation.set(-pitchT, yawT, rollT);

    // --- brazos: objetivos en los puños y alcance limitado moviendo el torso ---
    puntoDir(objetivo[0], -GRIP.x, GRIP.y, GRIP.z);
    puntoDir(objetivo[1], GRIP.x, GRIP.y, GRIP.z);
    hombroRot[0].copy(hombroLoc).applyEuler(torso.rotation); hombroRot[1].copy(hombroLocD).applyEuler(torso.rotation);
    for (let it = 0; it < 14; it++) {
      let listoAlcance = true;
      for (let i = 0; i < 2; i++) {
        hombro[i].copy(torso.position).add(hombroRot[i]);
        _v.subVectors(objetivo[i], hombro[i]); const dist = _v.length();
        if (dist > ALCANCE) { torso.position.addScaledVector(_v, (dist - ALCANCE) / dist * .7); listoAlcance = false; }
      }
      if (listoAlcance) break;
    }
    for (let i = 0; i < 2; i++) {
      const b = ejes[i][0];
      hombro[i].copy(torso.position).add(hombroRot[i]);
      _codo.copy(resolver(hombro[i], objetivo[i], L_BRAZO1, L_BRAZO2, poloBrazo[i], b.sup.quaternion, b.inf.quaternion, frente));
      b.sup.position.copy(hombro[i]); b.inf.position.copy(_codo);
      b.mano.position.copy(objetivo[i]); b.mano.quaternion.copy(qDir);
    }

    // --- cabeza: se endereza hacia el horizonte y mira hacia la curva ---
    cabeza.rotation.set(pitchT * .65, clamp(inc * .45, -.36, .36), -1.0 * inc);

    // --- piernas: cadera al tobillo sobre el estribo ---
    for (let i = 0; i < 2; i++) {
      const p = piernas[i][0];
      caderaPos[i].copy(caderaLocal[i]).applyEuler(cadera.rotation).add(cadera.position);
      p.muslo.position.copy(caderaPos[i]);
      _rodilla.copy(resolver(caderaPos[i], tobillo[i], L_MUSLO, L_PIERNA, poloPierna[i], p.muslo.quaternion, p.pierna.quaternion, frente));
      p.pierna.position.copy(_rodilla);
      p.pie.position.copy(tobillo[i]); p.pie.rotation.set(0, i ? -.12 : .12, 0);
    }
  }

  // pose inicial en reposo para que la moto ya se vea armada antes del primer cuadro
  anima({ v: 0, inc: 0, giro: 0, a: 0, gas: false, freno: false }, 1 / 60);

  return {
    id: 'xpulse', nombre: 'Hero XPulse 200', raiz, g, piloto, brazos, direccion, freno, ruedas, tab,
    faro: FARO, medio: { ancho: .33, largo: 1 },
    fis: { acel: 6.6, vmax: 38, freno: 9.5, agarre: 9.6, giro: 5.5 },
    camara: { atras: 5.4, alto: 2.35, ojo: OJO, baja: .22, ladeo: .55 },
    anima,
    prueba: { puñoI, puñoD, manoI: brazoI.mano, manoD: brazoD.mano, estriboI, estriboD, pieI: piePI, pieD: piePD }
  };
}
