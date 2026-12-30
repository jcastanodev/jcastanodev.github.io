// Señales de tránsito, chevrones y vallas: pictogramas originales en canvas y dorso metálico gris.
import * as THREE from 'three';
import { SENALES, CHEVRONES, VALLAS, RANGOS_CHEVRONES } from '../tramos/index.js';

const ROMBOS = new Set(['curvaIzq', 'curvaDer', 'curvaCerradaIzq', 'curvaCerradaDer', 'sinuosa', 'resalto', 'angosta', 'tunel', 'bicicleta', 'altura490']);
const CIRCULARES = new Set(['altura490r', 'noAdelantar', 'noParquear']);
const esRombo = tipo => ROMBOS.has(tipo), esCircular = tipo => tipo.startsWith('vel') || CIRCULARES.has(tipo);

export function crearSenales(ctx) {
  const { A, LARGO, LAZO, TUNEL, pista, via, lote, baseVia, local, lienzo, std, M } = ctx;
  const cacheGeo = new Map(), cacheMat = new Map(), gPoste = new THREE.CylinderGeometry(.045, .055, 1, 8), gris = std(0x858b89, { metalness: .35, roughness: .62 });
  const geometria = (forma, w, h) => {
    const k = `${forma}|${w}|${h}`; if (cacheGeo.has(k)) return cacheGeo.get(k); let g;
    if (forma === 'rect') g = new THREE.PlaneGeometry(w, h);
    else if (forma === 'circulo') { g = new THREE.CircleGeometry(.5, 32); g.scale(w, h, 1); }
    else {
      const s = new THREE.Shape(), p = [];
      if (forma === 'rombo') p.push([0, h / 2], [w / 2, 0], [0, -h / 2], [-w / 2, 0]);
      else if (forma === 'octagono') { const r = .4142; p.push([-w / 2 * r, h / 2], [w / 2 * r, h / 2], [w / 2, h / 2 * r], [w / 2, -h / 2 * r], [w / 2 * r, -h / 2], [-w / 2 * r, -h / 2], [-w / 2, -h / 2 * r], [-w / 2, h / 2 * r]); }
      else if (forma === 'pentagono') p.push([0, h / 2], [w / 2, h * .08], [w * .42, -h / 2], [-w * .42, -h / 2], [-w / 2, h * .08]);
      else if (forma === 'triangulo') p.push([0, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]);
      p.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); s.closePath(); g = new THREE.ShapeGeometry(s);
    }
    g.computeBoundingBox(); const b = g.boundingBox, pos = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) - b.min.x) / (b.max.x - b.min.x), (pos.getY(i) - b.min.y) / (b.max.y - b.min.y));
    cacheGeo.set(k, g); return g;
  };
  const lineas = texto => Array.isArray(texto) ? texto : texto === undefined ? [] : [String(texto)];
  const material = (tipo, texto, w, h) => {
    const k = `${tipo}|${JSON.stringify(texto)}|${w}|${h}`; if (cacheMat.has(k)) return cacheMat.get(k);
    if (tipo === 'reverso') { cacheMat.set(k, gris); return gris; }
    const t = lienzo(512, Math.max(128, Math.min(512, Math.round(512 * h / w))), (g, cw, ch) => {
      const ls = lineas(texto), centro = (x = cw / 2, y = ch / 2) => g.translate(x, y), textoCentro = (t, x, y, tam, color = '#171914', max = cw * .8) => { g.fillStyle = color; g.font = `900 ${tam}px "Barlow Condensed","Arial Narrow",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y, max); };
      const verde = tipo === 'verde' || tipo === 'bandera' || tipo === 'portico', rombo = esRombo(tipo), circular = esCircular(tipo);
      g.clearRect(0, 0, cw, ch); g.fillStyle = verde ? '#096b40' : rombo ? '#f2bd27' : tipo === 'escolar' ? '#c3d62e' : tipo === 'pare' ? '#c92825' : tipo === 'chevronIzq' || tipo === 'chevronDer' ? '#f0ae24' : tipo === 'ledVelocidad' ? '#172023' : '#f3f1e8'; g.fillRect(0, 0, cw, ch);
      if (verde) {
        g.strokeStyle = '#f5f3e9'; g.lineWidth = 9; g.strokeRect(12, 12, cw - 24, ch - 24);
        ls.forEach((l, i) => textoCentro(l, cw / 2, ch * (i + .55) / Math.max(1, ls.length), Math.min(ch / Math.max(1, ls.length) * .62, 100), '#f7f5ec', cw - 55));
      } else if (tipo === 'blanca') ls.forEach((l, i) => textoCentro(l, cw / 2, ch * (i + .5) / Math.max(1, ls.length), ch / Math.max(1, ls.length) * .55, '#20231f', cw - 40));
      else if (rombo) {
        g.strokeStyle = '#171914'; g.fillStyle = '#171914'; g.lineCap = g.lineJoin = 'round'; g.lineWidth = cw * .085;
        const flecha = (cerrada = false, der = true) => { g.save(); centro(); if (!der) g.scale(-1, 1); g.beginPath(); g.moveTo(-cw * .16, ch * .32); g.lineTo(-cw * .16, ch * .02); g.quadraticCurveTo(-cw * .16, -ch * .19, cw * .12, -ch * .2); g.lineTo(cw * .19, -ch * .2); g.stroke(); g.beginPath(); g.moveTo(cw * .27, -ch * .2); g.lineTo(cw * .06, -ch * .34); g.lineTo(cw * .06, -ch * .06); g.closePath(); g.fill(); if (cerrada) { g.lineWidth = cw * .035; g.beginPath(); g.moveTo(-cw * .28, ch * .32); g.lineTo(-cw * .28, -ch * .04); g.stroke(); } g.restore(); };
        if (tipo === 'curvaIzq') flecha(false, false); else if (tipo === 'curvaDer') flecha(false, true); else if (tipo === 'curvaCerradaIzq') flecha(true, false); else if (tipo === 'curvaCerradaDer') flecha(true, true);
        else if (tipo === 'sinuosa') { g.beginPath(); g.moveTo(cw * .57, ch * .82); g.bezierCurveTo(cw * .16, ch * .68, cw * .85, ch * .48, cw * .43, ch * .25); g.stroke(); g.beginPath(); g.moveTo(cw * .4, ch * .1); g.lineTo(cw * .24, ch * .36); g.lineTo(cw * .58, ch * .34); g.fill(); }
        else if (tipo === 'resalto') { g.beginPath(); g.moveTo(cw * .14, ch * .66); g.quadraticCurveTo(cw * .5, ch * .25, cw * .86, ch * .66); g.closePath(); g.fill(); g.fillRect(cw * .12, ch * .7, cw * .76, ch * .05); }
        else if (tipo === 'angosta') { g.lineWidth = cw * .065; g.beginPath(); g.moveTo(cw * .25, ch * .18); g.lineTo(cw * .38, ch * .48); g.lineTo(cw * .25, ch * .82); g.moveTo(cw * .75, ch * .18); g.lineTo(cw * .62, ch * .48); g.lineTo(cw * .75, ch * .82); g.stroke(); }
        else if (tipo === 'tunel') { g.lineWidth = cw * .07; g.beginPath(); g.moveTo(cw * .22, ch * .75); g.lineTo(cw * .22, ch * .48); g.arc(cw * .5, ch * .48, cw * .28, Math.PI, 0); g.lineTo(cw * .78, ch * .75); g.stroke(); g.fillRect(cw * .17, ch * .73, cw * .66, ch * .06); }
        else if (tipo === 'bicicleta') { g.lineWidth = cw * .035; for (const x of [.3, .7]) { g.beginPath(); g.arc(cw * x, ch * .64, cw * .15, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(cw * .3, ch * .64); g.lineTo(cw * .43, ch * .39); g.lineTo(cw * .58, ch * .64); g.lineTo(cw * .3, ch * .64); g.lineTo(cw * .48, ch * .64); g.lineTo(cw * .62, ch * .34); g.lineTo(cw * .7, ch * .64); g.moveTo(cw * .39, ch * .36); g.lineTo(cw * .49, ch * .36); g.moveTo(cw * .59, ch * .3); g.lineTo(cw * .7, ch * .32); g.stroke(); }
        else if (tipo === 'altura490') { textoCentro('4,90 m', cw / 2, ch / 2, ch * .25); g.lineWidth = cw * .035; for (const [y, d] of [[.17, 1], [.83, -1]]) { g.beginPath(); g.moveTo(cw * .22, ch * (y + d * .08)); g.lineTo(cw * .5, ch * y); g.lineTo(cw * .78, ch * (y + d * .08)); g.stroke(); } }
      } else if (tipo === 'escolar') {
        g.fillStyle = '#17201b'; for (const [x, y, r] of [[.39, .29, .055], [.61, .34, .047]]) { g.beginPath(); g.arc(cw * x, ch * y, cw * r, 0, 7); g.fill(); }
        g.lineWidth = cw * .045; g.lineCap = 'round'; g.beginPath(); g.moveTo(cw * .4, ch * .38); g.lineTo(cw * .35, ch * .59); g.lineTo(cw * .27, ch * .78); g.moveTo(cw * .35, ch * .59); g.lineTo(cw * .48, ch * .76); g.moveTo(cw * .38, ch * .43); g.lineTo(cw * .57, ch * .52); g.moveTo(cw * .61, ch * .41); g.lineTo(cw * .62, ch * .59); g.lineTo(cw * .55, ch * .76); g.moveTo(cw * .62, ch * .59); g.lineTo(cw * .73, ch * .74); g.stroke();
      } else if (circular) {
        g.fillStyle = tipo === 'noParquear' ? '#235692' : '#f5f3ec'; g.beginPath(); g.arc(cw / 2, ch / 2, cw * .46, 0, 7); g.fill(); g.strokeStyle = '#c92d27'; g.lineWidth = cw * .085; g.stroke();
        if (tipo.startsWith('vel')) textoCentro(tipo.slice(3), cw / 2, ch * .52, ch * .46);
        else if (tipo === 'altura490r') textoCentro('4,90', cw / 2, ch * .52, ch * .28);
        else if (tipo === 'noParquear') { textoCentro('E', cw / 2, ch * .51, ch * .47, '#f5f3ec'); g.strokeStyle = '#c92d27'; g.lineWidth = cw * .07; g.beginPath(); g.moveTo(cw * .22, ch * .22); g.lineTo(cw * .78, ch * .78); g.stroke(); }
        else { for (const [x, col] of [[.34, '#171914'], [.65, '#c92d27']]) { g.fillStyle = col; g.fillRect(cw * (x - .1), ch * .39, cw * .2, ch * .24); g.fillRect(cw * (x - .07), ch * .31, cw * .14, ch * .12); g.beginPath(); g.arc(cw * (x - .06), ch * .66, cw * .035, 0, 7); g.arc(cw * (x + .06), ch * .66, cw * .035, 0, 7); g.fill(); } }
      } else if (tipo === 'pare') { g.strokeStyle = '#f8f3e9'; g.lineWidth = 10; g.strokeRect(22, 22, cw - 44, ch - 44); textoCentro('PARE', cw / 2, ch * .52, ch * .31, '#f8f3e9', cw * .85); }
      else if (tipo === 'cedaPaso') { g.fillStyle = '#f5f2e9'; g.beginPath(); g.moveTo(cw * .5, ch * .77); g.lineTo(cw * .82, ch * .25); g.lineTo(cw * .18, ch * .25); g.closePath(); g.fill(); }
      else if (tipo === 'chevronIzq' || tipo === 'chevronDer') { g.save(); if (tipo === 'chevronIzq') { g.translate(cw, 0); g.scale(-1, 1); } g.strokeStyle = '#171914'; g.lineWidth = cw * .25; g.lineJoin = 'miter'; g.beginPath(); g.moveTo(cw * .31, ch * .13); g.lineTo(cw * .7, ch * .5); g.lineTo(cw * .31, ch * .87); g.stroke(); g.restore(); }
      else if (tipo === 'ledVelocidad') { textoCentro('SU VELOCIDAD', cw / 2, ch * .18, ch * .12, '#e7e9dc'); g.shadowColor = '#ff2d20'; g.shadowBlur = 18; textoCentro(String(texto || '50'), cw / 2, ch * .58, ch * .52, '#ff392c'); g.shadowBlur = 0; for (let x = 30; x < cw; x += 28) for (let y = 30; y < ch; y += 28) { g.fillStyle = '#ff392c22'; g.fillRect(x, y, 3, 3); } }
    }, false);
    const m = std(0xffffff, { map: t, side: THREE.FrontSide, roughness: .58, emissive: tipo === 'ledVelocidad' ? 0x661109 : 0x000000, emissiveIntensity: tipo === 'ledVelocidad' ? .5 : 0 }); cacheMat.set(k, m); return m;
  };
  const formaDe = tipo => esRombo(tipo) ? 'rombo' : tipo === 'escolar' ? 'pentagono' : esCircular(tipo) ? 'circulo' : tipo === 'pare' ? 'octagono' : tipo === 'cedaPaso' ? 'triangulo' : 'rect';
  const panel = ({ s, base, tipo = 'verde', texto, w, h, altura, x = 0, postes = true, forma, materialPropio }) => {
    forma = forma || formaDe(tipo); const y = altura + h / 2, g = geometria(forma, w, h), mat = materialPropio || material(tipo, texto, w, h);
    lote.agregar(g, mat, s, local(base, x, y, .036), true); lote.agregar(g, gris, s, local(base, x, y, -.036, 0, Math.PI), true);
    if (postes) for (const xx of w > 2 ? [-w * .34, w * .34] : [0]) lote.agregar(gPoste, M.metal, s, local(base, x + xx, (altura + h) / 2 - .18, -.075, 0, 0, 0, 1, altura + h + .36, 1), true);
    if (tipo === 'ledVelocidad') { lote.agregar(new THREE.BoxGeometry(.78, .055, .48), std(0x243e50, { metalness: .35, roughness: .35 }), s, local(base, x, altura + h + .3, -.08, -.32), true); lote.agregar(gPoste, M.metal, s, local(base, x, altura + h + .12, -.12, Math.PI / 2, 0, 0, 1, .45, 1)); }
  };
  const dimensiones = tipo => tipo === 'verde' ? [5, 2.2, 2.2] : tipo === 'bandera' ? [4.5, 1.4, 5.2] : tipo === 'chevronIzq' || tipo === 'chevronDer' ? [.9, 1.1, 2] : tipo === 'ledVelocidad' ? [.9, 1.1, 2] : [.85, .85, 2];
  const una = q => {
    const tipo = q.tipo || 'verde', lado = q.lado || 1, d = lado * (q.d ?? 6.9), gira = (q.gira || 0) * Math.PI / 180, [w0, h0, a0] = dimensiones(tipo), w = q.ancho || w0, h = q.alto || h0, altura = q.altura ?? a0;
    if (tipo === 'portico') {
      const base = baseVia(q.s, 0, 0, gira), ps = Array.isArray(q.texto?.[0]) ? q.texto : [q.texto || []], ancho = q.ancho || (ps.length > 1 ? 4.2 : 5.4), alto = q.alto || 1.5, alt = q.altura ?? 5.2;
      for (const x of [-A - .75, A + .75]) lote.agregar(new THREE.CylinderGeometry(.11, .15, alt + alto + .3, 8), M.metal, q.s, local(base, x, (alt + alto + .3) / 2 - .15, -.15), true);
      lote.agregar(new THREE.BoxGeometry(2 * A + 1.7, .16, .18), M.metal, q.s, local(base, 0, alt - .1, -.15), true);
      ps.forEach((texto, i) => panel({ s: q.s, base, tipo, texto, w: ancho, h: alto, altura: alt, x: ps.length === 1 ? 0 : (i ? 2.35 : -2.35), postes: false }));
    } else if (tipo === 'bandera') {
      const base = baseVia(q.s, d, 0, gira); panel({ s: q.s, base, tipo, texto: q.texto, w, h, altura, postes: false });
      const x = -w / 2 - .32; lote.agregar(new THREE.CylinderGeometry(.09, .13, altura + h + .3, 8), M.metal, q.s, local(base, x, (altura + h + .3) / 2 - .15, -.12), true); lote.agregar(new THREE.BoxGeometry(w + .4, .12, .12), M.metal, q.s, local(base, -.05, altura + h + .08, -.12), true);
    } else {
      const forma = tipo === 'reverso' ? ({ rombo: 'rombo', octagono: 'octagono', rect: 'rect' }[q.texto] || 'rect') : undefined;
      panel({ s: q.s, base: baseVia(q.s, d, 0, gira), tipo, texto: q.texto, w, h, altura, forma });
    }
  };
  for (const q of SENALES) una(q);
  const apagado = s => RANGOS_CHEVRONES.some(q => ctx.enRango(s, q));
  const automatico = (s, tipo, lado, d = A + 1.1) => una({ s, lado, d, tipo, altura: .9 });
  for (let s = 0; s < LARGO; s += 24) {
    const k = via(s + 12).k;
    if (apagado(s) || Math.abs(k) < .014 || s > TUNEL[0] - 30 && s < LAZO[1] || pista.aberturas.some(q => s > q[0] - 5 && s < q[1] + 5) || pista.tramos.some(t => t[0] === 1 && s > t[1] - 3 && s < t[2] + 3)) continue;
    const lado = k > 0 ? -1 : 1; automatico(s, k > 0 ? 'chevronIzq' : 'chevronDer', lado);
  }
  for (let s = LAZO[0] + 24; s < LAZO[1] - 10; s += 26) if (!apagado(s)) automatico(s, 'chevronDer', 1, A + .75);
  for (const q of CHEVRONES) for (const [a, b] of ctx.partes(q.desde, q.hasta)) for (let s = a; s <= b; s += q.cada || 8) una({ s, lado: q.lado || -1, d: q.d ?? A + 1.1, tipo: (q.dir || 1) > 0 ? 'chevronIzq' : 'chevronDer', altura: q.altura ?? 1.1 });

  // Vallas genéricas: los textos y colores los define cada tramo, nunca hay marcas incorporadas.
  for (const q of VALLAS) {
    const w = q.ancho || 4, h = q.alto || 2, altura = q.altura ?? 2.1, base = baseVia(q.s, (q.lado || 1) * (q.d ?? 8), 0, (q.gira || 0) * Math.PI / 180);
    // Se reutiliza la caché con una textura de valla cuando hay colores propios.
    const clave = `valla|${q.titulo}|${JSON.stringify(q.lineas)}|${q.fondo}|${q.tinta}|${w}|${h}`;
    if (!cacheMat.has(clave)) {
      const t = lienzo(768, Math.max(192, Math.round(768 * h / w)), (g, cw, ch) => { g.fillStyle = q.fondo || '#e8dfc5'; g.fillRect(0, 0, cw, ch); g.strokeStyle = q.tinta || '#183d32'; g.lineWidth = 12; g.strokeRect(10, 10, cw - 20, ch - 20); textoValla(g, cw, ch, q); }, false);
      cacheMat.set(clave, std(0xffffff, { map: t, side: THREE.FrontSide, roughness: .7 }));
    }
    panel({ s: q.s, base, tipo: 'blanca', w, h, altura, postes: false, materialPropio: cacheMat.get(clave) });
    const patas = q.patas ?? 2; for (let i = 0; i < patas; i++) { const x = patas === 1 ? 0 : -w * .38 + i * w * .76 / (patas - 1); lote.agregar(new THREE.CylinderGeometry(.07, .1, altura + h, 7), M.metalOsc, q.s, local(base, x, (altura + h) / 2 - .15, -.15), true); }
    lote.agregar(new THREE.BoxGeometry(w * .9, .07, .07), M.metalOsc, q.s, local(base, 0, altura + h * .45, -.22, 0, 0, .35));
  }
}

function textoValla(g, w, h, q) {
  const tinta = q.tinta || '#183d32'; g.fillStyle = tinta; g.textAlign = 'center'; g.textBaseline = 'middle';
  if (q.titulo) { g.font = `800 ${Math.min(100, h * .28) | 0}px "Barlow Condensed",sans-serif`; g.fillText(q.titulo, w / 2, h * .28, w * .88); }
  const ls = Array.isArray(q.lineas) ? q.lineas : q.lineas ? [q.lineas] : []; ls.forEach((l, i) => { g.font = `600 ${Math.min(64, h * .18) | 0}px "Barlow Condensed",sans-serif`; g.fillText(l, w / 2, h * (.58 + i * .2), w * .86); });
}
