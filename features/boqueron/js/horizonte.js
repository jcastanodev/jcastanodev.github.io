// Lo que se ve más allá del circuito, casi gratis: ciudad de día en el sitio de las casas reales, árboles lejanos como siluetas
// horneadas de los árboles del juego, laderas con textura de bosque y potrero, y la cordillera con los nevados en el cielo.
import * as THREE from 'three';
import { CIUDAD } from '../datos/lugares.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), paso = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// La misma mancha de bosque en JavaScript (dónde van los árboles) y en GLSL (de qué color es la ladera).
const mancha = (x, z) => Math.sin(x * .021 + Math.sin(z * .017) * 2) * .5 + Math.sin(z * .043 + Math.sin(x * .037) * 1.7) * .3 + Math.sin((x + z) * .11) * .2 + Math.sin(x * .0031 + 1.3) * Math.sin(z * .0027) * .35;
const GLSL = `float hR(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float nR(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hR(i),hR(i+vec2(1,0)),f.x),mix(hR(i+vec2(0,1)),hR(i+vec2(1,1)),f.x),f.y);}
float manchaR(vec2 p){return sin(p.x*.021+sin(p.y*.017)*2.)*.5+sin(p.y*.043+sin(p.x*.037)*1.7)*.3+sin((p.x+p.y)*.11)*.2+sin(p.x*.0031+1.3)*sin(p.y*.0027)*.35;}
vec3 laderaR(vec2 p,float d){
  float fino=1.-smoothstep(500.,2600.,d),b=smoothstep(-.16,.12,manchaR(p)+(nR(p*.021)-.5)*.5);
  float copa=nR(p*.17),grupo=nR(p*.045);
  vec3 bosque=mix(vec3(.026,.052,.016),vec3(.062,.105,.03),grupo)*mix(1.,.35+1.3*copa,fino);
  vec3 potrero=mix(vec3(.13,.19,.058),vec3(.2,.215,.085),nR(p*.011+7.))*(.88+.24*nR(p*.07));
  float lote=nR(floor(p/vec2(140.,95.))*7.3+.5);vec2 q=mat2(.8,.6,-.6,.8)*p;
  vec3 cultivo=mix(vec3(.1,.145,.045),vec3(.045,.085,.022),mix(.5,smoothstep(.2,.8,.5+.5*sin(q.x*1.25)),fino*(1.-smoothstep(250.,900.,d))));
  potrero=mix(potrero,cultivo,step(.62,lote));
  return mix(potrero,bosque,b);}`;

