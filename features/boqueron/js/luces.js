// Hora del día: posición real del sol sobre Boquerón, cielo, luna, farola de la moto y lámparas.
import * as THREE from 'three';
import { CORDILLERA } from './horizonte.js';
const LAT = 4.86 * Math.PI / 180, LON = -75.64, R = Math.PI / 180;
/** Dirección del sol (x este, y arriba, z sur) para una hora de Colombia (0 a 24). */
export function solEn(hora, dia = new Date()) {
  const n = Math.floor((dia - new Date(dia.getFullYear(), 0, 0)) / 864e5), B = 2 * Math.PI * (n - 81) / 364, eot = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);
  const dec = -23.44 * R * Math.cos(2 * Math.PI * (n + 10) / 365), H = ((hora - 12) * 15 + (LON + 75) + eot / 4) * R;
  return new THREE.Vector3(-Math.cos(dec) * Math.sin(H), Math.sin(LAT) * Math.sin(dec) + Math.cos(LAT) * Math.cos(dec) * Math.cos(H), -(Math.cos(LAT) * Math.sin(dec) - Math.sin(LAT) * Math.cos(dec) * Math.cos(H)));
}
// claves por altura del sol en grados
const K = [
  [-14, { cen: 0x050a18, hor: 0x141c2e, sol: 0x000000, iS: 0, hs: 0x5470a8, hg: 0x1c2420, iH: .78, nA: 0x0b1120, nB: 0x182034, ex: 1.15 }],
  [-7, { cen: 0x0c1836, hor: 0x4a3a50, sol: 0x40202a, iS: 0, hs: 0x5b74ac, hg: 0x2a2a28, iH: .8, nA: 0x1b1f38, nB: 0x4c3546, ex: 1.12 }],
  [-1, { cen: 0x1c3566, hor: 0xc77a50, sol: 0xc04a20, iS: .1, hs: 0x8493be, hg: 0x4c443a, iH: .85, nA: 0x584660, nB: 0xc26a4a, ex: 1.06 }],
  [6, { cen: 0x2d5788, hor: 0xe8a26c, sol: 0xff9c50, iS: 2.3, hs: 0xacbfe0, hg: 0x625f40, iH: 1.2, nA: 0x94727a, nB: 0xf2a878, ex: 1.03 }],
  [20, { cen: 0x3a74b2, hor: 0xd8c4ac, sol: 0xffd9a8, iS: 3.3, hs: 0xbfd3ea, hg: 0x6a7046, iH: 1.45, nA: 0xa8a4ac, nB: 0xf4e0c8, ex: 1 }],
  [50, { cen: 0x2f78c4, hor: 0xb9d0e2, sol: 0xfff3de, iS: 3.7, hs: 0xc6dcf4, hg: 0x737a50, iH: 1.5, nA: 0xb4bcc6, nB: 0xffffff, ex: .94 }]
];
const cA = new THREE.Color(), cB = new THREE.Color();
function clave(el) { let i = 0; while (i < K.length - 2 && el > K[i + 1][0]) i++; const [a, A] = K[i], [b, B] = K[i + 1], t = Math.min(1, Math.max(0, (el - a) / (b - a))), o = {}; for (const k in A) o[k] = /^i|ex/.test(k) ? A[k] + (B[k] - A[k]) * t : cA.set(A[k]).lerp(cB.set(B[k]), t).clone(); return o; }

