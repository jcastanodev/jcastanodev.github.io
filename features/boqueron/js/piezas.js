// Piezas y materiales compartidos por los vehículos del juego.
import * as THREE from 'three';

/** Une todas las piezas en una sola malla con color por vértice: un vehículo = un dibujo. */
export function fundir(g, rugoso = .5) {
  const pos0 = g.position.clone(); g.position.set(0, 0, 0);
  const rot = g.rotation.clone(); g.rotation.set(0, 0, 0);
  g.updateMatrixWorld(true);
  const P = [], N = [], C = [], v = new THREE.Vector3(), nm = new THREE.Matrix3();
  g.traverse(m => {
    if (!m.isMesh) return;
    const q = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry, a = q.attributes, c = m.material.color;
    nm.getNormalMatrix(m.matrixWorld);
    for (let i = 0; i < a.position.count; i++) {
      v.fromBufferAttribute(a.position, i).applyMatrix4(m.matrixWorld); P.push(v.x, v.y, v.z);
      v.fromBufferAttribute(a.normal, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z);
      C.push(c.r, c.g, c.b);
    }
  });
  g.rotation.copy(rot); g.position.copy(pos0);
  const b = new THREE.BufferGeometry();
  b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  b.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  b.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  const r = new THREE.Mesh(b, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rugoso, side: THREE.DoubleSide }));
  r.castShadow = r.receiveShadow = true; return r;
}

export const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .55, ...o });

export function kit(g) {
  const pon = (geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); q.rotation.set(rx, ry, rz);
    q.castShadow = true; g.add(q); return q;
  };
  return {
    pon,
    caja: (w, h, p, m, ...r) => pon(new THREE.BoxGeometry(w, h, p), m, ...r),
    cil: (r, l, m, ...a) => pon(new THREE.CylinderGeometry(r, r, l, 14), m, ...a),
    tubo: (a, b, r, m) => {
      const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
      const q = new THREE.Mesh(new THREE.CapsuleGeometry(r, Math.max(.01, A.distanceTo(B)), 4, 10), m);
      q.position.copy(A).add(B).multiplyScalar(.5);
      q.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize());
      q.castShadow = true; g.add(q); return q;
    }
  };
}