/** Le da a un material de terreno el aspecto de ladera poblada a partir de `desde` metros de la cámara. */
export function vistePaisaje(mat, desde = 60, hasta = 320) {
  mat.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMundo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMundo=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vMundo;\n${GLSL}`).replace('#include <color_fragment>', `#include <color_fragment>
      {float dR=distance(vMundo,cameraPosition),wR=smoothstep(${desde.toFixed(1)},${hasta.toFixed(1)},dR);if(wR>0.)diffuseColor.rgb=mix(diffuseColor.rgb,laderaR(vMundo.xz,dR),wR);}`);
  };
  mat.customProgramCacheKey = () => `paisaje-${desde}-${hasta}`; return mat;
}

/** Ciudad de día: bloques con techo y ventanas en las casas reales. De noche deja ver la silueta detrás de las luces. */
function crearCiudad(G, { OX, OY, azar, suelo }) {
  const D = new Int16Array(Uint8Array.from(atob(CIUDAD), q => q.charCodeAt(0)).buffer), L = [], TEJA = [0x9c4a2b, 0xa85a36, 0x8a4028, 0xb06a45], CLARO = [0xe9e2d2, 0xf2eee4, 0xd8d3c6, 0xe6cfae, 0xc9cfd2, 0xdcc3b0], PLANO = [0xb9b6ac, 0xa3a39c, 0xc9c5ba];
  for (let i = 0; i < D.length; i += 6) {
    const x = D[i] + 8500 - OX, y = D[i + 2], z = -(D[i + 1] + 8000 - OY); if (Math.hypot(x, z) < 1500) continue;
    const centro = Math.exp(-(((x + 5700) / 900) ** 2 + ((z - 4700) / 900) ** 2)), dosq = Math.exp(-(((x + 3300) / 900) ** 2 + ((z - 1700) / 1100) ** 2)), n = 3 + (azar() * 2 | 0);
    for (let k = 0; k < n; k++) {
      const u = azar(), torre = u < centro * .3 + dosq * .05 + .012, medio = !torre && azar() < .2 + centro * .4, a = 9 + azar() * 13, f = 9 + azar() * 12, h = torre ? 26 + azar() * (24 + 45 * centro) : medio ? 9 + azar() * 9 : 4 + azar() * 4;
      L.push({ x: x + (k ? (azar() - .5) * 95 : 0), z: z + (k ? (azar() - .5) * 95 : 0), y: y - 4, a: torre ? 15 + azar() * 8 : a, f: torre ? 15 + azar() * 8 : f, h: h + 4, giro: Math.round(azar() * 2) * .5 + .35 + (azar() - .5) * .2, techo: torre || medio ? PLANO[azar() * 3 | 0] : TEJA[azar() * 4 | 0], pared: CLARO[azar() * 6 | 0], torre: torre ? 1 : 0, dos: !torre && !medio, o: azar() });
    }
  }
  L.sort((p, q) => q.torre - p.torre || p.o - q.o); // con menos calidad se quitan casas, no torres
  const caja = new THREE.BufferGeometry(), P = [], N = [], T = [], c = (a, b, d, e, n, t) => { for (const p of [a, b, d, a, d, e]) { P.push(...p); N.push(...n); T.push(t); } }, s = .5;
  c([-s, 0, s], [s, 0, s], [s, 1, s], [-s, 1, s], [0, 0, 1], 0); c([s, 0, -s], [-s, 0, -s], [-s, 1, -s], [s, 1, -s], [0, 0, -1], 0); c([s, 0, s], [s, 0, -s], [s, 1, -s], [s, 1, s], [1, 0, 0], 0); c([-s, 0, -s], [-s, 0, s], [-s, 1, s], [-s, 1, -s], [-1, 0, 0], 0);
  c([-s, 1, s], [s, 1, s], [s, 1.0001, 0], [-s, 1.0001, 0], [0, .9, .43], 1); c([-s, 1.0001, 0], [s, 1.0001, 0], [s, 1, -s], [-s, 1, -s], [0, .9, -.43], 1);
  caja.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); caja.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); caja.setAttribute('techo', new THREE.Float32BufferAttribute(T, 1));
  const uNoche = { value: 0 }, mat = new THREE.MeshLambertMaterial(); mat.onBeforeCompile = q => {
    q.uniforms.uNoche = uNoche;
    q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nattribute float techo;attribute vec3 aTecho;attribute vec4 aDato;varying vec3 vTecho,vLocal;varying float vT,vTorre,vAz;').replace('#include <begin_vertex>', `vec3 transformed=position;transformed.y=position.y>1.00005?1.+aDato.z:position.y;vTecho=aTecho;vT=techo;vTorre=aDato.x;vAz=aDato.y;vec3 eS=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));vLocal=vec3(abs(normal.x)>.5?position.z*eS.z:position.x*eS.x,position.y*eS.y,abs(normal.x));`);
    q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNoche;varying vec3 vTecho,vLocal;varying float vT,vTorre,vAz;float hC(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}').replace('#include <color_fragment>', `#include <color_fragment>
      vec2 cV=vLocal.xy/vec2(2.7,3.1),fV=fract(cV);float dV=fwidth(cV.y),veV=step(.22,fV.x)*step(fV.x,.78)*step(.3,fV.y)*step(fV.y,.78),vis=1.-smoothstep(.25,.9,dV);
      if(vT>.5)diffuseColor.rgb=vTecho;else diffuseColor.rgb*=1.-mix(.2,veV*.62,vis);diffuseColor.rgb*=1.-.86*uNoche;`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      if(vT<.5){float prende=step(vTorre>.5?.58:.7,hC(floor(cV)+vAz*91.));totalEmissiveRadiance+=mix(vec3(1.,.62,.28),vec3(1.,.86,.62),vAz)*uNoche*mix(.13,veV*prende,vis)*1.1;}`);
  };
  const im = new THREE.InstancedMesh(caja, mat, L.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), C = new THREE.Color(), te = new Float32Array(L.length * 3), da = new Float32Array(L.length * 4);
  L.forEach((q, i) => { M.compose(new THREE.Vector3(q.x, Math.min(q.y, suelo(q.x, q.z) + 1), q.z), Q.setFromAxisAngle(Y, q.giro), new THREE.Vector3(q.a, q.h, q.f)); im.setMatrixAt(i, M); im.setColorAt(i, C.set(q.pared)); C.set(q.techo); te.set([C.r, C.g, C.b], i * 3); da.set([q.torre, q.o, q.dos ? .3 : 0, 0], i * 4); });
  caja.setAttribute('aTecho', new THREE.InstancedBufferAttribute(te, 3)); caja.setAttribute('aDato', new THREE.InstancedBufferAttribute(da, 4)); im.frustumCulled = false; im.name = 'ciudad'; G.add(im);
  return { im, total: L.length, uNoche };
}

