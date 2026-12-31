// Show de año nuevo desde el Alto de Boquerón: cuenta regresiva, drones, pólvora y reflectores sobre Pereira y Dosquebradas.
// Se lanza con el botón "Viaja al fin del año" o solo, a la medianoche del 31 de diciembre y del 1, 2 y 3 de enero (hora del jugador).
// Todo es procedural: partículas en la CPU (un solo dibujo para la pólvora y otro para los drones) y sonido con Web Audio.
import * as THREE from 'three';

const DIAS_AUTO = [[11, 31], [0, 1], [0, 2], [0, 3]];        // [mes, día] en que el show arranca solo a medianoche
const VISIBLE_HASTA = [0, 6];                                  // el botón se ve en diciembre y hasta el 6 de enero
const S_MIRADOR = 3870;                                         // el punto más alto del circuito, en el mirador de El Tambo
const PRE = 12, FIN = 167;                                      // segundos antes de la medianoche y duración después (2:47)
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const azar = (a, b) => a + Math.random() * (b - a);
const elige = l => l[Math.random() * l.length | 0];
const suave = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };

export const botonVisible = (d = new Date()) => d.getMonth() === 11 || (d.getMonth() === VISIBLE_HASTA[0] && d.getDate() <= VISIBLE_HASTA[1]);
const anos = (d = new Date()) => { const nuevo = d.getMonth() === 11 ? d.getFullYear() + 1 : d.getFullYear(); return { viejo: nuevo - 1, nuevo }; };

// ---- colores
const C = {
  oro: [1, .72, .28], rojo: [1, .18, .12], verde: [.25, 1, .45], azul: [.3, .55, 1], violeta: [.75, .35, 1], blanco: [1, .97, .92],
  rosa: [1, .4, .75], cian: [.3, .95, 1], ambar: [1, .55, .12], amarillo: [1, .9, .2], plata: [.85, .9, 1],
};
const PALETA = [C.oro, C.rojo, C.verde, C.azul, C.violeta, C.blanco, C.rosa, C.cian, C.ambar, C.amarillo];

