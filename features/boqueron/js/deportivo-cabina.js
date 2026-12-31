// Cabina y conductor del Kitsune GT: interior completo, tablero, sillas, jaula y piloto.
// Mira a -Z, X+ es la derecha del conductor, origen a ras de piso, metros.
import * as THREE from 'three';
import { suaviza, jaula, jaulaAnillos } from './suave.js';

const TAU = Math.PI * 2, PI = Math.PI;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const num = (v, d = 0) => (Number.isFinite(v) ? v : d);
const ARRIBA = new THREE.Vector3(0, 1, 0), EJE_Z = new THREE.Vector3(0, 0, 1);
const IDENT = new THREE.Matrix4();
const MAT = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));

// Paleta: cada malla se funde con color por vértice.
const PAL = {
  tablero: 0x25292e, tableroClaro: 0x343a40, panel: 0x1c1f23, consola: 0x272b30, cuero: 0x1a1d21, cueroClaro: 0x31363c,
  metal: 0x8b9299, metalOsc: 0x4b5158, cromo: 0x9aa1a8, negro: 0x0b0c0e, naranja: 0xff4a1c, blanco: 0xe9e9e4,
  silla: 0x2b2f35, centro: 0x444a52, tapNegro: 0x15171a, cinturon: 0xc8321f, hebilla: 0x5c6268,
  volante: 0x202225, costura: 0xc9b999, radio: 0x393e45, hub: 0x444a52,
  traje: 0x1a1d21, franja: 0xff4a1c, casco: 0xe9e6df, visor: 0x0d1319, guante: 0x15171a, bota: 0x101214, pielOsc: 0x15171a
};

// Acumula geometrías en una sola malla con color por vértice (y UV opcional).
const P = k => PAL[k];

function acumulador(conUV = false) {
  const p = [], n = [], c = [], u = [];
  const v = new THREE.Vector3(), w = new THREE.Vector3(), nm = new THREE.Matrix3(), col = new THREE.Color();
  return {
    suma(geo, color, m = IDENT) {
      const g = geo.index ? geo.toNonIndexed() : geo;
      if (!g.attributes.normal) g.computeVertexNormals();
      const a = g.attributes, guv = g.attributes.uv;
      nm.getNormalMatrix(m); col.set(color);
      for (let i = 0; i < a.position.count; i++) {
        v.fromBufferAttribute(a.position, i).applyMatrix4(m); p.push(v.x, v.y, v.z);
        w.fromBufferAttribute(a.normal, i).applyMatrix3(nm).normalize(); n.push(w.x, w.y, w.z);
        c.push(col.r, col.g, col.b);
        if (conUV) { if (guv) u.push(guv.getX(i), guv.getY(i)); else u.push(0, 0); }
      }
    },
    malla(material, nombre, sombra = true) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
      if (conUV) g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
      const m = new THREE.Mesh(g, material);
      m.name = nombre; m.castShadow = sombra; m.receiveShadow = sombra;
      return m;
    }
  };
}

