// Bordes de calzada, contenciones y taludes que siguen la rasante.
import * as THREE from 'three';
import { BORDES, MUROS, TALUDES } from '../tramos/index.js';
import { ABERTURAS } from './cruces.js';

/** Altura absoluta del talud en (s, lado, d), o null si ahí no hay. Sirve para sembrar encima de la ladera y no debajo. */
export function alturaTalud({ A, punto, suelo, partes }, s, lado, d) {
  let y = null;
  for (const q of TALUDES) {
    const d0 = q.d ?? A + .9, inclina = q.inclina ?? 2.5; if ((q.lado || 1) !== lado || d < d0 || d > d0 + inclina + 2.4) continue;
    for (const [a, b] of partes(q.desde, q.hasta)) {
      if (s < a || s > b) continue; const x = Math.min(1, (s - a) / 7, (b - s) / 7), f = Math.max(.04, x * x * (3 - 2 * x)), t = Math.min(1, (d - d0) / inclina), p = punto(s, lado * d, (q.alto || 2) * f * (t * .72 + t * t * (3 - 2 * t) * .28)), k = Math.max(0, (d - d0 - inclina) / 2.4), v = p.y + (suelo(p.x, p.z) - p.y) * k;
      y = y === null ? v : Math.max(y, v);
    }
  }
  return y;
}

