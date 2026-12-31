// Carrocería del Kitsune GT: una sola jaula de subdivisión. Pintura, vidrios y negros salen de la misma superficie, sin costuras.
// Mira a -Z, X+ es la derecha del conductor, origen a ras de piso, metros.
import * as THREE from 'three';
import { suaviza, jaula } from './suave.js';

export const EJE_D = -1.32, EJE_T = 1.24, R_RUEDA = .335, R_PASO = .395, VIA_D = .775, VIA_T = .79;
const mezcla = (a, b, t) => a + (b - a) * t;
/** Curva suave por claves [z, valor]. */
export function curva(k) {
  return z => {
    const n = k.length; if (z <= k[0][0]) return k[0][1]; if (z >= k[n - 1][0]) return k[n - 1][1]; let i = 0; while (z > k[i + 1][0]) i++;
    const m = j => j <= 0 ? (k[1][1] - k[0][1]) / (k[1][0] - k[0][0]) : j >= n - 1 ? (k[n - 1][1] - k[n - 2][1]) / (k[n - 1][0] - k[n - 2][0]) : (k[j + 1][1] - k[j - 1][1]) / (k[j + 1][0] - k[j - 1][0]);
    const h = k[i + 1][0] - k[i][0], t = (z - k[i][0]) / h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * k[i][1] + (t3 - 2 * t2 + t) * h * m(i) + (-2 * t3 + 3 * t2) * k[i + 1][1] + (t3 - t2) * h * m(i + 1);
  };
}
// semiancho en el hombro, altura del hombro, altura del centro de la tapa (capó, techo, baúl)
export const ancho = curva([[-2.2, .66], [-2.08, .79], [-1.8, .885], [-1.32, .925], [-.8, .885], [-.2, .872], [.5, .895], [1.24, .952], [1.7, .925], [2.05, .86], [2.2, .79]]);
export const hombro = curva([[-2.2, .55], [-2.08, .625], [-1.8, .705], [-1.32, .785], [-.8, .775], [0, .785], [.6, .82], [1.24, .87], [1.75, .85], [2.05, .82], [2.2, .78]]);
export const tapa = curva([[-2.2, .6], [-2.08, .665], [-1.8, .735], [-1.32, .81], [-.86, .875], [-.7, .9]]);
export const baul = curva([[1.5, .965], [1.75, .93], [2.05, .925], [2.2, .935]]);
const techo = curva([[-.7, .9], [.02, 1.205], [.3, 1.24], [.62, 1.215], [1.5, .965]]);
const riel = curva([[-.7, .72], [.02, .565], [.3, .575], [.62, .56], [1.5, .66]]);   // semiancho del techo
const bajo = z => .135 + .05 * Math.max(0, (-z - 1.7) / .5) + .09 * Math.max(0, (z - 1.6) / .6);

export const Z = [-2.2, -2.08, -1.86, EJE_D - R_PASO - .02, EJE_D - R_PASO + .02, EJE_D - .27, EJE_D, EJE_D + .27, EJE_D + R_PASO - .02, EJE_D + R_PASO + .02, -.7, -.36, .02, .3, .62, EJE_T - R_PASO - .02, EJE_T - R_PASO + .02, EJE_T - .27, EJE_T, EJE_T + .27, EJE_T + R_PASO - .02, EJE_T + R_PASO + .02, 1.86, 2.08, 2.2];
const paso = z => { for (const c of [EJE_D, EJE_T]) { const d = Math.abs(z - c); if (d < R_PASO) return R_RUEDA + Math.sqrt(R_PASO ** 2 - d * d); } return 0; };

function seccion(z) {
  const w = ancho(z), h = hombro(z), b = bajo(z), a = paso(z), en = a > 0, labio = en ? Math.max(a, .3) : b + .1;
  const p = [[0, b], [.55, en ? labio + .02 : b], [en ? .6 : w - .1, en ? labio + .015 : b], [en ? w - .012 : w - .03, labio], [mezcla(w - .02, w - .045, en ? 0 : 1), mezcla(labio, h, .5)], [w, h - .055], [w - .035, h + .012]];
  if (z < -.69) { const c = tapa(z), x = w - .15; p.push([x, mezcla(h, c, .5) + .012], [x * .86, mezcla(h, c, .62) + .012], [x * .8, mezcla(h, c, .7) + .008], [x * .42, c + .012], [0, c]); }
  else if (z < 1.5) { const c = techo(z), r = riel(z), y = c - .055; p.push([w - .105, h + .045], [mezcla(w - .11, r + .03, .93), Math.max(h + .06, y - .035)], [r, y], [r * .5, c - .012], [0, c]); }
  else { const c = baul(z), x = w - .13; p.push([x, mezcla(h, c, .55)], [x * .9, mezcla(h, c, .8)], [x * .82, mezcla(h, c, .92)], [x * .42, c], [0, c]); }
  return { z, p };
}

