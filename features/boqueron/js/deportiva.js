// Kaze 600 RR: supersport de 600 cc con carenado integral, según el contrato de vehículo jugable.
// Mira hacia -Z, X+ es la derecha del conductor, Y arriba, origen a ras de piso.
import * as THREE from 'three';
import { kit, mat, fundir } from './piezas.js';
import { suaviza, jaula } from './suave.js';
import * as Piloto from './piloto.js';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const sua = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const suave = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const UP = new THREE.Vector3(0, 1, 0), EJE_Z = new THREE.Vector3(0, 0, 1);

const R_DEL = .30, R_TRA = .315, Z_DEL = -.69, Z_TRA = .315 + .375;
const PIVOTE = new THREE.Vector3(0, .92, -.42);
const LANZ = 24 * Math.PI / 180;
const EJE_DIR = new THREE.Vector3(0, Math.cos(LANZ), Math.sin(LANZ));
const GRIP = { x: .29, y: .88, z: -.34 };
const FARO = [0, .84, -.76], OJO = [0, 1.33, .10];
const PIE = [.17, .40, .42];

// Paleta numérica: en las mallas fundidas el material solo aporta su color.
const C = {
  pintura: 0xff4a1c, negro: 0x15181c, blanco: 0xf1efe8, goma: 0x0e0f11, surco: 0x060708,
  asiento: 0x15181c, motor: 0x2a2e32, motorOsc: 0x1c1f22, alum: 0xb7bcbf, alumOsc: 0x848a8f,
  acero: 0x5d6469, cromo: 0xd9dde0, oro: 0xc9a24a, disco: 0xa7adb2, pinza: 0xc3201a,
  placa: 0xf0c21a, radiador: 0x343a40, escape: 0x8e8a82, boca: 0x080809, ambar: 0xe08a1a,
  espejo: 0x9fb6c6, tornillo: 0x2b3034, lente: 0xa8c8dc, ceja: 0xffffff, teja: 0x262a2e, lamina: 0x4a5259
};

// Perfiles de media sección [x, y] de abajo hacia arriba (centro → lado derecho → centro).
const perfil8 = (xm, yb, yt) => { const h = yt - yb; return [[0, yb], [xm * .55, yb + .015 * h], [xm * .93, yb + .16 * h], [xm, yb + .40 * h], [xm * .99, yb + .63 * h], [xm * .74, yb + .87 * h], [xm * .34, yt - .006 * h], [0, yt]]; };
const perfilCostado = (xm, xb, yb, yt) => { const h = yt - yb; return [[0, yb], [xb * .5, yb + .004 * h], [xb, yb + .10 * h], [xb + (xm - xb) * .55, yb + .36 * h], [xm, yb + .60 * h], [xm * .96, yb + .84 * h], [xm * .58, yt], [0, yt]]; };
const perfil7 = (xm, yb, yt) => { const h = yt - yb; return [[0, yb], [xm * .55, yb + .012 * h], [xm * .93, yb + .14 * h], [xm, yb + .40 * h], [xm * .90, yb + .68 * h], [xm * .55, yb + .90 * h], [0, yt]]; };
const perfilTapa = (xm, yb, yt) => { const h = yt - yb; return [[0, yb], [xm * .78, yb + .004 * h], [xm, yb + .45 * h], [xm * .90, yt - .05 * h], [xm * .5, yt], [0, yt]]; };

function extruirZY(puntos, ancho, bisel = .01, seg = 2) {
  const s = new THREE.Shape();
  puntos.forEach(([z, y], i) => i ? s.lineTo(-z, y) : s.moveTo(-z, y));
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: ancho, bevelEnabled: bisel > 0, bevelSize: bisel, bevelThickness: bisel, bevelSegments: seg, steps: 1, curveSegments: 4 });
  g.translate(0, 0, -ancho / 2); g.rotateY(Math.PI / 2);
  return g;
}

function juntarGeos(geos) { // una sola geometría sin índices para la pintura
  const P = [], N = [];
  for (const g of geos) { const p = g.attributes.position.array, n = g.attributes.normal.array; for (let i = 0; i < p.length; i++) { P.push(p[i]); N.push(n[i]); } }
  const b = new THREE.BufferGeometry();
  b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  b.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  return b;
}

