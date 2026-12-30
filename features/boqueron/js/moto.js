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
const OJO = [0, 1.58, .08];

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
  verde: mat(0x4d5a3a, { roughness: .85 }), negro: mat(0x17191b, { roughness: .7 }),
  goma: mat(0x0e0f10, { roughness: .95 }), motor: mat(0x2b2e31, { roughness: .65 }),
  metal: mat(0x8d9295, { roughness: .4, metalness: .6 }), acero: mat(0x5d6266, { roughness: .45, metalness: .55 }),
  aluminio: mat(0xa9aeb0, { roughness: .35, metalness: .65 }), plata: mat(0xbfc4c6, { roughness: .3, metalness: .7 }),
  asiento: mat(0x141517, { roughness: .9 }), ambar: mat(0xd9861c, { roughness: .45 }),
  placa: mat(0xe7c326, { roughness: .5 }), dorado: mat(0x9a7a34, { roughness: .45, metalness: .5 }),
  casco: mat(0x1a1d21, { roughness: .5 }), visera: mat(0x0b1014, { roughness: .12, metalness: .35 }),
  chaqueta: mat(0x24292f, { roughness: .8 }), pantalon: mat(0x2b323b, { roughness: .9 }),
  bota: mat(0x131416, { roughness: .75 }), guante: mat(0x191b1e, { roughness: .8 }),
  proteccion: mat(0x111315, { roughness: .55 }), mochila: mat(0xd8902a, { roughness: .7 }),
  cuello: mat(0x15171a, { roughness: .85 }), pantalla: mat(0x1c2226, { roughness: .12, metalness: .2, transparent: true, opacity: .55 })
};