// Especies que se hornean y cuánto miden (ancho del cuadro en metros); el orden es la columna del atlas.
const FOTO = [['bosque', 11.5], ['saman', 15], ['eucalipto', 21], ['guadual', 19.5], ['palma', 14], ['yarumo', 13.5], ['platano', 5.6], ['araucaria', 15.5]];
/** Dibuja cada especie de lado en un atlas con el mismo renderizador del juego. */
function hornea(ren, especies, matV) {
  const T = 256, n = FOTO.length, rt = new THREE.WebGLRenderTarget(T * n, T, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, colorSpace: THREE.NoColorSpace, type: THREE.UnsignedByteType }), esc = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 200), mat = new THREE.MeshBasicMaterial({ map: matV.map, vertexColors: true, alphaTest: .4, side: THREE.DoubleSide });
  // hojas de adentro y de abajo más oscuras, para que la silueta tenga volumen sin luces
  mat.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;uniform float uAlto;').replace('#include <opaque_fragment>', 'outgoingLight*=(.5+.7*smoothstep(.25,.95,vO.y/uAlto))*(.8+.35*smoothstep(-2.,3.,vO.z));outgoingLight=sqrt(outgoingLight);\n#include <opaque_fragment>'); s.uniforms.uAlto = uA; }; const uA = { value: 10 };
  const tm = ren.toneMapping, cl = ren.getClearColor(new THREE.Color()).clone(), al = ren.getClearAlpha(), antes = ren.getRenderTarget(), sc = ren.autoClear, som = ren.shadowMap.autoUpdate; ren.toneMapping = THREE.NoToneMapping; ren.shadowMap.autoUpdate = false; ren.setRenderTarget(rt); ren.setClearColor(0x3c5228, 0); ren.clear(); ren.autoClear = false;
  const m = new THREE.Mesh(new THREE.BufferGeometry(), mat); m.frustumCulled = false; esc.add(m);
  FOTO.forEach(([e, w], i) => { const g = (especies[e] || especies.bosque).cerca; g.computeBoundingBox(); uA.value = g.boundingBox.max.y; m.geometry = g; Object.assign(cam, { left: -w / 2, right: w / 2, top: w, bottom: 0 }); cam.position.set(0, 0, 60); cam.lookAt(0, 0, 0); cam.updateProjectionMatrix(); rt.viewport.set(i * T, 0, T, T); rt.scissor.set(i * T, 0, T, T); rt.scissorTest = true; ren.setRenderTarget(rt); ren.render(esc, cam); });
  rt.scissorTest = false; ren.setRenderTarget(antes); ren.toneMapping = tm; ren.setClearColor(cl, al); ren.autoClear = sc; ren.shadowMap.autoUpdate = som; mat.dispose(); return rt.texture;
}

