// Terreno, vía, viaducto, túnel, vegetación y cielo.
import * as THREE from 'three';
import { PISTA as P } from '../datos/pista.js';
import { crearLugares } from './lugares.js';
import { crearCielo } from './luces.js';
import { BORDES } from '../tramos/index.js';
import { CRUCES } from '../tramos/cruces/index.js';
import { crearDetalles } from './detalles.js';
import { crearPasto } from './pasto.js';
import { alturaTalud } from './bordes.js';
import { crearHorizonte, vistePaisaje } from './horizonte.js';
import { crearAlturaCruce, ajustarTerrenoCruces, crearCruces, ABERTURAS, recorteRamal } from './cruces.js';

export const N = P.x.length, PASO = P.paso, LARGO = N * PASO, META = 46, SALIDA = 34, ALTO = P.alto, ENLACE = P.enlace;
const OX = P.centro[0], OY = P.centro[1], OZ = P.z0;          // origen: centro del lazo
export const LAZO = P.lazo, TUNEL = P.tunel, ANCHO = 4.3;       // medio ancho útil
const px = P.x.map(v => v - OX), pz = P.y.map(v => -(v - OY)), py = P.z.map(v => v - OZ);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
export let azar = (s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; })(7);

// La pista es un circuito cerrado: todo índice da la vuelta. El rumbo se guarda desenrollado.
const mod = (i, n) => ((i % n) + n) % n;
const rum = new Float32Array(N + 1), cur = new Float32Array(N);
for (let i = 0; i <= N; i++) { const a = mod(i - 1, N), b = mod(i + 1, N); rum[i] = Math.atan2(-(pz[b] - pz[a]), px[b] - px[a]); if (i) { while (rum[i] - rum[i - 1] > Math.PI) rum[i] -= 2 * Math.PI; while (rum[i] - rum[i - 1] < -Math.PI) rum[i] += 2 * Math.PI; } }
const VUELTA = rum[N] - rum[0], rumEn = i => rum[mod(i, N)] + Math.floor(i / N) * VUELTA;
for (let i = 0; i < N; i++) cur[i] = (rumEn(i + 3) - rumEn(i - 3)) / (6 * PASO);
export const vuelta = s => mod(s, LARGO), dist = (a, b) => mod(a - b + LARGO / 2, LARGO) - LARGO / 2;   // a respecto de b
/** Estado de la vía en s: posición, rumbo, curvatura (+ izquierda), peralte y pendiente. */
export function via(s) {
  const f = s / PASO, e = Math.floor(f), t = f - e, i = mod(e, N), j = (i + 1) % N, k = mix(cur[i], cur[j], t);
  return { x: mix(px[i], px[j], t), y: mix(py[i], py[j], t), z: mix(pz[i], pz[j], t), r: mix(rumEn(e), rumEn(e + 1), t), k, b: clamp(k * 5, -.065, .065), g: (py[j] - py[i]) / PASO };
}
/** Punto a d metros a la izquierda del eje y h de alto. */
export function punto(s, d, h, o = new THREE.Vector3()) { const v = via(s); return o.set(v.x - Math.sin(v.r) * d, v.y - d * v.b + h, v.z - Math.cos(v.r) * d); }

