// Terreno, vía, viaducto, túnel, vegetación y cielo.
import * as THREE from 'three';
import { PISTA as P } from '../datos/pista.js';
import { crearLugares } from './lugares.js';
import { crearCielo } from './luces.js';
import { SENALES } from '../tramos/index.js';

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
const T = P.terreno, TD = lee(T.d), F = P.lejos, FD = lee(F.d);
export function suelo(x, z) {
  const u = clamp((x + OX - T.x0) / T.paso, 0, T.nx - 1.001), v = clamp((-z + OY - T.y0) / T.paso, 0, T.ny - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * T.nx + i;
  return mix(mix(TD[k], TD[k + 1], a), mix(TD[k + T.nx], TD[k + T.nx + 1], a), b) / 20;
}
const ruido = (x, z) => Math.sin(x * .021 + Math.sin(z * .017) * 2) * .5 + Math.sin(z * .043 + Math.sin(x * .037) * 1.7) * .3 + Math.sin((x + z) * .11) * .2;

function lienzo(w, h, f, rep = true) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; }
const grano = (g, w, h, base, amp, n) => { g.fillStyle = `rgb(${base})`; g.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { const q = (azar() - .5) * amp; g.fillStyle = q > 0 ? `rgba(255,255,255,${q})` : `rgba(0,0,0,${-q})`; const r = 1 + azar() * 2; g.fillRect(azar() * w, azar() * h, r, r); } };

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
  const G = new THREE.Group(); escena.add(G);
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .92, side: THREE.DoubleSide, ...o });

  // --- terreno cercano, con huecos en las bocas del túnel
  const tPasto = lienzo(256, 256, (g, w, h) => grano(g, w, h, '214,214,206', .5, 9000));
  const matT = std(0xffffff, { vertexColors: true, map: tPasto, roughness: 1, side: THREE.FrontSide });
  const color = (x, y, z, pend, c) => { const r = ruido(x, z); if (pend > 1.15) c.setRGB(.33 + r * .05, .2 + r * .03, .1); else { c.setRGB(.13 + r * .05, .235 + r * .055, .05 + r * .01); if (r > .35) c.lerp(new THREE.Color(.27, .3, .07), .5); c.lerp(new THREE.Color(.3, .2, .1), clamp((pend - .75) * 1.6, 0, .7)); } };
  {
    const pos = [], col = [], uv = [], idx = [], c = new THREE.Color(), h = (i, j) => TD[clamp(j, 0, T.ny - 1) * T.nx + clamp(i, 0, T.nx - 1)] / 20;
    for (let j = 0; j < T.ny; j++) for (let i = 0; i < T.nx; i++) { const x = T.x0 + i * T.paso - OX, z = -(T.y0 + j * T.paso - OY), y = h(i, j); pos.push(x, y, z); uv.push(x / 9, z / 9); color(x, y, z, Math.hypot(h(i + 1, j) - h(i - 1, j), h(i, j + 1) - h(i, j - 1)) / (2 * T.paso), c); col.push(c.r, c.g, c.b); }
    const bocas = []; for (const [a, b] of [[TUNEL[0] - 9, TUNEL[0] + 12], [TUNEL[1] - 12, TUNEL[1] + 9]]) for (let s = a; s <= b; s += 1.5) { const v = via(s); bocas.push([v.x, v.y, v.z]); }
    const hueco = (...ks) => { let x = 0, z = 0, y = -1e9; for (const k of ks) { x += pos[k * 3] / 3; z += pos[k * 3 + 2] / 3; y = Math.max(y, pos[k * 3 + 1]); } return bocas.some(b => Math.hypot(b[0] - x, b[2] - z) < 7 && y > b[1] + .3); };
    for (let j = 0; j < T.ny - 1; j++) for (let i = 0; i < T.nx - 1; i++) { const k = j * T.nx + i, l = k + T.nx; if (!hueco(k, k + 1, l)) idx.push(k, k + 1, l); if (!hueco(k + 1, l + 1, l)) idx.push(k + 1, l + 1, l); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const baldosas = new Map(), LB = 50; for (let i = 0; i < idx.length; i += 3) { const q = idx[i], k = (q % T.nx / LB | 0) + ',' + (q / T.nx / LB | 0); (baldosas.get(k) || baldosas.set(k, []).get(k)).push(idx[i], idx[i + 1], idx[i + 2]); }
    for (const ix of baldosas.values()) { const mapa = new Map(), id2 = [], q = new THREE.BufferGeometry(), A = { position: [3, []], normal: [3, []], color: [3, []], uv: [2, []] }; for (const v of ix) { let w = mapa.get(v); if (w === undefined) { w = mapa.size; mapa.set(v, w); for (const k in A) for (let c = 0; c < A[k][0]; c++) A[k][1].push(g.attributes[k].array[v * A[k][0] + c]); } id2.push(w); } for (const k in A) q.setAttribute(k, new THREE.Float32BufferAttribute(A[k][1], A[k][0])); q.setIndex(id2); const m = new THREE.Mesh(q, matT); m.receiveShadow = true; G.add(m); }
  }
  // --- montañas lejanas
  {
    const pos = [], col = [], idx = [], c = new THREE.Color(), dentro = (x, z) => { const X = x + OX, Y = -z + OY; return X > T.x0 + 45 && X < T.x0 + (T.nx - 1) * T.paso - 45 && Y > T.y0 + 45 && Y < T.y0 + (T.ny - 1) * T.paso - 45; };
    for (let j = 0; j < F.ny; j++) for (let i = 0; i < F.nx; i++) { const x = F.x0 + i * F.paso - OX, z = -(F.y0 + j * F.paso - OY); pos.push(x, FD[j * F.nx + i] - (dentro(x, z) ? 45 : 3), z); color(x, 0, z, .2, c); c.multiplyScalar(.8); col.push(c.r, c.g, c.b); }
    for (let j = 0; j < F.ny - 1; j++) for (let i = 0; i < F.nx - 1; i++) { const k = j * F.nx + i, l = k + F.nx; idx.push(k, k + 1, l, k + 1, l + 1, l); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); G.add(new THREE.Mesh(g, std(0xffffff, { vertexColors: true, roughness: 1, side: THREE.FrontSide })));
  }

  // --- calzada: dos carriles en el mismo sentido
  const A = 4.7, tAsf = lienzo(512, 512, (g, w, h) => {
    grano(g, w, h, '74,74,76', .3, 26000); const X = d => (d + A) / (2 * A) * w;
    for (const d of [-2.8, -1, 1, 2.8]) { const q = g.createLinearGradient(X(d - .5), 0, X(d + .5), 0); q.addColorStop(0, 'rgba(20,20,22,0)'); q.addColorStop(.5, 'rgba(20,20,22,.3)'); q.addColorStop(1, 'rgba(20,20,22,0)'); g.fillStyle = q; g.fillRect(X(d - .5), 0, X(d + .5) - X(d - .5), h); }
    g.fillStyle = '#e9e6da'; g.fillRect(X(-3.75), 0, 8, h); g.fillRect(X(0) - 4, 0, 8, h * .4); g.fillStyle = '#e0ab25'; g.fillRect(X(3.65), 0, 8, h);
  });
  tAsf.repeat.set(1 / (2 * A), 1); const mAsf = std(0xffffff, { map: tAsf, roughness: .85 }), nV = Math.round(LARGO / 156), vias = []; for (let i = 0; i < nV; i++) vias.push(cinta(LARGO * i / nV, LARGO * (i + 1) / nV, [[A, 0], [-A, 0]], mAsf, { cada: 2, uv: 12 }));
  // u va de izquierda (amarilla) a derecha (blanca)
  for (const v of vias) { const u = v.geometry.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, 2 * A - u.getX(i)); G.add(v); }

  const tCon = lienzo(256, 256, (g, w, h) => { grano(g, w, h, '196,190,178', .28, 6000); for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(60,55,45,${azar() * .1})`; g.fillRect(azar() * w, 0, 3 + azar() * 10, h); } }); tCon.repeat.set(.25, 1);
  const con = std(0xffffff, { map: tCon }), conOsc = std(0xaaa59a, { map: tCon });
  const muroI = [[A, 0], [A, .28], [A + .16, .9], [A + .4, .9], [A + .4, -.3]], muroD = muroI.map(p => [-p[0], p[1]]).reverse();
  // trozos de [a,b] que no quedan en un cruce, para un lado (+1 izquierda, -1 derecha)
  const libres = (a, b, lado) => { let l = [[a, b]]; for (const [p, q, w] of [...P.aberturas, ...P.abAccesos]) if (w === lado) l = l.flatMap(([c, d]) => q <= c || p >= d ? [[c, d]] : [[c, p], [q, d]].filter(z => z[1] - z[0] > 1)); return l; };
  const def = std(0xb9bdbd, { metalness: .55, roughness: .45 }), gPoste = new THREE.BoxGeometry(.12, 1, .12), M0 = new THREE.Matrix4(), w0 = new THREE.Vector3();
  for (const [t, a0, b0] of P.tramos) {
    const a = a0 - (a0 > 0 ? 2 : 0), b = b0 + (b0 < LARGO - 3 ? 2 : 0);
    if (t === 1) {
      tira(G, a, b, muroI, con, { sombra: true }); tira(G, a, b, muroD, con, { sombra: true });
      tira(G, a, b, [[-A - .4, -.3], [-A - .4, -.6], [-2.7, -.85], [-2.3, -2.3], [2.3, -2.3], [2.7, -.85], [A + .4, -.6], [A + .4, -.3]], conOsc, { sombra: true });
      const largo = b0 - a0, n = Math.max(1, Math.round(largo / 33));       // pilas
      for (let i = 0; i < n; i++) { const s = a0 + largo * (i + .5) / n, v = via(s), y0 = suelo(v.x, v.z) - 3, y1 = v.y - 3.2, h = y1 - y0; if (h < 2.5) continue; const m = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.2, h, 18), con); m.position.set(v.x, y0 + h / 2, v.z); const c = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.1, 5.4), con); c.position.set(v.x, v.y - 2.8, v.z); c.rotation.y = v.r; for (const q of [m, c]) { q.castShadow = q.receiveShadow = true; G.add(q); } }
    } else if (t === 0) for (const q of [1, -1]) for (const [c, d] of libres(a, b, q)) {   // berma, cuneta y defensa metálica
      tira(G, c, d, q > 0 ? [[A + 1.6, -.25], [A, -.01]] : [[-A, -.01], [-A - 1.6, -.25]], conOsc);
      tira(G, c, d, [[q * (A + .25), .42], [q * (A + .18), .52], [q * (A + .27), .6], [q * (A + .18), .7], [q * (A + .25), .8]], def, { sombra: true });
      const nT = Math.max(1, Math.round((d - c) / 160)); for (let k = 0; k < nT; k++) { const e = mix(c, d, k / nT), n = Math.max(1, Math.floor((d - c) / nT / 4)), im = new THREE.InstancedMesh(gPoste, def, n); for (let i = 0; i < n; i++) im.setMatrixAt(i, M0.makeTranslation(punto(e + i * 4 + 1, q * (A + .34), .3, w0))); im.computeBoundingSphere(); G.add(im); }
    }
  }
  // --- ramales que siguen hacia Dosquebradas y Santa Rosa, y glorieta
  const mRam = std(0xffffff, { map: lienzo(256, 256, (g, w, h) => { grano(g, w, h, '78,78,79', .3, 7000); g.fillStyle = '#d8d5c9'; g.fillRect(14, 0, 5, h); g.fillRect(w - 19, 0, 5, h); g.fillRect(w / 2 - 3, 0, 5, h * .4); }), roughness: .88 });
  const rampos = [];
  // cerca de la pista el ramal toma su altura (con peralte) y queda unos centímetros por debajo
  const bajoPista = (x, z, y, iR) => { let m = 1e9, j = 0; for (let i = 0; i < N; i++) { const d = (px[i] - x) ** 2 + (pz[i] - z) ** 2; if (d < m) { m = d; j = i; } } const v = via(j * PASO), d = -(x - v.x) * Math.sin(v.r) - (z - v.z) * Math.cos(v.r), q = clamp((Math.sqrt(m) - 5.2) / 12, 0, 1); return mix(v.y - clamp(d, -5.2, 5.2) * v.b - .05 - iR * .006, y, q * q * (3 - 2 * q)); };
  P.ramales.forEach((q, iR) => { const X = q.x.map(v => v - OX), Z = q.y.map(v => -(v - OY)), Y = q.z.map(v => v - OZ - .035 - iR * .006), n = X.length, pos = [], uv = [], ix = [], an = 4.4; for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), dx = X[b] - X[a], dz = Z[b] - Z[a], l = Math.hypot(dx, dz); for (let c = 0; c < 7; c++) { const w = 1 - c / 3, x = X[i] + dz / l * an * w, z = Z[i] - dx / l * an * w; pos.push(x, bajoPista(x, z, Y[i], iR), z); uv.push(c / 6, i / 6); if (i && c) { const k = i * 7 + c; ix.push(k - 8, k - 1, k - 7, k - 7, k - 1, k); } } rampos.push([X[i], Z[i]]); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); const m = new THREE.Mesh(g, mRam); m.receiveShadow = true; G.add(m); });
  // --- muros "invisibles": se encienden al acercarse
  const holo = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, f: { value: 1 }, moto: { value: new THREE.Vector3() } }, vertexShader: 'varying vec2 u;varying vec3 p;void main(){u=uv;p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 u;varying vec3 p;uniform float t,f;uniform vec3 moto;void main(){float h=u.x;float d=distance(p,moto);float c=smoothstep(70.,8.,d);float v=abs(h-.5)*2.;float k=fract(u.y*.4-t*.9+v*.42);float fl=step(.5,k)*step(v,.62);float b=smoothstep(.06,.0,h)+smoothstep(.95,1.,h);float a=.015+fl*(.03+.12*c)+b*(.09+.24*c)+.025*c;vec3 col=mix(vec3(.55,.95,1.),vec3(1.,.79,.16),fl);gl_FragColor=vec4(col,a*f);}` }), holoA = holo.clone(); holoA.uniforms.t = holo.uniforms.t; holoA.uniforms.moto = holo.uniforms.moto;
  for (const [a, b, l, ac] of [...P.aberturas, ...P.abAccesos.map(q => [...q, 1])]) { const m = cinta(a, b, [[l * (A + .05), .03], [l * (A + .05), 1.75]], ac ? holoA : holo, { cada: 2, uv: 1 }), u = m.geometry.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, u.getX(i) / 1.72); m.receiveShadow = false; m.renderOrder = 5; G.add(m); }
  // --- túnel
  {
    const [a0, b0] = TUNEL, a = a0 - 6, b = b0 + 6, R = 5.5, arco = [[R, -.3], [R, 3]]; for (let i = 1; i <= 10; i++) { const q = Math.PI * i / 10; arco.push([Math.cos(q) * R, 3 + Math.sin(q) * 3.6]); } arco.push([-R, -.3]);
    const mT = std(0x8d8a82, { map: tCon, emissive: 0x6b4a22, emissiveIntensity: .75 }); G.add(cinta(a, b, arco, mT, { cada: 3, sombra: true }));
    G.add(cinta(a, b, [[R, .1], [A, .1], [A, 0]], con), cinta(a, b, [[-A, 0], [-A, .1], [-R, .1]], con));
    const luz = new THREE.MeshBasicMaterial({ color: 0xffd9a0, side: THREE.DoubleSide }); for (let s = a + 5; s < b - 3; s += 9) for (const d of [-3, 3]) G.add(cinta(s, s + 2, [[d - .16, 5.75], [d + .16, 5.75]], luz, { cada: 2 }));
    for (const s of [a, b]) {                                            // portal
      const f = new THREE.Shape(); f.moveTo(-15, -3); f.lineTo(-15, 7); f.lineTo(-9, 10.6); f.lineTo(9, 10.6); f.lineTo(15, 7); f.lineTo(15, -3); f.closePath();
      const o = new THREE.Path(); o.moveTo(-R, -.3); o.lineTo(-R, 3); for (let i = 9; i >= 0; i--) { const q = Math.PI * i / 10; o.lineTo(Math.cos(q) * R, 3 + Math.sin(q) * 3.6); } o.lineTo(R, -.3); o.closePath(); f.holes.push(o);
      const g = new THREE.ExtrudeGeometry(f, { depth: 1.2, bevelEnabled: false }), v = via(s), m = new THREE.Mesh(g, std(0xc9c3b4, { map: lienzo(64, 64, (g, w, h) => grano(g, w, h, '215,210,198', .16, 500)) })); m.position.set(v.x, v.y, v.z); m.rotation.y = v.r + Math.PI / 2; m.translateZ(-.6); m.castShadow = m.receiveShadow = true; G.add(m);
    }
  }

  const lug = crearLugares(G, { OX, OY, suelo, azar, pista: P });
  // --- vegetación por parcelas, para que solo se dibuje lo visible
  const cerca = (x, z) => { let m = 1e9; for (let i = 0; i < N; i += 3) { const d = (px[i] - x) ** 2 + (pz[i] - z) ** 2; if (d < m) m = d; } for (let i = 0; i < rampos.length; i += 3) { const d = (rampos[i][0] - x) ** 2 + (rampos[i][1] - z) ** 2; if (d < m) m = d; } return Math.sqrt(m); };
  const pinta = (g, r, gg, b, v = .25) => { g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position, c = []; let y0 = 1e9, y1 = -1e9; for (let i = 0; i < n.count; i++) { y0 = Math.min(y0, n.getY(i)); y1 = Math.max(y1, n.getY(i)); } for (let i = 0; i < n.count; i++) { const q = 1 - v + v * 2 * (n.getY(i) - y0) / (y1 - y0 + .01); c.push(r * q, gg * q, b * q); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.deleteAttribute('uv'); return g; };
  const une = gs => { const g = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'color']) { const a = []; for (const q of gs) for (const v of q.attributes[k].array) a.push(v); g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3)); } return g; };
  let fino = 1; const bola = (r, x, y, z, e = .8) => { const g = new THREE.IcosahedronGeometry(r, fino), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), q = 1 + .17 * Math.sin(X * 3.1 / r + y) * Math.cos(Z * 3.7 / r + x) + .1 * Math.sin(Y * 5 / r); p.setXYZ(i, X * q + x, Y * q * e + y, Z * q + z); g.attributes.normal.setXYZ(i, X / r, Y / r, Z / r); } return g; };
  const palo = (r, h) => { const g = new THREE.CylinderGeometry(r * .6, r, h, 5); g.translate(0, h / 2, 0); return g; };
  const hoja = (l, w, inc, giro, y) => { const g = new THREE.PlaneGeometry(w, l, 1, 4), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = p.getY(i) / l + .5; p.setXYZ(i, p.getX(i) * Math.sin(Math.PI * (t * .85 + .12)), t * l * Math.cos(inc) - t * t * l * .35, t * l * Math.sin(inc)); } g.rotateY(giro); g.translate(0, y, 0); g.computeVertexNormals(); return g; };
  const guadua = () => { const gs = []; for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .3 + i * .16, inc = .1 + i * .025, h = 11 + (i % 3) * 2, c = palo(.09, h); c.rotateX(inc); c.rotateY(a); c.translate(Math.sin(a) * r, 0, Math.cos(a) * r); gs.push(pinta(c, .22, .3, .07)); for (const f of [.42, .58, .74, .9]) { const b = bola(1.15 - f * .55, 0, 0, 0, 1.9); b.translate(0, h * f, 0); b.rotateX(inc * 1.25); b.rotateY(a); b.translate(Math.sin(a) * r, 0, Math.cos(a) * r); gs.push(pinta(b, .2, .33, .07, .35)); } } return une(gs); };
  // cada especie tiene versión cercana y lejana; "ver" es la distancia máxima de dibujo
  const arbol = () => une([pinta(palo(.28, 4.5), .22, .16, .1), pinta(bola(2.7, 0, 5.8, 0), .085, .19, .045, .4), ...(fino ? [pinta(bola(1.9, 1.7, 4.8, .5), .1, .21, .05, .4), pinta(bola(1.7, -1.3, 5, -1), .08, .18, .045, .4)] : [])]);
  const platano = () => une([pinta(palo(.16, 2.4), .3, .3, .12), ...[0, 1, 2, 3, 4, 5, 6].map(i => pinta(hoja(3, .8, .5 + (i % 3) * .25, i * .9, 2.2), .2, .37, .07, .3))]);
  const cafe = () => pinta(bola(.95, 0, .75, 0, .95), .075, .17, .04, .4);
  const dos = f => { fino = 1; const a = f(); fino = 0; const b = f(); fino = 1; return [a, b]; };
  const clases = [
    { g: dos(arbol), n: 6800, min: 14, e: [.7, 1.5], cerca: 170, ver: 1500 },
    { g: dos(guadua), n: 850, min: 14, e: [.8, 1.25], cerca: 150, ver: 1100 },
    { g: [platano()], n: 3000, min: 9.5, e: [.8, 1.3], ver: 420 },
    { g: dos(cafe), n: 17000, min: 8.5, e: [.7, 1.2], cafe: true, cerca: 90, ver: 330 }
  ], parcelas = [];
  const TT = 150, bx = T.x0 - OX, bz = -(T.y0 - OY), aX = (T.nx - 1) * T.paso, aZ = (T.ny - 1) * T.paso, matV = std(0xffffff, { vertexColors: true, roughness: 1 }), M = new THREE.Matrix4(), q4 = new THREE.Quaternion(), eY = new THREE.Vector3(0, 1, 0), es = new THREE.Vector3(), po = new THREE.Vector3(), tono = new THREE.Color();
  const hel = via((LAZO[0] + LAZO[1]) / 2);
  for (const c of clases) {
    const cel = new Map(), n = movil ? c.n * .5 : c.n;
    for (let i = 0; i < n; i++) {
      let x, z; if (azar() < .72) { const s = azar() * LARGO, d = (c.min + azar() ** 1.6 * 130) * (azar() < .5 ? 1 : -1); punto(s, d, 0, po); x = po.x; z = po.z; } else { x = bx + azar() * aX; z = bz - azar() * aZ; }
      if (c.cafe) { x = Math.round(x / 2.6) * 2.6 + azar() * .4; if (ruido(x, z) < -.12) continue; }
      if (cerca(x, z) < c.min || !lug.libre(x, z, c.cafe ? 1.5 : 3.5) || Math.hypot(x, z) < 63 && !c.cafe && azar() < .75) continue;
      const y = suelo(x, z), k = Math.floor((x - bx) / TT) + ',' + Math.floor((bz - z) / TT); (cel.get(k) || cel.set(k, []).get(k)).push([x, y, z]);
    }
    for (const l of cel.values()) { const im = new THREE.InstancedMesh(c.g[0], matV, l.length); l.forEach(([x, y, z], i) => { const e = mix(...c.e, azar()); im.setMatrixAt(i, M.compose(po.set(x, y - .25, z), q4.setFromAxisAngle(eY, azar() * 6.28), es.set(e, e * mix(.85, 1.2, azar()), e))); const w = mix(.75, 1.25, azar()); im.setColorAt(i, tono.setRGB(w * mix(.9, 1.25, azar()), w, w * .9)); }); im.castShadow = !c.cafe; im.receiveShadow = true; im.computeBoundingSphere(); G.add(im); parcelas.push({ im, c, o: im.boundingSphere.center }); }
  }

  // --- señales
  const senal = (s, d, w, h, dib, alto = 2.2) => { const g = new THREE.Group(), v = via(s); punto(s, d, 0, po); g.position.copy(po); g.rotation.y = v.r + Math.PI / 2 + Math.PI; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: lienzo(512, Math.round(512 * h / w), dib, false), side: THREE.DoubleSide, roughness: .6 })); m.position.y = alto + h / 2; m.castShadow = true; g.add(m); for (const x of w > 2 ? [-w * .35, w * .35] : [0]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, alto + h, 6), std(0x8c8f8f)); p.position.set(x, (alto + h) / 2 - .4, -.07); g.add(p); } G.add(g); };
  const verde = (...ls) => (c, w, h) => { c.fillStyle = '#0b6b3f'; c.fillRect(0, 0, w, h); c.strokeStyle = '#fbfaf3'; c.lineWidth = 9; c.strokeRect(12, 12, w - 24, h - 24); c.fillStyle = '#fbfaf3'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${h / ls.length * .62 | 0}px "Barlow Condensed",sans-serif`; ls.forEach((l, i) => c.fillText(l, w / 2, h * (i + .5) / ls.length + 4, w - 50)); };
  const chev = (c, w, h) => { c.fillStyle = '#ffc928'; c.fillRect(0, 0, w, h); c.strokeStyle = '#141414'; c.lineWidth = 96; c.beginPath(); c.moveTo(w * .28, h * .12); c.lineTo(w * .7, h * .5); c.lineTo(w * .28, h * .88); c.stroke(); };
  const chevI = (c, w, h) => { c.translate(w, 0); c.scale(-1, 1); chev(c, w, h); };
  for (const q of SENALES) senal(q.s, q.lado * (q.d || 6.9), q.ancho || 5, q.alto || 2.2, verde(...q.texto));
  for (let s = 0; s < LARGO; s += 24) { const k = via(s + 12).k; if (Math.abs(k) < .014 || s > TUNEL[0] - 30 && s < LAZO[1] || P.aberturas.some(q => s > q[0] - 5 && s < q[1] + 5) || P.tramos.some(t => t[0] === 1 && s > t[1] - 3 && s < t[2] + 3)) continue; const l = k > 0 ? -1 : 1; senal(s, l * (A + 1.1), .9, 1.1, k > 0 ? chevI : chev, .9); }
  for (let s = LAZO[0] + 24; s < LAZO[1] - 10; s += 26) senal(s, A + .75, .9, 1.1, chev, .9);
  // meta
  { const v = via(META), t = lienzo(1024, 64, (c, w, h) => { for (let i = 0; i < 32; i++) for (let j = 0; j < 2; j++) { c.fillStyle = (i + j) % 2 ? '#111' : '#f5f2e8'; c.fillRect(i * 32, j * 32, 32, 32); } }, false); const m = cinta(META, META + 1.4, [[A, .012], [-A, .012]], std(0xffffff, { map: t, polygonOffset: true, polygonOffsetFactor: -2 }), { uv: 1.4, cada: 1.4 }); const u = m.geometry.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) / (2 * A), i > 1 ? 1 : 0); G.add(m); }

  // --- cielo y neblina
  const cielo = crearCielo(escena);
  escena.fog = new THREE.FogExp2(0xd3a583, .00042);
  const tN = lienzo(128, 128, (g, w, h) => { const q = g.createRadialGradient(64, 64, 4, 64, 64, 62); q.addColorStop(0, 'rgba(255,236,215,.5)'); q.addColorStop(1, 'rgba(255,236,215,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); }, false);
  const mNeb = new THREE.SpriteMaterial({ map: tN, transparent: true, opacity: .5, depthWrite: false, fog: false });
  for (let i = 0; i < 26; i++) { const a = azar() * 6.28, r = 330 + azar() * 900, x = Math.cos(a) * r, z = Math.sin(a) * r, cer = cerca(x, z); if (cer < 190) continue; const m = new THREE.Sprite(mNeb); m.position.set(x, suelo(x, z) + 8, z); m.scale.set(300 + azar() * 260, 55 + azar() * 45, 1); escena.add(m); }
  const hemi = new THREE.HemisphereLight(0xbfd3ea, 0x6a7046, 1.55); escena.add(hemi);
  const luz = new THREE.DirectionalLight(0xffcf9a, 3.4); luz.castShadow = true; luz.shadow.mapSize.setScalar(movil ? 1024 : 2048); const L = 85; Object.assign(luz.shadow.camera, { left: -L, right: L, top: L, bottom: -L, near: 10, far: 520 }); luz.shadow.bias = -.0006; luz.shadow.normalBias = .25; escena.add(luz, luz.target);
  // decide qué parcelas se dibujan y con cuánto detalle
  const ajusta = (p, f = 1, todo = false) => { for (const q of parcelas) { const d = Math.hypot(q.o.x - p.x, q.o.y - p.y, q.o.z - p.z) - 95; q.im.visible = d < q.c.ver * f * (todo ? 1.6 : 1); q.im.geometry = q.c.g[q.c.g.length > 1 && d > q.c.cerca * f ? 1 : 0]; q.im.castShadow = !q.c.cafe && d < 110; } };
  G.traverse(o => { if (o !== G) { o.updateMatrix(); o.matrixAutoUpdate = false; } });
  return { sol: luz, hemi, cielo, holo, holoA, ajusta, neblina: mNeb, ventanas: lug.ventanas, ciudad: lug.ciudad };
}
export const trazo = { x: px, z: pz };
