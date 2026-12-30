// Moto con piloto, y tráfico. Miran hacia -Z.
import * as THREE from 'three';
/** Une todas las piezas en una sola malla con color por vértice: un vehículo = un dibujo. */
export function fundir(g, rugoso = .5) {
  const pos0 = g.position.clone(); g.position.set(0, 0, 0); const rot = g.rotation.clone(); g.rotation.set(0, 0, 0); g.updateMatrixWorld(true); const P = [], N = [], C = [], v = new THREE.Vector3(), nm = new THREE.Matrix3();
  g.traverse(m => { if (!m.isMesh) return; const q = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry, a = q.attributes, c = m.material.color; nm.getNormalMatrix(m.matrixWorld); for (let i = 0; i < a.position.count; i++) { v.fromBufferAttribute(a.position, i).applyMatrix4(m.matrixWorld); P.push(v.x, v.y, v.z); v.fromBufferAttribute(a.normal, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); C.push(c.r, c.g, c.b); } });
  g.rotation.copy(rot); g.position.copy(pos0); const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); b.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); b.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); const r = new THREE.Mesh(b, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rugoso, side: THREE.DoubleSide })); r.castShadow = r.receiveShadow = true; return r;
}
const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .55, ...o });
function kit(g) {
  const pon = (geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); q.rotation.set(rx, ry, rz); q.castShadow = true; g.add(q); return q; };
  return { pon, caja: (w, h, p, m, ...r) => pon(new THREE.BoxGeometry(w, h, p), m, ...r), cil: (r, l, m, ...a) => pon(new THREE.CylinderGeometry(r, r, l, 14), m, ...a),
    tubo: (a, b, r, m) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), q = new THREE.Mesh(new THREE.CapsuleGeometry(r, Math.max(.01, A.distanceTo(B)), 4, 10), m); q.position.copy(A).add(B).multiplyScalar(.5); q.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize()); q.castShadow = true; g.add(q); return q; } };
}
export function crearMoto() {
  const raiz = new THREE.Group(), g = new THREE.Group(), piloto = new THREE.Group(); raiz.add(g); g.add(piloto);
  const neg = mat(0x17181a), goma = mat(0x101011, { roughness: .95 }), roj = mat(0xc8321f, { roughness: .35 }), bla = mat(0xf2eee2, { roughness: .35 }), met = mat(0x9da1a3, { metalness: .8, roughness: .35 });
  const { caja, cil, tubo, pon } = kit(g), ruedas = [];
  for (const z of [-.72, .68]) { const r = new THREE.Group(); r.position.set(0, .33, z); const k = kit(r); k.pon(new THREE.TorusGeometry(.27, .065, 10, 26), goma, 0, 0, 0, 0, Math.PI / 2); k.pon(new THREE.TorusGeometry(.2, .018, 6, 22), met, 0, 0, 0, 0, Math.PI / 2); for (let i = 0; i < 5; i++) k.caja(.02, .4, .025, met, 0, 0, 0, i * Math.PI / 5); k.cil(.05, .16, met, 0, 0, 0, 0, 0, Math.PI / 2); g.add(r); ruedas.push(r); }
  for (const x of [-.1, .1]) { tubo([x, .33, -.72], [x, .98, -.45], .028, met); tubo([x, .36, .68], [x * .9, .48, .08], .028, neg); }
  caja(.24, .34, .42, neg, 0, .48, -.02); cil(.12, .26, met, 0, .55, -.12, 0, 0, Math.PI / 2); caja(.13, .05, .46, roj, 0, .74, -.76, -.12);
  tubo([0, .78, -.34], [0, .86, .02], .145, roj); caja(.3, .2, .24, roj, 0, .82, -.36, .3); caja(.31, .06, .25, bla, 0, .8, -.37, .3); caja(.22, .09, .7, neg, 0, .86, .36, -.05); caja(.18, .1, .34, bla, 0, .84, .72, -.22);
  caja(.2, .22, .06, bla, 0, .98, -.6, -.35); pon(new THREE.CircleGeometry(.07, 16), new THREE.MeshBasicMaterial({ color: 0xfff1c9 }), 0, .99, -.64, 0, Math.PI, 0); const freno = caja(.13, .05, .03, new THREE.MeshBasicMaterial({ color: 0xa3160c }), 0, .9, .9); caja(.17, .12, .01, mat(0xf0c62e), 0, .73, .9, -.3);
  tubo([-.36, 1.06, -.36], [.36, 1.06, -.36], .017, neg); tubo([.15, .42, .1], [.17, .62, .74], .05, met);
  { const k = kit(piloto), jean = mat(0x2c3e57, { roughness: .9 }), cha = mat(0x20242a, { roughness: .75 }), am = mat(0xffc928, { roughness: .6 });
    for (const x of [-1, 1]) { k.tubo([x * .12, .95, .34], [x * .21, .8, -.1], .085, jean); k.tubo([x * .21, .8, -.1], [x * .18, .42, .14], .065, jean); k.caja(.09, .1, .26, neg, x * .19, .36, .1); k.tubo([x * .2, 1.42, .06], [x * .33, 1.2, -.12], .058, cha); k.tubo([x * .33, 1.2, -.12], [x * .3, 1.08, -.34], .05, cha); k.pon(new THREE.SphereGeometry(.055, 10, 8), neg, x * .3, 1.07, -.36); }
    k.tubo([0, 1, .32], [0, 1.4, .08], .165, cha); k.tubo([-.14, 1.41, .06], [.14, 1.41, .06], .09, cha); k.caja(.24, .32, .05, am, 0, 1.24, .335, -.5);
    const c = new THREE.Group(); c.position.set(0, 1.66, -.03); piloto.add(c); const q = kit(c); q.pon(new THREE.SphereGeometry(.15, 20, 14), bla, 0, 0, 0).scale.set(.92, 1, 1.12); q.pon(new THREE.SphereGeometry(.137, 16, 12, Math.PI * 1.15, Math.PI * .7, Math.PI * .34, Math.PI * .3), mat(0x0d1116, { roughness: .12, metalness: .4 }), 0, .01, -.045); q.caja(.05, .02, .3, roj, 0, .145, 0); }
  // tablero para la vista de casco
  const tab = caja(.16, .1, .02, mat(0x0a0c0d), 0, 1.1, -.46, -.7);
  return { raiz, g, piloto, ruedas, freno, tab };
}
const llantas = (k, xs, zs, r, m) => { for (const x of xs) for (const z of zs) k.cil(r, .3, m, x, r, z, 0, 0, Math.PI / 2); };
export function crearVehiculo(tipo, color) {
  const g = new THREE.Group(), k = kit(g), neg = mat(0x141516, { roughness: .9 }), vid = mat(0x1c2a33, { roughness: .15, metalness: .5 }), c = mat(color, { roughness: .4 }), roja = new THREE.MeshBasicMaterial({ color: 0xc4200f }), gris = mat(0x86898b, { metalness: .5 });
  if (tipo === 'mula') { // tractomula; el origen queda en el centro
    k.caja(2.5, 2.7, 11.6, mat(0xe7e2d3, { roughness: .7 }), 0, 2.75, 2.2); for (let i = 0; i < 11; i++) for (const x of [-1.27, 1.27]) k.caja(.05, 2.6, .07, gris, x, 2.75, -3 + i * 1.04); for (const x of [-.62, .62]) { k.caja(.05, 2.5, .05, gris, x, 2.7, 8.03); } k.caja(.03, 2.6, .05, gris, 0, 2.7, 8.03); k.caja(2.5, .2, .1, roja, 0, 1.2, 8.03); k.caja(2.5, .3, .1, mat(0xf0c62e), 0, .92, 8.02);
    k.caja(2.4, 2.1, 2, c, 0, 2.1, -5.1); k.caja(2.2, 1.2, 1.7, c, 0, 1.45, -6.8); k.caja(2.2, .8, .06, vid, 0, 2.55, -6.12, -.12); k.caja(2.3, .35, 1.4, c, 0, 3.3, -4.9, .2); k.caja(1.1, .32, 5.5, neg, 0, .95, -3.4); for (const x of [-1.1, 1.1]) k.cil(.1, 2.6, gris, x, 2.7, -3.9); llantas(k, [-1.05, 1.05], [-6.8, -3.6, -2.4, 5, 6.2, 7.3], .52, neg); return { g: fundir(g), l: 16.4, w: 2.6 };
  }
  if (tipo === 'bus') { k.caja(2.45, 2.7, 10, mat(0xf0ece0), 0, 1.95, 0); k.caja(2.49, .6, 10.04, c, 0, 1.05, 0); k.caja(2.5, .85, 8.6, vid, 0, 2.45, .2); k.caja(2.2, 1.1, .06, vid, 0, 2.35, -5.02); k.caja(2, .8, .06, vid, 0, 2.5, 5.02); for (const x of [-1, 1]) k.caja(.2, .5, .06, roja, x, 1.25, 5.04); llantas(k, [-1.05, 1.05], [-3.3, 3.1], .48, neg); return { g: fundir(g), l: 10.2, w: 2.5 }; }
  k.caja(1.72, .62, 4, c, 0, .68, 0); { const t = k.caja(1.5, .55, 2.1, vid, 0, 1.22, .25); t.scale.x = .97; k.caja(1.42, .06, 1.7, c, 0, 1.51, .28); for (const z of [-.72, 1.22]) k.caja(1.46, .56, .09, c, 0, 1.22, z, z < 0 ? .5 : -.4); } for (const x of [-.68, .68]) { k.caja(.28, .16, .05, roja, x, .82, 2.01); k.caja(.28, .15, .05, mat(0xfff4d8, { emissive: 0x665533 }), x, .74, -2.01); } k.caja(.45, .13, .03, mat(0xf0c62e), 0, .62, 2.03); llantas(k, [-.74, .74], [-1.25, 1.25], .32, neg); return { g: fundir(g), l: 4.1, w: 1.8 };
}
