// Vegetación procedural: atlas recortado dibujado con canvas y tarjetas con color de vértice.
// Índices de las celdas de 256 px del atlas de 1024 px.
const C = { ancha: 0, fina: 1, guadua: 2, eucalipto: 3, yarumo: 4, palma: 5, platano: 6, helecho: 7, pasto: 8, cafe: 9, araucaria: 10, cortezaClara: 11, cortezaOscura: 12, blanco: 13, flor: 14, bromelia: 15 };
const TAU = Math.PI * 2;

/** Material único para todas las especies. El RGB transparente es verde, nunca negro. */
export function materialEspecies(THREE, azar) {
  const lienzo = document.createElement('canvas'); lienzo.width = lienzo.height = 1024;
  const salida = lienzo.getContext('2d'), R = azar;
  const color = (v, d = 0) => { v = Math.min(250, v + 32); return `rgb(${Math.round(v + d)},${Math.round(Math.min(255, v + 9 + d))},${Math.round(v - 22 + d)})`; };
  const elipse = (g, x, y, rx, ry, a, relleno) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = relleno; g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, TAU); g.fill(); g.restore(); };
  const lanza = (g, a, b, w, relleno) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l * w, ny = dx / l * w;
    g.fillStyle = relleno; g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo((a[0] + b[0]) / 2 + nx, (a[1] + b[1]) / 2 + ny, b[0], b[1]); g.quadraticCurveTo((a[0] + b[0]) / 2 - nx * .7, (a[1] + b[1]) / 2 - ny * .7, a[0], a[1]); g.fill();
  };
  const linea = (g, a, b, w, relleno) => { g.strokeStyle = relleno; g.lineWidth = w; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); };
  const curva = (t, p0, p1, p2) => [ (1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0], (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1] ];

  function racimoAncho(g, fino = false, brillo = false) {
    const hojas = [];
    for (let i = 0; i < (fino ? 850 : 420); i++) {
      const a = R() * TAU, r = Math.sqrt(R()), borde = 1 + .16 * Math.sin(a * 7) + .1 * Math.cos(a * 11);
      const x = 128 + Math.cos(a) * 104 * r * borde, y = 128 + Math.sin(a) * 99 * r * borde;
      hojas.push({ x, y, a: R() * TAU, v: 164 + R() * 83, s: (.7 + R() * .65) * (1.18 - r * .28) });
    }
    hojas.sort((a, b) => a.y - b.y);
    for (const q of hojas) {
      elipse(g, q.x, q.y, (fino ? 5.2 : 9.5) * q.s, (fino ? 2.2 : 4.8) * q.s, q.a, color(q.v));
      if (brillo && R() < .32) linea(g, [q.x - 2, q.y - 1], [q.x + 3, q.y - 2], 1, 'rgb(244,248,226)');
    }
  }

  function guadua(g) {
    g.lineCap = 'round';
    for (let i = 0; i < 21; i++) {
      const x0 = 45 + R() * 166, y0 = 20 + R() * 80, x2 = 12 + R() * 232, y2 = 155 + R() * 88, p0 = [x0, y0], p1 = [x0 + (x2 - x0) * .2, y0 + 65], p2 = [x2, y2];
      g.strokeStyle = color(178); g.lineWidth = 1.4; g.beginPath(); g.moveTo(...p0); g.quadraticCurveTo(...p1, ...p2); g.stroke();
      for (let j = 0; j < 15; j++) {
        const t = .12 + j * .058, p = curva(t, p0, p1, p2), s = j % 2 ? 1 : -1, largo = 15 + R() * 17;
        lanza(g, p, [p[0] + s * largo * (.5 + R() * .5), p[1] + largo], 2.3 + R() * 1.7, color(174 + R() * 72));
      }
    }
  }

  function eucalipto(g) {
    for (let i = 0; i < 18; i++) {
      const x = 25 + R() * 206, y = 10 + R() * 65, largo = 120 + R() * 110;
      linea(g, [x, y], [x + (R() - .5) * 45, y + largo], 1.5, color(176));
      for (let j = 0; j < 12; j++) {
        const t = .1 + j * .073, px = x + Math.sin(t * 3) * 8, py = y + t * largo, s = j % 2 ? 1 : -1;
        lanza(g, [px, py], [px + s * (12 + R() * 20), py + 20 + R() * 19], 2.8 + R() * 2, color(174 + R() * 67, 4));
      }
    }
  }

  function yarumo(g) {
    const centro = [128, 154];
    for (let i = 0; i < 9; i++) {
      const a = i * TAU / 9 - Math.PI / 2, b = a + TAU / 9, am = (a + b) / 2;
      const p0 = [centro[0] + Math.cos(a + .1) * 65, centro[1] + Math.sin(a + .1) * 65], p1 = [centro[0] + Math.cos(am) * 116, centro[1] + Math.sin(am) * 108], p2 = [centro[0] + Math.cos(b - .1) * 65, centro[1] + Math.sin(b - .1) * 65];
      g.fillStyle = color(183 + R() * 48); g.beginPath(); g.moveTo(...centro); g.lineTo(...p0); g.quadraticCurveTo(centro[0] + Math.cos(a) * 93, centro[1] + Math.sin(a) * 90, ...p1); g.quadraticCurveTo(centro[0] + Math.cos(b) * 93, centro[1] + Math.sin(b) * 90, ...p2); g.closePath(); g.fill();
      linea(g, centro, p1, 2, color(226));
    }
    elipse(g, ...centro, 58, 58, 0, color(202));
  }

  function palma(g) {
    const p0 = [128, 246], p1 = [176, 132], p2 = [126, 9];
    g.strokeStyle = color(190); g.lineWidth = 4; g.beginPath(); g.moveTo(...p0); g.quadraticCurveTo(...p1, ...p2); g.stroke();
    for (let j = 0; j < 22; j++) {
      const t = .08 + j * .04, p = curva(t, p0, p1, p2), ancho = 102 * Math.sin(Math.PI * t) ** .65;
      for (const s of [-1, 1]) lanza(g, p, [p[0] + s * ancho, p[1] - 27 - 23 * (1 - t)], 3.1 + 2 * Math.sin(t * Math.PI), color(174 + R() * 71));
    }
  }

  function platano(g) {
    const iz = [], de = [];
    for (let i = 0; i <= 18; i++) {
      const t = i / 18, y = 246 - t * 236, centro = 128 + Math.sin(t * Math.PI) * 17, ancho = 89 * Math.sin(Math.PI * t) ** .62, rasgo = i % 4 === 1 ? .48 : 1;
      iz.push([centro - ancho * (i % 5 === 2 ? .62 : 1), y]); de.push([centro + ancho * rasgo, y]);
    }
    g.fillStyle = color(203); g.beginPath(); g.moveTo(128, 246); for (const p of iz) g.lineTo(...p); for (const p of de.reverse()) g.lineTo(...p); g.closePath(); g.fill();
    linea(g, [128, 246], [128, 9], 4, color(233));
    for (let i = 2; i < 17; i += 2) { linea(g, [128, 246 - i * 12.5], iz[i], 1.5, color(179)); linea(g, [128, 246 - i * 12.5], de[17 - i], 1.5, color(179)); }
  }

  function helecho(g) {
    const p0 = [128, 245], p1 = [161, 135], p2 = [125, 12];
    linea(g, p0, p2, 3, color(196));
    for (let j = 0; j < 21; j++) {
      const t = .07 + j * .043, p = curva(t, p0, p1, p2), ancho = 105 * Math.sin(Math.PI * t) ** .7;
      for (const s of [-1, 1]) {
        const fin = [p[0] + s * ancho, p[1] - 19]; lanza(g, p, fin, 5 * Math.sin(t * Math.PI) + 1.5, color(174 + R() * 69));
        for (let k = 1; k < 5; k++) { const q = [p[0] + (fin[0] - p[0]) * k / 5, p[1] + (fin[1] - p[1]) * k / 5]; elipse(g, q[0], q[1], 5, 2, s * .5, color(182 + R() * 55)); }
      }
    }
  }

  function pasto(g) {
    g.lineCap = 'round';
    for (let i = 0; i < 31; i++) {
      const x = 12 + R() * 232, y = 10 + R() * 161, p0 = [128 + (R() - .5) * 30, 248], p1 = [128 + (x - 128) * .22, 120 + R() * 40], p2 = [x, y];
      g.strokeStyle = color(169 + R() * 75); g.lineWidth = 3 + R() * 5; g.beginPath(); g.moveTo(...p0); g.quadraticCurveTo(...p1, ...p2); g.stroke();
    }
  }

  function araucaria(g) {
    const a = [18, 218], b = [237, 37]; linea(g, a, b, 5, color(178));
    for (let i = 0; i < 25; i++) {
      const t = i / 25, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, l = 29 + 29 * Math.sin(t * Math.PI);
      for (const s of [-1, 1]) {
        g.fillStyle = color(166 + R() * 75); g.beginPath(); g.moveTo(x - 5, y + 3); g.lineTo(x + s * l, y - l * .68); g.lineTo(x + s * 7, y + 8); g.closePath(); g.fill();
      }
    }
  }

  function bromelia(g) {
    for (let i = 0; i < 15; i++) { const a = i * TAU / 15, p = [128, 210], q = [128 + Math.cos(a) * 107, 210 + Math.sin(a) * 150]; lanza(g, p, q, 8, color(173 + R() * 68)); }
  }

  function flor(g) {
    for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1, y = 221 - i * 34; g.fillStyle = color(211 + i * 5); g.beginPath(); g.moveTo(128, y); g.lineTo(128 + s * 85, y - 36); g.lineTo(128 + s * 24, y + 9); g.closePath(); g.fill(); }
  }

  const dibujos = [g => racimoAncho(g), g => racimoAncho(g, true), guadua, eucalipto, yarumo, palma, platano, helecho, pasto, g => racimoAncho(g, false, true), araucaria, null, null, null, flor, bromelia];
  for (let i = 0; i < 16; i++) {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.beginPath(); g.rect(8, 8, 240, 240); g.clip();
    if (i === C.blanco) { g.fillStyle = '#fff'; g.fillRect(8, 8, 240, 240); }
    else if (i === C.cortezaClara || i === C.cortezaOscura) {
      g.fillStyle = i === C.cortezaClara ? 'rgb(225,226,211)' : 'rgb(190,184,168)'; g.fillRect(8, 8, 240, 240);
      for (let j = 0; j < 90; j++) { const x = 8 + R() * 240, y = 8 + R() * 240; linea(g, [x, y], [x + (R() - .5) * 8, y + 12 + R() * 65], .6 + R() * 2, color(145 + R() * 75)); }
    } else dibujos[i](g);
    salida.drawImage(c, (i % 4) * 256, Math.floor(i / 4) * 256);
  }
  const pix = salida.getImageData(0, 0, 1024, 1024);
  for (let i = 0; i < pix.data.length; i += 4) if (pix.data[i + 3] === 0) { pix.data[i] = 120; pix.data[i + 1] = 145; pix.data[i + 2] = 90; }
  salida.putImageData(pix, 0, 0);
  const atlas = new THREE.CanvasTexture(lienzo); atlas.colorSpace = THREE.SRGBColorSpace; atlas.anisotropy = 4; atlas.generateMipmaps = true; atlas.minFilter = THREE.LinearMipmapLinearFilter; atlas.magFilter = THREE.LinearFilter;
  const material = new THREE.MeshStandardMaterial({ map: atlas, vertexColors: true, alphaTest: .45, side: THREE.DoubleSide, roughness: 1 });
  // Las hojas conservan su normal suave al mirarlas por detrás; no se vuelven negras.
  material.onBeforeCompile = shader => { shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize( vNormal );'); };
  material.customProgramCacheKey = () => 'especies-normales-suaves';
  return material;
}