/** Miles de árboles de dos triángulos que miran a la cámara. Aparecen donde terminan los árboles de verdad. */
function crearBosque(G, { suelo, azar, cerca, limites, especies, matV }) {
  const [x0, x1, z0, z1] = limites, L = [], NT = 6, uC = { value: 260 }, mapa = { value: null };
  const reparte = (n, dentro, mezcla) => { let hechos = 0; for (let i = 0; i < n * 6 && hechos < n; i++) {
    let x, z; if (dentro) { x = x0 + azar() * (x1 - x0); z = z0 + azar() * (z1 - z0); } else { const r = 900 + azar() ** 1.35 * 4300, a = azar() * 6.2832; x = -400 + Math.cos(a) * r; z = -400 + Math.sin(a) * r; if (x > x0 && x < x1 && z > z0 && z < z1) continue; }
    const b = paso(-.16, .12, mancha(x, z)); if (azar() > .035 + b * .965 || (dentro && cerca(x, z) < 16)) continue;
    const u = azar(); let k = 0; for (const [e, p] of mezcla) { k = e; if (u < p) break; } L.push([x, suelo(x, z) - .4, z, FOTO[k][1] * (.75 + azar() * .6) * (dentro ? 1 : 1.25), k, .72 + azar() * .5]); hechos++;
  } };
  const M = [[0, .56], [1, .68], [3, .8], [2, .88], [5, .93], [4, .97], [7, 1]]; reparte(13000, true, M); reparte(40000, false, M);
  const teselas = new Map(); for (const q of L) { const k = Math.round(q[0] / 1400) + ',' + Math.round(q[2] / 1400); (teselas.get(k) || teselas.set(k, []).get(k)).push(q); }
  const mat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, alphaTest: .42 }); mat.onBeforeCompile = s => {
    s.uniforms.uMapa = mapa; s.uniforms.uCerca = uC;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aSitio;attribute vec2 aTipo;uniform float uCerca;varying vec2 vU;varying float vTono,vD,vAl;')
      .replace('#include <beginnormal_vertex>', 'vec3 aC=cameraPosition-aSitio.xyz;float dC=length(aC.xz);vec3 fC=vec3(aC.x,0.,aC.z)/max(dC,.01);vec3 objectNormal=normalize(vec3(0.,1.,0.)+fC*.5+vec3(fC.z,0.,-fC.x)*position.x*1.1);')
      .replace('#include <begin_vertex>', `float cS=clamp((dC-uCerca)/60.,0.,1.);vec3 transformed=aSitio.xyz+(vec3(fC.z,0.,-fC.x)*position.x+vec3(0.,position.y,0.))*aSitio.w*step(.001,cS);vU=vec2((aTipo.x+.02+.96*(position.x+.5))/${FOTO.length}.,position.y);vTono=aTipo.y;vD=cS;vAl=dC;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uMapa;varying vec2 vU;varying float vTono,vD,vAl;').replace('#include <map_fragment>', `vec4 tM=texture2D(uMapa,vU);tM.a*=1.+.9*smoothstep(300.,1800.,vAl);if(tM.a<.42||fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.0671,.00584))))>vD)discard;diffuseColor=vec4(tM.rgb*tM.rgb/max(tM.a*tM.a,.2)*vTono*vec3(1.02,.95,.8)*mix(1.25,1.75,smoothstep(300.,1500.,vAl)),1.);`).replace('#include <alphatest_fragment>', '').replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;float faceDirection=1.;');
  };
  const base = new THREE.PlaneGeometry(1, 1); base.translate(0, .5, 0); const mallas = [];
  for (const l of teselas.values()) {
    const g = new THREE.InstancedBufferGeometry(); g.index = base.index; for (const k of ['position', 'normal', 'uv']) g.setAttribute(k, base.attributes[k]);
    const a = new Float32Array(l.length * 4), t = new Float32Array(l.length * 2), c = new THREE.Box3(); l.forEach((q, i) => { a.set(q.slice(0, 4), i * 4); t.set([q[4], q[5]], i * 2); c.expandByPoint(new THREE.Vector3(q[0], q[1], q[2])); });
    g.setAttribute('aSitio', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('aTipo', new THREE.InstancedBufferAttribute(t, 2)); g.instanceCount = l.length; g.boundingSphere = c.getBoundingSphere(new THREE.Sphere()); g.boundingSphere.radius += 30;
    const m = new THREE.Mesh(g, mat); m.name = 'bosque-lejano'; m.visible = false; G.add(m); mallas.push({ m, n: l.length });
  }
  return { mallas, uC, hornea: ren => { mapa.value = hornea(ren, especies, matV); for (const q of mallas) q.m.visible = true; } };
}

/** base: { OX, OY, suelo, azar, cerca, limites: [x0,x1,z0,z1], especies, matV }. suelo debe cubrir también el terreno lejano. */
export function crearHorizonte(G, base) {
  const ciudad = crearCiudad(G, base), bosque = crearBosque(G, base);
  return {
    /** Una vez, con el renderizador listo. */
    prepara: ren => bosque.hornea(ren),
    /** f: 0 a 1, cuánta ciudad y bosque; cerca: metros donde los árboles de verdad dan paso a las siluetas. */
    calidad(f, cerca = 260) { ciudad.im.count = Math.round(ciudad.total * f); for (const q of bosque.mallas) q.m.geometry.instanceCount = Math.round(q.n * f); bosque.uC.value = cerca; },
    // las siluetas se vuelven a hornear si se pierde el contexto gráfico
    noche(n) { ciudad.uNoche.value = n; }
  };
}

/** GLSL del cielo: cordillera al fondo y nevados del oriente (Ruiz, Santa Isabel y Tolima), en su rumbo real. Devuelve el color ya mezclado. */
export const CORDILLERA = `float sR(float a,float f,float s){return sin(a*f+s)*.5+sin(a*f*2.3+s*1.7)*.27+sin(a*f*5.1+s*.6)*.14+sin(a*f*11.7+s*2.9)*.06+sin(a*f*27.+s)*.03;}
vec3 cordillera(vec3 c,vec3 v,vec3 hor,vec3 cen,vec3 sol,float noche){
  float a=atan(v.x,-v.z),y=v.y;vec3 lejos=mix(hor,cen,.42)*mix(1.,.6,noche);
  float es=smoothstep(.9,1.5,a)*(1.-smoothstep(1.9,2.5,a));
  float ruiz=.112-pow(abs(a-1.47)*3.2,1.7)*.12,isa=.103-pow(abs(a-1.72)*4.2,1.5)*.1-.004*abs(sin(a*90.)),tol=.098-abs(a-2.02)*.34;
  float n=max(max(ruiz,isa),tol)+sR(a,31.,2.)*.0035;
  if(y<n&&y>-.05){float nieve=smoothstep(.074,.083,y+sR(a,70.,1.)*.006);vec3 r=mix(lejos*.92,mix(vec3(.93,.95,1.),sol,.25)*mix(.95,.16,noche),nieve*.85);c=mix(c,r,.8);}
  float h1=.05+.026*sR(a,3.,.4)+.012*es,h2=.031+.02*sR(a,5.,2.1),h3=.012+.016*sR(a,7.,4.2);
  float e=.0012;c=mix(c,mix(hor,cen,.3)*mix(.93,.55,noche),(1.-smoothstep(h1-e,h1+e,y))*.82);
  c=mix(c,mix(hor,vec3(.16,.26,.24),.16)*mix(.95,.4,noche),(1.-smoothstep(h2-e,h2+e,y))*.85);
  c=mix(c,mix(hor,vec3(.12,.2,.13),.2)*mix(.95,.3,noche),(1.-smoothstep(h3-e,h3+e,y))*.9);return c;}`;