const lee = b => { const u = Uint8Array.from(atob(b), c => c.charCodeAt(0)); return new Int16Array(u.buffer); };
const T = P.terreno, TD = lee(T.d), F = P.lejos, FD = lee(F.d), TD0 = TD.slice();
const leeSuelo = (d, x, z) => {
  const u = clamp((x + OX - T.x0) / T.paso, 0, T.nx - 1.001), v = clamp((-z + OY - T.y0) / T.paso, 0, T.ny - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * T.nx + i;
  return mix(mix(d[k], d[k + 1], a), mix(d[k + T.nx], d[k + T.nx + 1], a), b) / 20;
};
export const suelo = (x, z) => leeSuelo(TD, x, z);
// Terreno en cualquier parte: el detallado cerca de la vía y el de 90 m más allá.
export const sueloLejos = (x, z) => {
  const X = x + OX, Y = -z + OY; if (X > T.x0 + 45 && X < T.x0 + (T.nx - 1) * T.paso - 45 && Y > T.y0 + 45 && Y < T.y0 + (T.ny - 1) * T.paso - 45) return suelo(x, z);
  const u = clamp((X - F.x0) / F.paso, 0, F.nx - 1.001), v = clamp((Y - F.y0) / F.paso, 0, F.ny - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * F.nx + i; return mix(mix(FD[k], FD[k + 1], a), mix(FD[k + F.nx], FD[k + F.nx + 1], a), b) - 3;
};
const ruido = (x, z) => Math.sin(x * .021 + Math.sin(z * .017) * 2) * .5 + Math.sin(z * .043 + Math.sin(x * .037) * 1.7) * .3 + Math.sin((x + z) * .11) * .2;

function lienzo(w, h, f, rep = true) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; }
const grano = (g, w, h, base, amp, n, fino = false) => { g.fillStyle = `rgb(${base})`; g.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { const q = (azar() - .5) * amp; g.fillStyle = q > 0 ? `rgba(255,255,255,${q})` : `rgba(0,0,0,${-q})`; const r = fino ? .35 + azar() * .8 : 1 + azar() * 2; g.fillRect(azar() * w, azar() * h, r, r); } };

// Extruye un perfil [d,h] a lo largo de la vía
function cinta(s0, s1, perfil, mat, { cada = 4, uv = 8, sombra = false } = {}) {
  const n = Math.max(1, Math.round((s1 - s0) / cada)), pos = [], tex = [], idx = [], q = new THREE.Vector3(); let acu = 0;
  for (let e = 0; e < perfil.length - 1; e++) {
    const [a, b] = [perfil[e], perfil[e + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), base = pos.length / 3;
    for (let i = 0; i <= n; i++) { const s = mix(s0, s1, i / n); for (const [c, w] of [[a, acu], [b, acu + l]]) { punto(s, c[0], c[1], q); pos.push(q.x, q.y, q.z); tex.push(w, s / uv); } }
    for (let i = 0; i < n; i++) { const k = base + i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
    acu += l;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(tex, 2)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.castShadow = sombra; m.receiveShadow = true; return m;
}
// Igual que cinta, en trozos de unos 160 m para que la cámara solo dibuje los cercanos
function tira(G, a, b, perfil, mat, o = {}) { if (b - a < .5) return; const n = Math.max(1, Math.round((b - a) / 160)); for (let i = 0; i < n; i++) G.add(cinta(mix(a, b, i / n), mix(a, b, (i + 1) / n), perfil, mat, o)); }

export function crearMundo(escena, movil) {
  const G = new THREE.Group(), lomas = []; escena.add(G);
  const w0 = new THREE.Vector3(), std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .92, side: THREE.DoubleSide, ...o });

  // --- terreno cercano, con huecos en las bocas del túnel
  const tPasto = lienzo(256, 256, (g, w, h) => grano(g, w, h, '214,214,206', .5, 9000));
  const matT = vistePaisaje(std(0xffffff, { vertexColors: true, map: tPasto, roughness: 1, side: THREE.FrontSide }), 70, 340);
  // altura única de los cruces y ajuste del terreno antes de construir la malla
  const alturaCruce = crearAlturaCruce({ via, suelo: (x, z) => leeSuelo(TD0, x, z) });
  ajustarTerrenoCruces(TD, T, alturaCruce);
  // pasto oliva-amarillento, poco saturado; los taludes empinados son pasto con manchas de tierra
  const OLIVA = new THREE.Color(.22, .23, .09), TIERRA = new THREE.Color(.3, .2, .1);
  const color = (x, y, z, pend, c) => {
    const r = ruido(x, z), mancha = ruido(x * .11 + 5, z * .13 - 2);
    c.setRGB(.14 + r * .04, .2 + r * .04, .07 + r * .012); if (r > .35) c.lerp(OLIVA, .45);
    if (pend > .75) c.lerp(TIERRA, clamp((pend - .75) * .5, 0, .35) * clamp((mancha - .2) * 3, 0, 1));
    if (pend > 1.15) c.lerp(TIERRA, clamp((mancha - .25) * 2.5, 0, .7));
  };
  {
    const pos = [], col = [], uv = [], idx = [], c = new THREE.Color(), h = (i, j) => TD[clamp(j, 0, T.ny - 1) * T.nx + clamp(i, 0, T.nx - 1)] / 20;
    for (let j = 0; j < T.ny; j++) for (let i = 0; i < T.nx; i++) { const x = T.x0 + i * T.paso - OX, z = -(T.y0 + j * T.paso - OY), y = h(i, j); pos.push(x, y, z); uv.push(x / 9, z / 9); color(x, y, z, Math.hypot(h(i + 1, j) - h(i - 1, j), h(i, j + 1) - h(i, j - 1)) / (2 * T.paso), c); col.push(c.r, c.g, c.b); }
    const bocas = []; for (const [a, b] of [[TUNEL[0] - 9, TUNEL[0] + 12], [TUNEL[1] - 12, TUNEL[1] + 9]]) for (let s = a; s <= b; s += 1.5) { const v = via(s); bocas.push([v.x, v.y, v.z]); }
    const hueco = (...ks) => { let x = 0, z = 0, y = -1e9; for (const k of ks) { x += pos[k * 3] / 3; z += pos[k * 3 + 2] / 3; y = Math.max(y, pos[k * 3 + 1]); } return bocas.some(b => Math.hypot(b[0] - x, b[2] - z) < 7 && y > b[1] + .3); };
    for (let j = 0; j < T.ny - 1; j++) for (let i = 0; i < T.nx - 1; i++) { const k = j * T.nx + i, l = k + T.nx; if (!hueco(k, k + 1, l)) idx.push(k, k + 1, l); if (!hueco(k + 1, l + 1, l)) idx.push(k + 1, l + 1, l); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const baldosas = new Map(), LB = 50; for (let i = 0; i < idx.length; i += 3) { const q = idx[i], k = (q % T.nx / LB | 0) + ',' + (q / T.nx / LB | 0); (baldosas.get(k) || baldosas.set(k, []).get(k)).push(idx[i], idx[i + 1], idx[i + 2]); }
    for (const ix of baldosas.values()) { const mapa = new Map(), id2 = [], q = new THREE.BufferGeometry(), A = { position: [3, []], normal: [3, []], color: [3, []], uv: [2, []] }; for (const v of ix) { let w = mapa.get(v); if (w === undefined) { w = mapa.size; mapa.set(v, w); for (const k in A) for (let c = 0; c < A[k][0]; c++) A[k][1].push(g.attributes[k].array[v * A[k][0] + c]); } id2.push(w); } for (const k in A) q.setAttribute(k, new THREE.Float32BufferAttribute(A[k][1], A[k][0])); q.setIndex(id2); const m = new THREE.Mesh(q, matT); m.receiveShadow = true; G.add(m); q.computeBoundingSphere(); if (![...bocas].some(b => q.boundingSphere.center.distanceTo(w0.set(...b)) < q.boundingSphere.radius + 20)) lomas.push({ m, q, k: ix[0] }); }
    // las baldosas lejanas usan una de cada dos o cinco filas; comparten bordes en múltiplos de 10, así que no dejan rendijas visibles
    for (const b of lomas) { const i0 = Math.floor(b.k % T.nx / LB) * LB, j0 = Math.floor(b.k / T.nx / LB) * LB; b.g = [b.q, ...[2, 5].map(p => { const V = [], I = [], ni = Math.floor((Math.min(T.nx - 1, i0 + LB) - i0) / p) + 1, nj = Math.floor((Math.min(T.ny - 1, j0 + LB) - j0) / p) + 1, h = new THREE.BufferGeometry(); for (let j = 0; j < nj; j++) for (let i = 0; i < ni; i++) { V.push((j0 + j * p) * T.nx + i0 + i * p); if (i && j) { const k = j * ni + i; I.push(k - ni - 1, k - ni, k - 1, k - ni, k, k - 1); } } for (const n of ['position', 'normal', 'color', 'uv']) { const a = g.attributes[n], s = a.itemSize, o = new Float32Array(V.length * s); V.forEach((v, i) => { for (let c = 0; c < s; c++) o[i * s + c] = a.array[v * s + c]; }); h.setAttribute(n, new THREE.BufferAttribute(o, s)); } h.setIndex(I); h.boundingSphere = b.q.boundingSphere; return h; })]; }
  }
  // --- montañas lejanas
  {
    const pos = [], col = [], idx = [], c = new THREE.Color(), dentro = (x, z) => { const X = x + OX, Y = -z + OY; return X > T.x0 + 45 && X < T.x0 + (T.nx - 1) * T.paso - 45 && Y > T.y0 + 45 && Y < T.y0 + (T.ny - 1) * T.paso - 45; };
    for (let j = 0; j < F.ny; j++) for (let i = 0; i < F.nx; i++) { const x = F.x0 + i * F.paso - OX, z = -(F.y0 + j * F.paso - OY); pos.push(x, FD[j * F.nx + i] - (dentro(x, z) ? 45 : 3), z); color(x, 0, z, .2, c); c.multiplyScalar(.8); col.push(c.r, c.g, c.b); }
    for (let j = 0; j < F.ny - 1; j++) for (let i = 0; i < F.nx - 1; i++) { const k = j * F.nx + i, l = k + F.nx; idx.push(k, k + 1, l, k + 1, l + 1, l); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); G.add(new THREE.Mesh(g, vistePaisaje(std(0xffffff, { vertexColors: true, roughness: 1, side: THREE.FrontSide }), 1, 2)));
  }

  // --- calzada: asfalto gris medio sin pintura; las líneas las pone detalles.js
  const A = 4.7, tAsf = lienzo(512, 512, (g, w, h) => {
    grano(g, w, h, '103,104,103', .12, 24000, true); const X = d => (d + A) / (2 * A) * w;
    for (const d of [-2.8, -1, 1, 2.8]) { const q = g.createLinearGradient(X(d - .5), 0, X(d + .5), 0); q.addColorStop(0, 'rgba(35,35,37,0)'); q.addColorStop(.5, 'rgba(35,35,37,.09)'); q.addColorStop(1, 'rgba(35,35,37,0)'); g.fillStyle = q; g.fillRect(X(d - .5), 0, X(d + .5) - X(d - .5), h); }
    for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? 'rgba(35,37,36,.055)' : 'rgba(160,158,149,.045)'; const x = azar() * w, y = azar() * h; g.fillRect(x, y, 12 + azar() * 45, 18 + azar() * 70); }
    g.strokeStyle = 'rgba(35,36,34,.17)'; g.lineWidth = .7; for (let i = 0; i < 7; i++) { let x = azar() * w, y = azar() * h; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 4; j++) { x += (azar() - .5) * 15; y += 5 + azar() * 13; g.lineTo(x, y); } g.stroke(); }
  });
  tAsf.repeat.set(1 / (2 * A), 1); const mAsf = std(0xffffff, { map: tAsf, roughness: .93 }), nV = Math.round(LARGO / 156); for (let i = 0; i < nV; i++) G.add(cinta(LARGO * i / nV, LARGO * (i + 1) / nV, [[A, 0], [-A, 0]], mAsf, { cada: 2, uv: 12 }));

  const tCon = lienzo(256, 256, (g, w, h) => { grano(g, w, h, '196,190,178', .28, 6000); for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(60,55,45,${azar() * .1})`; g.fillRect(azar() * w, 0, 3 + azar() * 10, h); } }); tCon.repeat.set(.25, 1);
  const con = std(0xffffff, { map: tCon }), conOsc = std(0xaaa59a, { map: tCon });
  const muroI = [[A, 0], [A, .28], [A + .16, .9], [A + .4, .9], [A + .4, -.3]], muroD = muroI.map(p => [-p[0], p[1]]).reverse();
  // trozos de [a,b] que no quedan en un cruce, para un lado (+1 izquierda, -1 derecha)
  const libres = (a, b, lado) => { let l = [[a, b]]; for (const [p, q, w] of [...P.aberturas, ...P.abAccesos, ...ABERTURAS]) if (w === lado) l = l.flatMap(([c, d]) => q <= c || p >= d ? [[c, d]] : [[c, p], [q, d]].filter(z => z[1] - z[0] > 1)); return l; };
  // Un borde declarado apaga el automático solo en su lado y rango, también si cruza la meta.
  const sinPedidos = (a, b, lado) => { let l = [[a, b]]; for (const q of BORDES) if ((q.lado || 1) === lado) for (const [p, r] of q.hasta < q.desde ? [[q.desde, LARGO], [0, q.hasta]] : [[q.desde, q.hasta]]) l = l.flatMap(([c, d]) => r <= c || p >= d ? [[c, d]] : [[c, p], [r, d]].filter(z => z[1] - z[0] > .5)); return l; };
  const def = std(0x8f9596, { metalness: .35, roughness: .68 }), gPoste = new THREE.BoxGeometry(.12, 1, .12), M0 = new THREE.Matrix4();
  for (const [t, a0, b0] of P.tramos) {
    const a = a0 - (a0 > 0 ? 2 : 0), b = b0 + (b0 < LARGO - 3 ? 2 : 0);
    if (t === 1) {
      for (const lado of [1, -1]) for (const [c, d] of libres(a, b, lado)) for (const [e, f] of sinPedidos(c, d, lado)) tira(G, e, f, lado > 0 ? muroI : muroD, con, { sombra: true });
      tira(G, a, b, [[-A - .4, -.3], [-A - .4, -.6], [-2.7, -.85], [-2.3, -2.3], [2.3, -2.3], [2.7, -.85], [A + .4, -.6], [A + .4, -.3]], conOsc, { sombra: true });
      const largo = b0 - a0, n = Math.max(1, Math.round(largo / 33));       // pilas
      for (let i = 0; i < n; i++) { const s = a0 + largo * (i + .5) / n, v = via(s), y0 = suelo(v.x, v.z) - 3, y1 = v.y - 3.2, h = y1 - y0; if (h < 2.5) continue; const m = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.2, h, 18), con); m.position.set(v.x, y0 + h / 2, v.z); const c = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.1, 5.4), con); c.position.set(v.x, v.y - 2.8, v.z); c.rotation.y = v.r; for (const q of [m, c]) { q.castShadow = q.receiveShadow = true; G.add(q); } }
    } else if (t === 0) for (const q of [1, -1]) for (const [u, v] of libres(a, b, q)) for (const [c, d] of sinPedidos(u, v, q)) {   // berma, cuneta y defensa metálica
      tira(G, c, d, q > 0 ? [[A + 1.6, -.25], [A, -.01]] : [[-A, -.01], [-A - 1.6, -.25]], conOsc);
      tira(G, c, d, [[q * (A + .25), .42], [q * (A + .18), .52], [q * (A + .27), .6], [q * (A + .18), .7], [q * (A + .25), .8]], def, { sombra: true });
      const nT = Math.max(1, Math.round((d - c) / 160)); for (let k = 0; k < nT; k++) { const e = mix(c, d, k / nT), n = Math.max(1, Math.floor((d - c) / nT / 4)), im = new THREE.InstancedMesh(gPoste, def, n); for (let i = 0; i < n; i++) im.setMatrixAt(i, M0.makeTranslation(punto(e + i * 4 + 1, q * (A + .34), .3, w0))); im.computeBoundingSphere(); G.add(im); }
    }
  }
  // --- ramales que siguen hacia Dosquebradas y Santa Rosa, y glorieta
  // Mismo asfalto del circuito, conservando sus líneas pintadas en la textura.
  const mRam = std(0xffffff, { map: lienzo(512, 512, (g, w, h) => {
    g.drawImage(tAsf.image, 0, 0, w, h);
    const lw = .15 / 8.8 * w, xl = .65 / 8.8 * w;
    g.fillStyle = '#e1ded2';
    g.fillRect(xl - lw / 2, 0, lw, h); g.fillRect(w - xl - lw / 2, 0, lw, h);
    g.fillRect(w / 2 - lw / 2, 0, lw, h * .4);
  }), roughness: .93 });
  const rampos = [];
  // cerca de la pista el ramal toma su altura (con peralte) y queda unos centímetros por debajo
  const bajoPista = (x, z, y, iR) => { let m = 1e9, j = 0; for (let i = 0; i < N; i++) { const d = (px[i] - x) ** 2 + (pz[i] - z) ** 2; if (d < m) { m = d; j = i; } } const v = via(j * PASO), d = -(x - v.x) * Math.sin(v.r) - (z - v.z) * Math.cos(v.r), q = clamp((Math.sqrt(m) - 5.2) / 12, 0, 1); return mix(v.y - clamp(d, -5.2, 5.2) * v.b - .05 - iR * .006, y, q * q * (3 - 2 * q)); };
  P.ramales.forEach((q, iR) => {
    let xq = q.x, yq = q.y, zq = q.z;
    const corte = recorteRamal(q.n);
    if (corte > 0) {
      let acc = 0, k = -1, t = 0;
      for (let i = 1; i < xq.length; i++) { const d = Math.hypot(xq[i] - xq[i - 1], yq[i] - yq[i - 1]); if (acc + d >= corte) { k = i - 1; t = (corte - acc) / d; break; } acc += d; }
      if (k >= 0) {
        const mz = (a, b) => a + (b - a) * t;
        xq = [mz(xq[k], xq[k + 1]), ...xq.slice(k + 1)]; yq = [mz(yq[k], yq[k + 1]), ...yq.slice(k + 1)]; zq = [mz(zq[k], zq[k + 1]), ...zq.slice(k + 1)];
      } else xq = [];
    }
    if (xq.length < 2) return;
    const X = xq.map(v => v - OX), Z = yq.map(v => -(v - OY)), Y = zq.map(v => v - OZ - .035 - iR * .006), n = X.length, pos = [], uv = [], ix = [], an = 4.4; for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), dx = X[b] - X[a], dz = Z[b] - Z[a], l = Math.hypot(dx, dz); for (let c = 0; c < 7; c++) { const w = 1 - c / 3, x = X[i] + dz / l * an * w, z = Z[i] - dx / l * an * w; pos.push(x, bajoPista(x, z, Y[i], iR), z); uv.push(c / 6, i / 6); if (i && c) { const k = i * 7 + c; ix.push(k - 8, k - 1, k - 7, k - 7, k - 1, k); } } rampos.push([X[i], Z[i]]); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); const m = new THREE.Mesh(g, mRam); m.receiveShadow = true; G.add(m);
  });
  // --- muros "invisibles": se encienden al acercarse
  const holo = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, f: { value: 1 }, moto: { value: new THREE.Vector3() } }, vertexShader: 'varying vec2 u;varying vec3 p;void main(){u=uv;p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 u;varying vec3 p;uniform float t,f;uniform vec3 moto;void main(){float h=u.x;float d=distance(p,moto);float c=smoothstep(70.,8.,d);float v=abs(h-.5)*2.;float k=fract(u.y*.4-t*.9+v*.42);float fl=step(.5,k)*step(v,.62);float b=smoothstep(.06,.0,h)+smoothstep(.95,1.,h);float a=.015+fl*(.03+.12*c)+b*(.09+.24*c)+.025*c;vec3 col=mix(vec3(.55,.95,1.),vec3(1.,.79,.16),fl);gl_FragColor=vec4(col,a*f);}` }), holoA = holo.clone(); holoA.uniforms.t = holo.uniforms.t; holoA.uniforms.moto = holo.uniforms.moto;
  for (const [a, b, l, ac] of [...P.aberturas, ...P.abAccesos.map(q => [...q, 1])]) { const m = cinta(a, b, [[l * (A + .05), .03], [l * (A + .05), 1.75]], ac ? holoA : holo, { cada: 2, uv: 1 }), u = m.geometry.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, u.getX(i) / 1.72); m.receiveShadow = false; m.renderOrder = 5; G.add(m); }
  // --- túnel
  {
    const [a0, b0] = TUNEL, a = a0 - 6, b = b0 + 6, R = 5.5, arco = [[R, -.3], [R, 3]]; for (let i = 1; i <= 10; i++) { const q = Math.PI * i / 10; arco.push([Math.cos(q) * R, 3 + Math.sin(q) * 3.6]); } arco.push([-R, -.3]);
    // roca lanzada: el lienzo cubre todo el arco (x) y los 9 m entre lámparas (y); las vetas de humedad bajan por la pared
    const arcoL = arco.reduce((q, p, i) => i ? q + Math.hypot(p[0] - arco[i - 1][0], p[1] - arco[i - 1][1]) : 0, 0), fase = ((a + 5) / 9) % 1;
    const roca = (g, w, h) => {
      grano(g, w, h, '104,102,97', .55, 30000);
      for (let i = 0; i < 1500; i++) { const x = azar() * w, y = azar() * h, r = 3 + azar() * 9; g.fillStyle = `rgba(20,20,18,${.08 + azar() * .16})`; g.beginPath(); g.ellipse(x, y + 2, r, r * .7, 0, 0, 7); g.fill(); g.fillStyle = `rgba(205,200,188,${.05 + azar() * .1})`; g.beginPath(); g.ellipse(x, y - 2, r * .7, r * .4, 0, 0, 7); g.fill(); }
      for (let i = 0; i < 44; i++) { const iz = azar() < .5, l = w * (.1 + azar() * .2), y = azar() * h, claro = azar() < .3; g.fillStyle = claro ? `rgba(190,185,172,${.08 + azar() * .1})` : `rgba(12,13,12,${.12 + azar() * .22})`; for (let k = 0; k < 9; k++) g.fillRect(iz ? 0 : w - l * (1 - k * .08), y + (azar() - .5) * 14, l * (1 - k * .08), 3 + azar() * 7); }
    };
    const tRoca = lienzo(1024, 512, roca), tLuz = lienzo(1024, 512, (g, w, h) => {
      g.drawImage(tRoca.image, 0, 0); g.globalCompositeOperation = 'multiply'; g.fillStyle = '#5a5a58'; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'lighter';
      for (const x of [.36, .64]) for (const v of [-1, 0, 1]) { const X = x * w, Y = (1 - fase + v) * h, q = g.createRadialGradient(X, Y, 0, X, Y, w * .2); q.addColorStop(0, 'rgba(225,232,240,.75)'); q.addColorStop(.25, 'rgba(150,156,162,.3)'); q.addColorStop(1, 'rgba(90,94,98,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); }
    });
    const mT = std(0x8e8c85, { map: tRoca, emissiveMap: tLuz, emissive: 0xffffff, emissiveIntensity: 1.1, roughness: 1 }), boveda = cinta(a, b, arco, mT, { cada: 3, uv: 9, sombra: true });
    { const u = boveda.geometry.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, u.getX(i) / arcoL); } G.add(boveda);
    // calzada de concreto claro con juntas cada 6 m, bordillos amarillos y rejilla de desagüe a la derecha
    const pavimento = std(0xd3d0c6, { map: tCon, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), junta = std(0x4f4d48, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    G.add(cinta(a0, b0, [[A, .006], [-A, .006]], pavimento, { cada: 4, uv: 6 }));
    for (let s = Math.ceil(a0 / 6) * 6; s < b0; s += 6) G.add(cinta(s, s + .06, [[A, .009], [-A, .009]], junta, { cada: 1 }));
    const amarillo = std(0xdcae2c, { map: tCon });
    G.add(cinta(a, b, [[R, .1], [A, .1], [A, 0]], amarillo), cinta(a, b, [[-A, .34], [-A, .4], [-R, .4]], amarillo));
    // murete de concreto a la derecha (sin franja negra), rejilla de acero y luminarias redondas con halo aditivo
    const muretes = std(0xd3d0c6, { map: tCon, emissiveMap: tCon, emissive: 0xffffff, emissiveIntensity: .25 });
    G.add(cinta(a, b, [[-A, 0], [-A, .34], [-R, .34]], muretes, { cada: 3 }));
    const rejilla = std(0x8d918e, { map: lienzo(64, 64, (g, w, h) => { g.fillStyle = '#8f948f'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a2d2b'; for (let x = 4; x < w; x += 12) g.fillRect(x, 0, 4, h); }), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    G.add(cinta(a0, b0, [[-A + .35, .012], [-A + .95, .012]], rejilla, { cada: 3, uv: 1.2 }));
    const halo = lienzo(64, 64, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(235,242,255,1)'); gr.addColorStop(.35, 'rgba(210,225,255,.45)'); gr.addColorStop(1, 'rgba(210,225,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, false);
    const haloMat = new THREE.SpriteMaterial({ map: halo, color: 0xdfe9ff, transparent: true, opacity: .75, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    const lampara = new THREE.CircleGeometry(.2, 14), lamparaMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, toneMapped: false });
    for (let s = a + 5; s < b - 3; s += 9) for (const d of [-3, 3]) {
      const p = punto(s, d, 5.6), m = new THREE.Mesh(lampara, lamparaMat); m.position.copy(p); m.rotation.x = Math.PI / 2; G.add(m);
      const sp = new THREE.Sprite(haloMat); sp.position.copy(punto(s, d, 5.1)); sp.scale.set(1.7, 1.7, 1); G.add(sp);
      const piso = cinta(s - 3.5, s + 3.5, [[-2.8, .015], [2.8, .015]], new THREE.MeshBasicMaterial({ map: halo, color: 0x9fb4c8, transparent: true, opacity: .45, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), { cada: 1 }), u = piso.geometry.attributes.uv, n = u.count / 2 - 1;
      for (let i = 0; i < u.count; i++) u.setXY(i, i % 2, Math.floor(i / 2) / n);
      G.add(piso);
    }
    // reflectores blancos en triángulo sobre los muros, cada 12 m
    const trian = new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(-.14, -.12), new THREE.Vector2(.14, -.12), new THREE.Vector2(0, .14)])), refl = std(0xf4f4ee, { side: THREE.DoubleSide, emissive: 0x33332e, emissiveIntensity: .5 });
    for (let s = a0 + 6; s < b0; s += 12) for (const dd of [R - .06, -(R - .06)]) {
      const p = punto(s, dd, 1.3), lat = punto(s, 1, 0).sub(punto(s, 0, 0)).normalize(), tg = punto(s + 1, 0, 0).sub(punto(s, 0, 0)).normalize(), zz = lat.clone().multiplyScalar(-Math.sign(dd)), yy = zz.clone().cross(tg).normalize(), xx = yy.clone().cross(zz).normalize();
      const m = new THREE.Mesh(trian, refl); m.position.copy(p); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xx, yy, zz)); G.add(m);
    }
    for (const s of [a, b]) {                                            // portal
      const f = new THREE.Shape(); f.moveTo(-15, -3); f.lineTo(-15, 7); f.lineTo(-9, 10.6); f.lineTo(9, 10.6); f.lineTo(15, 7); f.lineTo(15, -3); f.closePath();
      const o = new THREE.Path(); o.moveTo(-R, -.3); o.lineTo(-R, 3); for (let i = 9; i >= 0; i--) { const q = Math.PI * i / 10; o.lineTo(Math.cos(q) * R, 3 + Math.sin(q) * 3.6); } o.lineTo(R, -.3); o.closePath(); f.holes.push(o);
      const g = new THREE.ExtrudeGeometry(f, { depth: 1.2, bevelEnabled: false }), v = via(s), m = new THREE.Mesh(g, std(0xc9c3b4, { map: lienzo(64, 64, (g, w, h) => grano(g, w, h, '215,210,198', .16, 500)) })); m.position.set(v.x, v.y, v.z); m.rotation.y = v.r + Math.PI / 2; m.translateZ(-.6); m.castShadow = m.receiveShadow = true; G.add(m);
    }
  }

  const lug = crearLugares(G, { OX, OY, suelo, azar, pista: P });
  // Distancia a la calzada y a los ramales, con el punto más cercano para aplicar `limpiar`.
  const cercaInfo = (x, z) => { let m = 1e9, mv = 1e9, s = 0; for (let i = 0; i < N; i += 3) { const d = (px[i] - x) ** 2 + (pz[i] - z) ** 2; if (d < mv) { mv = d; s = i * PASO; } } m = mv; for (let i = 0; i < rampos.length; i += 3) { const d = (rampos[i][0] - x) ** 2 + (rampos[i][1] - z) ** 2; if (d < m) m = d; } return { d: Math.sqrt(m), via: Math.sqrt(mv), s }; };
  const cerca = (x, z) => cercaInfo(x, z).d, bx = T.x0 - OX, bz = -(T.y0 - OY), aX = (T.nx - 1) * T.paso, aZ = (T.ny - 1) * T.paso;
  const detalles = crearDetalles(G, { via, punto, suelo, cinta, tira, lienzo, grano, azar, movil, A, LARGO, LAZO, TUNEL, pista: P, libres, std, con, conOsc, def, ventanas: lug.ventanas, libre: lug.libre, cerca, cercaInfo, ruido, bx, bz, aX, aZ, alturaCruce });
  const horizonte = crearHorizonte(G, { OX, OY, suelo: sueloLejos, azar, cerca, limites: [bx + 45, bx + aX - 45, bz - aZ + 45, bz - 45], especies: detalles.especies, matV: detalles.matV });
  // celdas de 2 m a menos de 6,1 m de cualquier calzada, para que el pasto no salga en otra vía
  const junto = new Set(), C2 = (x, z) => Math.floor(x / 2) * 100003 + Math.floor(z / 2); for (const [x, z] of [...px.map((x, i) => [x, pz[i]]), ...rampos]) for (let a = -6; a <= 6; a += 2) for (let b = -6; b <= 6; b += 2) if (a * a + b * b < 38) junto.add(C2(x + a, z + b));
  const partesT = (a, b) => b < a ? [[a, LARGO], [0, b]] : [[a, b]], altT = { A, punto, suelo, partes: partesT }, enPuente = s => P.tramos.some(([t, a, b]) => t !== 0 && s > a - 3 && s < b + 3);
  const pasto = crearPasto(G, { punto, suelo, altura: (s, lado, d) => alturaTalud(altT, vuelta(s), lado, d), LARGO, azar, ruido, densidad: movil ? .5 : 1, libre: (s, lado, d, x, z) => !enPuente(vuelta(s)) && !detalles.ocupado(s, lado, d, x, z) && !junto.has(C2(x, z)) && Math.abs(suelo(x, z) - punto(s, lado * d, 0).y) < 14 });
  if (CRUCES.length) crearCruces(G, { altura: alturaCruce, std, lienzo, tAsf, materialMarca: detalles.materialMarca, matT, color });
  // meta: se rehace cuando cambia el punto de inicio
  const tMeta = lienzo(1024, 64, (c, w, h) => { for (let i = 0; i < 32; i++) for (let j = 0; j < 2; j++) { c.fillStyle = (i + j) % 2 ? '#111' : '#f5f2e8'; c.fillRect(i * 32, j * 32, 32, 32); } }, false);
  const mMeta = std(0xffffff, { map: tMeta, polygonOffset: true, polygonOffsetFactor: -2 });
  let metaMalla = null;
  function ponMeta(s) {
    if (metaMalla) { G.remove(metaMalla); metaMalla.geometry.dispose(); metaMalla = null; }
    const m = cinta(s, s + 1.4, [[A, .012], [-A, .012]], mMeta, { uv: 1.4, cada: 1.4 });
    const u = m.geometry.attributes.uv;
    for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) / (2 * A), i > 1 ? 1 : 0);
    G.add(m); metaMalla = m; m.updateMatrix(); m.matrixAutoUpdate = false;
  }
  ponMeta(META);

  // --- cielo y neblina
  const cielo = crearCielo(escena);
  escena.fog = new THREE.FogExp2(0xd3a583, .00024);
  const tN = lienzo(128, 128, (g, w, h) => { const q = g.createRadialGradient(64, 64, 4, 64, 64, 62); q.addColorStop(0, 'rgba(255,236,215,.5)'); q.addColorStop(1, 'rgba(255,236,215,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); }, false);
  const mNeb = new THREE.SpriteMaterial({ map: tN, transparent: true, opacity: .5, depthWrite: false, fog: false });
  for (let i = 0; i < 26; i++) { const a = azar() * 6.28, r = 330 + azar() * 900, x = Math.cos(a) * r, z = Math.sin(a) * r, cer = cerca(x, z); if (cer < 190) continue; const m = new THREE.Sprite(mNeb); m.position.set(x, suelo(x, z) + 8, z); m.scale.set(300 + azar() * 260, 55 + azar() * 45, 1); escena.add(m); }
  const hemi = new THREE.HemisphereLight(0xbfd3ea, 0x6a7046, 1.55); escena.add(hemi);
  const luz = new THREE.DirectionalLight(0xffcf9a, 3.4); luz.castShadow = true; luz.shadow.mapSize.setScalar(movil ? 1024 : 2048); const L = 85; Object.assign(luz.shadow.camera, { left: -L, right: L, top: L, bottom: -L, near: 10, far: 520 }); luz.shadow.bias = -.0006; luz.shadow.normalBias = .25; escena.add(luz, luz.target);
  G.traverse(o => { if (o !== G) { o.updateMatrix(); o.matrixAutoUpdate = false; } });
  return { sol: luz, hemi, cielo, holo, holoA, ajusta: (p, f, todo) => { for (const b of lomas) { const d = b.q.boundingSphere.center.distanceTo(p) - b.q.boundingSphere.radius; b.m.geometry = b.g[d > 620 * f ? 2 : d > 240 * f ? 1 : 0]; } detalles.ajusta(p, f, todo); pasto.ajusta(p); }, matas: detalles.matas, pasto, neblina: mNeb, ventanas: lug.ventanas, ciudad: lug.ciudad, horizonte, ponMeta };
}
export const trazo = { x: px, z: pz };