/** Geometrías en metros, con base en y=0 y sin índices. */
export function crearEspecies(THREE, azar) {
  const R = azar, entre = (a, b) => a + (b - a) * R();
  const sum = (a, b) => a.map((x, i) => x + b[i]), res = (a, b) => a.map((x, i) => x - b[i]), mul = (a, k) => a.map(x => x * k), mez = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t), punto = (a, b, t) => mez(a, b, t);
  const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = a => { const l = Math.hypot(...a) || 1; return mul(a, 1 / l); }, tono = (c, k) => c.map(x => Math.max(0, x * k));
  const UV = i => { const x = i % 4, y = Math.floor(i / 4), u0 = (x * 256 + 8) / 1024, u1 = ((x + 1) * 256 - 8) / 1024, v1 = 1 - (y * 256 + 8) / 1024, v0 = 1 - ((y + 1) * 256 - 8) / 1024; return [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]; };
  const uvBlanco = UV(C.blanco)[0];

  class Malla {
    constructor() { this.p = []; this.n = []; this.c = []; this.uv = []; }
    tri(a, b, c, color, normal, uv) {
      const cs = typeof color[0] === 'number' ? [color, color, color] : color, ns = normal ? (typeof normal[0] === 'number' ? [normal, normal, normal] : normal) : null, n = ns ? null : norm(cruz(res(b, a), res(c, a))), us = uv || [uvBlanco, uvBlanco, uvBlanco];
      [a, b, c].forEach((p, i) => { this.p.push(...p); this.n.push(...(ns ? ns[i] : n)); this.c.push(...cs[i]); this.uv.push(...us[i]); });
    }
    quad(a, b, c, d, color, normal, uv) {
      const cs = typeof color[0] === 'number' ? [color, color, color, color] : color, ns = normal && typeof normal[0] !== 'number' ? normal : normal ? [normal, normal, normal, normal] : null, us = uv || [uvBlanco, uvBlanco, uvBlanco, uvBlanco];
      this.tri(a, b, c, [cs[0], cs[1], cs[2]], ns && [ns[0], ns[1], ns[2]], [us[0], us[1], us[2]]); this.tri(a, c, d, [cs[0], cs[2], cs[3]], ns && [ns[0], ns[2], ns[3]], [us[0], us[2], us[3]]);
    }
    fin() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); return g; }
  }

  function tubo(b, puntos, radios, lados, color) {
    const anillos = []; let u0 = null;
    for (let j = 0; j < puntos.length; j++) {
      const t = norm(res(puntos[Math.min(j + 1, puntos.length - 1)], puntos[Math.max(0, j - 1)])); let u = u0 ? norm(res(u0, mul(t, u0[0] * t[0] + u0[1] * t[1] + u0[2] * t[2]))) : norm(cruz(t, Math.abs(t[1]) > .9 ? [0, 0, 1] : [0, 1, 0]));
      const w = norm(cruz(t, u)); u0 = u; const anillo = [];
      for (let i = 0; i < lados; i++) { const a = i * TAU / lados, n = sum(mul(u, Math.cos(a)), mul(w, Math.sin(a))); anillo.push({ p: sum(puntos[j], mul(n, radios[j])), n }); } anillos.push(anillo);
    }
    const uv = UV(color[0] > .3 ? C.cortezaClara : C.cortezaOscura);
    for (let j = 0; j < puntos.length - 1; j++) for (let i = 0; i < lados; i++) { const k = (i + 1) % lados, a = anillos[j][i], c = anillos[j][k], d = anillos[j + 1][k], e = anillos[j + 1][i]; b.quad(a.p, c.p, d.p, e.p, color, [a.n, c.n, d.n, e.n], uv); }
  }
  const rama = (b, a, c, r0, r1, lados, color) => tubo(b, [a, c], [r0, r1], lados, color);

  // Una tarjeta; "cruzada" agrega otra a 90 grados con los mismos colores y UV.
  function carta(b, centro, ancho, alto, celda, colores, rumbo = 0, inclina = 0, normal = [0, 1, 0], cruzada = false) {
    const hacer = a => {
      const u = [Math.cos(a) * ancho / 2, 0, Math.sin(a) * ancho / 2], d = [-Math.sin(a), 0, Math.cos(a)], v = [d[0] * Math.sin(inclina) * alto / 2, Math.cos(inclina) * alto / 2, d[2] * Math.sin(inclina) * alto / 2];
      const p0 = res(res(centro, u), v), p1 = sum(res(centro, v), u), p2 = sum(sum(centro, u), v), p3 = sum(res(centro, u), v);
      b.quad(p0, p1, p2, p3, [colores[0], colores[0], colores[1], colores[1]], normal, UV(celda));
    };
    hacer(rumbo); if (cruzada) hacer(rumbo + Math.PI / 2);
  }

  // colores: un par [claro, oscuro] o una lista de pares; con lista, cada tarjeta toma uno al azar.
  function copa(b, centro, radios, cantidad, celda, colores, tam, cruzada = true, bajo = -1e9) {
    const mezcla = Array.isArray(colores[0][0]);
    for (let i = 0; i < cantidad; i++) {
      const a = i * 2.39996 + entre(-.35, .35), t = -.88 + 1.76 * (i + .5) / cantidad + entre(-.1, .1), r = Math.sqrt(Math.max(0, 1 - t * t)) * Math.sqrt(.35 + R() * .65), d = [Math.cos(a), 0, Math.sin(a)];
      const p = [centro[0] + d[0] * radios[0] * r, Math.max(bajo, centro[1] + t * radios[1]), centro[2] + d[2] * radios[2] * r], afuera = norm([d[0] * .6, .8 + Math.max(0, t) * .35, d[2] * .6]), factor = entre(.76, 1.08) + t * .09;
      const pal = mezcla ? colores[Math.floor(R() * colores.length)] : colores, cs = [tono(pal[0], factor), tono(pal[1], factor)], tt = tam * entre(.82, 1.18), inc = i % 4 === 0 ? entre(.95, 1.35) : entre(-.5, .5);
      carta(b, p, tt, tt * entre(.72, 1.05), celda, cs, a + Math.PI / 2 + entre(-.45, .45), inc, afuera, cruzada);
    }
  }

  function conica(b, niveles, porNivel, celda, colores, ancho = 1) {
    for (let j = 0; j < niveles; j++) for (let i = 0; i < porNivel; i++) {
      const y = .32 + j * .27, r = .78 * (1 - y / 2.05), a = i * TAU / porNivel + j * .8, p = [Math.cos(a) * r, y, Math.sin(a) * r], tt = ancho * (1 - y / 3.1), f = .75 + y * .18;
      carta(b, p, tt, tt * 1.05, celda, [tono(colores[0], f), tono(colores[1], f)], a + Math.PI / 2, j % 2 ? .25 : 1.05, norm([Math.cos(a) * .5, 1, Math.sin(a) * .5]), true);
    }
  }

  // Tira de hoja sobre el nervio eje(t), t de 0 a 1, con semiancho ancho*sen(pi t)^.62. Con doblez son dos mitades en V invertida; sin doblez, una tira plana. La textura sale de la celda del atlas (base abajo, nervio al centro, W = semiancho en píxeles).
  function tira(b, eje, lat, ancho, doblez, seg, celda, W, colorDe, normal) {
    const cx = (celda % 4) * 256 + 128, cy = Math.floor(celda / 4) * 256, perfil = t => Math.sin(Math.PI * t) ** .62;
    const uv = (t, s) => [(cx + s * W * perfil(t)) / 1024, 1 - (cy + 246 - 236 * t) / 1024];
    const pt = (t, s) => { if (!s) return eje(t); const h = doblez ? sum(mul(lat, s * Math.cos(.5)), [0, -Math.sin(.5), 0]) : mul(lat, s); return sum(eje(t), mul(h, ancho * perfil(t))); };
    for (const [sa, sb] of doblez ? [[0, 1], [0, -1]] : [[-1, 1]]) for (let i = 0; i < seg; i++) {
      const t0 = i / seg, t1 = (i + 1) / seg;
      b.quad(pt(t0, sa), pt(t0, sb), pt(t1, sb), pt(t1, sa), [colorDe(t0), colorDe(t0), colorDe(t1), colorDe(t1)], normal, [uv(t0, sa), uv(t0, sb), uv(t1, sb), uv(t1, sa)]);
    }
  }

  function lamina(b, origen, angulo, largo, ancho, sube, cae, seg, colores, tendido = 1) {
    const d = [Math.cos(angulo), 0, Math.sin(angulo)], l = [-Math.sin(angulo), 0, Math.cos(angulo)], filas = [];
    for (let i = 0; i <= seg; i++) { const t = i / seg, c = sum(origen, [d[0] * largo * t * tendido, largo * (sube * t - cae * t * t), d[2] * largo * t * tendido]), w = Math.max(.009, ancho * Math.sin(Math.PI * t) ** .65 / 2), color = mez(colores[0], colores[1], .2 + .8 * t); filas.push({ iz: sum(c, mul(l, -w)), de: sum(c, mul(l, w)), color }); }
    for (let i = 0; i < seg; i++) { const a = filas[i], c = filas[i + 1]; b.quad(a.iz, a.de, c.de, c.iz, [a.color, a.color, c.color, c.color]); }
  }

  const corteza = [.15, .115, .072], clara = [.4, .41, .34], verde = [[.05, .1, .02], [.22, .34, .08]], claro = [[.075, .14, .025], [.25, .37, .095]], oscuro = [[.035, .075, .016], [.14, .25, .055]];
  // Sotobosque: verde medio (menos amarillo, ~25 % menos brillo) y oliva oscuro para mezclar.
  const medio = [[.06, .12, .03], [.15, .25, .065]], oliva = [[.03, .05, .015], [.1, .14, .035]];
  const ficha = (ver, sombra, radio, rellena) => { const c = new Malla(), l = new Malla(); rellena(c, l); return { cerca: c.fin(), lejos: l.fin(), ver, sombra, radio }; }, E = {};

  E.yarumo = ficha(1500, true, 3.5, (c, l) => {
    const tronco = [[0, 0, 0], [.12, 3.4, .05], [-.1, 6.9, .13], [0, 9.7, 0]], ramas = [];
    tubo(c, tronco, [.2, .17, .13, .075], 5, clara); rama(l, [0, 0, 0], [0, 9.7, 0], .18, .075, 5, clara);
    for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + entre(-.2, .2), d = [Math.cos(a), 0, Math.sin(a)], r = entre(1.35, 2.15), p0 = [0, 8.1 + i * .25, 0], p1 = sum(p0, [d[0] * r * .48, 1.05, d[2] * r * .48]), p2 = sum(p0, [d[0] * r, entre(1.65, 2.35), d[2] * r]); ramas.push({ a, p0, p1, p2 }); tubo(c, [p0, p1, p2], [.085, .052, .018], 4, clara); rama(l, p0, p2, .07, .018, 3, clara); }
    const hojas = ramas.map(q => sum(q.p2, [Math.cos(q.a) * .32, .42, Math.sin(q.a) * .32]));
    for (let i = 0; i < 4; i++) { const q = ramas[i], a = q.a + (i % 2 ? .7 : -.7), fin = sum(q.p1, [Math.cos(a) * .85, .7, Math.sin(a) * .85]); rama(c, q.p1, fin, .035, .012, 3, clara); if (i < 2) hojas.push(sum(fin, [0, .25, 0])); }
    hojas.forEach((p, i) => { const r = entre(1.65, 2.05); rama(c, res(p, [0, .42, 0]), p, .022, .012, 3, clara); carta(c, p, r, r, C.yarumo, claro, R() * TAU, Math.PI / 2, [0, 1, 0], true); if (i < 5) carta(l, p, r * 1.1, r * 1.1, C.yarumo, claro, R() * TAU, Math.PI / 2, [0, 1, 0], true); });
    carta(c, [0, 11.3, 0], 1.4, 1.4, C.yarumo, claro, .4, 1.35, [0, 1, 0]); carta(c, [.4, 11.1, .3], 1.25, 1.25, C.yarumo, claro, 2, 1.5, [0, 1, 0]);
  });

  E.saman = ficha(1800, true, 7, (c, l) => {
    tubo(c, [[0, 0, 0], [.15, 2.1, .05], [0, 4.7, 0]], [.48, .39, .27], 6, corteza); rama(l, [0, 0, 0], [0, 4.7, 0], .43, .25, 5, corteza);
    for (let i = 0; i < 6; i++) { const a = i * TAU / 6, p0 = [0, 4.25, 0], p1 = [Math.cos(a) * 2, 7.25 + (i % 2) * .35, Math.sin(a) * 2], p2 = [Math.cos(a) * 4.25, 9.55 + (i % 3) * .25, Math.sin(a) * 4.25]; tubo(c, [p0, p1, p2], [.24, .14, .045], 5, corteza); rama(l, p0, p2, .18, .04, 3, corteza); for (const s of [-1, 1]) { const aa = a + s * .34; rama(c, p1, [p2[0] + Math.cos(aa) * 1.35, p2[1] + .45, p2[2] + Math.sin(aa) * 1.35], .09, .025, 3, corteza); } }
    copa(c, [0, 10.65, 0], [5.05, 1.15, 4.9], 40, C.fina, verde, 3.25, true);
    copa(l, [0, 10.65, 0], [4.9, 1.1, 4.8], 10, C.fina, verde, 4.4, true); carta(l, [-2.5, 10.7, 0], 4.5, 3, C.fina, verde, .2, 1.2, [0, 1, 0]); carta(l, [2.5, 10.8, 0], 4.5, 3, C.fina, verde, 2.2, 1.15, [0, 1, 0]);
  });

  E.eucalipto = ficha(1700, true, 3.5, (c, l) => {
    const tronco = []; for (let i = 0; i <= 5; i++) tronco.push([Math.sin(i * .8) * .13, i * 3.9, Math.cos(i) * .08]); tubo(c, tronco, [.25, .21, .17, .13, .085, .035], 5, clara); rama(l, [0, 0, 0], [0, 19.5, 0], .22, .035, 5, clara);
    for (let i = 0; i < 6; i++) { const a = i * 2.37, r = entre(1.35, 2.15), p0 = [0, 8.7 + i * 1.45, 0], p1 = [Math.cos(a) * r * .55, p0[1] + 2, Math.sin(a) * r * .55], p2 = [Math.cos(a) * r, p0[1] + entre(3.1, 3.8), Math.sin(a) * r]; tubo(c, [p0, p1, p2], [.11, .065, .018], 4, clara); rama(l, p0, p2, .085, .018, 3, clara); }
    for (let i = 0; i < 6; i++) { const a = i * 2.37, p = [Math.cos(a) * 1.5, 12.35 + i * 1.4, Math.sin(a) * 1.5]; copa(c, p, [1.3, 1.6, 1.25], i < 3 ? 8 : 7, C.eucalipto, verde, 2.5, true); carta(l, p, 3.5, 4.0, C.eucalipto, verde, a + Math.PI / 2, .15, norm([Math.cos(a) * .4, 1, Math.sin(a) * .4]), true); }
  });

  E.guadual = ficha(1200, true, 4.8, (c, l) => {
    const canas = [];
    for (let i = 0; i < 16; i++) { const a = i * 2.39996, br = .25 + Math.sqrt(i / 16) * 1.35, base = [Math.cos(a) * br, 0, Math.sin(a) * br], h = entre(14, 18), inc = entre(1.5, 3.1), dir = a + entre(-.45, .45), p = t => [base[0] + Math.cos(dir) * inc * t ** 3, h * t, base[2] + Math.sin(dir) * inc * t ** 3]; canas.push({ p, dir }); tubo(c, [0, .4, .75, 1].map(p), [.095, .08, .055, .025], 3, [.16, .28, .055]); }
    canas.forEach(q => { for (const t of [.4, .6, .79, 1]) for (let k = 0; k < 2; k++) { const p = q.p(Math.min(1, t + k * .035)), a = q.dir + k * 1.4; carta(c, p, entre(2.5, 3.3), entre(2.1, 3), C.guadua, claro, a + Math.PI / 2, entre(-.2, .55), norm([Math.cos(a) * .35, 1, Math.sin(a) * .35]), true); } });
    for (let i = 0; i < 8; i++) { const a = i * 2.39996, h = 14 + (i % 4) * 1.2; rama(l, [Math.cos(a), 0, Math.sin(a)], [Math.cos(a) * 3.3, h, Math.sin(a) * 3.3], .085, .025, 2, [.18, .3, .06]); }
    copa(l, [0, 11.2, 0], [4.1, 5.2, 4], 20, C.guadua, claro, 5.3, true);
  });

  E.palma = ficha(1400, true, 4.4, (c, l) => {
    const H = 10.4, o = [.28, H, 0], tronco = []; for (let i = 0; i <= 4; i++) { const t = i / 4; tronco.push([.28 * t * t, H * t, .1 * Math.sin(t * 2)]); } tubo(c, tronco, [.25, .22, .2, .185, .17], 5, [.38, .39, .35]); rama(l, [0, 0, 0], [.28, H, 0], .24, .17, 7, [.38, .39, .35]);
    // Frondas individuales de unos 3 m que salen de la corona y caen en todas las direcciones.
    const frondas = (b, cant, doblez, seg, ancho) => {
      for (let i = 0; i < cant; i++) {
        const a = i * TAU / cant + entre(-.15, .15), d = [Math.cos(a), 0, Math.sin(a)], L = entre(2.8, 3.3), s = entre(.3, .7), f = entre(.85, 1.05);
        const eje = t => sum(o, [d[0] * L * .9 * t, L * (s * t - (s + .9) * t * t) + .25 * t, d[2] * L * .9 * t]);
        if (doblez) tubo(b, [eje(0), eje(.5), eje(1)], [.04, .03, .01], 3, [.17, .27, .055]);
        tira(b, eje, [-d[2], 0, d[0]], ancho, doblez, seg, C.palma, 102, t => tono(mez(verde[0], verde[1], t), f), [0, 1, 0]);
      }
    };
    frondas(c, 9, true, 3, .95); frondas(l, 8, false, 2, .95);
  });

  E.platano = ficha(550, true, 2.4, (c, l) => {
    const H = 2.05, tallo = [.24, .29, .095];
    // Hoja individual: nervio que sube desde el ápice, se arquea afuera y abajo; doblez en V invertida en lo cercano.
    const hoja = (b, a, base, L, ancho, doblez, seg) => {
      const d = [Math.cos(a), 0, Math.sin(a)], f = entre(.85, 1.05);
      tira(b, t => sum(base, [d[0] * L * .9 * t, L * (.7 * t - .74 * t * t), d[2] * L * .9 * t]), [-d[2], 0, d[0]], ancho, doblez, seg, C.platano, 89, t => tono(mez(claro[0], claro[1], .2 + .8 * t), f), norm([d[0] * .35, 1, d[2] * .35]));
    };
    tubo(c, [[0, 0, 0], [.04, 1.1, 0], [0, H, 0]], [.19, .155, .11], 6, tallo); rama(l, [0, 0, 0], [0, H, 0], .18, .1, 6, tallo);
    for (let i = 0; i < 8; i++) { const a = i * 2.399 + .2 + entre(-.12, .12), base = [Math.cos(a) * .3, H + .1 + entre(0, .12), Math.sin(a) * .3]; rama(c, [0, H - .3, 0], base, .05, .03, 3, tallo); hoja(c, a, base, entre(2.1, 2.6), .42, true, 3); }
    for (let i = 0; i < 6; i++) { const a = i * 1.047 + .5, base = [Math.cos(a) * .3, H + .15, Math.sin(a) * .3]; hoja(l, a, base, entre(1.9, 2.3), .4, false, 2); }
  });

  E.cafe = ficha(340, false, .9, (c, l) => { rama(c, [0, 0, 0], [0, 1.55, 0], .055, .015, 4, corteza); conica(c, 6, 3, C.cafe, oscuro, 1.05); rama(l, [0, 0, 0], [0, 1.55, 0], .05, .015, 3, corteza); [[.4, 1.45], [.78, 1.15], [1.13, .82], [1.45, .5]].forEach(([y, tt], i) => carta(l, [0, y, 0], tt, tt * .85, C.cafe, oscuro, i * .7, i % 2 ? .3 : 1.0, [0, 1, 0], true)); });

  E.arbusto = ficha(450, false, 1.15, (c, l) => {
    for (let i = 0; i < 3; i++) { const a = i * TAU / 3; rama(c, [0, .04, 0], [Math.cos(a) * .5, .85, Math.sin(a) * .5], .05, .012, 3, corteza); }
    copa(c, [0, .62, 0], [1.0, .62, .95], 20, C.ancha, [medio, oliva], .95, true, .3); rama(l, [0, 0, 0], [0, .65, 0], .05, .015, 3, corteza); copa(l, [0, .6, 0], [.95, .6, .9], 4, C.ancha, [medio, oliva], 1.35, true, .28);
  });

  E.pastoAlto = ficha(230, false, 1.65, (c, l) => {
    carta(c, [0, 1.05, 0], 2.5, 2.25, C.pasto, medio, 0, 0, [0, 1, 0], true);
    for (let i = 0; i < 14; i++) { const a = i * 2.399, o = [Math.cos(a) * .15, 0, Math.sin(a) * .15], L = entre(1.8, 2.45); lamina(c, o, a, L, entre(.13, .2), 1.6, .7, 2, i % 3 ? medio : oliva, entre(.48, .7)); if (i < 6) lamina(l, o, a, L, .18, 1.6, .7, 1, medio, .58); }
    carta(l, [0, 1.05, 0], 2.5, 2.25, C.pasto, medio, .5, 0, [0, 1, 0], true);
  });

  E.helecho = ficha(180, false, .9, (c, l) => {
    for (let i = 0; i < 6; i++) { const a = i * TAU / 6, d = [Math.cos(a), 0, Math.sin(a)], L = .85 + (i % 2) * .13, o = [0, .06, 0], fin = [d[0] * L * .8, .55, d[2] * L * .8]; rama(c, o, fin, .014, .004, 3, [.12, .24, .045]); carta(c, [d[0] * .32, .42, d[2] * .32], .72, L * 1.2, C.helecho, verde, a - Math.PI / 2, .78, [0, 1, 0], true); carta(l, [d[0] * .32, .42, d[2] * .32], .78, L * 1.25, C.helecho, verde, a - Math.PI / 2, .78, [0, 1, 0]); }
  });

  E.heliconia = ficha(300, false, 1.15, (c, l) => {
    for (let i = 0; i < 4; i++) { const a = i * 2.1 + .3, o = [Math.cos(a) * .18, 0, Math.sin(a) * .18], base = [Math.cos(a) * .36, 1.05 + (i % 2) * .2, Math.sin(a) * .36]; rama(c, o, base, .027, .016, 3, [.12, .25, .055]); for (let k = 0; k < 2; k++) carta(c, base, .7, 1.4, C.platano, verde, a - Math.PI / 2 + k * .35, .25, [0, 1, 0], true); carta(l, base, .75, 1.5, C.platano, verde, a - Math.PI / 2, .25, [0, 1, 0]); }
    const o = [.12, 0, -.12], arriba = [.18, 2.25, -.1]; rama(c, o, arriba, .025, .012, 3, [.15, .27, .05]); l.tri(o, sum(o, [.035, 0, 0]), arriba, [.15, .27, .05]);
    const rojo = [[.3, .008, .006], [.58, .035, .014]];
    for (let i = 0; i < 9; i++) carta(c, [.18, 1.55 + i * .08, -.1], .42, .32, C.flor, rojo, i % 2 ? 0 : Math.PI, .1, [0, 1, 0]);
    for (let i = 0; i < 5; i++) carta(l, [.18, 1.62 + i * .12, -.1], .46, .36, C.flor, rojo, i % 2 ? 0 : Math.PI, .1, [0, 1, 0]);
  });

  E.araucaria = ficha(1500, true, 3.1, (c, l) => {
    tubo(c, [[0, 0, 0], [.08, 4.5, 0], [-.04, 9, .05], [0, 13.6, 0]], [.28, .22, .14, .035], 5, corteza); rama(l, [0, 0, 0], [0, 13.6, 0], .25, .035, 5, corteza);
    for (let j = 0; j < 6; j++) { const y = 4.6 + j * 1.45, r = 2.65 - j * .36; for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + j * .48, d = [Math.cos(a), 0, Math.sin(a)], lado = [-Math.sin(a), 0, Math.cos(a)], p0 = [0, y, 0], p1 = [d[0] * r, y + .28, d[2] * r]; c.tri(sum(p0, mul(lado, .055)), res(p0, mul(lado, .055)), p1, corteza); carta(c, punto(p0, p1, .5), 1.5, r * 1.05, C.araucaria, oscuro, a - Math.PI / 2 + .3, 1.1, [0, 1, 0], true); carta(c, punto(p0, p1, .85), 1.2, r * .85, C.araucaria, oscuro, a - Math.PI / 2 - .3, 1.3, [0, 1, 0]); } }
    copa(c, [0, 13.1, 0], [.75, .85, .75], 10, C.araucaria, oscuro, 1.25, true); for (let i = 0; i < 5; i++) { const a = i * TAU / 5; carta(c, [0, 13.55, 0], .5, 1.1, C.araucaria, oscuro, a, .35, [0, 1, 0]); }
    copa(l, [0, 8.6, 0], [2.25, 5.0, 2.2], 10, C.araucaria, oscuro, 3.2, true);
  });

  E.pino = ficha(1100, true, 1.65, (c, l) => {
    tubo(c, [[0, 0, 0], [0, 3.8, 0], [0, 7.7, 0]], [.18, .11, .015], 4, corteza); rama(l, [0, 0, 0], [0, 7.7, 0], .15, .015, 3, corteza);
    for (let j = 0; j < 10; j++) for (let i = 0; i < 3; i++) { const y = .65 + j * .7, r = 1.15 * (1 - y / 9), a = i * TAU / 3 + j * .63, p = [Math.cos(a) * r, y, Math.sin(a) * r], tt = 1.45 * (1 - y / 10); carta(c, p, tt, tt * 1.35, C.fina, oscuro, a + Math.PI / 2, j % 3 === 0 ? .9 : .15, norm([Math.cos(a) * .4, 1, Math.sin(a) * .4]), true); }
    copa(l, [0, 4.0, 0], [1.05, 3.65, 1.0], 6, C.fina, oscuro, 2.3, true);
  });

  E.secoRamas = ficha(1400, true, 4.5, (c, l) => {
    const tronco = [[0, 0, 0], [.18, 2.8, .1], [-.2, 5.6, .22], [.25, 8.1, -.1], [-.1, 10.6, .15], [.3, 12.7, 0]]; tubo(c, tronco, [.42, .35, .28, .2, .11, .025], 5, [.2, .17, .125]); rama(l, [0, 0, 0], [.3, 12.7, 0], .36, .025, 4, [.2, .17, .125]); const puntas = [];
    for (let i = 0; i < 8; i++) { const a = i * 2.399, p0 = tronco[1 + i % 4], r = entre(2, 3.6), p1 = sum(p0, [Math.cos(a) * r * .48, entre(.8, 1.5), Math.sin(a) * r * .48]), p2 = sum(p1, [Math.cos(a + .45) * r * .55, entre(.65, 1.55), Math.sin(a + .45) * r * .55]); p1[0] += Math.sin(i * 3) * .35; tubo(c, [p0, p1, p2], [.16, .09, .018], 4, [.2, .17, .125]); puntas.push({ p: p2, a }); rama(c, p1, sum(p2, [Math.cos(a - .8) * .85, .72, Math.sin(a - .8) * .85]), .055, .009, 3, [.2, .17, .125]); if (i < 4) tubo(l, [p0, p1, p2], [.13, .07, .015], 3, [.2, .17, .125]); }
    for (let i = 0; i < 7; i++) { const p = punto(tronco[1 + i % 4], puntas[i].p, .35); carta(c, p, .65, .65, C.bromelia, [[.1, .16, .07], [.22, .29, .12]], puntas[i].a, .2, [0, 1, 0]); if (i < 2) carta(l, p, .75, .75, C.bromelia, [[.1, .16, .07], [.22, .29, .12]], puntas[i].a, .2, [0, 1, 0]); }
  });

  E.bosque = ficha(1600, true, 3.7, (c, l) => {
    tubo(c, [[0, 0, 0], [.12, 2.2, 0], [0, 4.3, .08]], [.3, .22, .11], 5, corteza);
    for (let i = 0; i < 6; i++) { const a = i * 2.399, r = i === 5 ? .2 : entre(1.35, 2.1), y = i === 5 ? 9.1 : entre(7.1, 8.5), p = [Math.cos(a) * r, y, Math.sin(a) * r], p0 = [0, 3 + i % 3 * .45, 0], p1 = punto(p0, p, .58); p1[1] -= .35; tubo(c, [p0, p1, p], [.12, .07, .018], 4, corteza); }
    copa(c, [0, 7.8, 0], [2.55, 1.95, 2.45], 40, C.ancha, verde, 2.5, true); rama(l, [0, 0, 0], [0, 3.6, 0], .25, .09, 5, corteza); carta(l, [-.55, 5.5, 0], .2, 4.4, C.blanco, [corteza, corteza], 0, .2, [0, 1, 0]); carta(l, [.55, 5.5, 0], .2, 4.4, C.blanco, [corteza, corteza], 0, -.2, [0, 1, 0]); copa(l, [0, 7.8, 0], [2.6, 1.95, 2.5], 9, C.ancha, verde, 4.2, true);
  });

  E.enredadera = ficha(500, false, 2.8, (c, l) => {
    // 6 x 5 celdas con mucho desfase: sin filas visibles y con tarjetas que se pisan para cerrar huecos.
    for (let j = 0; j < 6; j++) for (let i = 0; i < 5; i++) { const x = -2.5 + i + .5 + entre(-.45, .45), ancho = entre(1.45, 2), alto = entre(1.3, 1.9), y = Math.max(alto / 2, (j + .5) * 4 / 6 + entre(-.25, .25)), z = entre(-.75, .75), f = .66 + j * .07 + R() * .15, p = R() < .5 ? medio : oliva; carta(c, [x, y, z], ancho, alto, (i + j) % 3 ? C.ancha : C.fina, [tono(p[0], f), tono(p[1], f)], entre(-.65, .65), entre(-.45, .45), norm([x * .08, .75, 1]), false); }
    for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) { const x = -1.45 + i * 1.45 + entre(-.25, .25), ancho = entre(1.8, 2.35), alto = entre(1.9, 2.35), y = Math.max(alto / 2, 1.02 + j * 1.98 + entre(-.25, .25)); carta(l, [x, y, entre(-.45, .45)], ancho, alto, C.ancha, R() < .5 ? medio : oliva, entre(-.5, .5), entre(-.25, .25), [0, 1, 0]); }
  });

  return E;
}
