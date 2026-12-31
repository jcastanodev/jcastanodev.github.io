// Kitsune GT: cupé deportivo japonés de derrape, original y sin marcas. Mira a -Z, X+ es la derecha, origen a ras de piso.
import * as THREE from 'three';
import { cuerpo, crearSonda, ranura, parche, espejo, EJE_D, EJE_T, R_RUEDA, VIA_D, VIA_T } from './deportivo-cuerpo.js';
import { crearCabina } from './deportivo-cabina.js';

const TAU = Math.PI * 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const num = (v, d = 0) => Number.isFinite(v) ? v : d;
const suave = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const mezcla = (a, b, t) => a + (b - a) * t;
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
const ID = new THREE.Matrix4();

// paleta (en las mallas fundidas cada material solo aporta el color)
const NEG = 0x0a0b0c, CARBON = 0x131415, PLAST = 0x18191b, TIT = 0x92979c, BRONCE = 0x9a6a34, PUL = 0xdad9d3,
  ROJO = 0xb5221a, AMB = 0xff9a12, LUZ = 0xeaf6ff, LEDR = 0xff2a18, PLACA = 0xf0c21a, VINILO = 0xf1efe8, GOMA = 0x0b0b0c;

// ---------- recolección de piezas por material (solo al construir el modelo)
const nueva = () => ({ p: [], n: [], c: [] });
function agregar(col, geo, color, m = ID) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (!g.attributes.normal) g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal, nm = new THREE.Matrix3().getNormalMatrix(m), c = new THREE.Color(color);
  const v = new THREE.Vector3(), w = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).applyMatrix4(m); col.p.push(v.x, v.y, v.z);
    w.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); col.n.push(w.x, w.y, w.z);
    col.c.push(c.r, c.g, c.b);
  }
}
const geoDe = col => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(col.p, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(col.n, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col.c, 3));
  return g;
};
function fusionar(col, mat, nombre, sombra = true) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(col.p, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(col.n, 3));
  if (mat.vertexColors) geo.setAttribute('color', new THREE.Float32BufferAttribute(col.c, 3));
  const malla = new THREE.Mesh(geo, mat); malla.name = nombre;
  malla.castShadow = sombra; malla.receiveShadow = sombra;
  return malla;
}
const matriz = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
const en = (col, geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) =>
  agregar(col, geo, color, matriz(x, y, z, rx, ry, rz, sx, sy, sz));