export function crearDeportiva({ ligera = false } = {}) {
  const raiz = new THREE.Group(), g = new THREE.Group(), ruedas = [];
  raiz.add(g);
  const s2 = n => ligera ? Math.max(4, Math.round(n / 2)) : n;

  const matCache = new Map();
  const mc = c => { let m = matCache.get(c); if (!m) { m = mat(c, { roughness: .5 }); matCache.set(c, m); } return m; };

  const poner = (k, geo, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => k.pon(geo, mc(c), x, y, z, rx, ry, rz);
  const caja = (k, w, h, d, c, x, y, z, rx = 0, ry = 0, rz = 0) => poner(k, new THREE.BoxGeometry(w, h, d), c, x, y, z, rx, ry, rz);
  const cil = (k, r, l, c, x, y, z, rx = 0, ry = 0, rz = 0, seg = 14, r2 = r) => poner(k, new THREE.CylinderGeometry(r2, r, l, s2(seg)), c, x, y, z, rx, ry, rz);
  const esf = (k, r, c, x, y, z, sx = 1, sy = 1, sz = 1, ws = 14, hs = 10) => { const m = poner(k, new THREE.SphereGeometry(r, s2(ws), s2(hs)), c, x, y, z); m.scale.set(sx, sy, sz); return m; };
  function barra(k, a, b, r, c, seg = 8) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = new THREE.Vector3().subVectors(B, A);
    const q = k.pon(new THREE.CylinderGeometry(r, r, d.length(), s2(seg)), mc(c), (A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2);
    q.quaternion.setFromUnitVectors(UP, d.normalize()); return q;
  }
  function viga(k, a, b, w, t, c) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = new THREE.Vector3().subVectors(B, A);
    const q = k.pon(new THREE.BoxGeometry(w, d.length(), t), mc(c), (A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2);
    q.quaternion.setFromUnitVectors(UP, d.normalize()); return q;
  }
  function entre2(k, a, b, rA, rB, c, seg = 14, abierto = false) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = new THREE.Vector3().subVectors(B, A);
    const q = k.pon(new THREE.CylinderGeometry(rB, rA, d.length(), s2(seg), 1, abierto), mc(c), (A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2);
    q.quaternion.setFromUnitVectors(UP, d.normalize()); return q;
  }
  function tuboCurvo(k, pts, r, c, seg = 12, rad = 7) {
    const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)));
    return poner(k, new THREE.TubeGeometry(curve, s2(seg), r, s2(rad), false), c);
  }

  // ---------- carrocería: carenado, tanque, sillín y colín con subdivisión Catmull-Clark ----------
  const geoPintura = [], grupoResto = new THREE.Group();
  function sumarSuave(m, nivel = ligera ? 2 : 3) {
    const o = suaviza(m, nivel);
    for (const k in o) {
      if (k === 'pintura') geoPintura.push(o[k]);
      else grupoResto.add(new THREE.Mesh(o[k], mc(C[k] ?? C.negro)));
    }
  }

  // carenado de una sola pieza: nariz afilada, costado que baja detrás de la rueda y quilla que se cierra hacia atrás.
  // Media sección de abajo hacia arriba; la parte más ancha va arriba en la nariz y a media altura en el costado.
  const lado = (x, yb, yt, alto = .62, abajo = .62) => { const h = yt - yb; return [[0, yb], [x * abajo * .6, yb + .01 * h], [x * abajo, yb + .07 * h], [x * (abajo + 1) * .5, yb + h * alto * .5], [x, yb + h * alto], [x * .93, yb + h * (alto + .12)], [x * .66, yt - .06 * h], [x * .3, yt - .005 * h], [0, yt]]; };
  sumarSuave(jaula([
    { z: -.835, p: lado(.022, .775, .800, .5, .7) }, { z: -.78, p: lado(.105, .735, .842, .5, .6) }, { z: -.68, p: lado(.172, .690, .912, .5, .52) },
    { z: -.56, p: lado(.215, .640, .985, .52, .5) }, { z: -.46, p: lado(.236, .530, 1.0, .58, .55) }, { z: -.385, p: lado(.240, .360, .965, .62, .6) },
    { z: -.31, p: lado(.238, .215, .860, .64, .6) }, { z: -.2, p: lado(.232, .175, .770, .66, .6) }, { z: -.04, p: lado(.222, .165, .715, .66, .62) },
    { z: .12, p: lado(.196, .175, .600, .64, .64) }, { z: .25, p: lado(.150, .195, .430, .6, .66) }, { z: .36, p: lado(.085, .220, .325, .55, .7) }, { z: .43, p: lado(.02, .245, .28, .5, .7) }
  ], { etiqueta: (i, j) => i >= 6 && i <= 7 && j === 3 ? 'negro' : i >= 5 && j < 3 ? 'blanco' : 'pintura', tapas: 'pintura', filos: [['largo', 4, .8, 0, 9], ['largo', 3, 1.2, 5, 12], ['aro', 6, 1.4, 3, 4], ['aro', 8, 1.4, 3, 4]] }));

  // tanque: ancho delante, estrecho atrás para las rodillas
  sumarSuave(jaula([
    { z: -.36, p: perfil7(.120, .800, .945) }, { z: -.28, p: perfil7(.172, .730, 1.000) }, { z: -.14, p: perfil7(.184, .700, 1.030) },
    { z: .0, p: perfil7(.166, .700, 1.005) }, { z: .11, p: perfil7(.118, .710, .925) }, { z: .19, p: perfil7(.092, .720, .835) }
  ], { etiqueta: () => 'pintura', tapas: 'pintura', filos: [['largo', 3, .8]] }));
  // sillín en dos niveles, metido entre el tanque y el colín
  sumarSuave(jaula([
    { z: .12, p: perfilTapa(.095, .740, .835) }, { z: .22, p: perfilTapa(.122, .735, .826) }, { z: .36, p: perfilTapa(.140, .735, .826) }, { z: .46, p: perfilTapa(.128, .745, .865) }, { z: .54, p: perfilTapa(.09, .77, .90) }
  ], { etiqueta: () => 'asiento', tapas: 'asiento' }));
  // colín: sale de debajo del sillín, sube y se afila; franja blanca a los lados
  sumarSuave(jaula([
    { z: .20, p: perfil7(.080, .640, .735) }, { z: .32, p: perfil7(.140, .655, .800) }, { z: .46, p: perfil7(.150, .700, .872) }, { z: .60, p: perfil7(.128, .765, .952) }, { z: .74, p: perfil7(.100, .830, .996) }, { z: .86, p: perfil7(.066, .885, 1.010) }, { z: .95, p: perfil7(.026, .930, .990) }
  ], { etiqueta: (i, j) => j === 3 && i >= 2 && i <= 4 ? 'blanco' : j < 2 ? 'negro' : 'pintura', tapas: 'pintura', filos: [['largo', 3, 1]] }));

  // Sonda contra la pintura: pega farolas, rejilla y vinilo a la superficie real.
  const sondaG = new THREE.Group(), mSonda = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  for (const q of geoPintura) sondaG.add(new THREE.Mesh(q, mSonda));
  for (const m of grupoResto.children) sondaG.add(new THREE.Mesh(m.geometry, mSonda));
  sondaG.updateMatrixWorld(true);
  const rS = new THREE.Raycaster(), oS = new THREE.Vector3(), dS = new THREE.Vector3();
  const tirar = (x, y, z, a, b, c) => { rS.set(oS.set(x, y, z), dS.set(a, b, c)); const h = rS.intersectObject(sondaG, true)[0]; if (!h) return null; const n = h.face.normal.clone(); if (n.dot(dS) > 0) n.negate(); return { p: h.point.clone(), n }; };
  const sonda = { frente: (x, y) => tirar(x, y, -5, 0, 0, 1), lado: (s, z, y) => tirar(s * 3, y, z, -s, 0, 0) };
  function parche(punto, nu = 10, nv = 4, alza = .004, voltea = false, uv = false) {
    const G = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = punto(i / nu, j / nv); G.push(q ? q.p.clone().addScaledVector(q.n, alza) : null); }
    let ultimo = G.find(v => v) || new THREE.Vector3(), P = [], I = [], U = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const k = j * (nu + 1) + i; if (G[k]) ultimo = G[k]; P.push(ultimo.x, ultimo.y, ultimo.z); if (uv) U.push(i / nu, j / nv); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; I.push(...(voltea ? [a, c, b, b, c, d] : [a, b, c, b, d, c])); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
  }

  // resto estático: piezas mecánicas y detalles
  const est = grupoResto, k = kit(est);
  // motor en línea de cuatro, inclinado hacia adelante (todo dentro del carenado con 1 cm de holgura)
  caja(k, .23, .19, .34, C.motor, 0, .365, -.03);
  caja(k, .21, .055, .30, C.alumOsc, 0, .245, -.02);
  caja(k, .24, .16, .24, C.motor, 0, .52, -.06);
  for (const s of [-1, 1]) {
    cil(k, .080, .020, C.alumOsc, s * .105, .345, -.06, 0, 0, Math.PI / 2, 20);
    cil(k, .052, .014, C.acero, s * .108, .345, -.06, 0, 0, Math.PI / 2, 16);
    cil(k, .016, .010, C.alum, s * .111, .345, -.06, 0, 0, Math.PI / 2, 10);
    cil(k, .046, .018, C.alumOsc, s * .104, .405, .045, 0, 0, Math.PI / 2, 16);
    cil(k, .026, .012, C.motor, s * .109, .405, .045, 0, 0, Math.PI / 2, 12);
    // tornillos de la tapa
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; cil(k, .007, .014, C.tornillo, s * .108, .345 + Math.cos(a) * .068, -.06 + Math.sin(a) * .068, 0, 0, Math.PI / 2, 6); }
  }
  // bancada de cilindros con aletas
  for (let i = 0; i < 9; i++) {
    const t = i * .019, y = .55 + Math.cos(.32) * t, z = -.12 - Math.sin(.32) * t;
    caja(k, .24 - (i % 2) * .012, .008, .155, i % 2 ? C.acero : C.alumOsc, 0, y, z, -.32, 0, 0);
  }
  for (const x of [-.105, -.035, .035, .105]) {
    entre2(k, [x, .535, -.10], [x, .70, -.158], .033, .033, C.motor, 12);
  }
  caja(k, .23, .028, .15, C.alum, 0, .716, -.163, -.32, 0, 0);
  caja(k, .21, .016, .12, C.negro, 0, .735, -.169, -.32, 0, 0);
  // caja de aire bajo el tanque, para que no se vea hueco entre carenado y tanque
  caja(k, .24, .13, .38, C.motorOsc, 0, .675, -.08);
  // radiador con láminas
  caja(k, .25, .24, .018, C.radiador, 0, .50, -.322, .10, 0, 0);
  caja(k, .27, .026, .044, C.motorOsc, 0, .632, -.307, .10, 0, 0);
  caja(k, .27, .026, .044, C.motorOsc, 0, .368, -.337, .10, 0, 0);
  for (const s of [-1, 1]) caja(k, .018, .25, .044, C.motorOsc, s * .132, .50, -.319, .10, 0, 0);
  for (let i = 0; i < 11; i++) caja(k, .242, .004, .032, C.alum, 0, .387 + i * .021, -.324 + i * .0011, .10, 0, 0);
  // chasis perimetral de aluminio, pipa y subchasis
  for (const s of [-1, 1]) {
    tuboCurvo(k, [[s * .10, .84, -.36], [s * .14, .73, -.22], [s * .155, .66, -.05], [s * .15, .55, .10], [s * .135, .45, .16]], .024, C.alum, 14, 8);
    cil(k, .034, .028, C.alumOsc, s * .15, .42, .16, 0, 0, Math.PI / 2, 16);
    barra(k, [s * .13, .48, .12], [s * .10, .78, .48], .015, C.negro, 8);
    barra(k, [s * .10, .78, .48], [s * .075, .88, .78], .012, C.negro, 8);
    barra(k, [s * .15, .44, .16], [s * .10, .76, .50], .013, C.motor, 8);
  }
  {
    const a = [0, PIVOTE.y - EJE_DIR.y * .085, PIVOTE.z - EJE_DIR.z * .085], b = [0, PIVOTE.y + EJE_DIR.y * .085, PIVOTE.z + EJE_DIR.z * .085];
    entre2(k, a, b, .052, .052, C.alumOsc, 16);
  }
  // basculante de aluminio en banana y eje trasero
  for (const s of [-1, 1]) {
    tuboCurvo(k, [[s * .13, .42, .16], [s * .142, .345, .36], [s * .138, .300, .54], [s * .13, .315, .69]], .027, C.alum, 12, 8);
    caja(k, .032, .055, .08, C.alumOsc, s * .13, .315, .70);
  }
  caja(k, .27, .05, .04, C.alum, 0, .42, .18);
  cil(k, .013, .32, C.acero, 0, .315, .69, 0, 0, Math.PI / 2, 12);
  // amortiguador con resorte
  {
    const a = new THREE.Vector3(0, .36, .33), b = new THREE.Vector3(0, .68, .19), d = b.clone().sub(a), len = d.length(); d.normalize();
    entre2(k, a.toArray(), b.toArray(), .021, .021, C.acero, 12);
    for (let i = 0; i < 8; i++) {
      const t = .16 + i * .085, p = a.clone().addScaledVector(d, len * t);
      poner(k, new THREE.TorusGeometry(.029, .005, s2(6), s2(14)), C.pinza, p.x, p.y, p.z).quaternion.setFromUnitVectors(EJE_Z, d);
    }
    cil(k, .016, .05, C.negro, 0, .69, .185, .5, 0, 0, 10);
  }
  // cuatro colectores que bajan y se unen, silenciador corto lateral derecho
  for (const x of [-.105, -.035, .035, .105]) {
    const sx = x / .105;
    tuboCurvo(k, [[x, .57, -.185], [x * 1.02, .51, -.27], [x * .92, .39, -.295], [x * .70, .29, -.24], [x * .38, .225, -.10], [x * .08, .215, .055]], .0155, C.escape, 12, 7);
  }
  entre2(k, [0, .215, .02], [.03, .24, .16], .038, .028, C.escape, 12);
  tuboCurvo(k, [[.03, .24, .16], [.11, .265, .21], [.18, .29, .25], [.205, .305, .285]], .026, C.escape, 8, 8);
  {
    const a = [.205, .315, .285], b = [.238, .395, .535], dir = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
    entre2(k, a, b, .038, .046, C.escape, 16);
    // boca oscura
    const t = [b[0] + dir.x * .008, b[1] + dir.y * .008, b[2] + dir.z * .008];
    entre2(k, [b[0] - dir.x * .01, b[1] - dir.y * .01, b[2] - dir.z * .01], t, .048, .048, C.teja, 16);
    entre2(k, [t[0] - dir.x * .004, t[1] - dir.y * .004, t[2] - dir.z * .004], [t[0] + dir.x * .002, t[1] + dir.y * .002, t[2] + dir.z * .002], .038, .038, C.boca, 16);
  }
  // cadena, piñón y piñón trasero
  pintaCadena(k);
  function pintaCadena(kk) {
    const pf = [-.10, .40, .055];
    cil(kk, .044, .014, C.acero, pf[0], pf[1], pf[2], 0, 0, Math.PI / 2, 18);
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; poner(kk, new THREE.BoxGeometry(.012, .011, .011), C.acero, pf[0], pf[1] + Math.cos(a) * .047, pf[2] + Math.sin(a) * .047, a, 0, 0); }
    viga(kk, [-.10, .445, .055], [-.10, .420, .69], .016, .010, C.acero);
    viga(kk, [-.10, .355, .055], [-.10, .210, .69], .016, .010, C.acero);
  }
  // pinza trasera
  caja(k, .048, .06, .095, C.pinza, .086, .395, .625, -.6, 0, 0);
  caja(k, .04, .022, .07, C.alumOsc, .088, .37, .60, -.6, 0, 0);
  // estribos
  for (const s of [-1, 1]) {
    barra(k, [s * .14, .42, .42], [s * .245, .40, .42], .012, C.acero, 10);
    caja(k, .024, .07, .03, C.alumOsc, s * .145, .40, .42);
  }
  // tanque: tapa de gasolina cromada y almohadillas negras
  cil(k, .036, .014, C.cromo, 0, 1.034, -.13, 0, 0, 0, 20);
  cil(k, .030, .006, C.negro, 0, 1.043, -.13, 0, 0, 0, 20);
  cil(k, .010, .008, C.cromo, .012, 1.047, -.13, 0, 0, 0, 8);
  // entradas de aire del colín, stop y guardabarros trasero con placa
  for (const s of [-1, 1]) esf(k, .03, C.boca, s * .096, .893, .67, 1, 1.25, 2.4);
  {
    const pts = [], zc = .69, yc = .315, rO = .352, rI = .337;
    for (let i = 0; i <= 14; i++) { const a = 2.45 - i * .105; pts.push([zc + Math.cos(a) * rO, yc + Math.sin(a) * rO]); }
    for (let i = 14; i >= 0; i--) { const a = 2.45 - i * .105; pts.push([zc + Math.cos(a) * rI, yc + Math.sin(a) * rI]); }
    poner(k, extruirZY(pts, .145, .005, 1), C.negro);
    caja(k, .13, .02, .10, C.negro, 0, .585, .845, -.25, 0, 0);
    caja(k, .145, .098, .008, C.placa, 0, .60, .90, -.25, 0, 0);
    caja(k, .16, .012, .02, C.negro, 0, .655, .888, -.25, 0, 0);
  }
  // espejos en el carenado y direccionales
  for (const s of [-1, 1]) {
    tuboCurvo(k, [[s * .195, .972, -.49], [s * .24, .99, -.475], [s * .272, 1.002, -.458]], .012, C.negro, 8, 6);
    esf(k, .05, C.negro, s * .288, 1.008, -.448, 1.18, .60, .44, 16, 10);
    esf(k, .036, C.espejo, s * .29, 1.007, -.435, 1.14, .54, .10, 14, 8);
    const ind = esf(k, .02, C.ambar, s * .205, .935, -.505, 2.0, .46, .55, 10, 8); ind.rotation.set(0, -s * .55, s * .12);
  }
  // rejilla del costado: cinco láminas inclinadas pegadas al panel negro
  const partesRejilla = [];
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
    const yc = .446 + i * .023, zc = -.1975, lz = .0675, gl = parche((u, v) => { const z = zc - lz + 2 * lz * u, y = yc - .10 * (z - zc) + (v * 2 - 1) * .0052; return sonda.lado(s, z, y); }, 8, 1, .006);
    partesRejilla.push([gl, C.lamina]);
  }
  const rejilla = new THREE.Mesh(fusionarBasico(partesRejilla), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, toneMapped: false }));
  rejilla.castShadow = false; rejilla.name = 'rejilla'; g.add(rejilla);

  // ---------- ruedas ----------
  const ruedaTras = new THREE.Group(); ruedaTras.position.set(0, R_TRA, Z_TRA);
  ruedaTras.add(crearRueda({ r: R_TRA, ancho: .18, radioLlanta: .225, discos: [{ x: .078, r: .132 }], piñon: true }));
  g.add(ruedaTras); ruedas.push(ruedaTras);

  // ---------- dirección: pivote en la pipa ----------
  const direccion = new THREE.Group(); direccion.position.copy(PIVOTE); g.add(direccion);
  const cont = new THREE.Group(); cont.position.copy(PIVOTE).negate(); direccion.add(cont);

  const ruedaDel = new THREE.Group(); ruedaDel.position.set(0, R_DEL, Z_DEL);
  ruedaDel.add(crearRueda({ r: R_DEL, ancho: .12, radioLlanta: .215, discos: [{ x: -.074, r: .155 }, { x: .074, r: .155 }], piñon: false }));
  cont.add(ruedaDel); ruedas.unshift(ruedaDel);

  const dGroup = new THREE.Group(), kd = kit(dGroup);
  const pF = (x, t) => [x, R_DEL + EJE_DIR.y * t, Z_DEL + EJE_DIR.z * t];
  for (const s of [-1, 1]) {
    const x = s * .105;
    // horquilla invertida: tubo exterior dorado arriba, barra interior abajo
    entre2(kd, pF(x, .20), pF(x, .675), .027, .027, C.oro, 14);
    entre2(kd, pF(x, .02), pF(x, .235), .019, .019, C.negro, 12);
    entre2(kd, pF(x, .205), pF(x, .242), .027, .027, C.alumOsc, 12);
    entre2(kd, pF(x, .668), pF(x, .695), .021, .017, C.acero, 12);
    caja(kd, .042, .06, .052, C.alumOsc, x, .305, Z_DEL);
    // clip-on, puño, contrapeso y palanca
    barra(kd, [s * .105, .90, -.405], [s * .238, .882, -.348], .012, C.negro, 8);
    barra(kd, [s * .238, .88, -.34], [s * .345, .88, -.34], .0175, C.goma, 10);
    cil(kd, .021, .02, C.alum, s * .355, .88, -.34, 0, 0, Math.PI / 2, 10);
    barra(kd, [s * .25, .872, -.376], [s * .366, .875, -.376], .005, C.alum, 6);
    caja(kd, .03, .028, .036, C.negro, s * .232, .88, -.364);
    // pinzas radiales rojas de cuatro pistones
    caja(kd, .052, .125, .058, C.pinza, s * .089, .375, -.582, -.61, 0, 0);
    cil(kd, .012, .009, C.alum, s * .116, .398, -.598, 0, 0, Math.PI / 2, 10);
    cil(kd, .012, .009, C.alum, s * .116, .352, -.566, 0, 0, Math.PI / 2, 10);
    caja(kd, .036, .022, .095, C.negro, s * .102, .405, -.565, -.6, 0, 0);
  }
  // tijas de dirección (triple clamp)
  for (const t of [.585, .665]) {
    const p = [0, R_DEL + EJE_DIR.y * t, Z_DEL + EJE_DIR.z * t];
    caja(kd, .27, .028, .09, C.alumOsc, p[0], p[1], p[2], LANZ, 0, 0);
  }
  entre2(kd, pF(0, .675), pF(0, .708), .022, .022, C.acero, 12);
  // eje delantero
  cil(kd, .013, .24, C.acero, 0, R_DEL, Z_DEL, 0, 0, Math.PI / 2, 12);
  // bomba de freno, cables y palancas
  caja(kd, .046, .036, .042, C.acero, .218, .895, -.37);
  cil(kd, .018, .036, C.negro, .243, .936, -.365, .25, 0, 0, 10);
  cil(kd, .012, .008, C.cromo, .243, .956, -.362, .25, 0, 0, 10);
  tuboCurvo(kd, [[.232, .89, -.385], [.17, .83, -.44], [.128, .68, -.535], [.105, .50, -.60], [.092, .40, -.585]], .0042, C.negro, 12, 5);
  tuboCurvo(kd, [[-.232, .88, -.382], [-.17, .82, -.435], [-.132, .70, -.48], [-.115, .60, -.50]], .0042, C.negro, 10, 5);
  // guardabarros delantero: cáscara curva que abraza la llanta (150°, radio .325, ancho .15)
  {
    const NA = ligera ? 10 : 18, NX = ligera ? 4 : 8, hw = .075, a0 = .38, a1 = a0 + Math.PI * 150 / 180;
    const rOut = x => .325 - .048 * (x / hw) ** 2, rIn = x => rOut(x) - .012;
    const pt = (x, a, r) => [x, R_DEL + Math.sin(a) * r, Z_DEL + Math.cos(a) * r];
    function reja(rf) {
      const P = [], I = [], nc = NX + 1;
      for (let i = 0; i <= NA; i++) { const a = a0 + (a1 - a0) * i / NA; for (let j = 0; j <= NX; j++) { const x = -hw + 2 * hw * j / NX; P.push(...pt(x, a, rf(x))); } }
      for (let i = 0; i < NA; i++) for (let j = 0; j < NX; j++) { const a = i * nc + j, b = a + 1, c = a + nc, d = c + 1; I.push(a, b, c, b, d, c); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
    }
    const borde = (() => {
      const L = [];
      for (let j = 0; j <= NX; j++) L.push([-hw + 2 * hw * j / NX, a0]);
      for (let i = 1; i <= NA; i++) L.push([hw, a0 + (a1 - a0) * i / NA]);
      for (let j = NX - 1; j >= 0; j--) L.push([-hw + 2 * hw * j / NX, a1]);
      for (let i = NA - 1; i >= 1; i--) L.push([-hw, a0 + (a1 - a0) * i / NA]);
      const P = [], I = [];
      for (const [x, a] of L) P.push(...pt(x, a, rOut(x)), ...pt(x, a, rIn(x)));
      for (let k = 0; k < L.length; k++) { const a = k * 2, b = ((k + 1) % L.length) * 2, c = a + 1, d = b + 1; I.push(a, b, c, b, d, c); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
    })();
    for (const [geo, c] of [[reja(rOut), C.pintura], [reja(rIn), C.negro], [borde, C.negro]]) { const m = new THREE.Mesh(geo, mc(c)); m.castShadow = true; dGroup.add(m); }
    for (const s of [-1, 1]) {
      barra(kd, [s * .105, .614, -.55], [s * .06, .566, -.565], .007, C.negro, 6);
      barra(kd, [s * .105, .367, -.66], [s * .06, .49, -.91], .007, C.negro, 6);
    }
  }
  // carcasa del tablero
  caja(kd, .15, .085, .018, C.negro, 0, 1.015, -.455, -.55, 0, 0);
  cont.add(fundir(dGroup, .5));

  // pantalla del tablero, visible en cámara casco
  const tab = new THREE.Mesh(new THREE.BoxGeometry(.118, .064, .006), new THREE.MeshBasicMaterial({ color: 0x1a5364 }));
  tab.position.set(0, 1.019, -.444); tab.rotation.x = -.55; cont.add(tab);

  // ---------- vidrio ahumado, faros y stop ----------
  const vidrio = crearCupula();
  g.add(vidrio);

  // farolas rasgadas pegadas al frente, cejas LED, toma de aire ovalada y vinilo del colín
  function fusionarBasico(partes) {
    const P = [], N = [], K = [];
    for (const [geo, c] of partes) {
      const q = geo.index ? geo.toNonIndexed() : geo, p = q.attributes.position.array, n = q.attributes.normal.array, col = new THREE.Color(c);
      for (let i = 0; i < p.length; i += 3) { P.push(p[i], p[i + 1], p[i + 2]); N.push(n[i], n[i + 1], n[i + 2]); K.push(col.r, col.g, col.b); }
    }
    const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); b.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); b.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); return b;
  }
  function juntarUV(gs) {
    const P = [], N = [], U = [];
    for (const g of gs) {
      const q = g.index ? g.toNonIndexed() : g, p = q.attributes.position.array, n = q.attributes.normal.array, u = q.attributes.uv.array;
      for (let i = 0; i < p.length; i++) { P.push(p[i]); N.push(n[i]); } for (let i = 0; i < u.length; i++) U.push(u[i]);
    }
    const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); b.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); b.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); return b;
  }
  const yFaro = t => .810 + .052 * t, hFaro = (t, amp) => amp * Math.pow(Math.sin(Math.PI * t), .6);
  const partesFaro = [];
  for (const s of [-1, 1]) {
    partesFaro.push([parche((u, v) => sonda.frente(s * (.028 + .124 * u), yFaro(u) + (v * 2 - 1) * hFaro(u, .019)), 14, 4, .003), C.negro]);
    partesFaro.push([parche((u, v) => sonda.frente(s * (.047 + .096 * u), yFaro(u) + (v * 2 - 1) * hFaro(u, .0105)), 14, 4, .0055), C.lente]);
    partesFaro.push([parche((u, v) => { const t = .05 + .90 * u; return sonda.frente(s * (.028 + .124 * t), yFaro(t) + hFaro(t, .019) * (.94 - .18 * v)); }, 12, 1, .0075), C.ceja]);
  }
  partesFaro.push([parche((u, v) => { const a = u * 2 - 1, w = v * 2 - 1; return sonda.frente(a * .05, .755 + w * .019 * Math.sqrt(Math.max(0, 1 - a * a))); }, 12, 4, .004), C.boca]);
  const faro = new THREE.Mesh(fusionarBasico(partesFaro), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, toneMapped: false }));
  faro.castShadow = false; faro.name = 'faros'; g.add(faro);

  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128;
  const cx = cv.getContext('2d'); cx.clearRect(0, 0, 256, 128); cx.fillStyle = '#f1efe8'; cx.beginPath(); cx.ellipse(128, 64, 119, 55, 0, 0, TAU); cx.fill();
  cx.lineWidth = 6; cx.strokeStyle = '#15181c'; cx.stroke();
  cx.fillStyle = '#15181c'; cx.font = 'italic 900 96px Arial, sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText('57', 128, 68);
  const texN = new THREE.CanvasTexture(cv); texN.colorSpace = THREE.SRGBColorSpace; texN.anisotropy = 4;
  const yColin = z => .845 + .52 * (z - .515), zF = .472, zR = .592, parchesDeg = [];
  for (const s of [-1, 1]) parchesDeg.push(parche((u, v) => { const z = s > 0 ? zR + (zF - zR) * u : zF + (zR - zF) * u; return sonda.lado(s, z, yColin(z) + (v - .5) * .070); }, 12, 6, .005, false, true));
  const vinilo = new THREE.Mesh(juntarUV(parchesDeg), new THREE.MeshBasicMaterial({ map: texN, transparent: true, alphaTest: .35, side: THREE.DoubleSide, depthWrite: false }));
  vinilo.castShadow = false; vinilo.name = 'vinilo57'; g.add(vinilo);

  const freno = new THREE.Mesh(new THREE.BoxGeometry(.088, .018, .014), new THREE.MeshBasicMaterial({ color: 0xa3160c }));
  freno.position.set(0, .948, .927); freno.rotation.x = -.25; freno.castShadow = true; g.add(freno);

  // carrocería pintada
  const carroceria = new THREE.Mesh(juntarGeos(geoPintura), new THREE.MeshStandardMaterial({ color: C.pintura, roughness: .22, metalness: .1, side: THREE.DoubleSide }));
  carroceria.material.name = 'pintura'; carroceria.name = 'carroceria';
  carroceria.castShadow = carroceria.receiveShadow = true;
  g.add(carroceria);

  // resto estático fundido con color por vértice
  const resto = fundir(est, .52);
  g.add(resto);

  // piloto con traje a juego; cuerpo y brazos van separados para la cámara casco
  const P = Piloto.crearPiloto({ ligera }), piloto = P.cuerpo, brazos = P.brazos;
  g.add(piloto, brazos);

  // ---------- animación ----------
  let listo = false, incP = 0, giroP = 0, comp = 0, cabeceo = 0, torsoX = -.86, abreI = 0, abreD = 0;
  const _q = new THREE.Quaternion(), _qMano = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0, 'YXZ')), _v = new THREE.Vector3();
  const pose = {
    cadera: new THREE.Vector3(), rotCadera: new THREE.Euler(), torso: new THREE.Euler(), cabeza: new THREE.Euler(),
    manos: [new THREE.Vector3(), new THREE.Vector3()], qMano: new THREE.Quaternion(), pies: [new THREE.Vector3(), new THREE.Vector3()], abre: [0, 0]
  };

  function anima(est, dt) {
    const d = clamp(+dt || 0, 1e-4, .05);
    const vv = Number.isFinite(est.v) ? Math.max(0, est.v) : 0;
    const inc = Number.isFinite(est.inc) ? clamp(est.inc, -1.2, 1.2) : 0;
    const giro = Number.isFinite(est.giro) ? clamp(est.giro, -1, 1) : 0;
    const gas = !!est.gas, freno = !!est.freno;
    if (!listo) { incP = inc; giroP = giro; listo = true; }

    incP = sua(incP, inc, 8, d);
    giroP = sua(giroP, giro, 9, d);

    // dirección: máximo .30 rad quieto y .05 a alta velocidad
    const maxDir = .30 - .25 * suave(0, 35, vv);
    direccion.rotation.y = giroP * maxDir;

    // horquilla: se hunde hasta 3 cm al frenar
    comp = sua(comp, freno ? .03 : 0, 9, d);
    direccion.position.copy(PIVOTE).addScaledVector(EJE_DIR, -comp);

    // caballito leve al acelerar fuerte entre 5 y 18 m/s, girando sobre el eje trasero
    const ventana = clamp((vv - 5) / 3, 0, 1) * clamp((18 - vv) / 4, 0, 1);
    cabeceo = sua(cabeceo, gas ? .05 * ventana : 0, 5, d);
    g.rotation.set(cabeceo, 0, inc);
    const c = Math.cos(cabeceo), s = Math.sin(cabeceo), ay = .315, az = .69;
    g.position.set(0, ay - (ay * c - az * s), az - (ay * s + az * c));

    // ruedas
    ruedaDel.rotation.x -= vv * d / R_DEL;
    ruedaTras.rotation.x -= vv * d / R_TRA;

    // pose del piloto
    const torsoObj = clamp(-.86 - .26 * suave(6, 40, vv) + (freno ? .2 : 0), -1.14, -.5);
    torsoX = sua(torsoX, torsoObj, 6, d);
    const sIn = Math.sin(incP), abreObj = clamp((Math.abs(incP) - .25) / .45, 0, 1);
    abreI = sua(abreI, incP > 0 ? abreObj : 0, 7, d);
    abreD = sua(abreD, incP < 0 ? abreObj : 0, 7, d);

    pose.cadera.set(-.13 * sIn, .90, .28);
    pose.rotCadera.set(0, .05 * incP, .45 * incP);
    pose.torso.set(torsoX, 0, .30 * incP);
    pose.cabeza.set(-torsoX * .78 - .08, .35 * incP, -.55 * incP);
    pose.abre[0] = abreI; pose.abre[1] = abreD;
    pose.pies[0].set(-PIE[0], PIE[1], PIE[2]); pose.pies[1].set(PIE[0], PIE[1], PIE[2]);

    _q.setFromAxisAngle(UP, direccion.rotation.y);
    for (let i = 0; i < 2; i++) {
      const sx = i ? 1 : -1;
      _v.set(sx * GRIP.x, GRIP.y, GRIP.z).sub(PIVOTE).applyQuaternion(_q).add(PIVOTE);
      _v.addScaledVector(EJE_DIR, -comp);
      pose.manos[i].copy(_v);
    }
    pose.qMano.copy(_q).multiply(_qMano);
    P.pose(pose);
  }

  // ---------- ruedas ----------
  function crearRueda({ r: R, ancho, radioLlanta, discos = [], piñon = false }) {
    const w = new THREE.Group(), kw = kit(w);
    const rtubo = R * .175, Rm = R - rtubo, sx = (ancho / 2) / rtubo;
    // neumático redondeado (toro aplastado)
    const tire = poner(kw, new THREE.TorusGeometry(Rm, rtubo, s2(14), s2(52)), C.goma, 0, 0, 0, 0, Math.PI / 2, 0); tire.scale.set(1, 1, sx);
    // surcos finos
    for (const dd of [-.032, 0, .032]) {
      const z0 = dd * (ancho / .12) / sx, rr = Rm + Math.sqrt(Math.max(0, rtubo * rtubo - z0 * z0)) - .0012;
      poner(kw, new THREE.TorusGeometry(rr, .003, s2(5), s2(44)), C.surco, 0, 0, 0, 0, Math.PI / 2, 0);
    }
    // rin y barril
    poner(kw, new THREE.TorusGeometry(radioLlanta, .013, s2(8), s2(40)), C.alum, 0, 0, 0, 0, Math.PI / 2, 0);
    poner(kw, new THREE.CylinderGeometry(radioLlanta - .004, radioLlanta - .004, ancho * .72, s2(28), 1, true), C.alumOsc, 0, 0, 0, 0, 0, Math.PI / 2);
    cil(kw, .046, ancho * .74, C.alumOsc, 0, 0, 0, 0, 0, Math.PI / 2, 16);
    cil(kw, .036, ancho * .78, C.acero, 0, 0, 0, 0, 0, Math.PI / 2, 14);
    cil(kw, .016, ancho * .82, C.alum, 0, 0, 0, 0, 0, Math.PI / 2, 10);
    // cinco radios en Y
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * TAU + .18, P = (rr, ang) => [0, Math.cos(ang) * rr, Math.sin(ang) * rr];
      viga(kw, P(.04, a), P(.108, a), .026, .017, C.alum);
      viga(kw, P(.10, a), P(radioLlanta - .004, a - .155), .020, .015, C.alum);
      viga(kw, P(.10, a), P(radioLlanta - .004, a + .155), .020, .015, C.alum);
    }
    // discos perforados flotantes
    for (const { x: dx, r: dr } of discos) {
      poner(kw, new THREE.RingGeometry(dr * .61, dr, s2(40), 1), C.disco, dx, 0, 0, 0, Math.PI / 2, 0);
      poner(kw, new THREE.RingGeometry(.045, dr * .59, s2(24), 1), C.alumOsc, dx, 0, 0, 0, Math.PI / 2, 0);
      for (const lado of [-1, 1]) {
        const ry = lado > 0 ? Math.PI / 2 : -Math.PI / 2, hx = dx + lado * .0022;
        for (const [rr, n] of [[dr - .022, 14], [dr - .048, 10]]) for (let j = 0; j < n; j++) {
          const a = (j + .5) / n * TAU;
          poner(kw, new THREE.CircleGeometry(.0048, s2(6)), C.tornillo, hx, Math.cos(a) * rr, Math.sin(a) * rr, 0, ry, 0);
        }
      }
      for (let j = 0; j < 8; j++) { const a = j / 8 * TAU + .2; cil(kw, .006, .009, C.acero, dx, Math.cos(a) * dr * .58, Math.sin(a) * dr * .58, 0, 0, Math.PI / 2, 6); }
    }
    // corona trasera
    if (piñon) {
      const px = -.098;
      cil(kw, .105, .008, C.acero, px, 0, 0, 0, 0, Math.PI / 2, 28);
      cil(kw, .055, .011, C.alumOsc, px, 0, 0, 0, 0, Math.PI / 2, 16);
      for (let j = 0; j < 26; j++) { const a = j / 26 * TAU; poner(kw, new THREE.BoxGeometry(.007, .012, .012), C.acero, px, Math.cos(a) * .108, Math.sin(a) * .108, a, 0, 0); }
    }
    // válvula
    cil(kw, .004, .028, C.acero, 0, radioLlanta - .015, .035, 0, 0, 0, 6);
    const m = fundir(w, .58);
    w.clear(); w.add(m);
    return w;
  }

  function crearCupula() {
    const filas = [], filT = 9, filX = 9;
    for (let i = 0; i < filT; i++) {
      const t = i / (filT - 1), fila = [];
      const zc = -.62 + .26 * t + .010 * t * t, yc = .975 + .185 * Math.pow(t, .88), w = .19 - .075 * t;
      for (let j = 0; j < filX; j++) {
        const s = j / (filX - 1) * 2 - 1;
        fila.push([w * s, yc - .055 * s * s * (1 - .25 * t), zc + .03 * s * s * t]);
      }
      filas.push(fila);
    }
    const pos = [], idx = [], nc = filas[0].length;
    for (const fila of filas) for (const p of fila) pos.push(p[0], p[1], p[2]);
    for (let i = 0; i < filT - 1; i++) for (let j = 0; j < nc - 1; j++) { const a = i * nc + j, b = a + 1, c = a + nc, d = c + 1; idx.push(a, c, b, b, c, d); }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x1b242b, roughness: .08, metalness: .15, transparent: true, opacity: .45, side: THREE.DoubleSide, depthWrite: false }));
    m.castShadow = false; return m;
  }

  anima({ v: 0, inc: 0, giro: 0, a: 0, gas: false, freno: false }, 1 / 60);

  return {
    id: 'kaze', nombre: 'Kaze 600 RR', raiz, g, piloto, brazos, direccion, freno, ruedas, tab,
    faro: FARO.slice(), medio: { ancho: .33, largo: 1 },
    fis: { acel: 11.5, vmax: 62, freno: 12.5, agarre: 11.2, giro: 5.2 },
    camara: { atras: 5.2, alto: 2.05, ojo: OJO.slice(), baja: .27, ladeo: .6 },
    anima
  };
}
