// Corredores del modo stream en 3D: modelos completos para los más cercanos y el
// enfocado, instancias sencillas para el resto, etiquetas y estela de turbo.
import * as THREE from 'three';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const num = (v, d = 0) => (Number.isFinite(v) ? v : d);
const TIPO = {
  kitsune: { carro: true, alto: 1.95 },
  kaze: { carro: false, alto: 2.1 },
  e36: { carro: true, alto: 1.95 },
  xpulse: { carro: false, alto: 2.25 },
};
const TIPOS = Object.keys(TIPO);
const COLOR_XPULSE = new THREE.Color(0x5c6848);
// La pastilla del nombre ocupa hasta TARJETA_MAX y el aviso del evento va a su derecha.
const ETIQ_ANCHO = 832, ETIQ_ALTO = 128, TARJETA_MAX = 500;
const TAM_ETIQUETA = .05, TAM_VERTICAL = .068, TAM_BAJA = .09; // celular en vertical y acostado
export const COLOR_EVENTO = { entra: ['#2b6bff', '#fff'], comentario: ['#fbfaf3', '#10201a'], tap: ['#83ffab', '#10201a'], regalo: ['#ff4a1c', '#fff'], sale: ['#3a4048', '#fff'] };
const DIST_ETIQUETA = 90;
const HISTERESIS_ETIQUETA = .02;
const tipoDe = v => TIPO[v] ? v : 'xpulse';
const SEMILLA_SEGMENTOS = typeof Intl !== 'undefined' && Intl.Segmenter
  ? new Intl.Segmenter('es', { granularity: 'grapheme' }) : null;

function segmentos(texto) {
  return SEMILLA_SEGMENTOS
    ? Array.from(SEMILLA_SEGMENTOS.segment(texto), parte => parte.segment)
    : Array.from(texto);
}

function nombreVisible(nombre) {
  const texto = typeof nombre === 'string' ? nombre.trim() : String(nombre ?? '').trim();
  return texto || '?';
}

function inicialDe(nombre) {
  const partes = segmentos(nombreVisible(nombre));
  return (partes[0] || '?').toUpperCase();
}

function recortarTexto(ctx, texto, maxAncho) {
  if (ctx.measureText(texto).width <= maxAncho) return texto;
  let corte = '';
  for (const parte of segmentos(texto)) {
    if (ctx.measureText(corte + parte + '…').width > maxAncho) break;
    corte += parte;
  }
  return corte + '…';
}

