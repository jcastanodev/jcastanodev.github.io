// Caída de la moto: el piloto sale despedido y rueda, la moto se arrastra de lado con chispas, y todo vuelve a su sitio.
import * as THREE from 'three';
const CADERA = .92, N = 60;
export function crearCaida(escena) {
  const suelto = new THREE.Group(), dentro = new THREE.Group(); suelto.add(dentro); dentro.position.y = -CADERA;
  const g = new THREE.BufferGeometry(), P = new Float32Array(N * 3).fill(-999), vel = Array.from({ length: N }, () => new THREE.Vector3()), vida = new Float32Array(N); g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  const chispas = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffb44a, size: .07, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); chispas.frustumCulled = false; chispas.visible = false; escena.add(chispas);
  let veh = null, t = 0, lado = 1, v0 = 0, padre = null, sig = 0; const q = new THREE.Vector3();
  return {
    empieza(v, E) { if (veh) this.termina(); veh = v; t = 0; v0 = Math.max(9, E.caidaV); lado = E.inc >= 0 ? 1 : -1; padre = v.piloto.parent; v.raiz.add(suelto); dentro.add(v.piloto); if (v.brazos?.isObject3D) dentro.add(v.brazos); chispas.visible = true; },
    termina() { if (!veh) return; padre.add(veh.piloto); if (veh.brazos?.isObject3D) padre.add(veh.brazos); suelto.removeFromParent(); veh.g.position.set(0, 0, 0); veh = null; chispas.visible = false; },
    /** Después de anima(): pone la moto en el piso y mueve al piloto. */
    cuadro(v, E, dt) {
      if (!veh) return; t += dt; const cae = Math.min(1, t / .32), s = cae * cae * (3 - 2 * cae);
      v.g.rotation.z = lado * 1.38 * s; v.g.rotation.x = 0; v.g.position.y = .16 * s; v.raiz.rotation.y += lado * (1 - Math.exp(-1.5 * t)) * 1.9;
      // el piloto lleva más velocidad que la moto: se adelanta, da vueltas y queda boca abajo
      const r = Math.min(1, t / 1.5), av = v0 * .32 * (1 - (1 - r) ** 2), vuelta = Math.min(1, t / 1.25), giros = v0 > 20 ? 3 : 2, a = (1 - (1 - vuelta) ** 1.8) * (Math.PI * 2 * giros + Math.PI / 2), alto = Math.max(0, Math.sin(Math.min(1, t / .55) * Math.PI)) * .75;
      suelto.rotation.set(0, -lado * (1 - Math.exp(-1.5 * t)) * 1.9, 0); q.set(-lado * av * .22, 0, -av).applyAxisAngle(suelto.up, suelto.rotation.y); suelto.position.set(q.x, .24 + (CADERA - .24) * Math.max(0, 1 - t / .3) + alto, q.z); suelto.rotateX(-a);
      if (E.v > 2) for (let k = 0; k < 2; k++) { const i = sig++ % N; vida[i] = .5; v.raiz.getWorldPosition(q); P.set([q.x + (Math.random() - .5), q.y + .1, q.z + (Math.random() - .5)], i * 3); vel[i].set((Math.random() - .5) * 5, 1 + Math.random() * 3, (Math.random() - .5) * 5); }
      for (let i = 0; i < N; i++) { if (vida[i] <= 0) { P[i * 3 + 1] = -999; continue; } vida[i] -= dt; vel[i].y -= 9 * dt; P[i * 3] += vel[i].x * dt; P[i * 3 + 1] += vel[i].y * dt; P[i * 3 + 2] += vel[i].z * dt; } g.attributes.position.needsUpdate = true;
    }
  };
}