/** { pintura, vidrio, negro, goma }: geometrías listas. niveles 3 = alta densidad. */
export function cuerpo(niveles = 3) {
  const S = Z.map(seccion), i = z => Z.findIndex(q => q >= z - 1e-6), cofre = i(-.7), t0 = i(.02), t1 = i(.62), lun = i(1.5), cuarto = i(EJE_T - R_PASO + .02);
  // la nariz avanza en el centro y se recoge en las esquinas; la cola igual, pero menos
  S.forEach(s => { const f = Math.max(0, (-s.z - 1.8) / .4), a = Math.max(0, (s.z - 1.8) / .4); s.p = s.p.map(([x, y]) => [x, y, (f * .3 - a * .13) * (x / .8) ** 2]); });
  const etiqueta = (k, j) => {
    if (j < 2) return 'negro';
    if (k >= cofre && k < lun) {
      if (k < t0 && j >= 9) return 'vidrio';                          // parabrisas
      if (k >= t1 && j >= 9) return 'vidrio';                         // luneta
      if (j === 7 && k < cuarto) return 'vidrio';                     // ventanas
      if (j === 7 && k < cuarto + 1) return 'pintura';
      if (j === 8 && k < t0) return 'negro';                          // paral
    }
    return 'pintura';
  };
  const n = Z.length - 1, m = jaula(S, {
    etiqueta, tapas: { delante: j => j < 2 ? 'negro' : j < 5 ? 'negro' : 'pintura', atras: j => j < 3 ? 'negro' : 'pintura' },
    filos: [['largo', 3, 2.4], ['largo', 5, 1.1], ['largo', 7, 1.6, cofre, cuarto + 1], ['largo', 8, 1.6, cofre, cuarto + 1], ['largo', 9, 1.4, cofre, lun], ['aro', cofre, 1.2, 7, 11], ['aro', t0, .7, 9, 11], ['aro', t1, .7, 9, 11], ['aro', 0, .8], ['aro', n, 1.8]]
  });
  return suaviza(m, niveles, 32);
}

/**
 * Sonda para pegar detalles a la carrocería: lado(z, y), arriba(x, z), frente(x, y) y atras(x, y) dan { p, n }
 * (punto y normal hacia afuera, Vector3) o null si no hay superficie. lado mira la derecha; para la izquierda, cambia el signo de x.
 */
export function crearSonda() {
  const g = cuerpo(2), G = new THREE.Group(), m = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), r = new THREE.Raycaster(), o = new THREE.Vector3(), d = new THREE.Vector3(); for (const k in g) G.add(new THREE.Mesh(g[k], m)); G.updateMatrixWorld(true);
  const tira = (x, y, z, a, b, c) => { r.set(o.set(x, y, z), d.set(a, b, c)); const h = r.intersectObject(G, true)[0]; if (!h) return null; const n = h.face.normal.clone(); if (n.dot(d) > 0) n.negate(); return { p: h.point.clone(), n }; };
  return { lado: (z, y) => tira(3, y, z, -1, 0, 0), arriba: (x, z) => tira(x, 4, z, 0, -1, 0), frente: (x, y) => tira(x, y, -5, 0, 0, 1), atras: (x, y) => tira(x, y, 5, 0, 0, -1) };
}
/** Tubo fino que sigue la carrocería: puntos = [{ p, n }] de la sonda; r = radio; alza = cuánto sobresale (negativo lo hunde). Para ranuras de puertas, capó y molduras. */
export function ranura(puntos, r = .004, alza = -.001) { const q = puntos.filter(Boolean).map(({ p, n }) => p.clone().addScaledVector(n, alza)); return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(q), q.length * 3, r, 6); }
/**
 * Parche que copia la carrocería: punto(u, v) con u, v de 0 a 1 devuelve lo que da la sonda; alza lo separa. Para farolas, stops, rejillas y vinilos.
 * Si al verlo queda al revés, pasa voltea = true.
 */
export function parche(punto, nu = 10, nv = 4, alza = .004, voltea = false) {
  const P = [], I = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = punto(i / nu, j / nv); const c = q ? q.p.clone().addScaledVector(q.n, alza) : new THREE.Vector3(P.at(-3) ?? 0, P.at(-2) ?? 0, P.at(-1) ?? 0); P.push(c.x, c.y, c.z); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; I.push(...(voltea ? [a, c, b, b, c, d] : [a, b, c, b, d, c])); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
/** Copia en espejo (x negativa) de una geometría, con las caras bien orientadas. */
export function espejo(g) { const q = (g.index ? g.toNonIndexed() : g.clone()), p = q.attributes.position, n = q.attributes.normal; for (const a of [p, n]) for (let i = 0; i < a.count; i += 3) { const t = [0, 1, 2].map(k => [-a.getX(i + k), a.getY(i + k), a.getZ(i + k)]); a.setXYZ(i, ...t[0]); a.setXYZ(i + 1, ...t[2]); a.setXYZ(i + 2, ...t[1]); } return q; }
