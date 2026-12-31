// Motor de detalles declarados por los tramos: pintura, vegetación y lotes estáticos por 160 m.
import * as THREE from 'three';
import { PINTURA, MARCAS, RESALTOS, TACHES, ARBOLES, LIMPIAR, MUROS } from '../tramos/index.js';
import * as Especies from './especies.js';
import { crearBordes, alturaTalud } from './bordes.js';
import { crearSenales } from './senales.js';
import { crearObjetos } from './objetos.js';
import { dentroContorno, enIslaPasto, apagadoCruce, abiertoPorCruce, SIN_LINEAS } from './cruces.js';

const mod = (n, m) => ((n % m) + m) % m;
const mix = (a, b, t) => a + (b - a) * t;
const semilla = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// Geometría mundial fusionada por material y trozo: un dibujo, no uno por objeto repetido.
class Lote {
  constructor(G, largo) { this.G = G; this.largo = largo; this.b = new Map(); this.mallas = []; this.I = new THREE.Matrix4(); }
  agregar(g, mat, s, M = this.I, sombra = false) {
    const trozo = Math.floor(mod(s, this.largo) / 160), k = `${trozo}|${mat.uuid}|${sombra ? 1 : 0}`;
    let b = this.b.get(k); if (!b) { b = { mat, sombra, gs: [] }; this.b.set(k, b); }
    const q = g.index ? g.toNonIndexed() : g.clone(); q.applyMatrix4(M);
    if (!q.attributes.normal) q.computeVertexNormals();
    const n = q.attributes.position.count;
    if (!q.attributes.uv) q.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n * 2), 2));
    if (!q.attributes.color) { const c = new Float32Array(n * 3); c.fill(1); q.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); }
    b.gs.push(q);
  }
  terminar() {
    for (const b of this.b.values()) {
      const g = new THREE.BufferGeometry();
      for (const [nombre, tam] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) {
        const a = []; for (const q of b.gs) { const v = q.attributes[nombre].array; for (let i = 0; i < v.length; i++) a.push(v[i]); }
        g.setAttribute(nombre, new THREE.Float32BufferAttribute(a, tam));
      }
      g.computeBoundingSphere(); const m = new THREE.Mesh(g, b.mat); m.castShadow = b.sombra; m.receiveShadow = true; this.G.add(m);
      // lo pequeño (señales, postes, pintura) deja de dibujarse antes que lo grande (muros, barandas, laderas)
      const n = g.attributes.position.count; this.mallas.push({ m, o: g.boundingSphere.center, r: g.boundingSphere.radius, ver: n < 700 ? 300 : n < 2500 ? 480 : 1000, sombra: b.sombra });
      for (const q of b.gs) q.dispose();
    }
    this.b.clear();
  }
}

