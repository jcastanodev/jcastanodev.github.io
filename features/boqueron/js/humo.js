// Humo de llantas y marcas de caucho en el asfalto. Todo en dos mallas de tamaño fijo.
import * as THREE from 'three';
const N = 140, M = 900;
export function crearHumo(escena) {
  // ---- humo: cuadros que miran a la cámara, crecen y se desvanecen
  const g = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(1, 1); g.index = b.index; g.setAttribute('position', b.attributes.position); g.setAttribute('uv', b.attributes.uv);
  const sitio = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4).setUsage(THREE.DynamicDrawUsage), modo = new THREE.InstancedBufferAttribute(new Float32Array(N * 2), 2).setUsage(THREE.DynamicDrawUsage); g.setAttribute('aSitio', sitio); g.setAttribute('aModo', modo); g.instanceCount = 0;
  const u = { tono: { value: new THREE.Color(0xdddddd) } }, humo = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false,
    vertexShader: 'attribute vec4 aSitio;attribute vec2 aModo;varying vec2 vU;varying float vA;void main(){vU=uv;float dC=distance(aSitio.xyz,cameraPosition);vA=aModo.x*smoothstep(1.,6.5,dC);float c=cos(aModo.y),s=sin(aModo.y);vec4 p=viewMatrix*vec4(aSitio.xyz,1.);p.xy+=mat2(c,s,-s,c)*position.xy*aSitio.w;gl_Position=projectionMatrix*p;}',
    fragmentShader: `varying vec2 vU;varying float vA;uniform vec3 tono;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
      void main(){vec2 q=vU*2.-1.;float r=length(q),a=smoothstep(1.,.1,r+(n(vU*4.+vA*3.)-.5)*.7);gl_FragColor=vec4(tono*(.82+.3*vU.y),a*vA);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` })); humo.frustumCulled = false; humo.renderOrder = 8; humo.name = 'humo'; escena.add(humo);
  const P = Array.from({ length: N }, () => ({ v: 0, d: 1, t: 1, a: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 })); let sig = 0, vivos = 0;
  // ---- marcas: tiras de dos triángulos que se reciclan
  const mp = new Float32Array(M * 18), ma = new Float32Array(M * 6), mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(mp, 3).setUsage(THREE.DynamicDrawUsage)); mg.setAttribute('aF', new THREE.BufferAttribute(ma, 1).setUsage(THREE.DynamicDrawUsage));
  const marcas = new THREE.Mesh(mg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5, vertexShader: 'attribute float aF;varying float vF;void main(){vF=aF;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float vF;void main(){gl_FragColor=vec4(.012,.012,.014,vF);}' })); marcas.frustumCulled = false; marcas.renderOrder = 1; marcas.name = 'marcas'; escena.add(marcas);
  let mi = 0; const ant = [{ si: false, a: new THREE.Vector3(), b: new THREE.Vector3(), f: 0 }, { si: false, a: new THREE.Vector3(), b: new THREE.Vector3(), f: 0 }], q = new THREE.Vector3(), l = new THREE.Vector3(), r = new THREE.Vector3();
  const suelta = (p, fuerza, e) => { const o = P[sig]; sig = (sig + 1) % N; o.v = o.d = 1.1 + Math.random() * .9; o.t = .7 + Math.random() * .5; o.a = Math.min(.5, .12 + fuerza * .34); o.x = p.x; o.y = p.y + .15; o.z = p.z; o.vx = e.x + (Math.random() - .5) * 1.4; o.vy = .5 + Math.random() * .9; o.vz = e.z + (Math.random() - .5) * 1.4; };
  const adelante = new THREE.Vector3(); let deuda = 0;
  return {
    /** fuerza 0..1: cuánto patinan las llantas traseras. ejes: [[x, z], ...] en el espacio del vehículo. */
    cuadro(dt, raiz, ejes, fuerza, v, tono) {
      u.tono.value.copy(tono); adelante.set(0, 0, -1).applyQuaternion(raiz.quaternion).multiplyScalar(v * .22); deuda = fuerza > .05 ? deuda + dt * (26 + 34 * fuerza) : 0;
      ejes.forEach(([x, z], i) => {
        const e = ant[i]; if (!e) return; if (fuerza < .05 || v < 3) { e.si = false; return; }
        raiz.localToWorld(q.set(x, .018, z)); raiz.localToWorld(l.set(x - .11, .018, z)); raiz.localToWorld(r.set(x + .11, .018, z));
        if (e.si && e.a.distanceTo(l) > .35) { const f = Math.min(.62, .2 + fuerza * .55), k = mi * 18; mi = (mi + 1) % M; mp.set([e.a.x, e.a.y, e.a.z, e.b.x, e.b.y, e.b.z, l.x, l.y, l.z, l.x, l.y, l.z, e.b.x, e.b.y, e.b.z, r.x, r.y, r.z], k); ma.set([e.f, e.f, f, f, e.f, f], k / 3); mg.attributes.position.needsUpdate = mg.attributes.aF.needsUpdate = true; e.a.copy(l); e.b.copy(r); e.f = f; } else if (!e.si) { e.a.copy(l); e.b.copy(r); e.f = 0; e.si = true; }
        if (deuda > i + 1) suelta(q, fuerza, adelante);
      }); while (deuda > 2) deuda -= 2;
      vivos = 0; for (const o of P) { if (o.v <= 0) continue; o.v -= dt; const k = 1 - o.v / o.d; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; o.vx *= 1 - 1.6 * dt; o.vz *= 1 - 1.6 * dt; o.vy *= 1 - .6 * dt; sitio.setXYZW(vivos, o.x, o.y, o.z, o.t + k * 3.4); modo.setXY(vivos, o.a * Math.min(1, k * 7) * (1 - k) ** 1.4, o.t * 9 + k * .7); vivos++; }
      g.instanceCount = vivos; sitio.needsUpdate = modo.needsUpdate = true;
    },
    limpia() { for (const o of P) o.v = 0; ma.fill(0); mg.attributes.aF.needsUpdate = true; for (const e of ant) e.si = false; }
  };
}
