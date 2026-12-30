// Edificios económicos, mobiliario, postes y cables. Todo queda fusionado por el lote común.
import * as THREE from 'three';
import { EDIFICIOS, OBJETOS, POSTES, CABLES } from '../tramos/index.js';

export function crearObjetos(ctx) {
  const { A, azar, lote, mat, M, std, lienzo, punto, suelo, baseVia, baseFrente, local, cilindro, cintaLote } = ctx;
  const reservas = [], geos = new Map(), letreros = new Map(), mVentana = ctx.ventanas;
  const caja = (w, h, d) => { const k = `c|${w}|${h}|${d}`; if (!geos.has(k)) geos.set(k, new THREE.BoxGeometry(w, h, d)); return geos.get(k); };
  const cil = (r0, r1, h, n = 8) => { const k = `c|${r0}|${r1}|${h}|${n}`; if (!geos.has(k)) geos.set(k, new THREE.CylinderGeometry(r0, r1, h, n)); return geos.get(k); };
  const pon = (g, m, s, b, sombra = true) => lote.agregar(g, m, s, b, sombra);
  const bloque = (b, w, h, d, x, y, z, m, s, rx = 0, ry = 0, rz = 0) => pon(caja(w, h, d), m, s, local(b, x, y, z, rx, ry, rz));
  const entre = (b, a, c, r, m, s, n = 6) => { const p = new THREE.Vector3(...a).applyMatrix4(b), q = new THREE.Vector3(...c).applyMatrix4(b); cilindro(p, q, r, m, s, n, true); };
  const color = (v, def) => new THREE.Color(v ?? def).getStyle();
  const baseAbsoluta = (s, d, lado, gira = 0, enVia = false, frente = true) => {
    const p = punto(s, d, 0), y = enVia ? p.y + .025 : suelo(p.x, p.z) + .035;
    return (frente ? baseFrente : baseVia)(s, d, y - p.y, ...(frente ? [lado, gira] : [gira]));
  };
  const mPuerta = mat(0x60452f), mMarco = mat(0xe5e0d2), mVidrio = mat(0x29434a, { roughness: .24, metalness: .15 });
  const mLadrilloBase = std(0xffffff, { map: lienzo(256, 256, (g, w, h) => { g.fillStyle = '#b7a18c'; g.fillRect(0, 0, w, h); for (let y = 0, fila = 0; y < h; y += 16, fila++) for (let x = -16; x < w; x += 32) { const xx = x + (fila % 2) * 16, v = 126 + azar() * 32 | 0; g.fillStyle = `rgb(${v + 24},${v - 12},${v - 30})`; g.fillRect(xx + 1, y + 1, 30, 14); } }) });
  const madera = M.madera, metal = M.metal, naranja = mat(0xd97024), rojo = mat(0xb84432);

  // --- ventanas, puertas y letreros con marco; el material `ventanas` lo enciende luces.js
  const ventana = (b, x, y, z, w, h, s, encendida = azar() < .62) => {
    bloque(b, w + .14, h + .14, .075, x, y, z, mMarco, s); bloque(b, w, h, .045, x, y, z + .055, encendida ? mVentana : mVidrio, s);
    bloque(b, .045, h, .035, x, y, z + .084, mMarco, s); bloque(b, w, .045, .035, x, y, z + .084, mMarco, s);
  };
  const puerta = (b, x, z, w, h, s) => { bloque(b, w + .16, h + .1, .08, x, h / 2, z, mMarco, s); bloque(b, w, h, .06, x, h / 2, z + .055, mPuerta, s); bloque(b, .045, .045, .035, x + w * .32, h * .48, z + .1, M.metal, s); };
  const letrero = (b, texto, w, y, z, s) => {
    if (!texto) return; const k = String(texto); if (!letreros.has(k)) {
      const t = lienzo(768, 128, (g, cw, ch) => { g.fillStyle = '#174c3b'; g.fillRect(0, 0, cw, ch); g.strokeStyle = '#eee6cc'; g.lineWidth = 8; g.strokeRect(6, 6, cw - 12, ch - 12); g.fillStyle = '#f3edda'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 72px "Barlow Condensed",sans-serif'; g.fillText(k, cw / 2, ch / 2 + 3, cw - 42); }, false);
      letreros.set(k, std(0xffffff, { map: t, side: THREE.FrontSide, roughness: .72 }));
    }
    const ancho = Math.min(w, 5.5); pon(new THREE.PlaneGeometry(ancho, .72), letreros.get(k), s, local(b, 0, y, z));
  };
  const techoMaterial = (c, teja) => {
    const clave = `techo|${c}|${teja}`; if (geos.has(clave)) return geos.get(clave); const estilo = color(c, teja ? '#9b4c31' : '#8b9595');
    const t = lienzo(256, 256, (g, w, h) => {
      g.fillStyle = estilo; g.fillRect(0, 0, w, h);
      if (teja) for (let y = 0; y < h; y += 32) for (let x = -16; x < w; x += 32) { g.strokeStyle = '#542c2466'; g.lineWidth = 3; g.beginPath(); g.arc(x + (y % 64 ? 16 : 0), y + 16, 16, 0, Math.PI); g.stroke(); }
      else { g.strokeStyle = '#e1e2d955'; g.lineWidth = 3; for (let x = 0; x < w; x += 20) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } }
      for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(40,35,28,${azar() * .08})`; g.fillRect(azar() * w, azar() * h, 2, 2); }
    }); const m = std(0xffffff, { map: t, roughness: .82 }); geos.set(clave, m); return m;
  };
  const polys = (ps, m, s, b) => {
    const p = [], u = []; for (const poly of ps) for (let i = 1; i < poly.length - 1; i++) for (const v of [poly[0], poly[i], poly[i + 1]]) { p.push(...v); u.push(v[0] / 2, v[2] / 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.computeVertexNormals(); pon(g, m, s, b); g.dispose();
  };
  const techo = (b, w, f, h, tipo, material, s, pared, porch = 0) => {
    const z0 = .35 + porch, z1 = -f - .35;
    if (tipo === 'plano') bloque(b, w + .65, .18, f + .65 + porch, 0, h + .09, (z0 + z1) / 2, material, s);
    else if (tipo === 'unAgua') polys([[[-w / 2 - .35, h + .55, z0], [w / 2 + .35, h + .55, z0], [w / 2 + .35, h + .08, z1], [-w / 2 - .35, h + .08, z1]]], material, s, b);
    else {
      const x = w / 2 + .38, z = (z0 + z1) / 2, y = h + Math.min(1.7, w * .2), a = [-x, h, z0], c = [x, h, z0], d = [0, y, z0], e = [-x, h, z1], f1 = [x, h, z1], g = [0, y, z1];
      polys([[a, d, g, e], [d, c, f1, g]], material, s, b); polys([[[-w / 2, h, 0], [0, y - .06, 0], [w / 2, h, 0]], [[w / 2, h, -f], [0, y - .06, -f], [-w / 2, h, -f]]], pared, s, b);
    }
  };

  for (const q of EDIFICIOS) {
    const s = q.s, lado = q.lado || 1, d = lado * (q.d ?? 9), w = q.ancho || 6, f = q.fondo || 5, h = q.alto || 2.8, gira = (q.gira || 0) * Math.PI / 180;
    const p = punto(s, d, 0), b0 = baseFrente(s, d, 0, lado, gira), esquinas = [[-w / 2, 0, 0], [w / 2, 0, 0], [-w / 2, 0, -f], [w / 2, 0, -f]].map(v => new THREE.Vector3(...v).applyMatrix4(b0));
    const y = q.base === 'via' ? p.y + .04 : Math.max(...esquinas.map(v => suelo(v.x, v.z))) + .06, b = baseFrente(s, d, y - p.y, lado, gira);
    const centro = new THREE.Vector3(0, 0, -f / 2).applyMatrix4(b); reservas.push([centro.x, centro.z, Math.hypot(w, f) / 2 + .7]);
    const tipo = q.tipo || 'casa', pared = q.pared ?? (tipo === 'ladrillo' ? 0xa76850 : [0xe5dbc5, 0xd9e1d4, 0xe8cfa9, 0xd5dfe5][azar() * 4 | 0]);
    const mPared = tipo === 'ladrillo' ? mLadrilloBase : mat(pared), c = new THREE.Color(pared), mZoc = mat(c.clone().multiplyScalar(.52).getHex()), mTecho = techoMaterial(q.colorTecho, q.colorTecho === undefined || [0x9b4c31, 0x98482e, 0xa85535, '#9b4c31', '#a85535'].includes(q.colorTecho));
    const yb = q.base === 'via' ? y - .65 : Math.min(...esquinas.map(v => suelo(v.x, v.z))) - .25;
    bloque(b, w + .08, y - yb, f + .08, 0, (yb - y) / 2, -f / 2, M.conOsc, s);
    if (tipo === 'kiosco') {
      bloque(b, w, h, .16, 0, h / 2, -f, mPared, s); bloque(b, .15, h * .65, f, -w / 2, h * .325, -f / 2, mPared, s); bloque(b, .15, h * .65, f, w / 2, h * .325, -f / 2, mPared, s);
      bloque(b, w * .75, .85, .65, 0, .425, -.3, mZoc, s); bloque(b, w * .8, .09, .85, 0, .89, -.25, madera, s);
      for (const x of [-w / 2, w / 2]) bloque(b, .13, h, .13, x, h / 2, 0, madera, s);
    } else {
      bloque(b, w, .68, f, 0, .34, -f / 2, mZoc, s); bloque(b, w, h - .68, f, 0, .68 + (h - .68) / 2, -f / 2, mPared, s);
      if (tipo === 'bodega') { puerta(b, 0, .045, Math.min(3.4, w * .58), Math.min(2.5, h * .82), s); if (w > 6) ventana(b, w * .36, h * .62, .07, .75, .65, s, false); }
      else if (tipo === 'local') { puerta(b, 0, .05, .9, 2.1, s); for (const x of [-w * .29, w * .29]) ventana(b, x, 1.25, .07, Math.min(1.8, w * .25), 1.65, s); }
      else { puerta(b, 0, .05, .88, 2.05, s); for (const x of w < 4 ? [-w * .27] : [-w * .29, w * .29]) ventana(b, x, 1.45, .07, Math.min(1.15, w * .2), 1.05, s); }
      const pisos = Math.max(1, Math.floor(h / 2.7)); for (let piso = 1; piso < pisos; piso++) for (const x of [-w * .28, 0, w * .28]) ventana(b, x, 1.25 + piso * 2.65, .07, 1.05, 1.1, s);
      if (tipo !== 'bodega') { const lateral = local(b, w / 2 + .02, 0, -f / 2, 0, Math.PI / 2); ventana(lateral, 0, 1.45, 0, Math.min(1.2, f * .3), 1.05, s); }
    }
    let porch = 0;
    if (tipo === 'fonda') {
      porch = 1.25; bloque(b, w + .35, .13, porch + .3, 0, .02, porch / 2, M.con, s); bloque(b, w + .25, .16, .16, 0, h - .15, porch, madera, s);
      for (const x of [-w / 2, -w / 4, w / 4, w / 2]) { bloque(b, .13, h, .13, x, h / 2, porch, madera, s); entre(b, [x, h - .55, porch], [x + (x < 0 ? .4 : -.4), h - .12, porch], .045, madera, s); }
      for (const [a, c] of [[-w / 2, -.8], [.8, w / 2]]) { bloque(b, c - a, .1, .1, (a + c) / 2, .88, porch, madera, s); for (let x = a; x <= c; x += .36) bloque(b, .065, .78, .065, x, .46, porch, madera, s); }
    }
    techo(b, w, f, h, q.techo || 'dosAguas', mTecho, s, mPared, porch); letrero(b, q.letrero, w * .82, h - .38, .14 + porch, s);
  }

  // --- objetos puntuales
  const sueloObjeto = q => baseAbsoluta(q.s, (q.lado || 1) * (q.d ?? 6), q.lado || 1, (q.gira || 0) * Math.PI / 180, q.base === 'via', false);
  for (const q of OBJETOS) {
    if (['cerca', 'malla', 'baranda', 'anden'].includes(q.tipo)) continue;
    const s = q.s, lado = q.lado || 1, b = sueloObjeto(q);
    if (q.tipo === 'tanque') {
      const r = q.radio || 2.2, h = q.alto || 4; pon(cil(r, r, h, 20), M.blanco, s, local(b, 0, h / 2, 0)); pon(cil(r * 1.015, r * 1.015, .48, 20), rojo, s, local(b, 0, h * .72, 0)); pon(new THREE.ConeGeometry(r * 1.09, .8, 20), rojo, s, local(b, 0, h + .4, 0));
      for (const x of [-.28, .28]) entre(b, [x, 0, r + .12], [x, h, r + .12], .035, metal, s); for (let y = .3; y < h; y += .35) entre(b, [-.28, y, r + .12], [.28, y, r + .12], .025, metal, s);
      reservas.push([b.elements[12], b.elements[14], r + 1]);
    } else if (q.tipo === 'parasol') {
      pon(cil(.035, .045, 2.55, 7), metal, s, local(b, 0, 1.275, 0)); const colores = [mat(0xe2b32c), mat(0xc94a35), mat(0x2c7c63), mat(0xe8e1c9)];
      for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, c = (i + 1) * Math.PI / 6, poly = [[0, 2.75, 0], [Math.cos(a) * 1.65, 2.25, Math.sin(a) * 1.65], [Math.cos(c) * 1.65, 2.25, Math.sin(c) * 1.65]]; polys([poly], colores[i % 4], s, b); }
    } else if (q.tipo === 'mesas') {
      for (const z of [0, -2]) { bloque(b, 1.15, .09, .75, 0, .76, z, madera, s); for (const x of [-.45, .45]) for (const zz of [-.25, .25]) bloque(b, .07, .73, .07, x, .365, z + zz, metal, s); for (const x of [-.95, .95]) { bloque(b, .45, .07, .65, x, .45, z, madera, s); bloque(b, .07, .43, .07, x, .215, z, metal, s); } }
    } else if (q.tipo === 'cono') { bloque(b, .42, .05, .42, 0, .025, 0, M.negro, s); pon(new THREE.ConeGeometry(.18, .58, 10), naranja, s, local(b, 0, .34, 0)); pon(cil(.105, .14, .12, 10), M.blanco, s, local(b, 0, .32, 0)); }
    else if (q.tipo === 'mojon') { bloque(b, .25, .7, .25, 0, .35, 0, q.color === 'ladrillo' ? mLadrilloBase : naranja, s); bloque(b, .27, .16, .27, 0, .67, 0, M.blanco, s); }
    else if (q.tipo === 'banca') { for (const z of [-.22, 0, .22]) bloque(b, 1.65, .075, .17, 0, .48, z, madera, s); for (const y of [.78, 1.02]) bloque(b, 1.65, .16, .07, 0, y, -.32, madera, s); for (const x of [-.63, .63]) { bloque(b, .08, .48, .08, x, .24, 0, metal, s); entre(b, [x, .35, -.3], [x, 1.12, -.35], .035, metal, s); } }
    else if (q.tipo === 'carroParqueado') {
      const carro = mat(q.color || [0x607d8b, 0xb54b3c, 0xd6d2c4, 0x385c4c][azar() * 4 | 0]); bloque(b, 1.75, .58, 3.7, 0, .63, 0, carro, s); bloque(b, 1.48, .62, 1.85, 0, 1.18, -.2, mVidrio, s); bloque(b, 1.52, .12, 1.9, 0, 1.52, -.2, carro, s);
      for (const x of [-.88, .88]) for (const z of [-1.18, 1.18]) pon(cil(.34, .34, .2, 12), M.negro, s, local(b, x, .35, z, 0, 0, Math.PI / 2));
      for (const x of [-.58, .58]) bloque(b, .32, .18, .04, x, .72, 1.87, M.blanco, s);
    } else if (q.tipo === 'motoParqueada') {
      const pintura = mat(q.color || 0xa93d2e), rueda = new THREE.TorusGeometry(.31, .065, 6, 14); for (const z of [-.65, .65]) pon(rueda, M.negro, s, local(b, 0, .33, z, 0, Math.PI / 2));
      entre(b, [0, .35, -.65], [0, .75, 0], .045, metal, s); entre(b, [0, .35, .65], [0, .75, 0], .045, metal, s); entre(b, [0, .75, 0], [0, .35, -.1], .05, pintura, s); bloque(b, .3, .13, .65, 0, .82, -.15, M.negro, s); bloque(b, .32, .28, .45, 0, .67, .28, pintura, s); entre(b, [-.32, 1.02, .52], [.32, 1.02, .52], .025, metal, s);
    }
  }

  // --- cercas, malla, miradores y andenes por rango
  const tMalla = lienzo(128, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#a1aaa8'; g.lineWidth = 4; for (let x = -w; x < w * 2; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + w, h); g.moveTo(x, 0); g.lineTo(x - w, h); g.stroke(); } });
  const mMalla = std(0xffffff, { map: tMalla, transparent: true, alphaTest: .25, side: THREE.DoubleSide, metalness: .45, roughness: .5 });
  const paraRangos = (q, f) => { for (const [a, b] of ctx.partes(q.desde, q.hasta)) f(a, b); };
  for (const q of OBJETOS) {
    if (!['cerca', 'malla', 'baranda', 'anden'].includes(q.tipo)) continue; const lado = q.lado || 1, d = q.d ?? 7;
    paraRangos(q, (a, b) => {
      if (q.tipo === 'anden') { const an = q.ancho || 1.5; cintaLote(a, b, [[lado * d, .02], [lado * d, .14], [lado * (d + an), .14], [lado * (d + an), .02]], M.con, { cada: 3, uv: 5 }); return; }
      const sobre = (s, h) => { const p = punto(s, lado * d, h); if (q.base === 'suelo') p.y = suelo(p.x, p.z) + h; return p; };
      const alto = q.tipo === 'baranda' ? 1.1 : q.tipo === 'malla' ? 1.8 : 1.35, material = q.tipo === 'cerca' ? madera : metal;
      for (let s = a; s <= b; s += 3) { const p0 = sobre(s, -.15), p1 = sobre(s, alto); cilindro(p0, p1, q.tipo === 'cerca' ? .07 : .045, material, s, 6, true); }
      if (q.tipo === 'malla') cintaLote(a, b, [[lado * d, .05], [lado * d, alto]], mMalla, { cada: 3, uv: 1.8 });
      else { const hs = q.tipo === 'cerca' ? [.45, .85, 1.25] : [.55, 1.08]; for (const h of hs) for (let s = a; s < b; s += 4) { const e = Math.min(s + 4, b); cilindro(sobre(s, h), sobre(e, h), q.tipo === 'cerca' ? .012 : .035, material, (s + e) / 2, q.tipo === 'cerca' ? 4 : 6, true); } }
    });
  }

  // --- postes de distribución y torre de alta tensión en celosía
  for (const q of POSTES) {
    const s = q.s, lado = q.lado || 1, d = lado * (q.d ?? 7), b = baseAbsoluta(s, d, lado, 0, false, false), tipo = q.tipo || 'concreto';
    if (tipo === 'torre') {
      const niveles = [0, 7, 14, 21, 28], ancho = y => 2.2 - y * .0625, esquina = (i, y) => { const a = Math.PI / 4 + i * Math.PI / 2, r = ancho(y); return [Math.cos(a) * r, y, Math.sin(a) * r]; };
      for (let j = 0; j < niveles.length - 1; j++) { const y0 = niveles[j], y1 = niveles[j + 1]; for (let i = 0; i < 4; i++) { const k = (i + 1) % 4, a = esquina(i, y0), c = esquina(k, y0), d1 = esquina(i, y1), e = esquina(k, y1); entre(b, a, d1, .075, metal, s, 5); entre(b, a, e, .04, metal, s, 5); entre(b, c, d1, .04, metal, s, 5); entre(b, a, c, .045, metal, s, 5); } }
      for (const y of [23, 26]) { entre(b, [-4, y, 0], [4, y, 0], .09, metal, s); entre(b, [-3.5, y, 0], [0, y - 1.5, 0], .05, metal, s); entre(b, [3.5, y, 0], [0, y - 1.5, 0], .05, metal, s); }
      reservas.push([b.elements[12], b.elements[14], 4]); continue;
    }
    const h = tipo === 'luz' ? 9 : tipo === 'metal' ? 11 : 8, material = tipo === 'madera' ? madera : tipo === 'metal' ? metal : M.con;
    pon(cil(tipo === 'madera' ? .1 : .09, tipo === 'madera' ? .16 : .15, h, 8), material, s, local(b, 0, h / 2, 0));
    if (tipo === 'luz') { const fin = lado * 2.5; entre(b, [0, h - .1, 0], [fin, h + .15, 0], .05, metal, s); bloque(b, .75, .13, .32, fin, h + .12, 0, M.blanco, s); }
    if (tipo === 'metal' || tipo === 'concreto' || tipo === 'madera') for (const y of tipo === 'metal' ? [h - 1, h - 2.2] : [h - .7]) { bloque(b, 2.2, .1, .12, 0, y, 0, material, s); for (const x of [-.9, 0, .9]) pon(cil(.045, .055, .25, 6), M.blanco, s, local(b, x, y + .16, 0)); }
  }
  for (const q of CABLES) {
    const hilos = q.hilos || 3, alto = q.alto || 8;
    for (let k = 1; k < q.postes.length; k++) {
      const a = q.postes[k - 1], b = q.postes[k], ss = (a[0] + b[0]) / 2;
      for (let h = 0; h < hilos; h++) {
        const des = (h - (hilos - 1) / 2) * .32, p0 = a[1] * (a[2] + des), p1 = b[1] * (b[2] + des), A0 = punto(a[0], p0, alto), B0 = punto(b[0], p1, alto), largo = A0.distanceTo(B0), ps = [];
        for (let i = 0; i <= 10; i++) { const t = i / 10, p = A0.clone().lerp(B0, t); p.y -= Math.sin(Math.PI * t) * Math.min(2.5, largo * .035); ps.push(p); }
        const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ps), Math.min(36, Math.max(8, Math.ceil(largo / 4))), .018, 3, false); lote.agregar(g, M.metalOsc, ss); g.dispose();
      }
    }
  }
  return { reservas };
}