function barra(k, a, b, r, m, seg = 8) { // cilindro entre dos puntos
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = new THREE.Vector3().subVectors(B, A);
  const q = k.pon(new THREE.CylinderGeometry(r, r, d.length(), seg), m, (A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2);
  q.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return q;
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
    // chasis tubular y soportes
    k.tubo([0, .97, -.40], [0, .80, -.12], .032, C.negro);
    k.tubo([0, .94, -.42], [0, .40, -.22], .03, C.negro);
    k.tubo([0, .40, -.22], [0, .36, .14], .028, C.negro);
    k.tubo([0, .80, -.05], [0, .78, .52], .026, C.negro);
    k.tubo([0, .78, .52], [0, .86, .92], .022, C.negro);
    for (const s of [-1, 1]) {
      k.tubo([s * .12, .80, -.10], [s * .14, .46, .16], .022, C.negro); // cuna
      k.caja(.035, .20, .34, C.verde, s * .168, .85, -.15, 0, s * -.10, s * -.12); // tapa lateral angulosa
      k.caja(.03, .12, .26, C.negro, s * .16, .775, -.22, 0, 0, s * -.08);
      k.caja(.028, .16, .28, C.verde, s * .155, .735, .30, 0, s * .12, s * -.10); // panel lateral
      k.caja(.012, .05, .16, C.negro, s * .172, .74, .30, 0, s * .12, 0);
      k.caja(.11, .022, .055, C.negro, s * .185, .33, .10); // estribo
      k.caja(.03, .10, .05, C.acero, s * .13, .36, .10);
    }
    // tanque verde mate con tapa de gasolina
    k.pon(new THREE.SphereGeometry(1, 18, 12), C.verde, 0, .865, -.04).scale.set(.185, .115, .30);
    k.caja(.24, .06, .38, C.verde, 0, .925, -.02);
    k.cil(.036, .022, C.metal, 0, .985, -.10);
    k.cil(.044, .008, C.negro, 0, .972, -.10);
    // sillín en dos niveles
    k.caja(.27, .075, .46, C.asiento, 0, .7825, .26);
    k.caja(.24, .07, .34, C.asiento, 0, .825, .67);
    k.caja(.22, .02, .06, C.asiento, 0, .868, .52);
    // guardabarros trasero, cola, parrilla y direccionales
    k.caja(.17, .03, .46, C.verde, 0, .70, .80, -.18, 0, 0);
    k.caja(.15, .03, .16, C.verde, 0, .815, .98, -.35, 0, 0);
    for (const s of [-1, 1]) {
      k.tubo([s * .10, .87, .58], [s * .10, .90, .99], .012, C.negro);
      k.tubo([s * .075, .90, .70], [s * .19, .80, .93], .008, C.negro);
      k.caja(.06, .035, .03, C.ambar, s * .20, .795, .93);
    }
    k.tubo([-.10, .90, .60], [.10, .90, .60], .012, C.negro);
    k.tubo([-.10, .90, .99], [.10, .90, .99], .012, C.negro);
    k.caja(.20, .02, .28, C.negro, 0, .895, .84);
    // escape alto lateral derecho con protector
    k.tubo([.08, .29, -.15], [.10, .30, .10], .026, C.acero);
    k.tubo([.10, .30, .10], [.17, .44, .30], .026, C.acero);
    k.tubo([.17, .44, .30], [.225, .60, .42], .052, C.acero);
    k.tubo([.23, .66, .48], [.255, .81, .88], .06, C.metal);
    k.caja(.035, .085, .32, C.aluminio, .296, .742, .66, -.33, 0, -.05);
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
    // placa amarilla (sin texto)
    k.caja(.17, .11, .012, C.placa, 0, .645, 1.005, -.15, 0, 0);
    k.caja(.19, .015, .03, C.negro, 0, .71, 1.0, -.15, 0, 0);
  }, .62);
  g.add(chasis);

  const freno = new THREE.Mesh(new THREE.BoxGeometry(.15, .05, .035), new THREE.MeshBasicMaterial({ color: 0xa3160c }));
  freno.position.set(0, .80, 1.012); freno.castShadow = true; g.add(freno);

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
    barra(ke, [x, .955, -.400], [x, .70, -.532], .021, C.metal, 8); // barra superior cromada
    barra(ke, [x, .70, -.532], [x, .365, -.70], .030, C.negro, 10); // botella inferior
    for (let i = 0; i < 6; i++) { // fuelles negros de la horquilla
      const t = i * .028, y = .70 + EJE_DIR.y * t, z = -.532 + EJE_DIR.z * t, r = i % 2 ? .039 : .035;
      barra(ke, [x, y, z], [x, y + EJE_DIR.y * .022, z + EJE_DIR.z * .022], r, C.goma, 10);
    }
    ke.tubo([s * .20, 1.13, -.33], [s * .36, 1.27, -.35], .008, C.negro); // tallo del espejo
    ke.caja(.11, .07, .025, C.negro, s * .385, 1.29, -.36, 0, s * -.18, 0);
    ke.caja(.085, .05, .006, C.metal, s * .385, 1.29, -.344, 0, s * -.18, 0);
    ke.tubo([s * .14, .935, -.55], [s * .21, .93, -.56], .007, C.negro); // direccional delantera
    ke.caja(.055, .035, .04, C.ambar, s * .225, .93, -.56);
  }
  ke.caja(.22, .045, .10, C.negro, 0, .985, -.386); // triple clamp superior
  ke.caja(.20, .04, .09, C.negro, 0, .80, -.485);   // triple clamp inferior
  // guardabarros delantero alto tipo pico
  ke.pon(new THREE.CylinderGeometry(.40, .40, .15, 12, 1, true, 1.30, 1.20), C.verde, 0, R_DEL, Z_DEL, 0, 0, Math.PI / 2);
  ke.caja(.13, .025, .16, C.verde, 0, .605, -1.015, .55, 0, 0);
  ke.caja(.10, .02, .10, C.verde, 0, .585, -1.075, .62, 0, 0);
  // farola LED redonda con marco
  ke.cil(.10, .12, C.negro, 0, .925, -.555, Math.PI / 2, 0, 0);
  ke.pon(new THREE.TorusGeometry(.088, .014, 8, 22), C.aluminio, 0, .925, -.618);
  ke.pon(new THREE.TorusGeometry(.065, .008, 6, 20), C.negro, 0, .925, -.626);
  // manillar, puños, palancas, guardamanos y espejos
  ke.tubo([0, .985, -.385], [0, 1.115, -.345], .024, C.negro);
  ke.tubo([-.41, 1.12, -.33], [.41, 1.12, -.33], .012, C.negro);
  for (const s of [-1, 1]) {
    barra(ke, [s * .31, 1.12, -.33], [s * .41, 1.12, -.33], .019, C.goma, 10); // puño
    barra(ke, [s * .22, 1.105, -.365], [s * .395, 1.105, -.355], .007, C.aluminio, 6); // palanca
    ke.caja(.11, .10, .022, C.negro, s * .365, 1.135, -.385, -.25, 0, 0); // guardamanos
    ke.caja(.022, .09, .09, C.negro, s * .425, 1.13, -.36);
    ke.caja(.03, .07, .10, C.verde, s * .365, 1.14, -.36, -.25, 0, 0);
  }
  // pinza delantera
  ke.caja(.045, .10, .06, C.dorado, .072, .44, -.652, .3, 0, 0);
  // carenado/tablero (el bisel; la pantalla va aparte)
  ke.caja(.17, .10, .05, C.negro, 0, 1.075, -.455, -.55, 0, 0);
  cont.add(fundir(est, .58));

  const lenteFaro = new THREE.Mesh(new THREE.CircleGeometry(.079, 24), new THREE.MeshBasicMaterial({ color: 0xfff1cf }));
  // los hijos de cont usan coordenadas de la moto: cont está desplazado -PIVOTE y direccion +PIVOTE
  lenteFaro.position.set(0, .925, -.630); lenteFaro.rotation.y = Math.PI; cont.add(lenteFaro);
  const parabrisas = new THREE.Mesh(new THREE.BoxGeometry(.27, .11, .012), C.pantalla);
  parabrisas.position.set(0, 1.03, -.565); parabrisas.rotation.x = .55; cont.add(parabrisas);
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
    k.tubo([0, .05, 0], [0, .34, 0], .15, C.chaqueta);          // tronco con cintura
    k.caja(.29, .16, .21, C.chaqueta, 0, .08, 0);
    k.caja(.31, .14, .21, C.chaqueta, 0, .36, -.01);            // pecho
    k.caja(.22, .20, .035, C.proteccion, 0, .31, -.118);        // peto
    k.caja(.31, .045, .215, C.proteccion, 0, .105, 0);          // cinturón
    for (const s of [-1, 1]) k.pon(new THREE.SphereGeometry(.08, 10, 8), C.chaqueta, s * .19, .43, 0); // hombros
    k.caja(.24, .30, .12, C.mochila, 0, .28, .155, -.12, 0, 0); // mochila ámbar
    k.caja(.25, .03, .13, C.mochila, 0, .40, .135, -.12, 0, 0);
    k.tubo([0, .05, -.145], [0, .42, -.145], .01, C.proteccion);
  }, .8));

  const cabeza = new THREE.Group(); cabeza.rotation.order = 'YXZ'; cabeza.position.set(0, .465, -.01); torso.add(cabeza);
  cabeza.add(mallaDe(k => {
    k.cil(.05, .10, C.cuello, 0, .0, 0);                        // cuello
    k.pon(new THREE.SphereGeometry(.135, 18, 12), C.casco, 0, .17, 0).scale.set(.94, 1.0, 1.08);
    k.caja(.19, .09, .13, C.casco, 0, .095, -.085, .12, 0, 0);  // mentonera
    k.caja(.10, .035, .04, C.proteccion, 0, .09, -.155, .12, 0, 0);
    k.caja(.22, .022, .10, C.casco, 0, .285, -.085, .18, 0, 0); // pico corto
    k.caja(.09, .025, .12, C.casco, 0, .295, .035);             // alerón
    k.caja(.03, .012, .21, C.proteccion, 0, .30, .01);          // franja central
  }, .6));
  const visor = mallaDe(k => {
    k.pon(new THREE.SphereGeometry(.138, 14, 10), C.visera, 0, .185, -.062).scale.set(.9, .42, .72);
  }, .16);
  cabeza.add(visor);

  const cadera = new THREE.Group(); piloto.add(cadera);
  cadera.add(mallaDe(k => {
    k.pon(new THREE.SphereGeometry(.16, 12, 8), C.pantalon, 0, 0, 0).scale.set(1.0, .55, .82);
    k.caja(.31, .05, .215, C.proteccion, 0, .055, 0);
  }, .85));

  // huesos: cada grupo se coloca en la articulación proximal y se orienta con IK
  function crearBrazo() {
    const sup = hueso(.8, k => {
      k.tubo([0, 0, 0], [0, L_BRAZO1 - .02, 0], .058, C.chaqueta);
      k.pon(new THREE.SphereGeometry(.072, 10, 8), C.proteccion, 0, .015, 0);
    });
    const inf = hueso(.8, k => {
      k.tubo([0, 0, 0], [0, L_BRAZO2 - .03, 0], .05, C.chaqueta);
      k.pon(new THREE.SphereGeometry(.062, 10, 8), C.proteccion, 0, .02, -.015);
      k.cil(.054, .055, C.proteccion, 0, L_BRAZO2 - .055, 0);
    });
    const mano = hueso(.75, k => { // guante con dedos cerrados alrededor del puño
      k.caja(.07, .05, .085, C.guante, 0, .032, .012, .15, 0, 0);
      for (let i = 0; i < 4; i++) {
        const x = -.024 + i * .016;
        k.caja(.014, .046, .022, C.guante, x, .022, -.032, -.35, 0, 0);
        k.caja(.014, .02, .042, C.guante, x, -.012, -.028, .55, 0, 0);
      }
      k.caja(.022, .05, .024, C.guante, .04, .026, .005, .2, 0, -.4);
      k.caja(.06, .012, .03, C.proteccion, 0, .056, .022, .15, 0, 0);
    });
    return { sup, inf, mano };
  }
  function crearPierna() {
    const muslo = hueso(.88, k => {
      k.tubo([0, 0, 0], [0, L_MUSLO - .01, 0], .082, C.pantalon);
    });
    const pierna = hueso(.88, k => {
      k.tubo([0, 0, 0], [0, L_PIERNA - .02, 0], .065, C.pantalon);
      k.pon(new THREE.SphereGeometry(.07, 10, 8), C.proteccion, 0, .05, -.04); // rodillera
      k.caja(.11, .12, .04, C.proteccion, 0, .075, -.072);
    });
    const pie = hueso(.75, k => { // bota sobre el estribo
      k.caja(.095, .06, .26, C.bota, 0, -.05, -.055);
      k.caja(.10, .022, .275, C.proteccion, 0, -.086, -.055);
      k.cil(.062, .16, C.bota, 0, .0, .02);
      k.caja(.10, .075, .13, C.bota, 0, -.03, -.13);
      k.caja(.03, .03, .08, C.proteccion, 0, .05, -.01, -.3, 0, 0);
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
    camara: { atras: 5.4, alto: 2.35, ojo: OJO, ladeo: .55 },
    anima,
    prueba: { puñoI, puñoD, manoI: brazoI.mano, manoD: brazoD.mano, estriboI, estriboD, pieI: piePI, pieD: piePD }
  };
}