export function crearBordes(ctx) {
  const { A, azar, lote, cintaLote, baseVia, local, cilindro, punto, suelo, lienzo, std, M, I } = ctx;
  const perfil = (p, lado) => lado > 0 ? p : p.map(([d, h]) => [-d, h]).reverse();
  const cortaCruce = (a, b, lado) => { let l = [[a, b]]; for (const [p0, q0, w] of ABERTURAS) if ((w || 1) === lado) for (const [p, q] of (q0 < p0 ? [[p0, ctx.LARGO], [0, q0]] : [[p0, q0]])) l = l.flatMap(([c, d]) => q <= c || p >= d ? [[c, d]] : [[c, p], [q, d]].filter(z => z[1] - z[0] > .05)); return l; };
  const texturaConcreto = (base, pintura) => lienzo(256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 6500; i++) { const v = azar() > .5 ? 255 : 30; g.fillStyle = `rgba(${v},${v},${v},${azar() * .055})`; g.fillRect(azar() * w, azar() * h, 1 + azar(), 1 + azar() * 2); }
    for (let i = 0; i < 22; i++) { g.fillStyle = `rgba(55,48,35,${.02 + azar() * .07})`; g.fillRect(azar() * w, 0, 2 + azar() * 9, h); }
    if (pintura) for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(80,72,48,${.08 + azar() * .2})`; g.fillRect(azar() * w, azar() * h, 1 + azar() * 6, 1 + azar() * 3); }
    g.strokeStyle = '#58554d55'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 2); g.lineTo(w, 2); g.moveTo(0, h * .52); g.lineTo(w, h * .52); g.stroke();
  });
  const mJersey = std(0xffffff, { map: texturaConcreto('#c4a878', true) }), mJerseyA = std(0xffffff, { map: texturaConcreto('#d8aa32', true) }), mJerseyG = std(0xffffff, { map: texturaConcreto('#aaa9a1', false) });
  const mOcre = std(0xffffff, { map: texturaConcreto('#b9a275', true) }), mBordilloA = std(0xffffff, { map: texturaConcreto('#d9a829', true) });
  const gPoste = new THREE.BoxGeometry(.12, 1, .12), gParal = new THREE.CylinderGeometry(.055, .065, 1, 7), gParalPuente = new THREE.BoxGeometry(.25, .83, .25);
  const tuboVia = (a, b, lado, d, h, r, material) => {
    const p = []; for (let i = 0; i <= 8; i++) { const t = i * Math.PI / 4; p.push([d + Math.cos(t) * r, h + Math.sin(t) * r]); }
    cintaLote(a, b, perfil(p, lado), material, { cada: 4, uv: 3, sombra: true });
  };
  const defensa = (a, b, lado, alta = false) => {
    const d = A + .22, y = alta ? .52 : 0;
    cintaLote(a, b, perfil([[d + .03, .42 + y], [d - .04, .52 + y], [d + .05, .6 + y], [d - .04, .7 + y], [d + .03, .8 + y]], lado), M.def, { cada: 3, uv: 4, sombra: true });
    for (let s = a + 1; s < b; s += 4) lote.agregar(gPoste, M.def, s, local(baseVia(s, lado * (A + .34), .3 + y)), true);
  };
  const jersey = (a, b, lado, material, modulo) => {
    for (let s = a; s < b; s += modulo) { const e = Math.min(b, s + modulo - .035); cintaLote(s, e, perfil([[A, -.08], [A, .12], [A + .11, .34], [A + .23, .85], [A + .4, .85], [A + .4, -.08]], lado), material, { cada: 3, uv: 6, sombra: true }); }
  };
  const bordillo = (a, b, lado, material) => cintaLote(a, b, perfil([[A, -.12], [A, .2], [A + .2, .2], [A + .24, -.12]], lado), material, { cada: 3, uv: 4, sombra: true });
  const dibuja = (a, b, lado, tipo, puente) => {
    if (tipo === 'nada') return;
    if (!puente) cintaLote(a, b, perfil([[A + 1.6, -.25], [A, -.01]], lado), M.conOsc, { cada: 4, uv: 8 });
    if (tipo === 'defensa') defensa(a, b, lado);
    else if (tipo === 'defensaAlta') { cintaLote(a, b, perfil([[A, -.1], [A, .45], [A + .4, .45], [A + .4, -.1]], lado), mOcre, { cada: 3, uv: 5, sombra: true }); defensa(a, b, lado, true); }
    else if (tipo === 'jersey' || tipo === 'jerseyAmarillo') jersey(a, b, lado, tipo === 'jersey' ? mJersey : mJerseyA, 6);
    else if (tipo === 'jerseyGris') jersey(a, b, lado, mJerseyG, 2);
    else if (tipo === 'baranda') {
      cintaLote(a, b, perfil([[A, -.15], [A, .35], [A + .4, .35], [A + .4, -.15]], lado), M.con, { cada: 3, uv: 5, sombra: true });
      tuboVia(a, b, lado, A + .18, .67, .055, M.amarillo); tuboVia(a, b, lado, A + .18, 1.05, .055, M.amarillo);
      for (let s = a; s <= b; s += 2) lote.agregar(gParal, M.amarillo, s, local(baseVia(s, lado * (A + .18), .7), 0, 0, 0, 0, 0, 0, 1, .7, 1), true);
    } else if (tipo === 'barandaPuente') {
      cintaLote(a, b, perfil([[A, -.1], [A, .28], [A + .38, .28], [A + .38, -.1]], lado), mBordilloA, { cada: 3, uv: 5, sombra: true });
      for (const h of [.55, .96]) cintaLote(a, b, perfil([[A + .06, h - .09], [A + .06, h + .09], [A + .29, h + .09], [A + .29, h - .09], [A + .06, h - .09]], lado), mBordilloA, { cada: 3, uv: 4, sombra: true });
      for (let s = a; s <= b; s += 2.5) lote.agregar(gParalPuente, mBordilloA, s, local(baseVia(s, lado * (A + .18), .62)), true);
    } else if (tipo === 'bordillo') bordillo(a, b, lado, M.con);
    else if (tipo === 'bordilloAmarillo') {
      for (let s = a; s < b; s += 6) { const e = Math.min(b, s + 6), c = Math.max(s, e - .18); bordillo(s, c, lado, mBordilloA); if (e > c) bordillo(c, e, lado, M.negro); }
    } else if (tipo === 'cuneta') cintaLote(a, b, perfil([[A, .015], [A + .16, .015], [A + .55, -.23], [A + 1, .015]], lado), M.con, { cada: 3, uv: 4 });
  };
  for (const q of BORDES) for (const [a0, b0] of ctx.partes(q.desde, q.hasta)) for (const [a, b] of ctx.libres(a0, b0, q.lado || 1)) {
    const puente = ctx.pista.tramos.some(t => t[0] === 1 && a < t[2] && b > t[1]); dibuja(a, b, q.lado || 1, q.tipo || 'defensa', puente);
  }

  // --- concreto, piedra y dos composiciones originales de mural
  const mConcreto = std(0xffffff, { map: texturaConcreto('#aaa291', true) });
  const tPiedra = lienzo(512, 512, (g, w, h) => {
    g.fillStyle = '#77796c'; g.fillRect(0, 0, w, h);
    for (let y = 0, fila = 0; y < h; y += 64, fila++) for (let x = -80; x < w; x += 110) { const xx = x + (fila % 2) * 55, v = 105 + azar() * 45 | 0; g.fillStyle = `rgb(${v},${v + 3},${v - 5})`; g.fillRect(xx + 3, y + 3, 103, 57); g.fillStyle = '#3d513355'; g.fillRect(xx + 3, y + 49, 103, 11); }
    for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(43,73,33,${azar() * .25})`; g.beginPath(); g.arc(azar() * w, azar() * h, 1 + azar() * 5, 0, 7); g.fill(); }
  });
  const mPiedra = std(0xffffff, { map: tPiedra });
  const murales = [0, 1].map(variante => std(0xffffff, { map: lienzo(2048, 512, (g, w, h) => {
    const fondo = g.createLinearGradient(0, 0, w, h); fondo.addColorStop(0, variante ? '#167f91' : '#118b92'); fondo.addColorStop(.55, '#239aa0'); fondo.addColorStop(1, '#175e83'); g.fillStyle = fondo; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 55; i++) { const x = azar() * w, y = azar() * h, r = 35 + azar() * 95; g.save(); g.translate(x, y); g.rotate(azar() * 6.28); g.fillStyle = ['#175f48', '#2d7946', '#55a44c', '#0f6960'][i % 4]; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(r, -r * .8, r * 1.7, 0); g.quadraticCurveTo(r, r * .8, 0, 0); g.fill(); g.strokeStyle = '#b4cb6388'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 0); g.lineTo(r * 1.5, 0); g.stroke(); g.restore(); }
    const flor = (x, y, r, color) => { g.save(); g.translate(x, y); for (let j = 0; j < 7; j++) { g.rotate(Math.PI * 2 / 7); g.fillStyle = color; g.beginPath(); g.ellipse(0, -r * .65, r * .33, r * .7, 0, 0, 7); g.fill(); } g.fillStyle = '#e5a928'; g.beginPath(); g.arc(0, 0, r * .25, 0, 7); g.fill(); g.restore(); };
    for (let i = 0; i < 24; i++) flor(azar() * w, 50 + azar() * (h - 100), 22 + azar() * 48, i % 3 ? '#f3eee0' : '#f4cb3c');
    for (let i = 0; i < 9; i++) { const x = 100 + azar() * (w - 200), y = 50 + azar() * 250, r = 25 + azar() * 30; g.save(); g.translate(x, y); if (azar() < .5) g.scale(-1, 1); g.fillStyle = ['#e5b630', '#cf5538', '#182f37'][i % 3]; g.beginPath(); g.ellipse(0, 0, r * 1.25, r * .65, -.2, 0, 7); g.fill(); g.beginPath(); g.arc(r, -r * .45, r * .43, 0, 7); g.fill(); g.fillStyle = '#f0d8a0'; g.beginPath(); g.moveTo(r * 1.35, -r * .48); g.lineTo(r * 1.95, -r * .3); g.lineTo(r * 1.35, -r * .12); g.fill(); g.fillStyle = '#142b31'; g.beginPath(); g.moveTo(-r, 0); g.lineTo(-r * 2.2, -r * .65); g.lineTo(-r * 1.8, r * .35); g.fill(); g.restore(); }
    g.fillStyle = '#ffffff12'; for (let y = 0; y < h; y += 128) g.fillRect(0, y, w, 3);
  }) }));
  const bandaSuelo = (a, b, d0, h0, d1, material) => {
    const nT = Math.max(1, Math.ceil((b - a) / 150));
    for (let z = 0; z < nT; z++) {
      const c = a + (b - a) * z / nT, e = a + (b - a) * (z + 1) / nT, n = Math.max(1, Math.ceil((e - c) / 5)), p = [], u = [], ix = [];
      for (let i = 0; i <= n; i++) { const s = c + (e - c) * i / n, q0 = punto(s, d0, h0), q1 = punto(s, d1, 0); q1.y = suelo(q1.x, q1.z) + .035; p.push(q0.x, q0.y, q0.z, q1.x, q1.y, q1.z); u.push(0, s / 5, 1, s / 5); if (i < n) { const k = i * 2; ix.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals(); lote.agregar(g, material, (c + e) / 2); g.dispose();
    }
  };
  const cierre = (s, lado, p, material) => {
    const pos = [], uv = [], vs = p.map(([d, h]) => punto(s, lado * d, h));
    for (let i = 1; i < vs.length - 1; i++) for (const v of [vs[0], vs[i], vs[i + 1]]) { pos.push(v.x, v.y, v.z); uv.push(0, 0); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); lote.agregar(g, material, s, I, true); g.dispose();
  };
  for (const q of MUROS) {
    const lado = q.lado || 1, d0 = q.d ?? A + .35, alto = q.alto || 4, inclina = q.inclina ?? .65, d1 = d0 + inclina, ancho = q.ancho || .24;
    for (const [a0, b0] of ctx.partes(q.desde, q.hasta)) for (const [a, b] of cortaCruce(a0, b0, lado)) {
      if (q.tipo === 'terrazas') {
        for (let i = 0; i < 3; i++) { const y0 = i ? alto * i / 3 : -.4, y1 = alto * (i + 1) / 3, x0 = d0 + inclina * i / 3, x1 = d0 + inclina * (i + 1) / 3, p = [[x0, y0], [x0, y1], [x1, y1]]; cintaLote(a, b, perfil(p, lado), mPiedra, { cada: 4, uv: 5, sombra: true }); for (const s of [a, b]) cierre(s, lado, [...p, [x1 + ancho, y1], [x0 + ancho, y0]], mPiedra); }
      } else {
        const material = q.tipo === 'mural' ? murales[0] : q.tipo === 'piedra' ? mPiedra : mConcreto;
        if (q.tipo === 'mural') for (let s = a; s < b; s += 24) cintaLote(s, Math.min(s + 24, b), perfil([[d0, -.4], [d1, alto]], lado), murales[Math.floor(s / 24) % 2], { cada: 4, uv: 24, sombra: true, pared: Math.hypot(alto + .4, inclina) });
        else cintaLote(a, b, perfil([[d0, -.4], [d1, alto]], lado), material, { cada: 4, uv: q.tipo === 'piedra' ? 5 : 7, sombra: true, pared: Math.hypot(alto + .4, inclina) });
        cintaLote(a, b, perfil([[d1 - ancho, alto], [d1 + ancho, alto]], lado), q.tipo === 'mural' ? mConcreto : material, { cada: 4, uv: 5 });
        for (const s of [a, b]) cierre(s, lado, [[d0, -.4], [d1, alto], [d1 + ancho, alto], [d0 + ancho, -.4]], q.tipo === 'mural' ? mConcreto : material);
      }
      bandaSuelo(a, b, lado * d1, alto + .025, lado * (d1 + 2.5), M.pasto);
    }
  }
  // Taludes: ladera curva y ondulada que nace en la cuneta, se desvanece en los extremos y empalma con el terreno
  const ladera = (base, manchas, nM) => std(0xffffff, { roughness: 1, map: lienzo(512, 512, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < nM; i++) { const x = azar() * w, y = azar() * h, r = 14 + azar() * 46, c = manchas[azar() * manchas.length | 0]; for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) { const q = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r); q.addColorStop(0, `rgba(${c},.42)`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(x + ox - r, y + oy - r, r * 2, r * 2); } }
    for (let i = 0; i < 15000; i++) { const v = azar(); g.strokeStyle = v < .5 ? `rgba(38,48,16,${.1 + azar() * .25})` : `rgba(166,174,96,${.06 + azar() * .16})`; g.lineWidth = .8 + azar(); const x = azar() * w, y = azar() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (azar() - .5) * 5, y - 3 - azar() * 7); g.stroke(); }
  }) });
  const mLadera = { pasto: ladera('#5c6e35', ['108,114,56', '70,90,38', '120,116,64', '84,104,44'], 70), mixto: ladera('#5f6836', ['118,104,60', '84,102,44', '108,86,50', '96,116,50', '120,124,64'], 80), tierra: ladera('#8a6a43', ['112,78,46', '156,124,82', '94,100,48', '134,96,58'], 70) };
  const RT = 6, onda = (s, k) => Math.sin(s * .19 + k * 1.7) * .5 + Math.sin(s * .47 + k * 2.9) * .3 + Math.sin(s * .083 - k) * .4;
  for (const q of TALUDES) {
    const lado = q.lado || 1, d = q.d ?? A + .9, inclina = q.inclina ?? 2.5, alto = q.alto || 2, material = mLadera[q.color] || mLadera.pasto, arriba = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3();
    for (const [a0, b0] of ctx.partes(q.desde, q.hasta)) for (const [a, b] of cortaCruce(a0, b0, lado)) for (let c = a; c < b; c += 40) {
      const e = Math.min(b, c + 40), n = Math.max(1, Math.round((e - c) / 2.5)), pos = [], uv = [], ix = [], col = RT + 2;
      for (let i = 0; i <= n; i++) {
        const s = c + (e - c) * i / n, x = Math.min(1, (s - a) / 7, (b - s) / 7), f = Math.max(.04, x * x * (3 - 2 * x));
        for (let k = 0; k <= RT; k++) { const t = k / RT, m = Math.sin(Math.PI * t); punto(s, lado * (d + inclina * t + onda(s, k) * .22 * m), alto * f * (t * .72 + t * t * (3 - 2 * t) * .28) * (1 + onda(s, 7) * .07) + onda(s, k) * .12 * m - .04, v); pos.push(v.x, v.y, v.z); uv.push(t * Math.hypot(alto, inclina) / 5, s / 5); }
        punto(s, lado * (d + inclina + 2.4), 0, v); v.y = suelo(v.x, v.z) - .1; pos.push(v.x, v.y, v.z); uv.push((Math.hypot(alto, inclina) + 2.4) / 5, s / 5);
        if (i) for (let k = 0; k < col - 1; k++) { const z = i * col + k, w = z - col; lado > 0 ? ix.push(w, z, w + 1, w + 1, z, z + 1) : ix.push(w, w + 1, z, w + 1, z + 1, z); }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
      const N = g.attributes.normal; let y = 0; for (let i = 0; i < N.count; i++) y += N.getY(i); if (y < 0) { for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; g.setIndex(ix); g.computeVertexNormals(); }
      for (let i = 0; i < N.count; i++) { v.fromBufferAttribute(g.attributes.normal, i).lerp(arriba, .4).normalize(); g.attributes.normal.setXYZ(i, v.x, v.y, v.z); }
      lote.agregar(g, material, (c + e) / 2); g.dispose();
    }
  }
}