export function crearDetalles(G, base) {
  const { via, punto, suelo, cinta, lienzo, A, LARGO, movil } = base;
  const azar = semilla(0x0b0c3a0), lote = new Lote(G, LARGO), I = new THREE.Matrix4(), cacheMat = new Map();
  const std = base.std;
  const mat = (color, o = {}) => {
    const k = `${color}|${JSON.stringify(o)}`; if (!cacheMat.has(k)) cacheMat.set(k, std(color, o)); return cacheMat.get(k);
  };
  const M = {
    con: base.con, conOsc: base.conOsc, def: base.def,
    metal: mat(0x8c9292, { metalness: .55, roughness: .48 }),
    metalOsc: mat(0x4e5859, { metalness: .55, roughness: .5 }),
    amarillo: mat(0xe3ad20, { roughness: .76 }),
    negro: mat(0x252722), madera: mat(0x67503a), blanco: mat(0xe8e5d9),
    pasto: mat(0x426323, { roughness: 1 }), tierra: mat(0x796044, { roughness: 1 })
  };
  const partes = (a, b) => b < a ? [[a, LARGO], [0, b]] : [[a, b]];
  const enRango = (s, q) => { s = mod(s, LARGO); return q.desde <= q.hasta ? s >= q.desde && s <= q.hasta : s >= q.desde || s <= q.hasta; };
  const restar = (intervalos, a, b) => intervalos.flatMap(([c, d]) => b <= c || a >= d ? [[c, d]] : [[c, Math.max(c, a)], [Math.min(d, b), d]].filter(q => q[1] - q[0] > .05));
  const baseVia = (s, d, h = 0, gira = 0, escala = 1) => {
    const v = via(s), p = punto(s, d, h), q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), v.r - Math.PI / 2 + gira);
    return new THREE.Matrix4().compose(p, q, new THREE.Vector3(escala, escala, escala));
  };
  const baseFrente = (s, d, h = 0, lado = 1, gira = 0) => {
    const v = via(s), p = punto(s, d, h), q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), v.r + (lado < 0 ? Math.PI : 0) + gira);
    return new THREE.Matrix4().compose(p, q, new THREE.Vector3(1, 1, 1));
  };
  const local = (b, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => b.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)));
  const cilindros = new Map();
  const cilindro = (a, b, r, material, s, radial = 6, sombra = false) => {
    const d = b.clone().sub(a), l = d.length(); if (l < .001) return;
    const k = `${r}|${radial}`; if (!cilindros.has(k)) cilindros.set(k, new THREE.CylinderGeometry(r, r, 1, radial));
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    const T = new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(.5), q, new THREE.Vector3(1, l, 1)); lote.agregar(cilindros.get(k), material, s, T, sombra);
  };
  const cintaLote = (a, b, perfil, material, o = {}) => {
    if (b - a < .03) return; const n = Math.max(1, Math.ceil((b - a) / 150));
    for (let i = 0; i < n; i++) { const c = mix(a, b, i / n), d = mix(a, b, (i + 1) / n), q = cinta(c, d, perfil, material, o); if (o.pared) { const u = q.geometry.attributes.uv; for (let j = 0; j < u.count; j++) u.setXY(j, u.getY(j), u.getX(j) / o.pared); } lote.agregar(q.geometry, material, (c + d) / 2, I, !!o.sombra); q.geometry.dispose(); }
  };
  const ctx = { ...base, azar, lote, M, mat, partes, enRango, restar, baseVia, baseFrente, local, cilindro, cintaLote, I };

  crearBordes(ctx);
  crearSenales(ctx);
  const cosas = crearObjetos(ctx) || {};

  // --- líneas de calzada: se resuelve un solo estilo en cada intervalo
  const pintura = lienzo(128, 128, (g, w, h) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 380; i++) { g.globalAlpha = .25 + azar() * .65; g.fillRect(azar() * w, azar() * h, .5 + azar() * 2.5, .5 + azar() * 5); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  });
  const opcPintura = { transparent: true, alphaTest: .18, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, roughness: .86 };
  const pBlanca = std(0xe5e2d6, { map: pintura, ...opcPintura }), pAmarilla = std(0xe2ad25, { map: pintura, ...opcPintura });
  const solidaBlanca = mat(0xe5e2d6, { polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), solidaAmarilla = mat(0xe5ae20, { polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  const cortes = new Set([0, LARGO]); for (const q of PINTURA) for (const [a, b] of partes(q.desde, q.hasta)) { cortes.add(a); cortes.add(b); }
  for (const [a, b] of SIN_LINEAS) { cortes.add(mod(a, LARGO)); cortes.add(mod(b, LARGO)); }
  const cs = [...cortes].sort((a, b) => a - b), intervalos = [];
  for (let i = 0; i < cs.length - 1; i++) {
    const a = cs[i], b = cs[i + 1]; if (b - a < .05) continue; const s = (a + b) / 2;
    let q = null; for (let j = PINTURA.length - 1; j >= 0; j--) if (enRango(s, PINTURA[j])) { q = PINTURA[j]; break; }
    const e = apagadoCruce(s) ? { izq: 'nada', centro: 'nada', der: 'nada' } : { izq: q?.izq || 'blanca', centro: q?.centro || 'discontinua', der: q?.der || 'blanca' }, ant = intervalos[intervalos.length - 1];
    if (ant && ant.izq === e.izq && ant.centro === e.centro && ant.der === e.der) ant.hasta = b; else intervalos.push({ desde: a, hasta: b, ...e });
  }
  const linea = (a, b, d, color, ancho = .13) => cintaLote(a, b, [[d - ancho / 2, .012], [d + ancho / 2, .012]], color === 'amarilla' ? pAmarilla : pBlanca, { cada: 2, uv: 3 });
  for (const q of intervalos) {
    if (q.izq !== 'nada') linea(q.desde, q.hasta, 3.75, q.izq);
    if (q.der !== 'nada') linea(q.desde, q.hasta, -3.75, q.der);
    if (q.centro === 'continua') linea(q.desde, q.hasta, 0, 'blanca');
    if (q.centro === 'dobleAmarilla') { linea(q.desde, q.hasta, -.12, 'amarilla', .12); linea(q.desde, q.hasta, .12, 'amarilla', .12); }
    // 3,5 m de trazo y 7,5 m de vacío, medidos sobre la vía.
    if (q.centro === 'discontinua') for (let s = q.desde; s < q.hasta; s += 11) linea(s, Math.min(s + 3.5, q.hasta), 0, 'blanca');
  }

  // Una placa de piso conserva la curva y el peralte; sus UV recorren la marca al avanzar.
  const placa = (a, b, d0, d1, material, h = .014) => {
    const q = cinta(a, b, [[d0, h], [d1, h]], material, { cada: 1, uv: 1 }), u = q.geometry.attributes.uv, n = u.count / 2 - 1;
    // u = 0 en el borde izquierdo de la vía (d mayor): así la lectura de la marca no sale en espejo
    for (let i = 0; i < u.count; i++) u.setXY(i, 1 - i % 2, Math.floor(i / 2) / n);
    lote.agregar(q.geometry, material, (a + b) / 2); q.geometry.dispose();
  };
  const marcasCache = new Map();
  const materialMarca = (tipo, texto = '', color = '') => {
    const k = `${tipo}|${texto}|${color}`; if (marcasCache.has(k)) return marcasCache.get(k);
    const t = lienzo(512, 1024, (g, w, h) => {
      g.clearRect(0, 0, w, h); g.fillStyle = g.strokeStyle = color || (tipo === 'escolar' || tipo === 'achurado' ? '#e7b324' : '#eeece1');
      g.lineCap = g.lineJoin = 'round';
      const flecha = (x, y, largo, ancho, curva = 0) => {
        g.save(); g.translate(x, y); g.lineWidth = ancho * .25; g.beginPath(); g.moveTo(0, largo * .42); if (curva) { g.quadraticCurveTo(0, -largo * .05, curva * largo * .12, -largo * .2); g.lineTo(curva * largo * .3, -largo * .2); } else g.lineTo(0, -largo * .4); g.stroke();
        const xx = curva ? curva * largo * .3 : 0, yy = curva ? -largo * .2 : -largo * .43; g.beginPath(); if (curva) { g.moveTo(xx + curva * largo * .15, yy); g.lineTo(xx - curva * largo * .13, yy - ancho * .45); g.lineTo(xx - curva * largo * .13, yy + ancho * .45); } else { g.moveTo(xx, yy - largo * .15); g.lineTo(xx - ancho * .45, yy + largo * .13); g.lineTo(xx + ancho * .45, yy + largo * .13); } g.closePath(); g.fill(); g.restore();
      };
      if (tipo === 'flecha') flecha(w / 2, h / 2, h * .75, w * .7);
      else if (tipo === 'flechaIzq') flecha(w / 2, h * .54, h * .7, w * .65, -1);
      else if (tipo === 'flechaRectaIzq') { flecha(w * .62, h * .5, h * .72, w * .48); flecha(w * .4, h * .57, h * .62, w * .48, -1); }
      else if (tipo === 'flechaVuelta') { g.lineWidth = w * .13; g.beginPath(); g.moveTo(w * .65, h * .84); g.lineTo(w * .65, h * .36); g.bezierCurveTo(w * .65, h * .07, w * .25, h * .07, w * .25, h * .38); g.lineTo(w * .25, h * .65); g.stroke(); g.beginPath(); g.moveTo(w * .25, h * .79); g.lineTo(w * .08, h * .52); g.lineTo(w * .43, h * .52); g.closePath(); g.fill(); }
      else if (tipo === 'escolar') { g.beginPath(); g.moveTo(w / 2, h * .08); g.lineTo(w * .9, h / 2); g.lineTo(w / 2, h * .92); g.lineTo(w * .1, h / 2); g.closePath(); g.fill(); g.strokeStyle = '#252515'; g.lineWidth = 20; g.stroke(); }
      else if (tipo === 'achurado') { g.lineWidth = 28; for (let y = -w; y < h + w; y += 130) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y - w); g.stroke(); } g.lineWidth = 22; g.strokeRect(12, 12, w - 24, h - 24); }
      else if (tipo === 'cedaPaso') { g.beginPath(); g.moveTo(w * .1, h * .12); g.lineTo(w * .9, h * .12); g.lineTo(w * .5, h * .88); g.closePath(); g.fill(); }
      else if (tipo === 'texto') {
        // Letras de pie a lo ancho del carril y estiradas en el sentido de la marcha (alto ~3,5 veces el ancho de cada letra)
        const txt = String(texto), F = 240; g.font = `900 ${F}px "Arial Narrow","Barlow Condensed",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
        const W0 = g.measureText(txt).width, avance = W0 / [...txt].length, sx = w * .9 / W0, sy = Math.min(3.5 * avance * sx / (.72 * F), h * .86 / (.72 * F));
        g.translate(w / 2, h / 2); g.scale(sx, sy); g.fillText(txt, 0, 0);
      }
    }, false);
    const m = std(0xffffff, { map: t, transparent: true, alphaTest: .12, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, roughness: .9 }); marcasCache.set(k, m); return m;
  };
  for (const q of MARCAS) {
    const lado = q.lado || 1, d = lado * (q.d ?? 2.35), L = q.largo || (q.tipo === 'texto' ? 4.8 : 4.5);
    if (q.tipo === 'cebra') for (let s = q.s - L / 2; s < q.s + L / 2; s += .85) cintaLote(s, Math.min(s + .43, q.s + L / 2), [[-A, .014], [A, .014]], solidaBlanca, { cada: 1 });
    else if (q.tipo === 'lineasReductoras') for (let g = 0; g < 3; g++) for (let j = 0; j < 3; j++) { const s = q.s + g * 5 + j * .55; cintaLote(s, s + .25, [[-A, .014], [A, .014]], solidaBlanca, { cada: 1 }); }
    else { const ancho = q.ancho || (q.tipo === 'texto' ? 1.35 : q.tipo === 'achurado' ? 1.5 : 2.1), d0 = q.tipo === 'achurado' ? d : d - ancho / 2, d1 = q.tipo === 'achurado' ? d + lado * ancho : d + ancho / 2; placa(q.s - L / 2, q.s + L / 2, Math.min(d0, d1), Math.max(d0, d1), materialMarca(q.tipo, q.texto, q.color)); }
  }

  // --- resaltos: lomo suave de 7 cm y triángulos que siguen esa misma superficie
  for (const q of RESALTOS) {
    const L = q.largo || 4, ns = 12, nd = 8, pos = [], uv = [], ix = [], altura = t => .014 + .07 * Math.sin(Math.PI * t) ** 2;
    for (let i = 0; i <= ns; i++) { const t = i / ns; for (let j = 0; j <= nd; j++) { const p = punto(q.s - L / 2 + t * L, -A + 2 * A * j / nd, altura(t)); pos.push(p.x, p.y, p.z); uv.push(j / nd, t); if (i < ns && j < nd) { const k = i * (nd + 1) + j; ix.push(k, k + nd + 1, k + 1, k + 1, k + nd + 1, k + nd + 2); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); lote.agregar(g, solidaAmarilla, q.s); g.dispose();
    for (const d of [-3.25, -1.1, 1.1, 3.25]) {
      // La base queda del lado que llega el conductor y la punta apunta en el sentido de la marcha, como en el resalto real de 3750.
      const P = [], U = [], centro = [q.s, d], vertices = [[q.s - L * .35, d - .52], [q.s - L * .35, d + .52], [q.s + L * .35, d]];
      for (const v of [vertices[0], vertices[1], centro, vertices[1], vertices[2], centro, vertices[2], vertices[0], centro]) { const t = (v[0] - q.s + L / 2) / L, p = punto(v[0], v[1], altura(Math.max(0, Math.min(1, t))) + .006); P.push(p.x, p.y, p.z); U.push(0, 0); }
      const t = new THREE.BufferGeometry(); t.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); t.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); t.computeVertexNormals(); lote.agregar(t, solidaBlanca, q.s); t.dispose();
    }
  }
  const gTache = new THREE.BoxGeometry(.13, .035, .19);
  for (const q of TACHES) for (const [a0, b0] of partes(q.desde, q.hasta)) {
    const material = mat(q.color === 'blanco' ? 0xf2eee0 : q.color === 'rojo' ? 0xc8412d : q.color && q.color !== 'amarillo' ? q.color : 0xe5b72c, { roughness: .45 }), lado = q.lado || 1;
    for (let s = a0; s <= b0; s += q.cada || 3) {
      if (abiertoPorCruce(s, lado) || apagadoCruce(s)) continue;
      const d = lado * (q.d ?? 4.6), T = local(baseVia(s, d, .025), 0, 0, 0); lote.agregar(gTache, material, s, T);
    }
  }

  lote.terminar();

  // --- especies reales del juego, automáticas y listadas, en parcelas cerca/lejos
  const especies = Especies.crearEspecies(THREE, azar), matV = Especies.materialEspecies?.(THREE, azar) || std(0xffffff, { vertexColors: true, roughness: 1 });
  const profundidadV = matV.map ? new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: matV.map, alphaTest: matV.alphaTest || .45, side: THREE.DoubleSide }) : null;
  const disponible = nombre => especies[nombre] || especies.bosque || especies[Object.keys(especies)[0]];
  const clases = [
    ['bosque', 3400, 13, [.7, 1.35]], ['yarumo', 1000, 12, [.75, 1.25]], ['saman', 550, 15, [.75, 1.2]],
    ['eucalipto', 1250, 13, [.75, 1.3]], ['guadual', 850, 13, [.8, 1.25]], ['platano', 3000, 9.5, [.8, 1.3]],
    ['cafe', 14000, 8.5, [.7, 1.2]], ['arbusto', 12000, 7.5, [.65, 1.35], 40], ['pastoAlto', 11000, 7.5, [.7, 1.3], 40],
    ['bosque', 3800, 8, [.35, .65], 40]
  ];
  const celdas = new Map(), TT = 150, bx = base.bx, bz = base.bz, aX = base.aX, aZ = base.aZ, radioEspecie = new Map();
  const radio = nombre => {
    if (radioEspecie.has(nombre)) return radioEspecie.get(nombre); const e = disponible(nombre); if (!e) return 1;
    e.cerca.computeBoundingBox(); const b = e.cerca.boundingBox, r = Math.max(Math.abs(b.min.x), Math.abs(b.max.x), Math.abs(b.min.z), Math.abs(b.max.z)); radioEspecie.set(nombre, Math.max(.4, r)); return radioEspecie.get(nombre);
  };
  const limpio = (s, lado, d) => LIMPIAR.some(q => (q.lado || lado) === lado && enRango(s, q) && d < (q.d ?? 12));
  const reservado = (x, z, r = 2) => !base.libre(x, z, r) || (cosas.reservas || []).some(q => Math.hypot(x - q[0], z - q[1]) < q[2] + r);
  const agregarArbol = (nombre, x, y, z, escala, giro, tono, s = null, lado = 1) => {
    if (nombre === 'enredadera' && s !== null) giro = via(s).r + (lado < 0 ? Math.PI : 0);
    const k = Math.floor((x - bx) / TT) + ',' + Math.floor((bz - z) / TT) + '|' + nombre;
    if (!celdas.has(k)) celdas.set(k, { nombre, lista: [] }); celdas.get(k).lista.push([x, y, z, escala, giro, tono]);
  };
  for (const [nombre, total, min, esc, max = 130] of clases) {
    if (!disponible(nombre)) continue; const n = movil ? Math.round(total * .5) : total, bajo = nombre === 'arbusto' || nombre === 'pastoAlto';
    for (let i = 0; i < n; i++) {
      let x, z, s0 = azar() * LARGO;
      if (azar() < (max <= 40 ? .9 : .72)) { const d = (min + azar() ** (max <= 40 ? 1.25 : 1.6) * (max - min)) * (azar() < .5 ? 1 : -1), p = punto(s0, d, 0); x = p.x; z = p.z; }
      else { x = bx + azar() * aX; z = bz - azar() * aZ; }
      if (nombre === 'cafe') { x = Math.round(x / 2.6) * 2.6 + azar() * .4; if (base.ruido(x, z) < -.12) continue; }
      const inf = base.cercaInfo(x, z), v = via(inf.s), lado = (-(x - v.x) * Math.sin(v.r) - (z - v.z) * Math.cos(v.r)) < 0 ? -1 : 1, e = mix(esc[0], esc[1], azar());
      const despeje = bajo ? 7.5 : Math.max(min, A + radio(nombre) * e + 2.2);
      if (inf.d < despeje || limpio(inf.s, lado, inf.via) || reservado(x, z, nombre === 'cafe' ? 1.2 : 2.5) || dentroContorno(x, z)) continue;
      if (Math.hypot(x, z) < 63 && !['cafe', 'arbusto', 'pastoAlto'].includes(nombre) && azar() < .75) continue;
      const alta = alturaTalud(ctx, mod(inf.s, LARGO), lado, Math.abs(inf.via ?? inf.d)); agregarArbol(nombre, x, Math.max(suelo(x, z), alta ?? -1e9) - .16, z, e, azar() * Math.PI * 2, mix(.78, 1.2, azar()), inf.s, lado);
    }
  }
  for (const q of ARBOLES) {
    const nombre = q.especie || 'bosque'; if (!disponible(nombre)) continue; const lado = q.lado || 1, n = Math.max(1, Math.round((q.n || 1) * (movil ? .5 : 1))), bajo = ['arbusto', 'pastoAlto', 'helecho', 'heliconia', 'enredadera'].includes(nombre);
    for (let i = 0; i < n; i++) {
      const s = q.s + azar() * (q.largo || 0), e = (q.escala || 1) * mix(.88, 1.12, azar()), min = bajo ? 7.5 : Math.max(8.5, A + radio(nombre) * e + 2.2);
      let d = Math.max(min, (q.d ?? 12) + (azar() - .5) * 6);
      const p = punto(s, lado * d, 0), pasto = enIslaPasto(p.x, p.z);
      if (base.cerca(p.x, p.z) < min || reservado(p.x, p.z, 1.5) || (dentroContorno(p.x, p.z) && !pasto)) continue;
      const alta = alturaTalud(ctx, mod(s, LARGO), lado, d), baseY = pasto && base.alturaCruce ? Math.max(suelo(p.x, p.z), base.alturaCruce(p.x, p.z) + .118) : Math.max(suelo(p.x, p.z), alta ?? -1e9);
      agregarArbol(nombre, p.x, baseY - .12, p.z, e, azar() * Math.PI * 2, mix(.85, 1.15, azar()), s, lado);
    }
  }
  const muroEn = (s, lado, d) => MUROS.some(q => (q.lado || 1) === lado && enRango(s, q) && d < (q.d ?? 5.6) + (q.inclina || 0) + 1.2);
  const parcelas = [], T = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Vector3(), pos = new THREE.Vector3(), eY = new THREE.Vector3(0, 1, 0), color = new THREE.Color();
  for (const { nombre, lista } of celdas.values()) {
    if (!lista.length) continue; const e = disponible(nombre), im = new THREE.InstancedMesh(e.cerca, matV, lista.length); if (profundidadV) im.customDepthMaterial = profundidadV;
    lista.forEach(([x, y, z, esc, giro, tono], i) => { im.setMatrixAt(i, T.compose(pos.set(x, y, z), Q.setFromAxisAngle(eY, giro), E.set(esc, esc, esc))); im.setColorAt(i, color.setRGB(tono * 1.02, tono * .93, tono * .8)); });
    im.receiveShadow = true; im.computeBoundingSphere(); im.count = lista.length; G.add(im);
    const c = { g: [e.cerca, e.lejos], ver: e.ver || 500, cerca: Math.min(170, (e.ver || 500) * .24), sombra: e.sombra !== false };
    parcelas.push({ im, n: lista.length, c, o: im.boundingSphere.center.clone() });
  }
  const ajusta = (p, f = 1, todo = false) => {
    const visibles = [];
    for (const q of lote.mallas) { const d = Math.hypot(q.o.x - p.x, q.o.y - p.y, q.o.z - p.z) - q.r; q.m.visible = d < q.ver * f * (todo ? 1.6 : 1); q.m.castShadow = q.sombra && d < 130; }
    for (const q of parcelas) { const d = Math.hypot(q.o.x - p.x, q.o.y - p.y, q.o.z - p.z) - 100; q.im.visible = false; if (d < q.c.ver * f * (todo ? 1.6 : 1)) visibles.push([d, q]); }
    // En valles abiertos caben cientos de parcelas: se conservan las más cercanas dentro del presupuesto.
    visibles.sort((a, b) => a[0] - b[0]); const limite = Math.round((movil ? 170 : 300) * (f < .8 ? .8 : 1));
    for (let i = 0; i < Math.min(limite, visibles.length); i++) { const [d, q] = visibles[i]; q.im.visible = true; q.im.geometry = q.c.g[d > q.c.cerca * f ? 1 : 0]; q.im.castShadow = q.c.sombra && d < 110; }
  };
  return { ajusta, reservas: cosas.reservas || [], materialMarca, especies, matV,
    /** Fracción de matas que se dibuja en cada parcela. */
    matas: f => { for (const q of parcelas) q.im.count = Math.max(1, Math.round(q.n * Math.min(1, f))); },
    ocupado: (s, lado, d, x, z) => muroEn(mod(s, LARGO), lado, d) || !base.libre(x, z, .4) || (cosas.reservas || []).some(q => Math.hypot(x - q[0], z - q[1]) < q[2]) || (dentroContorno(x, z) && !enIslaPasto(x, z)) };
}
