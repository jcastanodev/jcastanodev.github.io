// Niveles de calidad gráfica: qué prende cada uno y cómo escoge el modo automático.
// pr: resolución (veces la del CSS); veg: distancia y cantidad de vegetación; lejos: ciudad y bosque lejano; pasto: densidad y alcance.
// ligera: el vehículo del jugador usa su versión con menos triángulos.
export const NIVELES = [
  { id: 'minima', nombre: 'Mínima', pr: .7, sombra: 0, radio: 60, veg: .5, matas: .45, lejos: .3, siluetas: 130, pasto: 0, alcance: 0, efectos: 0, reflejos: 0, trafico: 14, ligera: true },
  { id: 'baja', nombre: 'Baja', pr: 1, sombra: 1024, radio: 55, veg: .65, matas: .6, lejos: .5, siluetas: 170, pasto: 0, alcance: 0, efectos: 0, reflejos: 1, trafico: 18, ligera: true },
  { id: 'media', nombre: 'Media', pr: 1.25, sombra: 1024, radio: 70, veg: .85, matas: .8, lejos: .75, siluetas: 220, pasto: .5, alcance: 60, efectos: 0, reflejos: 1, trafico: 24 },
  { id: 'alta', nombre: 'Alta', pr: 1.5, sombra: 2048, radio: 85, veg: 1, matas: 1, lejos: 1, siluetas: 260, pasto: 1, alcance: 85, efectos: 1, reflejos: 1, trafico: 24 },
  { id: 'ultra', nombre: 'Ultra', pr: 2, sombra: 4096, radio: 85, veg: 1.35, matas: 1, lejos: 1, siluetas: 330, pasto: 1, alcance: 120, efectos: 2, reflejos: 2, trafico: 24 }
];
export const indice = id => NIVELES.findIndex(n => n.id === id);

/** Nivel inicial del modo automático, por la tarjeta gráfica y el tipo de equipo. Después lo corrigen los FPS medidos. */
export function estima(ren, movil) {
  let gpu = ''; try { const gl = ren.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'); gpu = String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)).toLowerCase(); } catch { /* sin permiso: se decide por el equipo */ }
  const mem = navigator.deviceMemory || 8, nucleos = navigator.hardwareConcurrency || 4;
  if (/swiftshader|llvmpipe|software|basic render/.test(gpu)) return 0;
  if (movil) return /adreno.*(7[3-9]\d|8\d\d)|apple|mali-g7[1-9]\d|immortalis|xclipse/.test(gpu) && mem >= 6 ? 2 : mem <= 3 || nucleos <= 4 ? 0 : 1;
  if (/rtx|radeon rx|apple m\d|arc/.test(gpu)) return 3;
  if (/nvidia|geforce|radeon/.test(gpu)) return /gt \d|mx\d|radeon(\(tm\))? graphics|vega/.test(gpu) ? 2 : 3;
  return mem <= 4 || nucleos <= 4 ? 1 : 2;
}

/**
 * Vigila los FPS en modo automático: baja tras 3 s malos y sube tras 25 s sobrados, una sola vez por nivel para no oscilar.
 * mide(fps) se llama una vez por segundo y devuelve el nivel que toca, o null si no cambia.
 */
export function crearVigia(nivel, tope = 3) {
  let malos = 0, buenos = 0, techo = tope;
  return { get nivel() { return nivel; }, pon(n) { nivel = n; malos = buenos = 0; }, mide(fps) {
    malos = fps < 42 ? malos + 1 : Math.max(0, malos - .5); buenos = fps > 57 ? buenos + 1 : 0;
    if (malos >= 3 && nivel > 0) { techo = Math.min(techo, nivel - 1); nivel--; malos = buenos = 0; return nivel; }
    if (buenos >= 25 && nivel < techo) { nivel++; malos = buenos = 0; return nivel; }
    return null;
  } };
}