// Atajos de primitivas para el armado (solo se usan al crear).
const caja = (a, w, h, d, col, x, y, z, rx = 0, ry = 0, rz = 0) => a.suma(new THREE.BoxGeometry(w, h, d), col, MAT(x, y, z, rx, ry, rz));
const cil = (a, rt, rb, h, col, x, y, z, rx = 0, ry = 0, rz = 0, seg = 14, abierto = false) => a.suma(new THREE.CylinderGeometry(rt, rb, h, seg, 1, abierto), col, MAT(x, y, z, rx, ry, rz));
const esf = (a, r, col, x, y, z, sx = 1, sy = 1, sz = 1, ws = 12, hs = 8) => a.suma(new THREE.SphereGeometry(r, ws, hs), col, MAT(x, y, z, 0, 0, 0, sx, sy, sz));
const toro = (a, R, r, col, x, y, z, rx = 0, ry = 0, rz = 0, seg = 24, tub = 8) => a.suma(new THREE.TorusGeometry(R, r, tub, seg), col, MAT(x, y, z, rx, ry, rz));
const capsula = (a, A, B, r, col, seg = 10) => {
  const d = new THREE.Vector3().subVectors(B, A), l = d.length();
  const m = new THREE.Matrix4().compose(new THREE.Vector3().addVectors(A, B).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(ARRIBA, d.clone().normalize()), new THREE.Vector3(1, 1, 1));
  a.suma(new THREE.CapsuleGeometry(r, Math.max(.001, l - 2 * r), 4, seg), col, m);
};
const cinta = (a, A, B, ancho, col, normal = [0, 0, 1], espesor = .006) => {
  const y = new THREE.Vector3().subVectors(B, A), l = y.length(); y.normalize();
  const z = new THREE.Vector3(...normal).normalize(), x = new THREE.Vector3().crossVectors(y, z).normalize(); z.crossVectors(x, y).normalize();
  const m = new THREE.Matrix4().makeBasis(x, y, z); m.setPosition((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2);
  a.suma(new THREE.BoxGeometry(ancho, l, espesor), col, m);
};
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------- carátulas: un atlas de canvas con fondo negro, números blancos y rojo desde 8
function pintarRelojes() {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d');
  x.fillStyle = '#000'; x.fillRect(0, 0, 1024, 1024);
  const A = f => (-135 + 270 * f) * PI / 180, P = (cx, cy, r, f) => [cx + Math.sin(A(f)) * r, cy - Math.cos(A(f)) * r];
  const arco = (cx, cy, r, f0, f1, color, ancho) => { x.strokeStyle = color; x.lineWidth = ancho; x.beginPath(); x.arc(cx, cy, r, A(f0) - PI / 2, A(f1) - PI / 2); x.stroke(); };
  const texto = (t, cx, cy, px, color, fuente = 'Arial, sans-serif') => { x.fillStyle = color; x.font = `bold ${px}px ${fuente}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, cx, cy); };
  const base = (cx, cy, r) => { x.fillStyle = '#050607'; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill(); };
  // tacómetro 0..10 x1000 rpm, zona roja desde 8
  {
    const cx = 256, cy = 256, R = 244; base(cx, cy, R);
    x.fillStyle = '#101214'; x.beginPath(); x.arc(cx, cy, R, 0, TAU); x.fill();
    arco(cx, cy, R - 16, .8, 1, '#ff3a2a', 30);
    for (let i = 0; i <= 50; i++) {
      const f = i / 50, mayor = i % 5 === 0, rojo = f >= .8 - 1e-6;
      const [x0, y0] = P(cx, cy, R - 34, f), [x1, y1] = P(cx, cy, R - 34 - (mayor ? 34 : 16), f);
      x.strokeStyle = rojo ? '#ff3b2f' : '#eef0ee'; x.lineWidth = mayor ? 7 : 3; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke();
      if (mayor) { const [tx, ty] = P(cx, cy, R - 122, f); texto(String(i / 5), tx, ty, 60, rojo ? '#ff4436' : '#f5f5f2'); }
    }
    texto('x1000 rpm', cx, cy + 140, 26, '#a7adb2');
    x.fillStyle = '#0c0e10'; x.beginPath(); x.arc(cx, cy, 30, 0, TAU); x.fill();
  }
  // velocímetro 0..280 km/h
  {
    const cx = 768, cy = 256, R = 244; base(cx, cy, R);
    for (let i = 0; i <= 28; i++) {
      const f = i / 28, mayor = i % 2 === 0;
      const [x0, y0] = P(cx, cy, R - 28, f), [x1, y1] = P(cx, cy, R - 28 - (mayor ? 36 : 17), f);
      x.strokeStyle = '#eef0ee'; x.lineWidth = mayor ? 7 : 3; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke();
      if (i % 4 === 0) { const [tx, ty] = P(cx, cy, R - 102, f); texto(String(i * 10), tx, ty, 40, '#f5f5f2'); }
    }
    texto('km/h', cx, cy + 132, 26, '#a7adb2');
    x.fillStyle = '#0c0e10'; x.beginPath(); x.arc(cx, cy, 30, 0, TAU); x.fill();
  }
  // tres manómetros pequeños sobre la consola
  [['ACEITE', 0], ['TURBO', 256], ['VOLT', 512]].forEach(([nombre, rx]) => {
    const cx = rx + 128, cy = 640, R = 124; base(cx, cy, R);
    arco(cx, cy, R - 12, .76, 1, '#ff3a2a', 14);
    for (let i = 0; i <= 12; i++) {
      const f = i / 12, [x0, y0] = P(cx, cy, R - 20, f), [x1, y1] = P(cx, cy, R - 20 - (i % 3 === 0 ? 24 : 13), f);
      x.strokeStyle = f >= .76 ? '#ff4436' : '#eef0ee'; x.lineWidth = i % 3 === 0 ? 5 : 2.5; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke();
    }
    if (nombre === 'TURBO') texto('-1          2', cx, cy - 44, 22, ['#8a9298'][0]);
    texto(nombre, cx, cy + 62, 27, '#f2f2ee');
    x.fillStyle = '#0c0e10'; x.beginPath(); x.arc(cx, cy, 18, 0, TAU); x.fill();
  });
  // pantalla pequeña de la consola (2:1)
  {
    const rx = 0, ry = 768, w = 512, h = 256;
    x.fillStyle = '#071211'; x.fillRect(rx, ry, w, h);
    x.strokeStyle = '#1d4340'; x.lineWidth = 4; x.strokeRect(rx + 4, ry + 4, w - 8, h - 8);
    for (let i = 0; i < 16; i++) { x.fillStyle = i < 10 ? '#3fe0bd' : i < 13 ? '#ffc24a' : '#ff4a36'; x.fillRect(rx + 26 + i * 29, ry + 22, 22, 13); }
    x.textAlign = 'left'; x.fillStyle = '#7ff0d8'; x.font = 'bold 84px monospace'; x.fillText('1:42.38', rx + 28, ry + 134);
    x.fillStyle = '#ffc24a'; x.font = 'bold 30px monospace'; x.fillText('VUELTA 3', rx + 30, ry + 198);
    x.fillStyle = '#9fb4b0'; x.font = '24px monospace'; x.fillText('MEJOR 1:41.90', rx + 214, ry + 198);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true;
  return t;
}

// Pega una carátula circular del atlas en el acumulador con UV.
function caraReloj(acc, cx, cy, cz, r, reg, matriz) {
  const g = new THREE.CircleGeometry(r, 48), uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) { const u = uv.getX(i), v = uv.getY(i); uv.setXY(i, (reg[0] + u * reg[2]) / 1024, 1 - (reg[1] + (1 - v) * reg[3]) / 1024); }
  const m = new THREE.Matrix4().makeTranslation(cx, cy, cz); if (matriz) m.premultiply(matriz);
  acc.suma(g, 0xffffff, m);
}
function pantallaReloj(acc, w, h, x, y, z, reg, matriz) {
  const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) { const u = uv.getX(i), v = uv.getY(i); uv.setXY(i, (reg[0] + u * reg[2]) / 1024, 1 - (reg[1] + (1 - v) * reg[3]) / 1024); }
  const m = new THREE.Matrix4().makeTranslation(x, y, z); if (matriz) m.premultiply(matriz);
  acc.suma(g, 0xffffff, m);
}

// Aguja plana con punta y contrapeso, pivote en el origen, apunta a +Y.
function geoAguja(largo, ancho = .005, col = 0xff5c2e) {
  const ys = [-.016, .05 * largo, .78 * largo, largo], ws = [ancho * .9, ancho, ancho * .62, .0014];
  const p = [], n = [], c = [], cl = new THREE.Color(col);
  for (let i = 0; i < 3; i++) {
    const y0 = ys[i], y1 = ys[i + 1], w0 = ws[i] / 2, w1 = ws[i + 1] / 2;
    p.push(-w0, y0, 0, w0, y0, 0, w1, y1, 0, -w0, y0, 0, w1, y1, 0, -w1, y1, 0);
    for (let k = 0; k < 6; k++) { n.push(0, 0, 1); c.push(cl.r, cl.g, cl.b); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  return g;
}

// ---------- jaulas de las sillas deportivas
function geoSilla(tipo) {
  if (tipo === 'cojin') {
    const base = [[0, .335], [.13, .335], [.22, .345], [.252, .385], [.255, .47], [.235, .505], [.205, .49], [.165, .445], [0, .44]];
    const secs = [[-.03, .84, .86], [.05, .97, .98], [.16, 1, 1], [.30, 1, 1], [.42, .97, 1], [.48, .90, .96]];
    const m = jaula(secs.map(([z, sx, sy]) => ({ z, p: base.map(([x, y]) => [x * sx, .335 + (y - .335) * sy]) })), {
      etiqueta: (i, j) => j === 7 ? 'centro' : j === 0 ? 'negro' : 'silla',
      tapas: { delante: j => j === 7 ? 'centro' : 'silla', atras: j => j === 7 ? 'centro' : 'silla' }
    });
    return suaviza(m, 2, 42);
  }
  const H = [[.43, .215, .085, .015], [.52, .250, .085, .035], [.64, .255, .082, .070], [.78, .255, .082, .095], [.90, .235, .088, .115], [.98, .185, .095, .105], [1.04, .145, .098, .055], [1.075, .10, .095, .015]];
  const perfil = (w, d0, e) => [[0, d0], [.55 * w, d0 - .005], [.90 * w, d0 - .018], [w, d0 - .05], [w + .004, d0 - .085 - e * .5], [w - .02, d0 - .095 - e], [.78 * w, d0 - .098 - e * .72], [.62 * w, d0 - .092], [.45 * w, d0 - .09], [0, d0 - .088]];
  const m = jaula(H.map(([h, w, d0, e]) => ({ z: h, p: perfil(w, d0, e).map(([x, d]) => [x, -d]) })), {
    etiqueta: (i, j) => (j === 7 || j === 8) ? 'centro' : 'silla', tapas: { delante: 'silla', atras: 'silla' }
  });
  return suaviza(m, 2, 42);
}

// ---------- piezas fijas de la cabina
function construirFijo(acc) {
  const P = (k) => PAL[k];
  // piso
  caja(acc, 1.36, .022, 1.22, 0x141618, 0, .181, -.005);

  // tablero envolvente con jaula de subdivisión
  const perfT = (w, yb, yt, dz = []) => [[0, yb, dz[0]], [.42 * w, yb, dz[1]], [.80 * w, yb + .004, dz[2]], [.96 * w, yb + .028, dz[3]], [w, yb + .085, dz[4]],
    [w, yt - .068, dz[5]], [.965 * w, yt - .016, dz[6]], [.55 * w, yt + .002, dz[7]], [0, yt, dz[8]]];
  const secT = [
    { z: -.62, p: perfT(.60, .60, .900) }, { z: -.55, p: perfT(.635, .575, .922) }, { z: -.48, p: perfT(.66, .55, .940) },
    { z: -.42, p: perfT(.678, .525, .954) }, { z: -.38, p: perfT(.685, .505, .962) },
    { z: -.36, p: perfT(.685, .495, .966, [.06, .06, .04, .02, .008, 0, 0, 0, 0]) }
  ];
  const gt = suaviza(jaula(secT, {
    etiqueta: (i, j) => j >= 5 ? 'tableroClaro' : 'tablero', tapas: { delante: 'tablero', atras: 'tablero' },
    filos: [['largo', 5, 1.4], ['largo', 8, .8]]
  }), 2, 42);
  for (const k in gt) acc.suma(gt[k], PAL[k]);

  // visera sobre los relojes
  caja(acc, .32, .012, .036, P('tableroClaro'), -.365, .929, -.364, -.03, 0, 0);
  // aros cromados y topes de aguja
  toro(acc, .0695, .0035, P('cromo'), -.425, .85, -.3525, 0, 0, 0, 36, 6);
  toro(acc, .045, .003, P('cromo'), -.30, .845, -.3535, 0, 0, 0, 32, 6);
  cil(acc, .0065, .0065, .006, P('negro'), -.425, .85, -.3465, PI / 2, 0, 0, 10);
  cil(acc, .0065, .0065, .006, P('negro'), -.30, .845, -.3475, PI / 2, 0, 0, 10);
  // guantera y moldura naranja
  caja(acc, .34, .11, .012, 0x25292e, .43, .69, -.355);
  caja(acc, .09, .014, .018, P('metal'), .43, .732, -.347);
  caja(acc, .54, .010, .006, P('naranja'), .37, .59, -.349);
  // salidas de aire laterales redondas
  for (const sx of [-1, 1]) {
    const x = sx * .56, y = .86, z = -.352;
    toro(acc, .033, .006, P('cromo'), x, y, z, 0, 0, 0, 22, 6);
    cil(acc, .030, .030, .006, P('negro'), x, y, z + .002, PI / 2, 0, 0, 20);
    for (const dy of [-.014, 0, .014]) caja(acc, .052, .004, .010, P('metalOsc'), x, y + dy, z + .007);
  }

  // consola central inclinada hacia el conductor (pantalla, tres manómetros, rejillas y botones)
  const mStack = MAT(.03, .845, -.35, -.05, -.12, 0);
  const enStack = (w, h, d, col, x, y, z, rx = 0, ry = 0, rz = 0) => acc.suma(new THREE.BoxGeometry(w, h, d), col, new THREE.Matrix4().multiplyMatrices(mStack, MAT(x, y, z, rx, ry, rz)));
  enStack(.30, .30, .060, P('consola'), 0, 0, -.015);
  enStack(.32, .024, .046, P('tableroClaro'), 0, .148, .014);
  enStack(.30, .018, .034, P('cueroClaro'), 0, -.144, .012);
  for (const gx of [-.09, 0, .09]) { // marcos de los tres manómetros
    const mMarco = new THREE.Matrix4().multiplyMatrices(mStack, MAT(gx, .098, .0172));
    acc.suma(new THREE.TorusGeometry(.0278, .0028, 5, 22), P('cromo'), mMarco);
  }
  for (const sx of [-1, 1]) { // rejillas redondas de la consola
    const x = sx * .085, y = .022;
    const mRej = new THREE.Matrix4().multiplyMatrices(mStack, MAT(x, y, .018));
    acc.suma(new THREE.TorusGeometry(.026, .005, 6, 20), P('cromo'), mRej);
    acc.suma(new THREE.CylinderGeometry(.023, .023, .006, 18).rotateX(PI / 2), P('negro'), new THREE.Matrix4().multiplyMatrices(mStack, MAT(x, y, .0185)));
    for (const dy of [-.011, 0, .011]) acc.suma(new THREE.BoxGeometry(.040, .0035, .009), P('metalOsc'), new THREE.Matrix4().multiplyMatrices(mStack, MAT(x, y + dy, .022)));
  }
  enStack(.152, .082, .007, P('negro'), 0, -.062, .0155);
  for (let i = 0; i < 4; i++) enStack(.030, .013, .008, i === 0 ? P('naranja') : P('radio'), -.075 + i * .05, -.118, .017);

  // túnel y consola entre asientos
  caja(acc, .20, .25, .90, P('consola'), 0, .295, .11);
  caja(acc, .18, .05, .30, P('cueroClaro'), 0, .445, .40);
  caja(acc, .21, .022, .20, P('cuero'), 0, .456, -.27, .37, 0, 0);
  // palanca corta con pomo
  cil(acc, .018, .047, .055, P('cuero'), -.01, .468, .005, 0, 0, 0, 14);
  capsula(acc, V3(-.01, .47, .005), V3(-.01, .585, .018), .011, P('metalOsc'));
  esf(acc, .028, P('cuero'), -.01, .592, .018, 1, .92, 1, 14, 10);
  esf(acc, .012, P('naranja'), -.01, .614, .018, 1, .5, 1, 10, 6);
  // freno de mano tipo rally, vertical
  capsula(acc, V3(-.065, .435, .13), V3(-.065, .655, .16), .012, P('metalOsc'));
  capsula(acc, V3(-.065, .585, .153), V3(-.065, .675, .163), .021, P('cuero'));
  esf(acc, .014, P('naranja'), -.065, .69, .165, 1, 1, 1, 10, 7);
  caja(acc, .05, .05, .12, P('cuero'), -.065, .447, .135);

  // columna de dirección a 22° y mandos
  capsula(acc, V3(-.36, .797, -.245), V3(-.36, .755, -.365), .031, P('panel'));
  for (const sx of [-1, 1]) {
    capsula(acc, V3(-.36 + sx * .045, .792, -.30), V3(-.36 + sx * .125, .782, -.315), .009, P('panel'));
    caja(acc, .026, .016, .036, P('radio'), -.36 + sx * .135, .782, -.318);
  }
  // pedales en el hueco de los pies
  for (const [x, w] of [[-.445, .06], [-.36, .05], [-.275, .06]]) {
    caja(acc, w, .095, .012, P('metalOsc'), x, .29, -.46, -.35, 0, 0);
    caja(acc, w * .72, .07, .008, P('negro'), x, .29, -.455, -.35, 0, 0);
  }
}

// sillas, cinturones y jaula antivuelco
function construirAsientos(acc, belts) {
  const geoC = geoSilla('cojin'), geoR = geoSilla('respaldo');
  const rot = new THREE.Matrix4().makeRotationX(-PI / 2);
  const shear = new THREE.Matrix4().set(1, 0, 0, 0, 0, 1, 0, 0, 0, .17, 1, .282, 0, 0, 0, 1);
  const mRes = new THREE.Matrix4().multiplyMatrices(shear, rot);
  for (const x0 of [-.36, .36]) {
    const tras = MAT(x0, 0, 0);
    for (const k in geoC) acc.suma(geoC[k], PAL[k], tras);
    const mr = new THREE.Matrix4().multiplyMatrices(tras, mRes);
    for (const k in geoR) acc.suma(geoR[k], PAL[k], mr);
    // base y rieles
    caja(acc, .38, .14, .50, P('tapNegro'), x0, .262, .22);
    caja(acc, .20, .025, .40, P('negro'), x0, .335, .22);
    // ranuras de cinturón en el espaldar
    for (const sx of [-1, 1]) caja(acc, .044, .014, .020, 0x060708, x0 + sx * .055, .905, .435);
    // cinturones rojos de cuatro puntos
    const A = (x, y, z) => V3(x0 + x, y, z);
    for (const sx of [-1, 1]) {
      const top = A(sx * .055, .895, .44), mid = A(sx * .043, .70, .398), low = A(sx * .028, .56, .365);
      cinta(belts, top, mid, .040, PAL.cinturon, [0, 0, 1], .006);
      cinta(belts, mid, low, .040, PAL.cinturon, [0, 0, 1], .006);
      cinta(belts, low, A(sx * .012, .478, .278), .040, PAL.cinturon, [0, 0, 1], .006);
      cinta(belts, A(sx * .225, .480, .315), A(sx * .12, .472, .295), .040, PAL.cinturon, [0, 1, 0], .006);
      cinta(belts, A(sx * .12, .472, .295), A(sx * .014, .468, .274), .040, PAL.cinturon, [0, 1, 0], .006);
      // tramo trasero hasta la barra de arnés
      cinta(belts, A(sx * .055, .90, .528), A(sx * .06, .825, .598), .038, PAL.cinturon, [1, 0, 0], .006);
    }
    caja(belts, .056, .024, .022, PAL.hebilla, x0, .476, .27);
    caja(belts, .022, .016, .026, PAL.negro, x0, .476, .27);
  }
  // jaula antivuelco trasera blanca de tubo r .02
  const r = .02, col = PAL.blanco;
  const arco = new THREE.CatmullRomCurve3([V3(-.47, .195, .60), V3(-.455, .58, .60), V3(-.43, .92, .60), V3(-.36, 1.055, .60), V3(-.17, 1.095, .60), V3(0, 1.095, .60), V3(.17, 1.095, .60), V3(.36, 1.055, .60), V3(.43, .92, .60), V3(.455, .58, .60), V3(.47, .195, .60)]);
  acc.suma(new THREE.TubeGeometry(arco, 44, r, 10), col);
  acc.suma(new THREE.TubeGeometry(new THREE.LineCurve3(V3(-.445, .24, .60), V3(.41, 1.03, .60)), 1, r, 10), col);
  acc.suma(new THREE.TubeGeometry(new THREE.LineCurve3(V3(-.45, .825, .60), V3(.45, .825, .60)), 1, r, 10), col);
}

// paneles de puerta sencillos
function construirPuertas(acc) {
  for (const s of [-1, 1]) {
    const zs = [-.34, -.14, .08, .30, .50, .60], ts = [0, .25, .5, .75, 1];
    const pos = [], idx = [], nn = ts.length;
    for (const z of zs) for (const t of ts) {
      const y = .30 + .50 * t, bulge = .016 * Math.sin(PI * t) + .012 * Math.sin(PI * clamp((z + .34) / .94, 0, 1));
      pos.push(s * (.665 + bulge), y, z);
    }
    for (let i = 0; i < zs.length - 1; i++) for (let j = 0; j < nn - 1; j++) {
      const a = i * nn + j, b = a + 1, c = a + nn, d = c + 1;
      if (s > 0) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    acc.suma(g, 0x25292e);
    // remate superior, apoyabrazos, tirador y altavoz
    caja(acc, .05, .036, .92, 0x30353b, s * .642, .793, .13);
    caja(acc, .06, .05, .44, PAL.cueroClaro, s * .618, .625, .10);
    capsula(acc, V3(s * .60, .70, -.20), V3(s * .60, .70, -.04), .010, PAL.metal);
    cil(acc, .052, .052, .012, PAL.negro, s * .642, .45, -.14, 0, 0, PI / 2, 18);
    toro(acc, .053, .006, PAL.metalOsc, s * .647, .45, -.14, 0, PI / 2, 0, 20, 6);
    caja(acc, .012, .022, .05, PAL.cuero, s * .618, .735, .34);
  }
}

// ---------- conductor fijo (torso, piernas, casco): se oculta en cámara de cabina
function construirConductor(acc) {
  const v = new THREE.Vector3();
  // torso de anillos suaves con franja naranja al frente
  const cuerpo = [[.47, .175, .110, .355], [.55, .170, .108, .345], [.64, .155, .102, .325], [.74, .170, .108, .30], [.83, .190, .110, .285], [.885, .175, .100, .28], [.915, .095, .075, .27]]
    .map(([y, rx, ry, z]) => ({ c: [-.36, y, z], rx, ry }));
  const gt = suaviza(jaulaAnillos(cuerpo, 14, 'y', (i, j) => (j === 3 && i >= 1 && i <= 4) ? 'franja' : 'traje'), 2, 44);
  for (const k in gt) acc.suma(gt[k], k === 'franja' ? PAL.franja : PAL.traje);
  // cuello
  cil(acc, .055, .062, .10, PAL.pielOsc, -.36, .91, .272, 0, 0, 0, 12);
  // casco integral con visor oscuro y franja
  const cascos = [[.885, .275, .072, .082], [.912, .262, .101, .118], [.955, .257, .117, .130], [1.00, .258, .122, .135], [1.045, .262, .117, .131], [1.085, .268, .100, .113], [1.115, .274, .070, .080], [1.128, .278, .030, .034]]
    .map(([y, z, rx, rz]) => ({ c: [-.36, y, z], rx, ry: rz }));
  const gc = suaviza(jaulaAnillos(cascos, 16, 'y', (i, j) => {
    if (i >= 2 && i <= 4 && j >= 2 && j <= 5) return 'visor';
    if ((j === 3 || j === 4 || j === 11 || j === 12) && (i <= 1 || i >= 5)) return 'franja';
    return 'casco';
  }), 2, 46);
  for (const k in gc) acc.suma(gc[k], PAL[k]);
  caja(acc, .075, .018, .012, PAL.negro, -.36, .918, .146); // rejilla de barbilla
  // piernas y botas
  for (const sx of [-1, 1]) {
    const x = -.36 + sx * .088;
    capsula(acc, V3(x, .478, .33), V3(x, .472, -.01), .074, PAL.traje, 10);
    capsula(acc, V3(x, .472, -.01), V3(x, .25, -.26), .055, PAL.traje, 10);
    caja(acc, .09, .07, .21, PAL.bota, x, .225, -.30, .08, 0, 0);
  }
}

// ---------- brazos con IK de dos huesos y guantes, una sola malla dinámica
function construirBrazos() {
  const L1 = .28, L2 = .29, R = .046, RF = .039;
  const huesos = Array.from({ length: 6 }, () => ({ p: [], n: [], c: [] }));
  const v = new THREE.Vector3(), nv = new THREE.Vector3(), nm = new THREE.Matrix3(), col = new THREE.Color();
  const mete = (b, geo, color, m = IDENT) => {
    const g = geo.index ? geo.toNonIndexed() : geo; const a = g.attributes; nm.getNormalMatrix(m); col.set(color);
    const d = huesos[b];
    for (let i = 0; i < a.position.count; i++) {
      v.fromBufferAttribute(a.position, i).applyMatrix4(m); d.p.push(v.x, v.y, v.z);
      nv.fromBufferAttribute(a.normal, i).applyMatrix3(nm).normalize(); d.n.push(nv.x, nv.y, nv.z);
      d.c.push(col.r, col.g, col.b);
    }
  };
  [0, 3].forEach((bu) => {
    const bf = bu + 1, bm = bu + 2;
    // manga superior, banda naranja y hombrera
    const gU = new THREE.CapsuleGeometry(R, L1 - 2 * R, 4, 12); gU.translate(0, L1 / 2, 0); mete(bu, gU, PAL.traje);
    const banda = new THREE.CylinderGeometry(R + .003, R + .003, .028, 14, 1, true); banda.translate(0, .088, 0); mete(bu, banda, PAL.franja);
    const gF = new THREE.CapsuleGeometry(RF, L2 - 2 * RF, 4, 12); gF.translate(0, L2 / 2, 0); mete(bf, gF, PAL.traje);
    const puno = new THREE.CylinderGeometry(RF + .003, RF + .003, .026, 12, 1, true); puno.translate(0, L2 - .045, 0); mete(bf, puno, PAL.cueroClaro);
    // guante cerrado sobre el aro (eje X radial, Y tangente, Z hacia el conductor)
    const sg = (r, x, y, z, sx, sy, sz, ws = 12, hs = 8) => { const g = new THREE.SphereGeometry(r, ws, hs); mete(bm, g, PAL.guante, MAT(x, y, z, 0, 0, 0, sx, sy, sz)); };
    sg(.034, .012, 0, .012, 1.0, 1.22, 1.02);
    sg(.030, .002, 0, .018, 1.0, 1.05, 1.0, 10, 7);
    for (let i = 0; i < 4; i++) {
      const y = -.029 + i * .0195, g = new THREE.CapsuleGeometry(.0100, .026, 3, 7);
      mete(bm, g, PAL.guante, MAT(-.015, y, .022, PI / 2, 0, 0));
    }
    const pulgar = new THREE.CapsuleGeometry(.0105, .020, 3, 7);
    mete(bm, pulgar, PAL.guante, MAT(.006, -.040, .028, PI / 2, 0, -.4));
    // refuerzo naranja en el dorso
    mete(bm, new THREE.BoxGeometry(.006, .036, .008), PAL.franja, MAT(.040, 0, .010));
  });
  const total = huesos.reduce((s, h) => s + h.p.length / 3, 0);
  const inicio = [], cuenta = [];
  const localP = new Float32Array(total * 3), localN = new Float32Array(total * 3), colores = new Float32Array(total * 3);
  let o = 0;
  huesos.forEach((h, b) => {
    const n = h.p.length / 3; inicio[b] = o; cuenta[b] = n;
    localP.set(h.p, o * 3); localN.set(h.n, o * 3); colores.set(h.c, o * 3); o += n;
  });
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3);
  const aP = new THREE.BufferAttribute(pos, 3), aN = new THREE.BufferAttribute(nor, 3);
  aP.setUsage(THREE.DynamicDrawUsage); aN.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', aP); geo.setAttribute('normal', aN); geo.setAttribute('color', new THREE.BufferAttribute(colores, 3));
  return { geo, localP, localN, pos, nor, inicio, cuenta, aP, aN, L1, L2 };
}

function crearMallaBrazos(datos, material) {
  const m = new THREE.Mesh(datos.geo, material); m.name = 'brazos'; m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; return m;
}

// ---------- cabina
export function crearCabina() {
  const raiz = new THREE.Group(); raiz.name = 'cabinaKitsune';
  const grupoFijo = new THREE.Group(); grupoFijo.name = 'fijo';
  const accFijo = acumulador(), accBelts = acumulador(), accReloj = acumulador(true);

  construirFijo(accFijo);
  construirPuertas(accFijo);
  construirAsientos(accFijo, accBelts);
  const mFijo = accFijo.malla(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82, metalness: .06, side: THREE.DoubleSide }), 'interior');
  const mBelts = accBelts.malla(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7, metalness: .02 }), 'cinturonesJaula');
  mFijo.receiveShadow = false;

  // carátulas (relojes principales y de consola) en una sola malla con textura de canvas
  const mStack = MAT(.03, .845, -.35, -.05, -.12, 0);
  caraReloj(accReloj, -.425, .85, -.353, .0675, [0, 0, 512, 512]);
  caraReloj(accReloj, -.30, .845, -.354, .043, [512, 0, 512, 512]);
  for (const gx of [-.09, 0, .09]) caraReloj(accReloj, gx, .098, .0168, .0265, [Math.round(gx / .09 + 1) * 256, 512, 256, 256], mStack);
  pantallaReloj(accReloj, .134, .067, 0, -.062, .0202, [0, 768, 512, 256], mStack);
  const mReloj = accReloj.malla(new THREE.MeshBasicMaterial({ map: pintarRelojes(), vertexColors: true, toneMapped: false }), 'relojes', false);
  mReloj.receiveShadow = false;

  // agujas del tacómetro y del velocímetro
  const matAguja = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, side: THREE.DoubleSide });
  const agujaTac = new THREE.Mesh(geoAguja(.059, .0052), matAguja); agujaTac.name = 'agujaTac'; agujaTac.position.set(-.425, .85, -.349);
  const agujaVel = new THREE.Mesh(geoAguja(.037, .0044), matAguja); agujaVel.name = 'agujaVel'; agujaVel.position.set(-.30, .845, -.350);
  agujaTac.castShadow = agujaVel.castShadow = false;

  grupoFijo.add(mFijo, mBelts, mReloj, agujaTac, agujaVel);
  raiz.add(grupoFijo);

  // conductor (torso, casco y piernas)
  const accCond = acumulador();
  construirConductor(accCond);
  const conductor = accCond.malla(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7, metalness: .05 }), 'conductor');
  conductor.receiveShadow = false;
  raiz.add(conductor);

  // volante de tres radios con costura, centro (-.36,.80,-.26), columna a 22°
  const VOL_C = new THREE.Vector3(-.36, .80, -.26), ANG = 22 * PI / 180, RADIO_VOL = .175;
  const EJE_X = new THREE.Vector3(1, 0, 0), EJE_Y = new THREE.Vector3(0, Math.cos(ANG), -Math.sin(ANG)), EJE_Zv = new THREE.Vector3(0, Math.sin(ANG), Math.cos(ANG));
  const volante = new THREE.Group(); volante.name = 'volante';
  volante.position.copy(VOL_C);
  volante.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(EJE_X, EJE_Y, EJE_Zv));
  const accVol = acumulador();
  // aro forrado
  accVol.suma(new THREE.TorusGeometry(RADIO_VOL, .016, 10, 44), PAL.volante);
  // costura: dos hileras de puntadas claras sobre la cara trasera del aro
  for (let i = 0; i < 44; i++) {
    const a = i / 44 * TAU;
    const m = new THREE.Matrix4().multiplyMatrices(MAT(Math.cos(a) * RADIO_VOL, Math.sin(a) * RADIO_VOL, -.011, 0, 0, a), MAT(0, 0, 0, 0, 0, 0, 1, 1, 1));
    accVol.suma(new THREE.CapsuleGeometry(.0018, .013, 2, 4), PAL.costura, m);
  }
  // radios a izquierda, derecha y abajo, con refuerzo en el aro
  for (const a of [PI, 0, -PI / 2]) {
    const c = Math.cos(a), s = Math.sin(a);
    accVol.suma(new THREE.BoxGeometry(.150, .034, .020), PAL.radio, MAT(c * .092, s * .092, -.002, 0, 0, a));
    accVol.suma(new THREE.BoxGeometry(.026, .046, .024), PAL.radio, MAT(c * .158, s * .158, -.001, 0, 0, a));
  }
  // buje, bocina y franja de centrado naranja arriba
  const hubG = new THREE.CylinderGeometry(.052, .046, .050, 20); hubG.rotateX(PI / 2); accVol.suma(hubG, PAL.hub, MAT(0, 0, -.006));
  accVol.suma(new THREE.CylinderGeometry(.034, .034, .014, 18).rotateX(PI / 2), PAL.radio, MAT(0, 0, .022));
  accVol.suma(new THREE.BoxGeometry(.032, .007, .010), PAL.naranja, MAT(0, RADIO_VOL, .014));
  const volanteMalla = accVol.malla(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: .1 }), 'volanteMalla');
  volanteMalla.receiveShadow = false;
  volante.add(volanteMalla);
  raiz.add(volante);

  // brazos y guantes: IK de dos huesos como en el E36, con guantes sobre el aro
  const datos = construirBrazos();
  const materialBrazos = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82 });
  const brazos = crearMallaBrazos(datos, materialBrazos);
  raiz.add(brazos);
  const HOMBRO_I = new THREE.Vector3(-.535, .835, .20), HOMBRO_D = new THREE.Vector3(-.185, .835, .20);
  const L1 = datos.L1, L2 = datos.L2;
  const ANG_BASE_I = 150 * PI / 180, ANG_BASE_D = 30 * PI / 180;
  const pManoI = new THREE.Vector3(), pManoD = new THREE.Vector3(), pCodoI = new THREE.Vector3(), pCodoD = new THREE.Vector3();
  const vS = new THREE.Vector3(), vT1 = new THREE.Vector3(), vT2 = new THREE.Vector3(), vT3 = new THREE.Vector3();
  const qVol = volante.quaternion.clone(), qZ = new THREE.Quaternion(), qH = new THREE.Quaternion();
  const qB = Array.from({ length: 6 }, () => new THREE.Quaternion()), pB = Array.from({ length: 6 }, () => new THREE.Vector3());
  const pFin = new THREE.Vector3();
  const { localP, localN, pos, nor, inicio, cuenta, aP, aN } = datos;

  function puntoAro(ang, destino) {
    const c = Math.cos(ang) * RADIO_VOL, s = Math.sin(ang) * RADIO_VOL;
    destino.set(VOL_C.x + c * EJE_X.x + s * EJE_Y.x, VOL_C.y + c * EJE_X.y + s * EJE_Y.y, VOL_C.z + c * EJE_X.z + s * EJE_Y.z);
    return destino;
  }
  function resolverCodo(S, H, lado, destino) {
    vT1.subVectors(H, S);
    let d = vT1.length();
    if (d < 1e-5) { destino.copy(S); return; }
    vT1.multiplyScalar(1 / d);
    const dc = clamp(d, Math.abs(L1 - L2) + .01, L1 + L2 - .002);
    const a = (L1 * L1 - L2 * L2 + dc * dc) / (2 * dc);
    const h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
    vT2.set(lado * .62, -1.0, .10);
    vT3.copy(vT2).addScaledVector(vT1, -vT2.dot(vT1));
    if (vT3.lengthSq() < 1e-8) { vT3.set(lado, -.4, .1); vT3.addScaledVector(vT1, -vT3.dot(vT1)); }
    vT3.normalize();
    destino.copy(S).addScaledVector(vT1, a).addScaledVector(vT3, h);
  }
  function escribe(b) {
    const qx = qB[b].x, qy = qB[b].y, qz = qB[b].z, qw = qB[b].w, px = pB[b].x, py = pB[b].y, pz = pB[b].z;
    const n = cuenta[b], o = inicio[b];
    for (let k = 0; k < n; k++) {
      const i = (o + k) * 3, vx = localP[i], vy = localP[i + 1], vz = localP[i + 2];
      let cx = qy * vz - qz * vy + qw * vx, cy = qz * vx - qx * vz + qw * vy, cz = qx * vy - qy * vx + qw * vz;
      pos[i] = vx + 2 * (qy * cz - qz * cy) + px; pos[i + 1] = vy + 2 * (qz * cx - qx * cz) + py; pos[i + 2] = vz + 2 * (qx * cy - qy * cx) + pz;
      const nx = localN[i], ny = localN[i + 1], nz = localN[i + 2];
      cx = qy * nz - qz * ny + qw * nx; cy = qz * nx - qx * nz + qw * ny; cz = qx * ny - qy * nx + qw * nz;
      nor[i] = nx + 2 * (qy * cz - qz * cy); nor[i + 1] = ny + 2 * (qz * cx - qx * cz); nor[i + 2] = nz + 2 * (qx * cy - qy * cx);
    }
  }
  function brazo(hombro, codo, mano, lado, bU, bF, bM, ang) {
    resolverCodo(hombro, mano, lado, codo);
    pB[bU].copy(hombro); vS.subVectors(codo, hombro).normalize(); qB[bU].setFromUnitVectors(ARRIBA, vS);
    pB[bF].copy(codo); vS.subVectors(mano, codo).normalize(); qB[bF].setFromUnitVectors(ARRIBA, vS);
    pB[bM].copy(mano); qZ.setFromAxisAngle(EJE_Z, ang); qB[bM].copy(qVol).multiply(qZ);
  }
  function ubicarBrazos(angI, angD) {
    puntoAro(angI, pManoI); puntoAro(angD, pManoD);
    brazo(HOMBRO_I, pCodoI, pManoI, -1, 0, 1, 2, angI);
    brazo(HOMBRO_D, pCodoD, pManoD, 1, 3, 4, 5, angD);
    for (let b = 0; b < 6; b++) escribe(b);
    aP.needsUpdate = true; aN.needsUpdate = true;
  }

  const AGUJA_CERO = 2.35619, AGUJA_BARRIDO = 4.71239;
  function anima(est, dt) {
    const e = est || {};
    const dir = clamp(num(e.direccion), -.55, .55), v = num(e.v), rpm = clamp(num(e.rpm), 0, 1);
    const volanteAng = dir * 5.5;
    volanteMalla.rotation.z = volanteAng;
    const arrastre = clamp(volanteAng, -.55, .55);
    ubicarBrazos(ANG_BASE_I + arrastre, ANG_BASE_D + arrastre);
    agujaTac.rotation.z = AGUJA_CERO - rpm * AGUJA_BARRIDO;
    agujaVel.rotation.z = AGUJA_CERO - clamp(v * 3.6 / 280, 0, 1) * AGUJA_BARRIDO;
  }
  anima({ direccion: 0, v: 0, rpm: 0 }, 0);

  return { fijo: grupoFijo, conductor, brazos, volante, anima };
}

// Visor de la cabina: añade el conductor como piloto que se oculta en la vista de ojos.
export function verCabina() {
  const c = crearCabina(), raiz = new THREE.Group(); raiz.name = 'kitsuneCabina';
  raiz.add(c.fijo, c.conductor, c.brazos, c.volante);
  const anima = (e = {}, dt = 0) => {
    const dir = Number.isFinite(e.direccion) ? e.direccion : clamp(num(e.giro), -1, 1) * .55;
    const v = num(e.v);
    const rpm = Number.isFinite(e.rpm) ? e.rpm : clamp(.12 + Math.abs(v) / 52 * .78, 0, 1);
    c.anima({ direccion: dir, v, rpm }, dt);
  };
  return { raiz, piloto: c.conductor, camara: { ojo: [-.36, 1.02, .16] }, anima };
}
