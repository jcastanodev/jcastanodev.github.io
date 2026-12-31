// Pasto y flores al borde de la vía: matas de dos o tres hojas en trozos de 40 m que se mecen con el viento y crecen al acercarse.
// Todo queda calculado al cargar; por cuadro solo se decide qué trozos se ven.
import * as THREE from 'three';
const TROZO = 40, mezcla = (a, b, t) => a + (b - a) * t;

/** base: { punto, suelo, altura(s, lado, d), LARGO, azar, ruido, libre(s, lado, d, x, z), densidad }. */
export function crearPasto(G, { punto, suelo, altura, LARGO, azar, ruido, libre, densidad = 1 }) {
  const lz = document.createElement('canvas'); lz.width = 512; lz.height = 128; const c = lz.getContext('2d'); c.lineCap = 'round';
  for (let k = 0; k < 4; k++) for (let i = 0; i < 46; i++) { // cuatro matas: corta, alta, espigada y con flores
    const x = k * 128 + 64 + (azar() - .5) * 74, alto = (k === 0 ? 62 : k === 1 ? 104 : 92) * (.5 + azar() * .5), fx = Math.min(k * 128 + 122, Math.max(k * 128 + 6, x + (azar() - .5) * 74)), v = 120 + azar() * 110; c.strokeStyle = `rgb(${v * .94 | 0},${v | 0},${v * .62 | 0})`; c.lineWidth = 2.6 + azar() * 2.2; c.beginPath(); c.moveTo(x, 128); c.quadraticCurveTo(x, 128 - alto * .6, fx, 128 - alto); c.stroke();
    if (k === 2 && i % 3 === 0) { c.strokeStyle = '#d9c892'; c.lineWidth = 5; c.beginPath(); c.moveTo(fx, 128 - alto); c.lineTo(fx + 2, 128 - alto + 17); c.stroke(); } if (k === 3 && i % 6 === 0) { c.fillStyle = ['#f6f1dc', '#f3c53c', '#e98fb4'][i / 6 % 3 | 0]; c.beginPath(); c.arc(fx, 131 - alto, 5, 0, 7); c.fill(); }
  }
  const px = c.getImageData(0, 0, 512, 128); for (let i = 0; i < px.data.length; i += 4) if (!px.data[i + 3]) { px.data[i] = 120; px.data[i + 1] = 135; px.data[i + 2] = 72; } c.putImageData(px, 0, 0);
  const mapa = new THREE.CanvasTexture(lz); mapa.colorSpace = THREE.SRGBColorSpace; mapa.anisotropy = 4;
  const u = { t: { value: 0 }, uAlc: { value: 85 }, uMoto: { value: new THREE.Vector3() }, uVel: { value: 0 } }, mat = new THREE.MeshLambertMaterial({ map: mapa, alphaTest: .36, side: THREE.DoubleSide });
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aSitio;attribute vec3 aModo;attribute vec3 aTinte;uniform float t,uAlc,uVel;uniform vec3 uMoto;varying vec3 vTinte;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv=vec2((aModo.y+.02+.96*uv.x)*.25,uv.y);')
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=vec3(0.,1.,0.);')
      .replace('#include <begin_vertex>', `float dP=distance(aSitio.xyz,cameraPosition),cr=1.-smoothstep(uAlc*.6,uAlc,dP);vec3 transformed=position*vec3(aSitio.w*1.25,aSitio.w,aSitio.w*1.25)*cr;float cg=cos(aModo.x),sg=sin(aModo.x);transformed.xz=mat2(cg,sg,-sg,cg)*transformed.xz;
        float ap=position.y*position.y*cr;vec2 vi=vec2(sin(t*1.7+aSitio.x*.21+aSitio.z*.13),cos(t*1.3+aSitio.z*.19))*.09+sin(t*4.1+aSitio.x*1.7)*.025;vec2 ale=aSitio.xz-uMoto.xz;vi+=normalize(ale+.001)*uVel*.4*exp(-dot(ale,ale)*.035);transformed.xz+=vi*ap;transformed+=aSitio.xyz;vTinte=aTinte*mix(.5,1.12,position.y);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTinte;').replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb*=vTinte;').replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;float faceDirection=1.;');
  };
  const P = [], U = [], I = []; for (let k = 0; k < 2; k++) { const a = k * Math.PI / 2 + .3, x = Math.cos(a) * .5, z = Math.sin(a) * .5, b = P.length / 3; P.push(-x, 0, -z, x, 0, z, x, 1, z, -x, 1, -z); U.push(0, 0, 1, 0, 1, 1, 0, 1); I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const trozos = [], q = new THREE.Vector3(), tono = new THREE.Color(), verde = new THREE.Color(.3, .46, .15), seco = new THREE.Color(.52, .5, .2), nT = Math.floor(LARGO / TROZO);
  for (let k = 0; k < nT; k++) for (const lado of [1, -1]) {
    const S = [], M = [], T = [], caja = new THREE.Box3(), n = Math.round(1050 * densidad);
    for (let i = 0; i < n; i++) {
      const s = (k + azar()) * TROZO, d = 6.35 + azar() ** 1.7 * 19; punto(s, lado * d, 0, q); if (ruido(q.x * 2.1, q.z * 2.1) < -.45 && azar() < .7) continue; if (!libre(s, lado, d, q.x, q.z)) continue;
      const r = ruido(q.x * 2.1, q.z * 2.1); const y = Math.max(suelo(q.x, q.z), altura(s, lado, d) ?? -1e9), esc = mezcla(.24, .62, azar()) * (d < 8 ? .7 : 1) * (1 + Math.max(0, r) * .5), tipo = azar() < .5 ? 0 : azar() < .6 ? 1 : azar() < .72 ? 2 : 3;
      S.push(q.x, y - .04, q.z, esc); M.push(azar() * 6.28, tipo, 0); tono.copy(verde).lerp(seco, Math.min(1, Math.max(0, r * .7 + azar() * .3))).multiplyScalar(.78 + azar() * .3); T.push(tono.r, tono.g, tono.b); caja.expandByPoint(q.setY(y));
    }
    if (!S.length) continue; const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(I);
    g.setAttribute('aSitio', new THREE.InstancedBufferAttribute(new Float32Array(S), 4)); g.setAttribute('aModo', new THREE.InstancedBufferAttribute(new Float32Array(M), 3)); g.setAttribute('aTinte', new THREE.InstancedBufferAttribute(new Float32Array(T), 3)); g.instanceCount = S.length / 4; g.boundingSphere = caja.getBoundingSphere(new THREE.Sphere()); g.boundingSphere.radius += 1;
    const m = new THREE.Mesh(g, mat); m.name = 'pasto'; m.receiveShadow = true; m.visible = false; G.add(m); trozos.push({ m, n: S.length / 4, o: g.boundingSphere });
  }
  let f = 1; return {
    calidad(v, alcance = 85) { f = v; u.uAlc.value = alcance; for (const q of trozos) q.m.geometry.instanceCount = Math.round(q.n * Math.min(1, v)); },
    ajusta(p) { for (const q of trozos) q.m.visible = f > 0 && q.o.center.distanceTo(p) - q.o.radius < u.uAlc.value; },
    cuadro(t, moto, vel) { u.t.value = t; u.uMoto.value.copy(moto); u.uVel.value = Math.min(1, vel / 30); }
  };
}