const caja = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cil = (r, l, seg = 16, r2 = r, abierto = false) => new THREE.CylinderGeometry(r2, r, l, seg, 1, abierto);
const toro = (r, t, seg = 16, tseg = 6, arco = TAU) => new THREE.TorusGeometry(r, t, tseg, seg, arco);
const esf = (r, ws = 16, hs = 10) => new THREE.SphereGeometry(r, ws, hs);
const orienta = (col, geo, color, p, n, ejeY = false) => {
  const q = new THREE.Quaternion().setFromUnitVectors(ejeY ? Y : Z, n);
  agregar(col, geo, color, new THREE.Matrix4().compose(p, q, new THREE.Vector3(1, 1, 1)));
};
/** Como orienta, pero copia también al lado izquierdo (x negativa) con la normal bien reflejada. */
const orientaPar = (col, geo, color, p, n, desplaza, ejeY = false) => {
  for (const s of [1, -1]) {
    const nn = new THREE.Vector3(s * n.x, n.y, n.z).normalize();
    orienta(col, geo, color, new THREE.Vector3(s * p.x, p.y, p.z).addScaledVector(nn, desplaza), nn, ejeY);
  }
};
function barraEje(col, color, A, B, ancho, fondo, ref = X) {
  const d = new THREE.Vector3().subVectors(B, A), l = d.length(); d.divideScalar(l);
  const z = ref.clone().addScaledVector(d, -ref.dot(d));
  if (z.lengthSq() < 1e-6) z.set(0, 0, 1); z.normalize();
  const x = new THREE.Vector3().crossVectors(d, z);
  const m = new THREE.Matrix4().makeBasis(x, d, z); m.setPosition(A.clone().add(B).multiplyScalar(.5));
  agregar(col, new THREE.BoxGeometry(ancho, l, fondo), color, m);
}
function tuboEntre(col, color, A, B, r, seg = 8) {
  const d = new THREE.Vector3().subVectors(B, A), l = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(Y, d.normalize());
  agregar(col, new THREE.CylinderGeometry(r, r, l, seg), color, new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(.5), q, new THREE.Vector3(1, 1, 1)));
}
// parche y ranura con espejo opcional (el espejo copia x negativa)
const ponParche = (col, color, fn, nu, nv, alza = .004, ambos = true, voltea = false) => {
  const geo = parche(fn, nu, nv, alza, voltea);
  agregar(col, geo, color);
  if (ambos) agregar(col, espejo(geo), color);
};
const ponRanura = (col, color, pts, r = .0018, alza = .0012, ambos = false) => {
  const q = pts.filter(Boolean); if (q.length < 2) return;
  const geo = ranura(q, r, alza);
  agregar(col, geo, color);
  if (ambos) agregar(col, espejo(geo), color);
};
/** Disco relleno sobre la sonda (boca delantera, etc.). */
function mancha(col, color, sc, cx, cy, rx, ry, alza = .002, nr = 3, na = 28) {
  const P = [], I = [], mete = q => { const p = q.p.clone().addScaledVector(q.n, alza); P.push(p.x, p.y, p.z); };
  mete(sc(cx, cy));
  for (let r = 1; r <= nr; r++) for (let i = 0; i < na; i++) { const a = i / na * TAU; mete(sc(cx + rx * r / nr * Math.cos(a), cy + ry * r / nr * Math.sin(a))); }
  for (let i = 0; i < na; i++) I.push(0, 1 + i, 1 + (i + 1) % na);
  for (let r = 1; r < nr; r++) for (let i = 0; i < na; i++) {
    const a = 1 + (r - 1) * na + i, b = 1 + (r - 1) * na + (i + 1) % na, c = 1 + r * na + i, d = 1 + r * na + (i + 1) % na;
    I.push(a, c, b, b, c, d);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setIndex(I); geo.computeVertexNormals();
  agregar(col, geo, color);
}

// ---------- ruedas: neumático con surcos, rin de seis radios dobles cóncavo, disco perforado y pinza
function geometriasRueda(ancho, ligera = false) {
  const seg = n => ligera ? Math.max(4, Math.round(n / 2)) : n;
  const h = ancho / 2, gc = nueva(), gr = nueva();
  // perfil del neumático: flanco redondeado y cuatro surcos circunferenciales
  const media = [
    [.240, -.86 * h], [.258, -.97 * h], [.282, -h], [.305, -.93 * h], [.321, -.80 * h], [.331, -.64 * h],
    [.335, -.50 * h], [.327, -.43 * h], [.335, -.36 * h], [.335, -.20 * h], [.327, -.13 * h], [.335, -.06 * h], [.335, 0]
  ];
  const perfil = [...media, ...media.slice(0, -1).reverse().map(([r, a]) => [r, -a])].map(([r, a]) => new THREE.Vector2(r, a));
  const gt = new THREE.LatheGeometry(perfil, seg(44)); gt.rotateZ(Math.PI / 2);
  agregar(gc, gt, GOMA);
  // garganta, labio pulido y buje
  const xLabio = .80 * h;
  en(gr, new THREE.CylinderGeometry(.226, .226, 1.5 * xLabio, seg(32), 1, true).rotateZ(Math.PI / 2), 0x5a4325, .0, 0, 0);
  en(gr, toro(.226, .011, seg(40), seg(8)).rotateY(Math.PI / 2), PUL, xLabio, 0, 0);
  en(gr, cil(.058, .036, seg(24)).rotateZ(Math.PI / 2), BRONCE, .018, 0, 0);
  en(gr, cil(.021, .012, seg(16)).rotateZ(Math.PI / 2), 0x1b1b19, .041, 0, 0);
  en(gr, toro(.023, .0035, seg(18), seg(6)).rotateY(Math.PI / 2), PUL, .046, 0, 0);
  for (let i = 0; i < 5; i++) {
    const a = i * TAU / 5 + .35;
    en(gr, cil(.0085, .016, seg(8)).rotateZ(Math.PI / 2), 0xcfd0ca, .043, Math.cos(a) * .041, Math.sin(a) * .041);
  }
  // seis radios dobles cóncavos (el buje queda hundido respecto al labio)
  for (let i = 0; i < 6; i++) {
    const a = i * TAU / 6 + .26, ca = Math.cos(a), sa = Math.sin(a);
    for (const s of [-1, 1]) {
      const A = new THREE.Vector3(.032, .045 * ca - sa * .012 * s, .045 * sa + ca * .012 * s);
      const B = new THREE.Vector3(xLabio - .006, .221 * ca - sa * .032 * s, .221 * sa + ca * .032 * s);
      barraEje(gr, BRONCE, A, B, .0135, .022, X);
    }
  }
  // disco perforado y pinza roja
  en(gr, cil(.160, .016, seg(36)).rotateZ(Math.PI / 2), 0x878d92, -.002, 0, 0);
  for (let i = 0; i < 16; i++) {
    const a = i * TAU / 16, r = i % 2 ? .132 : .105;
    en(gr, cil(.0055, .004, seg(8)).rotateZ(Math.PI / 2), 0x070707, .0075, Math.cos(a) * r, Math.sin(a) * r);
  }
  const ac = .85, rc = .128;
  en(gr, caja(.050, .085, .095), ROJO, .006, Math.cos(ac) * rc, Math.sin(ac) * rc, ac);
  return { goma: geoDe(gc), rin: geoDe(gr) };
}

export function crearDeportivo({ ligera = false } = {}) {
  const raiz = new THREE.Group(), g = new THREE.Group();
  raiz.name = 'kitsune'; g.name = 'carroceriaG';
  raiz.add(g);

  // ---------- cabina y piloto
  const cabina = crearCabina(), { fijo, conductor, brazos, volante } = cabina;
  g.add(fijo, conductor, brazos, volante);
  const piloto = conductor;
  // en la variante ligera el interior fijo pesa demasiado; quedan conductor, brazos y volante
  if (ligera) fijo.traverse(o => { if (o.isMesh) o.visible = false; });

  // ---------- carrocería: pintura, forro interior, vidrio y negros de la jaula
  const q = cuerpo(ligera ? 2 : 3);
  const qForro = ligera ? cuerpo(1) : q;
  const matPintura = new THREE.MeshPhysicalMaterial({ color: 0xff4a1c, roughness: .3, metalness: .35, clearcoat: 1, clearcoatRoughness: .05 });
  const matVidrio = new THREE.MeshPhysicalMaterial({ color: 0x0c1316, roughness: .04, metalness: 0, transparent: true, opacity: .5, depthWrite: false });
  const matNegro = new THREE.MeshStandardMaterial({ color: 0x151618, roughness: .82, metalness: .05 });
  const matForro = new THREE.MeshStandardMaterial({ color: 0x131416, roughness: .86, metalness: .04, side: THREE.BackSide });
  const carroceria = new THREE.Mesh(q.pintura, matPintura); carroceria.name = 'carroceria'; carroceria.castShadow = carroceria.receiveShadow = true;
  const forro = new THREE.Mesh(qForro.pintura, matForro); forro.name = 'forro'; forro.castShadow = forro.receiveShadow = false;
  const vidrio = new THREE.Mesh(q.vidrio, matVidrio); vidrio.name = 'vidrio'; vidrio.renderOrder = 2;
  g.add(carroceria, forro, vidrio);
  if (q.negro) { const fondo = new THREE.Mesh(q.negro, matNegro); fondo.name = 'negro'; fondo.castShadow = fondo.receiveShadow = true; g.add(fondo); }

  const sonda = crearSonda();
  const Cmate = nueva(), Cmetal = nueva(), Cfin = nueva(), Cluz = nueva(), Clente = nueva();

  // ---------- forros de los pasarruedas (medio cilindro negro)
  const geoTunel = largo => { const geo = new THREE.CylinderGeometry(.386, .386, largo, 26, 1, true, -.25, Math.PI + .5); geo.rotateZ(Math.PI / 2); return geo; };
  const tunelD = geoTunel(.36), tunelT = geoTunel(.385);
  for (const s of [-1, 1]) {
    en(Cmate, tunelD, 0x08090a, s * .71, R_RUEDA, EJE_D);
    en(Cmate, tunelT, 0x08090a, s * .7225, R_RUEDA, EJE_T);
  }

  // ---------- frente: farolas rasgadas, boca, intercooler, ganchos y splitter
  const qFaro = (u, v) => sonda.frente(mezcla(.36, .78, u), .61 + (v - .5) * 2 * (.04 - .012 * u));
  ponParche(Cmate, NEG, qFaro, 14, 4, .003);                    // cuenco negro
  ponParche(Clente, 0xffffff, qFaro, 14, 4, .020);              // lente transparente
  ponRanura(Cluz, 0xffffff, [.05, .17, .3, .43, .56, .68, .8, .92].map(u => qFaro(u, .88)), .0065, .014, true);
  ponRanura(Cluz, AMB, [.55, .66, .77, .88, .97].map(u => qFaro(u, .12)), .0045, .014, true);
  for (const u of [.22, .5, .78]) {
    const p = qFaro(u, .52); if (!p) continue;
    orientaPar(Cmate, toro(.023, .0055, 16, 6), 0x111214, p.p, p.n, .014);
    orientaPar(Cfin, toro(.021, .0035, 16, 6), 0xb9c1c5, p.p, p.n, .016);
    orientaPar(Cluz, cil(.0135, .004, 14), LUZ, p.p, p.n, .017, true);
  }
  // boca: rejilla de rombos, intercooler con láminas, ganchos rojos y marco
  mancha(Cmate, 0x060707, sonda.frente, 0, .39, .545, .115, .002, 3, 28);
  if (!ligera) {
    for (const sgn of [1, -1]) for (let k = -1.17; k <= 1.171; k += .18) {
      const pts = [];
      for (let t = -.95; t <= .951; t += .19) {
        const a = (k - sgn * t) / 2, b = (sgn * k + t) / 2;
        if (a * a + b * b > .88) continue;
        const p = sonda.frente(a * .545, .39 + b * .115); if (p) pts.push(p);
      }
      ponRanura(Cmate, 0x0b0c0d, pts, .0032, .008);
    }
    const marco = []; for (let i = 0; i <= 34; i++) { const a = i / 34 * TAU; marco.push(sonda.frente(.542 * Math.cos(a), .39 + .112 * Math.sin(a))); }
    ponRanura(Cmate, 0x090a0b, marco, .006, .0045);
  }
  ponParche(Cfin, 0x262b2f, (u, v) => sonda.frente(mezcla(-.34, .34, u), mezcla(.322, .458, v)), 10, 4, .0026, false);
  if (!ligera) {
    for (let i = 0; i <= 10; i++) {
      const y = mezcla(.325, .455, i / 10), pts = [];
      for (let j = 0; j <= 12; j++) pts.push(sonda.frente(mezcla(-.34, .34, j / 12), y));
      ponRanura(Cfin, 0xb8bfc4, pts, .0034, .0036);
    }
  }
  for (const s of [-1, 1]) {
    const p = sonda.frente(s * .337, .39);
    if (p) orienta(Cfin, caja(.026, .15, .03), 0xaab1b6, p.p.clone().addScaledVector(p.n, .010), p.n);
    const g1 = sonda.frente(s * .43, .35);
    if (g1) orienta(Cfin, toro(.019, .0065, 14, 6), 0xd02318, g1.p.clone().addScaledVector(g1.n, .014), g1.n);
  }
  // splitter de fibra que sale 6 cm
  const zBorde = x => { const p = sonda.frente(x, .19); return p ? p.p.z : null; };
  const xsSplit = [-.78, -.72, -.65, -.55, -.4, -.2, 0, .2, .4, .55, .65, .72, .78];
  {
    const sh = new THREE.Shape(); let primero = true;
    for (const x of xsSplit) { const z = zBorde(x); if (z === null) continue; primero ? sh.moveTo(x, z - .06) : sh.lineTo(x, z - .06); primero = false; }
    for (let i = xsSplit.length - 2; i > 0; i--) { const z = zBorde(xsSplit[i]); if (z !== null) sh.lineTo(xsSplit[i], z + .12); }
    const geo = new THREE.ExtrudeGeometry(sh, { depth: .012, bevelEnabled: false });
    geo.rotateX(Math.PI / 2); geo.translate(0, .185, 0);
    agregar(Cmate, geo, CARBON);
  }

  // ---------- capó: salidas de aire con rejillas inclinadas y línea de corte
  const ventana = (u, v) => {
    const z = mezcla(-1.74, -1.37, v), c = .305 + .035 * v, w = .095 + .022 * v;
    return sonda.arriba(c + (u - .5) * 2 * w, z);
  };
  ponParche(Cmate, NEG, ventana, 6, 8, .002);
  if (!ligera) for (const s of [-1, 1]) for (const v of [.1, .23, .36, .49, .62, .75, .88]) {
    const z = mezcla(-1.74, -1.37, v), c = .305 + .035 * v, w = .095 + .022 * v;
    const p = sonda.arriba(s * c, z); if (!p) continue;
    const xA = X.clone().addScaledVector(p.n, -p.n.x).normalize();
    const zA = new THREE.Vector3().crossVectors(xA, p.n);
    const m = new THREE.Matrix4().makeBasis(xA, p.n, zA);
    m.multiply(new THREE.Matrix4().makeRotationX(-.5));
    m.setPosition(p.p.clone().addScaledVector(p.n, .012));
    agregar(Cmate, caja(w * 1.74, .0065, .024), 0x26292d, m);
  }
  const capo = [[-.62, -.72], [-.66, -.95], [-.665, -1.3], [-.66, -1.58], [-.60, -1.76], [-.45, -1.87], [-.22, -1.90], [0, -1.905],
    [.22, -1.90], [.45, -1.87], [.60, -1.76], [.66, -1.58], [.665, -1.3], [.66, -.95], [.62, -.72]];
  ponRanura(Cmate, NEG, capo.map(([x, z]) => sonda.arriba(x, z)), .0018, .0012);
  ponRanura(Cmate, NEG, [-.62, -.5, -.3, -.1, .1, .3, .5, .62].map(x => sonda.arriba(x, -.705)), .0018, .0012);

  // ---------- costados: ranuras de puertas, manijas, tapa de gasolina, vinilo y faldones
  for (const z of [-.79, .80]) {
    ponRanura(Cmate, NEG, [.255, .33, .41, .49, .57, .65, .72, .78].map(y => sonda.lado(z, y)), .0018, .0012, true);
  }
  ponRanura(Cmate, PLAST, [.33, .37, .41, .45, .49].map(z => sonda.lado(z, .69)), .0095, .010, true);
  const tapaGas = []; for (let i = 0; i <= 16; i++) { const a = i / 16 * TAU; tapaGas.push(sonda.lado(.765 + .048 * Math.cos(a), .675 + .048 * Math.sin(a))); }
  ponRanura(Cmate, NEG, tapaGas, .0016, .0015);
  // dos franjas blancas diagonales que suben del faldón delantero al pasarruedas trasero
  for (const d of [0, .105]) {
    const franja = (u, v) => {
      const z = mezcla(-.84, .80, u), y = .275 + (z + .84) / 1.64 * .31 + d + (v - .5) * .064;
      return sonda.lado(z, y);
    };
    ponParche(Cmate, VINILO, franja, 26, 2, .0035);
  }
  // faldones laterales
  {
    const zs = [-.84, -.7, -.45, -.15, .15, .45, .68, .80];
    const P = [], I = [];
    for (const z of zs) {
      const p = sonda.lado(z, .30); const x = p ? p.p.x : .85;
      P.push(x - .015, .258, z, x + .024, .248, z, x + .028, .175, z, x - .014, .172, z);
    }
    for (let i = 0; i < zs.length - 1; i++) {
      const a = i * 4, b = (i + 1) * 4;
      for (const [k, l] of [[0, 1], [1, 2], [2, 3], [3, 0]]) I.push(a + k, a + l, b + l, a + k, b + l, b + k);
    }
    I.push(0, 1, 2, 0, 2, 3);
    const e = (zs.length - 1) * 4; I.push(e, e + 2, e + 1, e, e + 3, e + 2);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setIndex(I); geo.computeVertexNormals();
    agregar(Cmate, geo, CARBON); agregar(Cmate, espejo(geo), CARBON);
  }

  // ---------- trasera: stops, luz de freno, placa, difusor, escapes y alerón
  const qStop = (x0, x1) => (u, v) => sonda.atras(mezcla(x0, x1, u), .71 + (v - .5) * 2 * .044);
  for (const [x0, x1] of [[.22, .42], [.50, .78]]) {
    const base = parche(qStop(x0, x1), 10, 3, .003);
    agregar(Cmate, base, 0x380b08); agregar(Cmate, espejo(base), 0x380b08);
    for (const u of [.27, .73]) {
      const p = qStop(x0, x1)(u, .5); if (!p) continue;
      for (const es of [false, true]) {
        const pt = p.p.clone(), nn = p.n.clone(); if (es) { pt.x = -pt.x; nn.x = -nn.x; }
        orienta(Cmate, cil(.023, .004, 14), 0x120404, pt.clone().addScaledVector(nn, .007), nn, true);
        orienta(Cluz, toro(.0324, .0088, 16, 6), LEDR, pt.clone().addScaledVector(nn, .012), nn);
        orienta(Cluz, toro(.040, .0018, 20, 5), 0x7c231c, pt.clone().addScaledVector(nn, .011), nn);
      }
    }
  }
  // tercera luz de freno sobre la luneta, con material propio que cambia juego.js
  const puntoFreno = sonda.arriba(0, .86);
  const freno = new THREE.Mesh(caja(.42, .028, .012), new THREE.MeshBasicMaterial({ color: 0xa3160c }));
  freno.name = 'freno';
  if (puntoFreno) {
    freno.position.copy(puntoFreno.p).addScaledVector(puntoFreno.n, .008);
    freno.quaternion.setFromUnitVectors(Z, puntoFreno.n);
  } else freno.position.set(0, 1.15, .86);
  g.add(freno);
  // placa amarilla trasera sin texto, con marco negro
  ponParche(Cmate, NEG, (u, v) => sonda.atras(mezcla(-.226, .226, u), mezcla(.402, .548, v)), 8, 3, .003, false);
  ponParche(Cmate, PLACA, (u, v) => sonda.atras(mezcla(-.21, .21, u), mezcla(.417, .533, v)), 8, 3, .006, false);
  // difusor con cinco aletas
  en(Cmate, caja(.84, .012, .255), CARBON, 0, .21, 2.025, -.273);
  if (!ligera) for (const x of [0, -.15, .15, -.30, .30]) en(Cmate, caja(.014, .07, .25), 0x101112, x, .17, 2.03, -.273);
  // dos colas de escape grandes de titanio con interior negro
  for (const s of [-1, 1]) {
    const x = s * .49, y = .30;
    en(Cmetal, cil(.058, .20, 28, .058, true).rotateX(Math.PI / 2), TIT, x, y, 2.11);
    en(Cmetal, toro(.056, .005, 24, 6), 0xc4c8cc, x, y, 2.21);
    en(Cmate, cil(.049, .19, 24, .049, true).rotateX(Math.PI / 2), 0x070707, x, y, 2.105);
    en(Cmate, new THREE.CircleGeometry(.05, 20), 0x050505, x, y, 2.03);
  }
  // alerón de fibra: perfil de ala real, plano en y 1.16, z 2.0, ancho 1.55, con placas y soportes de aluminio
  {
    const zLE = 1.85, zTE = 2.15, cuerda = zTE - zLE, esp = .018;
    const sh = new THREE.Shape(), N = 18;
    for (let i = 0; i <= N; i++) {
      const u = i / N, z = zLE + u * cuerda, base = 1.16 + .10 * (z - 2);
      const half = esp * Math.pow(Math.sin(Math.PI * Math.pow(u, .72)), .8), cam = -.010 * Math.sin(Math.PI * u);
      const y = base + cam + half;
      i ? sh.lineTo(z, y) : sh.moveTo(z, y);
    }
    for (let i = N; i >= 0; i--) { const u = i / N, z = zLE + u * cuerda, base = 1.16 + .10 * (z - 2); const half = esp * Math.pow(Math.sin(Math.PI * Math.pow(u, .72)), .8), cam = -.010 * Math.sin(Math.PI * u); sh.lineTo(z, base + cam - half); }
    const ala = new THREE.ExtrudeGeometry(sh, { depth: 1.55, bevelEnabled: false, curveSegments: 1 });
    ala.rotateY(-Math.PI / 2); ala.translate(.775, 0, 0);
    agregar(Cmate, ala, CARBON);
    const shPl = new THREE.Shape();
    [[1.84, 1.10], [2.17, 1.115], [2.175, 1.20], [2.05, 1.25], [1.88, 1.22], [1.84, 1.155]].forEach(([z, y], i) => i ? shPl.lineTo(z, y) : shPl.moveTo(z, y));
    const placa = new THREE.ExtrudeGeometry(shPl, { depth: .016, bevelEnabled: false });
    placa.rotateY(-Math.PI / 2); placa.translate(.783, 0, 0); placa.computeVertexNormals();
    agregar(Cmate, placa, CARBON); agregar(Cmate, espejo(placa), CARBON);
    for (const s of [-1, 1]) {
      en(Cmetal, caja(.026, .24, .095), 0xc2c7cc, s * .48, 1.035, 1.975, .26);
      en(Cmetal, caja(.09, .012, .12), 0x1b1c1e, s * .48, .925, 1.948);
    }
  }

  // ---------- espejos, limpiabrisas, antena y línea del baúl
  for (const s of [-1, 1]) {
    const base = sonda.lado(-.58, .80);
    const bx = base ? base.p.x : .81, by = base ? base.p.y : .80, bz = base ? base.p.z : -.58;
    const hx = s * .945, hy = .875, hz = -.55;
    tuboEntre(Cmate, PLAST, new THREE.Vector3(s * (bx - .02), by - .01, bz), new THREE.Vector3(s * .895, .862, hz), .013, 10);
    en(Cmate, esf(1, 18, 12), PLAST, hx, hy, hz, 0, 0, 0, .085, .040, .060);
    en(Cfin, new THREE.CircleGeometry(.038, 16), 0xaebdc4, s * .95, hy, hz + .056, 0, s * -.12, 0, 1, .78, 1);
  }
  for (const s of [-1, 1]) {
    const hoja = [.12, .24, .36, .48, .58].map(x => sonda.arriba(s * x, -.67));
    ponRanura(Cmate, 0x111214, hoja, .008, .007);
    const brazo = [.56, .46, .36].map((x, i) => sonda.arriba(s * x, mezcla(-.70, -.665, i / 2)));
    ponRanura(Cmate, PLAST, brazo, .005, .010);
  }
  {
    const p = sonda.arriba(-.34, 1.62) || { p: new THREE.Vector3(-.34, .94, 1.62), n: Y };
    en(Cmate, cil(.007, .15, 8, .002), 0x141517, p.p.x + .024, p.p.y + .074, p.p.z + .023, .3);
    en(Cmate, cil(.012, .018, 10), PLAST, p.p.x, p.p.y + .006, p.p.z);
  }
  const baul = [[-.62, 1.56], [-.64, 1.72], [-.64, 1.9], [-.60, 2.04], [-.42, 2.085], [-.2, 2.10], [0, 2.103],
    [.2, 2.10], [.42, 2.085], [.60, 2.04], [.64, 1.9], [.64, 1.72], [.62, 1.56]];
  ponRanura(Cmate, NEG, baul.map(([x, z]) => sonda.arriba(x, z)), .0018, .0012);
  ponRanura(Cmate, NEG, [-.72, -.56, -.38, -.18, 0, .18, .38, .56, .72].map(x => sonda.frente(x, .55)), .0016, .0012);
  ponRanura(Cmate, NEG, [-.72, -.54, -.36, -.18, 0, .18, .36, .54, .72].map(x => sonda.atras(x, .60)), .0016, .0012);

  // ---------- mallas fundidas por material
  const matMate = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .76, metalness: .04, side: THREE.DoubleSide });
  const matMetal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .25, metalness: .85, side: THREE.DoubleSide });
  const matFin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .46, metalness: .55, side: THREE.DoubleSide });
  const matLuz = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, toneMapped: false });
  const matLente = new THREE.MeshPhysicalMaterial({ color: 0xe2ecee, transparent: true, opacity: .26, roughness: .05, metalness: 0, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide });
  g.add(fusionar(Cmate, matMate, 'detalles'), fusionar(Cmetal, matMetal, 'metal'), fusionar(Cfin, matFin, 'aluminio'));
  const luces = fusionar(Cluz, matLuz, 'luces', false); g.add(luces);
  const lentes = fusionar(Clente, matLente, 'lentes', false); lentes.renderOrder = 3; g.add(lentes);

  // ---------- ruedas colgadas de raíz, con pivote de dirección adelante y caída negativa
  const geoF = geometriasRueda(.245, ligera), geoT = geometriasRueda(.265, ligera);
  const matGoma = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, metalness: .02, side: THREE.DoubleSide });
  const matRin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .32, metalness: .62, side: THREE.DoubleSide });
  const mallaRueda = (nombre, geos, signo) => {
    const w = new THREE.Group(); w.name = nombre;
    const t = new THREE.Mesh(geos.goma, matGoma), r = new THREE.Mesh(geos.rin, matRin);
    t.scale.x = r.scale.x = signo; t.castShadow = r.castShadow = true; t.receiveShadow = r.receiveShadow = true;
    w.add(t, r); return w;
  };
  const ruedaDI = mallaRueda('ruedaDelanteraIzq', geoF, -1), ruedaDD = mallaRueda('ruedaDelanteraDer', geoF, 1);
  const ruedaTI = mallaRueda('ruedaTraseraIzq', geoT, -1), ruedaTD = mallaRueda('ruedaTraseraDer', geoT, 1);
  const CAM_D = 3 * Math.PI / 180, CAM_T = .2 * Math.PI / 180;
  const pivoteDI = new THREE.Group(), pivoteDD = new THREE.Group();
  pivoteDI.name = 'pivoteDelanteroIzq'; pivoteDD.name = 'pivoteDelanteroDer';
  for (const [signo, rueda, pivote, z] of [[-1, ruedaDI, pivoteDI, EJE_D], [1, ruedaDD, pivoteDD, EJE_D]]) {
    const soporte = new THREE.Group();
    pivote.position.set(signo * VIA_D, R_RUEDA, z); soporte.rotation.z = signo * CAM_D;
    soporte.add(rueda); pivote.add(soporte); raiz.add(pivote);
  }
  for (const [signo, rueda, z] of [[-1, ruedaTI, EJE_T], [1, ruedaTD, EJE_T]]) {
    const soporte = new THREE.Group();
    soporte.position.set(signo * VIA_T, R_RUEDA, z); soporte.rotation.z = signo * CAM_T;
    soporte.add(rueda); raiz.add(soporte);
  }

  // ---------- animación (sin reservar memoria por cuadro)
  let vPrevia = null, acelFiltrada = 0, cabeceo = 0, balanceo = 0, direccion = 0, giroRueda = 0;
  const estCabina = { direccion: 0, v: 0, rpm: 0 };
  function anima(est, dt) {
    const e = est || {};
    dt = Number.isFinite(dt) ? clamp(dt, 0, .05) : 0;
    const v = num(e.v), inc = num(e.inc), giroEnt = clamp(num(e.giro), -1, 1), derrape = num(e.derrape), gas = !!e.gas, frenoPedal = !!e.freno;
    if (vPrevia === null) vPrevia = v;
    const dv = dt > 1e-5 ? (v - vPrevia) / dt : 0; vPrevia = v;
    acelFiltrada = suave(acelFiltrada, clamp(dv, -15, 12), 14, dt);
    let objCabeceo = clamp(acelFiltrada * .0022, -.028, .022);
    if (gas) objCabeceo += .004; if (frenoPedal) objCabeceo -= .009;
    cabeceo = suave(cabeceo, clamp(objCabeceo, -.032, .026), 5, dt);
    const objBalanceo = -clamp(inc * .085 + derrape * .04, -.075, .075);
    balanceo = suave(balanceo, objBalanceo, 5.5, dt);
    g.rotation.set(cabeceo, 0, balanceo);
    const vel = Math.abs(v), tope = .489 * (.30 + .70 / (1 + .08 * vel));
    direccion = suave(direccion, clamp(giroEnt * tope - derrape * .9, -.6, .6), 7, dt);
    pivoteDI.rotation.y = pivoteDD.rotation.y = direccion;
    giroRueda += v / R_RUEDA * dt;
    ruedaDI.rotation.x = ruedaDD.rotation.x = ruedaTI.rotation.x = ruedaTD.rotation.x = -giroRueda;
    estCabina.direccion = direccion; estCabina.v = v;
    estCabina.rpm = Number.isFinite(e.rpm) ? e.rpm : (v % 14) / 14 * .75 + .2;
    cabina.anima(estCabina, dt);
  }
  anima({ v: 0, inc: 0, giro: 0, a: 0, gas: false, freno: false }, 0);

  return {
    id: 'kitsune', nombre: 'Kitsune GT', raiz, g, piloto, freno,
    faro: [0, .62, -2.15],
    medio: { ancho: .92, largo: 2.2 },
    fis: { acel: 10.2, vmax: 66, freno: 12, agarre: 11.4, giro: 4.6, derrape: 1 },
    camara: { atras: 6.6, alto: 2.2, ojo: [-.36, 1.02, .16], ladeo: .1 },
    anima,
    ruedas: { delanteraIzq: ruedaDI, delanteraDer: ruedaDD, traseraIzq: ruedaTI, traseraDer: ruedaTD },
    pivotes: { delanteroIzq: pivoteDI, delanteroDer: pivoteDD }
  };
}