function caminoRedondeado(ctx, x, y, ancho, alto, radio) {
  const r = Math.min(radio, ancho / 2, alto / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + ancho - r, y);
  ctx.quadraticCurveTo(x + ancho, y, x + ancho, y + r);
  ctx.lineTo(x + ancho, y + alto - r);
  ctx.quadraticCurveTo(x + ancho, y + alto, x + ancho - r, y + alto);
  ctx.lineTo(x + r, y + alto);
  ctx.quadraticCurveTo(x, y + alto, x, y + alto - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/** Une primitivas en una sola geometría con color por vértice. */
function fusionarPiezas(piezas) {
  const pos = [], nor = [], col = [];
  const v = new THREE.Vector3(), n = new THREE.Vector3();
  const matriz = new THREE.Matrix4(), normal = new THREE.Matrix3();
  const q = new THREE.Quaternion(), e = new THREE.Euler();
  const p = new THREE.Vector3(), s = new THREE.Vector3(), color = new THREE.Color();
  for (const pieza of piezas) {
    const fuente = pieza.geo;
    const geo = fuente.index ? fuente.toNonIndexed() : fuente;
    const [x = 0, y = 0, z = 0] = pieza.pos || [];
    const [rx = 0, ry = 0, rz = 0] = pieza.rot || [];
    const [sx = 1, sy = 1, sz = 1] = pieza.scale || [];
    p.set(x, y, z); e.set(rx, ry, rz); q.setFromEuler(e); s.set(sx, sy, sz);
    matriz.compose(p, q, s); normal.getNormalMatrix(matriz);
    color.set(pieza.color);
    const at = geo.attributes;
    for (let i = 0; i < at.position.count; i++) {
      v.fromBufferAttribute(at.position, i).applyMatrix4(matriz);
      pos.push(v.x, v.y, v.z);
      n.fromBufferAttribute(at.normal, i).applyMatrix3(normal).normalize();
      nor.push(n.x, n.y, n.z);
      col.push(color.r, color.g, color.b);
    }
    if (geo !== fuente) geo.dispose();
    fuente.dispose();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeBoundingSphere();
  return g;
}

const PIEZA = (piezas, geo, color, x, y, z, rx = 0, ry = 0, rz = 0) =>
  piezas.push({ geo, color, pos: [x, y, z], rot: [rx, ry, rz] });

function geometriaMotoSimple() {
  const p = [], M = Math.PI / 2;
  const goma = 0x16181a, motor = 0x2d3134, claro = 0xffffff, piloto = 0x394148, casco = 0xdcd7c8;
  // ruedas
  PIEZA(p, new THREE.CylinderGeometry(.34, .34, .11, 6, 1), goma, 0, .34, -.70, 0, 0, M);
  PIEZA(p, new THREE.CylinderGeometry(.32, .32, .13, 6, 1), goma, 0, .32, .70, 0, 0, M);
  // chasis, tanque, carenado y cola con el color del corredor
  PIEZA(p, new THREE.BoxGeometry(.32, .32, .52), motor, 0, .48, .02);
  PIEZA(p, new THREE.BoxGeometry(.36, .34, .78), claro, 0, .82, -.12);
  PIEZA(p, new THREE.BoxGeometry(.30, .30, .26), claro, 0, .95, -.56);
  PIEZA(p, new THREE.BoxGeometry(.24, .16, .48), claro, 0, .86, .46);
  // asiento, manillar y faro
  PIEZA(p, new THREE.BoxGeometry(.27, .10, .56), goma, 0, .90, .20);
  PIEZA(p, new THREE.BoxGeometry(.58, .06, .06), goma, 0, 1.12, -.42);
  PIEZA(p, new THREE.BoxGeometry(.14, .12, .05), 0xfff2c8, 0, .96, -.69);
  // piloto
  PIEZA(p, new THREE.BoxGeometry(.36, .46, .24), piloto, 0, 1.26, .08);
  PIEZA(p, new THREE.BoxGeometry(.10, .34, .10), piloto, -.21, 1.22, -.15, -.85, 0, 0);
  PIEZA(p, new THREE.BoxGeometry(.10, .34, .10), piloto, .21, 1.22, -.15, -.85, 0, 0);
  PIEZA(p, new THREE.BoxGeometry(.11, .32, .12), piloto, -.18, .72, .20);
  PIEZA(p, new THREE.BoxGeometry(.12, .32, .12), piloto, .18, .72, .20);
  PIEZA(p, new THREE.SphereGeometry(.17, 6, 4), casco, 0, 1.66, .02);
  PIEZA(p, new THREE.BoxGeometry(.20, .08, .05), goma, 0, 1.66, -.15);
  return fusionarPiezas(p);
}

function geometriaCarroSimple() {
  const p = [], M = Math.PI / 2;
  const claro = 0xffffff, vidrio = 0x1c252a, goma = 0x16181a;
  // carrocería, cabina y techo
  PIEZA(p, new THREE.BoxGeometry(1.78, .58, 4.05), claro, 0, .68, 0);
  PIEZA(p, new THREE.BoxGeometry(1.46, .48, 1.95), vidrio, 0, 1.18, .18);
  PIEZA(p, new THREE.BoxGeometry(1.38, .10, 1.68), claro, 0, 1.45, .18);
  // ruedas
  for (const x of [-.77, .77]) for (const z of [-1.30, 1.30]) {
    PIEZA(p, new THREE.CylinderGeometry(.33, .33, .22, 6, 1), goma, x, .33, z, 0, 0, M);
  }
  // faros y farolas
  for (const x of [-.50, .50]) {
    PIEZA(p, new THREE.BoxGeometry(.32, .12, .04), 0xfff2c8, x, .78, -2.04);
    PIEZA(p, new THREE.BoxGeometry(.32, .10, .04), 0xb3261e, x, .78, 2.04);
  }
  return fusionarPiezas(p);
}

/** Poliedro plano (caras sin suavizar) a partir de vértices e índices. */
function geoPlana(pos, idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  const r = g.toNonIndexed();
  g.dispose();
  r.computeVertexNormals();
  return r;
}

/** Prisma de base y techo rectangulares con desplazamiento y largo distintos. */
function prismaTrapecio(wb, wa, yb, ya, zb, za, lb, la) {
  const hb = wb / 2, ha = wa / 2;
  const pos = [
    -hb, yb, zb - lb / 2, hb, yb, zb - lb / 2, hb, yb, zb + lb / 2, -hb, yb, zb + lb / 2,
    -ha, ya, za - la / 2, ha, ya, za - la / 2, ha, ya, za + la / 2, -ha, ya, za + la / 2,
  ];
  const idx = [
    0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6,
    0, 5, 1, 0, 4, 5, 3, 2, 6, 3, 6, 7,
    1, 6, 2, 1, 5, 6, 0, 3, 7, 0, 7, 4,
  ];
  return geoPlana(pos, idx);
}

/** Pirámide de punta frontal con base rectangular en z positivo. */
function piramidePunta(ancho, y0, y1, zBase, zPunta) {
  const h = ancho / 2;
  const pos = [0, (y0 + y1) / 2, zPunta, -h, y0, zBase, h, y0, zBase, h, y1, zBase, -h, y1, zBase];
  const idx = [0, 2, 1, 0, 4, 3, 0, 3, 2, 0, 1, 4, 1, 2, 3, 1, 3, 4];
  return geoPlana(pos, idx);
}

function geometriaDeportivoSimple() {
  const p = [], M = Math.PI / 2;
  const claro = 0xffffff, vidrio = 0x1c252a, goma = 0x16181a, negro = 0x121416;
  // carrocería baja, capó tendido y cabina de vidrio corrida hacia atrás
  PIEZA(p, new THREE.BoxGeometry(1.84, .42, 4.35), claro, 0, .52, 0);
  PIEZA(p, new THREE.BoxGeometry(1.78, .12, 1.55), claro, 0, .74, -1.35, -.10);
  PIEZA(p, prismaTrapecio(1.50, 1.20, .72, 1.18, .20, .48, 2.10, 1.10), vidrio, 0, 0, 0);
  PIEZA(p, new THREE.BoxGeometry(1.20, .06, 1.10), claro, 0, 1.20, .48);
  // ruedas de 8 lados
  for (const x of [-.84, .84]) for (const z of [-1.38, 1.38]) {
    PIEZA(p, new THREE.CylinderGeometry(.33, .33, .24, 8, 1), goma, x, .33, z, 0, 0, M);
  }
  // alerón negro sobre dos soportes
  PIEZA(p, new THREE.BoxGeometry(1.56, .07, .34), negro, 0, 1.12, 2.0);
  for (const x of [-.55, .55]) PIEZA(p, new THREE.BoxGeometry(.08, .38, .14), negro, x, .92, 1.96);
  // faros y barra trasera
  for (const x of [-.52, .52]) PIEZA(p, new THREE.BoxGeometry(.34, .11, .04), 0xfff2c8, x, .66, -2.18);
  PIEZA(p, new THREE.BoxGeometry(.96, .09, .04), 0xb3261e, 0, .68, 2.18);
  return fusionarPiezas(p);
}

function geometriaDeportivaSimple() {
  const p = [], M = Math.PI / 2;
  const claro = 0xffffff, goma = 0x16181a, motor = 0x2d3134, asiento = 0x16181a, piloto = 0x394148, casco = 0xdcd7c8;
  // ruedas de 8 lados
  PIEZA(p, new THREE.CylinderGeometry(.32, .32, .11, 8, 1), goma, 0, .32, -.72, 0, 0, M);
  PIEZA(p, new THREE.CylinderGeometry(.33, .33, .17, 8, 1), goma, 0, .33, .72, 0, 0, M);
  // nariz en punta, tanque, motor y colín levantado
  PIEZA(p, piramidePunta(.40, .58, .98, -.32, -1.05), claro, 0, 0, 0);
  PIEZA(p, new THREE.BoxGeometry(.36, .26, .46), claro, 0, .86, -.14);
  PIEZA(p, new THREE.BoxGeometry(.30, .40, .54), motor, 0, .52, .04);
  PIEZA(p, new THREE.BoxGeometry(.26, .16, .46), claro, 0, .97, .66, -.26);
  PIEZA(p, new THREE.BoxGeometry(.24, .06, .34), asiento, 0, .875, .26);
  // piloto agachado: torso casi horizontal, brazos al manillar, piernas y casco claro
  PIEZA(p, new THREE.BoxGeometry(.36, .22, .64), piloto, 0, 1.04, .12, .16);
  for (const x of [-.20, .20]) PIEZA(p, new THREE.BoxGeometry(.09, .09, .44), piloto, x, 1.055, -.35, -.31);
  for (const x of [-.19, .19]) PIEZA(p, new THREE.BoxGeometry(.11, .42, .14), piloto, x, .70, .28);
  PIEZA(p, new THREE.IcosahedronGeometry(.17, 0), casco, 0, 1.18, -.36);
  // manillar, horquilla y faro
  PIEZA(p, new THREE.BoxGeometry(.52, .05, .06), asiento, 0, .98, -.55);
  for (const x of [-.08, .08]) PIEZA(p, new THREE.BoxGeometry(.05, .70, .07), motor, x, .65, -.64, .24);
  PIEZA(p, new THREE.BoxGeometry(.14, .08, .06), 0xfff2c8, 0, .80, -.80);
  return fusionarPiezas(p);
}

function geometriaEstela() {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([
    -.5, 0, 0, .5, 0, 0, -.5, 0, 1, .5, 0, 1,
  ], 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 1, 1], 2));
  g.setIndex([0, 2, 1, 1, 2, 3]);
  g.computeBoundingSphere();
  return g;
}

function texturaDeEstela() {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 128;
  const g = c.getContext('2d');
  const vertical = g.createLinearGradient(0, 128, 0, 0);
  vertical.addColorStop(0, 'rgba(255,255,255,.95)');
  vertical.addColorStop(.25, 'rgba(255,255,255,.65)');
  vertical.addColorStop(.65, 'rgba(255,255,255,.22)');
  vertical.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = vertical; g.fillRect(0, 0, 64, 128);
  g.globalCompositeOperation = 'destination-in';
  const horizontal = g.createLinearGradient(0, 0, 64, 0);
  horizontal.addColorStop(0, 'rgba(0,0,0,0)');
  horizontal.addColorStop(.20, 'rgba(0,0,0,1)');
  horizontal.addColorStop(.80, 'rgba(0,0,0,1)');
  horizontal.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = horizontal; g.fillRect(0, 0, 64, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function disposeObjeto(raiz) {
  if (!raiz) return;
  const geos = new Set(), mats = new Set(), texs = new Set();
  raiz.traverse(o => {
    if (o.geometry) geos.add(o.geometry);
    if (o.material) {
      const lista = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of lista) {
        mats.add(m);
        if (m.map) texs.add(m.map);
      }
    }
  });
  for (const t of texs) t.dispose();
  for (const m of mats) m.dispose();
  for (const g of geos) g.dispose();
}

function colorValido(color) {
  return Number.isInteger(color) && color >= 0 && color <= 0xffffff ? color : 0xffffff;
}

export function crearCorredores({ escena, fabricas = [], coloca, movil = false }) {
  const listaFabricas = Array.isArray(fabricas) ? fabricas : [];
  const cupoCompleto = movil ? 2 : 4;
  const entradas = new Map();
  const reserva = new Map();
  const orden = [];
  let generacion = 0;

  let mallasSimples = null, capacidad = 0;
  const geoSimples = new Map();
  let matSimple = null;
  let estela = null, geoEstela = null, matEstela = null, texturaEstela = null, capacidadEstela = 0;

  const tmp = new THREE.Object3D();
  const camaraPos = new THREE.Vector3();
  const estVeh = { v: 0, inc: 0, giro: 0, a: 0, gas: false, freno: false };
  const qInc = new THREE.Quaternion(), qFinal = new THREE.Quaternion();
  const ejeZ = new THREE.Vector3(0, 0, 1);
  const escalaUno = new THREE.Vector3(1, 1, 1);
  const matriz = new THREE.Matrix4(), matrizLocal = new THREE.Matrix4(), matrizEscala = new THREE.Matrix4();
  const colorTmp = new THREE.Color();
  const derCamara = new THREE.Vector3(), arribaCamara = new THREE.Vector3();
  const vProy = new THREE.Vector3(), vCentro = new THREE.Vector3();
  const candidatosEtiqueta = [], aceptadasEtiqueta = [];
  const elegidos = [];
  const contadores = { kitsune: 0, kaze: 0, e36: 0, xpulse: 0 };
  const porPrioridadEtiqueta = (a, b) => (b.prioFoco - a.prioFoco) || (a.prioDist - b.prioDist); // foco 2, evento 1
  const porClaveModelo = (a, b) => a.clave - b.clave;

  function resolverFabrica(id) {
    return listaFabricas.find(f => f.id === id) || listaFabricas[0] || null;
  }

  function prepararColor(wrapper) {
    const { modelo } = wrapper;
    let cuerpo = null;
    modelo.raiz.traverse(o => { if (!cuerpo && o.isMesh && o.name === 'carroceria') cuerpo = o; });
    if (cuerpo && cuerpo.material) {
      wrapper.colorInfo = { tipo: 'material', material: cuerpo.material };
      return;
    }
    cuerpo = null;
    const g = modelo.g;
    if (g && g.children) {
      cuerpo = g.children.find(o => o.isMesh && o !== modelo.freno && o.material && o.material.vertexColors);
      if (!cuerpo) cuerpo = g.children.find(o => o.isMesh && o !== modelo.freno);
    }
    if (!cuerpo) {
      modelo.raiz.traverse(o => {
        if (!cuerpo && o.isMesh && o.material && o.material.vertexColors && o !== modelo.freno) cuerpo = o;
      });
    }
    if (!cuerpo || !cuerpo.geometry || !cuerpo.geometry.getAttribute) return;
    const attr = cuerpo.geometry.getAttribute('color');
    if (!attr) return;
    wrapper.colorInfo = { tipo: 'vertice', attr, base: attr.array.slice() };
  }

  function aplicarColor(wrapper, hex) {
    if (wrapper.colorAplicado === hex) return;
    wrapper.colorAplicado = hex;
    const info = wrapper.colorInfo;
    if (!info) return;
    if (info.tipo === 'material') {
      info.material.color.setHex(hex);
      return;
    }
    const arr = info.attr.array, base = info.base;
    colorTmp.setHex(hex);
    for (let i = 0; i < arr.length; i += 3) {
      const r = base[i], g = base[i + 1], b = base[i + 2];
      if (Math.abs(r - COLOR_XPULSE.r) < .04 && Math.abs(g - COLOR_XPULSE.g) < .04 && Math.abs(b - COLOR_XPULSE.b) < .04) {
        arr[i] = colorTmp.r; arr[i + 1] = colorTmp.g; arr[i + 2] = colorTmp.b;
      } else {
        arr[i] = r; arr[i + 1] = g; arr[i + 2] = b;
      }
    }
    info.attr.needsUpdate = true;
  }

  function crearWrapper(fabrica) {
    const modelo = fabrica.crear({ ligera: true });
    const wrapper = {
      fabricaId: fabrica.id, modelo, raiz: modelo.raiz,
      usadoPor: null, colorAplicado: null, colorInfo: null,
    };
    prepararColor(wrapper);
    if (escena && escena.add) escena.add(modelo.raiz);
    modelo.raiz.visible = false;
    return wrapper;
  }

  function adquirirModelo(fabricaId) {
    const fabrica = resolverFabrica(fabricaId);
    if (!fabrica) return null;
    let lista = reserva.get(fabrica.id);
    if (!lista) { lista = []; reserva.set(fabrica.id, lista); }
    let wrapper = lista.find(w => w.usadoPor === null);
    if (!wrapper) {
      wrapper = crearWrapper(fabrica);
      lista.push(wrapper);
    }
    return wrapper;
  }

  function soltarModelo(entrada) {
    const w = entrada.modelo;
    if (!w) return;
    entrada.modelo = null;
    if (w.usadoPor === entrada.id) {
      w.usadoPor = null;
      w.raiz.visible = false;
    }
  }

  function asegurarSimples(n) {
    if (!matSimple) matSimple = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72, metalness: .05 });
    if (mallasSimples) {
      for (const tipo of TIPOS) {
        const m = mallasSimples[tipo];
        if (m.parent) m.parent.remove(m);
        m.dispose();
      }
      mallasSimples = null;
    }
    capacidad = Math.max(32, Math.ceil(n) + 4);
    mallasSimples = {};
    for (const tipo of TIPOS) {
      let geo = geoSimples.get(tipo);
      if (!geo) {
        geo = tipo === 'xpulse' ? geometriaMotoSimple()
          : tipo === 'e36' ? geometriaCarroSimple()
          : tipo === 'kitsune' ? geometriaDeportivoSimple() : geometriaDeportivaSimple();
        geoSimples.set(tipo, geo);
      }
      const im = new THREE.InstancedMesh(geo, matSimple, capacidad);
      im.name = 'corredores-simple-' + tipo;
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      im.frustumCulled = false;
      im.castShadow = true;
      im.receiveShadow = false;
      im.count = 0;
      im.visible = false;
      if (escena && escena.add) escena.add(im);
      mallasSimples[tipo] = im;
    }
  }

  function asegurarEstela(n) {
    if (!geoEstela) geoEstela = geometriaEstela();
    if (!texturaEstela) texturaEstela = texturaDeEstela();
    if (!matEstela) {
      matEstela = new THREE.MeshBasicMaterial({
        map: texturaEstela, color: 0xffb020, transparent: true, opacity: .95,
        depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
      });
    }
    if (estela) {
      if (estela.parent) estela.parent.remove(estela);
      estela.dispose();
      estela = null;
    }
    capacidadEstela = Math.max(32, Math.ceil(n) + 4);
    estela = new THREE.InstancedMesh(geoEstela, matEstela, capacidadEstela);
    estela.name = 'corredores-estela';
    estela.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    estela.frustumCulled = false;
    estela.castShadow = false;
    estela.receiveShadow = false;
    estela.renderOrder = 4;
    estela.count = 0;
    estela.visible = false;
    if (escena && escena.add) escena.add(estela);
  }

  function crearEntrada(id) {
    const lienzo = document.createElement('canvas');
    lienzo.width = ETIQ_ANCHO; lienzo.height = ETIQ_ALTO;
    const ctx = lienzo.getContext('2d');
    const textura = new THREE.CanvasTexture(lienzo);
    textura.colorSpace = THREE.SRGBColorSpace;
    const material = new THREE.SpriteMaterial({
      map: textura, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false,
    });
    const sprite = new THREE.Sprite(material);
    sprite.renderOrder = 20;
    sprite.visible = false;
    sprite.userData.corredorId = id;
    if (escena && escena.add) escena.add(sprite);
    return {
      id, pos: new THREE.Vector3(), arriba: new THREE.Vector3(), quat: new THREE.Quaternion(),
      dist: 0, visto: 0, corredor: null, modelo: null, completo: false, clave: 0,
      nombre: null, puesto: null, color: 0xffffff, vehiculo: 'xpulse',
      foto: null, fotoCargada: false, fotoImg: null, fotoToken: 0,
      foco: false, evento: null, s: 0, d: 0, a: 0, v: 0, inc: 0, giro: 0, turbo: 0,
      lienzo, ctx, textura, material, sprite, firma: null, vivo: true,
      anchoPx: 256, altoEtiqueta: 0, anchoEtiqueta: 0,
      etiquetaVisible: false, prioFoco: 0, prioDist: 0,
      rectMinX: 0, rectMaxX: 0, rectMinY: 0, rectMaxY: 0,
    };
  }

  function cargarFoto(e, url) {
    e.foto = typeof url === 'string' ? url : '';
    e.fotoCargada = false;
    e.fotoImg = null;
    e.fotoToken++;
    if (!e.foto) return;
    const token = e.fotoToken;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => {
      if (!e.vivo || e.fotoToken !== token || entradas.get(e.id) !== e) return;
      e.fotoImg = img;
      e.fotoCargada = true;
      if (e.puesto !== null && e.ctx) {
        e.firma = null;
        pintarEtiqueta(e);
      }
    };
    img.onerror = () => {
      if (!e.vivo || e.fotoToken !== token || entradas.get(e.id) !== e) return;
      e.fotoImg = null;
      e.fotoCargada = false;
      if (e.puesto !== null && e.ctx) {
        e.firma = null;
        pintarEtiqueta(e);
      }
    };
    img.src = e.foto;
  }

  function pintarEtiqueta(e) {
    const ctx = e.ctx;
    if (!ctx || !e.textura) return;
    const foco = e.foco;
    const nombre = nombreVisible(e.nombre);
    const avatarListo = !!(e.fotoCargada && e.fotoImg);
    const firma = `${e.puesto}\u0000${e.nombre ?? ''}\u0000${foco ? 1 : 0}\u0000${avatarListo ? 1 : 0}\u0000${e.color}\u0000${e.evento ? e.evento.tipo + e.evento.corto : ''}`;
    if (firma === e.firma) return;
    e.firma = firma;

    // se mide primero para que la pastilla use el ancho real del texto
    const x0 = 120, y = 66;
    ctx.font = '700 44px "Barlow Condensed","Arial Narrow",sans-serif';
    const textoPuesto = e.puesto ? `${e.puesto}.` : ''; // sin puesto: va saliendo
    const anchoPuesto = ctx.measureText(textoPuesto).width;
    const xNombre = x0 + (anchoPuesto && anchoPuesto + 10);
    const maxNombre = Math.max(24, TARJETA_MAX - 22 - xNombre);
    ctx.font = '600 42px "Barlow Condensed","Arial Narrow",sans-serif';
    const nombreCorto = recortarTexto(ctx, nombre, maxNombre);
    const anchoNombre = ctx.measureText(nombreCorto).width;
    const anchoPx = clamp(Math.round(xNombre + anchoNombre + 22), 160, TARJETA_MAX);
    e.anchoPx = anchoPx;

    ctx.clearRect(0, 0, ETIQ_ANCHO, ETIQ_ALTO);
    caminoRedondeado(ctx, 4, 4, anchoPx - 8, ETIQ_ALTO - 8, 28);
    ctx.fillStyle = foco ? '#ffc928' : 'rgba(16,32,26,.90)';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = foco ? 'rgba(251,250,243,.92)' : 'rgba(251,250,243,.42)';
    ctx.stroke();

    // avatar circular: foto si cargó con CORS; si no, la inicial
    const cx = 62, cy = 64, r = 42;
    const colorCss = '#' + e.color.toString(16).padStart(6, '0');
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.closePath();
    ctx.fillStyle = colorCss;
    ctx.fill();
    let fotoPintada = false;
    if (avatarListo) {
      try {
        const img = e.fotoImg;
        const w = img.naturalWidth || img.width || 0, h = img.naturalHeight || img.height || 0;
        if (w > 0 && h > 0) {
          ctx.save();
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.closePath();
          ctx.clip();
          const lado = Math.min(w, h);
          ctx.drawImage(img, (w - lado) / 2, (h - lado) / 2, lado, lado, cx - r, cy - r, r * 2, r * 2);
          fotoPintada = true;
          ctx.restore();
        }
      } catch {
        fotoPintada = false;
        e.fotoCargada = false;
        e.fotoImg = null;
      }
    }
    if (!fotoPintada) {
      ctx.fillStyle = '#fbfaf3';
      ctx.font = '700 46px "Barlow Condensed","Arial Narrow",sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(inicialDe(nombre), cx, cy + 2);
    }
    ctx.restore();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.lineWidth = 4;
    ctx.strokeStyle = foco ? 'rgba(16,32,26,.48)' : 'rgba(251,250,243,.72)';
    ctx.stroke();

    // puesto y nombre
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = '700 44px "Barlow Condensed","Arial Narrow",sans-serif';
    ctx.fillStyle = foco ? '#10201a' : '#ffc928';
    ctx.fillText(textoPuesto, x0, y);
    ctx.font = '600 42px "Barlow Condensed","Arial Narrow",sans-serif';
    ctx.fillStyle = foco ? '#10201a' : '#fbfaf3';
    ctx.fillText(nombreCorto, xNombre, y);
    if (e.evento) { // qué acaba de hacer y cuántos puntos ganó
      const [fondo, tinta] = COLOR_EVENTO[e.evento.tipo] || COLOR_EVENTO.comentario, x = anchoPx + 6;
      ctx.font = '700 50px "Barlow Condensed","Arial Narrow",sans-serif';
      const texto = recortarTexto(ctx, e.evento.corto, ETIQ_ANCHO - x - 52), w = Math.round(ctx.measureText(texto).width) + 44;
      caminoRedondeado(ctx, x, 14, w, ETIQ_ALTO - 28, 22);
      ctx.fillStyle = fondo; ctx.fill();
      ctx.fillStyle = tinta; ctx.fillText(texto, x + 22, y);
      e.anchoPx = x + w + 4;
    }
    // la textura solo muestrea la parte izquierda del lienzo, la que está pintada
    e.textura.repeat.set(e.anchoPx / ETIQ_ANCHO, 1);
    e.textura.offset.set(0, 0);
    e.textura.updateMatrix();
    e.textura.needsUpdate = true;
  }

  function soltarEntrada(e) {
    e.vivo = false;
    e.fotoToken++;
    if (e.modelo) soltarModelo(e);
    if (e.sprite) {
      if (e.sprite.parent) e.sprite.parent.remove(e.sprite);
      if (e.sprite.material) e.sprite.material.dispose();
    }
    if (e.textura) {
      e.textura.dispose();
      e.textura = null;
    }
    e.sprite = null;
    e.material = null;
    e.lienzo = null;
    e.ctx = null;
    e.fotoImg = null;
  }

  /** `eventos`: Map de id a { tipo, corto } con lo que se muestra junto al nombre. */
  function cuadro(pista, dt, camara, idFoco, eventos = null) {
    const lista = Array.isArray(pista) ? pista : [];
    const dtSeguro = num(dt);
    if (camara && camara.position) camaraPos.copy(camara.position); else camaraPos.set(0, 0, 0);
    const focoId = idFoco == null ? null : String(idFoco);
    let focoEntrada = null;
    const tam = camara && camara.aspect < 1 ? TAM_VERTICAL : innerHeight <= 480 ? TAM_BAJA : TAM_ETIQUETA;
    generacion++;
    candidatosEtiqueta.length = 0;

    for (let i = 0; i < lista.length; i++) {
      const c = lista[i];
      if (!c || c.id == null) continue;
      const id = String(c.id);
      let e = entradas.get(id);
      if (!e) {
        e = crearEntrada(id);
        entradas.set(id, e);
      }
      const yaEnLista = e.visto === generacion;
      e.visto = generacion;
      e.corredor = c;
      e.completo = false;
      e.nombre = typeof c.nombre === 'string' ? c.nombre : String(c.nombre ?? '');
      e.puesto = Number.isFinite(c.puesto) ? c.puesto : i + 1;
      e.color = colorValido(c.color);
      e.vehiculo = tipoDe(c.vehiculo);
      const foto = typeof c.foto === 'string' ? c.foto : '';
      if (foto !== e.foto) { e.foto = foto; cargarFoto(e, foto); }
      e.s = num(c.s); e.d = num(c.d); e.a = num(c.a);
      e.v = num(c.v); e.inc = num(c.inc); e.giro = num(c.giro);
      e.turbo = clamp(num(c.turbo), 0, 1);

      coloca(tmp, e.s, e.d, e.a);
      tmp.updateMatrix();
      e.pos.copy(tmp.position);
      e.quat.copy(tmp.quaternion);
      e.dist = camaraPos.distanceTo(e.pos);
      e.arriba.set(0, TIPO[e.vehiculo].alto, 0).applyQuaternion(e.quat).add(e.pos);

      const esFoco = focoId !== null && id === focoId;
      if (esFoco) focoEntrada = e;
      e.foco = esFoco;
      e.evento = eventos ? eventos.get(id) || null : null;

      pintarEtiqueta(e);
      const alto = clamp(e.dist * tam, 5 * tam, 60 * tam);
      e.altoEtiqueta = alto;
      e.anchoEtiqueta = alto * (e.anchoPx / ETIQ_ALTO);
      const sprite = e.sprite;
      if (sprite) {
        sprite.position.copy(e.arriba);
        sprite.scale.set(e.anchoEtiqueta, alto, 1);
        sprite.visible = false;
      }
      if (!yaEnLista) candidatosEtiqueta.push(e);
    }

    // quien ya no está en la pista sale y libera su textura
    for (const e of entradas.values()) {
      if (e.visto !== generacion) {
        soltarEntrada(e);
        entradas.delete(e.id);
      }
    }

    // Etiquetas: se proyecta cada una a pantalla y se oculta la de menor prioridad
    // si se traslapa. Prioridad: el enfocado primero y luego la cercanía, con
    // histéresis para que las etiquetas no parpadeen al separarse o acercarse.
    if (camara && camara.isCamera) {
      camara.updateMatrixWorld();
      derCamara.setFromMatrixColumn(camara.matrixWorld, 0);
      arribaCamara.setFromMatrixColumn(camara.matrixWorld, 1);
      const proj = camara.projectionMatrix && camara.projectionMatrix.elements;
      const aspecto = proj && proj[0] ? Math.abs(proj[5] / proj[0])
        : (Number.isFinite(camara.aspect) ? camara.aspect : 1);
      for (let i = 0; i < candidatosEtiqueta.length; i++) {
        const e = candidatosEtiqueta[i];
        e.prioFoco = e.foco ? 2 : e.evento ? 1 : 0;
        e.prioDist = e.dist * (e.etiquetaVisible ? .8 : 1);
      }
      candidatosEtiqueta.sort(porPrioridadEtiqueta);
      aceptadasEtiqueta.length = 0;
      for (let i = 0; i < candidatosEtiqueta.length; i++) {
        const e = candidatosEtiqueta[i];
        let mostrar = false;
        if (e.dist <= DIST_ETIQUETA) {
          vCentro.copy(e.arriba).applyMatrix4(camara.matrixWorldInverse);
          if (vCentro.z < -.15) {
            const mitadAncho = e.anchoEtiqueta * .5, mitadAlto = e.altoEtiqueta * .5;
            let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
            for (let c = 0; c < 4; c++) {
              const sx = (c & 1) ? 1 : -1, sy = (c & 2) ? 1 : -1;
              vProy.copy(e.arriba)
                .addScaledVector(derCamara, sx * mitadAncho)
                .addScaledVector(arribaCamara, sy * mitadAlto)
                .project(camara);
              const px = vProy.x * aspecto, py = vProy.y;
              if (px < minX) minX = px;
              if (px > maxX) maxX = px;
              if (py < minY) minY = py;
              if (py > maxY) maxY = py;
            }
            e.rectMinX = minX; e.rectMaxX = maxX; e.rectMinY = minY; e.rectMaxY = maxY;
            const margen = e.etiquetaVisible ? 0 : HISTERESIS_ETIQUETA;
            let choca = false;
            for (let j = 0; j < aceptadasEtiqueta.length; j++) {
              const a = aceptadasEtiqueta[j];
              if (e.rectMinX < a.rectMaxX + margen && e.rectMaxX > a.rectMinX - margen &&
                e.rectMinY < a.rectMaxY + margen && e.rectMaxY > a.rectMinY - margen) {
                choca = true;
                break;
              }
            }
            if (!choca) {
              mostrar = true;
              aceptadasEtiqueta.push(e);
            }
          }
        }
        e.etiquetaVisible = mostrar;
        if (e.sprite) e.sprite.visible = mostrar;
      }
    }

    // modelos completos: los más cercanos + el enfocado, con histéresis
    orden.length = 0;
    for (const e of entradas.values()) {
      if (e.visto !== generacion) continue;
      e.clave = e.dist * (e.modelo ? .78 : 1);
      orden.push(e);
    }
    orden.sort(porClaveModelo);
    elegidos.length = 0;
    const cupo = Math.min(cupoCompleto, orden.length);
    for (let i = 0; i < cupo; i++) {
      const e = orden[i];
      e.completo = true;
      elegidos.push(e);
    }
    if (focoEntrada && !focoEntrada.completo) {
      focoEntrada.completo = true;
      elegidos.push(focoEntrada);
    }

    // primero se liberan los que dejan de ser completos para reutilizar su reserva
    for (const e of entradas.values()) {
      if (e.visto === generacion && e.modelo && !e.completo) soltarModelo(e);
    }
    for (const e of elegidos) {
      if (!e.corredor) { e.completo = false; continue; }
      const fabrica = resolverFabrica(e.corredor.vehiculo);
      if (!fabrica) { e.completo = false; continue; }
      if (e.modelo && e.modelo.fabricaId !== fabrica.id) soltarModelo(e);
      if (!e.modelo) {
        const w = adquirirModelo(fabrica.id);
        if (!w) { e.completo = false; continue; }
        w.usadoPor = e.id;
        e.modelo = w;
      }
      const w = e.modelo;
      w.raiz.visible = true;
      aplicarColor(w, e.color);
      coloca(w.raiz, e.s, e.d, e.a);
      estVeh.v = e.v; estVeh.inc = e.inc; estVeh.giro = e.giro; estVeh.a = e.a;
      estVeh.freno = !!e.corredor.frena; estVeh.gas = e.v > .1 && !estVeh.freno;
      if (typeof w.modelo.anima === 'function') w.modelo.anima(estVeh, dtSeguro);
    }

    // modelos sencillos con InstancedMesh y color por corredor
    let nSimples = 0;
    for (const e of entradas.values()) if (e.visto === generacion && !e.completo) nSimples++;
    if (nSimples > 0) {
      if (!mallasSimples || nSimples > capacidad) asegurarSimples(nSimples);
      for (const tipo of TIPOS) contadores[tipo] = 0;
      for (const e of entradas.values()) {
        if (e.visto !== generacion || e.completo) continue;
        const tipo = e.vehiculo;
        const m = mallasSimples[tipo];
        const idx = contadores[tipo]++;
        const inclina = TIPO[tipo].carro ? -clamp(e.inc * .1, -.12, .12) : clamp(e.inc, -1.2, 1.2);
        qInc.setFromAxisAngle(ejeZ, inclina);
        qFinal.copy(e.quat).multiply(qInc);
        matriz.compose(e.pos, qFinal, escalaUno);
        m.setMatrixAt(idx, matriz);
        colorTmp.setHex(e.color);
        m.setColorAt(idx, colorTmp);
      }
      for (const tipo of TIPOS) {
        const m = mallasSimples[tipo];
        m.count = contadores[tipo];
        m.visible = m.count > 0;
        if (m.count > 0) {
          m.instanceMatrix.needsUpdate = true;
          if (m.instanceColor) m.instanceColor.needsUpdate = true;
        }
      }
    } else if (mallasSimples) {
      for (const tipo of TIPOS) {
        const m = mallasSimples[tipo];
        m.count = 0;
        m.visible = false;
      }
    }

    // estela ámbar del turbo
    let nEstelas = 0;
    for (const e of entradas.values()) if (e.visto === generacion && e.turbo > .02) nEstelas++;
    if (nEstelas > 0) {
      if (!estela || nEstelas > capacidadEstela) asegurarEstela(nEstelas);
      let k = 0;
      for (const e of entradas.values()) {
        if (e.visto !== generacion || e.turbo <= .02) continue;
        const carro = TIPO[e.vehiculo].carro;
        const z0 = carro ? 2.0 : .92;
        const largo = (carro ? 2.8 : 2.0) + 4.6 * e.turbo;
        const ancho = (carro ? 1.15 : .55) + (carro ? .55 : .5) * e.turbo;
        matriz.compose(e.pos, e.quat, escalaUno);
        matrizLocal.makeTranslation(0, .12, z0);
        matriz.multiply(matrizLocal);
        matrizEscala.makeScale(ancho, 1, largo);
        matriz.multiply(matrizEscala);
        estela.setMatrixAt(k, matriz);
        const brillo = .35 + .65 * e.turbo;
        colorTmp.setRGB(brillo, brillo, brillo);
        estela.setColorAt(k, colorTmp);
        k++;
      }
      estela.count = k;
      estela.visible = true;
      estela.instanceMatrix.needsUpdate = true;
      if (estela.instanceColor) estela.instanceColor.needsUpdate = true;
    } else if (estela) {
      estela.count = 0;
      estela.visible = false;
    }
  }

  function objeto(id) {
    if (id == null) return null;
    const e = entradas.get(String(id));
    return e && e.modelo ? e.modelo.raiz : null;
  }

  /** Crea por adelantado la reserva máxima de cada vehículo: cupo + 1 (el enfocado). */
  function prepara() {
    const ahora = () => (typeof performance !== 'undefined' && typeof performance.now === 'function')
      ? performance.now() : Date.now();
    const inicio = ahora();
    const cantidad = cupoCompleto + 1;
    const vistas = new Set();
    for (const fabrica of listaFabricas) {
      if (!fabrica || !fabrica.id || vistas.has(fabrica.id)) continue;
      vistas.add(fabrica.id);
      let lista = reserva.get(fabrica.id);
      if (!lista) { lista = []; reserva.set(fabrica.id, lista); }
      while (lista.length < cantidad) lista.push(crearWrapper(fabrica));
    }
    return ahora() - inicio;
  }

  function limpia() {
    for (const e of entradas.values()) soltarEntrada(e);
    entradas.clear();
    for (const lista of reserva.values()) {
      for (const w of lista) {
        if (w.raiz && w.raiz.parent) w.raiz.parent.remove(w.raiz);
        disposeObjeto(w.raiz);
        w.usadoPor = null;
        w.colorInfo = null;
      }
    }
    reserva.clear();
    if (mallasSimples) {
      for (const tipo of TIPOS) {
        const m = mallasSimples[tipo];
        if (m.parent) m.parent.remove(m);
        m.dispose();
      }
      mallasSimples = null;
    }
    for (const geo of geoSimples.values()) geo.dispose();
    geoSimples.clear();
    if (matSimple) { matSimple.dispose(); matSimple = null; }
    capacidad = 0;
    if (estela) {
      if (estela.parent) estela.parent.remove(estela);
      estela.dispose();
      estela = null;
    }
    if (geoEstela) { geoEstela.dispose(); geoEstela = null; }
    if (matEstela) { matEstela.dispose(); matEstela = null; }
    if (texturaEstela) { texturaEstela.dispose(); texturaEstela = null; }
    capacidadEstela = 0;
    orden.length = 0;
    generacion = 0;
  }

  return { cuadro, objeto, prepara, limpia };
}