// ---- material de puntos brillantes: tamaño en metros, color HDR y alfa por punto
function materialPuntos(minPx) {
  return new THREE.ShaderMaterial({
    uniforms: { escala: { value: 400 }, minPx: { value: minPx } },
    vertexShader: `attribute float tam; attribute float alfa; attribute vec3 tinte; uniform float escala, minPx; varying vec3 vC; varying float vA;
      void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * mv;
        float px = tam * escala / max(1., -mv.z); float p = max(px, minPx); vA = alfa * min(1., px / minPx + .35); vC = tinte;
        gl_PointSize = min(p, 90.); if (alfa < .003) gl_PointSize = 0.; }`,
    fragmentShader: `varying vec3 vC; varying float vA;
      void main(){ vec2 q = gl_PointCoord - .5; float d = dot(q, q) * 4.; float a = (exp(-d * 5.) + .55 * exp(-d * 28.)) * vA; if (a < .004) discard; gl_FragColor = vec4(vC * (1. + .9 * exp(-d * 30.)), a); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false,
  });
}
function nubePuntos(n, minPx) {
  const g = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), tinte = new Float32Array(n * 3), tam = new Float32Array(n), alfa = new Float32Array(n);
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('tinte', new THREE.BufferAttribute(tinte, 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('tam', new THREE.BufferAttribute(tam, 1).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('alfa', new THREE.BufferAttribute(alfa, 1).setUsage(THREE.DynamicDrawUsage));
  const p = new THREE.Points(g, materialPuntos(minPx)); p.frustumCulled = false; p.renderOrder = 5;
  return { p, pos, tinte, tam, alfa, g };
}
const marca = g => { for (const k of ['position', 'tinte', 'tam', 'alfa']) g.attributes[k].needsUpdate = true; };

// ---- pólvora: chispas con vida, arrastre y gravedad; los cohetes suben dejando estela y estallan
function crearPolvora(n) {
  const N = nubePuntos(n, 1.6), vel = new Float32Array(n * 3), base = new Float32Array(n * 3), vida = new Float32Array(n), dur = new Float32Array(n), roce = new Float32Array(n), peso = new Float32Array(n), tipo = new Uint8Array(n), t0 = new Float32Array(n);
  // dos reservas: las estrellas de cada estallido y las chispitas de las estelas, para que las estelas no borren estrellas vivas
  const nE = n * .55 | 0; let sigE = 0, sigR = nE, reloj = 0; const cohetes = [];
  function chispa(x, y, z, vx, vy, vz, col, d, t, r = 1.4, g = 10, ti = 0, estela = false) {
    let i; if (estela) { i = sigR; sigR = sigR + 1 >= n ? nE : sigR + 1; } else { i = sigE; sigE = (sigE + 1) % nE; } const k = i * 3;
    N.pos[k] = x; N.pos[k + 1] = y; N.pos[k + 2] = z; vel[k] = vx; vel[k + 1] = vy; vel[k + 2] = vz;
    base[k] = col[0]; base[k + 1] = col[1]; base[k + 2] = col[2]; vida[i] = dur[i] = d; N.tam[i] = t; roce[i] = r; peso[i] = g; tipo[i] = ti; t0[i] = Math.random() * 6;
  }
  // tipos de chispa: 0 normal, 1 deja estela, 2 destella (estrobo), 3 sauce dorado (estela larga y lenta)
  function estalla(x, y, z, forma, col, col2, R, ctx) {
    const cuantas = ctx.chispas, v0 = R * 1.55;
    if (forma === 'anillo' || forma === 'corazon' || forma === 'doble') {
      const e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
      if (forma === 'corazon') { e1.copy(ctx.derecha); e2.set(0, 1, 0); } else { e1.set(azar(-1, 1), azar(-.3, .3), azar(-1, 1)).normalize(); e2.crossVectors(e1, new THREE.Vector3(azar(-1, 1), 1, azar(-1, 1)).normalize()).normalize(); }
      const m = forma === 'corazon' ? cuantas * .8 | 0 : cuantas * .55 | 0;
      for (let j = 0; j < m; j++) {
        const a = j / m * Math.PI * 2; let u, w;
        if (forma === 'corazon') { u = 16 * Math.sin(a) ** 3 / 17; w = (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 17; } else { u = Math.cos(a); w = Math.sin(a); }
        const s = v0 * azar(.97, 1.03);
        chispa(x, y, z, (e1.x * u + e2.x * w) * s, (e1.y * u + e2.y * w) * s, (e1.z * u + e2.z * w) * s, forma === 'doble' && j % 2 ? col2 : col, azar(2.2, 2.9), 10, 1.5, 6, 0);
      }
      if (forma !== 'doble') return;
    }
    const sauce = forma === 'sauce', palma = forma === 'palma', estrobo = forma === 'estrobo', crisa = forma === 'crisantemo';
    const m = palma ? 18 : sauce ? cuantas * .7 | 0 : cuantas;
    for (let j = 0; j < m; j++) {
      const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, rr = Math.sqrt(1 - u * u), s = v0 * (palma ? azar(.9, 1.1) : Math.cbrt(azar(.75, 1)));
      const c = forma === 'mezcla' ? (j % 2 ? col2 : col) : col;
      if (sauce) chispa(x, y, z, rr * Math.cos(a) * s * .75, u * s * .75 + 8, rr * Math.sin(a) * s * .75, C.oro, azar(4.2, 5.6), 9, 1.9, 5, 3);
      else if (palma) chispa(x, y, z, rr * Math.cos(a) * s, Math.abs(u) * s * .6 + 10, rr * Math.sin(a) * s, col, azar(2.6, 3.2), 15, 1.3, 9, 1);
      else chispa(x, y, z, rr * Math.cos(a) * s, u * s, rr * Math.sin(a) * s, c, azar(1.7, 2.6) * (estrobo ? 1.4 : 1), estrobo ? 8 : 11, 1.5, 8, estrobo ? 2 : crisa ? 1 : 0);
    }
    // destello del centro
    for (let j = 0; j < 14; j++) chispa(x, y, z, azar(-12, 12), azar(-12, 12), azar(-12, 12), C.blanco, azar(.25, .5), 22, 3, 0, 0, true);
  }
  return {
    puntos: N.p,
    cohete(x, y, z, alto, opc) { cohetes.push({ ...opc, x, y, z, y1: alto, t: 0, fuse: opc.fuse || azar(1.6, 2.3), vx: azar(-4, 4), vz: azar(-4, 4), y0: y }); },
    estalla,
    get vivos() { return cohetes.length; },
    paso(dt, ctx) {
      reloj += dt;
      for (let i = cohetes.length - 1; i >= 0; i--) {
        const c = cohetes[i]; c.t += dt; const f = Math.min(1, c.t / c.fuse), e = 1 - (1 - f) ** 2.2, ny = c.y0 + (c.y1 - c.y0) * e;
        c.x += c.vx * dt; c.z += c.vz * dt;
        const pasos = Math.floor(ctx.estela * dt + Math.random()); for (let j = 0; j < pasos; j++) chispa(c.x + azar(-.6, .6), c.y + (ny - c.y) * j / pasos, c.z + azar(-.6, .6), azar(-2, 2), azar(-8, -2), azar(-2, 2), C.ambar, azar(.35, .8), 3.6, 2, 6, 0, true);
        c.y = ny;
        if (f >= 1) { cohetes.splice(i, 1); estalla(c.x, c.y, c.z, c.forma, c.col, c.col2, c.R, ctx); ctx.alEstallar?.(c); }
      }
      const P = N.pos, A = N.alfa, T = N.tinte;
      for (let i = 0; i < n; i++) {
        if (vida[i] <= 0) { if (A[i]) A[i] = 0; continue; }
        const k = i * 3, fr = Math.exp(-roce[i] * dt);
        vel[k] *= fr; vel[k + 1] = vel[k + 1] * fr - peso[i] * dt; vel[k + 2] *= fr;
        P[k] += vel[k] * dt; P[k + 1] += vel[k + 1] * dt; P[k + 2] += vel[k + 2] * dt;
        vida[i] -= dt; const r = vida[i] / dur[i], ti = tipo[i];
        let a = r < .3 ? r / .3 : 1; let br = 1.6 + 1.4 * r;
        if (ti === 2) { const on = Math.sin((reloj + t0[i]) * 38) > .2; a *= r < .7 ? (on ? 1 : .05) : 1; br = 3; }
        if (ti === 3) { br = .9 + 1.6 * r; }
        A[i] = a;
        // las chispas se enfrían de blanco a su color
        const cal = Math.max(0, (r - .82) / .18);
        T[k] = (base[k] + (1 - base[k]) * cal) * br; T[k + 1] = (base[k + 1] + (1 - base[k + 1]) * cal) * br; T[k + 2] = (base[k + 2] + (1 - base[k + 2]) * cal) * br;
        if ((ti === 1 || ti === 3) && Math.random() < (ti === 3 ? 3.5 : 3) * dt * ctx.rastro) chispa(P[k], P[k + 1], P[k + 2], vel[k] * .1, vel[k + 1] * .1 - 1, vel[k + 2] * .1, ti === 3 ? C.ambar : base.subarray(k, k + 3), ti === 3 ? azar(1, 1.6) : azar(.4, .8), ti === 3 ? 4.6 : 3.6, 2.2, ti === 3 ? 3 : 7, 0, true);
      }
      marca(N.g);
    },
    limpia() { cohetes.length = 0; vida.fill(0); N.alfa.fill(0); marca(N.g); },
  };
}

// ---- drones: cada uno vuela hacia su lugar en la figura del momento
function crearDrones(n) {
  const N = nubePuntos(n, 2.2), meta = new Float32Array(n * 3), colMeta = new Float32Array(n * 3), col = new Float32Array(n * 3), fase = new Float32Array(n);
  for (let i = 0; i < n; i++) { fase[i] = Math.random() * 6.28; N.tam[i] = 6.5; }
  const lienzo = document.createElement('canvas'), cx = lienzo.getContext('2d', { willReadFrequently: true });
  // puntos 2D (x, y en metros, centro 0,0) de un texto
  function deTexto(lineas, alto, ancho) {
    const W = 420, H = 210; lienzo.width = W; lienzo.height = H; cx.clearRect(0, 0, W, H); cx.fillStyle = '#fff'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
    const L = Array.isArray(lineas) ? lineas : [lineas], fs = Math.min(H / L.length * .86, 200);
    cx.font = `800 ${fs}px "Barlow Condensed","Arial Narrow",sans-serif`;
    let maxW = 0; for (const l of L) maxW = Math.max(maxW, cx.measureText(l).width);
    const esc = Math.min(1, W * .94 / maxW); cx.save(); cx.translate(W / 2, H / 2); cx.scale(esc, 1);
    L.forEach((l, j) => cx.fillText(l, 0, (j - (L.length - 1) / 2) * fs * .98)); cx.restore();
    return muestrea(W, H, alto, ancho);
  }
  function deDibujo(f, alto, ancho) { const W = 420, H = 210; lienzo.width = W; lienzo.height = H; cx.clearRect(0, 0, W, H); cx.fillStyle = '#fff'; cx.strokeStyle = '#fff'; f(cx, W, H); return muestrea(W, H, alto, ancho); }
  function muestrea(W, H, alto, ancho) {
    const d = cx.getImageData(0, 0, W, H).data; let x0 = W, x1 = 0, y0 = H, y1 = 0; const L = [];
    for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) if (d[(y * W + x) * 4 + 3] > 128) { L.push(x, y); if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const e = Math.min(alto / Math.max(1, y1 - y0), ancho / Math.max(1, x1 - x0)), mx = (x0 + x1) / 2, my = (y0 + y1) / 2, P = [];
    for (let i = 0; i < L.length; i += 2) P.push([(L[i] - mx) * e, -(L[i + 1] - my) * e]);
    for (let i = P.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [P[i], P[j]] = [P[j], P[i]]; }
    return P;
  }
  let fig = null, colorDe = null, vel = 4;
  return {
    puntos: N.p, deTexto, deDibujo,
    /** fig: lista [x, y] o función (i, t) → [x, y, z]; colorDe(i, x, y, t) → [r, g, b] */
    forma(f, cfn, rapidez = 3.5) { fig = f; colorDe = cfn; vel = rapidez; },
    coloca(origen, der, arriba, fondo) { // pone a todos en su sitio sin volar (al arrancar)
      for (let i = 0; i < n; i++) { const k = i * 3; N.pos[k] = origen.x + azar(-260, 260); N.pos[k + 1] = origen.y - 150 + azar(-20, 20); N.pos[k + 2] = origen.z + azar(-60, 60); N.alfa[i] = 0; col[k] = col[k + 1] = col[k + 2] = 0; }
    },
    paso(dt, t, origen, der, arriba, fondo, brillo) {
      if (!fig) return; const P = N.pos;
      for (let i = 0; i < n; i++) {
        const k = i * 3; let x, y, z = 0;
        if (typeof fig === 'function') [x, y, z] = fig(i, t, n); else { const q = fig[i % fig.length]; x = q[0]; y = q[1]; z = i >= fig.length ? 1.5 : 0; }
        const c = colorDe(i, x, y, t);
        meta[k] = origen.x + der.x * x + arriba.x * y + fondo.x * z; meta[k + 1] = origen.y + der.y * x + arriba.y * y + fondo.y * z; meta[k + 2] = origen.z + der.z * x + arriba.z * y + fondo.z * z;
        const f = 1 - Math.exp(-vel * dt * (.7 + .6 * ((i * 7919) % 97) / 97));
        P[k] += (meta[k] - P[k]) * f; P[k + 1] += (meta[k + 1] - P[k + 1]) * f; P[k + 2] += (meta[k + 2] - P[k + 2]) * f;
        const fc = 1 - Math.exp(-5 * dt); col[k] += (c[0] - col[k]) * fc; col[k + 1] += (c[1] - col[k + 1]) * fc; col[k + 2] += (c[2] - col[k + 2]) * fc;
        const tw = .85 + .15 * Math.sin(t * 3 + fase[i]);
        N.tinte[k] = col[k] * 2.2 * tw; N.tinte[k + 1] = col[k + 1] * 2.2 * tw; N.tinte[k + 2] = col[k + 2] * 2.2 * tw; N.alfa[i] = brillo;
      }
      marca(N.g);
    },
    apaga() { N.alfa.fill(0); marca(N.g); fig = null; },
  };
}

// ---- reflectores desde la ciudad
function crearReflectores(n) {
  const G = new THREE.Group(), geo = new THREE.CylinderGeometry(70, 4, 1600, 20, 1, true); geo.translate(0, 800, 0);
  const mat = new THREE.ShaderMaterial({
    uniforms: { brillo: { value: 0 }, color: { value: new THREE.Color(.55, .65, 1) } },
    vertexShader: 'varying float h; varying vec3 n, v; void main(){ h = position.y / 1600.; vec4 mv = modelViewMatrix * vec4(position,1.); n = normalize(normalMatrix * normal); v = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform float brillo; uniform vec3 color; varying float h; varying vec3 n, v; void main(){ float borde = pow(1. - abs(dot(n, v)), 1.6); float a = brillo * (1. - h) * (1. - h) * (.25 + .75 * (1. - borde)) * .22; gl_FragColor = vec4(color, a); }',
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, toneMapped: false,
  });
  const haces = []; for (let i = 0; i < n; i++) { const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = 4; G.add(m); haces.push({ m, f: Math.random() * 6.28, v: azar(.25, .5) }); }
  return {
    G, mat,
    pon(sitios) { haces.forEach((h, i) => { const s = sitios[i % sitios.length]; h.m.position.set(s[0] + azar(-200, 200), s[1], s[2] + azar(-200, 200)); }); },
    paso(t, b) { mat.uniforms.brillo.value = b; G.visible = b > .01; for (const h of haces) { h.m.rotation.z = Math.sin(t * h.v + h.f) * .45; h.m.rotation.x = Math.cos(t * h.v * .8 + h.f * 1.3) * .3; } },
  };
}

// ---- sonido: silbidos, estallidos, crepitar y un tic por segundo; todo sintetizado
function crearSonido() {
  let ac = null, sal = null, ruido = null, on = true, vol = 1;
  function abre() {
    if (ac) return ac; const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    ac = new AC(); sal = ac.createDynamicsCompressor(); sal.threshold.value = -16; sal.ratio.value = 6; const g = ac.createGain(); g.gain.value = .9; sal.connect(g); g.connect(ac.destination); sal._g = g;
    const b = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; ruido = b; return ac;
  }
  const listo = () => on && ac && ac.state === 'running';
  function golpe(cuando, fuerza, lejos) { // estallido: ruido grave con caída larga
    if (!listo()) return; const t = ac.currentTime + cuando, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = ruido; s.playbackRate.value = azar(.55, .8); f.type = 'lowpass'; f.frequency.setValueAtTime(lejos ? 500 : 1600, t); f.frequency.exponentialRampToValueAtTime(90, t + 1.4);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(fuerza * vol, t + .012); g.gain.exponentialRampToValueAtTime(.001, t + (lejos ? 1.8 : 2.4));
    s.connect(f); f.connect(g); g.connect(sal); s.start(t, Math.random()); s.stop(t + 2.6);
  }
  function crepita(cuando, dur, fuerza) {
    if (!listo()) return; const n = dur * 40 | 0;
    for (let i = 0; i < n; i++) { const t = ac.currentTime + cuando + Math.random() * dur, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = ruido; f.type = 'highpass'; f.frequency.value = azar(2500, 6000); g.gain.setValueAtTime(fuerza * vol * azar(.3, 1), t); g.gain.exponentialRampToValueAtTime(.001, t + .03); s.connect(f); f.connect(g); g.connect(sal); s.start(t, Math.random()); s.stop(t + .05); }
  }
  function silba(dur) {
    if (!listo()) return; const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(azar(700, 900), t); o.frequency.exponentialRampToValueAtTime(azar(2200, 3200), t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.035 * vol, t + .1); g.gain.linearRampToValueAtTime(0, t + dur); o.connect(g); g.connect(sal); o.start(t); o.stop(t + dur + .05);
  }
  function tic(agudo) {
    if (!listo()) return; const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.value = agudo ? 1320 : 880;
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.22 * vol, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + (agudo ? 1.2 : .35)); o.connect(g); g.connect(sal); o.start(t); o.stop(t + 1.3);
  }
  // "Auld Lang Syne" (melodía tradicional escocesa, de dominio público) en caja de música, muy suave
  const MEL = [[67, 1], [72, 1.5], [72, .5], [72, 1], [76, 1], [74, 1.5], [72, .5], [74, 1], [76, .5], [74, .5], [72, 1.5], [72, .5], [76, 1], [79, 1], [81, 3], [81, 1], [79, 1.5], [76, .5], [76, 1], [72, 1], [74, 1.5], [72, .5], [74, 1], [76, .5], [74, .5], [72, 1.5], [69, .5], [69, 1], [67, 1], [72, 3]];
  function melodia(cuando) {
    if (!listo()) return; let t = ac.currentTime + cuando; const b = .52;
    for (const [m, d] of MEL) { const fr = 440 * 2 ** ((m - 69) / 12); for (const [mul, a] of [[1, .07], [2, .025], [3, .012]]) { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = fr * mul; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(a * vol, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + d * b * 2.2); o.connect(g); g.connect(sal); o.start(t); o.stop(t + d * b * 2.3); } t += d * b; }
  }
  let fuente = null;
  function cancion(buffer, desde) { // la canción que el jugador eligió en su equipo
    para(); if (!ac || !buffer) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buffer; g.gain.value = .8 * vol; s.connect(g); g.connect(sal); s.start(0, Math.max(0, desde)); fuente = s;
  }
  function para() { if (fuente) { try { fuente.stop(); } catch { } fuente = null; } }
  async function decodifica(datos) { abre(); return ac ? await ac.decodeAudioData(datos.slice(0)) : null; }
  return {
    abre, golpe, crepita, silba, tic, melodia, cancion, para, decodifica,
    get on() { return on; }, set on(v) { on = v; if (sal) sal._g.gain.value = v ? .9 : 0; },
    set vol(v) { vol = v; },
    reanuda() { abre(); if (ac && ac.state === 'suspended') ac.resume().catch(() => { }); },
    cierra() { para(); if (ac) { ac.close().catch(() => { }); ac = null; } },
  };
}

// ---- pantalla del show
function crearPantalla() {
  const d = document.createElement('div'); d.id = 'showFin'; d.hidden = true; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Show de año nuevo');
  d.innerHTML = `<div class="sfFlash"></div><div class="sfVelo"></div>
    <div class="sfArriba"><span class="sfReloj">11:59:50 p. m.</span><span class="sfFecha"></span></div>
    <div class="sfCuenta" aria-live="assertive"></div>
    <div class="sfTitulo"><small class="sfPre">Bienvenido</small><b class="sfAno"></b><em class="sfSub">Feliz año desde el Alto de Boquerón</em></div>
    <div class="sfViaje"><small>Viajando al</small><b class="sfViajeFecha"></b></div>
    <div class="sfBotones"><button class="sfMusica">Poner mi canción</button><button class="sfSon">Silenciar</button><button class="sfSaltar">Saltar show</button></div>
    <input class="sfArchivo" type="file" accept="audio/*" hidden>`;
  document.body.append(d);
  const q = s => d.querySelector(s);
  return { d, flash: q('.sfFlash'), velo: q('.sfVelo'), reloj: q('.sfReloj'), fecha: q('.sfFecha'), cuenta: q('.sfCuenta'), titulo: q('.sfTitulo'), pre: q('.sfPre'), ano: q('.sfAno'), sub: q('.sfSub'), viaje: q('.sfViaje'), viajeFecha: q('.sfViajeFecha'), son: q('.sfSon'), saltar: q('.sfSaltar'), musica: q('.sfMusica'), archivo: q('.sfArchivo') };
}

/**
 * ctx: { esc, punto, suelo (terreno en cualquier parte), movil, pr() (pixeles por punto del lienzo), alEmpezar(), alTerminar(guardado) }
 * El juego llama paso(dt) y camara(dt, cam, mira) en cada cuadro mientras `activo` sea verdadero.
 */
export function crearShow({ esc, punto, suelo, movil, pr = () => 1, alEmpezar, alTerminar }) {
  const polvora = crearPolvora(movil ? 3200 : 7000), drones = crearDrones(movil ? 380 : 760), refl = crearReflectores(movil ? 4 : 7), son = crearSonido(), ui = crearPantalla();
  const G = new THREE.Group(); G.name = 'showAnoNuevo'; G.visible = false; G.add(polvora.puntos, drones.puntos, refl.G); esc.add(G);
  // geometría del mirador: lado del valle, dirección hacia las dos ciudades y zonas de lanzamiento
  const M = punto(S_MIRADOR, 0, 0), DOSQ = new THREE.Vector3(-3300, -200, 1700), PEI = new THREE.Vector3(-5700, -240, 4700);
  const mira = new THREE.Vector3().subVectors(DOSQ, M).setY(0).normalize().lerp(new THREE.Vector3().subVectors(PEI, M).setY(0).normalize(), .45).normalize();
  const a = punto(S_MIRADOR, 12, 0), b = punto(S_MIRADOR, -12, 0), ladoValle = a.clone().sub(M).dot(mira) > b.clone().sub(M).dot(mira) ? 1 : -1;
  const der = new THREE.Vector3().crossVectors(mira, new THREE.Vector3(0, 1, 0)).normalize(), arriba = new THREE.Vector3(0, 1, 0);
  const alto = (x, z, def) => { const h = suelo(x, z); return Number.isFinite(h) ? h : def; };
  const zona = (dist, lat, def) => { const x = M.x + mira.x * dist + der.x * lat, z = M.z + mira.z * dist + der.z * lat; return new THREE.Vector3(x, alto(x, z, def), z); };
  const CENTRO_DRONES = zona(720, 0, 0).setY(M.y + 95), fondoDrones = mira.clone().negate();
  const sitios = [[DOSQ.x, DOSQ.y, DOSQ.z], [PEI.x, PEI.y, PEI.z], [-4400, -220, 3100], [DOSQ.x - 600, DOSQ.y, DOSQ.z + 900]];
  refl.pon(sitios);
  const ctxP = { chispas: movil ? 90 : 170, estela: movil ? 90 : 200, rastro: movil ? .5 : 1, derecha: der, alEstallar: c => { flashea(c.lejos ? .12 : .32, c.col); son.golpe(c.lejos ? .9 : .35, c.lejos ? .45 : .9, c.lejos); if (c.forma === 'estrobo' || c.forma === 'sauce') son.crepita(1.1, 1.6, .05); } };

  let activo = false, t = 0, fin = FIN, mediaNoche = 0, titFinal = false, ultimaMelodia = -1e9, guardado = null, ultimoTic = 99, nuevo = 2027, viejo = 2026, flash = 0, flashCol = [1, 1, 1], ultimaForma = '', auto = false, siguienteSalva = 0;
  function flashea(f, c) { if (f > flash) { flash = f; flashCol = c; } }
  const fmtHora = s => { const x = ((s % 86400) + 86400) % 86400, H = x / 3600 | 0, m = (x / 60 | 0) % 60, ss = x % 60 | 0; return `${H % 12 || 12}:${String(m).padStart(2, '0')}:${String(ss).padStart(2, '0')} ${H < 12 ? 'a. m.' : 'p. m.'}`; };

  // ---- salvas de pólvora
  function lanza(forma, col, col2, opc = {}) {
    // a los lados de los drones, o por encima de ellos, para no taparlos
    const centro = Math.random() < .3, lejos = !!opc.lejos, base = lejos ? elige([DOSQ, PEI, new THREE.Vector3(-4400, -220, 3100)]) : zona(azar(1050, 1700), centro ? azar(-250, 250) : (Math.random() < .5 ? -1 : 1) * azar(300, 820), -120);
    const x = base.x + (lejos ? azar(-500, 500) : 0), z = base.z + (lejos ? azar(-500, 500) : 0), y0 = lejos ? base.y : base.y;
    const y1 = lejos ? base.y + azar(170, 300) : opc.alto ?? (centro ? azar(M.y + 300, M.y + 420) : azar(M.y + 60, M.y + 330));
    const R = (opc.R || azar(115, 175)) * (lejos ? 1.2 : 1);
    if (!lejos) son.silba(1.6);
    polvora.cohete(x, y0, z, y1, { forma, col, col2: col2 || elige(PALETA), R, lejos, fuse: opc.fuse });
  }
  const FORMAS = ['peonia', 'crisantemo', 'mezcla', 'anillo', 'sauce', 'palma', 'estrobo', 'doble'];
  function salva(n, formas = FORMAS, opc = {}) { for (let i = 0; i < n; i++) setTimeoutShow(azar(0, opc.en || 1.2), () => lanza(elige(formas), elige(PALETA), null, opc)); }
  const pendientes = []; function setTimeoutShow(dt, f) { pendientes.push({ t: t + dt, f }); }

  // ---- guion: figuras de los drones por tiempo (t = 0 es la medianoche)
  const figs = {};
  function prepara() {
    const A = 175, W = 380;
    figs.viejo = drones.deTexto(String(viejo), A, W); figs.nuevo = drones.deTexto(String(nuevo), A * 1.15, W * 1.1);
    for (let i = 1; i <= 10; i++) figs[i] = drones.deTexto(String(i), A, W);
    figs.feliz = drones.deTexto(['FELIZ', 'AÑO NUEVO'], A * 1.1, W * 1.05);
    figs.boqueron = drones.deTexto(['RETO', 'BOQUERÓN'], A, W * 1.1);
    figs.corazon = drones.deDibujo((c, W2, H2) => { c.beginPath(); for (let i = 0; i <= 200; i++) { const a = i / 200 * Math.PI * 2, x = 16 * Math.sin(a) ** 3, y = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a); c.lineTo(W2 / 2 + x * 5.8, H2 / 2 - y * 5.8); } c.fill(); }, A * 1.05, W);
    figs.gracias = drones.deTexto(['GRACIAS', String(viejo)], A, W);
    figs.pereira = drones.deTexto('PEREIRA', A * .7, W * 1.1); figs.dosq = drones.deTexto(['DOS', 'QUEBRADAS'], A, W * 1.1); figs.santarosa = drones.deTexto(['SANTA', 'ROSA'], A, W);
    figs.estrella = drones.deDibujo((c, W2, H2) => { c.beginPath(); for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 40 : 98; c.lineTo(W2 / 2 + Math.cos(a) * r, H2 / 2 + Math.sin(a) * r); } c.fill(); }, A * 1.1, W);
    figs.moto = drones.deDibujo((c, W2, H2) => { // una moto de carreras de perfil, hecha de luz
      c.lineWidth = 9; c.lineCap = 'round'; c.lineJoin = 'round';
      c.beginPath(); c.arc(W2 * .27, H2 * .68, 36, 0, 7); c.stroke(); c.beginPath(); c.arc(W2 * .73, H2 * .68, 36, 0, 7); c.stroke();
      c.beginPath(); c.moveTo(W2 * .27, H2 * .68); c.lineTo(W2 * .42, H2 * .45); c.lineTo(W2 * .62, H2 * .45); c.lineTo(W2 * .73, H2 * .68); c.stroke();
      c.beginPath(); c.moveTo(W2 * .36, H2 * .42); c.lineTo(W2 * .52, H2 * .3); c.lineTo(W2 * .64, H2 * .33); c.lineTo(W2 * .68, H2 * .42); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(W2 * .62, H2 * .45); c.lineTo(W2 * .7, H2 * .26); c.lineTo(W2 * .78, H2 * .3); c.stroke();
      c.beginPath(); c.arc(W2 * .47, H2 * .22, 15, 0, 7); c.fill();
      c.beginPath(); c.moveTo(W2 * .47, H2 * .27); c.lineTo(W2 * .58, H2 * .38); c.stroke();
    }, A * .95, W);
  }
  const blanco = () => C.blanco, oro = (i) => i % 9 ? C.oro : C.blanco;
  const AZUL = [.02, .1, .7], tricolor = (i, x, y) => y > 0 ? C.amarillo : y > -40 ? AZUL : C.rojo;
  const arcoiris = (i, x, y, tt) => { const h = (x / 330 + tt * .15) % 1; const c = new THREE.Color().setHSL((h + 1) % 1, 1, .6); return [c.r, c.g, c.b]; };
  const esfera = (i, tt, n) => { const u = (i + .5) / n * 2 - 1, a = i * 2.39996 + tt * .6, r = Math.sqrt(1 - u * u) * 120; return [Math.cos(a) * r, u * 120, Math.sin(a) * r]; };
  const bandera = (i, tt, n) => { const cols = Math.ceil(Math.sqrt(n * 2)), fil = Math.ceil(n / cols), cx = i % cols, cy = i / cols | 0, x = (cx / (cols - 1) - .5) * 300, y = (.5 - cy / Math.max(1, fil - 1)) * 160; return [x, y + Math.sin(x * .025 - tt * 3) * 12, Math.sin(x * .02 - tt * 2.4) * 18]; };
  const espiral = (i, tt, n) => { const f = i / n, a = f * Math.PI * 14 + tt * 1.4, r = 30 + f * 130; return [Math.cos(a) * r, (f - .5) * 230, Math.sin(a) * r]; };

  const FIGURAS = [
    ['feliz', 'feliz', arcoiris], ['esfera', esfera, arcoiris, 2.4], ['corazon', 'corazon', () => C.rojo], ['boqueron', 'boqueron', (i, x, y) => y > 0 ? C.rojo : C.blanco],
    ['pereira', 'pereira', (i, x, y, tt) => arcoiris(i, x, y, tt)], ['moto', 'moto', (i, x, y) => y > 30 ? C.cian : C.blanco], ['bandera', bandera, (i, x, y) => tricolor(i, x, y - Math.sin(x * .025 - t * 3) * 12), 2.6],
    ['dosq', 'dosq', () => C.verde], ['estrella', 'estrella', oro], ['espiral', espiral, arcoiris, 2.6], ['santarosa', 'santarosa', () => C.violeta], ['nuevo', 'nuevo', arcoiris], ['gracias', 'gracias', oro],
  ];
  function guion(dt) {
    let nombre, fig, col, vel = 3.5;
    if (t < -10) { nombre = 'viejo'; fig = figs.viejo; col = blanco; vel = 1.6; }
    else if (t < 0) { const s = Math.ceil(-t); nombre = 'c' + s; fig = figs[Math.min(10, s)]; col = s <= 3 ? (() => C.rojo) : blanco; vel = 9; }
    else if (t < 9) { nombre = 'nuevo'; fig = figs.nuevo; col = oro; vel = 5; }
    else if (t < fin - 11) { // las figuras se turnan cada 7,5 s hasta el final, dure lo que dure el show
      const k = Math.floor((t - 9) / 7.5), f = FIGURAS[Math.min(k, FIGURAS.length - 1) === k ? k : (k - FIGURAS.length) % (FIGURAS.length - 1) + 1];
      nombre = f[0] + k; fig = typeof f[1] === 'string' ? figs[f[1]] : f[1]; col = f[2]; vel = f[3] || 3.5;
    }
    else { nombre = 'final'; fig = figs.nuevo; col = oro; vel = 4; }
    if (nombre !== ultimaForma) { ultimaForma = nombre; drones.forma(fig, col, vel); }
    const brillo = suave((t + PRE + 1) / 2) * (1 - suave((t - fin + 2.5) / 2.5));
    drones.paso(dt, t, CENTRO_DRONES, der, arriba, fondoDrones, brillo);

    // pólvora: velas en la cuenta, gran salva a medianoche, oleadas y final
    if (t >= siguienteSalva) {
      if (t < -3) { siguienteSalva = t + azar(1.6, 2.6); if (t > -10) lanza('peonia', elige([C.blanco, C.plata]), null, { R: 60, alto: M.y + azar(20, 80) }); }
      else if (t < 0) { siguienteSalva = 0; }
      else if (t < 1) { salva(movil ? 9 : 14, ['peonia', 'crisantemo', 'mezcla', 'anillo', 'doble'], { en: .5, fuse: 1.1 }); salva(4, ['sauce'], { en: .8, fuse: 1.4, alto: M.y + 250 }); salva(5, FORMAS, { lejos: true, en: 2 }); siguienteSalva = 2; }
      else if (t < fin - 14) { const fuerte = (t % 15) > 11; siguienteSalva = t + (fuerte ? azar(.2, .4) : azar(.45, .9)); lanza(elige(FORMAS), elige(PALETA)); if (Math.random() < .35) lanza(elige(FORMAS), elige(PALETA), null, { lejos: true }); if (ultimaForma.startsWith('corazon') && Math.random() < .5) lanza('corazon', C.rosa, null, { R: 90 }); }
      else if (t < fin - 4) { siguienteSalva = t + azar(.12, .28); lanza(elige(FORMAS), elige(PALETA)); if (Math.random() < .5) lanza(elige(['sauce', 'estrobo', 'crisantemo']), elige(PALETA)); if (Math.random() < .3) lanza(elige(FORMAS), elige(PALETA), null, { lejos: true }); }
      else siguienteSalva = 1e9;
    }
    for (let i = pendientes.length - 1; i >= 0; i--) if (t >= pendientes[i].t) { const p = pendientes.splice(i, 1)[0]; p.f(); }
    polvora.paso(dt, ctxP);
    refl.paso(t, t < 0 ? suave((t + 8) / 4) * .5 : (1 - suave((t - fin + 4) / 3)));
  }

  // ---- cámara: tomas encadenadas con transición suave
  const cp = new THREE.Vector3(), cm = new THREE.Vector3(), tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
  // detrás del vehículo parqueado en el mirador, mirando hacia donde está `objetivo`
  const VEH = punto(S_MIRADOR - 3, ladoValle * 3.1, 0);
  const detras = (objetivo, atras, h) => { const d = tmp2.subVectors(objetivo, VEH).setY(0).normalize(); const p = VEH.clone().addScaledVector(d, -atras); p.y = Math.max(VEH.y, alto(p.x, p.z, VEH.y)) + h; return p; };
  const TOMAS_BASE = [
    { t: -PRE, pos: () => detras(CENTRO_DRONES, 9, 2.4), mir: () => CENTRO_DRONES.clone().setY(CENTRO_DRONES.y - 55), fov: 46 },
    { t: -1.5, pos: () => detras(CENTRO_DRONES, 7, 3.2), mir: () => CENTRO_DRONES.clone().setY(CENTRO_DRONES.y - 10), fov: 58 },
    { t: 8, pos: () => M.clone().addScaledVector(mira, -30).setY(M.y + 45), mir: () => zona(1500, 0, 0).setY(M.y + 230), fov: 64 },
    { t: 18, pos: () => CENTRO_DRONES.clone().addScaledVector(mira, -330).addScaledVector(der, 120).setY(CENTRO_DRONES.y - 10), mir: () => CENTRO_DRONES.clone(), fov: 58 },
    { t: 34, pos: () => CENTRO_DRONES.clone().addScaledVector(mira, -430).addScaledVector(der, -90).setY(CENTRO_DRONES.y + 25), mir: () => CENTRO_DRONES.clone().setY(CENTRO_DRONES.y + 15), fov: 58 },
    { t: 48, pos: () => detras(CENTRO_DRONES, 6.5, 1.8).addScaledVector(der, -3), mir: () => CENTRO_DRONES.clone().setY(CENTRO_DRONES.y - 20), fov: 60 },
    { t: 58, pos: () => M.clone().addScaledVector(mira, -55).setY(M.y + 30), mir: () => zona(1300, 0, 0).setY(M.y + 240), fov: 70 },
  ];
  // las tomas del medio se repiten cada 13 s hasta la toma final, 16 s antes de terminar
  let TOMAS = TOMAS_BASE;
  function armaTomas() {
    const [a, b, c, d, e, f, g] = TOMAS_BASE, ciclo = [d, e, f, c], L = [a, b, c];
    for (let tt = 18, i = 0; tt < fin - 18; tt += 13, i++) L.push({ ...ciclo[i % 4], t: tt });
    L.push({ ...g, t: fin - 16 }); TOMAS = L;
  }
    function toma(tt, pos, mir) {
    let i = 0; while (i < TOMAS.length - 1 && tt >= TOMAS[i + 1].t) i++;
    const A = TOMAS[i], B = TOMAS[i + 1], dur = B ? B.t - A.t : 20, f = (tt - A.t) / dur;
    pos.copy(A.pos()); mir.copy(A.mir()); let fov = A.fov;
    // empuje lento dentro de la toma
    pos.addScaledVector(tmp.subVectors(mir, pos).normalize(), Math.min(1, f) * (A.empuje ?? 4));
    if (B) { const m = suave((tt - (B.t - 2.2)) / 2.2); if (m > 0) { pos.lerp(B.pos(), m); mir.lerp(B.mir(), m); fov += (B.fov - fov) * m; } }
    return fov;
  }

  // ---- canción propia: el jugador la elige en su equipo y se guarda solo en este navegador
  let cancion = null; // { buffer, nombre }
  const BD = 'boqueron-show', abreBD = () => new Promise((ok, no) => { const q = indexedDB.open(BD, 1); q.onupgradeneeded = () => q.result.createObjectStore('cancion'); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
  const guardaBD = async v => { try { const d = await abreBD(); d.transaction('cancion', 'readwrite').objectStore('cancion').put(v, 'una'); } catch { } };
  const leeBD = async () => { try { const d = await abreBD(); return await new Promise(ok => { const q = d.transaction('cancion').objectStore('cancion').get('una'); q.onsuccess = () => ok(q.result); q.onerror = () => ok(null); }); } catch { return null; } };
  async function ponCancion(datos, nombre) {
    try { const buffer = await son.decodifica(datos); if (!buffer) return false; cancion = { buffer, nombre }; pinMusica(); if (activo) { fin = Math.max(30, buffer.duration + 1.5); armaTomas(); if (t >= 0) son.cancion(buffer, t); } return true; } catch { return false; }
  }
  const pinMusica = () => { ui.musica.textContent = cancion ? 'Quitar mi canción' : 'Poner mi canción'; ui.musica.title = cancion ? cancion.nombre : 'Elige un archivo de audio de tu equipo; no se sube a ningún lado'; };
  ui.musica.addEventListener('click', e => { e.currentTarget.blur(); if (cancion) { cancion = null; son.para(); guardaBD(null); pinMusica(); if (activo) { fin = Math.max(t + 20, FIN); armaTomas(); } } else ui.archivo.click(); });
  ui.archivo.addEventListener('change', async () => { const f = ui.archivo.files[0]; ui.archivo.value = ''; if (!f) return; const datos = await f.arrayBuffer(); if (await ponCancion(datos, f.name)) guardaBD({ datos, nombre: f.name }); });
  leeBD().then(v => { if (v?.datos) { cancion = { pendiente: v }; pinMusica(); } });
  async function preparaCancion() { if (cancion?.pendiente) { const v = cancion.pendiente; cancion = null; await ponCancion(v.datos, v.nombre); } }

  function iniciar({ automatico = false, segHastaMedianoche = PRE } = {}) {
    if (activo) return;
    const ahora = new Date(); ({ viejo, nuevo } = anos(ahora)); if (automatico) { viejo = ahora.getMonth() === 11 ? ahora.getFullYear() : ahora.getFullYear() - 1; nuevo = viejo + 1; }
    auto = automatico; prepara(); activo = true; t = -segHastaMedianoche; mediaNoche = Date.now() + segHastaMedianoche * 1000; titFinal = false; ultimoTic = 99; ultimaForma = ''; siguienteSalva = -1e9; pendientes.length = 0; flash = 0;
    son.abre(); son.reanuda(); ui.son.textContent = son.on ? 'Silenciar' : 'Sonido'; ultimaMelodia = -1e9;
    fin = cancion?.buffer ? Math.max(30, cancion.buffer.duration + 1.5) : FIN; armaTomas(); preparaCancion().then(() => { if (activo && cancion?.buffer) { fin = Math.max(30, cancion.buffer.duration + 1.5); armaTomas(); if (t >= 0) son.cancion(cancion.buffer, t); } });
    G.visible = true; polvora.limpia(); drones.coloca(CENTRO_DRONES, der, arriba, fondoDrones);
    ui.d.hidden = false; ui.titulo.classList.remove('ve'); ui.cuenta.textContent = ''; ui.fecha.textContent = `31 de diciembre de ${viejo}`;
    ui.viajeFecha.textContent = `31 de diciembre de ${viejo}, 11:59 p. m.`; ui.viaje.classList.toggle('ve', !automatico); ui.velo.style.opacity = automatico ? 0 : 1;
    document.body.classList.add('enShow');
    guardado = alEmpezar?.() || null;
  }
  function terminar() {
    if (!activo) return; activo = false; son.para(); G.visible = false; polvora.limpia(); drones.apaga(); refl.paso(0, 0);
    ui.d.hidden = true; ui.titulo.classList.remove('ve'); ui.viaje.classList.remove('ve'); document.body.classList.remove('enShow');
    alTerminar?.(guardado); guardado = null;
  }
  ui.saltar.addEventListener('click', e => { terminar(); e.currentTarget.blur(); });
  ui.son.addEventListener('click', e => { son.on = !son.on; if (son.on) son.reanuda(); ui.son.textContent = son.on ? 'Silenciar' : 'Sonido'; e.currentTarget.blur(); });
  addEventListener('keydown', e => { if (activo && e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); terminar(); } }, true);

  // ---- arranque automático a medianoche en las fechas del evento
  const hechos = new Set();
  function vigila(puedeEmpezar) {
    const d = new Date(), mes = d.getMonth(), dia = d.getDate();
    if (!DIAS_AUTO.some(([m, x]) => m === mes && x === dia)) return;
    const falta = (24 * 3600 - (d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds() + d.getMilliseconds() / 1000));
    const clave = `${d.getFullYear()}-${mes}-${dia}`;
    if (falta <= PRE && falta > 1 && !hechos.has(clave) && !activo && puedeEmpezar()) { hechos.add(clave); iniciar({ automatico: true, segHastaMedianoche: falta }); }
  }

  return {
    get activo() { return activo; }, get t() { return t; }, get fin() { return fin; }, iniciar, terminar, vigila, ponCancion,
    set volumen(v) { son.vol = v; }, get sonido() { return son.on; }, set sonido(v) { son.on = v; ui.son.textContent = v ? 'Silenciar' : 'Sonido'; },
    paso(dt) {
      if (!activo) return;
      // la medianoche automática sigue al reloj real; el viaje con el botón cuenta desde que se pulsa
      if (auto) { const n = (Date.now() - mediaNoche) / 1000; dt = Math.min(.1, Math.max(0, n - t)); t = Math.max(n, -PRE); } else t += dt;
      const intro = auto ? 0 : 1 - suave((t + PRE - .9) / 1.1); ui.velo.style.opacity = Math.max(intro, suave((t - fin + 1.2) / 1.2)).toFixed(3);
      if (!auto) ui.viaje.classList.toggle('ve', t < -PRE + 2.1);
      const seg = 86400 + t; ui.reloj.textContent = fmtHora(seg); ui.fecha.textContent = t < 0 ? `31 de diciembre de ${viejo}` : `1 de enero de ${nuevo}`;
      const s = Math.ceil(-t);
      if (t < 0 && t >= -10) { if (s !== ultimoTic) { ultimoTic = s; son.tic(false); ui.cuenta.textContent = s; ui.cuenta.classList.remove('late'); void ui.cuenta.offsetWidth; ui.cuenta.classList.add('late'); } }
      else if (t >= 0 && ultimoTic !== 0) { ultimoTic = 0; son.tic(true); ui.cuenta.textContent = ''; ui.pre.textContent = 'Bienvenido'; ui.ano.textContent = nuevo; ui.sub.textContent = 'Feliz año desde el Alto de Boquerón'; ui.titulo.classList.add('ve'); flashea(.6, C.oro); if (cancion?.buffer) son.cancion(cancion.buffer, t); else { son.melodia(3); ultimaMelodia = t; } }
      if (!cancion?.buffer && t > 0 && t - ultimaMelodia > 48 && t < fin - 20) { ultimaMelodia = t; son.melodia(0); }
      if (t > 7 && t < fin - 8 && ui.titulo.classList.contains('ve')) ui.titulo.classList.remove('ve');
      if (t > fin - 8 && !titFinal) { titFinal = true; ui.pre.textContent = `Adiós ${viejo}`; ui.ano.textContent = nuevo; ui.sub.textContent = 'Gracias por correr en Boquerón'; ui.titulo.classList.add('ve'); }
      guion(dt);
      flash = Math.max(0, flash - dt * 1.6); ui.flash.style.opacity = flash.toFixed(3); ui.flash.style.background = `radial-gradient(ellipse at 40% 35%, rgba(${flashCol.map(v => Math.round(v * 255)).join(',')},.55), transparent 70%)`;
      if (t >= fin) terminar();
    },
    /** Mueve la cámara; devuelve el campo de visión. */
    camara(dt, cam, mir) {
      // en vertical se abre el campo de visión para que quepan las figuras de los drones
      const fov = toma(t, cp, cm) + (innerWidth < innerHeight ? Math.min(26, 26 * (innerHeight / innerWidth - 1)) : 0); cam.position.copy(cp); mir.copy(cm);
      // la escala de los puntos depende del alto de la imagen y del campo de visión
      const e = innerHeight * pr() / 2 / Math.tan(fov * Math.PI / 360) * (innerWidth < innerHeight ? .8 : 1);
      polvora.puntos.material.uniforms.escala.value = e; drones.puntos.material.uniforms.escala.value = e;
      return fov;
    },
    mirador: { s: S_MIRADOR, lado: ladoValle },
    get depura() { let vivas = 0; const A = polvora.puntos.geometry.attributes.alfa.array; for (let i = 0; i < A.length; i++) if (A[i] > 0) vivas++; return { cohetes: polvora.vivos, vivas, siguienteSalva, pendientes: pendientes.length, VEH: VEH.toArray().map(Math.round), M: M.toArray().map(Math.round), det: detras(CENTRO_DRONES, 9, 2.4).toArray().map(Math.round), C: CENTRO_DRONES.toArray().map(Math.round), toma: toma(t, new THREE.Vector3(), new THREE.Vector3()) }; },
  };
}
