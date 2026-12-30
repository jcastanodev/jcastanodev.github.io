// Moto con piloto, y tráfico. Miran hacia -Z.
import * as THREE from 'three';
import { kit, mat, fundir } from './piezas.js';
export { kit, mat, fundir };
export { crearMoto } from './moto.js';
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
