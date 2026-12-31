// Imagen final: resplandor de luces, desenfoque de velocidad, color de película y viñeta. En calidad Media o menos no se usa.
import * as THREE from 'three';

const VERT = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
export function crearEfectos(ren) {
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), esc = new THREE.Scene(), malla = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); malla.frustumCulled = false; esc.add(malla);
  const pase = (fragmentShader, uniforms) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false }), tx = () => ({ value: null });
  const op = { type: THREE.HalfFloatType, depthBuffer: false }, escena = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }), N = 5, baja = Array.from({ length: N }, () => new THREE.WebGLRenderTarget(4, 4, op)), sube = Array.from({ length: N - 1 }, () => new THREE.WebGLRenderTarget(4, 4, op));
  // resplandor por pirámide: baja con 13 muestras y sube sumando, sin parpadeos
  const brillo = pase(`varying vec2 u;uniform sampler2D m;uniform vec2 px;uniform float corte;vec3 s(vec2 d){vec3 c=min(texture2D(m,u+d*px).rgb,vec3(24.));float l=max(c.r,max(c.g,c.b));return corte>0.?c*smoothstep(corte,corte*2.2,l)/(1.+l*.12):c;}
    void main(){vec3 c=s(vec2(0))*.125+(s(vec2(-2,-2))+s(vec2(2,-2))+s(vec2(-2,2))+s(vec2(2,2)))*.03125+(s(vec2(0,-2))+s(vec2(0,2))+s(vec2(-2,0))+s(vec2(2,0)))*.0625+(s(vec2(-1,-1))+s(vec2(1,-1))+s(vec2(-1,1))+s(vec2(1,1)))*.125;gl_FragColor=vec4(c,1.);}`, { m: tx(), px: { value: new THREE.Vector2() }, corte: { value: 1 } });
  const suma = pase(`varying vec2 u;uniform sampler2D m,b;uniform vec2 px;void main(){vec3 c=texture2D(m,u).rgb*4.;for(int i=0;i<4;i++){vec2 d=vec2(i<2?-1.:1.,i==0||i==2?-1.:1.);c+=texture2D(m,u+d*px).rgb;}for(int i=0;i<4;i++){vec2 d=i==0?vec2(1,0):i==1?vec2(-1,0):i==2?vec2(0,1):vec2(0,-1);c+=texture2D(m,u+d*px).rgb*2.;}gl_FragColor=vec4(texture2D(b,u).rgb+c/16.*.85,1.);}`, { m: tx(), b: tx(), px: { value: new THREE.Vector2() } });
  const U = { m: tx(), b: tx(), fuerza: { value: .05 }, vel: { value: 0 }, nitro: { value: 0 }, noche: { value: 0 }, golpe: { value: 0 }, foco: { value: new THREE.Vector2(.5, .52) }, asp: { value: 1 }, sem: { value: 0 } };
  const final = pase(`varying vec2 u;uniform sampler2D m,b;uniform float fuerza,vel,nitro,noche,golpe,asp,sem;uniform vec2 foco;
    float h(vec2 p){return fract(52.9829*fract(dot(p,vec2(.06711,.00584))));}
    void main(){vec2 d=u-foco;float r=length(d*vec2(asp,1.)),k=smoothstep(.2,.95,r)*(vel*.05+nitro*.05);vec3 c;
      if(k>.0015){float j=h(gl_FragCoord.xy+sem);c=vec3(0);for(int i=0;i<8;i++){float q=(float(i)+j)/8.;c+=texture2D(m,u-d*k*q).rgb;}c/=8.;}else c=texture2D(m,u).rgb;
      float ca=(nitro*.0035+golpe*.006)*r;if(ca>.0002){c.r=mix(c.r,texture2D(m,u-d*ca).r,.8);c.b=mix(c.b,texture2D(m,u+d*ca).b,.8);}
      c+=texture2D(b,u).rgb*fuerza;c*=1.-smoothstep(.55,1.25,r)*(.2+.14*noche);
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      vec3 q=gl_FragColor.rgb;float l=dot(q,vec3(.2126,.7152,.0722));q=mix(vec3(l),q,1.08);q+=mix(vec3(-.006,.002,.014),vec3(.014,.004,-.012),smoothstep(.05,.7,l))*(1.-.4*noche);q=mix(q,q*q*(3.-2.*q),.16);
      gl_FragColor=vec4(max(q,0.),1.);
      #include <colorspace_fragment>
      gl_FragColor.rgb+=(h(gl_FragCoord.xy+sem*7.)-.5)/255.;}`, U); final.toneMapped = true;
  const corre = (mat, destino) => { malla.material = mat; ren.setRenderTarget(destino); ren.render(esc, cam); };
  let nivel = 0, w = 4, h = 4; const px = (v, t) => v.set(1 / t.width, 1 / t.height);
  const e = {
    /** Compila los sombreadores sin congelar la página; hay que llamarla con la escena completa. */
    async compila(mundo, camara) {
      try { if (nivel) ren.setRenderTarget(escena); const p = ren.compileAsync(mundo, camara); ren.setRenderTarget(null); await p; if (nivel) for (const m of [brillo, suma, final]) { malla.material = m; ren.setRenderTarget(m === final ? null : baja[0]); const q = ren.compileAsync(esc, cam); ren.setRenderTarget(null); await q; } } catch (x) { console.warn(x); }
    },
    info: { triangles: 0, calls: 0 },
    talla(a, b) { w = Math.max(4, a | 0); h = Math.max(4, b | 0); U.asp.value = w / h; escena.setSize(w, h); let x = w, y = h; baja.forEach((t, i) => { x = Math.max(2, x >> 1); y = Math.max(2, y >> 1); t.setSize(x, y); if (i < N - 1) sube[i].setSize(x, y); }); },
    calidad(n) { nivel = n; const s = n > 1 ? 4 : 2; if (escena.samples !== s) { escena.samples = s; escena.dispose(); } },
    /** est: { vel 0..1, nitro 0..1, noche 0..1, golpe 0..1 } */
    dibuja(mundo, camara, est) {
      if (!nivel) { ren.render(mundo, camara); e.info.triangles = ren.info.render.triangles; e.info.calls = ren.info.render.calls; return; }
      const auto = ren.shadowMap.autoUpdate; ren.setRenderTarget(escena); ren.render(mundo, camara); e.info.triangles = ren.info.render.triangles; e.info.calls = ren.info.render.calls; ren.shadowMap.autoUpdate = false;
      brillo.uniforms.corte.value = 1.5 - .75 * est.noche; let de = escena; for (const t of baja) { brillo.uniforms.m.value = de.texture; px(brillo.uniforms.px.value, de); corre(brillo, t); brillo.uniforms.corte.value = 0; de = t; }
      for (let i = N - 2; i >= 0; i--) { suma.uniforms.m.value = de.texture; suma.uniforms.b.value = baja[i].texture; px(suma.uniforms.px.value, de); corre(suma, sube[i]); de = sube[i]; }
      U.m.value = escena.texture; U.b.value = de.texture; U.vel.value = est.vel; U.nitro.value = est.nitro; U.noche.value = est.noche; U.golpe.value = est.golpe; U.fuerza.value = .045 + .05 * est.noche; U.sem.value = (U.sem.value + 5.588) % 64; corre(final, null); ren.shadowMap.autoUpdate = auto;
    } };
  return e;
}
