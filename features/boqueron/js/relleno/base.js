// Taller de los vehículos de relleno: junta piezas en dos mallas (brillo y mate) y arma la versión cercana y la lejana.
import * as THREE from 'three';
import { suaviza } from '../suave.js';

// Dos materiales para todo el tráfico: el color va por vértice.
export const BRILLO = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .28, metalness: .15 });
export const MATE = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, metalness: 0 });
export const TONO = { goma: 0x121314, negro: 0x1b1d1f, plastico: 0x2b2e31, vidrio: 0x10171c, cromo: 0xc9ced2, acero: 0x84898d, rin: 0xaab0b4, faro: 0xeaf1f4, ambar: 0xe08a1a, roja: 0xb0150d, placa: 0xf0c21a, blanco: 0xeeebe2, gris: 0x6f7478 };

const v = new THREE.Vector3(), nm = new THREE.Matrix3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), col = new THREE.Color();
const MUDA = new THREE.Matrix4();

/** Acumula piezas. Todas las funciones reciben color y, al final, { mate: true } para lo que no brilla. */
export function taller() {
  const b = { brillo: { p: [], n: [], c: [] }, mate: { p: [], n: [], c: [] } };
  const T = {
    /** Agrega una geometría con una matriz ya hecha. */
    con(geo, color, matriz = MUDA, { mate = false } = {}) {
      const s = b[mate ? 'mate' : 'brillo'], q = geo.index ? geo.toNonIndexed() : geo, a = q.attributes; col.set(color); nm.getNormalMatrix(matriz);
      for (let i = 0; i < a.position.count; i++) { v.fromBufferAttribute(a.position, i).applyMatrix4(matriz); s.p.push(v.x, v.y, v.z); v.fromBufferAttribute(a.normal, i).applyMatrix3(nm).normalize(); s.n.push(v.x, v.y, v.z); s.c.push(col.r, col.g, col.b); }
      return T;
    },
    pon(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, o = {}) { const e = o.escala || 1; return T.con(geo, color, M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), Array.isArray(e) ? S.set(...e) : S.setScalar(e)), o); },
    caja: (w, h, l, color, x, y, z, rx = 0, ry = 0, rz = 0, o = {}) => T.pon(new THREE.BoxGeometry(w, h, l), color, x, y, z, rx, ry, rz, o),
    /** Caja con cantos redondeados de radio r. */
    bloque: (w, h, l, r, color, x, y, z, rx = 0, ry = 0, rz = 0, o = {}) => T.pon(redonda(w, h, l, r, o.seg || 3), color, x, y, z, rx, ry, rz, o),
    /** Cilindro con el eje en X si acostado, si no en Y. */
    cil: (r, l, color, x, y, z, o = {}) => T.pon(new THREE.CylinderGeometry(o.r2 ?? r, r, l, o.seg || 20), color, x, y, z, o.rx || 0, 0, o.acostado ? Math.PI / 2 : o.rz || 0, o),
    /** Tubo entre dos puntos. */
    tubo(a, c, r, color, o = {}) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...c), d = B.clone().sub(A), l = d.length(); return T.con(new THREE.CylinderGeometry(r, r, l, o.seg || 8), color, new THREE.Matrix4().compose(A.add(B).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1)), o); },
    /** Jaula de suave.js: colores = { etiqueta: color } y mates = lista de etiquetas sin brillo. */
    suave(jaula, colores, { niveles = 2, mates = [], angulo } = {}) { const g = suaviza(jaula, niveles, angulo); for (const k in g) T.con(g[k], colores[k] ?? 0xff00ff, MUDA, { mate: mates.includes(k) }); return T; },
    /** Rueda completa con el centro en (x, y=r, z). lado: 1 derecha, -1 izquierda (hacia dónde mira el rin). doble: ruedas gemelas. */
    rueda(x, z, r, ancho, lado, { rin = TONO.rin, radio = .62, huecos = 8, seg = 28, doble = false, y = r } = {}) {
      const giro = lado * Math.PI / 2, perfil = [[r * radio, -ancho / 2], [r * .93, -ancho / 2], [r, -ancho * .36], [r, ancho * .36], [r * .93, ancho / 2], [r * radio, ancho / 2]].map(q => new THREE.Vector2(...q));
      for (const dx of doble ? [0, -ancho * 1.12 * lado] : [0]) T.pon(new THREE.LatheGeometry(perfil, seg), TONO.goma, x + dx, y, z, 0, 0, -giro, { mate: true });
      const cara = [[0, ancho * .34], [r * .13, ancho * .34], [r * .2, ancho * .22], [r * radio * .86, ancho * .16], [r * radio, ancho * .46]].map(q => new THREE.Vector2(...q)); T.pon(new THREE.LatheGeometry(cara, seg), rin, x, y, z, 0, 0, -giro);
      for (let i = 0; i < huecos; i++) { const a = i / huecos * Math.PI * 2, q = r * radio * .6; T.pon(new THREE.CylinderGeometry(r * .075, r * .075, .01, 8), TONO.negro, x + lado * ancho * .2, y + Math.sin(a) * q, z + Math.cos(a) * q, 0, 0, Math.PI / 2, { mate: true }); }
      return T;
    },
    /** Dos geometrías listas para armar(). */
    fin() { const o = {}; for (const k in b) if (b[k].p.length) { const g = o[k] = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b[k].p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b[k].n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(b[k].c, 3)); g.computeBoundingSphere(); } return o; }
  };
  return T;
}

export function redonda(w, h, l, r, seg = 3) {
  r = Math.min(r, w / 2, h / 2, l / 2) - 1e-4; const n = seg * 2 + 1, g = new THREE.BoxGeometry(1, 1, 1, n, n, n), p = g.attributes.position, N = g.attributes.normal, d = new THREE.Vector3(), m = [w / 2 - r, h / 2 - r, l / 2 - r];
  for (let i = 0; i < p.count; i++) { const q = [p.getX(i), p.getY(i), p.getZ(i)], c = q.map((a, k) => Math.sign(a) * m[k]); d.set(...q.map(a => { const u = Math.round((Math.abs(a) * 2 * n - 1) / 2) / seg; return Math.sign(a) * Math.tan(Math.min(1, u) * Math.PI / 4); })).normalize(); N.setXYZ(i, d.x, d.y, d.z); p.setXYZ(i, c[0] + d.x * r, c[1] + d.y * r, c[2] + d.z * r); }
  return g;
}

const cache = new Map();
/**
 * Arma un vehículo. clave identifica el modelo y el color: las geometrías se construyen una vez y se comparten.
 * cerca(T) y lejos(T) llenan un taller. Devuelve { g, l, w, lejos(bool) } para juego.js: mira a -Z, origen al centro y a ras de piso.
 */
export function armar({ clave, l, w, cerca, lejos }) {
  if (!cache.has(clave)) { const a = taller(), b = taller(); cerca(a); lejos(b); cache.set(clave, [a.fin(), b.fin()]); }
  const g = new THREE.Group(), [A, B] = cache.get(clave).map(q => { const s = new THREE.Group(); for (const k in q) { const m = new THREE.Mesh(q[k], k === 'mate' ? MATE : BRILLO); m.castShadow = m.receiveShadow = true; s.add(m); } g.add(s); return s; });
  const cambia = si => { A.visible = !si; B.visible = si; }; cambia(false); return { g, l, w, lejos: cambia };
}