export function crearCielo(escena) {
  const c = () => ({ value: new THREE.Color() }), u = { sol: { value: new THREE.Vector3(0, 1, 0) }, luna: { value: new THREE.Vector3(.42, .72, -.55).normalize() }, cen: c(), hor: c(), bri: c(), nA: c(), nB: c(), noche: { value: 0 } };
  const m = new THREE.Mesh(new THREE.SphereGeometry(7600, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: u, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 d;uniform vec3 sol,luna,cen,hor,bri,nA,nB;uniform float noche;
    float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){float a=.5,r=0.;for(int i=0;i<5;i++){r+=a*n(p);p=p*2.03+7.;a*=.5;}return r;}
    ${CORDILLERA}
    void main(){vec3 v=normalize(d);float y=max(v.y,0.),s=max(dot(v,sol),0.);vec3 c=mix(hor,cen,pow(y,.45));c+=bri*(pow(s,7.)*.4+pow(s,500.)*4.);
    // resplandor de Pereira y Dosquebradas al suroccidente
    float g=max(dot(normalize(v.xz+1e-5),vec2(-.74,.67)),0.);c+=noche*vec3(.34,.2,.1)*pow(g,2.5)*exp(-y*7.);
    vec2 q=v.xz/(y+.13);float k=smoothstep(.46,.8,fb(q*1.25))*smoothstep(.02,.2,y);
    vec2 e=vec2(atan(v.z,v.x)*90.,v.y*140.),ce=floor(e);float r=h(ce);vec2 of=vec2(h(ce+3.1),h(ce+7.7))*.6+.2;c+=noche*step(.972,r)*smoothstep(.16,.0,length(fract(e)-of))*smoothstep(.05,.3,y)*(.4+r*8.-7.6)*vec3(.9,.95,1.1);
    float l=dot(v,luna);c+=noche*(vec3(.95,.96,1.)*smoothstep(.99955,.99968,l)*1.6+vec3(.25,.32,.5)*pow(max(l,0.),90.)*.5);
    c=mix(c,mix(nA,nB,smoothstep(-.1,.9,s+y*.4)),k*.85);if(v.y<.13)c=cordillera(c,v,hor,cen,bri,noche);gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` })); escena.add(m); return { malla: m, u };
}

const halo = (() => { let t; return () => { if (t) return t; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.18, 'rgba(255,255,255,.55)'); q.addColorStop(.5, 'rgba(255,255,255,.12)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return t = new THREE.CanvasTexture(c); }; })();
const suma = o => ({ map: halo(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, ...o });

/** Lámparas de vía. puntos: [{x,y,z,r,lado}] al borde; solo las más cercanas alumbran de verdad. */
function crearLamparas(escena, puntos, movil) {
  const G = new THREE.Group(), M = new THREE.Matrix4(), n = puntos.length, H = 9.2, BR = 2.6, tono = new THREE.Color(0xffc27a); escena.add(G); if (!n) return () => { };
  const met = new THREE.MeshStandardMaterial({ color: 0x8b9092, metalness: .5, roughness: .5 }), cab = new THREE.MeshStandardMaterial({ color: 0xf5efe2, emissive: tono, emissiveIntensity: 0 });
  const poste = new THREE.CylinderGeometry(.07, .13, H, 8); poste.translate(0, H / 2, 0); const brazo = new THREE.CylinderGeometry(.045, .055, BR, 6); brazo.rotateZ(Math.PI / 2 - .1); brazo.translate(BR / 2, H + .1, 0); const caja = new THREE.BoxGeometry(.75, .13, .3); caja.translate(BR + .2, H + .2, 0);
  const im = [[poste, met], [brazo, met], [caja, cab]].map(([g, m]) => { const q = new THREE.InstancedMesh(g, m, n); q.castShadow = true; G.add(q); return q; }), pos = [], piso = new THREE.InstancedMesh(new THREE.PlaneGeometry(22, 22), new THREE.MeshBasicMaterial(suma({ color: 0xffffff })), n), foc = [];
  puntos.forEach((p, i) => { const a = p.r + (p.lado > 0 ? 1 : -1) * -Math.PI / 2; M.makeRotationY(a).setPosition(p.x, p.y - .3, p.z); im.forEach(q => q.setMatrixAt(i, M)); const f = new THREE.Vector3(BR + .2, H, 0).applyMatrix4(M); foc.push(f); pos.push(f.x, f.y, f.z); piso.setMatrixAt(i, M.makeRotationX(-Math.PI / 2).setPosition(f.x, p.y + .12, f.z)); piso.setColorAt(i, cA.set(0)); }); G.add(piso);
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); const pm = new THREE.PointsMaterial(suma({ color: 0xffd09a, size: 4.6, opacity: 0 })); G.add(new THREE.Points(pg, pm));
  const L = Array.from({ length: movil ? 3 : 5 }, () => { const l = new THREE.SpotLight(tono, 0, 34, 1.12, .85, 1.7); escena.add(l, l.target); return l; });
  return (p, enc) => { cab.emissiveIntensity = enc * 5; pm.opacity = enc * .9; piso.visible = enc > .01; const o = foc.map((f, i) => [f.distanceTo(p), i]).sort((a, b) => a[0] - b[0]), lim = o[Math.min(L.length, n - 1)][0], w = new Float32Array(n); L.forEach((l, k) => { if (!o[k]) return; const [d, i] = o[k], q = n <= L.length ? 1 : Math.min(1, Math.max(0, (lim - d) / 12)); w[i] = q; l.position.copy(foc[i]); l.target.position.set(foc[i].x, foc[i].y - 9, foc[i].z); l.intensity = enc * 210 * q; }); for (let i = 0; i < n; i++) piso.setColorAt(i, cA.copy(tono).multiplyScalar(.2 * enc * (1 - w[i]))); piso.instanceColor.needsUpdate = true; };
}

export function crearLuces({ escena, ren, mundo, moto, trafico, lamparas, movil }) {
  const est0 = {}, { sol, hemi, cielo, neblina, ventanas, ciudad } = mundo, lam = crearLamparas(escena, lamparas, movil);
  const faro = new THREE.SpotLight(0xfff0d4, 0, 170, .5, .9, 1.1); faro.target.position.set(0, .15, -20);
  const monta = veh => {
    if (faro.parent) faro.parent.remove(faro, faro.target);
    faro.position.set(veh.faro[0], veh.faro[1], veh.faro[2]);
    veh.g.add(faro, faro.target);
  };
  monta(moto);
  // en la portada la farola se vuelve luz de estudio: alumbra al vehículo desde la cámara, sin costo extra
  let estudio = false; est0.estudio = (si, veh) => { if (si === estudio && !si) return; estudio = si; if (si) { faro.position.set(-4.5, 4.2, -6.5); faro.target.position.set(0, .4, 0); } else { monta(veh); faro.target.position.set(0, .15, -20); } };
  // luces de los demás vehículos: brillo atrás y charco de luz adelante
  const mCola = new THREE.SpriteMaterial(suma({ color: 0xff2412, opacity: 0 })), mStop = new THREE.SpriteMaterial(suma({ color: 0xff3018, opacity: .8 })), mPiso = new THREE.MeshBasicMaterial(suma({ color: 0xffe2b0, opacity: 0 }));
  for (const v of trafico) { for (const x of [-1, 1]) { const q = new THREE.Sprite(mCola); q.scale.setScalar(1.5); q.position.set(x * (v.w / 2 - .3), v.t === 'carro' ? .82 : 1.2, v.l / 2 + .12); v.g.add(q); } v.stops = [-1, 1].map(x => { const q = new THREE.Sprite(mStop); q.scale.setScalar(1.9); q.position.set(x * (v.w / 2 - .3), v.t === 'carro' ? .84 : 1.2, v.l / 2 + .16); q.visible = false; v.g.add(q); return q; }); const p = new THREE.Mesh(new THREE.PlaneGeometry(7, 24), mPiso); p.rotation.x = -Math.PI / 2; p.position.set(0, .1, -v.l / 2 - 11); v.g.add(p); }
  const luz = new THREE.Vector3(), est = Object.assign(est0, { dir: luz, enc: 0, monta });
  /** Aplica una hora (0 a 24). */
  est.pon = hora => {
    const d = solEn(hora), el = Math.asin(d.y) / R, k = clave(el), noche = Math.min(1, Math.max(0, (-el - 1) / 8)); est.enc = Math.min(1, Math.max(0, (4 - el) / 5)); est.noche = noche;
    const u = cielo.u; u.sol.value.copy(d); u.cen.value.copy(k.cen); u.hor.value.copy(k.hor); u.bri.value.copy(k.sol); u.nA.value.copy(k.nA); u.nB.value.copy(k.nB); u.noche.value = noche;
    if (el > -3) { luz.copy(d); luz.y = Math.max(luz.y, .07); luz.normalize(); sol.color.copy(k.sol); sol.intensity = k.iS; } else { luz.copy(u.luna.value); sol.color.set(0x9db6ff); sol.intensity = 1.05 * Math.min(1, Math.max(0, (-el - 3) / 6)); }
    hemi.color.copy(k.hs); hemi.groundColor.copy(k.hg); hemi.intensity = k.iH; escena.fog.color.copy(k.hor).lerp(k.cen, .12); ren.toneMappingExposure = k.ex; neblina.color.copy(k.hor).lerp(cB.set(0xffffff), .35 * (1 - noche)); neblina.opacity = .5 - noche * .25; ventanas.emissiveIntensity = est.enc * 1.5; ciudad.opacity = est.enc * .5; ciudad.visible = est.enc > .01; mundo.horizonte.noche(est.enc); mCola.opacity = est.enc * .85; mPiso.opacity = est.enc * .3; if (elR === null || Math.abs(el - elR) > 1.2) { elR = el; hornea(); }
  };
  // reflejos: el cielo de la hora actual, prefiltrado, solo para los vehículos
  const pm = new THREE.PMREMGenerator(ren), escR = new THREE.Scene(), bola = new THREE.Mesh(new THREE.SphereGeometry(40, 32, 20), cielo.malla.material), piso = new THREE.Mesh(new THREE.CircleGeometry(39, 24), new THREE.MeshBasicMaterial({ color: 0x20261a, toneMapped: false })); piso.rotation.x = -Math.PI / 2; piso.position.y = -1.2; escR.add(bola, piso);
  let nivR = 1, rt = null, elR = null, mats = [], de = null; const base = new WeakMap();
  const hornea = () => { if (!nivR) return; piso.material.color.set(0x39402f).multiplyScalar(Math.max(.03, 1 - est.noche)); const n = pm.fromScene(escR, 0, .1, 100); rt?.dispose(); rt = n; for (const m of mats) m.envMap = rt.texture; };
  const reune = veh => { de = veh; mats = []; const mira = o => { for (const m of [o.material].flat()) if (m?.isMeshStandardMaterial && !mats.includes(m)) { mats.push(m); if (!base.has(m)) base.set(m, m.envMapIntensity); m.envMap = nivR && rt ? rt.texture : null; m.needsUpdate = true; } }; veh.raiz.traverse(mira); for (const v of trafico) v.g.traverse(mira); };
  est.reflejos = n => { const cambia = !!n !== !!nivR || !rt; nivR = n; if (n && !rt) hornea(); if (cambia) de = null; };
  let atenua = 1; est.refleja = (veh, enTunel) => { if (veh !== de) reune(veh); const q = enTunel ? .12 : 1 - .45 * est.noche; if (Math.abs(q - atenua) > .01) atenua += (q - atenua) * .12; for (const m of mats) m.envMapIntensity = base.get(m) * atenua * .85; };
  est.cuadro = (p, enTunel) => { const q = Math.max(est.enc, enTunel ? .75 : 0); faro.intensity += (q * (estudio ? 75 : 85) - faro.intensity) * .12; lam(p, est.enc); };
  return est;
}
